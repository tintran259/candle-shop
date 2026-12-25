// Trang Giao đơn (docs/pages/delivery.md): đơn Shop tự giao Chờ giao / Đang giao ngoài chuyến / cần giao lại, lập lộ trình (vị trí giả lập ở chế độ local), Bắt đầu giao → Đang giao,
// từng đơn Đã giao / Giao không được / Giao lại (đơn giao hỏng còn lượt trở lại danh sách, hết lượt thì hoàn về), Kết thúc chuyến
// (còn đơn Đang giao thì trả về Chờ giao, không tính lượt hỏng);
// Lưu chuyến rồi Bắt đầu giao từ danh sách; lộ trình vừa lập giữ khi tải lại trang.
import { sampleOrders } from "./support/samples";
import { expect, test } from "./support/harness.mjs";
import type { Order } from "@/lib/orders/types";

test.use({ samples: false });

const base = sampleOrders.find((o) => o.status === "ready")!;
const make = (i: number, over: Partial<Order> = {}): Order => ({
  ...base,
  id: `ord-giao-${i}`,
  code: `DH-G${i}`,
  status: "ready",
  customer: { name: `Khách ${i}`, phone: `0900 000 00${i}`, email: "" },
  shippingAddress: `${i * 10} Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh`,
  carrier: { id: "self", name: "Shop tự giao" },
  shipment: undefined,
  ...over,
});
// Đơn 2 chưa trả gì → Cần thu cả tổng
const orders = [make(1), make(2, { payments: [] }), make(3), make(4, { carrier: { id: "ghn", name: "Giao Hàng Nhanh" } }), make(5, { status: "producing" })];
const tag = (scope, text: string) => scope.locator(".ant-tag").filter({ hasText: new RegExp(`^${text}$`) });
const stored = (page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);
const order = async (page, id: string) => ((await stored(page, "bo-orders-v4")) as Order[]).find((o) => o.id === id)!;

test.beforeEach(async ({ page, t }) => {
  void t;
  await page.addInitScript(
    ([list]) => {
      if (localStorage.getItem("bo-orders-v4") === null) localStorage.setItem("bo-orders-v4", list);
      if (localStorage.getItem("bo-settings-v1") === null)
        localStorage.setItem("bo-settings-v1", JSON.stringify({ sender: { name: "2510 Candle", phone: "", address: "67/10 Đường 38, Hiệp Bình, Thành phố Hồ Chí Minh" } }));
    },
    [JSON.stringify(orders)],
  );
  await page.goto("/deliveries");
  await expect(page.getByRole("heading", { name: "Giao đơn" })).toBeVisible();
});

test("Chỉ đơn Chờ giao + Shop tự giao; lập lộ trình, bắt đầu giao, xử lý từng đơn, kết thúc chuyến", async ({ page }) => {
  await expect(page.getByText("DH-G1")).toBeVisible();
  await expect(page.getByText("DH-G3")).toBeVisible();
  await expect(page.getByText("DH-G4")).toHaveCount(0);
  await expect(page.getByText("DH-G5")).toHaveCount(0);
  // Mở trang là tự tìm vị trí ở nền cho các đơn chưa có, lưu vào đơn
  await expect(page.getByText("Đã có vị trí")).toHaveCount(3);
  await expect(page.getByText("Chưa có vị trí")).toHaveCount(0);
  expect((await order(page, "ord-giao-1")).shippingGeo).toMatchObject({ source: "auto", address: make(1).shippingAddress });

  const plan = page.getByRole("button", { name: "Lập lộ trình" });
  await expect(plan).toBeDisabled();
  await page.getByRole("checkbox", { name: /Chọn tất cả/ }).check();
  await plan.click();

  const result = page.locator(".ant-card", { hasText: "3. Lộ trình ngắn nhất" });
  await expect(result).toBeVisible();
  await expect(result.getByText("Quãng đường")).toBeVisible();
  await expect(result.locator("ol > li")).toHaveCount(4);
  // Điểm xuất phát lưu vào Cài đặt
  expect((await stored(page, "bo-settings-v1")).sender.geo).toMatchObject({ source: "auto" });
  // Mỗi đơn: trạng thái, Đã trả đủ / Cần thu, nút Google Maps tới địa chỉ chữ
  await expect(tag(result, "Chờ giao")).toHaveCount(3);
  await expect(tag(result, "Đã trả đủ")).toHaveCount(2);
  await expect(result.getByText(/^Cần thu /)).toHaveCount(1);
  await expect(result.getByRole("link", { name: "Google Maps" })).toHaveCount(3);
  await expect(result.getByRole("link", { name: "Google Maps" }).first()).toHaveAttribute("href", /travelmode=two-wheeler&destination=\d+%20L%C3%AA%20L%E1%BB%A3i/);

  await result.getByRole("button", { name: "Bắt đầu giao" }).click();
  await expect(page.getByText(/Bắt đầu giao 3 đơn/)).toBeVisible();
  for (const i of [1, 2, 3]) expect((await order(page, `ord-giao-${i}`)).status).toBe("shipping");
  expect((await order(page, "ord-giao-1")).shipment).toMatchObject({ carrierId: "self", carrier: "Shop tự giao" });
  const trips = await stored(page, "bo-delivery-trips-v1");
  expect(trips).toHaveLength(1);
  expect(trips[0]).toMatchObject({ status: "active", roundTrip: false });
  const [first, second, third] = trips[0].stops.map((s) => s.orderId);

  const run = page.locator(".ant-card", { hasText: "Đang giao" }).first();
  await expect(run.getByText("0/3 đơn")).toBeVisible();
  await expect(run.getByRole("link", { name: "Gọi khách" }).first()).toHaveAttribute("href", /^tel:0900/);
  await expect(run.getByRole("link", { name: "Google Maps" }).first()).toHaveAttribute("href", /destination=/);
  await expect(tag(run, "Đang giao")).toHaveCount(3);

  await run.getByRole("button", { name: "Đã giao" }).first().click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đã giao" }).click();
  await expect(run.getByText("1/3 đơn")).toBeVisible();
  expect((await order(page, first)).status).toBe("completed");

  await run.getByRole("button", { name: "Giao không được" }).first().click();
  const modal = page.locator(".ant-modal");
  await modal.getByLabel("Lý do").fill("Khách không nghe máy");
  await modal.getByRole("button", { name: "Ghi nhận" }).click();
  await expect(run.getByText("2/3 đơn")).toBeVisible();
  expect((await order(page, second)).status).toBe("delivery_failed");

  // Đơn giao hỏng vẫn có Giao lại / Đã giao — đơn thứ ba là nút Đã giao cuối
  await expect(run.getByRole("button", { name: "Giao lại" })).toHaveCount(1);
  await run.getByRole("button", { name: "Đã giao" }).last().click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đã giao" }).click();
  expect((await order(page, third)).status).toBe("completed");
  // Còn đơn giao không thành (giao lại được): chuyến chờ bấm Kết thúc
  await expect(run.getByText("Chỉ còn đơn giao không thành.")).toBeVisible();

  await run.getByRole("button", { name: "Kết thúc chuyến" }).click();
  await expect(page.locator(".ant-card", { hasText: "0/3 đơn" })).toHaveCount(0);
  expect((await stored(page, "bo-delivery-trips-v1"))[0].status).toBe("done");
  await page.getByRole("tab", { name: /Chuyến đã lưu/ }).click();
  await expect(page.getByText("Xong", { exact: true })).toBeVisible();
});

test("Lưu chuyến (quay về điểm xuất phát), bắt đầu giao từ danh sách; xóa chuyến đã lưu không đổi đơn", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G1" }).check();
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G2" }).check();
  await page.getByRole("switch", { name: "Quay về điểm xuất phát" }).click();
  await page.getByRole("button", { name: "Lập lộ trình" }).click();
  await expect(page.getByText(/^Quay về điểm xuất phát · /)).toBeVisible();
  await page.getByRole("button", { name: "Lưu chuyến" }).click();
  await expect(page.getByText("Đã lưu chuyến giao.")).toBeVisible();
  expect((await order(page, "ord-giao-1")).status).toBe("ready");
  await expect(page.getByText(/Trong chuyến/)).toHaveCount(2);

  await page.getByRole("tab", { name: "Chuyến đã lưu (1)" }).click();
  await expect(page.getByText("Đã lập", { exact: true })).toBeVisible();
  await page.locator(".ant-collapse button", { hasText: "Bắt đầu giao" }).click();
  await expect(page.getByText("Bắt đầu giao 2 đơn.")).toBeVisible();
  expect((await order(page, "ord-giao-2")).status).toBe("shipping");
  await expect(page.locator(".ant-card", { hasText: "0/2 đơn" })).toBeVisible();

  // Chuyến khác: lưu rồi xóa
  await page.getByRole("tab", { name: "Lập chuyến mới" }).click();
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G3" }).check();
  await page.getByRole("button", { name: "Lập lộ trình" }).click();
  await page.getByRole("button", { name: "Lưu chuyến" }).click();
  await page.getByRole("tab", { name: "Chuyến đã lưu (1)" }).click();
  await page.locator(".ant-collapse").getByLabel("Xóa chuyến").click();
  await page.locator(".ant-popover").getByRole("button", { name: "Xóa" }).click();
  await expect(page.getByText("Đã lập", { exact: true })).toHaveCount(0);
  expect((await order(page, "ord-giao-3")).status).toBe("ready");
});

test("Đã giao ngay trên lộ trình vừa lập (chưa bấm Bắt đầu giao): ghi Shop tự giao rồi Hoàn tất, thu nốt tiền", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G2" }).check();
  await page.getByRole("button", { name: "Lập lộ trình" }).click();
  const result = page.locator(".ant-card", { hasText: "3. Lộ trình ngắn nhất" });
  const due = (await result.getByText(/^Cần thu /).textContent())!.replace(/\s/g, " ");
  await result.getByRole("button", { name: "Đã giao" }).click();
  await expect(page.locator(".ant-modal-confirm")).toContainText(due.replace("Cần thu", "Đã thu"));
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đã giao" }).click();
  await expect(tag(result, "Hoàn tất")).toBeVisible();
  await expect(tag(result, "Đã trả đủ")).toBeVisible();
  const o = await order(page, "ord-giao-2");
  expect(o.status).toBe("completed");
  expect(o.shipment).toMatchObject({ carrierId: "self" });
  expect(o.payments.reduce((sum, p) => sum + (p.status === "success" ? p.amount : 0), 0)).toBe(o.total);
  await expect(result.getByRole("button", { name: "Đã giao" })).toHaveCount(0);
});

test("Lộ trình vừa lập giữ khi tải lại trang; Bắt đầu giao thì xóa bản nháp", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G1" }).check();
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G3" }).check();
  await page.getByRole("switch", { name: "Quay về điểm xuất phát" }).click();
  await page.getByRole("button", { name: "Lập lộ trình" }).click();
  const result = page.locator(".ant-card", { hasText: "3. Lộ trình ngắn nhất" });
  await expect(result.locator("ol > li")).toHaveCount(4);
  const distance = await result.locator(".ant-statistic-content").first().textContent();

  await page.reload();
  await expect(result.locator("ol > li")).toHaveCount(4);
  await expect(result.locator(".ant-statistic-content").first()).toHaveText(distance!);
  await expect(page.getByRole("checkbox", { name: "Chọn đơn DH-G1" })).toBeChecked();
  await expect(page.getByRole("switch", { name: "Quay về điểm xuất phát" })).toBeChecked();

  await result.getByRole("button", { name: "Bắt đầu giao" }).click();
  await expect(page.locator(".ant-card", { hasText: "0/2 đơn" })).toBeVisible();
  await page.reload();
  await expect(page.locator(".ant-card", { hasText: "0/2 đơn" })).toBeVisible();
  await expect(result.locator("ol > li")).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Chọn đơn DH-G1" })).toHaveCount(0);
});

test("Giao không được còn lượt: Giao lại trong chuyến, hoặc đơn trở lại danh sách cho chuyến sau (cộng dồn); hết 3 lần thì hoàn về", async ({ page }) => {
  const fail = async (run, reason: string) => {
    await run.getByRole("button", { name: "Giao không được" }).click();
    await page.locator(".ant-modal").getByLabel("Lý do").fill(reason);
    await page.locator(".ant-modal").getByRole("button", { name: "Ghi nhận" }).click();
  };
  const go = async () => {
    await page.getByRole("checkbox", { name: "Chọn đơn DH-G1" }).check();
    await page.getByRole("button", { name: "Lập lộ trình" }).click();
    await page.locator(".ant-card", { hasText: "3. Lộ trình ngắn nhất" }).getByRole("button", { name: "Bắt đầu giao" }).click();
  };
  const run = page.locator(".ant-card", { hasText: "Đang giao" }).first();
  await go();

  // Lần 1 → Giao lại ngay trong chuyến
  await fail(run, "Khách không nghe máy");
  await expect(tag(run, "Giao không thành")).toBeVisible();
  await expect(tag(run, "Đã giao hỏng 1/3")).toBeVisible();
  await expect(run.getByText("Lý do: Khách không nghe máy")).toBeVisible();
  await run.getByRole("button", { name: "Giao lại" }).click();
  await expect(tag(run, "Đang giao")).toBeVisible();
  expect((await order(page, "ord-giao-1")).status).toBe("shipping");

  // Lần 2 → kết thúc chuyến, đơn trở lại danh sách Lập chuyến mới
  await fail(run, "Không có ở nhà");
  await expect(page.getByRole("checkbox", { name: "Chọn đơn DH-G1" })).toBeVisible();
  await expect(tag(page, "Giao lại · đã hỏng 2/3")).toBeVisible();
  await expect(page.getByText("Lần trước: Không có ở nhà")).toBeVisible();
  await run.getByRole("button", { name: "Kết thúc chuyến" }).click();
  await expect(page.getByText(/1 đơn chưa giao xong nằm ở Lập chuyến mới/)).toBeVisible();

  // Chuyến sau: Bắt đầu giao → Giao lại (Đang giao); lần 3 → hết lượt, Đang hoàn về, không còn trong danh sách
  await go();
  expect((await order(page, "ord-giao-1")).status).toBe("shipping");
  await fail(run, "Sai địa chỉ");
  const o = await order(page, "ord-giao-1");
  expect(o.status).toBe("returning");
  expect(o.deliveryAttempts).toBe(3);
  await expect(page.getByRole("checkbox", { name: "Chọn đơn DH-G1" })).toHaveCount(0);
  await expect(run.getByRole("button", { name: "Giao lại" })).toHaveCount(0);
});

test("Kết thúc chuyến khi còn đơn Đang giao: hỏi lại, đơn trả về Chờ giao (bỏ lượt giao, không tính lượt hỏng) và trở lại danh sách", async ({ page }) => {
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G1" }).check();
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G2" }).check();
  await page.getByRole("button", { name: "Lập lộ trình" }).click();
  await page.locator(".ant-card", { hasText: "3. Lộ trình ngắn nhất" }).getByRole("button", { name: "Bắt đầu giao" }).click();
  const run = page.locator(".ant-card", { hasText: "Đang giao" }).first();
  await expect(run.getByText("0/2 đơn")).toBeVisible();
  expect((await order(page, "ord-giao-1")).status).toBe("shipping");

  // Đơn 1 giao xong, đơn 2 chưa bấm gì
  await run.getByRole("button", { name: "Đã giao" }).first().click();
  await page.locator(".ant-modal-confirm").getByRole("button", { name: "Đã giao" }).click();
  await expect(run.getByText("1/2 đơn")).toBeVisible();
  await run.getByRole("button", { name: "Kết thúc chuyến" }).click();
  const confirm = page.locator(".ant-modal-confirm");
  await expect(confirm.locator(".ant-modal-confirm-title")).toHaveText("Còn 1 đơn chưa giao — vẫn kết thúc chuyến?");
  await confirm.getByRole("button", { name: "Kết thúc" }).click();
  await expect(page.getByText(/1 đơn chưa giao xong nằm ở Lập chuyến mới/)).toBeVisible();

  const list = (await stored(page, "bo-orders-v4")) as Order[];
  const pending = list.filter((o) => o.id === "ord-giao-1" || o.id === "ord-giao-2").find((o) => o.status !== "completed")!;
  expect(pending.status).toBe("ready");
  expect(pending.shipment).toBeUndefined();
  expect(pending.deliveryAttempts ?? 0).toBe(0);
  expect(pending.history.at(-1)).toMatchObject({ status: "ready", note: "Chưa giao — kết thúc chuyến, trả về Chờ giao" });
  expect((await stored(page, "bo-delivery-trips-v1"))[0].status).toBe("done");
  await expect(page.getByRole("checkbox", { name: `Chọn đơn ${pending.code}` })).toBeVisible();
});

test("Đơn Shop tự giao Đang giao ngoài chuyến vẫn hiện để lập chuyến; bấm mã đơn mở chi tiết ngay tại Giao đơn, đóng thì ở lại", async ({ page }) => {
  // Đơn 6: bấm Giao cho vận chuyển (Shop tự giao) ở trang đơn, đơn vị lúc tạo là GHN
  const outside = make(6, { status: "shipping", carrier: { id: "ghn", name: "Giao Hàng Nhanh" }, shipment: { carrierId: "self", carrier: "Shop tự giao", at: base.createdAt } });
  await page.evaluate((o) => {
    const list = JSON.parse(localStorage.getItem("bo-orders-v4") ?? "[]");
    localStorage.setItem("bo-orders-v4", JSON.stringify([...list, o]));
  }, outside);
  await page.reload();
  await expect(page.getByText("Đang giao · chưa có chuyến")).toBeVisible();
  // Mỗi đơn có ảnh + tên sản phẩm
  const items = base.items.map((i) => `${i.quantity}× ${i.name}`).join(", ");
  await expect(page.getByText(items, { exact: true })).toHaveCount(4);
  await expect(page.locator(".ant-avatar-group").first()).toBeVisible();

  // Bấm mã đơn → chi tiết đơn mở trên trang Giao đơn; đóng thì vẫn ở Giao đơn
  await page.getByRole("link", { name: "DH-G1" }).click();
  await expect(page).toHaveURL(/\/deliveries\?order=ord-giao-1/);
  const drawer = page.locator(".ant-drawer-open");
  await expect(drawer.getByText("DH-G1").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(page).toHaveURL(/\/deliveries$/);
  await expect(page.getByRole("heading", { name: "Giao đơn" })).toBeVisible();

  // Vào chuyến: đơn giữ Đang giao (không giao lại lần nữa), không còn trong danh sách lập chuyến
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G6" }).check();
  await page.getByRole("button", { name: "Lập lộ trình" }).click();
  await page.locator(".ant-card", { hasText: "3. Lộ trình ngắn nhất" }).getByRole("button", { name: "Bắt đầu giao" }).click();
  await expect(page.getByText(/Bắt đầu giao 1 đơn/)).toBeVisible();
  const run = page.locator(".ant-card", { hasText: "Đang giao" }).first();
  await expect(run.getByText("0/1 đơn")).toBeVisible();
  expect(await order(page, "ord-giao-6")).toMatchObject({ status: "shipping", shipment: { carrierId: "self", at: base.createdAt } });
  await expect(page.getByRole("checkbox", { name: "Chọn đơn DH-G6" })).toHaveCount(0);
});

test("Điện thoại: Điểm xuất phát nằm trên Chọn đơn, đơn có ảnh sản phẩm", async ({ page, t }) => {
  await t.viewport(390, 844, true);
  const start = page.locator(".ant-card", { hasText: "1. Điểm xuất phát" });
  const pick = page.locator(".ant-card", { hasText: "2. Chọn đơn" });
  await expect(start).toBeVisible();
  expect((await start.boundingBox())!.y).toBeLessThan((await pick.boundingBox())!.y);
  await page.getByRole("checkbox", { name: "Chọn đơn DH-G1" }).check();
  await t.shot("delivery-mobile", true);
});

test("Đơn chưa có vị trí: nhập tay tọa độ Google Maps thì lưu vào đơn là vị trí chỉnh tay", async ({ page }) => {
  await page.evaluate(() => {
    const list = JSON.parse(localStorage.getItem("bo-orders-v4")!);
    list[0].shippingGeo = { lat: 10.7, lng: 106.6, source: "auto", approx: true, address: list[0].shippingAddress };
    localStorage.setItem("bo-orders-v4", JSON.stringify(list));
  });
  await page.reload();
  await page.getByRole("button", { name: "Nhập vị trí" }).first().click();
  const m = page.locator(".ant-modal").last();
  await expect(m.getByRole("button", { name: "Lưu vị trí" })).toBeDisabled();
  await m.getByLabel("Tọa độ hoặc link Google Maps").fill("10.7769, 106.7009");
  await m.getByRole("button", { name: "Lưu vị trí" }).click();
  await expect(page.getByText("Vị trí đã chỉnh tay")).toBeVisible();
  expect((await order(page, "ord-giao-1")).shippingGeo).toMatchObject({ lat: 10.7769, lng: 106.7009, source: "manual" });
});
