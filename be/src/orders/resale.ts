// Nguyên liệu bán lại trong đơn sỉ (docs/pages/orders.md#đơn-sỉ): bán theo kg / 100 ml / cái như bảng giá sỉ, trừ thẳng vào Kho.
// Lưu như một dòng có công thức (1 đơn vị bán = n g / ml / cái) nên giữ / trừ Kho và giá vốn tính chung với nến; OrderItem.unit đánh dấu dòng này
import { BadRequestException } from '@nestjs/common';
import { roundQty } from '../common/costs.js';
import type { OrderItem, Prisma } from '../generated/prisma/client.js';
import { movementId } from '../materials/materials.map.js';
import type { LineDto } from './orders.dto.js';

type Tx = Prisma.TransactionClient;
type Recipe = { materialId: string; quantity: number }[];

const SALE_UNIT = { g: { factor: 1000, label: 'kg' }, ml: { factor: 100, label: '100 ml' }, pcs: { factor: 1, label: 'cái' } } as const;

// Dòng nguyên liệu gửi lên chỉ có materialId: BE tự lấy tên, đơn vị bán và lượng trừ Kho. Dòng nến giữ nguyên
export async function withResale(tx: Tx, lines: LineDto[]) {
  const ids = lines.filter((l) => l.kind === 'material').map((l) => l.materialId ?? '');
  if (!ids.length) return lines;
  const materials = await tx.material.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, unit: true } });
  return lines.map((l, i) => {
    if (l.kind !== 'material') return l;
    const m = materials.find((x) => x.id === l.materialId);
    if (!m) throw new BadRequestException(`Dòng ${i + 1}: nguyên liệu không còn trong Kho.`);
    const { factor, label } = SALE_UNIT[m.unit];
    return { ...l, productId: undefined, custom: undefined, name: m.name, unit: label, recipe: [{ materialId: m.id, quantity: factor }] };
  });
}

// Đơn chỉ có nguyên liệu bán lại: không có gì phải làm, hủy thì hoàn hết về Kho
export const resaleOnly = (items: OrderItem[]) => items.length > 0 && items.every((i) => i.unit);

// Hủy đơn mà nến đã làm (hoặc làm hỏng): nguyên liệu bán lại vẫn còn nguyên nên hoàn riêng phần này về Kho, không quá số đã trừ của đơn.
// Trả số nguyên liệu và giá nhập của phần đã hoàn
export async function restoreResale(tx: Tx, order: { code: string; items: OrderItem[] }, by: string) {
  const back = new Map<string, number>();
  for (const i of order.items.filter((x) => x.unit)) for (const r of (i.recipe as Recipe | null) ?? []) back.set(r.materialId, roundQty((back.get(r.materialId) ?? 0) + r.quantity * i.quantity));
  if (!back.size) return { count: 0, cost: 0 };
  const moves = await tx.stockMovement.groupBy({ by: ['materialId'], where: { orderCode: order.code, materialId: { in: [...back.keys()] } }, _sum: { change: true } });
  let count = 0;
  let cost = 0;
  for (const mv of moves) {
    const amount = Math.min(back.get(mv.materialId)!, -(mv._sum.change ?? 0));
    if (amount <= 0) continue;
    const m = await tx.material.findUnique({ where: { id: mv.materialId } });
    if (!m) continue;
    await tx.stockMovement.create({
      data: { id: movementId(), materialId: m.id, type: 'in', change: amount, after: roundQty(m.stock + amount), note: 'Hoàn kho do hủy đơn', orderCode: order.code, by, at: new Date() },
    });
    await tx.material.update({ where: { id: m.id }, data: { stock: roundQty(m.stock + amount) } });
    count++;
    cost += amount * (m.unitCost ?? 0);
  }
  return { count, cost: Math.round(cost) };
}
