// Đơn trùng (docs/pages/orders.md#đơn-nhập-trùng): cảnh báo lúc tạo đơn, và hủy đơn Hoàn tất do nhập trùng
import { phoneKey } from "@/lib/customers/stats";
import type { Order } from "@/lib/orders/types";
import type { RecipeLine } from "@/lib/products/types";

type Line = { productId?: string; custom?: string; recipe?: RecipeLine[]; quantity?: number };

// Cùng khách đặt lại đúng các sản phẩm này trong khoảng này thì hỏi trước khi tạo
export const DUPLICATE_HOURS = 24;

// Nến có sẵn so theo sản phẩm; nến theo yêu cầu so theo công thức + mô tả. Không kể giá (sửa giá vẫn có thể là nhập trùng)
const keyOf = (l: Line) =>
  l.productId
    ? `p:${l.productId}`
    : `c:${(l.custom ?? "").trim()}|${(l.recipe ?? [])
        .map((r) => `${r.materialId}=${r.quantity}`)
        .sort()
        .join(",")}`;

const signature = (lines: Line[]) => {
  const count = new Map<string, number>();
  for (const l of lines) count.set(keyOf(l), (count.get(keyOf(l)) ?? 0) + (l.quantity ?? 1));
  return [...count]
    .map(([k, n]) => `${k}×${n}`)
    .sort()
    .join(";");
};

export const sameItems = (a: Line[], b: Line[]) => a.length > 0 && signature(a) === signature(b);

// Đơn gần nhất của khách có đúng các sản phẩm này, đặt trong 24 giờ qua (không kể đơn hủy, đơn gửi bù)
export const recentDuplicate = (previous: Order[], lines: Line[], now = Date.now()) =>
  previous
    .filter((o) => o.status !== "cancelled" && !o.replacementFor && now - Date.parse(o.createdAt) < DUPLICATE_HOURS * 3_600_000 && sameItems(o.items, lines))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

// Hủy do nhập trùng: chỉ đơn Hoàn tất, chưa có khiếu nại / hoàn tiền, không phải đơn gửi bù (BE kiểm lại)
export const canCancelDuplicate = (o: Order) => o.status === "completed" && !o.replacementFor && !o.complaints?.length && !o.payments.some((p) => p.kind === "refund");

// Các đơn có thể là đơn đúng: cùng khách, đã làm hoặc đã giao (đơn chưa làm thì chính nó mới là đơn thừa); giống sản phẩm lên trước, rồi tới đơn đặt gần đơn này nhất
export function originalCandidates(order: Order, orders: Order[]) {
  const gap = (o: Order) => Math.abs(Date.parse(o.createdAt) - Date.parse(order.createdAt));
  return orders
    .filter((o) => o.id !== order.id && !["pending", "paid", "cancelled"].includes(o.status) && !o.replacementFor && phoneKey(o.customer.phone) === phoneKey(order.customer.phone))
    .map((o) => ({ order: o, same: sameItems(o.items, order.items) }))
    .sort((a, b) => Number(b.same) - Number(a.same) || gap(a.order) - gap(b.order));
}

// Đơn sau khi hủy do nhập trùng — giống be/src/orders/order-duplicate.service.ts (dùng khi lưu trên trình duyệt)
export function cancelledDuplicate(order: Order, original: Order, by: string): Order {
  const at = new Date().toISOString();
  const reason = `Nhập trùng với đơn ${original.code}`;
  return {
    ...order,
    status: "cancelled",
    cancelReason: reason,
    cancelOutcome: "returned",
    shippingCost: undefined,
    payments: order.payments.map((p) => ({ ...p, status: "failed" as const, note: "Đơn nhập trùng, không tính khoản này" })),
    history: [...order.history, { at, kind: "status", status: "cancelled", note: `${reason} · không tính tiền, hoàn nguyên liệu đã trừ về Kho`, by }],
    updatedAt: at,
  };
}
