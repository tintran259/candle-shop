// Trang Giao đơn — shop tự giao (docs/pages/delivery.md). Khớp BE: be/src/common/geo-point.ts, be/src/delivery/delivery.module.ts
import type { Order } from "@/lib/orders/types";

// Tọa độ một địa chỉ: tự tìm theo chữ trên OpenStreetMap (auto) hoặc chỉnh tay (manual — BO hiện chưa có chỗ chỉnh, BE vẫn nhận).
// address: chuỗi địa chỉ lúc lấy tọa độ — khác địa chỉ hiện tại nghĩa là đã sửa địa chỉ, tọa độ cũ.
// approx: chỉ tìm được đường / phường, chưa đúng số nhà — thứ tự giao có thể lệch một chút (Google Maps vẫn chỉ đường theo địa chỉ chữ)
export type Geo = { lat: number; lng: number; source: "auto" | "manual"; address?: string; approx?: boolean };

export type Point = { lat: number; lng: number };

// Điểm xuất phát của chuyến: label = "Địa chỉ lấy hàng", "Vị trí hiện tại"…
export type TripStart = Point & { label?: string };

// Một điểm giao theo thứ tự; distance (mét) / duration (giây) = chặng từ điểm trước tới đơn này
export type TripStop = { orderId: string; distance?: number; duration?: number };

// planned = đã lập, active = đang đi giao, done = xong (mọi đơn đã giao / giao không được)
export type TripStatus = "planned" | "active" | "done";

export type Trip = {
  id: string;
  status: TripStatus;
  start: TripStart;
  roundTrip: boolean;
  stops: TripStop[];
  // Tổng quãng đường (mét) / thời gian (giây), gồm chặng quay về nếu có
  distance: number;
  duration: number;
  createdAt: string;
  updatedAt: string;
};

// Ma trận quãng đường (mét) / thời gian (giây) giữa các điểm (OSRM); ô không đo được = null (ước lượng theo đường thẳng)
export type Matrix = { distance: (number | null)[][]; duration: (number | null)[][] };

// Đơn vị vận chuyển "Shop tự giao" (Cài đặt › Đơn vị vận chuyển, id cố định)
export const SELF_CARRIER = "self";

// Đơn lập chuyến được — mọi đơn Shop tự giao sau khi làm xong, chưa xong giao: Chờ giao, Giao không thành còn lượt (hết lượt thì đơn đã tự chuyển Đang hoàn về),
// Đang giao mà không nằm trong chuyến đang chạy (vd bấm Giao cho vận chuyển ở trang đơn). Shop tự giao = đơn vị lúc giao, chưa giao thì đơn vị chọn lúc tạo đơn
export const isSelfDelivery = (o: Order) => (o.shipment?.carrierId ?? o.carrier?.id) === SELF_CARRIER && (o.status === "ready" || o.status === "delivery_failed" || o.status === "shipping");

// Tối đa 25 đơn mỗi chuyến (BE chặn cùng giới hạn)
export const MAX_STOPS = 25;

// Tọa độ còn đúng với địa chỉ hiện tại không (tọa độ cũ không có address thì coi như đúng)
export const geoFresh = (geo: Geo | undefined, address: string): geo is Geo => !!geo && (!geo.address || geo.address.trim() === address.trim());

export const tripStatusLabels: Record<TripStatus, { label: string; color: string }> = {
  planned: { label: "Đã lập", color: "blue" },
  active: { label: "Đang giao", color: "purple" },
  done: { label: "Xong", color: "green" },
};
