// Trang Đơn hàng lọc / tìm / sắp xếp / phân trang ở BE (docs/pages/orders.md#lọc-ở-be).
// Giống bo/src/lib/orders/filters.ts (applyOrderFilters) và paymentState ở bo/src/lib/orders/labels.ts.
// Lọc trên vài cột nhẹ của mọi đơn, chỉ tải đầy đủ (sản phẩm, thanh toán, lịch sử…) các đơn của trang đang xem
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { phoneKey, slugify } from '../common/text.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { vnDay } from './money.js';
import { orderDto, withAll, type OrderRow } from './orders.map.js';

const STATUSES = ['pending', 'paid', 'producing', 'ready', 'shipping', 'delivery_failed', 'returning', 'returned', 'completed', 'cancelled'] as const;
const UNFINISHED: string[] = ['pending', 'paid', 'producing'];
const PAYMENTS = ['unpaid', 'later', 'deposit', 'paid', 'refunding', 'refunded'] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const list = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value);

// Đơn còn việc phải làm: chưa Hoàn tất / chưa hủy, hoặc còn tiền phải hoàn cho khách (kể cả đơn đã hủy / đã xong)
export const activeWhere: Prisma.OrderWhereInput = { OR: [{ status: { notIn: ['completed', 'cancelled'] } }, { refundDue: { gt: 0 }, refundAmount: null }] };

export class OrderPageQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsIn(['all', ...STATUSES]) status?: string;
  @IsOptional() @IsIn(PAYMENTS) payment?: (typeof PAYMENTS)[number];
  @IsOptional() @Matches(DAY) from?: string;
  @IsOptional() @Matches(DAY) to?: string;
  @IsOptional() @IsIn(['newest', 'ready-soon', 'total-desc']) sort?: 'newest' | 'ready-soon' | 'total-desc';
  // Chỉ đơn trễ hạn làm: chưa làm xong, ngày làm xong trước hôm nay
  @IsOptional() @IsIn(['1']) late?: '1';
  // Chỉ đơn sỉ
  @IsOptional() @IsIn(['1']) wholesale?: '1';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  // 5000: Xuất Excel lấy mọi đơn khớp bộ lọc
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5000) limit?: number;
  // Các trang khác lấy đúng phần đơn cần: đơn của một khách (SĐT), đơn dùng một mã giảm giá, đơn theo mã (nhập Excel), theo id (chuyến giao)
  @IsOptional() @IsString() @MaxLength(20) phone?: string;
  @IsOptional() @IsString() @MaxLength(50) discount?: string;
  @IsOptional() @Transform(list) @IsArray() @ArrayMaxSize(2000) @IsString({ each: true }) codes?: string[];
  @IsOptional() @Transform(list) @IsArray() @ArrayMaxSize(500) @IsString({ each: true }) ids?: string[];
}

const light = {
  id: true,
  code: true,
  status: true,
  customerName: true,
  customerPhone: true,
  trackingCode: true,
  total: true,
  discountCode: true,
  paymentPlan: true,
  refundAmount: true,
  refundDue: true,
  readyDate: true,
  isTest: true,
  wholesale: true,
  createdAt: true,
  payments: { select: { amount: true, status: true } },
} satisfies Prisma.OrderSelect;
type Light = Prisma.OrderGetPayload<{ select: typeof light }>;

const paid = (o: Light) => o.payments.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0);
function paymentState(o: Light): (typeof PAYMENTS)[number] {
  if (o.refundAmount !== null || o.payments.some((p) => p.status === 'refunded')) return 'refunded';
  if (o.refundDue) return 'refunding';
  const p = paid(o);
  // Đơn 0 ₫ (gửi bù khiếu nại) không có gì để thu
  if (p <= 0) return o.total > 0 ? (o.paymentPlan === 'later' ? 'later' : 'unpaid') : 'paid';
  return p >= o.total ? 'paid' : 'deposit';
}

export async function orderPage(prisma: PrismaService, f: OrderPageQuery) {
  const all = await prisma.order.findMany({
    select: light,
    orderBy: { createdAt: 'desc' },
  });
  const today = vnDay(new Date());
  const isLate = (o: Light) => !o.isTest && UNFINISHED.includes(o.status) && o.readyDate < today;

  // Số theo tab trạng thái + thẻ số liệu: tính trên mọi đơn (không theo bộ lọc)
  const counts: Record<string, number> = { all: all.length };
  for (const s of STATUSES) counts[s] = 0;
  for (const o of all) counts[o.status]++;
  const summary = {
    late: all.filter(isLate).length,
    toCollect: all.filter((o) => !o.isTest && !['pending', 'cancelled'].includes(o.status)).reduce((s, o) => s + Math.max(0, o.total - paid(o)), 0),
  };

  // Tìm theo mã đơn, mã vận đơn, tên khách (không dấu) hoặc từ 3 số điện thoại
  const q = slugify(f.q ?? '');
  const qDigits = phoneKey(f.q ?? '');
  // Chỉ gõ ký tự đặc biệt (vd "%"): không khớp đơn nào, không phải "chưa tìm gì"
  const blank = !f.q?.trim();
  const phone = f.phone && phoneKey(f.phone);
  const codes = f.codes && new Set(f.codes.map((c) => c.trim().toUpperCase()));
  const idSet = f.ids && new Set(f.ids);
  const filtered = all
    .filter((o) => (!phone || phoneKey(o.customerPhone) === phone) && (!f.discount || o.discountCode === f.discount) && (!codes || codes.has(o.code.toUpperCase())) && (!idSet || idSet.has(o.id)))
    .filter((o) => !f.status || f.status === 'all' || o.status === f.status)
    // Sắp tới hạn làm: chỉ đơn chưa làm xong (chọn riêng một tab trạng thái thì theo tab)
    .filter((o) => f.sort !== 'ready-soon' || (f.status && f.status !== 'all') || UNFINISHED.includes(o.status))
    .filter((o) => !f.late || isLate(o))
    .filter((o) => !f.wholesale || o.wholesale !== null)
    .filter((o) => !f.payment || paymentState(o) === f.payment)
    .filter((o) => (!f.from || vnDay(o.createdAt) >= f.from) && (!f.to || vnDay(o.createdAt) <= f.to))
    .filter(
      (o) =>
        blank ||
        (!!q && (slugify(o.code).includes(q) || slugify(o.trackingCode ?? '').includes(q) || slugify(o.customerName).includes(q))) ||
        (qDigits.length >= 3 && phoneKey(o.customerPhone).includes(qDigits)),
    )
    .sort((a, b) => (f.sort === 'ready-soon' ? a.readyDate.localeCompare(b.readyDate) : f.sort === 'total-desc' ? b.total - a.total : 0));

  const limit = f.limit ?? 10;
  const page = f.page ?? 1;
  const ids = filtered.slice((page - 1) * limit, page * limit).map((o) => o.id);
  const rows = (await prisma.order.findMany({
    where: { id: { in: ids } },
    include: withAll,
  })) as OrderRow[];
  const byId = new Map(rows.map((r) => [r.id, r]));
  return {
    items: ids.map((id) => orderDto(byId.get(id)!)),
    total: filtered.length,
    counts,
    summary,
  };
}
