import { consumeOrder } from "@/hooks/use-inventory";
import { takeReady } from "@/hooks/use-products";
import { useStockHold } from "@/hooks/use-stock-hold";
import { needsCost } from "@/lib/costs";
import { REMOTE } from "@/lib/data-mode";
import { availableMap, heldBefore, orderNeeds, orderStockNeeds, readyFor, shortages } from "@/lib/orders/materials";
import type { Order } from "@/lib/orders/types";

// Nguyên liệu của đơn ở bước Bắt đầu làm (docs/pages/orders.md#thiếu-nguyên-liệu)
export function useStartOrder(order: Order) {
  const { orders, map, available, source } = useStockHold();
  const needs = orderStockNeeds(order, source);
  return {
    // Đã xác nhận mà không đủ để làm (tính cả phần giữ cho đơn xác nhận trước)
    lacking: order.status === "paid" ? shortages(needs, availableMap(map, heldBefore(order, orders, source))) : [],
    // Chưa xác nhận: phần còn dùng được không đủ để giữ cho đơn
    unheld: shortages(needs, available),
    // Trừ Kho, lấy cây có sẵn, chốt giá vốn theo giá nhập lúc này. Chế độ BE: BE làm các việc này khi chuyển bước
    start: (proceed: (extra: Partial<Order>) => void) => {
      const take = readyFor(order.items, source.products);
      const items = order.items.map((i, n) => (take[n] ? { ...i, fromStock: take[n] } : i));
      if (!REMOTE) {
        consumeOrder(order.code, needs);
        takeReady(items);
      }
      proceed({ items, materialCost: needsCost(orderNeeds(order, source), map).cost });
    },
  };
}
