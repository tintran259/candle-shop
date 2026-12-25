import { useMemo } from "react";
import { api } from "@/lib/api";
import { createLocalStore, upsert, useLocalStore } from "@/lib/local-store";
import type { Order, OrderItem } from "@/lib/orders/types";
import type { Product } from "@/lib/products/types";

// Sản phẩm trưng bày: /api/admin/products (docs/api.md#sản-phẩm-trưng-bày).
// Bản lưu cũ trên trình duyệt dùng aromaType (fruits/nature/parfum) — chính là id danh mục mặc định
const migrate = (list: Product[]) =>
  list.map((p) => {
    const { aromaType, ...rest } = p as Product & { aromaType?: string };
    return p.categoryId ? p : { ...rest, categoryId: aromaType ?? "" };
  });
const store = createLocalStore<Product[]>("bo-products-v2", [], migrate, () => api<Product[]>("GET", "/admin/products"));

const today = () => new Date().toISOString().slice(0, 10);

// Thao tác chỉ đụng tới store nên để ngoài hook — giữ nguyên tham chiếu, bảng memo không phải render lại.
// Thêm mới hoặc thay sản phẩm cùng id — chờ BE nhận, lỗi thì ném ra để form giữ nguyên
const save = (product: Product) => {
  const old = store.get().find((p) => p.id === product.id);
  const exists = !!old;
  // Số có sẵn chỉ gửi khi sửa ở form — đơn khác vừa lấy hàng thì không bị ghi đè bằng số cũ
  const body = old && (old.readyStock ?? 0) === (product.readyStock ?? 0) ? { ...product, readyStock: undefined } : product;
  const next = { ...product, updatedAt: today() };
  return store.commit(upsert(next, true), async () => upsert(await api<Product>(exists ? "PUT" : "POST", exists ? `/admin/products/${product.id}` : "/admin/products", body), true));
};

// Bật / tắt bán, nổi bật, nhãn Mới cho một hoặc nhiều sản phẩm
const patch = (ids: string[], changes: Partial<Pick<Product, "status" | "isNew" | "isFeatured">>) =>
  store.sync(
    store.get().map((p) => (ids.includes(p.id) ? { ...p, ...changes, updatedAt: today() } : p)),
    async () => {
      const saved = await api<Product[]>("PATCH", "/admin/products", { ids, ...changes });
      return (list) => saved.reduce((acc, p) => upsert(p)(acc), list);
    },
  );

const remove = (ids: string[]) =>
  store.commit(
    (list) => list.filter((p) => !ids.includes(p.id)),
    () => api("POST", "/admin/products/delete", { ids }),
  );
const reset = () => store.set(null);
// Đơn mới / sửa / hủy làm đổi số Đã bán (BE đếm từ đơn): lấy lại nếu trang nào đó đã tải sản phẩm
export const reloadProducts = () => (store.snapshot() === undefined ? Promise.resolve() : store.reload());

// Concept bị xóa: gỡ khỏi các sản phẩm (BE tự gỡ — chỉ cập nhật bản đang hiển thị / bản lưu trên trình duyệt)
export const forgetConcept = (id: string) => store.set(store.get().map((p) => (p.conceptIds?.includes(id) ? { ...p, conceptIds: p.conceptIds.filter((c) => c !== id) } : p)));

// Hàng có sẵn khi lưu trên trình duyệt (chế độ BE: BE tự cộng / trừ). Đơn hủy đã làm xong: cất lại nến trưng bày
const addReady = (add: Map<string, number>) => store.set(store.get().map((p) => (add.has(p.id) ? { ...p, readyStock: Math.max(0, (p.readyStock ?? 0) + add.get(p.id)!) } : p)));
const readyCount = (items: OrderItem[], of: (i: OrderItem) => number) => {
  const out = new Map<string, number>();
  for (const i of items) if (i.productId && !i.custom) out.set(i.productId, (out.get(i.productId) ?? 0) + of(i));
  return out;
};
export const keepReady = (order: Order) => addReady(readyCount(order.items, (i) => i.quantity));
export const returnReady = (order: Order) => addReady(readyCount(order.items, (i) => i.fromStock ?? 0));
export const takeReady = (items: OrderItem[]) => addReady(readyCount(items, (i) => -(i.fromStock ?? 0)));

export function useProducts() {
  const { data: products, loading } = useLocalStore(store);
  return useMemo(() => ({ products, loading, save, patch, remove, reset }), [products, loading]);
}

export type ProductsApi = ReturnType<typeof useProducts>;
