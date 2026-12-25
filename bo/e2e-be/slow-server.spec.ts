// Máy chủ chậm trả lời (BE gói Free ngủ, khởi động lại ~30–60 giây): quá 5 giây mà /health cũng không trả lời thì báo đang khởi động,
// máy chủ chạy lại thì tắt — kể cả khi request cũ bị treo luôn
import type { Page } from "@playwright/test";
import { expect, test } from "./support/fixtures";

const notice = (page: Page) => page.getByText("Máy chủ đang khởi động");
const ORDERS = /\/api\/admin\/orders(\?scope=active)?$/;

test("Máy chủ ngủ: hiện thông báo, có trả lời thì ẩn", async ({ page, api }) => {
  void api;
  const wakeAt = Date.now() + 15_000;
  await page.route(/\/api\//, async (route) => {
    await new Promise((r) => setTimeout(r, Math.max(0, wakeAt - Date.now())));
    await route.continue().catch(() => undefined);
  });
  await page.goto("/orders");
  await expect(notice(page)).toBeVisible({ timeout: 12_000 });
  await expect(notice(page)).toBeHidden({ timeout: 12_000 });
});

test("Request treo khi máy chủ khởi động lại: máy chủ chạy lại là tắt thông báo và tự tải lại dữ liệu", async ({ page, api }) => {
  void api;
  let up = false;
  let calls = 0;
  await page.route(/\/api\/health$/, (route) => (up ? route.continue() : route.abort()));
  // Lần đầu không bao giờ trả lời
  await page.route(ORDERS, (route) => (++calls === 1 ? undefined : route.continue()));
  await page.goto("/orders");
  await expect(notice(page)).toBeVisible({ timeout: 10_000 });
  up = true;
  await expect(notice(page)).toBeHidden({ timeout: 6000 });
  await expect.poll(() => calls, { timeout: 8000 }).toBeGreaterThan(1);
  await expect(page.locator(".ant-table-row").first()).toBeVisible();
  await expect(notice(page)).toBeHidden();
});

test("Một request nặng mà máy chủ vẫn chạy: không báo máy chủ khởi động", async ({ page, api }) => {
  void api;
  await page.route(ORDERS, async (route) => {
    await new Promise((r) => setTimeout(r, 9000));
    await route.continue();
  });
  await page.goto("/orders");
  await page.waitForTimeout(8000);
  await expect(notice(page)).toBeHidden();
});
