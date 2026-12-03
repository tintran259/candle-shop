// Cài đặt › Giao diện web › xem trước khối Xưởng nến giống web: không có thẻ mẫu giả — 1–2 mẫu đang bán thì chỉ hiện các mẫu đó,
// chưa có mẫu nào thì báo "Mẫu nến mới đang được cập nhật" + nút liên hệ (fe/src/components/products/shop-empty.tsx) — chế độ lưu trên trình duyệt
import { expect, test } from "./support/harness.mjs";

const preview = (page) => page.getByLabel("Xem trước trang chủ");
const keepProducts = (page, names: string[]) =>
  page.evaluate((names) => {
    const all = JSON.parse(localStorage.getItem("bo-products-v2") ?? "[]");
    localStorage.setItem("bo-products-v2", JSON.stringify(all.filter((p) => names.includes(p.name))));
  }, names);

test("Xem trước Xưởng nến: còn 1 mẫu đang bán thì chỉ hiện mẫu đó; không còn mẫu nào thì báo sắp lên kệ + nút liên hệ", async ({ page, t }) => {
  void t;
  await page.goto("/settings/site-theme/default");
  await expect(preview(page)).toContainText("Bộ sưu tập đặc trưng");
  await expect(preview(page)).not.toContainText("Mẫu nến mới đang được cập nhật");

  // Chỉ còn 1 mẫu: hiện đúng mẫu đó, không bù thẻ nào khác
  await keepProducts(page, ["Woman Secret"]);
  await page.reload();
  await expect(preview(page)).toContainText("Woman Secret");
  await expect(preview(page)).toContainText("Bộ sưu tập đặc trưng");
  await expect(preview(page)).not.toContainText("Mẫu nến mới đang được cập nhật");

  // Không còn mẫu nào: lời mời liên hệ thay cho thẻ, ẩn nhãn bộ sưu tập
  await keepProducts(page, []);
  await page.reload();
  await expect(preview(page)).toContainText("Mẫu nến mới đang được cập nhật");
  await expect(preview(page)).toContainText("Liên hệ đặt nến");
  await expect(preview(page)).toContainText("Chưa có mẫu nào đang bán trên web");
  await expect(preview(page)).not.toContainText("Bộ sưu tập đặc trưng");
});
