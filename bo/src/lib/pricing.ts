// Giá bán so với giá vốn (giá nhập bình quân trong Kho): thấp hơn vốn, lãi dưới mức tối thiểu ở Cài đặt, gợi ý giá, khách bỏ cọc
import type { Material } from "@/lib/inventory/types";

// price: tiền khách trả. floor: giá vốn phải bù. missing: nguyên liệu chưa có giá nhập (vốn đang thiếu phần này)
export type PriceCheck = { price: number; floor: number; missing: Material[]; margin: number | null };

export const priceCheck = (price: number, floor: number, missing: Material[] = []): PriceCheck => ({ price, floor, missing, margin: price > 0 ? (price - floor) / price : null });

// Giá bán thấp hơn giá vốn tối thiểu
export const belowCost = (c: PriceCheck) => c.price < c.floor;
// Lãi dưới mức tối thiểu (%) trong Cài đặt
export const lowMargin = (c: Pick<PriceCheck, "margin">, minPercent: number) => c.margin !== null && c.margin < minPercent / 100;
// Cần xem lại giá: thấp hơn giá vốn, hoặc lãi dưới mức
export const needsReview = (c: PriceCheck, minPercent: number) => belowCost(c) || lowMargin(c, minPercent);

// Giá gợi ý = giá vốn × hệ số, nhưng không thấp hơn mức đạt lãi tối thiểu; làm tròn lên 5.000 ₫
export function suggestPrice(cost: number, { priceMarkup, minMargin }: { priceMarkup: number; minMargin: number }) {
  const floor = minMargin < 100 ? cost / (1 - minMargin / 100) : Infinity;
  return Math.max(0, Math.ceil(Math.max(cost * priceMarkup, floor) / 5000) * 5000);
}

// Khách chỉ cọc rồi không nhận hàng (mất cọc): cọc − nguyên liệu − phí vận chuyển phải ≥ 0.
// shipping: phí giao của đơn, hoặc phí phương thức mặc định ở Cài đặt › Phí vận chuyển khi chưa có đơn (sản phẩm).
// Áp cho giá trọn một cây / cả đơn (sản phẩm trưng bày, đơn hàng).
// minPrice: giá thấp nhất để cọc đủ bù, làm tròn lên 5.000 ₫
export type DepositCheck = { deposit: number; cost: number; shipping: number; left: number; minPrice: number };
export function depositCheck(price: number, cost: number, { depositPercent, shipping }: { depositPercent: number; shipping: number }): DepositCheck {
  const rate = depositPercent / 100;
  const deposit = Math.round(price * rate);
  return {
    deposit,
    cost,
    shipping,
    left: deposit - cost - shipping,
    minPrice: rate > 0 ? Math.ceil((cost + shipping) / rate / 5000) * 5000 : Infinity,
  };
}
// Khách bỏ cọc thì shop lỗ
export const depositLoss = (d: DepositCheck) => d.left < 0;

// Giá gợi ý cho trọn một cây: theo hệ số và lãi tối thiểu, và đủ để khách bỏ cọc shop không lỗ
export const suggestFullPrice = (cost: number, settings: { priceMarkup: number; minMargin: number; depositPercent: number; shipping: number }) =>
  Math.max(suggestPrice(cost, settings), depositCheck(0, cost, settings).minPrice);
