// Tải file mẫu + Nhập Excel ở trang Đơn hàng: xem trước (đơn mới / cập nhật / lỗi), nhập, kết quả từng đơn (docs/pages/orders.md#nhập-excel)
import fs from "node:fs";
import { xlsxBlob } from "@/lib/xlsx";
import { expect, test } from "./support/harness.mjs";
import { readXlsx } from "./support/xlsx";

const now = new Date().toISOString();
const existing = {
  id: "a",
  code: "SC-A",
  status: "paid",
  customer: { name: "Khách a", email: "", phone: "0901 111 222" },
  shippingAddress: "12 Lý Thường Kiệt, Hà Nội",
  shippingMethod: "standard",
  shippingName: "Tiêu chuẩn (3 ngày)",
  shippingDays: 3,
  depositPercent: 50,
  items: [{ id: "i-a", productId: "moon-morning", name: "Moon Morning", price: 400_000, quantity: 1 }],
  subtotal: 400_000,
  discount: 0,
  shippingFee: 0,
  total: 400_000,
  paymentPlan: "full",
  paymentMethod: "cod",
  payments: [{ id: "p-a", provider: "cod", amount: 400_000, status: "success", createdAt: now }],
  readyDate: "2026-12-30",
  history: [{ at: now, status: "pending", by: "x" }],
  createdAt: now,
  updatedAt: now,
};
const HEAD = [
  "STT",
  "TÊN KHÁCH HÀNG",
  "SĐT",
  "ĐỊA CHỈ",
  "MẪU SẢN PHẨM",
  "MÙI HƯƠNG",
  "SỐ LƯỢNG",
  "NGÀY GIAO",
  "TỔNG BILL",
  "PHÍ SHIP",
  "HÌNH THỨC THANH TOÁN",
  "TRẠNG THÁI ĐƠN",
  "HÌNH THỨC GIAO",
  "TRẠNG THÁI CHUYỂN QUỸ",
  "ĐÃ THU",
  "MÃ ĐƠN",
];
const modal = (page) => page.locator(".ant-modal-wrap:not([style*='none']) .ant-modal").last();
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-orders-v4")!));

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/");
  await page.evaluate((list) => localStorage.setItem("bo-orders-v4", JSON.stringify(list)), [existing]);
});

test("Tải file mẫu: cùng cột với Xuất Excel, chưa có dòng nào, có trang Danh sách cho ô chọn", async ({ page }) => {
  await page.goto("/orders");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải file mẫu" }).click()]);
  expect(download.suggestedFilename()).toBe("mau-don-hang.xlsx");
  const [sheet, lists] = readXlsx(fs.readFileSync(await download.path()));
  expect(sheet.rows[0]).toEqual(HEAD);
  // 50 dòng kẻ sẵn (viền + màu xen kẽ như sổ đơn), chưa có giá trị
  expect(sheet.rows).toHaveLength(51);
  expect(sheet.rows.slice(1).every((r) => r.every((v) => v === ""))).toBe(true);
  expect(sheet.xml).toContain("<dataValidations");
  expect(lists.name).toBe("Danh sách");
  expect(lists.rows.map((r) => r[0])).toContain("Moon Morning");
});

test("Nhập Excel: xem trước, nhập đơn mới tới Đang giao + cập nhật đơn có mã (dừng ở Chờ giao khi chưa có hình thức giao), bỏ qua đơn lỗi", async ({ page }) => {
  const rows = [
    [1, "Thanh Tâm", "0363480361", "81 Bình Chiểu, Thủ Đức", "Moon Morning", "Hoa trắng", 2, "20/12/2026", 1_000_000, 30_000, "Trả full", "Đang giao", "Shop tự giao", "ĐÃ CHUYỂN"],
    [2, "Lan", "0912345678", "5 Hai Bà Trưng", "Nến không có", undefined, 1, undefined, undefined, undefined, "Trả full", "Đã nhận đơn"],
    [undefined, "Khách a (sửa)", undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, "Đã giao", undefined, undefined, undefined, "SC-A"],
  ];
  const file = Buffer.from(await xlsxBlob([{ name: "Thông tin", columns: HEAD.map((header) => ({ header })), rows }]).arrayBuffer());

  await page.goto("/orders");
  await page.locator("input[type=file][accept*='.xlsx']").setInputFiles({ name: "don.xlsx", mimeType: "application/octet-stream", buffer: file });
  const m = modal(page);
  await expect(m).toContainText("1 đơn mới · 1 đơn cập nhật · 1 đơn lỗi (bỏ qua)");
  await expect(m).toContainText("Cập nhật SC-A");
  await expect(m).toContainText("Sản phẩm không có trong trang Sản phẩm: Nến không có");
  await expect(m).toContainText("2 × Moon Morning");
  await m.getByRole("button", { name: "Nhập 2 đơn" }).click();
  await expect(m).toContainText("Đã nhập 2/2 đơn");
  await expect(m).toContainText("Dừng ở Chờ giao");
  await m.locator(".ant-modal-footer").getByRole("button", { name: "Đóng" }).click();
  await expect(m).toBeHidden();

  const orders = await stored(page);
  expect(orders).toHaveLength(2);
  const created = orders.find((o) => o.id !== "a");
  expect(created).toMatchObject({ status: "shipping", total: 1_000_000, shippingFee: 30_000, paymentPlan: "full", customer: { name: "Thanh Tâm", phone: "0363480361" }, readyDate: "2026-12-20" });
  expect(created.shipment.carrier).toBe("Shop tự giao");
  expect(created.internalNote).toContain("Nhập từ Excel · Mùi hương: Moon Morning – Hoa trắng");
  const a = orders.find((o) => o.id === "a");
  expect(a).toMatchObject({ status: "ready", customer: { name: "Khách a (sửa)", phone: "0901 111 222" } });
});

test("Nhập Excel trên điện thoại: xem trước dạng thẻ, không cuộn ngang", async ({ page, t }) => {
  await t.viewport(360, 780, true);
  const rows = [[1, "Thanh Tâm", "0363480361", "81 Bình Chiểu, Thủ Đức", "Moon Morning", undefined, 1, "20/12/2026", undefined, undefined, "Trả full", "Đã nhận đơn"]];
  const file = Buffer.from(await xlsxBlob([{ name: "Thông tin", columns: HEAD.map((header) => ({ header })), rows }]).arrayBuffer());
  await page.goto("/orders");
  await page.locator("input[type=file][accept*='.xlsx']").setInputFiles({ name: "don.xlsx", mimeType: "application/octet-stream", buffer: file });
  const m = modal(page);
  await expect(m).toContainText("Thanh Tâm");
  await expect(m).toContainText("Tạo mới");
  await expect(m.locator(".ant-table")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("Nhập Excel: file không đúng mẫu thì báo lỗi, không có nút Nhập", async ({ page }) => {
  await page.goto("/orders");
  await page.locator("input[type=file][accept*='.xlsx']").setInputFiles({ name: "sai.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from("không phải excel") });
  const m = modal(page);
  await expect(m).toContainText("Không phải file Excel");
  await expect(m.getByRole("button", { name: /^Nhập/ })).toHaveCount(0);
});
