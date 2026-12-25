// Đơn đang mở còn dùng sản phẩm / nguyên liệu: chặn xóa (docs/pages/products.md#xóa-sản-phẩm), giống bo/src/lib/orders/usage.ts.
// Nến có sẵn không chụp công thức trên đơn: sản phẩm mất thì Bắt đầu làm không trừ Kho, giá vốn chốt 0 ₫
import { ConflictException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { suppliesFromDb } from './supplies.js';

type Tx = Prisma.TransactionClient;
const codes = (list: { code: string }[]) =>
  `${list.length} đơn đang mở (${list
    .slice(0, 5)
    .map((o) => o.code)
    .join(', ')}${list.length > 5 ? '…' : ''})`;

export async function assertProductsFree(tx: Tx, ids: string[]) {
  const open = await tx.order.findMany({
    where: { status: { notIn: ['completed', 'cancelled'] }, items: { some: { productId: { in: ids } } } },
    select: { code: true },
    orderBy: { createdAt: 'desc' },
  });
  if (open.length) throw new ConflictException(`Còn ${codes(open)} — hoàn tất hoặc hủy trước. Muốn ngừng bán thì tắt Đang bán.`);
}

// Nguyên liệu trong nến theo yêu cầu / vật dụng của đơn chưa làm (chưa trừ Kho)
export async function assertMaterialFree(tx: Tx, id: string) {
  const orders = await tx.order.findMany({
    where: { status: { in: ['pending', 'paid'] } },
    select: { code: true, supplies: true, items: { select: { recipe: true } } },
    orderBy: { createdAt: 'desc' },
  });
  const uses = (list: unknown) => Array.isArray(list) && (list as { materialId?: string }[]).some((r) => r.materialId === id);
  const open = orders.filter((o) => uses(suppliesFromDb(o.supplies)) || o.items.some((i) => uses(i.recipe)));
  if (open.length) throw new ConflictException(`Còn ${codes(open)} cần nguyên liệu này — làm, sửa hoặc hủy đơn trước.`);
}

// Dòng nến có sẵn mà sản phẩm đã bị xóa: không còn công thức, không được làm như không tốn nguyên liệu
export async function assertProductsExist(tx: Tx, lines: { productId?: string | null; custom?: string | null; recipe?: unknown; name: string }[]) {
  const need = lines.filter((l) => l.productId && !l.custom && !l.recipe);
  const found = new Set((await tx.product.findMany({ where: { id: { in: need.map((l) => l.productId!) } }, select: { id: true } })).map((p) => p.id));
  const gone = need.filter((l) => !found.has(l.productId!)).map((l) => l.name);
  if (gone.length) throw new ConflictException(`Sản phẩm ${gone.join(', ')} đã bị xóa nên không còn công thức để trừ Kho và tính giá vốn — chọn sản phẩm khác.`);
}
