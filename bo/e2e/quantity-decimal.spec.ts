// Lượng g / ml nhận số lẻ (9,5 ml), cái vẫn số nguyên: ô Lượng cho 1 hũ ở form sản phẩm, phiếu kho (docs/pages/inventory.md)
import { expect, test } from "./support/harness.mjs";

test("Form sản phẩm: lượng tinh dầu cho 1 hũ nhập được 9,5 ml", async ({ page, t }) => {
  void t;
  await page.goto("/products?edit=new");
  const d = page.locator(".ant-drawer-open");
  const step = (name: string) => d.getByRole("region", { name, exact: true });
  await step("Hũ nến")
    .getByRole("radio", { name: /Thủy tinh trong/ })
    .click();
  await step("Hũ nến")
    .getByRole("radio", { name: /^150ml/ })
    .click();
  await step("Mùi hương")
    .getByRole("checkbox", { name: /Vanilla/ })
    .click();
  const amount = step("Mùi hương").getByLabel("Lượng Vanilla");
  // Mặc định 120 g × 8% = 9,6 ml — giữ số lẻ, không làm tròn lên 10
  await expect(amount).toHaveAttribute("placeholder", "9.6");
  await amount.fill("9.5");
  await amount.blur();
  await expect(amount).toHaveValue("9.5");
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
