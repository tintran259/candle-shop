// Khách hàng trên BE thật: danh sách lọc / tìm / phân trang ở BE (GET /admin/customers/page), số liệu tính từ đơn ở BE
import { expect, test } from "./support/fixtures";

test("Khách hàng lọc ở BE: chỉ nhận một trang, tìm không dấu khi ngừng gõ, số liệu khớp BE", async ({ page, api }) => {
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes("/admin/customers/page") && calls.push(decodeURIComponent(r.url()).replace(/\+/g, " ")));
  const full = await api.get<{ total: number; items: { customer: { name: string } }[] }>("/admin/customers/page?limit=5000");
  await page.goto("/customers");
  await expect(page.getByText(new RegExp(`/ ${full.total} khách`))).toBeVisible();
  const name = full.items[0].customer.name;
  const plain = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
  const before = calls.length;
  await page.getByPlaceholder(/tên, email/i).pressSequentially(plain, { delay: 30 });
  await expect.poll(() => calls.some((u) => u.includes(`q=${plain}`))).toBe(true);
  expect(calls.length - before).toBeLessThanOrEqual(2);
  await expect(page.getByText(name).first()).toBeVisible();
  await expect(page.getByText(/\/ \d+ khách/)).toHaveText(/\/ [1-9]\d* khách/);
});
