// Đơn sỉ (docs/pages/orders.md#đơn-sỉ): giá từng dòng theo % chiết khấu, nguyên liệu bán lại, giá sửa tay, sửa đơn
import { expect, test } from "@playwright/test";
import dayjs from "dayjs";
import { candleCount } from "../../src/lib/capacity";
import { toMap } from "../../src/lib/inventory/stock";
import type { Material } from "../../src/lib/inventory/types";
import { buildOrder, toLines, type CreateOrderInput, type DraftLine } from "../../src/lib/orders/create";
import { sameItems } from "../../src/lib/orders/duplicates";
import { applyEdit, type EditOrderInput } from "../../src/lib/orders/edit";
import { linesNeeds } from "../../src/lib/orders/materials";
import { createBody, editBody } from "../../src/lib/orders/payload";
import { itemsText } from "../../src/lib/orders/shipping";
import { autoPrice, lineCost, materialLine, repriceLines, type PriceSource } from "../../src/lib/orders/wholesale";
import type { Product } from "../../src/lib/products/types";

const wax = { id: "wax", name: "Sáp", unit: "g", tracked: true, stock: 5000, unitCost: 100 } as unknown as Material;
const oil = { id: "oil", name: "Tinh dầu", unit: "ml", tracked: true, stock: 500, unitCost: 2000 } as unknown as Material;
const jar = { id: "jar", name: "Hũ", unit: "pcs", tracked: true, stock: 10 } as unknown as Material;
const map = toMap([wax, oil, jar]);
const products = [{ id: "cam", name: "Nến cam", price: 170000, salePrice: 150000, recipe: [{ materialId: "wax", quantity: 100 }] }] as unknown as Product[];
const source: PriceSource = { products, map, markup: 30 };
const candle: DraftLine = { kind: "product", productId: "cam", name: "Nến cam", price: 150000, quantity: 10 };
const custom: DraftLine = { kind: "custom", custom: "Hũ gốm", name: "Nến theo yêu cầu", recipe: [{ materialId: "wax", quantity: 150 }], price: 200000, quantity: 1 };

test("Giá: nến sỉ tính từ giá niêm yết, nguyên liệu = giá nhập × đơn vị bán + % lời − chiết khấu (như Bảng giá sỉ)", () => {
  expect(autoPrice(candle, undefined, source)).toBe(150000);
  expect(autoPrice(candle, 20, source)).toBe(136000);
  expect(materialLine(undefined, wax, 20, source)).toMatchObject({ kind: "material", unit: "kg", price: 104000, quantity: 1, recipe: [{ materialId: "wax", quantity: 1000 }] });
  expect(materialLine(undefined, oil, 20, source)).toMatchObject({ unit: "100 ml", price: 208000 });
  expect(materialLine({ kind: "material", quantity: 5 }, jar, 20, source)).toMatchObject({ unit: "cái", price: undefined, quantity: 5 });
  expect(autoPrice(custom, 20, source)).toBeUndefined();
});

test("Đổi %: tính lại dòng theo giá tự tính, giữ dòng sửa tay và nến theo yêu cầu; về bán lẻ thì về giá bán hiện tại", () => {
  const sale = repriceLines([candle, custom], undefined, 20, source);
  expect(sale.map((l) => l.price)).toEqual([136000, 200000]);
  const edited = [sale[0], { ...candle, price: 120000 }, materialLine(undefined, wax, 20, source)];
  expect(repriceLines(edited, 20, 30, source).map((l) => l.price)).toEqual([119000, 120000, 91000]);
  expect(repriceLines(edited, 20, undefined, source).map((l) => l.price)).toEqual([150000, 120000, 130000]);
  // Dòng chưa chọn gì không lỗi
  expect(repriceLines([{ kind: "product", quantity: 1 }], undefined, 20, source)[0].price).toBeUndefined();
});

test("Giá vốn 1 cây / 1 đơn vị bán; thiếu giá nhập thì không so được", () => {
  expect(lineCost(candle, source)).toBe(10000);
  expect(lineCost(materialLine(undefined, wax, 20, source), source)).toBe(100000);
  expect(lineCost(materialLine(undefined, jar, 20, source), source)).toBeUndefined();
});

const input = (over: Partial<CreateOrderInput>): CreateOrderInput => ({
  customer: { name: "Đại lý", phone: "0901234567", email: "" },
  shippingAddress: "1 A",
  shipping: { id: "self", name: "Tự giao", fee: 0, days: 1, enabled: true },
  shippingFee: 0,
  depositPercent: 50,
  lines: [
    { ...candle, price: 136000 },
    { ...materialLine(undefined, wax, 20, source), quantity: 2 },
  ],
  discount: { amount: 0 },
  wholesale: 20,
  paymentPlan: "full",
  paymentMethod: "cod",
  received: true,
  readyDate: dayjs().format("YYYY-MM-DD"),
  channel: "zalo",
  by: "x",
  ...over,
});

test("Đơn sỉ: giữ Kho theo kg, không tính nguyên liệu là cây nến, gửi BE đúng dạng", () => {
  const o = buildOrder(input({}), []);
  expect(o).toMatchObject({ wholesale: 20, subtotal: 1568000 });
  expect(linesNeeds(o.items, { map, products }).get("wax")).toBe(3000);
  expect(candleCount(o.items)).toBe(10);
  expect(itemsText(o)).toBe("10× Nến cam, 2× Sáp (kg)");
  const body = createBody(o);
  expect(body.wholesale).toBe(20);
  expect(body.lines[1]).toEqual({ kind: "material", materialId: "wax", price: 104000, quantity: 2 });
  expect(sameItems(o.items, toLines(o.items))).toBe(true);
  expect("wholesale" in buildOrder(input({ wholesale: undefined }), [])).toBe(false);
});

test("Sửa đơn: mở lại không đổi gì thì không có thay đổi; đổi %, về bán lẻ; không gửi thì giữ", () => {
  const o = buildOrder(input({}), []);
  const edit = (over: Partial<EditOrderInput>): EditOrderInput => ({
    customer: o.customer,
    shippingAddress: o.shippingAddress,
    shippingFee: 0,
    readyDate: o.readyDate,
    lines: toLines(o.items),
    discount: { amount: 0 },
    ...over,
  });
  expect(applyEdit(o, edit({ wholesale: 20 }), "x").changes).toEqual([]);
  expect(applyEdit(o, edit({}), "x").order.wholesale).toBe(20);
  expect(applyEdit(o, edit({ wholesale: 30 }), "x").changes).toEqual(["Bán sỉ: chiết khấu 30%"]);
  expect(applyEdit(o, edit({ wholesale: null }), "x")).toMatchObject({ changes: ["Chuyển sang bán lẻ"], order: { wholesale: undefined } });
  const body = editBody(edit({ wholesale: null })) as { wholesale: unknown; lines: object[] };
  expect(body.wholesale).toBeNull();
  expect(body.lines[1]).toEqual({ kind: "material", materialId: "wax", price: 104000, quantity: 2 });
});
