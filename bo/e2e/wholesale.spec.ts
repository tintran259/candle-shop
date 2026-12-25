// Tạo đơn sỉ trên giao diện (docs/pages/orders.md#đơn-sỉ): % chiết khấu, giá sửa tay, nguyên liệu bán lại, nháp, lọc
import type { Page } from "@playwright/test";
import { expect, test } from "./support/harness.mjs";

test.beforeEach(({ t }) => void t);

const drawer = (page: Page) => page.locator(".ant-drawer-open");
const orders = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]"));
const pick = async (page: Page, label: string, text: string) => {
  const box = drawer(page).getByLabel(label).last();
  await expect(async () => {
    await box.click();
    await box.fill(text);
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: text }).first().click({ timeout: 2000 });
    await expect(drawer(page).locator("aside.order-summary")).toContainText(text, { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
};
// Giá nhập sáp để có giá bán lại
const waxCost = (page: Page) =>
  page.evaluate(() => {
    const at = new Date().toISOString();
    const wax = { id: "wax", name: "Sáp thử", category: "wax", unit: "g", tracked: true, stock: 5000, lowStock: 0, unitCost: 100, updatedAt: at };
    localStorage.setItem("bo-inventory-v2", JSON.stringify({ materials: [wax], movements: [] }));
  });

test("Tạo đơn sỉ: giá trừ %, sửa tay giữ nguyên khi đổi %, nguyên liệu theo kg, cảnh báo dưới vốn, ẩn mã giảm giá", async ({ page }) => {
  await page.goto("/orders");
  await waxCost(page);
  await page.reload();
  await page.getByRole("button", { name: "Tạo đơn sỉ" }).click();
  const d = drawer(page);
  await expect(d.locator(".ant-drawer-title")).toHaveText("Tạo đơn sỉ");
  await expect(d.getByLabel("Chiết khấu sỉ")).toHaveValue("20");
  await expect(d.getByLabel("Mã giảm giá")).toHaveCount(0);
  await d.locator("#name").fill("Đại lý An");
  await d.locator("#phone").fill("0909 111 222");
  await d.locator("#address").fill("1 Hàng Bài, Hà Nội");

  await d.getByRole("button", { name: "Nến có sẵn" }).click();
  await pick(page, "Chọn sản phẩm", "Moon Morning");
  await expect(d.getByLabel("Đơn giá dòng 1")).toHaveValue("680.000");
  await d.getByRole("button", { name: /Nguyên liệu$/ }).click();
  await pick(page, "Chọn nguyên liệu", "Sáp thử");
  await expect(d.getByLabel("Đơn giá dòng 2")).toHaveValue("104.000");
  await d.getByLabel("Số lượng").nth(1).fill("6");
  await expect(d.getByRole("group", { name: "Sản phẩm 2" })).toContainText("Kho chỉ đủ 5 × kg");
  await d.getByLabel("Số lượng").nth(1).fill("2");

  await d.getByLabel("Đơn giá dòng 2").fill("90000");
  await expect(d.getByRole("group", { name: "Sản phẩm 2" })).toContainText("Dưới giá vốn 100.000");
  await d.getByLabel("Chiết khấu sỉ").fill("30");
  await expect(d.getByLabel("Đơn giá dòng 1")).toHaveValue("595.000");
  await expect(d.getByLabel("Đơn giá dòng 2")).toHaveValue("90.000");
  await d.getByRole("button", { name: /Về giá sỉ/ }).click();
  await expect(d.getByLabel("Đơn giá dòng 2")).toHaveValue("91.000");
  await d.getByLabel("Đơn giá dòng 2").fill("110000");
  await d.getByLabel("Đã nhận tiền").click();
  await d
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /Tạo đơn/ })
    .click();

  await expect.poll(async () => (await orders(page))[0]?.wholesale).toBe(30);
  const o = (await orders(page))[0];
  expect(o.subtotal).toBe(595000 + 220000);
  expect(o.items[1]).toMatchObject({ unit: "kg", quantity: 2, price: 110000, recipe: [{ materialId: "wax", quantity: 1000 }] });
  await expect(drawer(page)).toContainText("Đơn sỉ −30%");
  await expect(drawer(page)).toContainText("Sáp thử (kg)");
});

test("Đổi Bán lẻ / Bán sỉ trong form; nháp giữ %, giá sửa tay; đang có nháp thì không có nút Tạo đơn sỉ", async ({ page }) => {
  await page.goto("/orders");
  await page.getByRole("button", { name: "Tạo đơn hàng" }).click();
  const d = drawer(page);
  await d.getByRole("button", { name: "Nến có sẵn" }).click();
  await pick(page, "Chọn sản phẩm", "Moon Morning");
  await expect(d.getByLabel("Đơn giá dòng 1")).toHaveCount(0);
  await d.getByText("Bán sỉ", { exact: true }).click();
  await expect(d.getByLabel("Đơn giá dòng 1")).toHaveValue("680.000");
  await d.getByText("Bán lẻ", { exact: true }).click();
  await expect(d.getByLabel("Đơn giá dòng 1")).toHaveCount(0);
  await expect(d.locator(".order-line-total").first()).toContainText("850.000");
  await d.getByText("Bán sỉ", { exact: true }).click();
  await d.getByLabel("Đơn giá dòng 1").fill("700000");
  // Ô % trống: không tạo được, giá không đổi
  await d.getByLabel("Chiết khấu sỉ").fill("");
  await d
    .locator(".ant-drawer-footer")
    .getByRole("button", { name: /Tạo đơn/ })
    .click();
  await expect(d).toContainText("Nhập % chiết khấu.");
  await d.getByLabel("Chiết khấu sỉ").fill("25");
  await d.getByRole("button", { name: "Lưu nháp" }).click();
  await expect(page.getByRole("button", { name: "Tạo đơn sỉ" })).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Tiếp tục đơn nháp" }).click();
  await expect(d.getByLabel("Chiết khấu sỉ")).toHaveValue("25");
  await expect(d.getByLabel("Đơn giá dòng 1")).toHaveValue("700.000");
});

test("Lọc Đơn sỉ ở danh sách; điện thoại 360px: hai nút tạo đơn và form không tràn ngang", async ({ page }) => {
  await page.goto("/orders");
  await page.evaluate(() => {
    const at = new Date().toISOString();
    const base = {
      status: "paid",
      customer: { name: "An", email: "", phone: "0900000001" },
      shippingAddress: "1 A",
      shippingMethod: "standard",
      subtotal: 1,
      discount: 0,
      shippingFee: 0,
      total: 1,
      paymentPlan: "full",
      paymentMethod: "cod",
      payments: [],
      readyDate: "2099-12-30",
      history: [{ at, status: "pending", by: "x" }],
      createdAt: at,
      updatedAt: at,
      items: [{ id: "i", name: "Sáp", unit: "kg", recipe: [{ materialId: "wax", quantity: 1000 }], price: 1, quantity: 1 }],
    };
    localStorage.setItem(
      "bo-orders-v4",
      JSON.stringify([
        { ...base, id: "o1", code: "SC001", wholesale: 20 },
        { ...base, id: "o2", code: "SC002" },
      ]),
    );
  });
  await page.reload();
  await expect(page.locator(".ant-table-row")).toHaveCount(2);
  await page.getByRole("button", { name: "Đơn sỉ", exact: true }).click();
  await expect(page).toHaveURL(/wholesale=1/);
  await expect(page.locator(".ant-table-row")).toHaveCount(1);
  await expect(page.locator(".ant-table-row")).toContainText("Đơn sỉ −20%");
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page.locator(".ant-table-row")).toHaveCount(2);

  await page.setViewportSize({ width: 360, height: 780 });
  await page.getByRole("button", { name: "Tạo đơn sỉ" }).click();
  const d = drawer(page);
  await d.getByRole("button", { name: /Nguyên liệu$/ }).click();
  const overflow = () =>
    page.evaluate(() => {
      const b = document.querySelector(".ant-drawer-open .ant-drawer-body")!;
      return b.scrollWidth - b.clientWidth;
    });
  expect(await overflow()).toBeLessThanOrEqual(1);
  // Chữ trong ba nút thêm không tràn ra ngoài nút
  const cut = await d.locator(".order-line-add > .ant-btn").evaluateAll((list) => list.filter((b) => b.scrollWidth > b.clientWidth + 1).length);
  expect(cut).toBe(0);
});

test("Hủy đơn chỉ có nguyên liệu: không hỏi đã làm chưa, báo hoàn hết về Kho", async ({ page }) => {
  await page.goto("/orders");
  await page.evaluate(() => {
    const at = new Date().toISOString();
    localStorage.setItem(
      "bo-orders-v4",
      JSON.stringify([
        {
          id: "o1",
          code: "SC001",
          status: "producing",
          wholesale: 20,
          customer: { name: "An", email: "", phone: "0900000001" },
          shippingAddress: "1 A",
          shippingMethod: "standard",
          subtotal: 1,
          discount: 0,
          shippingFee: 0,
          total: 1,
          paymentPlan: "later",
          paymentMethod: "cod",
          payments: [],
          readyDate: "2099-12-30",
          history: [{ at, status: "pending", by: "x" }],
          createdAt: at,
          updatedAt: at,
          items: [{ id: "i", name: "Sáp", unit: "kg", recipe: [{ materialId: "wax", quantity: 1000 }], price: 1, quantity: 1 }],
        },
      ]),
    );
  });
  await page.goto("/orders?order=o1");
  await drawer(page).getByRole("button", { name: "Hủy đơn" }).click();
  const m = page.locator(".ant-modal-wrap:visible");
  await expect(m).toContainText("Nguyên liệu trong đơn hoàn hết về Kho");
  await expect(m).not.toContainText("đã thực hiện làm");
  await m.getByLabel("Lý do hủy").fill("Khách đổi ý");
  await m.getByRole("button", { name: "Hủy đơn" }).click();
  await expect.poll(async () => (await orders(page))[0].cancelOutcome).toBe("returned");
});
