// Vật dụng kèm đơn (hộp, thiệp…): danh sách mặc định ở Cài đặt, nút Thêm vật dụng mặc định ở Tạo đơn, không tính tiền khách,
// giữ / trừ Kho như nguyên liệu của nến, giá nhập vào giá vốn đơn (docs/pages/orders.md#vật-dụng-kèm-đơn)
import { expect, test } from "./support/harness.mjs";

const drawer = (page) => page.locator(".ant-drawer-open").last();
const saved = (page, phone: string) => page.evaluate((p) => JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]").find((o) => o.customer.phone === p), phone);
const stock = (page, id: string) => page.evaluate((id) => JSON.parse(localStorage.getItem("bo-inventory-v2") ?? "{}").materials?.find((m) => m.id === id)?.stock, id);

test("Cài đặt danh sách mặc định → Tạo đơn thêm vật dụng, tổng đơn không đổi, giữ rồi trừ Kho, vào giá vốn", async ({ page, t }) => {
  // Cài đặt › Vật dụng kèm đơn: thêm Hộp quà × 1
  await page.goto("/settings");
  const section = page.locator("#vat-dung-kem-don");
  await section.getByRole("button", { name: /Thêm vật dụng$/ }).click();
  await section.getByLabel("Vật dụng dòng 1", { exact: true }).click();
  await page.keyboard.type("Hộp quà cứng");
  await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Hộp quà cứng" }).first().click();
  await section.getByLabel("Số lượng dòng 1").fill("1");
  await page.getByRole("button", { name: "Lưu cài đặt" }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("bo-settings-v1") ?? "{}").orderSupplies)).toEqual([{ materialId: "box-gift", quantity: 1 }]);
  const box0 = (await stock(page, "box-gift")) ?? 25;

  // Tạo đơn: Moon Morning + Thêm vật dụng mặc định
  await page.goto("/orders");
  await page.getByRole("button", { name: /Tạo đơn hàng|Tiếp tục đơn nháp/ }).click();
  const o = drawer(page);
  await o.locator("#name").fill("Khách Hộp Quà");
  await o.locator("#phone").fill("0901 500 500");
  await o.locator("#address").fill("1 Hàng Bài, Hà Nội");
  await o.getByRole("button", { name: "Nến có sẵn" }).click();
  await expect(async () => {
    await o.getByLabel("Chọn sản phẩm").last().click();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("Moon Morning");
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Moon Morning" }).first().click();
    await expect(o.locator("aside.order-summary")).toContainText("Moon Morning", { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  const supplies = o.locator("section").filter({ hasText: "Vật dụng kèm đơn" });
  await supplies.getByRole("button", { name: "Thêm vật dụng mặc định" }).click();
  await expect(supplies.getByLabel("Số lượng dòng 1")).toHaveValue("1");
  // Bấm lại không thêm trùng
  await supplies.getByRole("button", { name: "Thêm vật dụng mặc định" }).click();
  await expect(supplies.getByLabel("Số lượng dòng 2")).toHaveCount(0);
  await supplies.getByLabel("Số lượng dòng 1").fill("2");
  await expect(supplies).toContainText("Tặng khách · shop chịu 50.000");
  await expect(o.locator("aside.order-summary")).toContainText("Tặng");
  await expect(o.locator("aside.order-summary")).toContainText(/Tổng\s*850\.000/);
  await t.shot("create-supplies");
  await o.getByLabel("Đã nhận tiền").click();
  await o
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /^Tạo đơn/ })
    .click();
  await expect.poll(() => saved(page, "0901 500 500")).toBeTruthy();
  const order = await saved(page, "0901 500 500");
  expect(order.supplies).toEqual([{ materialId: "box-gift", name: "Hộp quà cứng kèm thiệp", quantity: 2 }]);
  expect(order.total).toBe(order.subtotal - order.discount + order.shippingFee);

  // Chi tiết đơn: dòng vật dụng, giá vốn gồm 2 × 25.000
  const d = drawer(page);
  await expect(d.getByRole("group", { name: "Vật dụng kèm đơn" })).toContainText("Hộp quà cứng kèm thiệp × 2 · tặng");
  // Bắt đầu làm: trừ Kho cả vật dụng
  await d.getByRole("button", { name: "Bắt đầu làm" }).click();
  await expect.poll(() => stock(page, "box-gift")).toBe(box0 - 2);
  expect((await saved(page, "0901 500 500")).materialCost).toBeGreaterThanOrEqual(50_000);
});

test("Tính tiền khách: bật công tắc thì điền Giá bán ở Kho (không phải giá nhập), cộng giá × số lượng vào tổng đơn", async ({ page, t }) => {
  // Kho › Hộp quà: giá nhập 25.000, đặt Giá bán 35.000
  await page.goto("/inventory?material=box-gift");
  const m = drawer(page);
  await m.getByLabel("Giá bán").fill("35000");
  await m.getByRole("button", { name: /Lưu/ }).last().click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("bo-inventory-v2") ?? "{}").materials?.find((x) => x.id === "box-gift")?.salePrice)).toBe(35_000);

  await t.viewport(390, 844, true);
  await page.goto("/orders?order=new");
  const o = drawer(page);
  await o.locator("#name").fill("Khách Hũ Trứng");
  await o.locator("#phone").fill("0901 600 600");
  await o.locator("#address").fill("1 Hàng Bài, Hà Nội");
  await o.getByRole("button", { name: "Nến có sẵn" }).click();
  await expect(async () => {
    await o.getByLabel("Chọn sản phẩm").last().click();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("Moon Morning");
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Moon Morning" }).first().click();
    await expect(o.locator("aside.order-summary")).toContainText("Moon Morning", { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  const supplies = o.locator("section").filter({ hasText: "Vật dụng kèm đơn" });
  await supplies.getByRole("button", { name: /Thêm vật dụng$/ }).click();
  await supplies.getByLabel("Vật dụng dòng 1", { exact: true }).click();
  await page.keyboard.type("Hộp quà cứng");
  await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Hộp quà cứng" }).first().click();
  await supplies.getByLabel("Tính tiền khách dòng 1").click();
  await expect(supplies.getByLabel("Giá vật dụng dòng 1")).toHaveValue(/35\.000/);
  await supplies.getByLabel("Giá vật dụng dòng 1").fill("30000");
  await expect(supplies).toContainText("+ 30.000");
  await expect(o.locator("aside.order-summary")).toContainText(/Tổng\s*880\.000/);
  await supplies.scrollIntoViewIfNeeded();
  await t.shot("supply-charge-mobile");
  await o
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /^Tạo đơn/ })
    .click();
  await expect.poll(() => saved(page, "0901 600 600")).toBeTruthy();
  const order = await saved(page, "0901 600 600");
  expect(order.supplies).toEqual([{ materialId: "box-gift", name: "Hộp quà cứng kèm thiệp", quantity: 1, price: 30_000 }]);
  expect(order.subtotal).toBe(880_000);
});
