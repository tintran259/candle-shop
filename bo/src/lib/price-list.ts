// Bảng giá sỉ PDF gửi khách sỉ / đại lý (docs/pages/price-list.md). Chỉ tính, không vẽ — components/price-list/price-list-pdf.tsx vẽ PDF.
// - Sản phẩm trưng bày đang bán (phần từng concept lên đầu, rồi Nến thơm): giá lẻ = giá niêm yết (price), giá sỉ = giá lẻ − % chiết khấu (nhập lúc xuất, không lưu).
// - Nguyên liệu (bán lại): giá lẻ = giá nhập bình quân × đơn vị bán + % lời, giá sỉ = giá lẻ − % chiết khấu.
//   Không đưa giá nhập, tên nguồn sỉ vào file. Nguyên liệu chưa có giá nhập / đang nháp thì bỏ qua.
import { categoryLabels, type MaterialMap } from "@/lib/inventory/stock";
import type { Unit } from "@/lib/craft/types";
import { materialCategories, type Material, type MaterialCategory } from "@/lib/inventory/types";
import { sizeLabels } from "@/lib/products/labels";
import type { Category } from "@/lib/products/categories";
import { rangeText, seasonOf, type Concept } from "@/lib/products/concepts";
import { productPriceCheck } from "@/lib/products/pricing";
import type { Product } from "@/lib/products/types";

export type PriceListOptions = {
  title: string;
  // % chiết khấu giá sỉ so với giá lẻ (0–90)
  discount: number;
  products: boolean;
  materials: boolean;
  // % lời trên giá nhập cho nguyên liệu bán lại
  markup: number;
  // Nhóm nguyên liệu đưa vào file
  categories: MaterialCategory[];
  note?: string;
};

export type PriceRow = { id: string; name: string; meta?: string; unit?: string; image?: string; retail: number; wholesale: number };
// kind: concept / product = thẻ nến thơm (phần một concept / phần Nến thơm), material = bảng nguyên liệu. subtitle: thời gian bán của concept
export type PriceSection = { title: string; kind: "concept" | "product" | "material"; subtitle?: string; rows: PriceRow[] };

// Đơn vị bán nguyên liệu: gram theo kg, ml theo 100 ml, cái theo cái (giá 1 g / 1 ml lẻ, khó đọc)
export const saleUnits: Record<Unit, { factor: number; label: string }> = { g: { factor: 1000, label: "kg" }, ml: { factor: 100, label: "100 ml" }, pcs: { factor: 1, label: "cái" } };

// Làm tròn giá cho dễ đọc: từ 10.000 ₫ tròn nghìn, dưới đó tròn trăm
export const roundPrice = (x: number) => (x >= 10_000 ? Math.round(x / 1000) * 1000 : Math.round(x / 100) * 100);
export const wholesaleOf = (retail: number, discount: number) => roundPrice(retail * (1 - discount / 100));

export function productSection(products: Product[], categories: Category[], discount: number, title = "Nến thơm"): PriceSection {
  const order = new Map(categories.map((c, i) => [c.id, i]));
  const name = new Map(categories.map((c) => [c.id, c.name.vi]));
  const rows = products
    .filter((p) => p.status === "active")
    .sort((a, b) => (order.get(a.categoryId) ?? 99) - (order.get(b.categoryId) ?? 99) || a.name.localeCompare(b.name, "vi"))
    .map((p) => ({
      id: p.id,
      name: p.name,
      meta: [name.get(p.categoryId), p.scent, `Cỡ ${sizeLabels[p.size].toLowerCase()}`, p.burnTime ? `cháy ~${p.burnTime} giờ` : ""].filter(Boolean).join(" · "),
      image: p.images[0],
      retail: p.price,
      wholesale: wholesaleOf(p.price, discount),
    }));
  return { title, kind: "product", rows };
}

// Concept lên đầu: mỗi concept (không ẩn, chưa kết thúc mùa, theo thứ tự trang Concept) một phần có sản phẩm đang bán của nó,
// rồi phần Nến thơm cho sản phẩm còn lại. Sản phẩm thuộc nhiều concept chỉ hiện ở concept đầu tiên (không lặp)
export function productSections(products: Product[], categories: Category[], concepts: Concept[], discount: number): PriceSection[] {
  const active = products.filter((p) => p.status === "active");
  const used = new Set<string>();
  const out: PriceSection[] = [];
  for (const c of concepts) {
    if (c.hidden || seasonOf(c) === "ended") continue;
    const mine = active.filter((p) => !used.has(p.id) && p.conceptIds?.includes(c.id));
    if (!mine.length) continue;
    mine.forEach((p) => used.add(p.id));
    out.push({ ...productSection(mine, categories, discount, c.name.vi), kind: "concept", subtitle: rangeText(c) ?? undefined });
  }
  out.push(
    productSection(
      active.filter((p) => !used.has(p.id)),
      categories,
      discount,
    ),
  );
  return out.filter((x) => x.rows.length > 0);
}

export function materialSections(materials: Material[], categories: MaterialCategory[], markup: number, discount: number): PriceSection[] {
  return materialCategories
    .filter((c) => categories.includes(c))
    .map((c) => ({
      title: categoryLabels[c],
      kind: "material" as const,
      rows: materials
        .filter((m) => m.category === c && !m.draft && (m.unitCost ?? 0) > 0)
        .sort((a, b) => a.name.localeCompare(b.name, "vi"))
        .map((m) => {
          const u = saleUnits[m.unit];
          const retail = roundPrice((m.unitCost ?? 0) * u.factor * (1 + markup / 100));
          return { id: m.id, name: m.name, meta: m.capacity ? `${m.capacity} ml` : undefined, unit: u.label, image: m.images?.[0], retail, wholesale: wholesaleOf(retail, discount) };
        }),
    }))
    .filter((s) => s.rows.length > 0);
}

export function buildPriceList(o: PriceListOptions, data: { products: Product[]; categories: Category[]; concepts?: Concept[]; materials: Material[] }) {
  const sections: PriceSection[] = [];
  if (o.products) sections.push(...productSections(data.products, data.categories, data.concepts ?? [], o.discount));
  if (o.materials) sections.push(...materialSections(data.materials, o.categories, o.markup, o.discount));
  return sections.filter((s) => s.rows.length > 0);
}

// Tên file: "bang-gia-si-2510-candle-2026-12-01.pdf"
export const priceListFileName = (date = new Date()) => `bang-gia-si-2510-candle-${date.toISOString().slice(0, 10)}.pdf`;

// Tên Instagram cho dải đầu PDF: lấy từ Cài đặt › Mạng xã hội (Instagram đang bật đầu tiên, phần đường dẫn sau tên miền), không có thì tên mặc định của shop
export const DEFAULT_INSTAGRAM = "2510.candle";
export function instagramHandle(socials: { platform: string; url: string; enabled: boolean }[]): string {
  const ig = socials.find((x) => x.enabled && x.platform === "instagram");
  const handle = ig?.url
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .split(/[/?#]/)[0]
    .replace(/^@/, "");
  return handle || DEFAULT_INSTAGRAM;
}

// SĐT luôn có ở dải đầu PDF: Cài đặt › Người gửi trống thì dùng số này
export const DEFAULT_PHONE = "0335339650";

// Cảnh báo chiết khấu (chỉ trong BO, không vào PDF): giá sỉ so với giá vốn công thức theo giá nhập hiện tại trong Kho.
// Lỗ: giá sỉ < giá vốn. Lãi mỏng: lãi trên giá sỉ dưới THIN_MARGIN. Sản phẩm chưa có công thức / nguyên liệu chưa có giá nhập thì không kiểm tra được.
export const THIN_MARGIN = 0.1;
export type DiscountRisk = { id: string; name: string; wholesale: number; cost: number; margin: number; loss: boolean };
export function discountRisks(products: Product[], map: MaterialMap, discount: number) {
  const risks: DiscountRisk[] = [];
  let unchecked = 0;
  // Chiết khấu lớn nhất mà không sản phẩm nào lỗ
  let maxSafe: number | null = null;
  for (const p of products) {
    if (p.status !== "active") continue;
    const c = productPriceCheck({ price: p.price, recipe: p.recipe }, map);
    if (!c || c.floor <= 0 || c.missing.length || p.price <= 0) {
      unchecked++;
      continue;
    }
    const safe = Math.max(0, Math.floor((1 - c.floor / p.price) * 100));
    maxSafe = maxSafe === null ? safe : Math.min(maxSafe, safe);
    const wholesale = wholesaleOf(p.price, discount);
    const margin = wholesale > 0 ? (wholesale - c.floor) / wholesale : -1;
    if (margin < THIN_MARGIN) risks.push({ id: p.id, name: p.name, wholesale, cost: c.floor, margin, loss: wholesale < c.floor });
  }
  risks.sort((a, b) => a.margin - b.margin);
  return { risks, unchecked, maxSafe };
}

// Cảnh báo nguyên liệu bán lại (chỉ trong BO): giá sỉ = giá nhập × (1 + % lời) × (1 − % chiết khấu), làm tròn như trong file.
// % lời không bù đủ % chiết khấu thì giá sỉ thấp hơn giá nhập (lỗ). breakEven: % lời nhỏ nhất để hòa vốn; safe: % lời nhỏ nhất để còn lãi THIN_MARGIN trên giá sỉ
export function materialMarkupRisk(materials: Material[], categories: MaterialCategory[], markup: number, discount: number) {
  let total = 0;
  let loss = 0;
  let thin = 0;
  for (const m of materials) {
    if (!categories.includes(m.category) || m.draft || !((m.unitCost ?? 0) > 0)) continue;
    const cost = (m.unitCost ?? 0) * saleUnits[m.unit].factor;
    const wholesale = wholesaleOf(roundPrice(cost * (1 + markup / 100)), discount);
    total++;
    if (wholesale < cost) loss++;
    else if ((wholesale - cost) / wholesale < THIN_MARGIN) thin++;
  }
  const keep = 1 - discount / 100;
  const need = (target: number) => (keep > 0 ? Math.max(0, Math.ceil((target / keep - 1) * 100 - 1e-9)) : null);
  return { total, loss, thin, breakEven: need(1), safe: need(1 / (1 - THIN_MARGIN)) };
}
