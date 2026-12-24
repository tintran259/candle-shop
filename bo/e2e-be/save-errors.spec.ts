// Lưu form khi BE lỗi (docs/pages/common.md#lưu-dữ-liệu): không báo thành công, form giữ nguyên, bấm lại thì lưu được, bấm đúp chỉ gửi một lần
import type { Page } from "@playwright/test";
import { drawer, expect, test, type Api } from "./support/fixtures";

// Chặn lệnh ghi tới path: "fail" trả 500, "slow" chờ 1,5 giây rồi cho qua. Đếm số lệnh đã gửi
async function guard(page: Page, path: string) {
  const state = { mode: "fail" as "fail" | "slow", writes: 0 };
  await page.route(`**/api${path}`, async (route) => {
    if (route.request().method() === "GET" || route.request().method() === "OPTIONS") return route.continue();
    state.writes += 1;
    if (state.mode === "fail") return route.fulfill({ status: 500, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Lỗi thử" }) });
    await new Promise((r) => setTimeout(r, 1500));
    return route.continue();
  });
  return state;
}
const failed = (page: Page) => page.getByText(/Chưa lưu được: Lỗi thử/);
const names = async (api: Api, path: string) => JSON.stringify(await api.get(path));

test("Nguồn sỉ: BE lỗi thì drawer giữ nguyên; bấm đúp lúc BE chậm chỉ ra một nguồn", async ({ page, api }) => {
  const s = await guard(page, "/admin/suppliers");
  await page.goto("/suppliers");
  await page
    .getByRole("button", { name: /Thêm nguồn sỉ/ })
    .first()
    .click();
  const d = drawer(page);
  await d.locator("#name").fill("Nguồn thử lỗi");
  await d.locator("#phone").fill("0909121343");
  const save = d.getByRole("button", { name: "Thêm nguồn sỉ" });
  await save.click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByText(/^Đã (thêm|lưu)/)).toHaveCount(0);
  await expect(d.locator("#name")).toHaveValue("Nguồn thử lỗi");
  expect(await names(api, "/admin/suppliers")).not.toContain("Nguồn thử lỗi");

  s.mode = "slow";
  s.writes = 0;
  await save.dblclick();
  await expect(page.getByText(/^Đã (thêm|lưu)/)).toHaveCount(0);
  await expect(page.getByText(/^Đã (thêm|lưu)/)).toBeVisible();
  expect(s.writes).toBe(1);
  expect((await names(api, "/admin/suppliers")).split("Nguồn thử lỗi").length - 1).toBe(1);
});

test("Mã giảm giá: BE lỗi thì không báo đã tạo, mã đang nhập còn nguyên", async ({ page, api }) => {
  await guard(page, "/admin/discounts");
  await page.goto("/discounts");
  await page.getByRole("button", { name: "Tạo mã" }).first().click();
  const d = drawer(page);
  await d.locator("#code").fill("THULOI");
  await d.locator("#percent").fill("10");
  await d.getByRole("button", { name: "Tạo mã" }).click();
  await expect(failed(page)).toBeVisible();
  await expect(page.getByText(/^Đã (tạo|lưu)/)).toHaveCount(0);
  await expect(d.locator("#code")).toHaveValue("THULOI");
  expect(await names(api, "/admin/discounts")).not.toContain("THULOI");
});

test("Cài đặt: BE lỗi thì vẫn còn thay đổi chưa lưu", async ({ page, api }) => {
  const s = await guard(page, "/admin/settings");
  await page.goto("/settings");
  await page.locator("#depositPercent").fill("35");
  const save = page.getByRole("button", { name: "Lưu cài đặt" });
  await save.click();
  await expect(failed(page)).toBeVisible();
  await expect(page.locator("#depositPercent")).toHaveValue("35");
  await expect(save).toBeEnabled();
  s.mode = "slow";
  await save.click();
  await expect(page.getByText(/^Đã lưu/).first()).toBeVisible();
  expect((await api.get<{ depositPercent: number }>("/admin/settings")).depositPercent).toBe(35);
});
