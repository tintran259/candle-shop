// Xuất bảng giá sỉ PDF (docs/pages/price-list.md): hộp chọn ở Sản phẩm / Kho, % chiết khấu nhập lúc xuất (ô hoặc chọn nhanh), ví dụ giá,
// thẻ bật phần Nến thơm / Nguyên liệu (bán lại theo % lời, chip nhóm chỉ nhóm có giá), tải file PDF, nhớ lựa chọn.
// Phần tính giá có test logic riêng (e2e/logic/price-list.spec.ts)
import fs from "node:fs";
import { expect, test } from "./support/harness.mjs";

test("Xuất bảng giá: chọn chiết khấu, thêm nguyên liệu, tải PDF; nhớ lựa chọn lần sau", async ({ page, t }) => {
  test.setTimeout(120_000);
  await page.goto("/products");
  // Gắn concept Noel cho sản phẩm đang bán đầu tiên → phần Noel lên đầu, rồi Nến thơm
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem("bo-products-v2") ?? "[]");
    list.find((p: { status: string }) => p.status === "active").conceptIds = ["noel"];
    localStorage.setItem("bo-products-v2", JSON.stringify(list));
  });
  await page.reload();
  await page.getByRole("button", { name: "Xuất bảng giá" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Xuất bảng giá sỉ")).toBeVisible();
  await expect(dialog.getByRole("status")).toHaveText(/^\d+ dòng · noel 1, nến thơm \d+$/);

  // Chọn nhanh 25% → ô nhập + ví dụ đổi theo
  await dialog.getByRole("button", { name: "25%" }).click();
  await expect(dialog.getByLabel("Chiết khấu giá sỉ")).toHaveValue("25");
  await expect(dialog.getByRole("button", { name: "25%" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".pl-example")).toContainText("→ giá sỉ");
  // Cảnh báo chiết khấu theo giá vốn công thức (dữ liệu mẫu): luôn có một dòng kết luận; 90% thì chắc chắn có sản phẩm lỗ
  await expect(dialog.locator(".pl-risk")).toBeVisible();
  await dialog.getByLabel("Chiết khấu giá sỉ").fill("90");
  await expect(dialog.locator(".pl-risk.ant-alert-error")).toContainText(/sản phẩm bị lỗ với chiết khấu 90%/);
  await t.shot("price-list-risk");
  await dialog.getByRole("button", { name: "25%" }).click();

  // Bật nguyên liệu: % lời mặc định 30, chip chỉ nhóm có giá nhập (có số đếm), bỏ chọn một nhóm
  const materials = dialog.getByRole("checkbox", { name: /Nguyên liệu/ });
  await materials.click();
  await expect(materials).toHaveAttribute("aria-checked", "true");
  await expect(dialog.getByLabel("Lời trên giá nhập")).toHaveValue("30");
  // Lời 30% < chiết khấu 25% cần (hòa vốn 34%) → báo đỏ; bấm "Dùng lời 49%" (đủ lãi 10%) thì hết đỏ
  const matRisk = dialog.locator(".pl-materials .pl-risk");
  await expect(matRisk).toHaveClass(/ant-alert-error/);
  await expect(matRisk).toContainText("giá sỉ thấp hơn giá nhập");
  await matRisk.getByRole("button", { name: "Dùng lời 49%" }).click();
  await expect(dialog.getByLabel("Lời trên giá nhập")).toHaveValue("49");
  await expect(matRisk).not.toHaveClass(/ant-alert-error/);
  const chips = dialog.getByRole("group", { name: "Nhóm nguyên liệu" }).getByRole("checkbox");
  expect(await chips.count()).toBeGreaterThan(0);
  for (const name of await chips.allInnerTexts()) expect(name).toMatch(/\d+$/);
  await expect(dialog.getByRole("status")).toHaveText(/noel 1, nến thơm \d+, .+ \d+/);
  await dialog.getByLabel("Điều kiện / ghi chú").fill("Đơn sỉ từ 10 sản phẩm");

  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), dialog.getByRole("button", { name: /Tải PDF/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^bang-gia-si-2510-candle-\d{4}-\d{2}-\d{2}\.pdf$/);
  const file = test.info().outputPath("bang-gia.pdf");
  await download.saveAs(file);
  expect(fs.readFileSync(file).subarray(0, 5).toString()).toBe("%PDF-");
  expect(fs.statSync(file).size).toBeGreaterThan(20_000);
  await expect(dialog).toBeHidden({ timeout: 15_000 });

  // Lần sau mở lại (ở Kho): nhớ % chiết khấu, đang bật nguyên liệu, ghi chú
  await page.goto("/inventory");
  await page.getByRole("button", { name: "Xuất bảng giá" }).click();
  await expect(dialog.getByLabel("Chiết khấu giá sỉ")).toHaveValue("25");
  await expect(dialog.getByLabel("Lời trên giá nhập")).toBeVisible();
  await expect(dialog.getByLabel("Điều kiện / ghi chú")).toHaveValue("Đơn sỉ từ 10 sản phẩm");
  // Tắt cả hai phần thì không xuất được
  await dialog.getByRole("checkbox", { name: /Nến thơm/ }).click();
  await dialog.getByRole("checkbox", { name: /Nguyên liệu/ }).click();
  await expect(dialog.getByRole("status")).toHaveText("Chưa có dòng nào để xuất");
  await expect(dialog.getByRole("button", { name: /Tải PDF/ })).toBeDisabled();
});

test("Xuất bảng giá trên điện thoại: hộp cả màn hình, thẻ một cột, không tràn ngang", async ({ page, t }) => {
  await t.viewport(390, 844, true);
  await page.goto("/products");
  await page.getByRole("button", { name: "Xuất bảng giá" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox", { name: /Nguyên liệu/ }).click();
  await expect(dialog.getByLabel("Lời trên giá nhập")).toBeVisible();
  expect(await t.overflow(".pl-modal")).toEqual([]);
  const [a, b] = await dialog.locator(".pl-toggle").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
  expect(a).toBe(b);
  await t.shot("price-list-mobile");
});
