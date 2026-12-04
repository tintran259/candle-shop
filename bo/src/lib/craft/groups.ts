// Tiện ích chung cho trình dựng Thủ công (nhãn, tồn kho, định dạng)
import { formatMoney } from "@/lib/format";
import type { Unit, VesselShape, VesselSize } from "@/lib/craft/types";

// Thông báo đầu trang Thủ công (dùng cả trong skeleton để khung không đổi chiều cao)
export const CRAFT_PREVIEW_NOTICE = "Sửa trên bản nháp — bấm “Lưu thay đổi” thì web mới dùng cấu hình mới. Tồn kho quản lý ở trang Kho nguyên liệu.";

export const unitLabel: Record<Unit, string> = { g: "g", ml: "ml", pcs: "cái" };
// Tên đầy đủ cho ô chọn đơn vị
export const unitNames: Record<Unit, string> = { pcs: "Cái", g: "Gram", ml: "Mililít" };
// Ô nhập lượng: g, ml cho 1 chữ số lẻ (9,6 ml), cái là số nguyên. Nhận cả mã đơn vị lẫn nhãn ("cái")
const isPcs = (unit?: string) => unit === "pcs" || unit === "cái";
export const qtyPrecision = (unit?: string) => (isPcs(unit) ? 0 : 1);
export const qtyMin = (unit?: string) => (isPcs(unit) ? 1 : 0.1);
// Lượng lưu giữ 2 chữ số lẻ — tránh số lẻ kiểu 28,799999 khi cộng trừ
export const roundQty = (n: number) => Math.round(n * 100) / 100;

// Tên cỡ khách thấy: dung tích hũ (vd "150ml"); full = kèm lượng sáp
export const sizeLabel = (s: Pick<VesselSize, "ml" | "grams">, full = false) => (full ? `${s.ml}ml · ${s.grams}g sáp` : `${s.ml}ml`);

export const shapeLabels: Record<VesselShape, string> = {
  tumbler: "Cốc",
  jar: "Lọ",
  tin: "Hộp thiếc",
  bowl: "Bát",
};

// Phụ thu hiển thị dạng "+25.000 ₫", 0 thì "—"
export const formatDelta = (vnd: number) => (vnd ? `+${formatMoney(vnd)}` : "—");

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
