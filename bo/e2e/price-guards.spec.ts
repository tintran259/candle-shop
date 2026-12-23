// Cảnh báo bán lỗ: nến theo yêu cầu giá nhập tay, sản phẩm sau khi giá nhập đổi, đơn sau giảm giá (docs/pages/orders.md#nến-theo-yêu-cầu)
import { addCustomCandle, candleModal } from "./support/custom-candle.mjs";
import { expect, test } from "./support/harness.mjs";

const drawer = (page) => page.locator(".ant-drawer-open").last();
const setMargin = (page, minMargin: number) => page.evaluate((m) => localStorage.setItem("bo-settings-v1", JSON.stringify({ minMargin: m, priceMarkup: 2.5 })), minMargin);
// Moon Morning bán 10.000 ₫ — thấp hơn vốn công thức
const cheapMoon = (page) =>
  page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem("bo-products-v2")!);
    localStorage.setItem("bo-products-v2", JSON.stringify(list.map((p) => (p.id === "moon-morning" ? { ...p, price: 10_000, salePrice: undefined } : p))));
  });

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/");
  await setMargin(page, 50);
});

test("Nến theo yêu cầu: giá 1 cây so với vốn công thức, gợi ý giá, mở lại giữ công thức", async ({ page }) => {
  await page.goto("/orders?order=new");
  // Hũ gốm trụ 150ml vốn 45.000 ₫ + 120 g sáp đậu nành × 90 ₫ = 55.800 ₫
  const m = await addCustomCandle(page, { jar: "Hũ gốm trụ 150ml", waxes: ["Sáp đậu nành"], price: 30000, submit: false });
  const cost = m.getByRole("group", { name: "Giá vốn 1 cây" });
  await expect(cost).toContainText("Vốn 55.800");
  await expect(cost).toContainText("Thấp hơn vốn 25.800");
  // 55.800 × 2,5 = 139.500 → làm tròn lên 140.000 ₫
  await cost.getByRole("button", { name: "Gợi ý giá 1 cây: 140.000 ₫" }).click();
  await expect(m.getByRole("spinbutton", { name: "Giá 1 cây" })).toHaveValue("140.000");
  await expect(cost).toContainText("lãi 60%");
  await expect(m.getByLabel("Mô tả gửi xưởng")).toHaveValue("Hũ gốm trụ 150ml · 120 g sáp: Sáp đậu nành");
  await m.locator(".ant-modal-footer").getByRole("button", { name: "Thêm vào đơn · 140.000 ₫" }).click();
  await expect(m).toBeHidden();
  const d = drawer(page);
  await expect(d.locator(".order-line").first()).toContainText("Nến theo yêu cầu");
  await d.getByRole("button", { name: /Sửa công thức/ }).click();
  const again = candleModal(page);
  await expect(again.getByRole("spinbutton", { name: "Gram sáp" })).toHaveValue("120.0");
  await expect(again).toContainText("Hũ gốm trụ 150ml");
  await expect(again.getByRole("spinbutton", { name: "Giá 1 cây" })).toHaveValue("140.000");
});

test("Sản phẩm: giá thấp hơn vốn theo giá nhập hiện tại → cảnh báo, nhãn cạnh giá, lọc riêng", async ({ page }) => {
  await page.goto("/products");
  await expect(page.locator("main tr.ant-table-row").first()).toBeVisible();
  await expect(page.getByText(/sản phẩm cần xem lại giá bán/)).toHaveCount(0);
  await cheapMoon(page);
  await page.reload();
  await expect(page.getByText("1 sản phẩm cần xem lại giá bán")).toBeVisible();
  const row = page.locator("main tr.ant-table-row").filter({ hasText: "Moon Morning" });
  await expect(row).toContainText(/Thấp hơn vốn/);
  await page.getByRole("button", { name: "Chỉ xem các sản phẩm này" }).click();
  await expect(page.locator("main tr.ant-table-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Xem tất cả" }).click();
  await expect(page.locator("main tr.ant-table-row")).toHaveCount(8);
});

test("Tạo đơn: tiền hàng sau giảm giá thấp hơn vốn nguyên liệu → báo đơn lỗ", async ({ page }) => {
  await page.goto("/products");
  await expect(page.locator("main tr.ant-table-row").first()).toBeVisible();
  await cheapMoon(page);
  await page.goto("/orders?order=new");
  const d = drawer(page);
  await d.getByRole("button", { name: "Nến có sẵn" }).click();
  await d.getByLabel("Chọn sản phẩm").first().click();
  await page.keyboard.type("Moon Morning");
  await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Moon Morning" }).first().click();
  const alert = d.locator(".ant-alert").filter({ hasText: /Đơn lỗ/ });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("Tiền hàng sau giảm giá 10.000");
});

test("Khách chỉ cọc rồi không nhận: sản phẩm báo bỏ cọc lỗ, form sản phẩm gợi ý giá đủ bù", async ({ page }) => {
  // Phí giao phương thức mặc định 1.000.000 ₫: mọi sản phẩm mẫu đều không đủ bù khi khách bỏ cọc
  await page.evaluate(() =>
    localStorage.setItem(
      "bo-settings-v1",
      JSON.stringify({ minMargin: 0, priceMarkup: 1, depositPercent: 50, shippingOptions: [{ id: "standard", name: "Tiêu chuẩn", fee: 1_000_000, days: 3, enabled: true }] }),
    ),
  );
  await page.goto("/products");
  await expect(page.getByText(/sản phẩm cần xem lại giá bán/)).toBeVisible();
  await expect(
    page
      .locator("main")
      .getByText(/^Bỏ cọc lỗ /)
      .first(),
  ).toBeVisible();

  await page.goto("/products?edit=moon-morning");
  const note = drawer(page).getByRole("note", { name: "Khách bỏ cọc" });
  await expect(note).toContainText("Khách cọc 50% rồi không nhận: cọc");
  await expect(note).toContainText("ship 1.000.000 ₫ (phí giao mặc định)");
  await expect(note).toContainText(/lỗ .* · giá từ .* thì không lỗ/);
  await expect(drawer(page).getByRole("button", { name: /^Gợi ý giá bán: / })).toBeVisible();
});
