// Kho trên BE thật: thêm thành phẩm Sản xuất kèm mẻ đầu = hai lệnh nối nhau (tạo tồn 0 → sản xuất).
// Lỗi cũ: lệnh tạo xong BO tải lại Kho ngay (chưa có mẻ đầu) nên nguyên liệu vừa tạo báo "Hết hàng" vài giây rồi mới hết.
// Giờ còn lệnh chờ gửi thì chưa tải lại (local-store.ts reloadWhenIdle)
import { drawer, expect, test } from "./support/fixtures";

test("Thêm thành phẩm Sản xuất kèm mẻ đầu: không nháy Hết hàng trong lúc chờ BE", async ({ page, api }) => {
  // BE sản xuất chậm (như Render đang ngủ) để thấy khoảng giữa hai lệnh
  await page.route("**/admin/materials/*/produce", async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue();
  });
  await page.goto("/inventory?material=new");
  const d = drawer(page);
  await d.getByRole("radio", { name: /^Sản xuất/ }).check();
  await d.locator("#name").fill("Nến đúc thử");
  const select = d.getByLabel("Nguyên liệu dòng 1");
  const field = select.locator("xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' ant-select ')][1]");
  await expect(async () => {
    if (!(await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden)").count())) await select.click();
    await select.fill("");
    await page.keyboard.type("Sáp đậu nành");
    await page
      .locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option")
      .filter({ has: page.getByText("Sáp đậu nành", { exact: true }) })
      .first()
      .click({ timeout: 2000 });
    await expect(field.getByText("Sáp đậu nành", { exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await d.getByLabel("Lượng dòng 1").fill("100");
  await d.getByLabel("Số lượng sản xuất").fill("10");
  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Thêm vào kho" }).click();
  await expect(d).toHaveCount(0);

  // Suốt lúc BE còn đang sản xuất (tạo xong, mẻ đầu chưa xong): khối Cần nhập thêm không thêm "Nến đúc thử" hết hàng
  // (dữ liệu mẫu có sẵn 5 nguyên liệu hết hàng)
  const restock = page.getByText(/\d+ hết hàng · \d+ sắp hết/);
  await expect(restock).toBeVisible();
  // Đọc đúng thời điểm (không chờ tự thử lại như expect(locator)) để bắt được lúc nháy
  for (let i = 0; i < 12; i++) {
    expect(await restock.textContent(), `lần đọc ${i + 1}`).toContain("5 hết hàng");
    await page.waitForTimeout(300);
  }
  // BE xong: tồn thật 10
  await expect.poll(async () => (await api.get<{ name: string; stock: number }[]>("/admin/materials")).find((m) => m.name === "Nến đúc thử")?.stock, { timeout: 20_000 }).toBe(10);
  await page.getByLabel("Tìm nguyên liệu").fill("Nến đúc thử");
  const row = page.locator("main tr.ant-table-row").filter({ hasText: "Nến đúc thử" });
  await expect(row).toContainText("10 cái");
  await expect(row).not.toContainText("Hết hàng");
});
