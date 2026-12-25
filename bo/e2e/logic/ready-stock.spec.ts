// Hàng có sẵn + danh sách cần mua (docs/pages/products.md#hàng-có-sẵn, docs/pages/orders.md#thiếu-nguyên-liệu)
import { expect, test } from "@playwright/test";
import { toMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { linesNeeds, orderNeeds, orderStockNeeds, purchaseList, readyFor, shortages, toMake } from "@/lib/orders/materials";
import type { Order } from "@/lib/orders/types";
import type { Product } from "@/lib/products/types";

const map = toMap([{ id: "wax", name: "Sáp", unit: "g", tracked: true, stock: 150 } as unknown as Material]);
const products = [{ id: "cam", recipe: [{ materialId: "wax", quantity: 100 }], readyStock: 3 }] as unknown as Product[];
const source = { map, products };
const line = (quantity: number) => ({ id: "i", productId: "cam", name: "Cam", price: 1, quantity });
const order = (status: string, quantity: number) => ({ id: `o${quantity}`, status, items: [line(quantity)], history: [], createdAt: "2026-12-01" }) as unknown as Order;

test("Lấy hàng có sẵn trước, theo thứ tự dòng; nến theo yêu cầu không lấy", () => {
  expect(readyFor([line(2), line(2)], products)).toEqual([2, 1]);
  expect(readyFor([{ recipe: [{ materialId: "wax", quantity: 5 }], quantity: 1 }], products)).toEqual([0]);
  expect(linesNeeds(toMake([line(2), line(2)], products), source).get("wax")).toBe(100);
  // Giá vốn vẫn tính đủ số cây
  expect(orderStockNeeds(order("paid", 4), source).get("wax")).toBe(100);
  expect(orderNeeds(order("paid", 4), source).get("wax")).toBe(400);
});

test("Cần mua: chỉ đơn đã xác nhận chưa làm, cộng các đơn, trừ hàng có sẵn và tồn", () => {
  expect(purchaseList([order("paid", 4), order("paid", 2), order("pending", 9), order("producing", 9)], source).map((x) => [x.m.id, x.missing])).toEqual([["wax", 150]]);
  expect(purchaseList([order("paid", 4)], source)).toEqual([]);
});

test("Cây có sẵn lấy hết (cần 0) thì không báo thiếu, kể cả khi Kho đang âm vì đơn khác", () => {
  const negative = toMap([{ id: "wax", name: "Sáp", unit: "g", tracked: true, stock: -1 } as unknown as Material]);
  expect(shortages(orderStockNeeds(order("paid", 3), source), negative)).toEqual([]);
  expect(shortages(orderStockNeeds(order("paid", 4), source), negative).map((x) => x.need)).toEqual([100]);
});
