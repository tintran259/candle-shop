// Lựa chọn Bảng giá sỉ lần trước, nhớ trên trình duyệt này (tiện, không cần lưu DB). Đơn sỉ lấy % chiết khấu và % lời nguyên liệu từ đây
// để giá trong đơn khớp file vừa gửi khách. Đọc / ghi lỗi (chế độ riêng tư) thì dùng mặc định
import type { PriceListOptions } from "@/lib/price-list";

const KEY = "bo-price-list-options";
export const PRICE_LIST_DEFAULTS: PriceListOptions = { title: "Bảng giá sỉ", discount: 20, products: true, materials: false, markup: 30, categories: ["wax", "vessel", "fragrance", "wick"], note: "" };

export const loadPriceListOptions = (): PriceListOptions => {
  try {
    return { ...PRICE_LIST_DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return PRICE_LIST_DEFAULTS;
  }
};

export const rememberPriceListOptions = (o: PriceListOptions) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    /* trình duyệt chặn lưu: lần sau dùng mặc định */
  }
};
