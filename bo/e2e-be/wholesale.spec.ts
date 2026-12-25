// Đơn sỉ với BE thật (docs/pages/orders.md#đơn-sỉ): tạo có nguyên liệu bán lại, trừ Kho theo kg, sửa về bán lẻ, lọc, hủy hoàn Kho
import { drawer, expect, modal, stockOf, test } from "./support/fixtures";
import { findOrder } from "./support/orders";

const PHONE = "0909 777 888";
const WAX = "wax-coconut";
type Full = { id: string; status: string; wholesale?: number; subtotal: number; items: { name: string; unit?: string; price: number; quantity: number }[]; history: { note?: string }[] };

test("Tạo đơn sỉ có nguyên liệu, Bắt đầu làm trừ Kho theo kg, sửa đổi % rồi hủy hoàn lại", async ({ page, api }) => {
  await api.post(`/admin/materials/${WAX}/movements`, { type: "in", amount: 5000, lotTotal: 500_000 });
  const name = (await api.get<{ id: string; name: string }[]>("/admin/materials")).find((m) => m.id === WAX)!.name;
  const before = await stockOf(api, WAX);
  await page.goto("/orders");
  await page.getByRole("button", { name: "Tạo đơn sỉ" }).click();
  const d = drawer(page);
  await d.locator("#name").fill("Đại lý BE");
  await d.locator("#phone").fill(PHONE);
  await d.locator("#address").fill("1 Hàng Bài, Hà Nội");
  await d.getByRole("button", { name: /Nguyên liệu$/ }).click();
  await expect(async () => {
    const box = d.getByLabel("Chọn nguyên liệu");
    await box.click();
    await box.fill(name);
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: name }).first().click({ timeout: 2000 });
    await expect(d.locator("aside.order-summary")).toContainText(`${name} (kg)`, { timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  await d.getByLabel("Đơn giá dòng 1").fill("250000");
  await d.getByLabel("Số lượng").first().fill("2");
  await d.getByLabel("Đã nhận tiền").click();
  await d
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /Tạo đơn/ })
    .click();
  await expect.poll(async () => (await findOrder(api, PHONE))?.status, { timeout: 20_000 }).toBe("paid");
  const get = () => findOrder(api, PHONE) as unknown as Promise<Full>;
  const o = await get();
  expect(o).toMatchObject({ wholesale: 20, subtotal: 500_000 });
  expect(o.items[0]).toMatchObject({ name, unit: "kg", quantity: 2, price: 250_000 });

  // Sửa đơn: đổi %, giá sửa tay giữ nguyên
  await page.goto(`/orders?order=${o.id}&edit=${o.id}`);
  const form = page.locator(".ant-drawer-open").filter({ hasText: "Sửa đơn" }).last();
  await form.getByLabel("Chiết khấu sỉ").fill("30");
  await expect(form.getByLabel("Đơn giá dòng 1")).toHaveValue("250.000");
  await form.getByRole("button", { name: /Lưu thay đổi/ }).click();
  await expect.poll(async () => (await get()).wholesale, { timeout: 20_000 }).toBe(30);
  expect((await get()).history.at(-1)!.note).toBe("Sửa đơn · Bán sỉ: chiết khấu 30%");

  await page.goto("/orders?wholesale=1");
  await expect(page.locator(".ant-table-row").filter({ hasText: "Đại lý BE" })).toContainText("Đơn sỉ −30%");

  await page.goto(`/orders?order=${o.id}`);
  await drawer(page).getByRole("button", { name: "Bắt đầu làm" }).click();
  await expect.poll(async () => (await get()).status, { timeout: 20_000 }).toBe("producing");
  expect(await stockOf(api, WAX)).toBeCloseTo(before - 2000, 5);
  await drawer(page).getByRole("button", { name: "Hủy đơn" }).click();
  await expect(modal(page)).toContainText("Nguyên liệu trong đơn hoàn hết về Kho");
  await modal(page).getByLabel("Lỗi do shop").check();
  await modal(page).getByLabel("Lý do hủy").fill("Khách đổi ý");
  await modal(page).getByRole("button", { name: "Hủy đơn" }).click();
  await expect.poll(async () => (await get()).status, { timeout: 20_000 }).toBe("cancelled");
  expect(await stockOf(api, WAX)).toBeCloseTo(before, 5);
});
