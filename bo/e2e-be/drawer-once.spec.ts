// K24 (25/12/2026): mở đơn / hồ sơ khách từ trang khác, danh sách tải xong sau drawer → drawer vẫn là một, không trượt ra hai lần
import type { Page } from "@playwright/test";
import { drawer, expect, test } from "./support/fixtures";
import { createOrder } from "./support/orders";

const SLOW = 1500;

// Đếm số drawer được dựng từ lúc bấm, trong khi API danh sách bị làm chậm
async function watch(page: Page, list: string) {
  await page.route(`**/api/admin/${list}/page?*`, async (route) => {
    await new Promise((r) => setTimeout(r, SLOW));
    await route.continue().catch(() => undefined);
  });
  await page.evaluate(() => {
    const w = window as unknown as { drawers: number };
    w.drawers = 0;
    new MutationObserver((list) =>
      list.forEach((m) =>
        m.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement && (n.matches(".ant-drawer") || n.querySelector(".ant-drawer"))) w.drawers++;
        }),
      ),
    ).observe(document.body, { childList: true, subtree: true });
  });
}
const drawers = (page: Page) => page.evaluate(() => (window as unknown as { drawers: number }).drawers);

test("Dashboard › bấm đơn: danh sách đơn tải xong không dựng lại drawer", async ({ page, api }) => {
  const order = await createOrder(page, api, "0909 240 240");
  await page.goto("/");
  const row = page.locator(`a[href$="/orders?order=${order.id}"]`).first();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await watch(page, "orders");
  const loaded = page.waitForResponse((r) => r.url().includes("/orders/page?"));
  await row.click();
  await expect(page).toHaveURL(/\/orders\?.*order=/);
  await expect(drawer(page)).toBeVisible();
  // Đánh dấu drawer đang mở: còn dấu sau khi danh sách tải xong tức là vẫn là drawer đó
  await drawer(page).evaluate((el) => el.setAttribute("data-first", "1"));
  await loaded;
  await expect(page.getByRole("tab", { name: /Tất cả/ })).toBeAttached();
  await expect(drawer(page)).toHaveAttribute("data-first", "1");
  expect(await drawers(page)).toBe(1);
});

test("Mở hồ sơ khách bằng link: danh sách khách tải xong không dựng lại drawer", async ({ page, api }) => {
  const { items } = await api.get<{ items: { customer: { id: string; name: string } }[] }>("/admin/customers/page?page=1&limit=10");
  const { customer } = items[0];
  await page.goto("/");
  await expect(page.getByRole("menuitem", { name: /Khách hàng/ })).toBeVisible();
  await watch(page, "customers");
  const loaded = page.waitForResponse((r) => r.url().includes("/customers/page?"));
  // Chuyển trang trong app (không tải lại) để giữ bộ đếm
  await page.evaluate((id) => {
    history.pushState({}, "", `/customers?customer=${id}`);
    dispatchEvent(new PopStateEvent("popstate"));
  }, customer.id);
  await expect(drawer(page)).toContainText(customer.name);
  await drawer(page).evaluate((el) => el.setAttribute("data-first", "1"));
  await loaded;
  await expect(page.getByRole("heading", { name: "Khách hàng", level: 3 })).toBeAttached();
  await expect(drawer(page)).toHaveAttribute("data-first", "1");
  expect(await drawers(page)).toBe(1);
});
