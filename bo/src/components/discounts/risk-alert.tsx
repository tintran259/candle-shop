import { Alert } from "antd";
import { useInventory } from "@/hooks/use-inventory";
import { useProducts } from "@/hooks/use-products";
import { discountRisk } from "@/lib/discounts/risk";
import type { Discount } from "@/lib/discounts/types";
import { toMap } from "@/lib/inventory/stock";

// Nhắc khi mã làm đơn về 0 ₫ hoặc bán dưới giá vốn (không chặn lưu)
export function RiskAlert({ discount }: { discount: Discount }) {
  const { products } = useProducts();
  const { materials } = useInventory();
  const { free, below } = discountRisk(discount, products, toMap(materials));
  if (!free && !below.length) return null;
  const names = below.slice(0, 3).map((p) => p.name);
  return (
    <Alert
      type="warning"
      showIcon
      title={free ? "Mã này có thể giảm hết tiền hàng, khách chỉ trả phí giao" : `${below.length} mẫu nến sẽ bán dưới giá vốn khi dùng mã này`}
      description={
        <>
          {below.length > 0 && `Dưới giá vốn: ${names.join(", ")}${below.length > 3 ? ` và ${below.length - 3} mẫu khác` : ""}. `}
          Nên đặt mức giảm tối đa hoặc đơn tối thiểu{discount.usageLimit ? "." : ", và giới hạn số lượt dùng."}
        </>
      }
    />
  );
}
