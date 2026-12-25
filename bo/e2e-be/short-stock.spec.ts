// Thiếu nguyên liệu: tạo đơn thì nhận luôn hoặc giữ nháp để sang Kho; Bắt đầu làm chỉ báo thiếu và dẫn sang Kho (docs/pages/orders.md#thiếu-nguyên-liệu)
import { drawer, expect, modal, stockOf, test, type Api } from "./support/fixtures";
import { addCustomCandle } from "../e2e/support/custom-candle.mjs";
import { fillOrder, findOrder, RECIPE } from "./support/orders";

const PHONE = "0909 454 545";
const WAX = "wax-coconut";
const count = (api: Api, amount: number) => api.post(`/admin/materials/${WAX}/movements`, { type: "adjust", amount });
const buy = (api: Api) => api.post(`/admin/materials/${WAX}/movements`, { type: "in", amount: 1000, lotTotal: 200000 });

test("Vẫn nhận đơn; Bắt đầu làm báo thiếu sáp, dẫn sang Kho; nhập kho xong bấm lại thì Đang làm", async ({ page, api }) => {
  await count(api, 30);
  const button = await fillOrder(page, PHONE);
  await expect(drawer(page).locator("aside.order-summary")).toContainText("Kho không đủ nguyên liệu");
  await button.click();
  await expect(modal(page)).toContainText("Cần mua thêm");
  await modal(page).getByRole("button", { name: "Vẫn nhận đơn" }).click();
  await expect.poll(async () => (await findOrder(api, PHONE))?.status, { timeout: 20_000 }).toBe("paid");
  const order = (await findOrder(api, PHONE))!;

  await page.goto(`/orders?order=${order.id}`);
  await expect(drawer(page)).toContainText("Thiếu hàng");
  await drawer(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  await expect(modal(page)).toContainText("Chưa đủ nguyên liệu để bắt đầu làm");
  await expect(modal(page)).toContainText("thiếu 100 g (cần 130, còn 30)");
  await expect(modal(page).getByRole("spinbutton")).toHaveCount(0);
  await modal(page).getByRole("button", { name: "Sang Kho nhập hàng" }).click();
  await expect(page).toHaveURL(/\/inventory/);
  await expect(page.getByRole("list", { name: "Cần mua cho đơn đã nhận" })).toContainText("thiếu 100 g");
  expect((await findOrder(api, PHONE))!.status).toBe("paid");
  expect(await stockOf(api, WAX)).toBe(30);

  await buy(api);
  await page.goto(`/orders?order=${order.id}`);
  await drawer(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  await expect.poll(async () => (await findOrder(api, PHONE))?.status, { timeout: 20_000 }).toBe("producing");
  expect(await stockOf(api, WAX)).toBeCloseTo(1030 - RECIPE[WAX], 5);
});

test("Lưu nháp, sang Kho: chưa tạo đơn, nhập kho xong mở lại nháp tạo được đơn, không hỏi thiếu nữa", async ({ page, api }) => {
  await count(api, 30);
  await (await fillOrder(page, PHONE)).click();
  await modal(page).getByRole("button", { name: "Lưu nháp, sang Kho" }).click();
  await expect(page).toHaveURL(/\/inventory/);
  expect(await findOrder(api, PHONE)).toBeUndefined();
  expect((await api.get<{ values?: { name?: string } }>("/admin/order-draft")).values?.name).toBe("Khách BE");

  await buy(api);
  await page.goto("/orders");
  await page.getByRole("button", { name: "Tiếp tục đơn nháp" }).click();
  await expect(drawer(page).locator("#phone")).toHaveValue(/0909/);
  await drawer(page)
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /Tạo đơn/ })
    .click();
  await expect.poll(async () => !!(await findOrder(api, PHONE)), { timeout: 20_000 }).toBe(true);
});

test("Nến theo yêu cầu: Kho đủ 1 cây, đặt 2 cây vẫn nhận đơn được; Bắt đầu làm mới chặn", async ({ page, api }) => {
  await count(api, 200);
  const button = await fillOrder(page, PHONE);
  const o = drawer(page);
  await o.getByRole("button", { name: "Bỏ sản phẩm 1" }).click();
  await addCustomCandle(page, { waxes: ["Sáp dừa"], wax: 130, price: 500000, description: "Nến thử thiếu sáp" });
  await expect(o.getByText("Kho đủ 1 cây")).toBeVisible();
  await o.getByLabel("Số lượng", { exact: true }).fill("2");
  await expect(o.getByText("Kho chỉ đủ 1 cây, cần mua thêm")).toBeVisible();
  await button.click();
  await expect(modal(page)).toContainText("Cần mua thêm");
  await modal(page).getByRole("button", { name: "Vẫn nhận đơn" }).click();
  await expect.poll(async () => (await findOrder(api, PHONE))?.status, { timeout: 20_000 }).toBe("paid");
  const order = (await findOrder(api, PHONE))!;

  await page.goto(`/orders?order=${order.id}`);
  await drawer(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  await expect(modal(page)).toContainText("thiếu 60 g (cần 260, còn 200)");
  expect(await stockOf(api, WAX)).toBe(200);
});
