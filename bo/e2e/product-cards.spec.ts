// Xuất thẻ sản phẩm PDF (docs/pages/product-cards.md): nút ở trang Sản phẩm, mặc định mọi mẫu đang bán, nhắc mẫu thiếu kích thước / trọng lượng,
// bỏ chọn thì không xuất, chọn lại rồi tải PDF (mỗi trang một thẻ)
import fs from "node:fs";
import { expect, test } from "./support/harness.mjs";

test("Xuất thẻ sản phẩm: chọn sản phẩm, nhắc thiếu thông số, tải PDF mỗi trang một thẻ", async ({ page, t }) => {
  void t;
  test.setTimeout(120_000);
  await page.goto("/products");
  await expect(page.locator("main tr.ant-table-row").first()).toBeVisible();
  // Mẫu đang bán đầu tiên có đủ kích thước / trọng lượng
  const first = await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem("bo-products-v2") ?? "[]");
    const p = list.find((x: { status: string }) => x.status === "active");
    Object.assign(p, { dimensions: "8 × 8 × 9 cm", weight: 200 });
    localStorage.setItem("bo-products-v2", JSON.stringify(list));
    return { name: p.name, active: list.filter((x: { status: string }) => x.status === "active").length };
  });
  await page.reload();
  await page.getByRole("button", { name: "Xuất thẻ sản phẩm" }).click();
  const dialog = page.getByRole("dialog", { name: "Xuất thẻ sản phẩm" });
  await expect(dialog.getByRole("status")).toHaveText(`${first.active} trang · A4 ngang`);
  await expect(dialog).toContainText(`${first.active - 1} sản phẩm chưa có kích thước hoặc trọng lượng`);

  await dialog.getByRole("button", { name: "Bỏ chọn" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Chưa chọn sản phẩm");
  await expect(dialog.getByRole("button", { name: /Tải PDF/ })).toBeDisabled();

  // Chọn một mẫu đủ thông số: hết nhắc
  await dialog.getByLabel("Sản phẩm").click();
  await page.keyboard.type(first.name);
  const option = page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: first.name }).first();
  await expect(option).toBeVisible();
  // Danh sách còn đang mở / lọc thì cú bấm có thể không ăn
  await page.waitForTimeout(250);
  await option.click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("status")).toHaveText("1 trang · A4 ngang");
  await expect(dialog).not.toContainText("chưa có kích thước");
  await dialog.getByRole("button", { name: "Tất cả đang bán" }).click();
  await expect(dialog.getByRole("status")).toHaveText(`${first.active} trang · A4 ngang`);

  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), dialog.getByRole("button", { name: /Tải PDF/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^the-san-pham-2510-candle-\d{4}-\d{2}-\d{2}\.pdf$/);
  const file = test.info().outputPath("the-san-pham.pdf");
  await download.saveAs(file);
  const pdf = fs.readFileSync(file);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  // Mỗi trang một sản phẩm
  expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length).toBe(first.active);
  await expect(dialog).toBeHidden({ timeout: 15_000 });
  await expect(page.getByText(`Đã tải file PDF ${first.active} thẻ sản phẩm.`)).toBeVisible();
});
