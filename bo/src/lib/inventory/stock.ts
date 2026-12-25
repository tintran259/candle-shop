// Tiện ích kho: mức tồn, sản phẩm nào đang dùng nguyên liệu nào
import type { Material, MaterialCategory, MovementType } from "@/lib/inventory/types";
import type { Product } from "@/lib/products/types";
import type { Unit } from "@/lib/units";

export const categoryLabels: Record<MaterialCategory, string> = {
  vessel: "Hũ & nắp",
  wax: "Sáp",
  fragrance: "Tinh dầu",
  wick: "Bấc",
  dye: "Màu nhuộm",
  decor: "Trang trí",
  packaging: "Bao bì",
  other: "Khác",
};

export const movementLabels: Record<MovementType, string> = { in: "Nhập thêm", out: "Xuất / hao hụt", adjust: "Kiểm kê", order: "Theo đơn hàng", cost: "Sửa giá nhập", make: "Sản xuất" };
// Phiếu nhập phải có tiền để giá vốn không sai lặng lẽ
export const lotPriceRequired = "Nhập tổng tiền đã trả cho lô, hoặc chọn “Không mất tiền”.";
// Nhãn ngắn cho nút chọn loại phiếu (vừa màn hình điện thoại)
export const manualMovements = ["in", "out", "adjust"] as const;
export type ManualMovement = (typeof manualMovements)[number];
export const movementShort: Record<ManualMovement, string> = { in: "Nhập thêm", out: "Xuất kho", adjust: "Kiểm kê" };

// Số tồn sau phiếu; null = phiếu không hợp lệ (xuất quá số đang có, hoặc không đổi gì)
export function stockAfter(stock: number, type: ManualMovement, amount: number | null | undefined) {
  if (amount === null || amount === undefined || amount < 0) return null;
  if (type === "adjust") return amount;
  if (amount === 0) return null;
  if (type === "out" && amount > stock) return null;
  return type === "in" ? stock + amount : stock - amount;
}

// Ngưỡng sắp hết mặc định khi tạo nguyên liệu mới
export const DEFAULT_LOW_STOCK = { g: 500, ml: 500, pcs: 10 } as const;

export type StockLevel = "untracked" | "out" | "low" | "ok";

export function materialLevel(m: Material): StockLevel {
  if (!m.tracked) return "untracked";
  if (m.stock <= 0) return "out";
  return m.stock < m.lowStock ? "low" : "ok";
}

export const levelMeta: Record<StockLevel, { label: string; color: string }> = {
  out: { label: "Hết hàng", color: "error" },
  low: { label: "Sắp hết", color: "warning" },
  ok: { label: "Còn hàng", color: "success" },
  untracked: { label: "Không theo dõi", color: "default" },
};

export type MaterialMap = Map<string, Material>;
export const toMap = (materials: Material[]): MaterialMap => new Map(materials.map((m) => [m.id, m]));

// Nơi đang dùng nguyên liệu: sản phẩm có công thức chứa nó, nguyên liệu xưởng tự làm từ nó. to: đường dẫn mở nơi đó
export type Usage = { label: string; to: string };

export function materialUsage(products: Product[], materials: Material[]) {
  const usage = new Map<string, Usage[]>();
  const add = (id: string, u: Usage) => usage.set(id, [...(usage.get(id) ?? []), u]);
  for (const p of products) for (const r of p.recipe ?? []) add(r.materialId, { label: p.name, to: `/products?edit=${encodeURIComponent(p.id)}` });
  for (const m of materials) for (const r of m.recipe ?? []) add(r.materialId, { label: `Làm ${m.name}`, to: `/inventory?material=${encodeURIComponent(m.id)}` });
  return usage;
}

// Hũ trong Kho: các loại hũ và mã hũ của từng loại, xếp theo dung tích
// Đơn vị thường dùng của loại nguyên liệu — tự chọn khi thêm mới
export const categoryUnit = (c: MaterialCategory): Unit => (c === "wax" ? "g" : c === "fragrance" ? "ml" : "pcs");

// Nguyên liệu trong công thức cũ không còn trong Kho (tên đã mất theo, chỉ còn mã)
export const goneMaterial = (id: string) => `Đã xóa khỏi Kho (${id})`;

export const jarTypes = (materials: Material[]) => [...new Set(materials.map((m) => m.jarType?.trim()).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "vi"));
// Bản lưu trước khi hũ có loại hũ, dung tích: "Hũ gốm trụ 150ml" → loại "Hũ gốm trụ", 150ml. Nắp chỉ lấy dung tích
export function guessJar(name: string): Pick<Material, "jarType" | "capacity"> {
  const m = /^(.*?)\s*(\d+)\s*ml\s*$/i.exec(name.trim());
  if (!m) return {};
  return { capacity: Number(m[2]), jarType: /^nắp/i.test(m[1]) || !m[1] ? undefined : m[1] };
}
