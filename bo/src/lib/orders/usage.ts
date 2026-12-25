// Đơn đang mở còn dùng sản phẩm / nguyên liệu — chặn xóa (giống be/src/orders/order-usage.ts)
import { itemsEditable, orderEditable } from "@/lib/orders/edit";
import type { Order } from "@/lib/orders/types";

const codes = (list: Order[]) =>
  `${list.length} đơn đang mở (${list
    .slice(0, 5)
    .map((o) => o.code)
    .join(", ")}${list.length > 5 ? "…" : ""})`;

// Nến có sẵn không chụp công thức trên đơn: sản phẩm mất thì đơn không trừ được Kho, giá vốn 0 ₫, hủy đơn không cất lại được nến
export function productBlock(orders: Order[], ids: string[]) {
  const open = orders.filter((o) => orderEditable(o.status) && o.items.some((i) => i.productId && ids.includes(i.productId)));
  return open.length ? `Còn ${codes(open)} — hoàn tất hoặc hủy trước. Muốn ngừng bán thì tắt Đang bán.` : undefined;
}

// Nguyên liệu nằm trong nến theo yêu cầu / vật dụng của đơn chưa làm (nến có sẵn đã chặn theo công thức sản phẩm)
export function materialBlock(orders: Order[], id: string) {
  const open = orders.filter((o) => itemsEditable(o.status) && [...o.items.flatMap((i) => i.recipe ?? []), ...(o.supplies ?? [])].some((r) => r.materialId === id));
  return open.length ? `Còn ${codes(open)} cần nguyên liệu này — làm, sửa hoặc hủy đơn trước.` : undefined;
}
