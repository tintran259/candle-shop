// Thêm "Nến theo yêu cầu" vào đơn đang tạo (drawer Tạo đơn đang mở): chọn hũ, sáp, tinh dầu, nguyên liệu khác, nhập giá rồi Thêm vào đơn.
// Chọn bằng ô tìm của Select (gõ tên rồi Enter) — đúng cách người dùng chọn trên điện thoại lẫn máy tính.
import { expect } from "@playwright/test";

export const candleModal = (page) => page.locator(".ant-modal-wrap .ant-modal").filter({ hasText: "Nến theo yêu cầu" }).last();

// Chọn trong ô Select có tìm (popup / drawer). Dùng chung cho form sản phẩm
export async function choose(page, scope, label, name) {
  const box = scope.getByRole("combobox", { name: label, exact: true });
  await box.click();
  await box.fill(name);
  // Đợi danh sách lọc xong và hiệu ứng mở chạy hết — bấm sớm thì lựa chọn có thể không ăn
  const option = page.locator(".ant-select-dropdown:visible .ant-select-item-option").filter({ hasText: name }).first();
  await expect(option).toBeVisible();
  await page.waitForTimeout(250);
  await option.click();
  await page.waitForTimeout(150);
  // Ô chọn nhiều vẫn mở danh sách sau khi chọn: bấm tiêu đề popup / drawer để đóng (không dùng Escape — dễ đóng luôn popup)
  await scope.locator(".ant-modal-title, .ant-drawer-title").first().click();
  await expect(page.locator(".ant-select-dropdown:visible")).toHaveCount(0);
}

// Điền công thức 1 cây (popup nến theo yêu cầu hoặc form sản phẩm). opts: { jar, waxes: [tên], wax: gram, scents: [tên], load: %, extras: [[tên, lượng]] }
export async function fillFormula(page, m, opts) {
  if (opts.jar) await choose(page, m, "Hũ", opts.jar);
  for (const w of opts.waxes ?? []) await choose(page, m, "Loại sáp", w);
  if (opts.wax !== undefined) await m.getByRole("spinbutton", { name: "Gram sáp" }).fill(String(opts.wax));
  for (const s of opts.scents ?? []) await choose(page, m, "Tinh dầu", s);
  if (opts.load !== undefined) await m.getByRole("spinbutton", { name: "Tỉ lệ tinh dầu" }).fill(String(opts.load));
  for (const [i, [name, qty]] of (opts.extras ?? []).entries()) {
    await m.getByRole("button", { name: "Thêm nguyên liệu" }).click();
    await choose(page, m, `Nguyên liệu khác dòng ${i + 1}`, name);
    await m.getByRole("spinbutton", { name: `Lượng dòng ${i + 1}` }).fill(String(qty));
  }
}

// opts: công thức như fillFormula + price, description, submit = true
export async function fillCustomCandle(page, opts) {
  const m = candleModal(page);
  await expect(m).toBeVisible();
  await fillFormula(page, m, opts);
  if (opts.description) await m.getByLabel("Mô tả gửi xưởng").fill(opts.description);
  if (opts.price !== undefined) await m.getByRole("spinbutton", { name: "Giá 1 cây" }).fill(String(opts.price));
  if (opts.submit !== false) {
    await m
      .locator(".ant-modal-footer")
      .getByRole("button", { name: /Thêm vào đơn|Cập nhật nến/ })
      .click();
    await expect(m).toBeHidden();
  }
  return m;
}

export async function addCustomCandle(page, opts) {
  await page
    .locator(".ant-drawer-open")
    .getByRole("button", { name: /Nến theo yêu cầu$/ })
    .click();
  return fillCustomCandle(page, opts);
}
