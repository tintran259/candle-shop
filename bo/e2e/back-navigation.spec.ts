// Đóng chi tiết (drawer) = lùi một bước như nút Back: mở chi tiết từ trang khác thì đóng là về lại đúng chỗ (lib/use-open-param.ts, docs/pages/common.md)
import { expect, test } from "./support/harness.mjs";

const top = (page) => page.locator(".ant-drawer-open").last();
const close = (page) => top(page).locator(".ant-drawer-close").click();

test("Khách hàng → đơn → hồ sơ khách: đóng lần lượt về đơn, về khách, về danh sách khách", async ({ page, t }) => {
  void t;
  await page.goto("/customers");
  await page.locator("main tr.ant-table-row").first().click();
  await expect(page).toHaveURL(/\/customers\?.*customer=/);
  const customerId = new URL(page.url()).searchParams.get("customer");

  await top(page).getByRole("listitem").first().click();
  await expect(page).toHaveURL(/\/orders\?.*order=ord/);
  const orderId = new URL(page.url()).searchParams.get("order");
  await top(page).getByRole("link", { name: /Hồ sơ/ }).click();
  await expect(page).toHaveURL(/\/customers\?.*customer=/);

  await close(page);
  await expect(page).toHaveURL(new RegExp(`/orders\\?.*order=${orderId}`));
  await expect(top(page)).toContainText("Thanh toán");
  await close(page);
  await expect(page).toHaveURL(new RegExp(`/customers\\?.*customer=${customerId}`));
  await expect(top(page)).toContainText("Tạo đơn cho khách này");
  await close(page);
  await expect(page).toHaveURL(/\/customers(\?(?!.*customer=).*)?$/);
  await expect(page.locator(".ant-drawer-open")).toHaveCount(0);
});

test("Mở thẳng link chi tiết (không có bước trước): đóng thì ở lại danh sách của trang đó", async ({ page, t }) => {
  void t;
  await page.goto("/orders");
  const id = await page.evaluate(() => JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]")[0].id);
  await page.evaluate(() => history.replaceState(null, "", "/"));
  await page.goto(`/orders?order=${id}`);
  await expect(top(page)).toContainText("Thanh toán");
  await close(page);
  await expect(page).toHaveURL(/\/orders(\?(?!.*order=).*)?$/);
  await expect(page.locator(".ant-drawer-open")).toHaveCount(0);
});
