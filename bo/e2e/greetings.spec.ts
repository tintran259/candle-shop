// Bán hàng › Thiệp lời chúc (docs/pages/greetings.md): danh sách + lọc, tạo hộ khách, gắn đơn (thiệp chờ → đã mở), ẩn, xóa, in thẻ QR (PDF);
// chi tiết đơn có mục Thiệp lời chúc: gắn thiệp theo mã khách gửi (gõ thường / có gạch)
import fs from "node:fs";
import { expect, test } from "./support/harness.mjs";

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-greetings-v1") ?? "null"));
const row = (page, text: string) => page.locator(".ant-table-row").filter({ hasText: text });

test("Thiệp lời chúc: lọc, tạo hộ khách, gắn đơn, ẩn, xóa, in thẻ QR", async ({ page, t }) => {
  void t;
  await page.goto("/greetings");
  await expect(page.getByRole("heading", { name: "Thiệp lời chúc" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Thiệp lời chúc/ })).toBeVisible();
  // Mẫu: một thiệp chờ gắn đơn (khách tạo), một thiệp đã mở (shop tạo)
  await expect(row(page, "K7QM-2X9P")).toContainText("Chờ gắn đơn");
  await expect(row(page, "K7QM-2X9P")).toContainText(/Tự xóa sau \d ngày/);
  await expect(row(page, "Q3HV-8TRN")).toContainText("Đã mở");
  await page.getByText(/^Chờ gắn đơn \(1\)$/).click();
  await expect(page.locator(".ant-table-row")).toHaveCount(1);
  await page.getByText(/^Tất cả/).click();
  await page.getByPlaceholder("Mã thiệp, tên, mã đơn…").fill("q3hv 8t");
  await expect(page.locator(".ant-table-row")).toHaveCount(1);
  await page.getByPlaceholder("Mã thiệp, tên, mã đơn…").fill("");

  // Gắn đơn → thiệp mở
  await row(page, "K7QM-2X9P").getByRole("button", { name: "Gắn đơn" }).click();
  const attach = page.getByRole("dialog");
  await attach.getByPlaceholder(/Mã đơn/).fill("SC261231001");
  await attach.getByRole("button", { name: "Gắn đơn" }).click();
  await expect(row(page, "K7QM-2X9P")).toContainText("Đã mở");
  await expect(row(page, "K7QM-2X9P").getByRole("button", { name: "SC261231001" })).toBeVisible();

  // Tạo hộ khách: thiếu tên thì báo; tạo xong mở ngay
  await page.getByRole("button", { name: "Tạo thiệp hộ khách" }).click();
  const form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Tạo thiệp" }).click();
  await expect(form.getByText("Nhập tên người nhận.")).toBeVisible();
  await form.getByLabel("Gửi tới").fill("Cô Thảo");
  await form.getByLabel("Ký tên").fill("Lớp 12A1");
  await form.getByLabel("Lời chúc").fill("Cảm ơn cô đã luôn ở bên chúng em!");
  await form.getByRole("button", { name: "Tạo thiệp" }).click();
  await expect(row(page, "Cô Thảo")).toContainText("Đã mở");
  const made = (await stored(page)).find((g) => g.to === "Cô Thảo");
  expect(made).toMatchObject({ source: "shop", status: "active", template: "thu-tay" });
  expect(made.code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);

  // Ẩn
  await row(page, "Cô Thảo")
    .getByRole("button", { name: /Thao tác thiệp/ })
    .click();
  await page.getByRole("menuitem", { name: "Ẩn thiệp" }).click();
  await expect(row(page, "Cô Thảo")).toContainText("Đã ẩn");

  // In thẻ QR: PDF 2 trang (mặt trước + mặt sau) cho 1 thiệp
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    row(page, "Q3HV-8TRN")
      .getByRole("button", { name: /In thẻ QR/ })
      .click(),
  ]);
  expect(download.suggestedFilename()).toBe("the-qr-Q3HV8TRN.pdf");
  const file = test.info().outputPath("the-qr.pdf");
  await download.saveAs(file);
  const pdf = fs.readFileSync(file);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length).toBe(2);

  // Xóa
  await row(page, "Cô Thảo")
    .getByRole("button", { name: /Thao tác thiệp/ })
    .click();
  await page.getByRole("menuitem", { name: "Xóa thiệp" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xóa" }).click();
  await expect(row(page, "Cô Thảo")).toHaveCount(0);
});

test("Chi tiết đơn: gắn thiệp theo mã khách gửi, bỏ gắn", async ({ page, t }) => {
  void t;
  await page.goto("/orders");
  await page.locator("main .ant-table-row").first().click();
  const drawer = page.locator(".ant-drawer-open");
  await expect(drawer.getByText("Thiệp lời chúc")).toBeVisible();
  await drawer.getByLabel("Mã thiệp").fill("zzzz-zzzz");
  await drawer.getByRole("button", { name: "Gắn thiệp" }).click();
  await expect(page.getByText(/Không tìm thấy thiệp/)).toBeVisible();
  await drawer.getByLabel("Mã thiệp").fill("k7qm 2x9p");
  await drawer.getByRole("button", { name: "Gắn thiệp" }).click();
  await expect(drawer.getByText("K7QM-2X9P")).toBeVisible();
  await expect(drawer.getByText("Đã mở")).toBeVisible();
  expect((await stored(page)).find((g) => g.code === "K7QM2X9P").status).toBe("active");
  await drawer.getByRole("button", { name: "Bỏ gắn" }).click();
  await expect(drawer.getByText("K7QM-2X9P")).toHaveCount(0);
});
