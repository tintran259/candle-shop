// Hủy đơn đã thu tiền: số tiền hoàn gợi ý theo lỗi, sửa được lúc hủy và đổi sau khi hủy (docs/workflow.md#5-hoàn-tiền)
import { expect, test } from "./support/harness.mjs";

const now = new Date().toISOString();
const paidOrder = (id: string) => ({
  id,
  code: "T" + id.toUpperCase(),
  status: "paid",
  customer: { name: "Khách " + id, email: "", phone: "0900000010" },
  shippingAddress: "1 A",
  shippingMethod: "standard",
  shippingName: "Tiêu chuẩn",
  shippingDays: 3,
  depositPercent: 50,
  items: [{ id: "i-1", name: "Nến có sẵn", price: 170_000, quantity: 1 }],
  subtotal: 170_000,
  discount: 0,
  shippingFee: 0,
  total: 170_000,
  paymentPlan: "full",
  paymentMethod: "cod",
  payments: [{ id: "p-" + id, provider: "cod", amount: 170_000, status: "success", createdAt: now }],
  readyDate: "2026-12-30",
  history: [{ at: now, status: "paid", by: "x" }],
  createdAt: now,
  updatedAt: now,
});
const order = (page, id: string) => page.evaluate((id) => JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]").find((o) => o.id === id), id);
const money = (s: string) => s.replace(/\u00a0/g, " ");

test("Lỗi do khách gợi ý giữ cọc, sửa số hoàn lúc hủy rồi đổi thành không hoàn", async ({ page, t }) => {
  await page.goto("/");
  await page.evaluate((list) => localStorage.setItem("bo-orders-v4", JSON.stringify(list)), [paidOrder("rf")]);
  await page.goto("/orders?order=rf");
  const d = page.locator(".ant-drawer-open");
  await d.locator("section").getByRole("button", { name: "Hủy đơn" }).click();
  const modal = page.locator(".ant-modal-wrap:not([style*='none']) .ant-modal");
  await modal.locator("textarea").fill("Khách đổi ý");
  await modal.locator(".ant-radio-wrapper").filter({ hasText: "Lỗi do khách" }).click();
  const input = modal.getByLabel("Số tiền hoàn cho khách");
  await expect(input).toHaveValue(/85\.000/);
  expect(money(await modal.locator(".ant-form-item-extra").last().innerText())).toContain("Hoàn 85.000 ₫, giữ lại 85.000 ₫");

  // Đổi lỗi thì điền lại gợi ý; vượt số đã thu thì chặn
  await modal.locator(".ant-radio-wrapper").filter({ hasText: "Lỗi do shop" }).click();
  await expect(input).toHaveValue(/170\.000/);
  await modal.locator(".ant-radio-wrapper").filter({ hasText: "Lỗi do khách" }).click();
  await input.fill("50000");
  await expect(modal.getByRole("button", { name: /Gợi ý 85\.000/ })).toBeVisible();
  await t.shot("cancel-refund");
  await modal.locator(".ant-modal-footer").getByRole("button", { name: "Hủy đơn" }).click();
  await expect(d).toContainText("Đã hủy");
  expect((await order(page, "rf")).refundDue).toBe(50_000);

  // Sau khi hủy: đổi số tiền hoàn thành 0 → bỏ nhắc cần hoàn, ghi lịch sử
  await d.getByRole("button", { name: "Đổi số tiền hoàn" }).click();
  const due = page.locator(".ant-modal-wrap:not([style*='none']) .ant-modal").filter({ hasText: "Đổi số tiền hoàn cho khách" });
  await due.getByLabel("Số tiền hoàn").fill("0");
  await due.getByRole("button", { name: "Không hoàn tiền" }).click();
  await expect(d.getByRole("button", { name: "Ghi nhận đã hoàn tiền" })).toHaveCount(0);
  const o = await order(page, "rf");
  expect(o.refundDue).toBeUndefined();
  expect(o.history.at(-1).note).toBe("Không hoàn tiền cho khách");
});
