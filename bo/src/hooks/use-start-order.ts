import { consumeOrder } from "@/hooks/use-inventory";
import { takeReady, useProducts } from "@/hooks/use-products";
import { useStockHold } from "@/hooks/use-stock-hold";
import { needsCost } from "@/lib/costs";
import { REMOTE } from "@/lib/data-mode";
import { availableMap, heldBefore, orderNeeds, orderStockNeeds, readyFor, shortages } from "@/lib/orders/materials";
import type { Order } from "@/lib/orders/types";

// Nguyên liệu của đơn ở bước Bắt đầu làm (docs/pages/orders.md#thiếu-nguyên-liệu). Trả hàm để dùng cho một đơn và cho danh sách
export function useStartCheck() {
  const { orders, map, available, source } = useStockHold();
  const { loading } = useProducts();
  return (order: Order) => {
    const needs = orderStockNeeds(order, source);
    return {
      // Sản phẩm đã bị xóa: không còn công thức để trừ Kho, tính giá vốn → không bắt đầu làm được, phải sửa đơn (BE cũng chặn)
      gone: loading ? [] : order.items.filter((i) => i.productId && !i.custom && !i.recipe && !source.products.some((p) => p.id === i.productId)).map((i) => i.name),
      // Không đủ nguyên liệu. Đã xác nhận: tính cả phần giữ cho đơn xác nhận trước; chưa xác nhận: phần còn dùng được
      lacking: order.status === "paid" ? shortages(needs, availableMap(map, heldBefore(order, orders, source))) : order.status === "pending" ? shortages(needs, available) : [],
      // Trừ Kho, lấy cây có sẵn, chốt giá vốn theo giá nhập lúc này. Chế độ BE: BE làm các việc này khi chuyển bước
      start: (): Partial<Order> => {
        const take = readyFor(order.items, source.products);
        const items = order.items.map((i, n) => (take[n] ? { ...i, fromStock: take[n] } : i));
        if (!REMOTE) {
          consumeOrder(order.code, needs);
          takeReady(items);
        }
        return { items, materialCost: needsCost(orderNeeds(order, source), map).cost };
      },
    };
  };
}
