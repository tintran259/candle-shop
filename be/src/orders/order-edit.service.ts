// Sửa đơn sau khi tạo (docs/pages/orders.md#sửa-đơn) — giống applyEdit ở bo/src/lib/orders/edit.ts.
// Trước khi Bắt đầu làm sửa được cả sản phẩm và mã giảm giá; sau đó chỉ còn liên hệ, địa chỉ, giao hàng, ngày làm xong, ghi chú
import { BadRequestException, Injectable } from '@nestjs/common';
import { areaFromDb, areaToDb } from '../common/address-area.js';
import { Prisma } from '../generated/prisma/client.js';
import { DEFAULT_DEPOSIT, depositAmount, formatMoney, viDate } from './money.js';
import type { EditOrderDto } from './orders.dto.js';
import { addEvent, itemDto, orderDto } from './orders.map.js';
import { OrdersService } from './orders.service.js';
import { assertAvailable } from './order-stock.js';
import { withResale } from './resale.js';
import { cleanSupplies, suppliesCharge, suppliesFromDb, suppliesText, supplyNeeds } from './supplies.js';

export const itemsEditable = (s: string) => s === 'pending' || s === 'paid';
const orderEditable = (s: string) => s !== 'completed' && s !== 'cancelled';
const clean = (s?: string) => s?.trim() || null;
// So giá / mô tả / công thức, không phụ thuộc thứ tự khóa (jsonb của Postgres tự sắp lại khóa)
type Item = { price: number; custom?: string | null; recipe?: unknown };
const configText = (items: Item[]) =>
  JSON.stringify(items.map((i) => [i.price, i.custom ?? null, ((i.recipe ?? []) as { materialId: string; quantity: number }[]).map((r) => [r.materialId, r.quantity])]));
const wholesaleText = (w: number | null) => (w === null ? 'Chuyển sang bán lẻ' : `Bán sỉ: chiết khấu ${w}%`);
const itemsText = (items: { name: string; quantity: number; unit?: string | null }[]) => items.map((i) => `${i.name}${i.unit ? ` (${i.unit})` : ''} ×${i.quantity}`).join(', ');

@Injectable()
export class OrderEditService {
  constructor(private readonly orders: OrdersService) {}

  // Trả đơn sau khi sửa và danh sách thay đổi (ghi vào lịch sử). Không đổi gì thì changes rỗng, không ghi gì
  async edit(id: string, dto: EditOrderDto, by: string) {
    const settings = await this.orders.settings.get();
    return this.orders.prisma.$transaction(async (tx) => {
      const o = await this.orders.load(tx, id);
      if (!orderEditable(o.status)) throw new BadRequestException('Đơn đã hoàn tất hoặc đã hủy — không sửa được.');
      const canItems = itemsEditable(o.status) && !!dto.lines;
      if (dto.lines && !canItems) throw new BadRequestException('Đơn đã bắt đầu làm — không sửa sản phẩm được nữa.');
      const shipping = dto.shippingMethod && dto.shippingMethod !== o.shippingMethod ? settings.shippingOptions.find((x) => x.id === dto.shippingMethod) : undefined;
      if (dto.shippingMethod && dto.shippingMethod !== o.shippingMethod && !shipping) throw new BadRequestException('Không có phương thức giao này.');
      const carrier = !o.shipCarrierId && dto.carrierId && dto.carrierId !== o.carrierId ? settings.carriers.find((c) => c.id === dto.carrierId) : undefined;
      if (!o.shipCarrierId && dto.carrierId && dto.carrierId !== o.carrierId && !carrier) throw new BadRequestException('Không có đơn vị vận chuyển này.');
      const shippingFee = dto.shippingFee ?? o.shippingFee;

      let subtotal = o.subtotal;
      let discount = o.discount;
      let discountCode = o.discountCode;
      let discountId: string | null = null;
      let items = o.items.map((i) => itemDto(o.id, i));
      let newItems: Awaited<ReturnType<OrdersService['items']>> = [];
      // Vật dụng kèm đơn đổi cùng sản phẩm (trước khi Bắt đầu làm); không gửi thì giữ nguyên
      const supplies = canItems && dto.supplies ? await cleanSupplies(tx, dto.supplies) : undefined;
      const wholesale = canItems && dto.wholesale !== undefined ? dto.wholesale : o.wholesale;
      if (canItems) {
        const lines = await withResale(tx, dto.lines!);
        if (!dto.allowShort)
          await assertAvailable(tx, [...lines.map((l) => ({ productId: l.productId, recipe: l.recipe, quantity: l.quantity })), ...supplyNeeds(dto.supplies ?? suppliesFromDb(o.supplies))], o.id);
        const d = await this.orders.discount(tx, { code: dto.discountCode, lines, shippingFee, phone: dto.customer.phone, selfId: o.id, relaxedCode: o.discountCode, wholesale });
        // Tạm tính gồm vật dụng có tính tiền khách
        subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0) + suppliesCharge(supplies ?? suppliesFromDb(o.supplies));
        discount = d.amount;
        discountCode = d.code;
        discountId = d.id;
        newItems = await this.orders.items(tx, o.id, lines);
        items = newItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price, custom: i.custom ?? undefined, recipe: i.recipe, unit: i.unit ?? undefined })) as typeof items;
      }
      const total = Math.max(0, subtotal - discount + shippingFee);

      const next = {
        customerName: dto.customer.name.trim(),
        customerPhone: dto.customer.phone.trim(),
        customerEmail: dto.customer.email?.trim() ?? '',
        shippingAddress: dto.shippingAddress.trim(),
        shippingArea: areaToDb(dto.shippingArea),
        readyDate: dto.readyDate,
        note: clean(dto.note),
        internalNote: clean(dto.internalNote),
      };
      const changes: string[] = [];
      const diff = (label: string, before: unknown, after: unknown, show = true) => {
        if (before !== after) changes.push(show && after ? `${label}: ${String(after as string)}` : label);
      };
      diff('Tên khách', o.customerName, next.customerName);
      diff('Số điện thoại', o.customerPhone, next.customerPhone);
      diff('Email', o.customerEmail, next.customerEmail);
      diff('Địa chỉ giao', o.shippingAddress, next.shippingAddress);
      if (shipping) changes.push(`Giao hàng: ${shipping.name} (${shipping.days} ngày)`);
      if (carrier) changes.push(`Đơn vị vận chuyển: ${carrier.name}`);
      if (shippingFee !== o.shippingFee) changes.push(`Phí giao: ${formatMoney(shippingFee)}`);
      if (o.readyDate !== next.readyDate) changes.push(`Ngày làm xong: ${viDate(next.readyDate)}`);
      const before = o.items.map((i) => itemDto(o.id, i));
      if (canItems && itemsText(before) !== itemsText(items)) changes.push(`Sản phẩm: ${itemsText(items)}`);
      else if (canItems && configText(before) !== configText(items)) changes.push('Cấu hình sản phẩm');
      if (wholesale !== o.wholesale) changes.push(wholesaleText(wholesale));
      if (supplies && suppliesText(supplies) !== suppliesText(suppliesFromDb(o.supplies))) changes.push(`Vật dụng kèm đơn: ${suppliesText(supplies)}`);
      if ((o.discountCode ?? '') !== (discountCode ?? '')) changes.push(discountCode ? `Mã giảm giá: ${discountCode}` : 'Bỏ mã giảm giá');
      diff('Ghi chú của khách', o.note, next.note, false);
      diff('Ghi chú nội bộ', o.internalNote, next.internalNote, false);
      if (total !== o.total) changes.push(`Tổng ${formatMoney(o.total)} → ${formatMoney(total)}`);
      if (!changes.length) {
        // Chỉ đổi mã hành chính (chữ địa chỉ giữ nguyên, vd vừa chọn phường cho đơn cũ): lưu lặng lẽ, không ghi lịch sử
        if (JSON.stringify(areaFromDb(o.shippingArea) ?? null) === JSON.stringify(areaFromDb(dto.shippingArea && areaToDb(dto.shippingArea)) ?? null)) return { order: orderDto(o), changes };
        await tx.order.update({ where: { id }, data: { shippingArea: next.shippingArea } });
        return { order: orderDto(await this.orders.load(tx, id)), changes };
      }

      await tx.order.update({
        where: { id },
        data: {
          ...next,
          ...(shipping && { shippingMethod: shipping.id, shippingName: `${shipping.name} (${shipping.days} ngày)`, shippingDays: shipping.days }),
          ...(carrier && { carrierId: carrier.id, carrierName: carrier.name }),
          subtotal,
          discount,
          discountCode,
          wholesale,
          shippingFee,
          total,
          updatedAt: new Date(),
          ...(canItems && { items: { deleteMany: {}, createMany: { data: newItems } } }),
          ...(supplies && { supplies: supplies.length ? supplies : Prisma.DbNull }),
        },
      });
      // Chưa thanh toán: khoản đang chờ thu đổi theo tổng mới (cọc theo % lúc tạo đơn)
      if (o.status === 'pending' && o.paymentPlan !== 'later') {
        const amount = o.paymentPlan === 'deposit' ? depositAmount(Math.max(0, subtotal - discount), o.depositPercent ?? DEFAULT_DEPOSIT) : total;
        await tx.payment.updateMany({ where: { orderId: id, status: 'pending' }, data: { amount } });
      }
      // Đổi mã: trả lượt mã cũ, tính lượt mã mới
      if (o.discountCode !== discountCode) {
        await this.orders.releaseDiscount(tx, o.discountCode);
        if (discountId) await tx.discount.update({ where: { id: discountId }, data: { used: { increment: 1 } } });
      }
      await this.orders.ensureProfile(tx, o.id, dto.customer);
      await addEvent(tx, id, { status: o.status, kind: 'edit', note: `Sửa đơn · ${changes.join(' · ')}`, by });
      return { order: orderDto(await this.orders.load(tx, id)), changes };
    });
  }
}
