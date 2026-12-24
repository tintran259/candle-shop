// Đơn trùng: khi nào cảnh báo lúc tạo, đơn nào hủy do nhập trùng được, tiền sau khi hủy (docs/pages/orders.md#đơn-nhập-trùng)
import { expect, test } from "@playwright/test";
import dayjs from "dayjs";
import { dashboardStats } from "@/lib/dashboard/stats";
import { canCancelDuplicate, cancelledDuplicate, originalCandidates, recentDuplicate, sameItems } from "@/lib/orders/duplicates";
import { paidAmount } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";

const now = dayjs("2026-12-24T10:00:00");
const order = (id: string, over: Partial<Order> = {}): Order =>
  ({
    id,
    code: id.toUpperCase(),
    status: "completed",
    customer: { name: "Ánh", phone: "0912 345 678", email: "" },
    items: [
      { id: "a", productId: "moon", name: "Moon", price: 400_000, quantity: 2 },
      { id: "b", name: "Nến riêng", custom: "Hũ gốm", recipe: [{ materialId: "wax", quantity: 100 }], price: 300_000, quantity: 1 },
    ],
    subtotal: 1_100_000,
    discount: 0,
    shippingFee: 0,
    shippingCost: 30_000,
    materialCost: 200_000,
    total: 1_100_000,
    paymentPlan: "full",
    paymentMethod: "cod",
    payments: [{ id: "p", provider: "cod", amount: 1_100_000, status: "success", createdAt: now.toISOString() }],
    readyDate: "2026-12-26",
    history: [{ at: now.toISOString(), kind: "status", status: "completed", by: "x" }],
    createdAt: now.subtract(1, "hour").toISOString(),
    updatedAt: now.toISOString(),
    ...over,
  }) as Order;

test("Giống sản phẩm: không kể thứ tự, giá, tách dòng; khác số lượng / công thức thì khác", () => {
  const { items } = order("a");
  expect(sameItems(items, [...items].reverse())).toBe(true);
  expect(sameItems(items, [{ ...items[0], quantity: 1 }, { ...items[0], quantity: 1 }, items[1]])).toBe(true);
  expect(sameItems(items, [{ ...items[0], quantity: 3 }, items[1]])).toBe(false);
  expect(sameItems(items, [items[0], { ...items[1], recipe: [{ materialId: "wax", quantity: 120 }] }])).toBe(false);
  expect(sameItems([], [])).toBe(false);
});

test("Cảnh báo lúc tạo: đơn giống trong 24 giờ, mới nhất; bỏ đơn hủy, gửi bù, quá 24 giờ", () => {
  const { items } = order("a");
  const find = (list: Order[]) => recentDuplicate(list, items, now.valueOf())?.id;
  expect(find([order("old", { createdAt: now.subtract(5, "hour").toISOString() }), order("new")])).toBe("new");
  expect(find([order("a", { status: "cancelled" })])).toBeUndefined();
  expect(find([order("a", { replacementFor: { id: "x", code: "X" } })])).toBeUndefined();
  expect(find([order("a", { createdAt: now.subtract(25, "hour").toISOString() })])).toBeUndefined();
});

test("Chỉ hủy do nhập trùng đơn Hoàn tất chưa khiếu nại / hoàn tiền; đơn đúng: cùng khách, giống sản phẩm lên trước", () => {
  expect(canCancelDuplicate(order("a"))).toBe(true);
  expect(canCancelDuplicate(order("a", { status: "shipping" }))).toBe(false);
  expect(canCancelDuplicate(order("a", { replacementFor: { id: "x", code: "X" } }))).toBe(false);
  expect(canCancelDuplicate(order("a", { payments: [{ id: "r", provider: "cod", amount: -1000, status: "success", kind: "refund", createdAt: now.toISOString() }] }))).toBe(false);
  const list = [
    order("a"),
    order("khac", { items: [{ id: "a", productId: "sun", name: "Sun", price: 1, quantity: 1 }] }),
    order("giong", { createdAt: now.subtract(3, "day").toISOString() }),
    order("huy", { status: "cancelled" }),
    order("khach", { customer: { name: "B", phone: "0999999999", email: "" } }),
  ];
  expect(originalCandidates(list[0], list).map((x) => x.order.id)).toEqual(["giong", "khac"]);
});

test("Sau khi hủy do nhập trùng: doanh thu, lãi, số đơn, bán chạy bằng như chỉ có một đơn", () => {
  const a = order("a");
  const gone = cancelledDuplicate(order("b"), a, "x");
  expect(paidAmount(gone)).toBe(0);
  const today = dayjs();
  const stats = (list: Order[]) => {
    const { kpis, top, daily } = dashboardStats(
      list,
      [],
      () => "Khác",
      3650,
      today,
      (o) => o.materialCost ?? 0,
    );
    return { revenue: kpis.revenue.value, orders: kpis.orders.value, profit: kpis.profit.value, shipping: kpis.profit.shipping, top, days: daily.filter((d) => d.revenue || d.orders) };
  };
  expect(stats([a, gone])).toEqual(stats([a]));
});
