// Vật dụng kèm đơn (hộp đóng gói, thiệp…, docs/pages/orders.md#vật-dụng-kèm-đơn): nguyên liệu trong Kho đi kèm cả đơn.
// Giữ / trừ / hoàn Kho như nguyên liệu của nến (một dòng công thức × 1) nên giá nhập luôn vào giá vốn đơn — giống be/src/orders/supplies.ts.
// price: có = tính tiền khách (giá 1 đơn vị, cộng price × quantity vào tạm tính); không có = tặng, shop chịu
import type { MaterialMap } from "@/lib/inventory/stock";
import { formatMoney } from "@/lib/format";
import { roundQty } from "@/lib/units";

// name: tên lúc tạo đơn (nguyên liệu bị xóa sau vẫn đọc được)
export type Supply = { materialId: string; name: string; quantity: number; price?: number };
// Dòng mặc định ở Cài đặt (không chụp tên)
export type SupplyDefault = { materialId: string; quantity: number; price?: number };
// Một dòng trong form: charge = bật Tính tiền khách
export type SupplyDraft = { materialId?: string; quantity?: number; charge?: boolean; price?: number };

// Giá bán gợi ý khi nguyên liệu chưa đặt Giá bán: giá nhập × hệ số gợi ý giá (Cài đặt), làm tròn lên nghìn
export const suggestSalePrice = (unitCost: number | undefined, markup: number) => (unitCost ? Math.ceil((unitCost * markup) / 1000) * 1000 : undefined);

// Dòng nhu cầu Kho của vật dụng — ghép vào dòng sản phẩm khi kiểm tra / giữ / trừ
export const supplyLines = (list?: { materialId: string; quantity: number }[]) => (list?.length ? [{ recipe: list, quantity: 1 }] : []);

export const suppliesText = (list?: Supply[]) => (list ?? []).map((s) => `${s.name} ×${s.quantity}${s.price !== undefined ? ` (${formatMoney(s.price)})` : ""}`).join(", ") || "không có";

// Tiền khách trả cho vật dụng có tính tiền — cộng vào tạm tính
export const supplyCharge = (list?: { quantity: number; price?: number }[]) => (list ?? []).reduce((s, x) => s + (x.price !== undefined ? Math.round(x.price * x.quantity) : 0), 0);

// Giá nhập của vật dụng tặng (shop chịu) — để báo trên Tóm tắt đơn
export const giftCost = (list: Supply[], map: MaterialMap) => Math.round(list.reduce((s, x) => s + (x.price === undefined ? x.quantity * (map.get(x.materialId)?.unitCost ?? 0) : 0), 0));

// Ô nhập → lưu: bỏ dòng trống, gộp nguyên liệu trùng, chụp tên, giữ giá khi bật Tính tiền khách
export function toSupplies(lines: (SupplyDraft | undefined)[] | undefined, map: MaterialMap): Supply[] {
  const merged = new Map<string, Supply>();
  for (const l of lines ?? []) {
    if (!l?.materialId || !l.quantity) continue;
    const prev = merged.get(l.materialId);
    const price = l.charge ? Math.max(0, Math.round(l.price ?? 0)) : prev?.price;
    merged.set(l.materialId, {
      materialId: l.materialId,
      name: map.get(l.materialId)?.name ?? l.materialId,
      quantity: roundQty((prev?.quantity ?? 0) + l.quantity),
      ...(price !== undefined && { price }),
    });
  }
  return [...merged.values()];
}

// Đã lưu (đơn / Cài đặt) → dòng form
export const toDrafts = (list?: SupplyDefault[]): SupplyDraft[] => (list ?? []).map((s) => ({ materialId: s.materialId, quantity: s.quantity, charge: s.price !== undefined, price: s.price }));

// Thêm danh sách mặc định vào danh sách đang nhập: nguyên liệu đã có thì giữ nguyên, không cộng dồn
export const withDefaults = (current: (SupplyDraft | undefined)[] | undefined, defaults: SupplyDefault[]) => {
  const list = (current ?? []).filter((l): l is SupplyDraft => !!l);
  return [...list, ...toDrafts(defaults.filter((d) => !list.some((l) => l.materialId === d.materialId)))];
};
