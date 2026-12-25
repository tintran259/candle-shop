// Chuyển bước ngay trên danh sách / hàng loạt, xem + sửa số tiền khi xác nhận thanh toán, Bắt đầu giao (Shop tự giao),
// chuyến tự kết thúc, đơn thử — docs/pages/orders.md
import { sampleOrders } from "./support/samples";
import { expect, test } from "./support/harness.mjs";
import type { Order } from "@/lib/orders/types";

test.use({ samples: false });

const base = sampleOrders.find((o) => o.status === "ready")!;
const paidUp = [{ id: "p1", provider: "cod" as const, amount: base.total, status: "success" as const, createdAt: base.createdAt }];
const make = (n: number, over: Partial<Order>): Order => ({
  ...base,
  id: `ord-b-${n}`,
  code: `DH-B${n}`,
  customer: { name: `Khách ${n}`, phone: `0900 000 00${n}`, email: "" },
  carrier: { id: "self", name: "Shop tự giao" },
  shipment: undefined,
  payments: paidUp,
  ...over,
});
const waiting = (amount: number) => [{ id: "p1", provider: "cod" as const, amount, status: "pending" as const, createdAt: base.createdAt }];
const orders = [
  make(1, { status: "producing" }),
  make(2, { status: "ready" }),
  make(3, { status: "ready", carrier: { id: "ghn", name: "Giao Hàng Nhanh" } }),
  make(4, { status: "pending", paymentPlan: "deposit", depositPercent: 50, payments: waiting(100_000) }),
  make(5, { status: "shipping", payments: [], shipment: { carrierId: "self", carrier: "Shop tự giao", at: base.createdAt } }),
];
const saved = async (page, n: number) => ((await page.evaluate(() => JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]"))) as Order[]).find((o) => o.id === `ord-b-${n}`)!;
const drawer = (page) => page.locator(".ant-drawer-open");

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.addInitScript((list) => {
    if (localStorage.getItem("bo-orders-v4") === null) localStorage.setItem("bo-orders-v4", list);
  }, JSON.stringify(orders));
});

test("Nút bước kế tiếp trên dòng: chuyển ngay, không mở chi tiết đơn; bước liên quan tiền / mã vận đơn không có nút", async ({ page }) => {
  await page.goto("/orders");
  await page.getByRole("button", { name: "Đã làm xong — đơn DH-B1" }).click();
  await expect.poll(async () => (await saved(page, 1)).status).toBe("ready");
  await expect(drawer(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Bắt đầu giao — đơn DH-B2" })).toBeVisible();
  for (const n of [3, 4, 5]) await expect(page.getByRole("button", { name: new RegExp(`— đơn DH-B${n}$`) })).toHaveCount(0);
});

test("Chọn nhiều đơn › Chuyển bước: xem trước, chuyển đơn làm được, bỏ qua đơn cần tiền / mã vận đơn", async ({ page }) => {
  await page.goto("/orders");
  for (const n of [1, 2, 3, 4, 5]) await page.getByRole("checkbox", { name: `Chọn đơn DH-B${n}` }).check();
  await page.getByRole("button", { name: "Chuyển bước" }).click();
  const ask = page.locator(".ant-modal-confirm");
  await expect(ask).toContainText("Chuyển 2 đơn sang bước tiếp theo?");
  await expect(ask).toContainText("1 đơn: Đã làm xong");
  await expect(ask).toContainText("1 đơn: Bắt đầu giao");
  await expect(ask).toContainText("DH-B3: cần nhập mã vận đơn");
  await expect(ask).toContainText("DH-B4: cần xác nhận tiền đã nhận");
  await expect(ask).toContainText("DH-B5: còn thu");
  await ask.getByRole("button", { name: "Chuyển bước" }).click();
  await expect(page.getByText("Đã chuyển bước 2 đơn.")).toBeVisible();
  const now = await Promise.all([1, 2, 3, 4, 5].map(async (n) => (await saved(page, n)).status));
  expect(now).toEqual(["ready", "shipping", "ready", "pending", "shipping"]);
});

test("Đơn Shop tự giao: Bắt đầu giao đi luôn, không hỏi mã vận đơn / phí", async ({ page }) => {
  await page.goto("/orders?order=ord-b-2");
  await drawer(page).getByRole("button", { name: "Bắt đầu giao" }).click();
  await expect.poll(async () => (await saved(page, 2)).status).toBe("shipping");
  expect((await saved(page, 2)).shipment).toMatchObject({ carrierId: "self" });
});

test("Xác nhận đã thanh toán: thấy số tiền, sửa được khi khách chuyển khác; đơn cọc mang nhãn Đã xác nhận", async ({ page }) => {
  await page.goto("/orders?order=ord-b-4");
  await drawer(page).getByRole("button", { name: "Xác nhận đã thanh toán" }).click();
  const modal = page.locator(".ant-modal");
  const amount = modal.getByLabel("Số tiền đã nhận");
  await expect(amount).toHaveValue(/100\.000/);
  await amount.fill("80000");
  await expect(modal.getByText(/Còn thu .* khi giao/)).toBeVisible();
  await modal.getByRole("button", { name: "Xác nhận đã nhận" }).click();
  await expect.poll(async () => (await saved(page, 4)).status).toBe("paid");
  const o = await saved(page, 4);
  expect(o.payments).toMatchObject([{ amount: 80_000, status: "success" }]);
  expect(o.history.some((e) => e.kind === "payment" && e.note?.startsWith("Thực nhận"))).toBe(true);
  await expect(drawer(page).getByRole("heading", { name: "Đã xác nhận" })).toBeVisible();
});

test("Chuyến giao tự kết thúc khi mọi đơn đã xử lý", async ({ page }) => {
  await page.addInitScript((at) => {
    if (localStorage.getItem("bo-delivery-trips-v1") !== null) return;
    const trip = {
      id: "trip-1",
      status: "active",
      start: { lat: 10.7, lng: 106.7, label: "Shop" },
      roundTrip: false,
      stops: [{ orderId: "ord-b-5" }],
      distance: 1000,
      duration: 300,
      createdAt: at,
      updatedAt: at,
    };
    localStorage.setItem("bo-delivery-trips-v1", JSON.stringify([trip]));
  }, base.createdAt);
  await page.goto("/deliveries");
  const run = page.locator("#trip-trip-1");
  await run.getByRole("button", { name: "Đã giao" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đã giao" }).click();
  await expect(page.getByText(/chuyến giao tự kết thúc/)).toBeVisible();
  await expect(run).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bo-delivery-trips-v1")!)[0].status)).toBe("done");
});

test("Đơn thử: gắn nhãn ở Ghi chú, hiện trên danh sách, bỏ nhãn được", async ({ page }) => {
  await page.goto("/orders?order=ord-b-1");
  const toggle = drawer(page).getByRole("switch", { name: "Đơn thử" });
  await toggle.click();
  await expect.poll(async () => (await saved(page, 1)).isTest).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".ant-table-row", { hasText: "DH-B1" }).getByText("Đơn thử")).toBeVisible();
  await page.goto("/orders?order=ord-b-1");
  await toggle.click();
  await expect.poll(async () => (await saved(page, 1)).isTest).toBeUndefined();
});
