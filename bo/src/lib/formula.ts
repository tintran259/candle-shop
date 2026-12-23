// Công thức 1 cây nến, chọn thẳng từ Kho (thay các bước Thủ công): hũ → lượng sáp theo hũ, chia theo % từng loại sáp;
// tinh dầu = sáp × tỉ lệ, chia theo % từng mùi; còn lại (bấc, nắp, màu, trang trí, bao bì…) nhập lượng. Công thức trừ Kho (recipe) suy ra từ đây,
// và ngược lại dựng lại được từ recipe theo loại nguyên liệu — sản phẩm cũ, đơn cũ, nến hủy đơn mở lên đều đúng (docs/pages/products.md#công-thức)
import type { MaterialMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import type { RecipeLine } from "@/lib/products/types";

export type FormulaPart = { materialId: string; percent: number };

export type Formula = {
  // Hũ trong Kho (loại Hũ & nắp, có dung tích)
  jarId?: string;
  // Gram sáp cho 1 cây (mặc định theo hũ)
  wax: number;
  waxes: FormulaPart[];
  // Tỉ lệ tinh dầu theo lượng sáp (0,08 = 8%)
  load: number;
  scents: FormulaPart[];
  // Nguyên liệu khác, lượng cho 1 cây
  extras: RecipeLine[];
};

export const DEFAULT_LOAD = 0.08;
// Sáp đổ mặc định = 80% dung tích hũ (1 ml ≈ 1 g)
export const DEFAULT_FILL = 0.8;

export const emptyFormula = (): Formula => ({ wax: 0, waxes: [], load: DEFAULT_LOAD, scents: [], extras: [] });

// Hũ: loại Hũ & nắp, có loại hũ + dung tích (nắp để trống loại hũ — chọn ở Nguyên liệu khác)
export const isJar = (m?: Material) => m?.category === "vessel" && !!m.capacity && !!m.jarType?.trim();
// Gram sáp đổ của hũ: số đã nhập ở Kho, chưa có thì 80% dung tích
export const jarFill = (m?: Material) => (m ? (m.fill ?? Math.round((m.capacity ?? 0) * DEFAULT_FILL)) : 0);

const round1 = (n: number) => Math.round(n * 10) / 10;

// % chia đều cho n phần, tổng đúng 100 (phần đầu nhận phần lẻ)
export function evenParts(ids: string[], previous: FormulaPart[] = []): FormulaPart[] {
  const kept = ids.map((id) => previous.find((p) => p.materialId === id));
  if (kept.every(Boolean) && kept.length === previous.length) return kept as FormulaPart[];
  const each = Math.floor(1000 / ids.length) / 10;
  return ids.map((materialId, i) => ({ materialId, percent: i === 0 ? round1(100 - each * (ids.length - 1)) : each }));
}

// Lượng từng phần theo % (tổng % khác 100 thì chia theo tỉ lệ)
function split(total: number, parts: FormulaPart[]) {
  const sum = parts.reduce((s, p) => s + (p.percent > 0 ? p.percent : 0), 0);
  return parts.map((p) => ({ materialId: p.materialId, quantity: sum > 0 ? round1((total * Math.max(0, p.percent)) / sum) : 0 }));
}

export const partsTotal = (parts: FormulaPart[]) => round1(parts.reduce((s, p) => s + p.percent, 0));
export const scentAmount = (f: Pick<Formula, "wax" | "load">) => round1(f.wax * f.load);

// Công thức trừ Kho cho 1 cây; cùng nguyên liệu thì cộng
export function formulaRecipe(f: Formula): RecipeLine[] {
  const lines: RecipeLine[] = [
    ...(f.jarId ? [{ materialId: f.jarId, quantity: 1 }] : []),
    ...(f.wax > 0 ? split(f.wax, f.waxes) : []),
    ...(f.wax > 0 && f.load > 0 ? split(scentAmount(f), f.scents) : []),
    ...f.extras,
  ];
  const out = new Map<string, number>();
  for (const l of lines) if (l.materialId && l.quantity > 0) out.set(l.materialId, round1((out.get(l.materialId) ?? 0) + l.quantity));
  return [...out].map(([materialId, quantity]) => ({ materialId, quantity }));
}

// Dựng lại công thức từ recipe: hũ đầu tiên (có dung tích) là hũ, sáp và tinh dầu thành % theo lượng, còn lại là nguyên liệu khác
export function formulaOf(recipe: RecipeLine[] | undefined, map: MaterialMap): Formula {
  const f = emptyFormula();
  const waxes: RecipeLine[] = [];
  const scents: RecipeLine[] = [];
  for (const line of recipe ?? []) {
    const m = map.get(line.materialId);
    if (!f.jarId && isJar(m) && line.quantity === 1) f.jarId = line.materialId;
    else if (m?.category === "wax") waxes.push(line);
    else if (m?.category === "fragrance") scents.push(line);
    else f.extras.push({ ...line });
  }
  const sum = (l: RecipeLine[]) => round1(l.reduce((s, x) => s + x.quantity, 0));
  const toParts = (l: RecipeLine[]) => l.map((x) => ({ materialId: x.materialId, percent: round1((x.quantity / sum(l)) * 100) }));
  f.wax = sum(waxes);
  f.waxes = toParts(waxes);
  f.scents = toParts(scents);
  if (f.wax > 0 && scents.length) f.load = sum(scents) / f.wax;
  else if (scents.length) {
    // Có tinh dầu mà không có sáp: giữ nguyên lượng ở nguyên liệu khác
    f.extras.push(...scents);
    f.scents = [];
  }
  return f;
}

const names = (parts: FormulaPart[], map: MaterialMap) =>
  [...parts]
    .sort((a, b) => b.percent - a.percent)
    .map((p) => map.get(p.materialId)?.name)
    .filter(Boolean) as string[];

// Loại sáp hiện trên web, vd "Sáp đậu nành + Sáp dừa"
export const waxTypeOf = (f: Formula, map: MaterialMap) => names(f.waxes, map).join(" + ") || undefined;
// Gợi ý ô Nốt hương: tên tinh dầu (bỏ chữ "Tinh dầu" đầu tên), nhiều nhất đứng trước, không ghi %
export const scentOf = (f: Formula, map: MaterialMap) =>
  names(f.scents, map)
    .map((n) => n.replace(/^tinh dầu\s+/i, ""))
    .join(", ") || undefined;

const withPercent = (parts: FormulaPart[], map: MaterialMap) => parts.map((p) => `${map.get(p.materialId)?.name ?? p.materialId}${parts.length > 1 ? ` ${p.percent}%` : ""}`).join(" + ");

// Mô tả ngắn cho dòng đơn làm theo yêu cầu, vd "Hũ thạch cao 150ml · 120 g sáp: Sáp đậu nành · Vanilla 70% + Lavender 30% (8%) · Bấc cotton"
export function describeFormula(f: Formula, map: MaterialMap) {
  const parts = [
    f.jarId && map.get(f.jarId)?.name,
    f.waxes.length && `${f.wax} g sáp: ${withPercent(f.waxes, map)}`,
    f.scents.length && `${withPercent(f.scents, map)} (${Math.round(f.load * 1000) / 10}%)`,
    ...f.extras.map((e) => map.get(e.materialId)?.name),
  ];
  return parts.filter(Boolean).join(" · ");
}

// Lỗi công thức (dùng chung form sản phẩm và đơn làm theo yêu cầu). required: phải có ít nhất một nguyên liệu
export function formulaError(f: Formula | undefined, required: boolean) {
  if (f?.extras.some((e) => !e.materialId || !(e.quantity > 0))) return "Chọn nguyên liệu và nhập lượng cho từng dòng.";
  if (f?.waxes.length && !(f.wax > 0)) return "Nhập gram sáp.";
  if (required && !formulaRecipe(f ?? emptyFormula()).length) return "Chọn ít nhất một nguyên liệu.";
  return undefined;
}
