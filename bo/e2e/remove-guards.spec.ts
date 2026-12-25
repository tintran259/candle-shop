// Xóa khi còn nơi dùng: sản phẩm còn đơn đang mở, nguyên liệu còn trong công thức; đơn có sản phẩm đã mất; nút Sửa / Xóa cách nhau (docs/pages/products.md#xóa-sản-phẩm)
import { expect, test } from "./support/harness.mjs";

const now = new Date().toISOString();
const make = (id: string, status: string, productId: string, name: string) => ({
  id,
  code: `SC-${id.toUpperCase()}`,
  status,
  customer: { name: `Khách ${id}`, email: "", phone: "0901 111 222" },
  shippingAddress: "12 Lý Thường Kiệt, Hà Nội",
  shippingMethod: "standard",
  items: [{ id: `i-${id}`, productId, name, price: 400_000, quantity: 1 }],
  subtotal: 400_000,
  discount: 0,
  shippingFee: 0,
  total: 400_000,
  paymentPlan: "full",
  paymentMethod: "cod",
  payments: [{ id: `p-${id}`, provider: "cod", amount: 400_000, status: "success", createdAt: now }],
  readyDate: "2026-12-30",
  history: [{ at: now, status, by: "x" }],
  createdAt: now,
  updatedAt: now,
});
const drawer = (page) => page.locator(".ant-drawer-open").last();
const confirm = (page) => page.locator(".ant-popconfirm:visible");
const row = (page, text: string) => page.locator(".ant-table-row").filter({ hasText: text });

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/");
  await page.evaluate(
    (list) => localStorage.setItem("bo-orders-v4", JSON.stringify(list)),
    [make("open", "paid", "moon-morning", "Moon Morning"), make("done", "completed", "brown-relac", "Brown Relac"), make("gone", "paid", "da-xoa", "Nến đã xóa")],
  );
});

test("Sản phẩm còn đơn đang mở: hộp Xóa chỉ báo mã đơn; chỉ còn đơn hoàn tất thì xóa được; xóa hàng loạt cũng chặn", async ({ page }) => {
  await page.goto("/products?edit=moon-morning");
  await drawer(page).locator(".ant-drawer-footer").getByRole("button", { name: "Xóa" }).click();
  await expect(confirm(page)).toContainText("Chưa xóa được");
  await expect(confirm(page)).toContainText("Còn 1 đơn đang mở (SC-OPEN)");
  await expect(confirm(page).getByRole("button", { name: "Xóa" })).toHaveCount(0);
  await confirm(page).getByRole("button", { name: "Đã hiểu" }).click();

  await page.goto("/products");
  await row(page, "Moon Morning").locator(".ant-checkbox-input").check();
  await row(page, "Brown Relac").locator(".ant-checkbox-input").check();
  const bar = page.getByRole("region", { name: "Thao tác hàng loạt" });
  await bar.getByRole("button", { name: "Xóa" }).click();
  await expect(confirm(page)).toContainText("SC-OPEN");
  await confirm(page).getByRole("button", { name: "Đã hiểu" }).click();
  await row(page, "Moon Morning").locator(".ant-checkbox-input").uncheck();
  await bar.getByRole("button", { name: "Xóa" }).click();
  await confirm(page).getByRole("button", { name: "Xóa" }).click();
  await expect(page.getByText("Đã xóa 1 sản phẩm")).toBeVisible();
  await expect(row(page, "Brown Relac")).toHaveCount(0);
  await expect(row(page, "Moon Morning")).toHaveCount(1);
});

test("Đơn có sản phẩm đã bị xóa: Bắt đầu làm báo và dẫn sang Sửa đơn, đơn giữ nguyên", async ({ page }) => {
  await page.goto("/orders?order=gone");
  await drawer(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  const modal = page.locator(".ant-modal-confirm");
  await expect(modal).toContainText("Sản phẩm trong đơn đã bị xóa");
  await expect(modal).toContainText("Nến đã xóa");
  await modal.getByRole("button", { name: "Sửa đơn" }).click();
  await expect(page.getByText(/Sửa đơn SC-GONE/)).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("bo-orders-v4")!).find((o) => o.id === "gone").status)).toBe("paid");
});

test("Nguyên liệu đang dùng trong công thức: hộp Xóa chỉ báo đang dùng ở đâu", async ({ page }) => {
  await page.goto("/inventory?material=wax-coconut");
  await drawer(page).locator(".ant-drawer-footer").getByRole("button", { name: "Xóa" }).click();
  await expect(confirm(page)).toContainText("Đang dùng ở công thức:");
  await expect(confirm(page)).toContainText("Moon Morning");
  await expect(confirm(page).getByRole("button", { name: "Xóa" })).toHaveCount(0);
});

for (const [width, height] of [
  [360, 780],
  [820, 1180],
])
  test(`Danh mục, Concept ở ${width}px: Sửa và Xóa cách nhau, bảng không tràn`, async ({ page, t }) => {
    await t.viewport(width, height, true);
    for (const path of ["/categories", "/concepts"]) {
      await page.goto(path);
      const first = page.locator(".ant-table-row").first();
      const edit = (await first.getByRole("button", { name: /^Sửa/ }).boundingBox())!;
      const del = (await first.getByRole("button", { name: /^(Xóa|Không xóa được)/ }).boundingBox())!;
      expect(del.x - (edit.x + edit.width)).toBeGreaterThanOrEqual(12);
      expect(del.x + del.width).toBeLessThanOrEqual(width);
      await t.shot(`remove-gap-${width}${path.replace("/", "-")}`);
    }
  });
