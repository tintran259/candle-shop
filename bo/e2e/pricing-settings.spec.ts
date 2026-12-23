// Giá bình quân trên bảng Kho và Cài đặt lãi tối thiểu / hệ số gợi ý giá (docs/pages/inventory.md, docs/pages/settings.md)
import { expect, test } from "./support/harness.mjs";

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/");
});

test("Kho: cột Giá bình quân theo 100 g, ml và cái theo 1 đơn vị", async ({ page }) => {
  await page.goto("/inventory");
  await expect(page.getByRole("columnheader", { name: "Giá bình quân" })).toBeVisible();
  await page.getByPlaceholder(/Tên hoặc mã nguyên liệu/).fill("Sáp đậu nành");
  await expect(page.getByRole("row").filter({ hasText: "Sáp đậu nành" })).toContainText(/9\.000\s*₫\s*\/\s*100\s*g/);
  await page.getByPlaceholder(/Tên hoặc mã nguyên liệu/).fill("Tinh dầu Vanilla");
  await expect(page.getByRole("row").filter({ hasText: "Tinh dầu Vanilla" })).toContainText(/1\.800\s*₫\s*\/\s*ml/);
});

test("Cài đặt: lãi tối thiểu và hệ số gợi ý giá", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByLabel("Lãi tối thiểu")).toHaveValue("50");
  await expect(page.getByLabel("Hệ số gợi ý giá")).toHaveValue("2.5");
  await page.getByLabel("Lãi tối thiểu").fill("60");
  await page.getByRole("button", { name: "Lưu cài đặt" }).click();
  await expect(page.getByRole("button", { name: "Đã lưu" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bo-settings-v1")!).minMargin)).toBe(60);
});
