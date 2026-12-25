// Trang Khách hàng lọc / tìm / sắp xếp / phân trang ở BE (docs/pages/customers.md#lọc-ở-be).
// Số liệu mua hàng tính từ đơn, gộp theo số điện thoại — giống bo/src/lib/customers/stats.ts (customerStats) và filters.ts (applyCustomerFilters)
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { fold, phoneKey } from '../common/text.js';
import type { Customer } from '../generated/prisma/client.js';
import { vnDay } from '../orders/money.js';
import type { PrismaService } from '../prisma/prisma.service.js';

const SEGMENTS = ['vip', 'at-risk', 'returning', 'new', 'none'] as const;
type Segment = (typeof SEGMENTS)[number];
const VIP_SPENT = 3_000_000;
const VIP_ORDERS = 4;
const AT_RISK_DAYS = 60;
const DAY = 86_400_000;

export class CustomerPageQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsIn(['all', 'blocked', ...SEGMENTS]) segment?:
    Segment | 'all' | 'blocked';
  @IsOptional() @IsIn(['all', 'account', 'guest']) account?:
    'all' | 'account' | 'guest';
  @IsOptional() @IsString() @MaxLength(30) tag?: string;
  @IsOptional() @IsIn(['recent', 'spent', 'orders', 'newest']) sort?:
    'recent' | 'spent' | 'orders' | 'newest';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5000) limit?: number; // 5000: Xuất Excel lấy mọi khách khớp bộ lọc
}

export type CustomerStats = {
  orderCount: number;
  cancelled: number;
  failedDeliveries: number;
  spent: number;
  average: number;
  lastOrderAt?: string;
  firstOrderAt?: string;
  segment: Segment;
};

// Số liệu từng khách theo số điện thoại: chỉ đọc vài cột của đơn (không tải sản phẩm / lịch sử đầy đủ)
async function statsByPhone(prisma: PrismaService, now: number) {
  const orders = await prisma.order.findMany({
    select: {
      customerPhone: true,
      status: true,
      replacementForId: true,
      isTest: true,
      createdAt: true,
      payments: { where: { status: 'success' }, select: { amount: true } },
      _count: { select: { events: { where: { status: 'delivery_failed' } } } },
    },
    orderBy: { createdAt: 'desc' },
  });
  const map = new Map<string, typeof orders>();
  for (const o of orders) {
    // Đơn thử không tính vào số liệu khách
    if (o.isTest) continue;
    const key = phoneKey(o.customerPhone);
    map.set(key, [...(map.get(key) ?? []), o]);
  }
  return (phone: string): CustomerStats => {
    const list = map.get(phoneKey(phone)) ?? [];
    // Đơn gửi bù khiếu nại không tính là một lần mua
    const valid = list.filter(
      (o) => o.status !== 'cancelled' && !o.replacementForId,
    );
    const spent = valid.reduce(
      (s, o) => s + o.payments.reduce((t, p) => t + p.amount, 0),
      0,
    );
    const last = valid[0]?.createdAt;
    let segment: Segment = 'none';
    if (valid.length) {
      if (spent >= VIP_SPENT || valid.length >= VIP_ORDERS) segment = 'vip';
      else if (now - last!.getTime() > AT_RISK_DAYS * DAY) segment = 'at-risk';
      else segment = valid.length > 1 ? 'returning' : 'new';
    }
    return {
      orderCount: valid.length,
      cancelled: list.length - valid.length,
      failedDeliveries: list.reduce((n, o) => n + o._count.events, 0),
      spent,
      average: valid.length ? Math.round(spent / valid.length) : 0,
      lastOrderAt: last?.toISOString(),
      firstOrderAt: valid.at(-1)?.createdAt.toISOString(),
      segment,
    };
  };
}

export async function customerPage<D>(
  prisma: PrismaService,
  f: CustomerPageQuery,
  toDto: (c: Customer) => D,
) {
  const now = Date.now();
  const [customers, stats] = await Promise.all([
    prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }),
    statsByPhone(prisma, now),
  ]);
  const rows = customers.map((c) => ({ c, s: stats(c.phone) }));

  const counts: Record<string, number> = {
    all: rows.length,
    blocked: rows.filter((r) => r.c.blocked).length,
  };
  for (const seg of SEGMENTS)
    counts[seg] = rows.filter((r) => r.s.segment === seg).length;
  const buyers = rows.filter((r) => r.s.orderCount > 0);
  const summary = {
    customers: rows.length,
    // Khách mới = đơn hợp lệ đầu tiên trong 30 ngày (giờ VN, gồm hôm nay) — cùng cách đếm với Tổng quan
    newIn30: rows.filter((r) => r.s.firstOrderAt && vnDay(new Date(r.s.firstOrderAt)) >= vnDay(new Date(now - 29 * DAY))).length,
    buyers: buyers.length,
    returning: buyers.filter((r) => r.s.orderCount > 1).length,
    spentTotal: buyers.reduce((s, r) => s + r.s.spent, 0),
  };
  const tags = [...new Set(rows.flatMap((r) => r.c.tags))].sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );

  // Tìm theo tên (không dấu), email hoặc từ 3 số điện thoại
  const q = fold(f.q?.trim() ?? '');
  const digits = phoneKey(f.q ?? '');
  const segment = f.segment ?? 'all';
  const account = f.account ?? 'all';
  const filtered = rows
    .filter(({ c, s }) =>
      segment === 'blocked'
        ? c.blocked
        : segment === 'all' || s.segment === segment,
    )
    .filter(
      ({ c }) => account === 'all' || (account === 'account') === c.hasAccount,
    )
    .filter(({ c }) => !f.tag || c.tags.includes(f.tag))
    .filter(
      ({ c }) =>
        !q ||
        fold(c.name).includes(q) ||
        fold(c.email).includes(q) ||
        (digits.length >= 3 && phoneKey(c.phone).includes(digits)),
    )
    .sort((a, b) => {
      if (f.sort === 'spent') return b.s.spent - a.s.spent;
      if (f.sort === 'orders') return b.s.orderCount - a.s.orderCount;
      if (f.sort === 'newest')
        return b.c.createdAt.getTime() - a.c.createdAt.getTime();
      // Mua gần đây: khách chưa mua xuống cuối
      return (b.s.lastOrderAt ?? '').localeCompare(a.s.lastOrderAt ?? '');
    });

  const limit = f.limit ?? 10;
  const page = f.page ?? 1;
  const items = filtered
    .slice((page - 1) * limit, page * limit)
    .map(({ c, s }) => ({ customer: toDto(c), stats: s }));
  return { items, total: filtered.length, counts, summary, tags };
}
