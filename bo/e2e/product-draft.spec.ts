// Sản phẩm nháp: form Thêm sản phẩm tự lưu nháp, đóng vẫn giữ, mở lại điền tiếp, bỏ nháp (docs/pages/products.md#sản-phẩm-nháp)
import { expect, test } from "./support/harness.mjs";

const drawer = (page) => page.locator(".ant-drawer-open");

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/products");
  await expect(page.locator("main tr.ant-table-row").first()).toBeVisible();
});

test("Sản phẩm nháp: đóng form vẫn giữ, mở lại điền tiếp, bỏ nháp", async ({ page }) => {
  const draft = () => page.evaluate(() => JSON.parse(localStorage.getItem("bo-product-draft-v1") ?? "null"));
  await page.getByRole("button", { name: "Thêm sản phẩm" }).click();
  const d = drawer(page);
  await d.locator("#name").fill("Nến Nháp");
  await d.locator("#price").fill("250000");
  await d.locator(".ant-form-item").filter({ hasText: "Kích cỡ trên web" }).getByText("Lớn", { exact: true }).click();
  await expect(d.getByText("Đã lưu nháp")).toBeVisible();
  await expect.poll(async () => (await draft())?.values?.name).toBe("Nến Nháp");
  // Đóng không hỏi, nút đầu trang thành Tiếp tục sản phẩm nháp
  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Hủy" }).click();
  await expect(page.locator(".ant-modal-confirm")).toHaveCount(0);
  await page.getByRole("button", { name: "Tiếp tục sản phẩm nháp" }).click();
  await expect(d.getByText(/Đang tiếp tục sản phẩm nháp lưu lúc/)).toBeVisible();
  await expect(d.locator("#name")).toHaveValue("Nến Nháp");
  await expect(d.locator("#slug")).toHaveValue("nen-nhap");
  await expect(d.locator(".ant-form-item").filter({ hasText: "Kích cỡ trên web" }).locator(".ant-radio-button-wrapper-checked")).toHaveText("Lớn");
  // Bỏ nháp: hỏi lại, xóa hẳn
  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Bỏ nháp" }).click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Bỏ nháp" }).click();
  await expect(page.getByRole("button", { name: "plus Thêm sản phẩm" })).toBeVisible();
  expect(await draft()).toBeNull();
  // Sửa sản phẩm có sẵn không tạo nháp
  await page.goto("/products?edit=moon-morning");
  await drawer(page).locator("#name").fill("Moon Morning 2");
  await page.waitForTimeout(600);
  expect(await draft()).toBeNull();
});
