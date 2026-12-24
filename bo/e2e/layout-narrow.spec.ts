// Bố cục ở 360 / 820 / 1126 / 1400px: trang không cuộn ngang, nút và số tiền không bị cắt (docs/pages/common.md#màn-hẹp)
import type { Page } from "@playwright/test";
import { expect, test } from "./support/harness.mjs";

const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const order = (id: string, status: string, total: number) => ({
  id,
  code: `SC26122400${id}`,
  status,
  customer: { name: "Nguyễn Thị Khánh", email: "", phone: "0900000001" },
  shippingAddress: "1 A",
  shippingMethod: "standard",
  depositPercent: 50,
  items: [{ id: "i", productId: "vanilla-relax", name: "Vanilla Relax", price: total, quantity: 1 }],
  subtotal: total,
  discount: 0,
  shippingFee: 0,
  total,
  paymentPlan: "full",
  paymentMethod: "cod",
  payments: [{ id: `p${id}`, provider: "cod", amount: total, status: "success", createdAt: ago(1) }],
  readyDate: "2099-12-30",
  history: [{ at: ago(1), status: "pending", by: "x" }],
  createdAt: ago(Number(id) / 10),
  updatedAt: ago(Number(id) / 10),
});
const orders = [order("1", "completed", 1_250_000), order("2", "shipping", 12_450_000), order("3", "producing", 350_000)];
const now = ago(0);
const themes = [
  { id: "default", name: "Mặc định", isDefault: true, published: {}, draft: null, publishedAt: now, updatedAt: now },
  { id: "t1", name: "Giáng sinh", isDefault: false, published: { conceptIds: ["noel"] }, draft: { conceptIds: ["noel"] }, publishedAt: now, updatedAt: now },
];
const concepts = [{ id: "noel", name: { vi: "Giáng sinh", en: "Noel" }, color: "red", hidden: false, startsOn: "2020-11-15", endsOn: "2099-12-26" }];
const posts = [
  { id: "p1", title: "Cách đốt nến lần đầu để nến cháy đều, không bị lõm giữa", slug: "bai-1", topic: "x", excerpt: "", content: "a", published: true, pinned: true, createdAt: now, updatedAt: now },
];
const material = (id: string, over: object) => ({ id, name: id, category: "other", unit: "g", tracked: true, stock: 1200, lowStock: 10, unitCost: 100, updatedAt: now, ...over });
const inventory = { materials: [material("bot", {}), material("hu", { category: "vessel", unit: "pcs", recipe: [{ materialId: "bot", quantity: 100 }] })], movements: [] };

type Viewport = { viewport: (w: number, h: number, mobile?: boolean) => Promise<void> };
const open = async (page: Page, t: Viewport, width: number, path: string) => {
  await t.viewport(width, 850, width < 500);
  await page.addInitScript((d) => Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)), {
    "bo-orders-v4": JSON.stringify(orders),
    "bo-site-themes-v1": JSON.stringify(themes),
    "bo-concepts-v1": JSON.stringify(concepts),
    "bo-posts-v1": JSON.stringify(posts),
    "bo-inventory-v2": JSON.stringify(inventory),
  });
  await page.goto(path);
};
const noPageScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
// Phần tử nằm trọn trong màn hình và không bị cắt chữ
const inside = async (page: Page, locator: ReturnType<Page["locator"]>) => {
  await expect(locator).toBeVisible();
  const box = (await locator.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
};

test("820px: Giao diện web, Danh mục, Concept — nút sửa / xóa / công tắc nằm trong khung", async ({ page, t }) => {
  await open(page, t, 820, "/settings/site-theme");
  await inside(page, page.locator(".ant-table-row .anticon-delete").last());
  await noPageScroll(page);
  for (const path of ["/categories", "/concepts"]) {
    await page.goto(path);
    await inside(page, page.locator(".ant-table-row .ant-switch").first());
    await inside(page, page.locator(".ant-table-row .anticon-delete").first());
    await noPageScroll(page);
  }
});

test("1126px: Đơn hàng thấy đủ Trạng thái + Tổng tiền không phải vuốt; Pha màu còn tiêu đề Kết quả", async ({ page, t }) => {
  await open(page, t, 1126, "/orders");
  await expect(page.locator(".ant-table-row")).toHaveCount(3);
  const table = await page.locator(".ant-table-content").evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(table).toBeLessThanOrEqual(1);
  await inside(page, page.getByText("12.450.000 ₫"));
  // Cột ghim không đè cột Trạng thái ở màn laptop
  await t.viewport(1400, 850);
  const tag = (await page.locator(".ant-table-row").first().getByText("Hoàn tất").boundingBox())!;
  const money = (await page.locator(".ant-table-row").first().locator("td").last().boundingBox())!;
  expect(tag.x + tag.width).toBeLessThanOrEqual(money.x + 1);
  await t.viewport(1126, 850);
  // Khối Thanh toán trong chi tiết đơn: số tiền một dòng, không tràn ô
  await page.goto("/orders?order=2");
  const amounts = page.locator(".ant-drawer-open").getByText("12.450.000 ₫", { exact: true });
  await expect(amounts.first()).toBeVisible();
  for (const a of await amounts.all())
    expect(await a.evaluate((el) => el.getBoundingClientRect().height < parseFloat(getComputedStyle(el).fontSize) * 2 && el.parentElement!.scrollWidth <= el.parentElement!.clientWidth)).toBe(true);
  await page.goto("/color-mix");
  const title = page.locator(".ant-card-head-title", { hasText: "Kết quả" });
  await expect(title).toBeVisible();
  expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("360px: Cẩm nang dạng thẻ, nút trong Chi tiết đơn và loại phiếu kho không cắt chữ", async ({ page, t }) => {
  await open(page, t, 360, "/posts");
  await expect(page.locator(".ant-table-thead")).toHaveCount(0);
  await expect(page.locator(".ant-table-row")).toContainText("Đã đăng");
  await noPageScroll(page);

  await page.goto("/orders?order=1");
  const buttons = page.locator(".process-actions > .ant-btn");
  await expect(buttons.filter({ hasText: "Hủy do nhập trùng" })).toBeVisible();
  for (const b of await buttons.all()) expect(await b.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);

  await page.goto("/inventory?material=hu");
  const labels = page.locator(".ant-drawer-open .seg-tight .ant-segmented-item-label");
  await expect(labels).toHaveText(["Nhập thêm", "Sản xuất", "Xuất kho", "Kiểm kê"]);
  for (const l of await labels.all()) expect(await l.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
