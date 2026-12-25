// Tổng quan (docs/pages/dashboard.md): BE chỉ gửi các đơn có thể rơi vào kỳ đang xem + kỳ trước — đặt, đổi, thu / hoàn tiền, khiếu nại từ ngày `since` —
// và đơn còn đang xử lý (tiền đã thu chưa tính doanh thu). BO tính số liệu như cũ trên phần đơn này (bo/src/lib/dashboard/stats.ts).
// firstDays: ngày đặt đơn hợp lệ đầu tiên của từng số điện thoại (đếm khách mới), chỉ các ngày từ `since`
import { Matches } from 'class-validator';
import { phoneKey } from '../common/text.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { vnDay } from './money.js';
import { activeWhere } from './order-page.js';
import { orderDto, withAll, type OrderRow } from './orders.map.js';

export class DashboardQuery {
  @Matches(/^\d{4}-\d{2}-\d{2}$/) since!: string;
}

export async function orderDashboard(prisma: PrismaService, since: string) {
  const gte = new Date(`${since}T00:00:00+07:00`);
  const rows = (await prisma.order.findMany({
    where: {
      isTest: false,
      OR: [
        { createdAt: { gte } },
        { updatedAt: { gte } },
        { refundAt: { gte } },
        { payments: { some: { createdAt: { gte } } } },
        { events: { some: { at: { gte } } } },
        { complaints: { some: { at: { gte } } } },
        activeWhere,
      ],
    },
    include: withAll,
    orderBy: { createdAt: 'desc' },
  })) as OrderRow[];
  // Đơn hợp lệ: không tính đơn hủy, đơn gửi bù khiếu nại, đơn thử (giống newCustomers ở BO)
  const valid = await prisma.order.findMany({ where: { status: { not: 'cancelled' }, replacementForId: null, isTest: false }, select: { customerPhone: true, createdAt: true } });
  const first = new Map<string, string>();
  for (const o of valid) {
    const key = phoneKey(o.customerPhone);
    const day = vnDay(o.createdAt);
    if (!first.has(key) || day < first.get(key)!) first.set(key, day);
  }
  return { orders: rows.map(orderDto), firstDays: [...first.values()].filter((d) => d >= since) };
}

// Tổng tiền đã giảm cho khách qua mã (đơn không hủy) — đầu trang Mã giảm giá
export async function discountSaved(prisma: PrismaService) {
  const r = await prisma.order.aggregate({ where: { discountCode: { not: null }, status: { not: 'cancelled' }, isTest: false }, _sum: { discount: true } });
  return { saved: r._sum.discount ?? 0 };
}
