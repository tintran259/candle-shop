// Đơn trùng với BE thật (docs/pages/orders.md#đơn-nhập-trùng): tạo lại đơn giống hệt thì hỏi; lỡ hoàn tất cả hai thì hủy do nhập trùng, Kho hoàn lại
import { drawer, expect, modal, test } from "./support/fixtures";
import { createOrder, fillOrder, RECIPE, stocks, type Order } from "./support/orders";

const PHONE = "0909 787 898";

test("Tạo đơn giống hệt trong 24 giờ: hỏi trước; hoàn tất cả hai rồi hủy do nhập trùng → Kho hoàn, đơn đúng giữ nguyên", async ({ page, api }) => {
  const first = await createOrder(page, api, PHONE);
  const mine = async () => (await api.get<Order[]>("/admin/orders")).filter((o) => o.customer.phone.replace(/\D/g, "") === "0909787898");

  const button = await fillOrder(page, PHONE);
  await expect(drawer(page).getByText(/1 đơn trước/)).toBeVisible();
  await button.click();
  await expect(modal(page)).toContainText(`Có thể trùng với đơn ${first.code}`);
  await modal(page).getByRole("button", { name: "Xem lại" }).click();
  await expect(drawer(page).locator("#name")).toHaveValue("Khách BE");
  expect(await mine()).toHaveLength(1);
  await button.click();
  await modal(page).getByRole("button", { name: "Vẫn tạo đơn" }).click();
  await expect(page.getByText(/Đã tạo đơn/)).toBeVisible();
  const list = await mine();
  expect(list).toHaveLength(2);
  const second = list.find((o) => o.id !== first.id)!;

  for (const id of [first.id, second.id]) {
    await api.post(`/admin/orders/${id}/advance`);
    await api.post(`/admin/orders/${id}/advance`);
    await api.post(`/admin/orders/${id}/ship`, { carrierId: "self" });
    await api.post(`/admin/orders/${id}/advance`);
  }
  const before = await stocks(api);
  await page.goto(`/orders?order=${second.id}`);
  await drawer(page).getByRole("button", { name: "Hủy do nhập trùng" }).click();
  await expect(modal(page).locator(".ant-radio-wrapper-checked")).toContainText(first.code);
  await modal(page).getByRole("button", { name: "Hủy do nhập trùng" }).click();
  await expect(page.getByText(new RegExp(`Đã hủy đơn ${second.code} do nhập trùng, hoàn 4 nguyên liệu về Kho`))).toBeVisible();
  await expect(drawer(page)).toContainText(`Nhập trùng với đơn ${first.code}`);
  const after = await stocks(api);
  for (const [id, qty] of Object.entries(RECIPE)) expect(after[id], id).toBeCloseTo(before[id] + qty, 5);
  expect((await api.get<Order>(`/admin/orders/${first.id}`)).status).toBe("completed");
  expect((await api.get<Order>(`/admin/orders/${second.id}`)).status).toBe("cancelled");
});
