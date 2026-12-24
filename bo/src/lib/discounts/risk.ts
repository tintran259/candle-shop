// Cảnh báo mã giảm quá tay (docs/pages/discounts.md#cảnh-báo): đơn về 0 ₫ hoặc sản phẩm bán dưới giá vốn. Chỉ nhắc, vẫn lưu được
import type { Discount } from "@/lib/discounts/types";
import type { MaterialMap } from "@/lib/inventory/stock";
import { productPriceCheck } from "@/lib/products/pricing";
import type { Product } from "@/lib/products/types";

type Rule = Pick<Discount, "type" | "value" | "maxDiscount" | "minOrder" | "scope">;

// Phần đơn được giảm (0–1) khi đơn có giá trị amount (nâng lên mức đơn tối thiểu nếu thấp hơn)
function rate(d: Rule, amount: number) {
  const base = Math.max(amount, d.minOrder ?? 0);
  if (d.type === "freeship" || base <= 0) return 0;
  const off = d.type === "percent" ? Math.min((base * d.value) / 100, d.maxDiscount || Infinity) : d.value;
  return Math.min(1, off / base);
}

// free: có đơn được giảm hết tiền hàng; below: mẫu đang bán mà giá sau giảm thấp hơn giá vốn
export function discountRisk(d: Rule, products: Product[], map: MaterialMap) {
  const active = d.scope === "custom" ? [] : products.filter((p) => p.status === "active");
  const below = active.filter((p) => {
    const c = productPriceCheck(p, map);
    return !!c && c.floor > 0 && c.price * (1 - rate(d, c.price)) < c.floor;
  });
  const free = (d.type === "percent" && d.value >= 100 && !d.maxDiscount) || active.some((p) => rate(d, p.salePrice || p.price) >= 1);
  return { free, below };
}
