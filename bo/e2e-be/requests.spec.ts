// Gọi API gọn trên BE thật: BO không tải mọi đơn (chỉ ?scope=active), mỗi trang danh sách chỉ gọi BE một lần khi mở
// (StrictMode ở máy dev chạy effect hai lần; kho tải xong không làm trang gọi lại), đổi trạng thái thì gọi đúng một lần nữa
import { expect, test } from "./support/fixtures";

test("Không tải mọi đơn; mỗi trang danh sách gọi BE một lần", async ({ page, api }) => {
  void api; // nạp dữ liệu mẫu + đăng nhập
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes("/api/admin/") && calls.push(decodeURIComponent(new URL(r.url()).pathname + new URL(r.url()).search)));
  const count = (re: RegExp) => calls.filter((u) => re.test(u)).length;

  for (const [path, list] of [
    ["/orders", /\/admin\/orders\/page\?/],
    ["/customers", /\/admin\/customers\/page\?/],
    ["/inventory/movements", /\/admin\/stock-movements\/page\?/],
    ["/", /\/admin\/orders\/dashboard\?/],
  ] as const) {
    calls.length = 0;
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(count(list), `${path}: ${calls.join(" | ")}`).toBe(1);
    // Không có lượt GET nào trùng hệt nhau
    expect(new Set(calls).size, `${path}: ${calls.join(" | ")}`).toBe(calls.length);
  }
  // Danh sách đơn đầy đủ không bao giờ được tải
  for (const path of ["/discounts", "/deliveries"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(calls.filter((u) => /\/admin\/orders(\?(?!scope=active)|$)/.test(u))).toEqual([]);

  // Đổi tab trạng thái: một lượt gọi, có vòng quay đang tải trong lúc chờ
  await page.goto("/orders");
  await page.waitForLoadState("networkidle");
  calls.length = 0;
  await page.route("**/admin/orders/page?*status=paid*", async (r) => {
    await new Promise((ok) => setTimeout(ok, 800));
    await r.continue();
  });
  await page.getByRole("tab", { name: /Đã thanh toán/ }).click();
  await expect(page.locator("main [aria-busy='true'] .ant-spin-spinning")).toBeVisible();
  await expect(page.locator("main [aria-busy='true']")).toHaveCount(0);
  expect(count(/\/admin\/orders\/page\?.*status=paid/)).toBe(1);
});
