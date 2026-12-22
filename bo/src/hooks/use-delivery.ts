import { useMemo } from "react";
import { api } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { geocode } from "@/lib/delivery/geo";
import type { Geo, Trip } from "@/lib/delivery/types";
import { createLocalStore, upsert, useLocalStore } from "@/lib/local-store";
import type { Order, Shipment } from "@/lib/orders/types";
import { patch } from "@/hooks/use-orders";
import { staffName } from "@/lib/auth";
import { orderAction } from "@/lib/orders/remote";

// Trang Giao đơn: chuyến giao (/api/admin/delivery/trips) + tọa độ địa chỉ giao của đơn — docs/api.md#giao-đơn
const store = createLocalStore<Trip[]>("bo-delivery-trips-v1", [], undefined, () => api<Trip[]>("GET", "/admin/delivery/trips"));

const now = () => new Date().toISOString();

const save = (trip: Trip) => {
  const exists = store.get().some((x) => x.id === trip.id);
  const next = { ...trip, updatedAt: now() };
  return store.sync(upsert(next, true)(store.get()), async () => upsert(await api<Trip>(exists ? "PUT" : "POST", exists ? `/admin/delivery/trips/${trip.id}` : "/admin/delivery/trips", next), true));
};

const remove = (id: string) =>
  store.sync(
    store.get().filter((x) => x.id !== id),
    () => api("DELETE", `/admin/delivery/trips/${id}`),
  );

// Lưu / bỏ (geo undefined) tọa độ của đơn — không ghi lịch sử đơn
export const setOrderGeo = (id: string, geo?: Geo) => {
  let next: Order | undefined;
  return patch(
    id,
    (o) => (next = { ...o, shippingGeo: geo }),
    REMOTE
      ? async () => {
          await api(geo ? "PUT" : "DELETE", `/admin/delivery/orders/${id}/geo`, geo);
          return next!;
        }
      : undefined,
  );
};

// Tìm tọa độ địa chỉ giao trên bản đồ rồi lưu vào đơn; không tìm thấy → undefined (lỗi khác ném ra)
export async function locateOrder(o: Pick<Order, "id" | "shippingAddress">): Promise<Geo | undefined> {
  const found = await geocode(o.shippingAddress);
  if (!found) return undefined;
  const geo: Geo = { lat: found.lat, lng: found.lng, source: "auto", address: o.shippingAddress, ...(found.approx ? { approx: true } : {}) };
  void setOrderGeo(o.id, geo);
  return geo;
}

type TripActions = { ship: (id: string, shipment: Shipment) => unknown; redeliver: (id: string) => unknown };

// Bắt đầu giao → chuyến Đang giao: đơn Chờ giao chuyển Đang giao (Shop tự giao, như Giao cho vận chuyển ở trang đơn),
// đơn Giao không thành (còn lượt) → Giao lại (Đang giao, số lần giao cộng dồn khi lại giao không được)
export function startTrip(trip: Trip, orders: Order[], { ship, redeliver }: TripActions, carrier: string) {
  const at = now();
  const status = (id: string) => orders.find((o) => o.id === id)?.status;
  // Đơn đã Đang giao (giao ở trang đơn, chưa có chuyến) giữ nguyên, chỉ vào chuyến
  const going = trip.stops.filter((s) => ["ready", "delivery_failed", "shipping"].includes(status(s.orderId) ?? ""));
  going.forEach((s) => {
    if (status(s.orderId) === "ready") ship(s.orderId, { carrierId: "self", carrier, at });
    else if (status(s.orderId) === "delivery_failed") redeliver(s.orderId);
  });
  void save({ ...trip, status: "active" });
  // Chuyến đang giao hiện trên đầu trang — cuộn lên đó (đợi giao diện vẽ chuyến xong)
  setTimeout(() => document.getElementById(`trip-${trip.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  return going.length;
}

// Kết thúc chuyến mà đơn còn Đang giao (chưa Đã giao / Giao không được): trả về Chờ giao, bỏ lượt giao hiện tại (cả phí lượt đó),
// không tính lượt giao hỏng — đơn trở lại danh sách Lập chuyến. BE: POST /admin/orders/:id/unship (chỉ đơn Shop tự giao)
export const unship = (id: string) =>
  patch(
    id,
    (o) => ({
      ...o,
      status: "ready",
      shipment: undefined,
      shippingCost: (o.shippingCost ?? 0) - (o.shipment?.cost ?? 0) || undefined,
      history: [...o.history, { at: now(), kind: "delivery", status: "ready", note: "Chưa giao — kết thúc chuyến, trả về Chờ giao", by: staffName() }],
    }),
    () => orderAction(id, "POST", "unship"),
  );

export function useDeliveryTrips() {
  const { data: trips, loading } = useLocalStore(store);
  return useMemo(() => ({ trips, loading, save, remove }), [trips, loading]);
}
