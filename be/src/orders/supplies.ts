// Vật dụng kèm đơn (hộp đóng gói, thiệp…, docs/pages/orders.md#vật-dụng-kèm-đơn): nguyên liệu trong Kho đi kèm cả đơn.
// Giữ / trừ / hoàn Kho như nguyên liệu của nến (một dòng công thức × 1) nên giá nhập luôn vào giá vốn đơn.
// price: có = tính tiền khách (giá 1 đơn vị, cộng price × quantity vào tạm tính); không có = tặng, shop chịu
import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { roundQty } from '../common/costs.js';
import type { NeedLine } from './order-stock.js';

type Tx = Prisma.TransactionClient;
export type Supply = { materialId: string; name: string; quantity: number; price?: number };
type SupplyInput = { materialId: string; quantity: number; price?: number };

export const suppliesFromDb = (v: unknown): Supply[] => (Array.isArray(v) ? (v as Supply[]) : []);

// Dòng nhu cầu Kho của vật dụng — ghép vào dòng sản phẩm khi kiểm tra / giữ / trừ
export const supplyNeeds = (list: { materialId: string; quantity: number }[] | undefined): NeedLine[] => (list?.length ? [{ recipe: list, quantity: 1 }] : []);

export const suppliesText = (list: Supply[]) => list.map((s) => `${s.name} ×${s.quantity}${s.price !== undefined ? ` (${s.price.toLocaleString('vi-VN')} ₫)` : ''}`).join(', ') || 'không có';

// Tiền khách trả cho vật dụng có tính tiền — cộng vào tạm tính
export const suppliesCharge = (list: SupplyInput[] | undefined) => (list ?? []).reduce((s, x) => s + (x.price !== undefined ? Math.round(x.price * x.quantity) : 0), 0);

// Gửi lên → lưu: gộp nguyên liệu trùng, nguyên liệu phải có trong Kho, chụp tên lúc tạo (nguyên liệu bị xóa sau vẫn đọc được)
export async function cleanSupplies(tx: Tx, list: SupplyInput[] | undefined): Promise<Supply[]> {
  if (!list?.length) return [];
  const merged = new Map<string, number>();
  const prices = new Map<string, number>();
  for (const s of list) {
    merged.set(s.materialId, roundQty((merged.get(s.materialId) ?? 0) + s.quantity));
    if (s.price !== undefined) prices.set(s.materialId, s.price);
  }
  const materials = await tx.material.findMany({ where: { id: { in: [...merged.keys()] } }, select: { id: true, name: true } });
  return [...merged].map(([materialId, quantity]) => {
    const m = materials.find((x) => x.id === materialId);
    if (!m) throw new BadRequestException('Vật dụng kèm đơn: có nguyên liệu không còn trong Kho.');
    const price = prices.get(materialId);
    return { materialId, name: m.name, quantity, ...(price !== undefined && { price }) };
  });
}
