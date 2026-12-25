// Xóa sản phẩm trên BE thật: BE trả { deleted } — trước đây BO báo "Chưa lưu được: … is not a function" dù đã xóa (docs/pages/products.md#xóa-sản-phẩm)
import { drawer, expect, test } from "./support/fixtures";
import { createOrder } from "./support/orders";

const products = "/admin/products";

test("Xóa sản phẩm: báo Đã xóa, biến mất ngay; sản phẩm có đơn đang mở thì chỉ báo mã đơn", async ({ page, api }) => {
  const order = await createOrder(page, api, "0909 565 656");
  const list = await api.get<{ id: string; name: string }[]>(products);
  const moon = list.find((p) => p.name === "Moon Morning")!;
  await api.post(products, {
    name: "Nến xóa thử",
    price: 100000,
    images: ["a.jpg"],
    categoryId: (moon as unknown as { categoryId: string }).categoryId,
    size: "small",
    status: "active",
    isNew: false,
    isFeatured: false,
  });

  await page.goto("/products?edit=nen-xoa-thu");
  const del = () => drawer(page).locator(".ant-drawer-footer").getByRole("button", { name: "Xóa" }).click();
  const confirm = page.locator(".ant-popconfirm:visible");
  await del();
  await confirm.getByRole("button", { name: "Xóa" }).click();
  await expect(page.getByText("Đã xóa Nến xóa thử")).toBeVisible();
  await expect(page.getByText(/Chưa lưu được/)).toHaveCount(0);
  await expect(page.locator(".ant-table-row").filter({ hasText: "Nến xóa thử" })).toHaveCount(0);
  expect((await api.get<{ id: string }[]>(products)).some((p) => p.id === "nen-xoa-thu")).toBe(false);

  await page.goto(`/products?edit=${moon.id}`);
  await del();
  await expect(confirm).toContainText(order.code);
  await expect(confirm.getByRole("button", { name: "Xóa" })).toHaveCount(0);
});
