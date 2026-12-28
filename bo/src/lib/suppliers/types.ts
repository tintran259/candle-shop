// Nguồn sỉ nguyên liệu (docs/pages/suppliers.md): danh bạ nơi mua sỉ. API /api/admin/suppliers (docs/api.md#nguồn-sỉ)
import type { AddressArea } from "@/lib/address/admin";

export type Supplier = {
  id: string;
  name: string;
  description?: string;
  // Ảnh đại diện (URL Cloudinary, hoặc data URL khi chưa tải lên) — có ảnh thì không dùng icon
  image?: string;
  // Tên icon có sẵn (components/suppliers/supplier-icon.tsx), cùng danh sách với BE (SUPPLIER_ICONS)
  icon?: SupplierIcon;
  // Link (Shopee, Facebook, web…) hoặc SĐT — ít nhất một
  link?: string;
  phone?: string;
  // Địa chỉ đầy đủ (kho, cửa hàng, sạp chợ…) nhập bằng ô địa chỉ như Tạo đơn, mở trên Google Maps; area = mã tỉnh / (quận) / phường
  address?: string;
  area?: AddressArea;
  createdAt: string;
};

export const SUPPLIER_ICONS = ["shop", "truck", "factory", "inbox", "experiment", "fire", "color", "gift", "global", "phone"] as const;
export type SupplierIcon = (typeof SUPPLIER_ICONS)[number];

// Link không có giao thức thì thêm https:// (giống BE)
export const normalizeLink = (v?: string) => {
  const s = v?.trim();
  if (!s) return undefined;
  return /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
};

// Tên miền gọn để hiện trên nút: "https://www.shopee.vn/abc" → "shopee.vn"
export const linkHost = (link: string) => {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
};

export const isValidLink = (link: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(link);
export const phoneDigits = (phone: string) => phone.replace(/\D/g, "");

// Dữ liệu mẫu cho chế độ dữ liệu trên trình duyệt (bộ e2e của BO)
export const mockSuppliers: Supplier[] = [
  {
    id: "sup-sap-minh-long",
    name: "Sáp Minh Long",
    description: "Sáp đậu nành, sáp ong. Đặt từ 5 kg, giao trong 2 ngày.",
    icon: "factory",
    link: "https://shopee.vn/sapminhlong",
    phone: "0901 234 567",
    address: "12 Hải Thượng Lãn Ông, Phường Chợ Lớn, TP.HCM",
    createdAt: "2026-11-20T03:00:00.000Z",
  },
  {
    id: "sup-hu-binh-tay",
    name: "Hũ thủy tinh Bình Tây",
    description: "Hũ, nắp gỗ, hộp quà.",
    icon: "inbox",
    phone: "0938 765 432",
    createdAt: "2026-11-18T03:00:00.000Z",
  },
];
