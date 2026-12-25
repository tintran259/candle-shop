// Đóng form khi đang gõ dở thì hỏi "Bỏ các thay đổi chưa lưu?", chưa gõ gì thì đóng luôn (docs/pages/common.md#thay-đổi-chưa-lưu)
import type { Page } from "@playwright/test";
import { expect, test } from "./support/harness.mjs";

const at = "2026-12-20T03:00:00.000Z";
const order = {
  id: "o1",
  code: "SC261220001",
  status: "paid",
  customer: { name: "Lan Anh", email: "", phone: "0900000001" },
  shippingAddress: "1 A",
  shippingMethod: "standard",
  items: [{ id: "i", productId: "vanilla-relax", name: "Vanilla Relax", price: 100000, quantity: 1 }],
  subtotal: 100000,
  discount: 0,
  shippingFee: 0,
  total: 100000,
  paymentPlan: "full",
  paymentMethod: "cod",
  payments: [{ id: "p", provider: "cod", amount: 100000, status: "success", createdAt: at }],
  readyDate: "2099-12-30",
  history: [{ at, status: "pending", by: "x" }],
  createdAt: at,
  updatedAt: at,
};
// t: đăng nhập sẵn (support/harness.mjs)
test.beforeEach(({ t }) => void t);
const seed = (page: Page) =>
  page.addInitScript((d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)), {
    "bo-orders-v4": JSON.stringify([order]),
    "bo-site-themes-v1": JSON.stringify([{ id: "default", name: "Mặc định", isDefault: true, published: {}, draft: null, publishedAt: at, updatedAt: at }]),
  });
const ask = (page: Page) => page.getByRole("dialog").filter({ hasText: "Bỏ các thay đổi chưa lưu?" });
const close = (page: Page) => page.locator(".ant-drawer-open .ant-drawer-close, .ant-modal-wrap:visible .ant-modal-close").last().click();

// Mở form, gõ vào ô, bấm ×: hỏi lại; Tiếp tục sửa giữ chữ; Bỏ thay đổi thì đóng
const forms: { name: string; path: string; add?: string; field: string }[] = [
  { name: "Danh mục", path: "/categories", add: "Thêm danh mục", field: "Tên (tiếng Việt)" },
  { name: "Concept", path: "/concepts", add: "Thêm concept", field: "Tên (tiếng Việt)" },
  { name: "Mùi hương", path: "/scents", add: "Thêm mùi hương", field: "Tên mùi" },
  { name: "Nguồn sỉ", path: "/suppliers", add: "Thêm nguồn sỉ", field: "Tên" },
  { name: "Kho", path: "/inventory", add: "Thêm nguyên liệu", field: "Tên nguyên liệu" },
  { name: "Ghi chú đơn hàng", path: "/orders?order=o1", field: "Ghi chú nội bộ" },
];
for (const f of forms)
  test(`${f.name}: đang gõ dở mà đóng thì hỏi lại`, async ({ page }) => {
    await seed(page);
    await page.goto(f.path);
    const form = page.locator(".ant-drawer-open, .ant-modal-wrap:visible").first();
    const start = async () => {
      if (f.add) await page.getByRole("button", { name: f.add }).first().click();
    };
    const input = form.getByLabel(f.field, { exact: true });
    // Chưa gõ gì: đóng luôn, không hỏi
    if (f.add) {
      await start();
      await expect(input).toBeVisible();
      await close(page);
      await expect(input).toBeHidden();
      await expect(ask(page)).toHaveCount(0);
      await start();
    }
    await input.fill("Đang gõ dở");
    await close(page);
    await ask(page).getByRole("button", { name: "Tiếp tục sửa" }).click();
    await expect(ask(page)).toHaveCount(0);
    await expect(input).toHaveValue("Đang gõ dở");
    await close(page);
    await ask(page).getByRole("button", { name: "Bỏ thay đổi" }).click();
    await expect(input).toBeHidden();
  });

test("Ghi chú khách hàng: đóng hồ sơ và bấm Back đều hỏi lại; lưu rồi thì không hỏi", async ({ page }) => {
  await seed(page);
  await page.goto("/customers");
  await page.locator(".ant-table-row").first().click();
  const note = page.locator(".ant-drawer-open").getByLabel("Ghi chú nội bộ");
  await note.fill("Hay mua quà tặng");
  await page.goBack();
  await ask(page).getByRole("button", { name: "Tiếp tục sửa" }).click();
  await expect(note).toHaveValue("Hay mua quà tặng");
  await page.locator(".ant-drawer-open").getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu nhãn & ghi chú")).toBeVisible();
  await close(page);
  await expect(page.locator(".ant-drawer-open")).toHaveCount(0);
  await expect(ask(page)).toHaveCount(0);
});

test("Giao diện web: sửa dở mà quay lại danh sách thì hỏi lại", async ({ page }) => {
  await seed(page);
  await page.goto("/settings/site-theme/default");
  await page.locator("main input[type=text], main textarea").first().fill("Miễn phí giao nội thành");
  await expect(page.getByText("Có thay đổi chưa lưu")).toBeVisible();
  await page.getByRole("link", { name: "Về danh sách giao diện" }).click();
  await ask(page).getByRole("button", { name: "Tiếp tục sửa" }).click();
  await expect(page).toHaveURL(/site-theme\/default/);
  await page.getByRole("link", { name: "Về danh sách giao diện" }).click();
  await ask(page).getByRole("button", { name: "Bỏ thay đổi" }).click();
  await expect(page).toHaveURL(/site-theme$/);
});

test("Thêm nguyên liệu: chọn loại Sáp / Tinh dầu thì đơn vị tự đổi, đã tự chọn đơn vị thì giữ", async ({ page }) => {
  await seed(page);
  await page.goto("/inventory");
  await page.getByRole("button", { name: "Thêm nguyên liệu" }).first().click();
  const drawer = page.locator(".ant-drawer-open");
  const pick = async (name: string) => {
    await drawer.getByLabel("Loại", { exact: true }).click();
    await page.locator(".ant-select-item-option", { hasText: name }).click();
  };
  await pick("Sáp");
  await expect(drawer.getByRole("radio", { name: "Gram" })).toBeChecked();
  await pick("Tinh dầu");
  await expect(drawer.getByRole("radio", { name: "Mililít" })).toBeChecked();
  await drawer.getByText("Cái", { exact: true }).click();
  await pick("Sáp");
  await expect(drawer.getByRole("radio", { name: "Cái" })).toBeChecked();
});
