// Hàng có sẵn (docs/pages/products.md#hàng-có-sẵn): nến trưng bày đã làm xong mà đơn bị hủy thì cộng vào Product.readyStock.
// Bắt đầu làm lấy số này trước — phần đó không trừ nguyên liệu, vì đã trừ ở đơn cũ
import type { Tx } from './orders.service.js';

type Line = { productId?: string | null; custom?: string | null; recipe?: unknown; quantity: number };
const readyMade = (l: Line) => !!l.productId && !l.custom && !l.recipe;

// Số cây mỗi dòng lấy được từ hàng có sẵn (theo thứ tự dòng)
export async function readyFor<T extends Line>(tx: Tx, lines: T[]) {
  const ids = [...new Set(lines.filter(readyMade).map((l) => l.productId!))];
  const rows = ids.length ? await tx.product.findMany({ where: { id: { in: ids }, readyStock: { gt: 0 } }, select: { id: true, readyStock: true } }) : [];
  const left = new Map(rows.map((p) => [p.id, p.readyStock]));
  return lines.map((line) => {
    const take = readyMade(line) ? Math.min(left.get(line.productId!) ?? 0, line.quantity) : 0;
    if (take) left.set(line.productId!, left.get(line.productId!)! - take);
    return { line, take };
  });
}

// Các dòng còn phải làm mới
export const toMake = async <T extends Line>(tx: Tx, lines: T[]) => (await readyFor(tx, lines)).map(({ line, take }) => ({ ...line, quantity: line.quantity - take }));

// Đơn đã làm xong mà hủy: cất lại các cây trưng bày để bán. Trả số cây
export async function keepReady(tx: Tx, items: Line[]) {
  let count = 0;
  for (const i of items.filter(readyMade)) {
    const { count: found } = await tx.product.updateMany({ where: { id: i.productId! }, data: { readyStock: { increment: i.quantity } } });
    if (found) count += i.quantity;
  }
  return count;
}

// Hủy đơn chưa làm / nhập trùng: trả lại đúng số đã lấy
export async function returnReady(tx: Tx, orderId: string) {
  const items = await tx.orderItem.findMany({ where: { orderId, fromStock: { gt: 0 } } });
  for (const i of items) {
    if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { readyStock: { increment: i.fromStock } } });
    await tx.orderItem.update({ where: { id: i.id }, data: { fromStock: 0 } });
  }
}
