// Gọi BE /api/admin/geo (BE gọi OpenStreetMap: Nominatim tìm vị trí, OSRM đo đường — giữ giới hạn 1 lượt / giây chung) — docs/api.md#giao-đơn.
// Chế độ dữ liệu local (e2e): không gọi mạng — tọa độ giả cố định theo chữ địa chỉ quanh TP.HCM, quãng đường ước lượng
import { api, ApiError } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { estimateMatrix } from "@/lib/delivery/distance";
import type { Matrix, Point } from "@/lib/delivery/types";

// Băm chữ → số 0..1 (giả lập tọa độ ổn định cho cùng một địa chỉ)
const hash = (text: string, seed: number) => {
  let h = seed;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761);
  return ((h >>> 0) % 10_000) / 10_000;
};

export const mockGeocode = (address: string): Point => ({ lat: +(10.72 + hash(address, 7) * 0.13).toFixed(6), lng: +(106.62 + hash(address, 13) * 0.16).toFixed(6) });

// Địa chỉ → tọa độ; approx = chỉ tìm được đường / phường (chưa đúng số nhà). Không tìm thấy → undefined
export type Found = Point & { formatted?: string; approx?: boolean };
export async function geocode(address: string): Promise<Found | undefined> {
  if (!REMOTE) return mockGeocode(address);
  try {
    return await api<Found>("POST", "/admin/geo/geocode", { address });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined;
    throw e;
  }
}

// Ma trận gần nhất theo danh sách điểm — đổi Quay về / lập lại cùng các đơn thì không gọi OSRM lần nữa
const matrices = new Map<string, Promise<Matrix>>();
export function matrix(points: Point[]): Promise<Matrix> {
  if (!REMOTE) return Promise.resolve(estimateMatrix(points));
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|");
  let found = matrices.get(key);
  if (!found) {
    found = api<Matrix>("POST", "/admin/geo/matrix", { points: points.map(({ lat, lng }) => ({ lat, lng })) });
    found.catch(() => matrices.delete(key));
    if (matrices.size > 20) matrices.clear();
    matrices.set(key, found);
  }
  return found;
}

// Vị trí hiện tại của máy (điểm xuất phát "Vị trí hiện tại")
export const currentPosition = () =>
  new Promise<Point>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Trình duyệt không hỗ trợ định vị."));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      (e) => reject(new Error(e.code === e.PERMISSION_DENIED ? "Chưa cho phép định vị — bật quyền vị trí cho trang này." : "Không lấy được vị trí hiện tại.")),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });
