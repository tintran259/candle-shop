// Bán hàng › Nguồn sỉ (docs/pages/suppliers.md): danh bạ nơi mua sỉ — thêm (link hoặc SĐT bắt buộc một), icon / ảnh, tìm không dấu, sửa, xóa,
// nút Gọi / Zalo / Mở link / Google Maps trên thẻ; menu thay mục Đánh giá
import { expect, test } from "./support/harness.mjs";

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-suppliers-v1") ?? "null"));
const card = (page, name: string) => page.locator(".supplier-card").filter({ hasText: name });

test("Nguồn sỉ: danh sách mẫu, thêm, kiểm tra link / SĐT, tìm, sửa, xóa", async ({ page, t }) => {
  void t;
  await page.goto("/suppliers");
  await expect(page.getByRole("heading", { name: "Nguồn sỉ" })).toBeVisible();
  // Menu: Nguồn sỉ thay Đánh giá
  await expect(page.getByRole("menuitem", { name: /Nguồn sỉ/ })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Đánh giá/ })).toHaveCount(0);

  // Thẻ mẫu: dòng SĐT · địa chỉ · trang web, hàng nút Gọi (tel:), Zalo, Link, Bản đồ
  const wax = card(page, "Sáp Minh Long");
  await expect(wax.getByRole("link", { name: /Gọi Sáp Minh Long/ })).toHaveAttribute("href", "tel:0901234567");
  await expect(wax.getByRole("link", { name: /Nhắn Zalo/ })).toHaveAttribute("href", "https://zalo.me/0901234567");
  // Nút Link (tên đầy đủ có tên trang cho trình đọc màn hình); tên trang hiện ở dòng thông tin
  await expect(wax.getByRole("link", { name: /Mở link Sáp Minh Long: shopee\.vn/ })).toHaveAttribute("href", /shopee\.vn/);
  await expect(wax.locator(".supplier-card-info")).toContainText("shopee.vn");

  // Địa chỉ + nút Google Maps; nguồn không có địa chỉ thì không có nút
  await expect(wax).toContainText("12 Hải Thượng Lãn Ông, Phường Chợ Lớn, TP.HCM");
  const maps = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  await expect(wax.getByRole("link", { name: /Mở Google Maps/ })).toHaveAttribute("href", maps("12 Hải Thượng Lãn Ông, Phường Chợ Lớn, TP.HCM"));
  await expect(card(page, "Hũ thủy tinh Bình Tây").getByRole("link", { name: /Mở Google Maps/ })).toHaveCount(0);

  // Thêm: thiếu link và SĐT thì báo lỗi
  await page.getByRole("button", { name: "Thêm nguồn sỉ" }).first().click();
  const drawer = page.getByRole("dialog");
  await drawer.getByLabel("Tên").fill("Bấc gỗ Đà Lạt");
  await drawer.getByLabel("Mô tả").fill("Bấc gỗ, bấc cotton, lô 500 cái");
  await drawer.getByRole("radio", { name: "Bấc, sáp" }).click();
  await drawer.getByRole("button", { name: "Thêm nguồn sỉ" }).click();
  await expect(drawer.getByText("Nhập link hoặc số điện thoại.").first()).toBeVisible();
  // Link không cần https://; SĐT quá ngắn thì báo
  await drawer.getByLabel("Số điện thoại").fill("123");
  await drawer.getByRole("button", { name: "Thêm nguồn sỉ" }).click();
  await expect(drawer.getByText("Số điện thoại quá ngắn.")).toBeVisible();
  await drawer.getByLabel("Số điện thoại").fill("");
  await drawer.getByLabel("Link").fill("facebook.com/bacgodalat");
  await drawer.getByRole("button", { name: "Thêm nguồn sỉ" }).click();
  await expect(drawer).toBeHidden();
  const added = card(page, "Bấc gỗ Đà Lạt");
  await expect(added).toBeVisible();
  await expect(added.getByRole("link", { name: /Mở link/ })).toHaveAttribute("href", "https://facebook.com/bacgodalat");
  await expect(added.getByRole("link", { name: /Gọi/ })).toHaveCount(0);
  const saved = (await stored(page)).find((s) => s.name === "Bấc gỗ Đà Lạt");
  expect(saved).toMatchObject({ icon: "fire", link: "https://facebook.com/bacgodalat", description: "Bấc gỗ, bấc cotton, lô 500 cái" });

  // Tìm không dấu
  await page.getByLabel("Tìm nguồn sỉ").fill("bac go");
  await expect(page.locator(".supplier-card")).toHaveCount(1);
  await expect(page.getByText("1 / 3 nguồn sỉ")).toBeVisible();
  await page.getByLabel("Tìm nguồn sỉ").fill("khong co");
  await expect(page.getByText("Không có nguồn sỉ khớp tìm kiếm")).toBeVisible();
  await page.getByLabel("Tìm nguồn sỉ").fill("");

  // Sửa: thêm SĐT → có nút Gọi + Zalo
  await page.getByRole("button", { name: "Sửa Bấc gỗ Đà Lạt" }).click();
  await drawer.getByLabel("Số điện thoại").fill("0912 000 111");
  // Ô địa chỉ như Tạo đơn: chưa nhập thì nút Google Maps tắt; gõ cả địa chỉ → tự nhận phường / tỉnh, ô chữ còn số nhà, chuỗi lưu ghi đủ tên + mã
  const full = "67/10 Đường 38, Phường Hiệp Bình, Thành phố Hồ Chí Minh";
  await expect(drawer.getByRole("button", { name: "Mở Google Maps" })).toBeDisabled();
  await drawer.getByLabel("Địa chỉ", { exact: true }).fill("67/10 Đường 38, Phường Hiệp Bình, TP HCM");
  await expect(drawer.locator(".address-input")).toContainText("Phường Hiệp Bình");
  await drawer.getByLabel("Địa chỉ", { exact: true }).blur();
  await expect(drawer.getByLabel("Địa chỉ", { exact: true })).toHaveValue("67/10 Đường 38");
  await expect(drawer.getByRole("link", { name: "Mở Google Maps" })).toHaveAttribute("href", maps(full));
  await drawer.getByRole("button", { name: "Lưu" }).click();
  await expect(drawer).toBeHidden();
  await expect(added.getByRole("link", { name: /Gọi/ })).toHaveAttribute("href", "tel:0912000111");
  await expect(added.getByRole("link", { name: /Nhắn Zalo/ })).toBeVisible();

  await expect(added.getByRole("link", { name: /Mở Google Maps/ })).toHaveAttribute("href", maps(full));
  expect((await stored(page)).find((s) => s.name === "Bấc gỗ Đà Lạt")).toMatchObject({ address: full, area: { kind: "new", province: 79, ward: expect.any(Number) } });
  // Mở lại: ô chữ chỉ còn số nhà, phường / tỉnh giữ trong ô chọn
  await page.getByRole("button", { name: "Sửa Bấc gỗ Đà Lạt" }).click();
  await expect(drawer.getByLabel("Địa chỉ", { exact: true })).toHaveValue("67/10 Đường 38");
  await expect(drawer.locator(".address-input")).toContainText("Phường Hiệp Bình");
  await drawer.getByRole("button", { name: "Hủy" }).click();
  await expect(drawer).toBeHidden();
  await page.getByLabel("Tìm nguồn sỉ").fill("hiep binh");
  await expect(page.locator(".supplier-card")).toHaveCount(1);
  await page.getByLabel("Tìm nguồn sỉ").fill("");

  // Xóa
  await page.getByRole("button", { name: "Sửa Bấc gỗ Đà Lạt" }).click();
  await drawer.getByRole("button", { name: "Xóa" }).click();
  await page.locator(".ant-popconfirm").getByRole("button", { name: "Xóa" }).click();
  await expect(added).toHaveCount(0);
  expect((await stored(page)).map((s) => s.name)).toEqual(["Sáp Minh Long", "Hũ thủy tinh Bình Tây"]);
});

test("Nguồn sỉ trên điện thoại: một cột, không tràn ngang, drawer cả màn hình", async ({ page, t }) => {
  await t.viewport(390, 844, true);
  await page.goto("/suppliers");
  await expect(page.locator(".supplier-card")).toHaveCount(2);
  expect(await t.overflow(".supplier-grid")).toEqual([]);
  const [a, b] = await page.locator(".supplier-card").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
  expect(a).toBe(b);
  await page.getByRole("button", { name: "Sửa Sáp Minh Long" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await t.shot("suppliers-drawer-mobile");
});
