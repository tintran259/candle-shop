// Trang Sản phẩm trưng bày: thống kê, lọc, sắp xếp, kiểu xem, công tắc, thao tác hàng loạt, drawer thêm / sửa / xóa (docs/pages/products.md)
import { expect, test } from "./support/harness.mjs";

// Ảnh PNG 1×1 để thử tải ảnh
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

const rows = (page) => page.locator("main tr.ant-table-row");
// Tên sản phẩm là chữ đậm đầu tiên của dòng
const rowNames = (page) => rows(page).evaluateAll((list) => list.map((r) => r.querySelector("td strong")?.textContent?.trim()));
const stat = (page, label) => page.locator("main .ant-card").filter({ hasText: label }).first().locator(".ant-statistic-content");
const drawer = (page) => page.locator(".ant-drawer-open");
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("bo-products-v2") ?? "null"));
// antd Select: bấm vào ô; có search thì gõ để lọc (danh sách ảo chỉ dựng các mục đang hiện) rồi chọn
// Danh sách lọc lại sau khi gõ có lúc làm cú bấm trượt khỏi option — thử lại tới khi ô hiện đúng lựa chọn
// Chọn nguyên liệu giống nến tự phối: hũ + cỡ, sáp, không mùi, bấc, không màu (các bước bắt buộc ở cấu hình mẫu)
const pickBasics = async (d, jar = "Thủy tinh trong", wax = "Sáp đậu nành") => {
  const step = (name: string) => d.getByRole("region", { name, exact: true });
  await step("Hũ nến")
    .getByRole("radio", { name: new RegExp(jar) })
    .click();
  await step("Hũ nến")
    .getByRole("radio", { name: /^150ml/ })
    .click();
  await step("Sáp")
    .getByRole("checkbox", { name: new RegExp(wax) })
    .click();
  await step("Mùi hương")
    .getByRole("checkbox", { name: /Không mùi/ })
    .click();
  await step("Bấc")
    .getByRole("radio", { name: /Bấc cotton/ })
    .click();
  await step("Màu sáp")
    .getByRole("checkbox", { name: /Không màu/ })
    .click();
};

const pickOption = async (page, select, text, search = false) => {
  const field = select.locator("xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' ant-select ')][1]");
  await expect(async () => {
    if (!(await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden)").count())) await select.click();
    if (search) {
      await select.fill("");
      await page.keyboard.type(text);
    }
    await page.locator(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option").filter({ hasText: text }).first().click({ timeout: 2000 });
    await expect(field).toContainText(text, { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
};

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.goto("/products");
  await expect(rows(page).first()).toBeVisible();
});

test("Thẻ thống kê và tab trạng thái", async ({ page }) => {
  await expect(stat(page, "Sản phẩm")).toHaveText("8");
  await expect(stat(page, "Đang bán")).toHaveText("7");
  await expect(stat(page, "Đang giảm giá")).toHaveText("3");
  await expect(stat(page, "Nổi bật")).toHaveText("3");
  await page.locator("main .ant-segmented-item").filter({ hasText: "Tạm ẩn" }).click();
  await expect.poll(() => rowNames(page)).toEqual(["Lavender Dream"]);
});

test("Tìm, lọc kích thước, lọc danh mục, xóa bộ lọc", async ({ page }) => {
  await page.getByPlaceholder("Tìm theo tên hoặc slug…").fill("moon");
  await expect.poll(async () => (await rowNames(page)).sort()).toEqual(["Moon Morning", "Moonlight Aurora"]);
  await page.getByPlaceholder("Tìm theo tên hoặc slug…").fill("");
  await pickOption(page, page.getByLabel("Lọc theo kích thước").locator(".."), "Lớn");
  await expect.poll(async () => (await rowNames(page)).sort()).toEqual(["Beach Sunshine", "Moonlight Aurora"]);
  await pickOption(page, page.getByLabel("Lọc theo danh mục").locator(".."), "Nước hoa");
  await expect.poll(() => rowNames(page)).toEqual(["Moonlight Aurora"]);
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(rows(page)).toHaveCount(8);
  // Không khớp gì: trạng thái rỗng có nút xóa bộ lọc
  await page.getByPlaceholder("Tìm theo tên hoặc slug…").fill("khong co nen nay");
  await expect(page.getByText("Không có sản phẩm khớp bộ lọc.")).toBeVisible();
});

test("Sắp xếp theo giá và bán chạy", async ({ page }) => {
  await pickOption(page, page.getByLabel("Sắp xếp").locator(".."), "Giá tăng dần");
  await expect.poll(async () => (await rowNames(page))[0]).toBe("Vanilla Relax");
  await pickOption(page, page.getByLabel("Sắp xếp").locator(".."), "Bán chạy");
  await expect.poll(async () => (await rowNames(page))[0]).toBe("Moon Morning");
});

test("Đổi bảng / lưới; điện thoại mặc định lưới", async ({ page, t }) => {
  await page
    .locator("main .ant-segmented-item")
    .filter({ has: page.locator("[title='Xem dạng lưới']") })
    .click();
  await expect(rows(page)).toHaveCount(0);
  await expect(page.locator("main").getByRole("button", { name: "Sửa Brown Relac" })).toBeVisible();
  await t.viewport(390, 844, true);
  await page.goto("/products");
  await expect(page.locator("main").getByRole("button", { name: "Sửa Brown Relac" })).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("Công tắc trên bảng: nổi bật, đang bán", async ({ page }) => {
  await page.getByRole("button", { name: "Đặt nổi bật: Beach Sunshine" }).click();
  await expect(stat(page, "Nổi bật")).toHaveText("4");
  await page.getByRole("switch", { name: "Đang bán: Lavender Dream" }).click();
  await expect(stat(page, "Đang bán")).toHaveText("8");
  const list = await saved(page);
  expect(list.find((p) => p.id === "beach-sunshine").isFeatured).toBe(true);
  expect(list.find((p) => p.id === "lavender-dream").status).toBe("active");
});

test("Thao tác hàng loạt: ẩn, hiện, xóa", async ({ page }) => {
  const check = (name) => rows(page).filter({ hasText: name }).locator(".ant-checkbox-input");
  await check("Brown Relac").check();
  await check("Citrus Bloom").check();
  const bar = page.getByRole("region", { name: "Thao tác hàng loạt" });
  await expect(bar).toContainText("Đã chọn 2 sản phẩm");
  await bar.getByRole("button", { name: "Ẩn" }).click();
  await expect(stat(page, "Đang bán")).toHaveText("5");
  await bar.getByRole("button", { name: "Hiện" }).click();
  await expect(stat(page, "Đang bán")).toHaveText("7");
  await bar.getByRole("button", { name: "Xóa" }).click();
  await page.locator(".ant-popconfirm").getByRole("button", { name: "Xóa" }).click();
  await expect(stat(page, "Sản phẩm")).toHaveText("6");
  await expect(bar).toHaveCount(0);
  expect((await saved(page)).map((p) => p.id)).not.toContain("brown-relac");
});

test("Thêm sản phẩm: slug theo tên, nguyên liệu chọn giống nến tự phối, giá dưới nguyên liệu, danh mục, ảnh", async ({ page }) => {
  await page.getByRole("button", { name: "Thêm sản phẩm" }).click();
  const d = drawer(page);
  await expect(d.getByText("Thêm sản phẩm").first()).toBeVisible();

  // Bỏ trống: báo từng ô
  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Thêm sản phẩm" }).click();
  await expect(d.getByText("Nhập tên sản phẩm.")).toBeVisible();
  await expect(d.getByText(/Còn \d+ bước cần chọn lại\./)).toBeVisible();
  // Lỗi từng bước hiện ngay dưới bước đó
  await expect(d.getByRole("region", { name: "Hũ nến", exact: true }).getByRole("alert")).toContainText("Chọn hũ.");
  // Giá nằm dưới phần nguyên liệu
  const order = await d.locator("section[aria-label]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(order.indexOf("Giá")).toBeGreaterThan(order.indexOf("Tóm tắt nguyên liệu"));
  expect(order.indexOf("Tóm tắt nguyên liệu")).toBeGreaterThan(order.indexOf("Nguyên liệu"));
  await expect(d.getByText("Thêm ít nhất một ảnh.")).toBeVisible();

  await d.locator("#name").fill("Nến Hoa Nhài");
  await expect(d.locator("#slug")).toHaveValue("nen-hoa-nhai");
  // Tự sửa slug thì đổi tên không ghi đè slug nữa
  await d.locator("#slug").fill("hoa-nhai");
  await d.locator("#name").fill("Nến Hoa Nhài Trắng");
  await expect(d.locator("#slug")).toHaveValue("hoa-nhai");

  // Danh mục chọn sẵn danh mục đầu tiên đang hiện
  await expect(d.locator(".ant-form-item").filter({ hasText: "Danh mục" }).first()).toContainText("Thiên nhiên");

  await d.locator("#price").fill("500000");
  await d.locator("#salePrice").fill("600000");
  await d.locator("#salePrice").blur();
  await expect(d.getByText("Giá giảm phải thấp hơn giá bán.")).toBeVisible();
  await d.locator("#salePrice").fill("400000");
  await expect(d.getByText("Giảm 20% so với giá bán")).toBeVisible();

  // Nguyên liệu chọn giống nến tự phối; tóm tắt hiện công thức trừ Kho, cỡ trên web, số cây Kho đủ làm
  await pickBasics(d);
  const summary = d.getByRole("group", { name: "Tóm tắt nguyên liệu" });
  await expect(summary).toContainText("Thủy tinh trong 150ml");
  await expect(summary).toContainText("Hũ 150ml, 120 g sáp");
  // Kích cỡ trên web do chủ shop chọn: chưa chọn thì báo lỗi, có gợi ý theo dung tích hũ
  const sizeItem = d.locator(".ant-form-item").filter({ hasText: "Kích cỡ trên web" });
  await expect(sizeItem).toContainText("Chọn kích cỡ.");
  await expect(sizeItem).toContainText("Gợi ý theo hũ 150ml: Nhỏ");
  await sizeItem.getByText("Vừa", { exact: true }).click();
  await expect(d.getByRole("region", { name: "Xem trước" })).toContainText("150ml · cỡ vừa");
  await sizeItem.getByRole("button", { name: "Dùng gợi ý" }).click();
  await expect(d.getByRole("region", { name: "Xem trước" })).toContainText("150ml · cỡ nhỏ");
  await expect(sizeItem.getByRole("button", { name: "Dùng gợi ý" })).toHaveCount(0);
  await expect(summary.getByRole("list", { name: "Công thức 1 cây" })).toContainText("Sáp đậu nành");
  await expect(summary.getByRole("status")).toContainText("Kho đủ làm");
  await expect(d.getByRole("group", { name: "Giá vốn 1 cây" })).toContainText("Vốn");

  await d.locator("input[type=file]").setInputFiles({ name: "nen.png", mimeType: "image/png", buffer: PNG });
  await expect(d.getByRole("button", { name: "Ảnh 1 đang là ảnh chính" })).toBeVisible();

  // Xem trước đi theo form
  await expect(d.getByRole("region", { name: "Xem trước" })).toContainText("Nến Hoa Nhài Trắng");

  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Thêm sản phẩm" }).click();
  await expect(page.getByText("Đã thêm Nến Hoa Nhài Trắng")).toBeVisible();
  const created = (await saved(page)).find((p) => p.slug === "hoa-nhai");
  expect(created).toMatchObject({
    id: "hoa-nhai",
    price: 500_000,
    salePrice: 400_000,
    categoryId: "nature",
    // Công thức suy ra từ lựa chọn; cỡ trên web theo lựa chọn ở trên, loại sáp theo tên sáp, giờ cháy theo cỡ
    recipe: [
      { materialId: "jar-clear-glass-150", quantity: 1 },
      { materialId: "wax-soy", quantity: 120 },
      { materialId: "wick-cotton", quantity: 1 },
    ],
    size: "small",
    waxType: "Sáp đậu nành",
    burnTime: 25,
    status: "active",
    isNew: true,
  });
  await expect(stat(page, "Sản phẩm")).toHaveText("9");
  // Thêm xong thì xóa nháp
  await expect(page.getByRole("button", { name: "plus Thêm sản phẩm" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("bo-product-draft-v1"))).toBeNull();
});

test("Nốt hương tự điền theo tinh dầu đã chọn, sửa tay thì giữ; không còn Độ thơm", async ({ page }) => {
  await page.goto("/products?edit=new");
  const d = drawer(page);
  const scent = d.locator("#scent");
  const oil = (name: RegExp) => d.getByRole("region", { name: "Mùi hương", exact: true }).getByRole("checkbox", { name });
  await expect(d.getByText("Độ thơm")).toHaveCount(0);
  await oil(/Vanilla/).click();
  await expect(scent).toHaveValue("Vanilla");
  await oil(/Lavender/).click();
  await expect(scent).toHaveValue("Vanilla, Lavender");
  // Sửa tay: đổi tinh dầu không ghi đè; bấm "Dùng tên tinh dầu" thì điền lại
  await scent.fill("Hoa nhài, xạ hương");
  await oil(/Vanilla/).click();
  await expect(scent).toHaveValue("Hoa nhài, xạ hương");
  await d.getByRole("button", { name: "Dùng tên tinh dầu" }).click();
  await expect(scent).toHaveValue("Lavender");
  await expect(d.getByRole("button", { name: "Dùng tên tinh dầu" })).toHaveCount(0);
  // Mô tả cho tới 2000 ký tự
  await expect(d.locator("#description")).toHaveAttribute("maxlength", "2000");
});

test("Slug trùng sản phẩm khác bị chặn", async ({ page }) => {
  await page.goto("/products?edit=new");
  const d = drawer(page);
  await d.locator("#name").fill("Moon Morning");
  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Thêm sản phẩm" }).click();
  // Thiếu ảnh và công thức báo trước; slug trùng báo khi các ô khác hợp lệ
  await pickBasics(d, "Hũ thiếc", "Sáp dừa");
  await d.locator(".ant-form-item").filter({ hasText: "Kích cỡ trên web" }).getByText("Lớn", { exact: true }).click();
  await d.locator("#price").fill("300000");
  await d.locator("input[type=file]").setInputFiles({ name: "nen.png", mimeType: "image/png", buffer: PNG });
  await d.locator(".ant-drawer-footer").getByRole("button", { name: "Thêm sản phẩm" }).click();
  await expect(d.getByText("Slug đã được dùng cho sản phẩm khác.")).toBeVisible();
});

test("Sản phẩm cũ chưa có công thức: có nhãn, sửa không bắt buộc công thức", async ({ page }) => {
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem("bo-products-v2") ?? "null");
    if (list) localStorage.setItem("bo-products-v2", JSON.stringify(list.map((p) => (p.id === "citrus-bloom" ? { ...p, recipe: undefined } : p))));
  });
  // Lần đầu chưa có bản lưu: tạo bản lưu bằng một thay đổi rồi bỏ công thức
  if (!(await saved(page))) {
    await page.getByRole("switch", { name: "Đang bán: Lavender Dream" }).click();
    await page.evaluate(() => {
      const list = JSON.parse(localStorage.getItem("bo-products-v2"));
      localStorage.setItem("bo-products-v2", JSON.stringify(list.map((p) => (p.id === "citrus-bloom" ? { ...p, recipe: undefined } : p))));
    });
  }
  await page.reload();
  await expect(rows(page).filter({ hasText: "Citrus Bloom" })).toContainText("Chưa có công thức");
  await rows(page).filter({ hasText: "Citrus Bloom" }).getByRole("button", { name: "Sửa Citrus Bloom" }).click();
  await drawer(page).locator("#description").fill("Thêm mô tả");
  await drawer(page).getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Đã lưu Citrus Bloom")).toBeVisible();
});

test("Sửa: đổi ảnh chính, xóa sản phẩm trong drawer", async ({ page }) => {
  await page.goto("/products?edit=moon-morning");
  const d = drawer(page);
  await expect(d.getByText("Sửa sản phẩm")).toBeVisible();
  await d.locator("input[type=file]").setInputFiles({ name: "anh-2.png", mimeType: "image/png", buffer: PNG });
  await d.getByRole("button", { name: "Đặt ảnh 2 làm ảnh chính" }).click();
  await expect(d.getByRole("button", { name: "Ảnh 1 đang là ảnh chính" })).toBeVisible();
  await d.getByRole("button", { name: "Lưu thay đổi" }).click();
  const moon = (await saved(page)).find((p) => p.id === "moon-morning");
  expect(moon.images).toHaveLength(2);
  expect(moon.images[0]).toMatch(/^data:image/);

  await page.goto("/products?edit=moon-morning");
  await drawer(page).locator(".ant-drawer-footer").getByRole("button", { name: "Xóa" }).click();
  await page.locator(".ant-popconfirm").getByRole("button", { name: "Xóa" }).click();
  await expect(page.getByText("Đã xóa Moon Morning")).toBeVisible();
  await expect(rows(page).filter({ hasText: "Moon Morning" })).toHaveCount(0);
});

test("Phụ kiện khác có giá bán riêng: so với vốn, gợi ý giá, cộng vào giá tham khảo", async ({ page }) => {
  await page.getByRole("button", { name: "Thêm sản phẩm" }).click();
  const d = drawer(page);
  await pickBasics(d);
  const summary = d.getByRole("group", { name: "Tóm tắt nguyên liệu" });
  const craft = (await summary.getByText("Giá theo Thủ công").locator("..").innerText()).replace(/\D/g, "");

  await d.getByRole("button", { name: "Thêm phụ kiện" }).click();
  await pickOption(page, d.getByRole("combobox", { name: "Phụ kiện dòng 1" }), "Hộp quà cứng", true);
  await d.getByLabel("Lượng phụ kiện dòng 1").fill("1");
  const check = d.getByRole("group", { name: "Giá vốn phụ kiện dòng 1" });
  await expect(check).toContainText("Vốn 25.000");
  await expect(check).toContainText("Chưa tính tiền khách");

  // Giá bán thấp hơn vốn: báo đỏ, có gợi ý theo hệ số và lãi tối thiểu ở Cài đặt
  await d.getByLabel("Giá bán phụ kiện dòng 1").fill("20000");
  await expect(check).toContainText("Thấp hơn vốn 5.000");
  await check.getByRole("button", { name: /Gợi ý giá phụ kiện dòng 1/ }).click();
  await expect(d.getByLabel("Giá bán phụ kiện dòng 1")).toHaveValue("65.000");
  await expect(check).toContainText("lãi 62%");

  // Giá tham khảo = giá theo Thủ công + phụ kiện; Dùng giá này điền vào giá bán
  await expect(summary).toContainText(/Phụ kiện khác\s*65\.000/);
  const total = Number(craft) + 65_000;
  await expect(summary.getByText("Giá tham khảo").locator("..")).toContainText(total.toLocaleString("vi-VN"));
  await summary.getByRole("button", { name: "Dùng giá này" }).click();
  await expect(d.locator("#price")).toHaveValue(total.toLocaleString("vi-VN"));
});

test("Drawer sản phẩm: máy tính rộng hai cột (giá đứng yên bên phải khi cuộn), màn hẹp một cột", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/products");
  await page.getByRole("button", { name: "Thêm sản phẩm" }).first().click();
  const d = page.getByRole("dialog");
  const side = d.getByRole("complementary", { name: "Giá sản phẩm" });
  await expect(side.getByLabel("Giá bán")).toBeVisible();
  await expect(side.getByRole("group", { name: "Tóm tắt nguyên liệu" })).toBeVisible();
  // Chờ drawer trượt vào xong (đo lúc đang trượt thì hai lần đo lệch nhau)
  await expect
    .poll(async () => {
      const x = (await side.boundingBox())!.x;
      await page.waitForTimeout(150);
      return (await side.boundingBox())!.x === x;
    })
    .toBe(true);
  // Cột phải nằm bên phải tên sản phẩm, cuộn xuống vẫn ở chỗ cũ
  const name = await d.getByLabel("Tên sản phẩm").boundingBox();
  const before = await side.boundingBox();
  expect(before!.x).toBeGreaterThan(name!.x + name!.width);
  await d.locator(".ant-drawer-body").evaluate((e) => e.scrollTo(0, 1200));
  await expect.poll(async () => (await side.boundingBox())!.y).toBe(before!.y);
  // Màn hẹp: một cột, giá nằm dưới phần nguyên liệu
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(side).toHaveCount(0);
  await expect(d.getByLabel("Giá bán")).toBeVisible();
});

test("Tóm tắt nguyên liệu tính theo phần Dùng được (tồn − đơn Đã thanh toán đang giữ)", async ({ page }) => {
  // Hộp thiếc 150ml tồn 16 (mẫu); thêm đơn Đã thanh toán 15 cây Citrus Bloom → giữ 15, dùng được 1
  await page.goto("/products");
  await page.evaluate(() => {
    const orders = JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]");
    const base = orders.find((o: { items: { productId?: string }[] }) => o.items.some((i) => i.productId));
    const item = { ...base.items.find((i: { productId?: string }) => i.productId), id: "hold-1", productId: "citrus-bloom", recipe: undefined, quantity: 15 };
    orders.push({ ...base, id: "hold-test", code: "HOLD-TEST", status: "paid", items: [item], materialCost: undefined });
    localStorage.setItem("bo-orders-v4", JSON.stringify(orders));
  });
  await page.goto("/products?edit=citrus-bloom");
  const summary = page.getByRole("dialog").getByRole("group", { name: "Tóm tắt nguyên liệu" });
  const tin = summary.getByRole("listitem").filter({ hasText: "Hộp thiếc 150ml" });
  await expect(tin).toContainText("1 / 1 cái (giữ 15)");
  await expect(tin.locator("[title]")).toHaveAttribute("title", "Tồn 16 · đơn đang giữ 15");
  await expect(summary.getByRole("status")).toHaveText("Kho đủ làm 1 cây");
});
