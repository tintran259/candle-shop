// Sửa đơn chờ BE nhận rồi mới báo (docs/pages/orders.md#gửi-đơn): BE lỗi thì form giữ nguyên, đơn chưa đổi; bấm đúp chỉ gửi một lần
import { drawer, expect, test } from "./support/fixtures";
import { createOrder, type Order } from "./support/orders";

test("Sửa đơn: BE lỗi giữ form, chưa báo đã lưu; bấm lại thì lưu; bấm đúp gửi một lần, đóng form về chi tiết đơn", async ({ page, api }) => {
  const order = await createOrder(page, api, "0909 343 565");
  const note = async () => (await api.get<Order & { note?: string }>(`/admin/orders/${order.id}`)).note;
  await page.goto(`/orders?order=${order.id}`);
  await drawer(page).getByRole("button", { name: "Sửa đơn" }).click();
  await expect(page).toHaveURL(/edit=/);
  const d = drawer(page);
  await d.locator("#note").fill("Giao buổi chiều");

  let puts = 0;
  let mode: "fail" | "slow" = "fail";
  await page.route(`**/api/admin/orders/${order.id}`, async (route) => {
    if (route.request().method() !== "PUT") return route.continue();
    puts += 1;
    if (mode === "fail") return route.fulfill({ status: 500, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ message: "Lỗi thử" }) });
    await new Promise((r) => setTimeout(r, 2000));
    return route.continue();
  });
  const save = d.getByRole("button", { name: /Lưu thay đổi/ });
  await save.click();
  await expect(page.getByText(/Chưa lưu được thay đổi: Lỗi thử/)).toBeVisible();
  await expect(page.getByText(/Đã lưu \d+ thay đổi/)).toHaveCount(0);
  await expect(d.locator("#note")).toHaveValue("Giao buổi chiều");
  await expect(d.locator("#note")).toBeEnabled();
  expect(await note()).toBeFalsy();

  mode = "slow";
  puts = 0;
  await save.dblclick();
  await expect(d.locator("#note")).toBeDisabled();
  await expect(page.getByText(/Đã lưu \d+ thay đổi/)).toHaveCount(0);
  await expect(page.getByText(/Đã lưu 1 thay đổi/)).toBeVisible();
  await expect(page).not.toHaveURL(/edit=/);
  await expect(page).toHaveURL(new RegExp(`order=${order.id}`));
  await expect(drawer(page)).toContainText("Giao buổi chiều");
  expect(puts).toBe(1);
  expect(await note()).toBe("Giao buổi chiều");
});
