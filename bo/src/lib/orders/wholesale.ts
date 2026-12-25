// Đơn sỉ (docs/pages/orders.md#đơn-sỉ): giá từng dòng = giá lẻ − % chiết khấu của đơn, cùng cách tính và làm tròn với Bảng giá sỉ PDF (lib/price-list.ts).
// Nến có sẵn lấy giá niêm yết (không lấy giá khuyến mãi); nguyên liệu bán lại = giá nhập × đơn vị bán + % lời. Nến theo yêu cầu giữ giá nhập tay
import type { MaterialMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { needsCost } from "@/lib/costs";
import type { DraftLine } from "@/lib/orders/create";
import { roundPrice, saleUnits, wholesaleOf } from "@/lib/price-list";
import type { Product } from "@/lib/products/types";

// percent: % chiết khấu sỉ, undefined = bán lẻ. markup: % lời trên giá nhập của nguyên liệu
export type PriceSource = { products: Product[]; map: MaterialMap; markup: number };

const materialRetail = (m: Material | undefined, markup: number) => (m && (m.unitCost ?? 0) > 0 ? roundPrice(m.unitCost! * saleUnits[m.unit].factor * (1 + markup / 100)) : undefined);

// Giá theo trang Sản phẩm / Kho của một dòng; không tính được (nến theo yêu cầu, chưa có giá nhập, đã xóa) thì undefined
export function autoPrice(line: DraftLine, percent: number | undefined, { products, map, markup }: PriceSource) {
  if (line.kind === "custom") return undefined;
  if (line.kind === "product") {
    const p = products.find((x) => x.id === line.productId);
    return p && (percent === undefined ? (p.salePrice ?? p.price) : wholesaleOf(p.price, percent));
  }
  const retail = materialRetail(map.get(line.materialId ?? ""), markup);
  return retail === undefined || percent === undefined ? retail : wholesaleOf(retail, percent);
}

// Đổi % hoặc đổi lẻ ↔ sỉ: tính lại các dòng đang theo giá tự tính, dòng đã sửa giá tay thì giữ
export const repriceLines = (lines: DraftLine[], from: number | undefined, to: number | undefined, source: PriceSource) =>
  lines.map((l) => {
    if (!l || (l.price !== undefined && l.price !== autoPrice(l, from, source))) return l;
    return { ...l, price: autoPrice(l, to, source) ?? l.price };
  });

// Chọn nguyên liệu bán lại: đơn vị bán và lượng trừ Kho cho 1 đơn vị (giống be/src/orders/resale.ts)
export function materialLine(line: DraftLine | undefined, m: Material, percent: number | undefined, source: PriceSource): DraftLine {
  const { factor, label } = saleUnits[m.unit];
  const next: DraftLine = { kind: "material", materialId: m.id, name: m.name, unit: label, recipe: [{ materialId: m.id, quantity: factor }], quantity: line?.quantity ?? 1 };
  return { ...next, price: autoPrice(next, percent, source) };
}

// Giá vốn nguyên liệu của 1 cây / 1 đơn vị bán; chưa có công thức hoặc thiếu giá nhập thì undefined
export function lineCost(line: DraftLine, { products, map }: PriceSource) {
  const recipe = line.recipe ?? products.find((p) => p.id === line.productId)?.recipe;
  if (!recipe?.length) return undefined;
  const c = needsCost(new Map(recipe.map((r) => [r.materialId, r.quantity])), map);
  return c.missing.length || c.cost <= 0 ? undefined : c.cost;
}
