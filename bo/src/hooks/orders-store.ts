import { useEffect, useMemo } from "react";
import { api } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { createLocalStore, useLocalStore, useStoreWrites } from "@/lib/local-store";
import { notifyError } from "@/lib/notify";
import type { OrderPage } from "@/lib/orders/filters";
import type { Order } from "@/lib/orders/types";
import { useServerPage } from "@/lib/use-server-page";

// Kho đơn trong máy (docs/pages/common.md#lọc-ở-be). Chế độ BE: không tải mọi đơn — chỉ đơn còn việc phải làm (GET /admin/orders?scope=active:
// đủ cho số trên menu, thông báo, Xưởng, giữ Kho, Giao đơn) + các đơn vừa mở / xem (rememberOrders). Danh sách khác (trang Đơn hàng, hồ sơ khách,
// Tổng quan, mã giảm giá…) hỏi BE đúng phần cần (useOrderList). Chế độ trên trình duyệt (bộ e2e): mọi đơn như cũ
const base = createLocalStore<Order[]>("bo-orders-v4", [], undefined, () => api<Order[]>("GET", "/admin/orders?scope=active"));

// Phiên bản: tăng khi một thao tác ghi đơn đã tới BE hoặc khi tải lại các kho (quay lại tab) → các danh sách hỏi BE tải lại
export const ordersStore = base;
export const useOrdersVersion = () => useStoreWrites(base);

// Thêm / cập nhật đơn BE vừa trả về vào kho (không gửi BE) để mở chi tiết, thao tác được. Giữ bản trong máy nếu mới hơn
export function rememberOrders(list: Order[]) {
  const current = base.snapshot();
  if (!REMOTE || !current || !list.length) return;
  const byId = new Map(current.map((o) => [o.id, o]));
  let changed = false;
  for (const o of list) {
    const old = byId.get(o.id);
    if (old && old.updatedAt >= o.updatedAt) continue;
    byId.set(o.id, o);
    changed = true;
  }
  if (changed) base.set([...byId.values()]);
}

// Bảo đảm các đơn theo id có trong kho (chi tiết đơn mở từ link, đơn đã giao trong chuyến) — thiếu thì tải từ BE
export function useEnsureOrders(ids: (string | null | undefined)[]) {
  const { data, loading } = useLocalStore(base);
  const missing = REMOTE && !loading ? ids.filter((id): id is string => !!id && !id.startsWith("new") && !data.some((o) => o.id === id)) : [];
  const key = [...new Set(missing)].join(",");
  useEffect(() => {
    if (!key) return;
    api<OrderPage>("GET", `/admin/orders/page?ids=${encodeURIComponent(key)}&limit=500`)
      .then((r) => rememberOrders(r.items))
      .catch((e) => notifyError(e instanceof Error ? e.message : "Không tải được đơn hàng."));
  }, [key]);
}

// Một đơn theo id: lấy trong kho, thiếu thì tải
export function useOrder(id?: string | null) {
  useEnsureOrders([id]);
  const { data } = useLocalStore(base);
  return id ? data.find((o) => o.id === id) : undefined;
}

// Danh sách đơn theo bộ lọc của BE (GET /admin/orders/page, vd { phone }, { discount }, { limit: "7" }); null = chưa cần.
// local: cách lọc tương ứng trên mọi đơn (chế độ trên trình duyệt). Đơn có trong kho thì dùng bản trong kho (vừa sửa là thấy ngay)
export function useOrderList(params: Record<string, string | undefined> | null, local: (all: Order[]) => Order[]) {
  const { data: all } = useLocalStore(base);
  const v = useOrdersVersion();
  const query = params ? new URLSearchParams(Object.entries({ limit: "5000", ...params }).filter((e): e is [string, string] => !!e[1])).toString() : "";
  const { data, loading } = useServerPage(
    `orders-list?${query}`,
    () => (query ? api<OrderPage>("GET", `/admin/orders/page?${query}`).then((r) => r.items) : Promise.resolve([])),
    () => (params ? local(all) : []),
    REMOTE ? [v] : [all],
  );
  const orders = useMemo(() => {
    if (!REMOTE) return data ?? [];
    const byId = new Map(all.map((o) => [o.id, o]));
    return (data ?? []).map((o) => byId.get(o.id) ?? o);
  }, [data, all]);
  return { orders, loading: !!params && loading };
}
