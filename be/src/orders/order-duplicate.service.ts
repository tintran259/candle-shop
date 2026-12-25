// Hủy do nhập trùng (docs/pages/orders.md#đơn-nhập-trùng): đơn Hoàn tất chỉ là ghi trùng của một đơn khác — thực tế làm và giao một lần.
// Khác hủy thường: không có tiền thật để hoàn. Đơn thành Đã hủy, các khoản thu không tính nữa, bỏ phí vận chuyển, hoàn Kho, trả lượt mã
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { phoneKey } from '../common/text.js';
import { restoreOrder } from './order-stock.js';
import { returnReady } from './ready-stock.js';
import { addEvent, orderDto } from './orders.map.js';
import { OrdersService } from './orders.service.js';

const PAYMENT_NOTE = 'Đơn nhập trùng, không tính khoản này';

@Injectable()
export class OrderDuplicateService {
  constructor(private readonly orders: OrdersService) {}

  cancel(id: string, originalId: string, by: string) {
    return this.orders.prisma.$transaction(async (tx) => {
      const o = await this.orders.load(tx, id);
      if (o.status !== 'completed') throw new BadRequestException('Chỉ hủy do nhập trùng được đơn Hoàn tất — đơn khác dùng Hủy đơn.');
      if (o.replacementForId || o.complaints.length) throw new BadRequestException('Đơn có khiếu nại hoặc là đơn gửi bù — không hủy do nhập trùng được.');
      if (o.payments.some((p) => p.isRefund)) throw new BadRequestException('Đơn đã có khoản hoàn tiền — không hủy do nhập trùng được.');
      const original = await tx.order.findUnique({ where: { id: originalId } });
      if (!original) throw new NotFoundException('Không tìm thấy đơn đúng.');
      if (original.id === id) throw new BadRequestException('Chọn một đơn khác làm đơn đúng.');
      if (original.status === 'cancelled') throw new BadRequestException('Đơn đúng đã bị hủy — chọn đơn khác.');
      if (['pending', 'paid'].includes(original.status)) throw new BadRequestException('Đơn đúng phải là đơn đã làm hoặc đã giao — đơn chưa làm thì hủy đơn đó.');
      if (phoneKey(original.customerPhone) !== phoneKey(o.customerPhone)) throw new BadRequestException('Hai đơn phải cùng số điện thoại khách.');

      // Chỉ một lần hủy thắng khi hai máy bấm cùng lúc (không hoàn Kho hai lần)
      const reason = `Nhập trùng với đơn ${original.code}`;
      const { count } = await tx.order.updateMany({
        where: { id, status: 'completed' },
        data: { status: 'cancelled', cancelReason: reason, cancelOutcome: 'returned', shippingCost: null, updatedAt: new Date() },
      });
      if (!count) throw new BadRequestException('Đơn vừa được đổi ở nơi khác — tải lại rồi thử lại.');
      await tx.payment.updateMany({ where: { orderId: id }, data: { status: 'failed', note: PAYMENT_NOTE } });
      const restored = await restoreOrder(tx, o.code, by);
      await returnReady(tx, id);
      await this.orders.releaseDiscount(tx, o.discountCode);
      await addEvent(tx, id, { status: 'cancelled', note: `${reason} · không tính tiền, hoàn nguyên liệu đã trừ về Kho`, by });
      return { order: orderDto(await this.orders.load(tx, id)), restored };
    });
  }
}
