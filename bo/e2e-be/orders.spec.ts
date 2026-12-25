// Luồng đơn hàng trên BE thật: thao tác trên giao diện BO, đọc lại BE để đối chiếu (trạng thái, tiền, Kho)
import type { Page } from "@playwright/test";
import { drawer, expect, modal, test, type Api } from "./support/fixtures";
import { createOrder, RECIPE, stocks, type Order } from "./support/orders";

// Bấm nút bước kế tiếp trong drawer đơn (tên nút có kèm tên icon phía trước) rồi chờ BE ghi nhận trạng thái mới
async function advance(page: Page, api: Api, order: Order, button: string, status: string) {
  await drawer(page)
    .getByRole("button", { name: new RegExp(`${button}$`) })
    .click();
  await expect.poll(async () => (await api.get<Order>(`/admin/orders/${order.id}`)).status, { timeout: 20_000 }).toBe(status);
}

test("Tạo đơn → Bắt đầu làm (trừ Kho) → Làm xong → Giao → Khách nhận (thu nốt) → Hoàn tất", async ({ page, api }) => {
  const before = await stocks(api);
  const order = await createOrder(page, api, "0909 111 222");
  expect(order.total).toBe(850_000);
  expect(order.payments).toEqual([expect.objectContaining({ amount: 425_000, status: "success" })]);
  // Đã thanh toán mới giữ nguyên liệu, chưa trừ Kho
  expect(await stocks(api)).toEqual(before);

  await page.goto(`/orders?order=${order.id}`);
  await expect(drawer(page)).toContainText(order.code);
  await advance(page, api, order, "Bắt đầu làm", "producing");
  const after = await stocks(api);
  for (const [id, qty] of Object.entries(RECIPE)) expect(after[id], id).toBe(before[id] - qty);

  await advance(page, api, order, "Đã làm xong", "ready");

  await drawer(page)
    .getByRole("button", { name: /Giao cho vận chuyển$/ })
    .click();
  const m = modal(page);
  await m.getByLabel("Mã vận đơn").fill("ghn be01");
  await m.getByRole("button", { name: "Giao cho vận chuyển" }).click();
  await expect(m).toBeHidden();
  await expect.poll(async () => (await api.get<Order>(`/admin/orders/${order.id}`)).status).toBe("shipping");
  expect((await api.get<Order>(`/admin/orders/${order.id}`)).shipment?.trackingCode).toBe("GHNBE01");

  // Còn 425.000 ₫: hỏi đã thu đủ chưa
  await drawer(page)
    .getByRole("button", { name: /Khách đã nhận$/ })
    .click();
  await page.getByRole("button", { name: "Đã thu đủ, hoàn tất" }).click();
  await expect.poll(async () => (await api.get<Order>(`/admin/orders/${order.id}`)).status, { timeout: 20_000 }).toBe("completed");
  const done = await api.get<Order>(`/admin/orders/${order.id}`);
  expect(done.payments.filter((p) => p.status === "success").reduce((s, p) => s + p.amount, 0)).toBe(850_000);
  await expect(drawer(page)).toContainText("Hoàn tất");

  // Tải lại trang: giao diện đọc đúng dữ liệu BE
  await page.reload();
  await expect(drawer(page)).toContainText("Hoàn tất");
  await expect(drawer(page)).toContainText("GHNBE01");
});

test("Hủy đơn đang làm, chưa làm: BE hoàn nguyên liệu về Kho", async ({ page, api }) => {
  const before = await stocks(api);
  const order = await createOrder(page, api, "0909 333 444");
  await page.goto(`/orders?order=${order.id}`);
  await advance(page, api, order, "Bắt đầu làm", "producing");
  expect((await stocks(api))["wax-coconut"]).toBe(before["wax-coconut"] - 130);

  await drawer(page)
    .getByRole("button", { name: /Hủy đơn$/ })
    .click();
  const m = modal(page);
  await m.locator("textarea").first().fill("Khách đổi ý");
  await m.locator(".ant-radio-wrapper", { hasText: "Lỗi do shop" }).click();
  await m.locator(".ant-radio-wrapper", { hasText: "Chưa làm" }).click();
  await m.locator(".ant-modal-footer").getByRole("button", { name: "Hủy đơn" }).click();
  await expect.poll(async () => (await api.get<Order>(`/admin/orders/${order.id}`)).status, { timeout: 20_000 }).toBe("cancelled");
  expect(await stocks(api)).toEqual(before);
});

test("Trang Đơn hàng lọc ở BE: chỉ nhận một trang, tìm mã đơn khi ngừng gõ, tab theo trạng thái", async ({ page, api }) => {
  const order = await createOrder(page, api, "0909 333 444");
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes("/admin/orders/page") && calls.push(decodeURIComponent(r.url())));
  const full = await api.get<{ total: number; counts: Record<string, number> }>("/admin/orders/page?limit=1");
  await page.goto("/orders");
  await expect(page.getByText(new RegExp(`/ ${full.total} đơn`))).toBeVisible();
  const before = calls.length;
  await page.getByPlaceholder(/mã vận đơn/i).pressSequentially(order.code.toLowerCase(), { delay: 30 });
  await expect.poll(() => calls.some((u) => u.includes(`q=${order.code.toLowerCase()}`))).toBe(true);
  expect(calls.length - before).toBeLessThanOrEqual(2);
  await expect(page.getByRole("row").filter({ hasText: order.code })).toHaveCount(1);
  // Tab "Đã thanh toán" gửi status lên BE, số trên tab lấy từ BE
  await page.getByRole("tab", { name: new RegExp(`Đã thanh toán · ${full.counts.paid}`) }).click();
  await expect.poll(() => calls.some((u) => u.includes("status=paid"))).toBe(true);
});

test("Danh sách đơn: nút Bắt đầu làm trên dòng ghi BE; gắn nhãn Đơn thử thì đơn rời số liệu Tổng quan", async ({ page, api }) => {
  const order = await createOrder(page, api, "0909 565 656");
  const before = await stocks(api);
  await page.goto("/orders");
  await page.getByRole("button", { name: `Bắt đầu làm — đơn ${order.code}` }).click();
  await expect.poll(async () => (await api.get<Order>(`/admin/orders/${order.id}`)).status, { timeout: 20_000 }).toBe("producing");
  const after = await stocks(api);
  for (const [id, qty] of Object.entries(RECIPE)) expect(after[id], id).toBe(before[id] - qty);

  const inReport = async () => (await api.get<{ orders: Order[] }>("/admin/orders/dashboard?since=2020-01-01")).orders.some((o) => o.id === order.id);
  expect(await inReport()).toBe(true);
  await page.goto(`/orders?order=${order.id}`);
  await drawer(page).getByRole("switch", { name: "Đơn thử" }).click();
  await expect.poll(inReport, { timeout: 20_000 }).toBe(false);
});
