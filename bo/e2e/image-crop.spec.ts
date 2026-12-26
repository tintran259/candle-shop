// Chỉnh ảnh trước khi lưu (kéo cạnh / góc khung, xoay, tỉ lệ khung hoặc Tự do): ô ảnh sản phẩm (vuông như web), ảnh khối Câu chuyện ở Giao diện web (3:2) — docs/pages/products.md#chỉnh-ảnh
import { readFileSync } from "node:fs";
import { expect, test } from "./support/harness.mjs";

// Ảnh ngang 2528×1696
const PHOTO = readFileSync(new URL("./support/photo.jpg", import.meta.url));
const drawer = (page) => page.locator(".ant-drawer-open");
// Kéo nút ở cạnh / góc khung cắt thêm (dx, dy) px
async function drag(page, handle: string, dx: number, dy: number) {
  // Chờ khung mở xong (hiệu ứng phóng của modal làm nút còn dịch chuyển)
  let box = (await page.getByLabel(handle).boundingBox())!;
  for (let prev = null as typeof box | null; !prev || prev.x !== box.x || prev.y !== box.y;) {
    prev = box;
    await page.waitForTimeout(150);
    box = (await page.getByLabel(handle).boundingBox())!;
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 8 });
  await page.mouse.up();
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-products-v2") ?? "null"));
// Kích thước thật của ảnh (data URL) sau khi cắt
const size = (page, src: string) =>
  page.evaluate(
    (s) =>
      new Promise<[number, number]>((ok) => {
        const img = new Image();
        img.onload = () => ok([img.naturalWidth, img.naturalHeight]);
        img.src = s;
      }),
    src,
  );

test("Sản phẩm: chỉnh ảnh ngang thành ảnh vuông như thẻ trên web, lưu ảnh đã cắt", async ({ page, t }) => {
  void t;
  await page.goto("/products?edit=moon-morning");
  const d = drawer(page);
  await d.locator("input[type=file]").setInputFiles({ name: "anh-ngang.jpg", mimeType: "image/jpeg", buffer: PHOTO });
  await d.getByRole("button", { name: "Chỉnh ảnh 2" }).click();

  const modal = page.getByRole("dialog", { name: "Chỉnh ảnh" });
  await expect(modal.getByText("trên thẻ sản phẩm và trang chi tiết")).toBeVisible();
  await expect(modal.getByRole("radio", { name: "1:1 · web" })).toBeChecked();
  await expect(modal.getByText("Ảnh sau khi cắt: 800 × 800 px")).toBeVisible();
  // Xoay thì khung về cỡ lớn nhất; rồi kéo góc dưới phải vào trong: khung nhỏ lại, vẫn vuông
  await modal.getByRole("button", { name: "Xoay phải" }).click();
  await drag(page, "Kéo góc dưới phải", -180, -180);
  await expect(modal.getByText(/Ảnh sau khi cắt: (\d+) × \1 px/)).toBeVisible();
  await modal.getByRole("button", { name: "Áp dụng" }).click();
  await expect(modal).toHaveCount(0);

  await d.getByRole("button", { name: "Lưu thay đổi" }).click();
  const moon = (await saved(page)).find((p) => p.id === "moon-morning");
  expect(moon.images[1]).toMatch(/^data:image\/webp/);
  const [w, h] = await size(page, moon.images[1]);
  expect(w).toBe(h);
  // Cắt từ ảnh gốc độ nét cao: khung nhỏ hơn ảnh nhưng vẫn nhiều điểm ảnh, không quá 800px
  expect(w).toBeGreaterThan(200);
  expect(w).toBeLessThan(800);
});

test("Sản phẩm: Tự do kéo cạnh đổi tỉ lệ; chỉnh lại trong cùng phiên nhớ tỉ lệ cũ; Hủy giữ nguyên ảnh", async ({ page, t }) => {
  void t;
  await page.goto("/products?edit=moon-morning");
  const d = drawer(page);
  await d.locator("input[type=file]").setInputFiles({ name: "anh-ngang.jpg", mimeType: "image/jpeg", buffer: PHOTO });
  await expect(d.locator(".image-tile img").nth(1)).toBeVisible();
  const before = await d.locator(".image-tile img").nth(1).getAttribute("src");
  await d.getByRole("button", { name: "Chỉnh ảnh 2" }).click();
  const modal = page.getByRole("dialog", { name: "Chỉnh ảnh" });
  await modal.getByText("Tự do", { exact: true }).click();
  // Kéo cạnh phải vào trong: ảnh hẹp lại, cao giữ nguyên
  await drag(page, "Kéo cạnh phải", -120, 0);
  await modal.getByRole("button", { name: "Áp dụng" }).click();
  // Ảnh thay sau khi popup đóng: đợi rồi mới đọc
  await expect(modal).toBeHidden();
  await expect(d.locator(".image-tile img").nth(1)).not.toHaveAttribute("src", before!);
  const first = await d.locator(".image-tile img").nth(1).getAttribute("src");

  // Mở lại: nhớ tỉ lệ đã chọn; Hủy thì ảnh không đổi
  await d.getByRole("button", { name: "Chỉnh ảnh 2" }).click();
  await expect(modal.getByRole("radio", { name: "Tự do" })).toBeChecked();
  await modal.getByRole("button", { name: "Hủy" }).click();
  await expect(d.locator(".image-tile img").nth(1)).toHaveAttribute("src", first!);
  const [w, h] = await size(page, first!);
  expect(w / h).toBeLessThan(2528 / 1696 - 0.1);
});

test("Giao diện web: ảnh khối Câu chuyện có nút Chỉnh ảnh, khung xem trước theo tỉ lệ 3:2 của web", async ({ page, t }) => {
  void t;
  await page.goto("/settings/site-theme/default");
  const story = page.getByRole("region", { name: "Câu chuyện" });
  await expect(story.getByRole("button", { name: "Chỉnh ảnh: Ảnh Câu chuyện" })).toHaveCount(0);
  await story.locator("input[type=file]").first().setInputFiles({ name: "story.jpg", mimeType: "image/jpeg", buffer: PHOTO });
  await story.getByRole("button", { name: "Chỉnh ảnh: Ảnh Câu chuyện" }).click();
  const modal = page.getByRole("dialog", { name: "Chỉnh ảnh" });
  await expect(modal.getByRole("radio", { name: "3:2 · web" })).toBeChecked();
  await modal.getByRole("button", { name: "Áp dụng" }).click();
  const frame = story.getByRole("img", { name: "Ảnh Câu chuyện" });
  const box = await frame.boundingBox();
  expect(Math.round((box!.width / box!.height) * 10)).toBe(15);
  // Logo không có nút chỉnh (giữ nền trong suốt, không cắt)
  await expect(page.getByRole("button", { name: /Chỉnh ảnh: Logo/ })).toHaveCount(0);
});
