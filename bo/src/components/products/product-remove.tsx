import type { ButtonProps } from "antd";
import { RemoveButton } from "@/components/remove-button";
import { useOrders } from "@/hooks/use-orders";
import { productBlock } from "@/lib/orders/usage";

// Xóa một / nhiều sản phẩm: còn đơn đang mở thì chỉ báo mã đơn (docs/pages/products.md#xóa-sản-phẩm)
export function ProductRemove({ ids, title, onConfirm, button }: { ids: string[]; title: string; onConfirm: () => void; button?: ButtonProps }) {
  const { orders } = useOrders();
  return <RemoveButton title={title} description="Không thể hoàn tác. Đơn hàng cũ vẫn giữ tên, giá sản phẩm." blocked={productBlock(orders, ids)} onConfirm={onConfirm} button={button} />;
}
