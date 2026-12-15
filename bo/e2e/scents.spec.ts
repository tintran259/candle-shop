// Sản phẩm › Mùi hương (docs/pages/scents.md): danh sách mẫu, số mẫu nến theo tinh dầu, thêm (đường dẫn tự tạo, hiện trên web cần mô tả), lọc, sửa, xóa
import { expect, test } from "./support/harness.mjs";

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-scents-v1") ?? "null"));
const row = (page, name: string) => page.locator(".ant-table-row").filter({ hasText: name });

test("Mùi hương: danh sách, thêm, kiểm tra mô tả khi hiện trên web, lọc, sửa, xóa", async ({ page, t }) => {
  void t;
  await page.goto("/scents");
  await expect(page.getByRole("heading", { name: "Mùi hương" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Mùi hương/ })).toBeVisible();

  // Mẫu: Vanilla (tinh dầu oil-vanilla → 1 mẫu nến, đang hiện), Lavender (2 mẫu, ẩn)
  const vanilla = row(page, "Vanilla Madagascar");
  await expect(vanilla).toContainText("Ngọt ấm");
  await expect(vanilla).toContainText("Tinh dầu Vanilla");
  await expect(vanilla).toContainText("Đang hiện");
  await expect(vanilla.locator("td").nth(3)).toHaveText("1");
  await expect(row(page, "Lavender Provence").locator("td").nth(3)).toHaveText("2");

  // Thêm: bật "Hiện trên web" mà chưa có mô tả thì báo
  await page.getByRole("button", { name: "Thêm mùi hương" }).first().click();
  const drawer = page.getByRole("dialog");
  await drawer.getByLabel("Tên mùi").fill("Gỗ đàn hương");
  await drawer.getByLabel("Nhóm hương").click();
  await page.getByTitle("Hương gỗ").click();
  await expect(drawer.getByText("Web: /mui-huong/go-dan-huong")).toBeVisible();
  await drawer.getByLabel("Câu giới thiệu").fill("Ấm, khô, trầm lắng.");
  await drawer.getByLabel("Nốt cuối").fill("Đàn hương, tuyết tùng");
  await drawer.getByLabel("Hợp với").fill("Đọc sách");
  await drawer.getByLabel("Hợp với").press("Enter");
  await drawer.getByLabel("Tinh dầu trong Kho").click();
  await page.getByTitle("Tinh dầu Sandalwood").click();
  await drawer.getByLabel("Tên mùi").click();
  await expect(drawer.getByText(/Web hiện 2 mẫu nến/)).toBeVisible();
  await drawer.getByLabel("Hiện trên web").click();
  await drawer.getByRole("button", { name: "Thêm mùi hương" }).click();
  await expect(drawer.getByText("Viết mô tả trước khi hiện mùi hương trên web.")).toBeVisible();
  await drawer.getByLabel("Mô tả").fill("Gỗ đàn hương ấm và khô.\n- Hợp góc làm việc");
  await drawer.getByRole("button", { name: "Thêm mùi hương" }).click();
  await expect(drawer).toBeHidden();

  const wood = row(page, "Gỗ đàn hương");
  await expect(wood).toContainText("Hương gỗ");
  await expect(wood).toContainText("Đang hiện");
  const saved = (await stored(page)).find((s) => s.name === "Gỗ đàn hương");
  expect(saved).toMatchObject({ slug: "go-dan-huong", family: "go", baseNotes: "Đàn hương, tuyết tùng", moods: ["Đọc sách"], materialIds: ["oil-sandalwood"], published: true });

  // Lọc: nhóm hương, trạng thái, tìm không dấu theo nốt hương
  await page.getByLabel("Lọc trạng thái").click();
  await page.getByTitle("Đang ẩn").click();
  await expect(page.locator(".ant-table-row")).toHaveCount(1);
  await expect(page.getByText("1 / 3 mùi hương")).toBeVisible();
  await page.getByLabel("Lọc trạng thái").click();
  await page.getByTitle("Mọi trạng thái").click();
  await page.getByLabel("Tìm mùi hương").fill("tuyet tung");
  await expect(page.locator(".ant-table-row")).toHaveCount(1);
  await page.getByLabel("Tìm mùi hương").fill("");

  // Sửa: đổi đường dẫn, ẩn khỏi web
  await wood.click();
  await drawer.getByLabel("Đường dẫn").fill("dan-huong");
  await drawer.getByLabel("Hiện trên web").click();
  await drawer.getByRole("button", { name: "Lưu" }).click();
  await expect(drawer).toBeHidden();
  await expect(wood).toContainText("Ẩn");
  expect((await stored(page)).find((s) => s.name === "Gỗ đàn hương")).toMatchObject({ slug: "dan-huong", published: false });

  // Xóa
  await wood.click();
  await drawer.getByRole("button", { name: "Xóa" }).click();
  await page.getByRole("tooltip").getByRole("button", { name: "Xóa" }).click();
  await expect(wood).toHaveCount(0);
  expect((await stored(page)).some((s) => s.name === "Gỗ đàn hương")).toBe(false);
});
