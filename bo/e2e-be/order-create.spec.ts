// Tạo đơn chờ BE nhận rồi mới báo (docs/pages/orders.md#gửi-đơn): BE lỗi thì form giữ nguyên, bấm nhiều lần chỉ một đơn, mất phản hồi không ghi trùng
import { drawer, expect, test } from "./support/fixtures";
import { fillOrder, type Order } from "./support/orders";

const PHONE = "0909 121 343";
const CREATE = "**/api/admin/orders";
const count = async (api: { get: <T>(p: string) => Promise<T> }) => (await api.get<Order[]>("/admin/orders")).filter((o) => o.customer.phone.replace(/\D/g, "") === "0909121343").length;

test("BE lỗi: không báo đã tạo, giữ form + nháp; bấm lại thì tạo được. BE chậm: bấm đúp chỉ một đơn", async ({ page, api }) => {
  const button = await fillOrder(page, PHONE);
  let posts = 0;
  let mode: "fail" | "slow" = "fail";
  await page.route(CREATE, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    posts += 1;
    if (mode === "fail") return route.fulfill({ status: 500, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Lỗi thử" }) });
    await new Promise((r) => setTimeout(r, 2000));
    return route.continue();
  });

  await button.click();
  await expect(page.getByText(/Chưa tạo được đơn: Lỗi thử/)).toBeVisible();
  await expect(page.getByText(/Đã tạo đơn/)).toHaveCount(0);
  await expect(drawer(page).locator("#name")).toHaveValue("Khách BE");
  await expect(drawer(page).locator("aside.order-summary")).toContainText("Moon Morning");
  expect(await count(api)).toBe(0);
  // Nháp vẫn còn trên BE (gửi sau khi ngừng gõ 1 giây; chưa có nháp thì BE trả rỗng, không phải JSON)
  const draftName = () =>
    api
      .get<{ values?: { name?: string } }>("/admin/order-draft")
      .then((d) => d.values?.name)
      .catch(() => undefined);
  await expect.poll(draftName).toBe("Khách BE");

  mode = "slow";
  posts = 0;
  await button.dblclick();
  // Đang chờ BE: chưa báo, form khóa, đóng không được
  await expect(drawer(page).locator("#name")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(drawer(page).locator("#name")).toBeVisible();
  await expect(page.getByText(/Đã tạo đơn/)).toHaveCount(0);
  await expect(page.getByText(/Đã tạo đơn/)).toBeVisible();
  expect(posts).toBe(1);
  expect(await count(api)).toBe(1);
});

test("Mất phản hồi khi tạo đơn: BE đã tạo, BO gửi lại cùng khóa → một đơn", async ({ page, api }) => {
  const button = await fillOrder(page, PHONE);
  let posts = 0;
  await page.route(CREATE, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    posts += 1;
    if (posts > 1) return route.continue();
    await route.fetch();
    return route.abort("internetdisconnected");
  });
  await button.click();
  await expect(page.getByText(/Mất kết nối máy chủ — 1 thay đổi chưa lưu/)).toBeVisible();
  await expect(page.getByText(/Đã tạo đơn/)).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText(/Đã tạo đơn/)).toBeVisible();
  expect(posts).toBe(2);
  expect(await count(api)).toBe(1);
});
