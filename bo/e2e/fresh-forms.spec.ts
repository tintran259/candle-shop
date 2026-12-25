// Mở mục A rồi đóng, mở mục B: form phải là dữ liệu của B, không giữ của A (docs/pages/common.md#form-mới-mỗi-lần-mở)
import { expect, test } from "./support/harness.mjs";

const now = new Date().toISOString();
const make = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  code: `SC-${id.toUpperCase()}`,
  status: "ready",
  customer: { name: `Khách ${id}`, email: "", phone: "0901 111 222" },
  shippingAddress: "12 Lý Thường Kiệt, Hà Nội",
  shippingMethod: "standard",
  shippingName: "Tiêu chuẩn (3 ngày)",
  shippingDays: 3,
  depositPercent: 50,
  items: [{ id: `i-${id}`, productId: "moon-morning", name: "Moon Morning", price: 400_000, quantity: 2 }],
  subtotal: 800_000,
  discount: 0,
  shippingFee: 0,
  total: 800_000,
  paymentPlan: "deposit",
  paymentMethod: "cod",
  payments: [{ id: `p-${id}`, provider: "cod", amount: 400_000, status: "success", createdAt: now }],
  readyDate: "2026-12-30",
  history: [{ at: now, status: "pending", by: "x" }],
  createdAt: now,
  updatedAt: now,
  ...over,
});
const drawer = (page) => page.locator(".ant-drawer-open").last();
const modal = (page) => page.locator(".ant-modal-wrap:not([style*='none']) .ant-modal").last();
const row = (page, code: string) => page.locator(".ant-table-row").filter({ hasText: code });

test("Nguồn sỉ: xem A rồi mở B và Lưu thì B giữ nguyên; Thêm thì form trống", async ({ page, t }) => {
  void t;
  await page.goto("/suppliers");
  const dialog = page.getByRole("dialog");
  const open = (name: string) => page.getByRole("button", { name }).first().click();
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("bo-suppliers-v1") ?? "[]").find((s) => s.name === "Hũ thủy tinh Bình Tây"));
  await open("Sửa Sáp Minh Long");
  await expect(dialog.getByLabel("Tên")).toHaveValue("Sáp Minh Long");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();

  await open("Sửa Hũ thủy tinh Bình Tây");
  await expect(dialog.getByLabel("Tên")).toHaveValue("Hũ thủy tinh Bình Tây");
  await dialog.getByRole("button", { name: "Lưu" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator(".supplier-card")).toHaveCount(2);
  await expect(page.locator(".supplier-card").filter({ hasText: "Sáp Minh Long" })).toHaveCount(1);
  expect(await stored()).toBeTruthy();

  await open("Thêm nguồn sỉ");
  await expect(dialog.getByLabel("Tên")).toHaveValue("");
  await expect(dialog.getByLabel("Số điện thoại")).toHaveValue("");
});

test("Mùi hương: xem một mùi rồi Thêm thì form trống; mở mùi khác đúng dữ liệu mùi đó", async ({ page, t }) => {
  void t;
  await page.goto("/scents");
  const dialog = page.getByRole("dialog");
  await row(page, "Vanilla Madagascar").click();
  await expect(dialog.getByLabel("Tên mùi")).toHaveValue("Vanilla Madagascar");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Thêm mùi hương" }).first().click();
  await expect(dialog.getByLabel("Tên mùi")).toHaveValue("");
  await expect(dialog.getByLabel("Câu giới thiệu")).toHaveValue("");
  await dialog.getByRole("button", { name: "Hủy" }).click();
  await expect(dialog).toBeHidden();
  await row(page, "Lavender Provence").click();
  await expect(dialog.getByLabel("Tên mùi")).toHaveValue("Lavender Provence");
});

test("Đơn hàng: mã vận đơn và lý do hủy gõ dở ở đơn A không nằm lại trong đơn B", async ({ page, t }) => {
  void t;
  await page.goto("/");
  await page.evaluate((list) => localStorage.setItem("bo-orders-v4", JSON.stringify(list)), [make("a"), make("b")]);
  await page.goto("/orders");
  // Đổi đơn không tải lại trang (tải lại thì form luôn mới, không bắt được lỗi)
  const leave = async () => {
    await modal(page).getByRole("button", { name: "Quay lại" }).click();
    await expect(page.locator(".ant-modal-wrap:visible")).toHaveCount(0);
  };
  await row(page, "SC-A").click();
  await drawer(page).getByRole("button", { name: "Giao cho vận chuyển" }).click();
  await modal(page).getByLabel("Mã vận đơn").fill("GHNCUAA");
  await leave();
  await drawer(page)
    .getByRole("button", { name: /Hủy đơn/ })
    .click();
  await modal(page).getByLabel("Lý do hủy").fill("Lý do của A");
  await leave();
  await page.goBack();
  await expect(page.locator(".ant-drawer-open")).toHaveCount(0);

  await row(page, "SC-B").click();
  await expect(drawer(page)).toContainText("SC-B");
  await drawer(page).getByRole("button", { name: "Giao cho vận chuyển" }).click();
  await expect(modal(page)).toContainText("SC-B");
  await expect(modal(page).getByLabel("Mã vận đơn")).toHaveValue("");
  await leave();
  await drawer(page)
    .getByRole("button", { name: /Hủy đơn/ })
    .click();
  await expect(modal(page).getByLabel("Lý do hủy")).toHaveValue("");
});
