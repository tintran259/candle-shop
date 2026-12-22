// Khoảng cách / thời gian ước lượng khi không có số đo của OSRM (chế độ dữ liệu local cho e2e, cặp điểm OSRM không tính được):
// đường chim bay × 1,3 (đường phố quanh co), xe máy trung bình 25 km/h trong phố
import type { Matrix, Point } from "@/lib/delivery/types";

const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;
export const ROAD_FACTOR = 1.3;
export const BIKE_MPS = 25_000 / 3600;

// Đường chim bay (mét), công thức haversine
export function haversine(a: Point, b: Point) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const roadDistance = (a: Point, b: Point) => Math.round(haversine(a, b) * ROAD_FACTOR);
export const rideTime = (meters: number) => Math.round(meters / BIKE_MPS);

// Ma trận ước lượng hoàn toàn
export const estimateMatrix = (points: Point[]): Matrix => {
  const distance = points.map((a) => points.map((b) => roadDistance(a, b)));
  return { distance, duration: distance.map((row) => row.map(rideTime)) };
};

// Điền các ô OSRM bỏ trống bằng số ước lượng → ma trận số đầy đủ để tìm thứ tự
export function fillMatrix(points: Point[], m: Matrix) {
  const distance = points.map((a, i) => points.map((b, j) => m.distance[i]?.[j] ?? roadDistance(a, b)));
  const duration = distance.map((row, i) => row.map((d, j) => m.duration[i]?.[j] ?? rideTime(d)));
  return { distance, duration };
}

// "4,2 km", "850 m"
export const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} km`);

// "1 giờ 5 phút", "12 phút"
export function formatDuration(s: number) {
  const min = Math.max(1, Math.round(s / 60));
  const h = Math.floor(min / 60);
  return h ? `${h} giờ${min % 60 ? ` ${min % 60} phút` : ""}` : `${min} phút`;
}
