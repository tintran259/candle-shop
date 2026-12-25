// Nguyên liệu của đơn (docs/pages/inventory.md#giữ-nguyên-liệu): đơn Đã thanh toán giữ nguyên liệu (không đổi tồn, đơn khác
// không dùng được), Bắt đầu làm thì trừ Kho (phiếu "Theo đơn hàng"), hủy đơn chưa làm thì hoàn đúng lượng đã trừ
import { ConflictException } from '@nestjs/common';
import type { Material, Prisma } from '../generated/prisma/client.js';
import { movementId } from '../materials/materials.map.js';
import { roundQty } from '../common/costs.js';
import { assertProductsExist } from './order-usage.js';
import { readyFor, toMake } from './ready-stock.js';
import { suppliesFromDb, supplyNeeds } from './supplies.js';

type Tx = Prisma.TransactionClient;
type Recipe = { materialId: string; quantity: number }[];
export type NeedLine = { productId?: string | null; recipe?: unknown; quantity: number };
export type Shortage = { materialId: string; name: string; need: number; available: number };

const UNIT = { g: 'g', ml: 'ml', pcs: 'cái' } as const;
const num = (n: number) => n.toLocaleString('vi-VN');

// Tổng nguyên liệu: dòng có công thức chụp trên đơn thì theo đó, nến có sẵn theo công thức sản phẩm. Chỉ tính nguyên liệu theo dõi tồn
export async function linesNeeds(tx: Tx, lines: NeedLine[]) {
  const productIds = [...new Set(lines.filter((l) => !l.recipe && l.productId).map((l) => l.productId!))];
  const products = await tx.productRecipeLine.findMany({ where: { productId: { in: productIds } } });
  const needs = new Map<string, number>();
  for (const l of lines) {
    const recipe: Recipe = Array.isArray(l.recipe) ? (l.recipe as Recipe) : products.filter((r) => r.productId === l.productId);
    for (const r of recipe) if (r.quantity > 0) needs.set(r.materialId, roundQty((needs.get(r.materialId) ?? 0) + r.quantity * l.quantity));
  }
  const materials = await tx.material.findMany({ where: { id: { in: [...needs.keys()] }, tracked: true } });
  for (const id of needs.keys()) if (!materials.some((m) => m.id === id)) needs.delete(id);
  return { needs, materials };
}

// Đang giữ cho các đơn Đã thanh toán (trừ đơn đang sửa)
export const heldNeeds = (tx: Tx, excludeId?: string) => needsOf(tx, { status: 'paid', ...(excludeId && { id: { not: excludeId } }) });

// Phần giữ cho các đơn xác nhận TRƯỚC đơn này: đơn xác nhận sau không được lấy hàng của họ lúc Bắt đầu làm
async function heldBefore(tx: Tx, orderId: string) {
  const rows = await tx.order.findMany({
    where: { OR: [{ status: 'paid' }, { id: orderId }] },
    select: { id: true, createdAt: true, events: { where: { status: 'paid', OR: [{ kind: 'status' }, { kind: null }] }, orderBy: { at: 'asc' }, take: 1, select: { at: true } } },
  });
  const time = (o: (typeof rows)[number]) => (o.events[0]?.at ?? o.createdAt).getTime();
  const me = rows.find((o) => o.id === orderId)!;
  const before = rows.filter((o) => o.id !== orderId && (time(o) < time(me) || (time(o) === time(me) && o.id < orderId)));
  return needsOf(tx, { id: { in: before.map((o) => o.id) } });
}

async function needsOf(tx: Tx, where: Prisma.OrderWhereInput) {
  const items = await tx.orderItem.findMany({ where: { order: where }, select: { productId: true, recipe: true, quantity: true } });
  const orders = await tx.order.findMany({ where, select: { supplies: true } });
  return (await linesNeeds(tx, [...items, ...orders.flatMap((o) => supplyNeeds(suppliesFromDb(o.supplies)))])).needs;
}

// Không cần thêm (need = 0, vd cây có sẵn lấy hết) thì không thiếu, kể cả khi phần còn dùng được đang âm vì đơn khác
const shortages = (needs: Map<string, number>, materials: Material[], held?: Map<string, number>): Shortage[] =>
  materials.flatMap((m) => {
    const need = needs.get(m.id) ?? 0;
    const available = m.stock - (held?.get(m.id) ?? 0);
    return need > 0 && need > available ? [{ materialId: m.id, name: m.name, need, available }] : [];
  });

const shortText = (list: Shortage[], materials: Material[]) =>
  list.map((s) => `${s.name} (cần ${num(s.need)} ${UNIT[materials.find((m) => m.id === s.materialId)!.unit]}, còn ${num(s.available)})`).join(', ');

// Tạo / sửa đơn: thiếu nguyên liệu (tồn − đang giữ, sau khi dùng cây có sẵn) thì báo 409 kèm shortages.
// BO hỏi "Vẫn nhận đơn" rồi gửi lại allowShort — Bắt đầu làm vẫn phải đủ
export async function assertAvailable(tx: Tx, lines: NeedLine[], excludeId?: string) {
  const { needs, materials } = await linesNeeds(tx, await toMake(tx, lines));
  if (!needs.size) return;
  const short = shortages(needs, materials, await heldNeeds(tx, excludeId));
  if (short.length) throw new ConflictException({ message: `Kho không đủ ${shortText(short, materials)} — mua thêm rồi làm, hoặc giảm số lượng.`, shortages: short });
}

// Bắt đầu làm: đủ tồn (không kể phần giữ cho đơn xác nhận trước) thì trừ, mỗi nguyên liệu một phiếu. Trả giá vốn nguyên liệu chốt theo giá nhập lúc này
export async function consumeOrder(tx: Tx, order: { id: string; code: string }, by: string) {
  const items = await tx.orderItem.findMany({ where: { orderId: order.id }, orderBy: { sortOrder: 'asc' }, select: { id: true, name: true, productId: true, custom: true, recipe: true, quantity: true } });
  await assertProductsExist(tx, items);
  const row = await tx.order.findUnique({ where: { id: order.id }, select: { supplies: true } });
  const supplies = supplyNeeds(suppliesFromDb(row?.supplies));
  // Cây có sẵn lấy trước: không trừ nguyên liệu, nhưng giá vốn vẫn tính đủ (đơn hủy cũ không chịu phần này)
  const ready = await readyFor(tx, items);
  const { needs, materials } = await linesNeeds(tx, [...ready.map(({ line, take }) => ({ ...line, quantity: line.quantity - take })), ...supplies]);
  const full = await linesNeeds(tx, [...items, ...supplies]);
  const short = needs.size ? shortages(needs, materials, await heldBefore(tx, order.id)) : [];
  if (short.length) throw new ConflictException({ message: `Kho không đủ để bắt đầu làm: ${shortText(short, materials)} (đã trừ phần giữ cho đơn xác nhận trước).`, shortages: short });
  for (const { line, take } of ready.filter((r) => r.take)) {
    // Hai đơn cùng lấy một lúc: chỉ một đơn được
    const { count } = await tx.product.updateMany({ where: { id: line.productId!, readyStock: { gte: take } }, data: { readyStock: { decrement: take } } });
    if (!count) throw new ConflictException('Số nến có sẵn vừa đổi ở nơi khác — bấm lại.');
    await tx.orderItem.update({ where: { id: line.id }, data: { fromStock: take } });
  }
  const at = new Date();
  for (const m of materials) {
    const need = needs.get(m.id) ?? 0;
    if (!need) continue;
    await tx.stockMovement.create({
      data: { id: movementId(), materialId: m.id, type: 'order', change: -need, after: roundQty(m.stock - need), note: `Đơn ${order.code}`, orderCode: order.code, by, at },
    });
    await tx.material.update({ where: { id: m.id }, data: { stock: roundQty(m.stock - need) } });
  }
  return Math.round(full.materials.reduce((s, m) => s + full.needs.get(m.id)! * (m.unitCost ?? 0), 0));
}

// Hủy đơn chưa làm: hoàn đúng lượng đã ghi trong phiếu của đơn, không tính lại từ công thức. Trả số nguyên liệu được hoàn
export async function restoreOrder(tx: Tx, code: string, by: string) {
  const moves = await tx.stockMovement.groupBy({ by: ['materialId'], where: { orderCode: code }, _sum: { change: true } });
  let count = 0;
  for (const mv of moves) {
    const amount = -(mv._sum.change ?? 0);
    if (amount <= 0) continue;
    const m = await tx.material.findUnique({ where: { id: mv.materialId } });
    if (!m) continue;
    await tx.stockMovement.create({
      data: { id: movementId(), materialId: m.id, type: 'in', change: amount, after: roundQty(m.stock + amount), note: 'Hoàn kho do hủy đơn', orderCode: code, by, at: new Date() },
    });
    await tx.material.update({ where: { id: m.id }, data: { stock: roundQty(m.stock + amount) } });
    count++;
  }
  return count;
}

// Đơn đã có phiếu trừ theo đơn chưa
export const hasConsumed = async (tx: Tx, code: string) => (await tx.stockMovement.count({ where: { orderCode: code, type: 'order' } })) > 0;
