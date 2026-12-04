// Danh mục con (hai cấp): thêm con dưới cha, con xếp ngay dưới cha, chặn xóa cha còn con, cha có con không làm con được,
// ẩn cha thì con "Ẩn theo cha", sản phẩm thuộc con: tag ghi kèm cha, lọc theo cha gồm cả con (docs/pages/categories.md#danh-mục-con)
import { expect, test } from "./support/harness.mjs";

const rows = (page) => page.locator("main tr.ant-table-row");
const modal = (page) => page.locator(".ant-modal-wrap:not([style*='none']) .ant-modal").last();
const choose = async (page, select, text) => {
  await select.click();
  await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: text }).first().click();
};

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/categories");
  await expect(rows(page).first()).toBeVisible();
});

test("Danh mục con: thêm dưới cha, xếp dưới cha, chặn xóa cha, hai cấp, ẩn theo cha", async ({ page }) => {
  await page.getByRole("button", { name: "Thêm danh mục" }).click();
  const m = modal(page);
  await m.locator("input#vi").fill("Nến hũ");
  await choose(page, m.getByLabel("Thuộc danh mục"), "Thiên nhiên");
  await m.locator(".ant-modal-footer button").last().click();
  await expect(m).toBeHidden();

  // Con nằm ngay dưới cha, ghi "Thuộc Thiên nhiên"
  const names = await rows(page).evaluateAll((list) => list.map((r) => (r as HTMLElement).innerText.replace(/\s+/g, " ")));
  const parent = names.findIndex((x) => x.includes("Thiên nhiên") && !x.includes("Thuộc"));
  expect(names[parent + 1]).toContain("Nến hũ");
  expect(names[parent + 1]).toContain("Thuộc Thiên nhiên");
  // Cha còn con: không xóa được
  await expect(page.getByRole("button", { name: "Không xóa được Thiên nhiên" })).toBeDisabled();

  // Cha đang có con: ô Thuộc danh mục bị khóa
  await page.getByRole("button", { name: "Sửa Thiên nhiên" }).click();
  await expect(modal(page).getByLabel("Thuộc danh mục")).toBeDisabled();
  await modal(page).locator(".ant-modal-footer button").first().click();
  // Mục khác chỉ chọn được cha cấp trên cùng (không có Nến hũ)
  await page.getByRole("button", { name: "Sửa Trái cây" }).click();
  await modal(page).getByLabel("Thuộc danh mục").click();
  const options = page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option");
  await expect(options.filter({ hasText: "Thiên nhiên" })).toHaveCount(1);
  await expect(options.filter({ hasText: "Nến hũ" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await modal(page).locator(".ant-modal-footer button").first().click();

  // Ẩn cha: con ghi "Ẩn theo cha"
  await page.getByRole("switch", { name: "Hiện trên web: Thiên nhiên" }).click();
  await expect(rows(page).filter({ hasText: "Nến hũ" })).toContainText("Ẩn theo cha");
});

test("Sản phẩm thuộc danh mục con: tag ghi kèm cha, lọc theo cha gồm cả con, đếm vào cha", async ({ page }) => {
  await page.evaluate(() => {
    const cats = JSON.parse(localStorage.getItem("bo-categories-v1") ?? "null") ?? [
      { id: "nature", name: { vi: "Thiên nhiên", en: "Nature" }, color: "green", hidden: false },
      { id: "parfum", name: { vi: "Nước hoa", en: "Parfum" }, color: "purple", hidden: false },
      { id: "fruits", name: { vi: "Trái cây", en: "Fruits" }, color: "orange", hidden: false },
    ];
    localStorage.setItem("bo-categories-v1", JSON.stringify([...cats, { id: "nen-hu", name: { vi: "Nến hũ", en: "Jar" }, color: "gold", hidden: false, parentId: "nature" }]));
    const products = JSON.parse(localStorage.getItem("bo-products-v2") ?? "[]");
    localStorage.setItem("bo-products-v2", JSON.stringify(products.map((p) => (p.id === "moonlight-aurora" ? { ...p, categoryId: "nen-hu" } : p))));
  });
  await page.reload();
  // Đếm: con 1 sản phẩm, cha gồm cả con
  await expect(rows(page).filter({ hasText: "Nến hũ" })).toContainText("1 sản phẩm");

  await page.goto("/products?category=nature");
  const row = page.locator("main tr.ant-table-row").filter({ hasText: "Moonlight Aurora" });
  await expect(row).toBeVisible();
  await expect(row).toContainText("Thiên nhiên › Nến hũ");

  // Form sản phẩm: danh mục con ghi kèm cha
  await page.goto("/products?edit=moonlight-aurora");
  await expect(page.locator(".ant-drawer-open .ant-form-item").filter({ hasText: "Danh mục" }).first()).toContainText("Thiên nhiên › Nến hũ");
});
