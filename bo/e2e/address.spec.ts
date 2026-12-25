// Ô địa chỉ (docs/pages/address.md): tạo đơn — dán địa chỉ tự nhận tỉnh / phường (mới), có quận → chuyển địa chỉ cũ, chọn tay ghép tên vào chuỗi lưu;
// ô chữ chỉ còn số nhà (cắt tên khi dán / rời ô), lựa chọn giữ khi xóa tên khỏi chữ; Cài đặt › Địa chỉ lấy hàng lưu kèm mã
import { expect, test } from "./support/harness.mjs";

const drawer = (page) => page.locator(".ant-drawer-open").last();
const saved = (page, phone: string) => page.evaluate((p) => JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]").find((o) => o.customer.phone === p), phone);
const shown = (scope, label: string) => scope.locator(".ant-select", { has: (scope.page?.() ?? scope).getByLabel(label, { exact: true }) });

async function choose(page, scope, label: string, typed: string, option: string) {
  await scope.getByLabel(label, { exact: true }).click();
  await page.keyboard.type(typed);
  await expect(page.locator(".ant-select-item-option-active").last()).toContainText(option);
  await page.keyboard.press("Enter");
  await expect(shown(scope, label)).toContainText(option);
}

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("bo-settings-v1", JSON.stringify({ depositPercent: 50, shippingOptions: [{ id: "standard", name: "Tiêu chuẩn", fee: 0, days: 3, enabled: true }] })));
});

test("Tạo đơn: dán địa chỉ tự nhận, địa chỉ cũ có quận, chọn tay; đơn lưu chuỗi đầy đủ + mã", async ({ page }) => {
  await page.goto("/orders");
  await page.getByRole("button", { name: /Tạo đơn hàng|Tiếp tục đơn nháp/ }).click();
  const o = drawer(page);
  await o.locator("#name").fill("Khách Địa Chỉ");
  await o.locator("#phone").fill("0901 555 777");
  const address = o.locator("#address");

  // Địa chỉ mới, viết tắt
  await address.fill("12 Lê Lợi, P. Bến Thành, TP.HCM");
  await expect(shown(o, "Tỉnh / Thành phố")).toContainText("Thành phố Hồ Chí Minh");
  await expect(shown(o, "Phường / Xã")).toContainText("Phường Bến Thành");
  await expect(o.getByLabel("Quận / Huyện", { exact: true })).toHaveCount(0);

  // Có quận → tự chuyển địa chỉ cũ, 3 ô chọn
  await address.fill("45 Lê Văn Sỹ, P12, Q3, HCM");
  await expect(o.getByText("đã chuyển sang địa chỉ cũ")).toBeVisible();
  await expect(shown(o, "Quận / Huyện")).toContainText("Quận 3");
  await expect(shown(o, "Phường / Xã")).toContainText("Phường 12");

  // Bấm Địa chỉ mới, chỉ nhập số nhà rồi chọn tay → chuỗi lưu có tên phường, tỉnh
  await o.locator(".address-input .ant-segmented-item", { hasText: "Địa chỉ mới" }).click();
  await address.fill("9 Pasteur");
  await choose(page, o, "Tỉnh / Thành phố", "ho chi minh", "Thành phố Hồ Chí Minh");
  await expect(o.getByText("Chọn phường / xã để giao đúng.")).toBeVisible();
  await choose(page, o, "Phường / Xã", "ben thanh", "Phường Bến Thành");
  await expect(o.getByText("Sẽ lưu: 9 Pasteur, Phường Bến Thành, Thành phố Hồ Chí Minh")).toBeVisible();

  await o.getByRole("button", { name: "Nến có sẵn" }).click();
  await expect(async () => {
    await o.getByLabel("Chọn sản phẩm").last().click();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("Moon Morning");
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Moon Morning" }).first().click();
    await expect(o.locator("aside.order-summary")).toContainText("Moon Morning", { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  await o
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /^Tạo đơn/ })
    .click();
  await expect.poll(() => saved(page, "0901 555 777")).toBeTruthy();
  expect(await saved(page, "0901 555 777")).toMatchObject({
    shippingAddress: "9 Pasteur, Phường Bến Thành, Thành phố Hồ Chí Minh",
    shippingArea: { kind: "new", province: 79, ward: 26743 },
  });
});

test("Cài đặt: địa chỉ lấy hàng tự nhận phường / tỉnh, lưu kèm mã", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Địa chỉ lấy hàng").fill("67/10 Đường 38, Phường Hiệp Bình, TP HCM");
  await expect(shown(page, "Phường / Xã")).toContainText("Phường Hiệp Bình");
  await page.getByLabel("Địa chỉ lấy hàng").blur();
  await expect(page.getByLabel("Địa chỉ lấy hàng")).toHaveValue("67/10 Đường 38");
  await page.getByRole("button", { name: "Lưu cài đặt" }).click();
  await expect(page.getByRole("button", { name: "Đã lưu" })).toBeVisible();
  const sender = await page.evaluate(() => JSON.parse(localStorage.getItem("bo-settings-v1") ?? "{}").sender);
  // Rời ô → ô chữ còn số nhà, chuỗi lưu ghi đủ tên
  expect(sender).toMatchObject({ address: "67/10 Đường 38, Phường Hiệp Bình, Thành phố Hồ Chí Minh", area: { kind: "new", province: 79, ward: expect.any(Number) } });
});

test("Dán & nhập tự động: tin nhắn khách → điền tên, SĐT, kênh, địa chỉ (tự nhận phường); nút Dán của ô địa chỉ", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/orders");
  await page.getByRole("button", { name: /Tạo đơn hàng|Tiếp tục đơn nháp/ }).click();
  const o = drawer(page);
  await o.getByRole("button", { name: "Dán & nhập tự động" }).click();
  const box = page.getByRole("dialog", { name: "Dán & nhập tự động" });
  await box.getByLabel("Tin nhắn của khách").fill("Khách nhắn Zalo\nHọ tên: Trần Minh Anh\nSĐT: 0912.345.678\nĐ/c: 45 Lê Văn Sỹ, P12, Q3, HCM");
  await expect(box.locator(".paste-preview .is-found")).toHaveCount(4);
  await expect(box.locator(".paste-preview")).toContainText("0912 345 678");
  await box.getByRole("button", { name: "Điền 4 ô vào form" }).click();
  await expect(box).toBeHidden();
  await expect(o.locator("#name")).toHaveValue("Trần Minh Anh");
  await expect(o.locator("#phone")).toHaveValue("0912 345 678");
  await expect(o.locator("#channel").locator("xpath=ancestor::div[contains(@class,'ant-select')][1]")).toContainText("Zalo");
  // Ô chữ chỉ còn số nhà, tên đường; tỉnh / quận / phường lên ô chọn
  await expect(o.locator("#address")).toHaveValue("45 Lê Văn Sỹ");
  await expect(shown(o, "Quận / Huyện")).toContainText("Quận 3");
  await expect(shown(o, "Phường / Xã")).toContainText("Phường 12");
  await expect(o.getByText("Sẽ lưu: 45 Lê Văn Sỹ, Phường 12, Quận 3, Thành phố Hồ Chí Minh")).toBeVisible();

  // Nút Dán của ô địa chỉ: chữ nhiều dòng → một dòng, tự nhận
  await page.evaluate(() => navigator.clipboard.writeText("9 Pasteur\nPhường Bến Thành\nTP.HCM"));
  await o.locator(".address-input").getByRole("button", { name: /Dán$/ }).click();
  await expect(o.locator("#address")).toHaveValue("9 Pasteur");
  await expect(o.getByText(/Đã tự nhận: Phường Bến Thành, Thành phố Hồ Chí Minh/)).toBeVisible();
});

// Lỗi 16/12/2026: "45 Tân Lập Đông Hòa Hồ Chí Minh" — ô chữ phải còn "45 Tân Lập", xóa tên tỉnh khỏi chữ không làm mất lựa chọn
test("Địa chỉ không dấu phẩy: dán / gõ → ô chữ còn số nhà, lựa chọn giữ khi xóa tên khỏi chữ", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/orders");
  await page.getByRole("button", { name: /Tạo đơn hàng|Tiếp tục đơn nháp/ }).click();
  const o = drawer(page);
  const address = o.locator("#address");
  const picked = async () => {
    await expect(shown(o, "Tỉnh / Thành phố")).toContainText("Thành phố Hồ Chí Minh");
    await expect(shown(o, "Phường / Xã")).toContainText("Phường Đông Hòa");
  };

  // 1. Dán & nhập tự động
  await o.getByRole("button", { name: "Dán & nhập tự động" }).click();
  const box = page.getByRole("dialog", { name: "Dán & nhập tự động" });
  await box.getByLabel("Tin nhắn của khách").fill("Lê Thị Hoa\n0933 111 222\n45 Tân Lập Đông Hòa Hồ Chí Minh");
  await box.getByRole("button", { name: /^Điền \d ô vào form$/ }).click();
  await expect(box).toBeHidden();
  await expect(address).toHaveValue("45 Tân Lập");
  await picked();
  await expect(o.getByText("Sẽ lưu: 45 Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh")).toBeVisible();

  // 2. Gõ tay cả địa chỉ: nhận ngay, rời ô thì cắt tên; xóa "Hồ Chí Minh" khi đang gõ không mất lựa chọn
  await address.fill("");
  await expect(shown(o, "Tỉnh / Thành phố")).not.toContainText("Hồ Chí Minh");
  await address.pressSequentially("45 Tân Lập Đông Hòa Hồ Chí Minh");
  await picked();
  for (let i = 0; i < " Hồ Chí Minh".length; i++) await address.press("Backspace");
  await expect(address).toHaveValue("45 Tân Lập Đông Hòa");
  await picked();
  await address.blur();
  await expect(address).toHaveValue("45 Tân Lập");
  await picked();
  // Xóa thêm chữ trong ô (còn số nhà) vẫn giữ lựa chọn
  await address.press("End");
  await address.press("Backspace");
  await picked();

  // 3. Ctrl + V vào ô chữ: cắt tên ngay
  await address.fill("");
  await page.evaluate(() => navigator.clipboard.writeText("45 Tân Lập Đông Hòa Hồ Chí Minh"));
  await address.focus();
  await page.keyboard.press("ControlOrMeta+V");
  await expect(address).toHaveValue("45 Tân Lập");
  await picked();

  // 4. Chữ nhận ra phường khác → theo chữ
  await address.fill("45 Tân Lập, Phường Bến Thành, TP.HCM");
  await expect(shown(o, "Phường / Xã")).toContainText("Phường Bến Thành");

  // Đơn lưu chuỗi gọn + mã
  await address.fill("");
  await address.pressSequentially("45 Tân Lập Đông Hòa Hồ Chí Minh");
  await address.blur();
  await o.locator("#name").fill("Lê Thị Hoa");
  await o.locator("#phone").fill("0933 111 222");
  await o.getByRole("button", { name: "Nến có sẵn" }).click();
  await expect(async () => {
    await o.getByLabel("Chọn sản phẩm").last().click();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("Moon Morning");
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: "Moon Morning" }).first().click();
    await expect(o.locator("aside.order-summary")).toContainText("Moon Morning", { timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  await o
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /^Tạo đơn/ })
    .click();
  await expect.poll(() => saved(page, "0933 111 222")).toBeTruthy();
  expect(await saved(page, "0933 111 222")).toMatchObject({
    shippingAddress: "45 Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh",
    shippingArea: { kind: "new", province: 79, ward: expect.any(Number) },
  });

  // Mở lại đơn để sửa: ô chữ còn số nhà, ô chọn đủ, chuỗi không đổi
  const id = (await saved(page, "0933 111 222")).id;
  await page.goto(`/orders?order=${id}`);
  await page.getByRole("button", { name: "Sửa đơn" }).click();
  const e = drawer(page);
  await expect(e.locator("#address")).toHaveValue("45 Tân Lập");
  await expect(shown(e, "Phường / Xã")).toContainText("Phường Đông Hòa");
  await expect(e.getByText("Sẽ lưu: 45 Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh")).toBeVisible();
});

test("Dán & nhập tự động: hai số điện thoại cho chọn, tên chưa chắc báo kiểm tra, phần dư nối vào ghi chú", async ({ page }) => {
  await page.goto("/orders");
  await page.getByRole("button", { name: /Tạo đơn hàng|Tiếp tục đơn nháp/ }).click();
  const o = drawer(page);
  await o.locator("#note").fill("Gói quà");
  await o.getByRole("button", { name: "Dán & nhập tự động" }).click();
  const box = page.getByRole("dialog", { name: "Dán & nhập tự động" });
  await box.getByLabel("Tin nhắn của khách").fill("ship cho Anh Thư 0900.000.027 hoặc 0900000028, 12 Lê Lợi, Phường Bến Thành, TP.HCM nha shop, giao giờ hành chính");
  await expect(box.getByText("Cần kiểm tra: Có thể là xưng hô")).toBeVisible();
  await expect(box.getByText("Cần kiểm tra: Tin có nhiều số, chọn số nhận hàng")).toBeVisible();
  await box.getByRole("radio", { name: "0900 000 028" }).check();
  await expect(box.getByText("Cần kiểm tra: Tin có nhiều số")).toHaveCount(0);
  await box.getByRole("button", { name: "Điền 4 ô vào form" }).click();
  await expect(o.locator("#name")).toHaveValue("Anh Thư");
  await expect(o.locator("#phone")).toHaveValue("0900 000 028");
  await expect(o.locator("#address")).toHaveValue("12 Lê Lợi");
  await expect(shown(o, "Phường / Xã")).toContainText("Phường Bến Thành");
  await expect(o.locator("#note")).toHaveValue("Gói quà\ngiao giờ hành chính");
});
