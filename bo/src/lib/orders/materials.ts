import type { MaterialMap } from "@/lib/inventory/stock";
import type { Order } from "@/lib/orders/types";
import type { Product, RecipeLine } from "@/lib/products/types";
import { supplyLines } from "@/lib/orders/supplies";

type Line = { productId?: string; recipe?: RecipeLine[]; quantity?: number };
type Source = { map: MaterialMap; products: Product[] };

// Nguyên liệu cho 1 cây: dòng làm theo yêu cầu theo công thức lưu trên đơn, nến trưng bày theo công thức của sản phẩm
function unitNeeds(line: Line, { map, products }: Source) {
  const recipe = line.recipe ?? products.find((p) => p.id === line.productId)?.recipe ?? [];
  return new Map(recipe.filter((r) => map.get(r.materialId)?.tracked).map((r) => [r.materialId, r.quantity]));
}

// Tổng nguyên liệu của nhiều dòng × số lượng
export function linesNeeds(lines: Line[], source: Source) {
  const needs = new Map<string, number>();
  for (const line of lines) for (const [id, n] of unitNeeds(line, source)) needs.set(id, (needs.get(id) ?? 0) + n * (line.quantity ?? 1));
  return needs;
}

// Dòng sản phẩm + vật dụng kèm đơn (giữ / trừ / hoàn cùng nhau)
const orderLines = (o: Order): Line[] => [...o.items, ...supplyLines(o.supplies)];

export const orderNeeds = (order: Order, source: Source) => linesNeeds(orderLines(order), source);

// Đơn Đã thanh toán đang giữ nguyên liệu: chưa trừ Kho nhưng đơn khác không được dùng. Bắt đầu làm hoặc hủy thì tự nhả
export function heldNeeds(orders: Order[], source: Source) {
  return linesNeeds(orders.filter((o) => o.status === "paid").flatMap(orderLines), source);
}

// Lúc xác nhận đơn (nhận cọc / đủ tiền / xác nhận đơn trả sau) — bắt đầu giữ nguyên liệu từ đây
const confirmedAt = (o: Order) => o.history.find((e) => e.status === "paid" && (e.kind ?? "status") === "status")?.at ?? o.createdAt;

// Phần giữ cho các đơn xác nhận trước đơn này: lúc Bắt đầu làm không được lấy (giống heldBefore ở be/src/orders/order-stock.ts)
export function heldBefore(order: Order, orders: Order[], source: Source) {
  const me = confirmedAt(order);
  return heldNeeds(
    orders.filter((o) => o.id !== order.id && (confirmedAt(o) < me || (confirmedAt(o) === me && o.id < order.id))),
    source,
  );
}

// Tồn còn dùng được sau khi trừ phần đang giữ
export function availableMap(map: MaterialMap, held: Map<string, number>): MaterialMap {
  return new Map([...map].map(([id, m]) => [id, { ...m, stock: m.stock - (held.get(id) ?? 0) }]));
}

export const shortages = (needs: Map<string, number>, map: MaterialMap) => [...needs].map(([id, need]) => ({ m: map.get(id)!, need })).filter(({ m, need }) => m && m.stock < need);

// Số cây làm được với số tồn hiện có (nguyên liệu hạn chế nhất); không cần nguyên liệu theo dõi tồn thì không giới hạn
export function maxJars(needs: Map<string, number>, map: MaterialMap) {
  let n = Infinity;
  for (const [id, need] of needs) if (need > 0 && map.get(id)?.tracked !== false) n = Math.min(n, Math.floor((map.get(id)?.stock ?? 0) / need));
  return n;
}
