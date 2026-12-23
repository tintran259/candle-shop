// Lượng g / ml nhận số lẻ (9,5 ml), cái vẫn số nguyên: công thức ở form sản phẩm, phiếu kho (docs/pages/inventory.md)
import { expect, test } from "./support/harness.mjs";
import { fillFormula } from "./support/custom-candle.mjs";

test("Form sản phẩm: tinh dầu theo tỉ lệ giữ số lẻ (9,6 ml), nguyên liệu khác nhập được 9,5 ml", async ({ page, t }) => {
  void t;
  await page.goto("/products?edit=new");
  const d = page.locator(".ant-drawer-open");
  // 120 g sáp × 8% = 9,6 ml — giữ số lẻ, không làm tròn lên 10
  await fillFormula(page, d, { jar: "Hũ thủy tinh trong 150ml", waxes: ["Sáp đậu nành"], wax: 120, scents: ["Tinh dầu Vanilla"], load: 8, extras: [["Màu nhuộm trắng kem", "9.5"]] });
  const line = (name: string) => d.getByRole("list", { name: "Công thức 1 cây" }).getByRole("listitem").filter({ hasText: name });
  await expect(line("Tinh dầu Vanilla")).toContainText("9,6 /");
  await expect(d.getByRole("spinbutton", { name: "Lượng dòng 1" })).toHaveValue("9.5");
  await expect(line("Màu nhuộm trắng kem")).toContainText("9,5 /");
});

test("Phiếu kho: xuất 2,5 ml tinh dầu giữ số lẻ", async ({ page, t }) => {
  void t;
  await page.goto("/inventory/movements");
  await page.getByRole("button", { name: "Ghi phiếu kho" }).click();
  const modal = page.locator(".ant-modal").last();
  await modal.getByText("Xuất kho", { exact: true }).click();
  await expect(async () => {
    await modal.locator("#materialId").click();
    await page.keyboard.type("Vanilla");
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Tinh dầu Vanilla" }).first().click({ timeout: 2000 });
  }).toPass({ timeout: 10_000 });
  await modal.locator("#amount").fill("2.5");
  await expect(modal).toContainText("Sau phiếu: 897,5 ml");
  await modal.getByRole("button", { name: "Ghi nhận" }).click();
  await expect(page.getByRole("list", { name: "Phiếu kho" }).getByRole("listitem").first()).toContainText("2,5");
});
