// Bước làm ngay được từ danh sách, số tiền thực nhận, đơn thử không vào số liệu
import { expect, test } from "@playwright/test";
import { productionLoad } from "@/lib/capacity";
import { customerStats, groupOrdersByPhone } from "@/lib/customers/stats";
import type { Customer } from "@/lib/customers/types";
import { localOrderPage, defaultOrderFilters } from "@/lib/orders/filters";
import { paidAmount, realOrders, statusOf } from "@/lib/orders/labels";
import { advanced, quickStep } from "@/lib/orders/steps";
import type { Order } from "@/lib/orders/types";
import type { Carrier } from "@/lib/settings/types";

const carriers = [{ id: "self", name: "Shop tự giao", requireCode: false, enabled: true }] as Carrier[];
const o = (over: Partial<Order>) =>
  ({
    id: "1",
    code: "A",
    status: "paid",
    customer: { name: "A", phone: "0900000001", email: "" },
    items: [{ id: "i", name: "Nến", price: 100, quantity: 2 }],
    payments: [{ id: "p", provider: "cod", amount: 100, status: "success", createdAt: "2026-12-01" }],
    history: [],
    total: 200,
    paymentPlan: "deposit",
    createdAt: "2026-12-01T00:00:00Z",
    readyDate: "2020-01-01",
    ...over,
  }) as Order;

test("Bước nào chuyển ngay được, bước nào phải mở đơn", () => {
  const step = (over: Partial<Order>, blocked?: string) => quickStep(o(over), carriers, blocked);
  expect(step({ status: "pending" }).skip).toContain("tiền");
  expect(step({ status: "pending", paymentPlan: "later" }).label).toBe("Xác nhận đơn");
  expect(step({ status: "paid" }).label).toBe("Bắt đầu làm");
  expect(step({ status: "paid" }, "thiếu Sáp").skip).toBe("thiếu Sáp");
  expect(step({ status: "producing" }).label).toBe("Đã làm xong");
  expect(step({ status: "ready" }).skip).toContain("mã vận đơn");
  expect(step({ status: "ready", carrier: { id: "self", name: "" } }).label).toBe("Bắt đầu giao");
  // Shop tự giao nhưng Cài đặt bắt buộc mã
  expect(quickStep(o({ status: "ready", carrier: { id: "self", name: "" } }), [{ ...carriers[0], requireCode: true }]).skip).toContain("mã vận đơn");
  expect(step({ status: "shipping" }).skip).toContain("còn thu");
  expect(step({ status: "shipping", total: 100 }).label).toBe("Khách đã nhận");
  for (const status of ["completed", "cancelled", "delivery_failed", "returning", "returned"] as const) expect(step({ status }).label).toBeUndefined();
});

test("Xác nhận tiền: số thực nhận thay số dự kiến, khác nhau thì ghi lịch sử", () => {
  const pending = o({ status: "pending", payments: [{ id: "p", provider: "cod", amount: 100, status: "pending", createdAt: "2026-12-01" }] });
  expect(paidAmount(advanced(pending, "Admin", undefined, 70))).toBe(70);
  expect(advanced(pending, "Admin", undefined, 70).history).toHaveLength(2);
  expect(paidAmount(advanced(pending, "Admin"))).toBe(100);
  expect(advanced(pending, "Admin", undefined, 100).history).toHaveLength(1);
  expect(statusOf("paid", { paymentPlan: "deposit" }).label).toBe("Đã xác nhận");
  expect(statusOf("paid", { paymentPlan: "full" }).label).toBe("Đã thanh toán");
});

test("Đơn thử không vào số liệu khách, lịch xưởng, đơn trễ hạn, còn phải thu", () => {
  const real = o({ id: "1" });
  const trial = o({ id: "2", isTest: true });
  expect(realOrders([real, trial])).toEqual([real]);
  const stats = customerStats({ phone: "0900 000 001" } as Customer, groupOrdersByPhone([real, trial]));
  expect(stats).toMatchObject({ orderCount: 1, spent: 100, cancelled: 0 });
  expect(stats.orders).toHaveLength(2);
  expect(productionLoad([real, trial]).get("2020-01-01")).toBe(2);
  const page = localOrderPage([real, trial], { ...defaultOrderFilters, late: true }, 1, 10);
  expect(page).toMatchObject({ total: 1, summary: { late: 1, toCollect: 100 } });
  expect(page.counts.all).toBe(2);
});
