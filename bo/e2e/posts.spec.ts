// Bán hàng › Cẩm nang (docs/pages/blog.md): viết bài (thanh công cụ Markdown, chèn mẫu nến, xem trước), đường dẫn tự tạo / trùng, Lưu nháp, Đăng, sửa, Gỡ, Xóa,
// hỏi lại khi rời trang chưa lưu; xem trước Google theo tiêu đề / mô tả SEO
import { expect, test } from "./support/harness.mjs";

type Saved = { id: string; slug: string; title: string; content: string; published: boolean; publishedAt: string | null; pinned: boolean; productIds: string[]; topic: string };
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-posts-v1") ?? "[]")) as Promise<Saved[]>;

test("Cẩm nang: viết bài, công cụ định dạng, chèn mẫu nến, xem trước, lưu nháp, đăng, gỡ, xóa", async ({ page, t }) => {
  void t;
  await page.goto("/posts");
  await expect(page.getByRole("heading", { name: "Cẩm nang" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Cẩm nang/ })).toBeVisible();
  await expect(page.getByText("Chưa có bài nào")).toBeVisible();

  await page.getByRole("button", { name: "Viết bài" }).click();
  await expect(page).toHaveURL(/\/posts\/new$/);
  // Bài trống: hướng dẫn mở sẵn, khung bài mẫu điền bố cục rồi xóa đi để tự viết; BO tắt gạch đỏ chính tả
  await expect(page.getByText("Cách viết bài")).toBeVisible();
  await page.getByRole("button", { name: "Dùng khung bài mẫu" }).click();
  await expect(page.getByLabel("Nội dung bài")).toHaveValue(/^Viết 2–3 câu mở đầu/);
  await expect(page.getByRole("button", { name: "Dùng khung bài mẫu" })).toHaveCount(0);
  await page.getByLabel("Nội dung bài").fill("");
  expect(await page.getByLabel("Tiêu đề bài").evaluate((el) => el.spellcheck)).toBe(false);
  // Đăng bài chưa có tiêu đề / nội dung thì báo
  await page.getByRole("button", { name: "Đăng lên web" }).click();
  await expect(page.getByText("Nhập tiêu đề bài.")).toBeVisible();
  await page.getByLabel("Tiêu đề bài").fill("Đốt nến lần đầu thế nào?");
  await page.getByRole("button", { name: "Đăng lên web" }).click();
  await expect(page.getByText("Bài cần có nội dung trước khi đăng.")).toBeVisible();

  // Thanh công cụ: H2 khi chưa chọn chữ chèn chữ mẫu; in đậm bọc chữ đang chọn
  const body = page.getByLabel("Nội dung bài");
  await page.getByRole("button", { name: /Tiêu đề mục \(H2\)/ }).click();
  await expect(body).toHaveValue("## Tiêu đề mục\n\n");
  await body.fill("Mở đầu bài.\n\n## Vì sao nến bị lõm\n\nĐốt đủ hai giờ.");
  await body.evaluate((el: HTMLTextAreaElement) => {
    const at = el.value.indexOf("hai giờ");
    el.setSelectionRange(at, at + "hai giờ".length);
  });
  await page.getByRole("button", { name: "In đậm" }).click();
  await expect(body).toHaveValue(/Đốt đủ \*\*hai giờ\*\*\./);

  // Chèn mẫu nến giữa bài
  await page.getByRole("button", { name: "Chèn mẫu nến" }).click();
  // Chờ hộp mở xong (ô tìm được focus) rồi mới bấm mẫu
  await expect(page.getByLabel("Tìm mẫu nến")).toBeFocused();
  await page.getByRole("dialog", { name: "Chèn mẫu nến" }).getByRole("button").filter({ hasText: "₫" }).first().click();
  // Thẻ mẫu chèn thành khối riêng sau hết dòng đang đứng (không tách câu)
  await expect(body).toHaveValue(/Đốt đủ \*\*hai giờ\*\*\.\n\n\[\[san-pham:[\w-]+\]\]\n\n$/);

  // Xem trước: tiêu đề, H2, chữ đậm, thẻ mẫu nến
  await page.getByRole("tab", { name: "Xem trước" }).click();
  const preview = page.locator(".post-preview");
  await expect(preview.getByRole("heading", { level: 2, name: "Vì sao nến bị lõm" })).toBeVisible();
  await expect(preview.locator("strong", { hasText: "hai giờ" })).toBeVisible();
  await expect(preview.getByText("Mẫu nến trong bài")).toBeVisible();
  await page.getByRole("tab", { name: "Soạn" }).click();

  // Google: đường dẫn tự tạo từ tiêu đề, tiêu đề SEO thay tiêu đề ở khung xem trước
  await expect(page.getByLabel("Đường dẫn")).toHaveAttribute("placeholder", "dot-nen-lan-dau-the-nao");
  await page.getByLabel("Tiêu đề SEO").fill("Cách đốt nến thơm lần đầu");
  await expect(page.getByLabel("Xem trước trên Google")).toContainText("Cách đốt nến thơm lần đầu | 2510 Candle");
  await expect(page.getByLabel("Xem trước trên Google")).toContainText("cam-nang › dot-nen-lan-dau-the-nao");
  await expect(page.getByText(/Bài khá ngắn/)).toBeVisible();

  await page.getByRole("button", { name: "Lưu nháp" }).click();
  await expect(page.getByText("Đã lưu nháp.").first()).toBeVisible();
  await expect(page).toHaveURL(/\/posts\/post-/);
  let [saved] = await stored(page);
  expect(saved).toMatchObject({ slug: "dot-nen-lan-dau-the-nao", published: false, publishedAt: null, topic: "care" });

  await page.getByRole("button", { name: "Đăng lên web" }).click();
  await expect(page.getByText("Đã đăng bài lên web.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gỡ khỏi web" })).toBeVisible();
  [saved] = await stored(page);
  expect(saved.published).toBe(true);
  const first = saved.publishedAt;
  expect(first).toBeTruthy();

  // Rời trang khi chưa lưu: hỏi lại
  await page.getByLabel("Đoạn mở đầu").fill("Ba điều nhỏ.");
  await expect(page.getByText("Có thay đổi chưa lưu")).toBeVisible();
  await page.getByRole("link", { name: "Về danh sách bài" }).click();
  await page.getByRole("button", { name: "Tiếp tục sửa" }).click();
  // Nút Lưu (antd giữ biểu tượng tải ẩn sau khi đổi từ "Đăng lên web" — tên đọc được có thể kèm "loading")
  await page.getByRole("button").filter({ hasText: /^Lưu$/ }).click();
  await expect(page.getByText("Đã lưu — web cập nhật bài.")).toBeVisible();
  await expect(page.getByText("Có thay đổi chưa lưu")).toHaveCount(0);

  // Gỡ: thành nháp, giữ ngày đăng đầu
  await page.getByRole("button", { name: "Gỡ khỏi web" }).click();
  await page.getByRole("button", { name: "Gỡ", exact: true }).click();
  await expect(page.getByText(/Đã gỡ bài khỏi web/)).toBeVisible();
  [saved] = await stored(page);
  expect(saved).toMatchObject({ published: false, publishedAt: first });

  // Thêm chủ đề ngay trong ô Chủ đề: trùng tên (khác dấu) báo lỗi; thêm xong chọn luôn cho bài
  await page.getByLabel("Chủ đề", { exact: true }).click();
  await page.getByLabel("Tên chủ đề mới").fill("qua tang");
  await expect(page.getByText('Chủ đề "qua tang" đã có.')).toBeVisible();
  await page.getByLabel("Tên chủ đề mới").fill("Tin xưởng");
  await page.getByLabel("Tên chủ đề mới").press("Enter");
  await expect(page.locator(".ant-select").filter({ has: page.getByLabel("Chủ đề", { exact: true }) })).toContainText("Tin xưởng");
  await page.getByRole("button", { name: "Lưu nháp" }).click();
  await expect(page.getByText("Đã lưu nháp.").first()).toBeVisible();
  expect((await stored(page))[0].topic).toBe("tin-xuong");
  const topicIds = () => page.evaluate(() => JSON.parse(localStorage.getItem("bo-post-topics-v1") ?? "[]").map((t: { id: string }) => t.id));
  expect(await topicIds()).toEqual(["care", "scent", "gift", "tin-xuong"]);

  // Xóa chủ đề: đang có bài (bài này) thì nút mờ; chuyển bài sang chủ đề khác thì xóa được (hỏi lại); chủ đề có sẵn không có nút xóa
  const topicBox = page.locator(".ant-select").filter({ has: page.getByLabel("Chủ đề", { exact: true }) });
  await topicBox.click();
  await expect(page.getByRole("button", { name: "Xóa chủ đề Tin xưởng" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Xóa chủ đề Quà tặng" })).toHaveCount(0);
  await page.locator(".ant-select-item-option", { hasText: "Cách dùng nến" }).click();
  await topicBox.click();
  await page.getByRole("button", { name: "Xóa chủ đề Tin xưởng" }).click();
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  await expect.poll(topicIds).toEqual(["care", "scent", "gift"]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Lưu nháp" }).click();
  await expect(page.getByText("Đã lưu nháp.").first()).toBeVisible();

  // Danh sách: bài nháp, lọc
  await page.getByRole("link", { name: "Về danh sách bài" }).click();
  await expect(page.getByRole("row", { name: /Đốt nến lần đầu thế nào\?/ })).toContainText("Nháp");
  await expect(page.getByRole("row", { name: /Đốt nến lần đầu thế nào\?/ })).toContainText("Cách dùng nến");
  await page.getByText(/^Đã đăng \(0\)$/).click();
  await expect(page.getByText("Không có bài khớp bộ lọc.")).toBeVisible();
  await page.getByText(/^Tất cả \(1\)$/).click();

  // Bài thứ hai trùng đường dẫn: báo ngay, không lưu
  await page.getByRole("button", { name: "Viết bài" }).click();
  await page.getByLabel("Tiêu đề bài").fill("Đốt nến lần đầu thế nào");
  await expect(page.getByText(/đã dùng đường dẫn này/)).toBeVisible();
  await page.getByLabel("Đường dẫn").fill("dot-nen-lan-dau-ban-2");
  await expect(page.getByText(/đã dùng đường dẫn này/)).toHaveCount(0);
  await page.getByRole("button", { name: "Lưu nháp" }).click();
  await expect(page.getByText("Đã lưu nháp.").first()).toBeVisible();
  expect((await stored(page)).map((p) => p.slug).sort()).toEqual(["dot-nen-lan-dau-ban-2", "dot-nen-lan-dau-the-nao"]);

  // Xóa
  await page.getByRole("button", { name: "Xóa" }).click();
  await page.getByRole("button", { name: "Xóa", exact: true }).last().click();
  await expect(page).toHaveURL(/\/posts$/);
  expect(await stored(page)).toHaveLength(1);
});
