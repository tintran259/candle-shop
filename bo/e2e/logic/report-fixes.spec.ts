// Số liệu và tìm kiếm: phần trăm kiểu Việt Nam, tìm bằng ký tự đặc biệt, trùng lịch giao diện
import { expect, test } from "@playwright/test";
import { formatMoneyShort, formatPercent, keepMoney } from "@/lib/format";
import { applyOrderFilters, defaultOrderFilters } from "@/lib/orders/filters";
import type { Order } from "@/lib/orders/types";
import { parseCoords } from "@/lib/delivery/coords";
import { discountRisk } from "@/lib/discounts/risk";
import { toMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { heldBefore, maxJars } from "@/lib/orders/materials";
import type { Product } from "@/lib/products/types";
import { overlapTexts } from "@/lib/site-theme/schedule";

test("Phần trăm dùng dấu phẩy, số tiền không tách ₫ xuống dòng", () => {
  expect(formatPercent(7.017)).toBe("+701,7%");
  expect(formatPercent(-0.125)).toBe("-12,5%");
  expect(formatMoneyShort(2_500_000)).toBe("2,5\u00a0tr\u00a0₫");
  expect(keepMoney("Giá 1.000 ₫, phí 20 ₫")).toBe("Giá 1.000\u00a0₫, phí 20\u00a0₫");
});

test("Tìm đơn bằng ký tự không có chữ / số (%) thì ra rỗng, không ra mọi đơn", () => {
  const o = { id: "1", code: "SC1", status: "completed", customer: { name: "An", phone: "0901234567" }, items: [], payments: [], history: [], createdAt: "2026-12-01", total: 0 } as unknown as Order;
  expect(applyOrderFilters([o], { ...defaultOrderFilters, q: "%" })).toHaveLength(0);
  expect(applyOrderFilters([o], { ...defaultOrderFilters, q: "  " })).toHaveLength(1);
  expect(applyOrderFilters([o], { ...defaultOrderFilters, q: "sc1" })).toHaveLength(1);
});

test("Cảnh báo hai giao diện trùng lịch: đúng khoảng ngày, đúng giao diện được dùng", () => {
  const concepts = [
    { id: "tet", name: { vi: "Tết", en: "" }, startsOn: "2099-01-10", endsOn: "2099-02-12" },
    { id: "val", name: { vi: "Valentine", en: "" }, startsOn: "2099-02-01", endsOn: "2099-02-15" },
    { id: "noel", name: { vi: "Noel", en: "" }, startsOn: "2099-12-01", endsOn: "2099-12-26" },
  ] as Parameters<typeof overlapTexts>[3];
  const themes = [
    { id: "t", name: "Giao diện Tết", isDefault: false, published: { conceptIds: ["tet"] } },
    { id: "n", name: "Giao diện Noel", isDefault: false, published: { conceptIds: ["noel"] } },
  ] as unknown as Parameters<typeof overlapTexts>[2];
  const texts = overlapTexts("v", ["val"], themes, concepts);
  expect(texts).toHaveLength(1);
  expect(texts[0]).toContain("từ 01/02/2099 đến 12/02/2099");
  expect(texts[0]).toContain('web dùng "Giao diện Tết"');
  expect(overlapTexts("t", ["tet"], themes, concepts)).toHaveLength(0);
});

test("Bắt đầu làm: chỉ trừ phần giữ của đơn xác nhận trước, hai đơn không chặn lẫn nhau", () => {
  const map = toMap([{ id: "wax", name: "Sáp", unit: "g", tracked: true, stock: 100 } as unknown as Material]);
  const order = (id: string, paidAt: string, status = "paid") =>
    ({ id, status, createdAt: "2026-12-01", items: [{ id: "i", quantity: 1, recipe: [{ materialId: "wax", quantity: 60 }] }], history: [{ at: paidAt, status: "paid", by: "x" }] }) as unknown as Order;
  // Tạo trước nhưng xác nhận sau thì xếp sau
  const [first, second, done] = [order("b", "2026-12-02"), order("a", "2026-12-03"), order("c", "2026-12-01", "producing")];
  const all = [first, second, done];
  expect(heldBefore(first, all, { map, products: [] }).get("wax") ?? 0).toBe(0);
  expect(heldBefore(second, all, { map, products: [] }).get("wax")).toBe(60);
});

test("Sắp tới hạn làm: bỏ đơn đã làm xong, trừ khi chọn riêng tab trạng thái", () => {
  const o = (id: string, status: string) =>
    ({ id, code: id, status, customer: { name: "", phone: "" }, items: [], payments: [], history: [], createdAt: "2026-12-01", readyDate: "2026-12-02", total: 0 }) as unknown as Order;
  const list = [o("1", "completed"), o("2", "producing"), o("3", "cancelled")];
  expect(applyOrderFilters(list, { ...defaultOrderFilters, sort: "ready-soon" }).map((x) => x.id)).toEqual(["2"]);
  expect(applyOrderFilters(list, { ...defaultOrderFilters, sort: "ready-soon", status: "completed" }).map((x) => x.id)).toEqual(["1"]);
});

test("Đọc tọa độ dán từ Google Maps", () => {
  expect(parseCoords("10.7769, 106.7009")).toEqual({ lat: 10.7769, lng: 106.7009 });
  expect(parseCoords("(10.7769, 106.7009)")).toEqual({ lat: 10.7769, lng: 106.7009 });
  expect(parseCoords("https://www.google.com/maps/place/X/@10.1,106.1,17z/data=!3d10.7769!4d106.7009")).toEqual({ lat: 10.7769, lng: 106.7009 });
  expect(parseCoords("https://www.google.com/maps/@10.7769,106.7009,17z")).toEqual({ lat: 10.7769, lng: 106.7009 });
  for (const bad of ["", "106.7009, 10.7769", "12 Lê Lợi", "https://maps.app.goo.gl/abc"]) expect(parseCoords(bad)).toBeUndefined();
});

test("Mã giảm giá: nhắc khi đơn về 0 ₫ hoặc bán dưới giá vốn", () => {
  const map = toMap([{ id: "wax", name: "Sáp", unit: "g", tracked: true, stock: 0, unitCost: 1000 } as unknown as Material]);
  const products = [{ id: "p", name: "Nến", price: 100_000, status: "active", recipe: [{ materialId: "wax", quantity: 60 }] }] as unknown as Product[];
  const run = (over: object) => {
    const r = discountRisk({ type: "percent", value: 10, scope: "all", ...over }, products, map);
    return [r.free, r.below.length];
  };
  expect(run({})).toEqual([false, 0]);
  expect(run({ value: 100 })).toEqual([true, 1]);
  expect(run({ value: 100, maxDiscount: 20_000 })).toEqual([false, 0]);
  expect(run({ value: 50 })).toEqual([false, 1]);
  expect(run({ type: "fixed", value: 100_000 })).toEqual([true, 1]);
  expect(run({ type: "fixed", value: 100_000, minOrder: 1_000_000 })).toEqual([false, 0]);
  expect(run({ type: "freeship", value: 0 })).toEqual([false, 0]);
});

test("Đơn trễ hạn: chỉ đơn chưa làm xong đã quá ngày làm xong", () => {
  const o = (id: string, status: string, readyDate: string) =>
    ({ id, code: id, status, customer: { name: "", phone: "" }, items: [], payments: [], history: [], createdAt: "2026-12-01", readyDate, total: 0 }) as unknown as Order;
  const list = [o("1", "completed", "2020-01-01"), o("2", "producing", "2020-01-01"), o("3", "paid", "2099-01-01")];
  expect(applyOrderFilters(list, { ...defaultOrderFilters, late: true }).map((x) => x.id)).toEqual(["2"]);
});

test("Kho đủ làm: tồn âm thì 0 cây, không ra số âm", () => {
  const map = toMap([{ id: "sap", name: "Sáp", tracked: true, stock: -50, unit: "g" } as Material]);
  expect(maxJars(new Map([["sap", 100]]), map)).toBe(0);
});
