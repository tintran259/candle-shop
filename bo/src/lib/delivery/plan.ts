// Lập chuyến giao (docs/pages/delivery.md): lọc đơn shop tự giao đang Chờ giao, đo quãng đường giữa các điểm, tìm thứ tự ngắn nhất
import { fillMatrix } from "@/lib/delivery/distance";
import { matrix } from "@/lib/delivery/geo";
import { bestOrder, legs } from "@/lib/delivery/route";
import type { Point, Trip, TripStart } from "@/lib/delivery/types";

export type Plan = Omit<Trip, "id" | "status" | "createdAt" | "updatedAt"> & { back?: { distance: number; duration: number } };

// stops: các đơn đã có tọa độ; trả chuyến theo thứ tự giao kèm quãng đường / thời gian từng chặng
export async function planTrip(start: TripStart, stops: (Point & { orderId: string })[], roundTrip: boolean): Promise<Plan> {
  const points: Point[] = [start, ...stops];
  const m = fillMatrix(points, await matrix(points));
  const order = bestOrder(m.distance, roundTrip);
  const route = legs(m, order, roundTrip);
  return {
    start,
    roundTrip,
    stops: route.stops.map((l) => ({ orderId: stops[l.point - 1].orderId, distance: l.distance, duration: l.duration })),
    back: route.back,
    distance: route.distance,
    duration: route.duration,
  };
}

// Mã chuyến theo giờ tạo
export const newTripId = () => `trip-${Date.now().toString(36)}`;
