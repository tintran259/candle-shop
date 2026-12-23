// Đơn vị nguyên liệu trong Kho: cái, gram, mililít
export const units = ["pcs", "g", "ml"] as const;
export type Unit = (typeof units)[number];

export const unitLabel: Record<Unit, string> = { g: "g", ml: "ml", pcs: "cái" };
// Tên đầy đủ cho ô chọn đơn vị
export const unitNames: Record<Unit, string> = { pcs: "Cái", g: "Gram", ml: "Mililít" };
// Ô nhập lượng: g, ml cho 1 chữ số lẻ (9,6 ml), cái là số nguyên. Nhận cả mã đơn vị lẫn nhãn ("cái")
const isPcs = (unit?: string) => unit === "pcs" || unit === "cái";
export const qtyPrecision = (unit?: string) => (isPcs(unit) ? 0 : 1);
export const qtyMin = (unit?: string) => (isPcs(unit) ? 1 : 0.1);
// Lượng lưu giữ 2 chữ số lẻ — tránh số lẻ kiểu 28,799999 khi cộng trừ
export const roundQty = (n: number) => Math.round(n * 100) / 100;
