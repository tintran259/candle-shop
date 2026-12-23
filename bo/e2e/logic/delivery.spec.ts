// Giao đơn (docs/pages/delivery.md#cách-tính-lộ-trình): thứ tự giao ngắn nhất (chính xác ≤ 12 đơn, gần đúng khi nhiều hơn), có / không quay về,
// ước lượng quãng đường khi thiếu số đo, lọc đơn Shop tự giao, tọa độ cũ khi đã sửa địa chỉ, link Google Maps theo địa chỉ
import { expect, test } from "@playwright/test";
import { estimateMatrix, fillMatrix, formatDistance, formatDuration, haversine } from "@/lib/delivery/distance";
import { directionsTo, telLink } from "@/lib/delivery/links";
import { bestOrder, EXACT_LIMIT, legs, pathCost } from "@/lib/delivery/route";
import { geoFresh, isSelfDelivery, type Point } from "@/lib/delivery/types";
import type { Order } from "@/lib/orders/types";

// Mọi hoán vị — đối chiếu với bộ tìm chính xác
function bruteForce(d: number[][], roundTrip: boolean) {
  const n = d.length - 1;
  let best = Infinity;
  const go = (path: number[], left: number[]) => {
    if (!left.length) return void (best = Math.min(best, pathCost(d, path, roundTrip)));
    left.forEach((x, i) => go([...path, x], [...left.slice(0, i), ...left.slice(i + 1)]));
  };
  go(
    [],
    Array.from({ length: n }, (_, i) => i + 1),
  );
  return best;
}

// Số giả ngẫu nhiên cố định (để test lặp lại được)
const rng = (seed: number) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0), seed / 2 ** 32);
const randomPoints = (n: number, seed: number): Point[] => {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ lat: 10.72 + r() * 0.13, lng: 106.62 + r() * 0.16 }));
};

test("Thẳng hàng: đi lần lượt từ gần tới xa; quay về thì vẫn tổng ngắn nhất", () => {
  // Xuất phát ở 0, các đơn ở 3, 1, 2 km trên một đường thẳng
  const pos = [0, 3, 1, 2];
  const d = pos.map((a) => pos.map((b) => Math.abs(a - b) * 1000));
  expect(bestOrder(d, false)).toEqual([2, 3, 1]);
  expect(pathCost(d, bestOrder(d, false), false)).toBe(3000);
  expect(pathCost(d, bestOrder(d, true), true)).toBe(6000);
});

test("Đường một chiều (ma trận không đối xứng) được tính đúng chiều", () => {
  // 0→1 gần nhưng 1→2 rất xa; 0→2→1 ngắn hơn
  const d = [
    [0, 1, 5],
    [9, 0, 100],
    [9, 1, 0],
  ];
  expect(bestOrder(d, false)).toEqual([2, 1]);
});

test(`≤ ${EXACT_LIMIT} đơn: luôn bằng kết quả thử mọi thứ tự`, () => {
  for (let seed = 1; seed <= 12; seed++) {
    const n = 2 + (seed % 7);
    const d = estimateMatrix(randomPoints(n + 1, seed)).distance;
    for (const round of [false, true]) {
      const order = bestOrder(d, round);
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      expect(pathCost(d, order, round)).toBe(bruteForce(d, round));
    }
  }
});

test("Nhiều đơn (25): đủ mọi đơn, ngắn hơn hẳn thứ tự tạo đơn, chạy nhanh", () => {
  const d = estimateMatrix(randomPoints(26, 99)).distance;
  const started = Date.now();
  const order = bestOrder(d, false);
  expect(Date.now() - started).toBeLessThan(2000);
  expect(new Set(order).size).toBe(25);
  const naive = pathCost(
    d,
    Array.from({ length: 25 }, (_, i) => i + 1),
    false,
  );
  expect(pathCost(d, order, false)).toBeLessThan(naive * 0.6);
  // 12 đơn: chính xác vẫn nhanh
  const t = Date.now();
  bestOrder(estimateMatrix(randomPoints(13, 5)).distance, true);
  expect(Date.now() - t).toBeLessThan(2000);
});

test("Chặng: từng đơn tính từ điểm trước, chặng quay về, tổng gồm cả quay về", () => {
  const m = {
    distance: [
      [0, 100, 300],
      [100, 0, 200],
      [300, 200, 0],
    ],
    duration: [
      [0, 10, 30],
      [10, 0, 20],
      [30, 20, 0],
    ],
  };
  const r = legs(m, [1, 2], true);
  expect(r.stops).toEqual([
    { point: 1, distance: 100, duration: 10 },
    { point: 2, distance: 200, duration: 20 },
  ]);
  expect(r.back).toEqual({ distance: 300, duration: 30 });
  expect([r.distance, r.duration]).toEqual([600, 60]);
  expect(legs(m, [1, 2], false).back).toBeUndefined();
});

test("Ước lượng: đường chim bay × 1,3, xe máy 25 km/h; ô OSRM bỏ trống được điền", () => {
  // Bến Thành → Hiệp Bình ~ 9 km chim bay
  const a = { lat: 10.7725, lng: 106.698 };
  const b = { lat: 10.8411, lng: 106.7222 };
  expect(Math.round(haversine(a, b) / 100)).toBe(81);
  const filled = fillMatrix([a, b], {
    distance: [
      [0, null],
      [5000, 0],
    ],
    duration: [
      [0, null],
      [null, 0],
    ],
  });
  expect(filled.distance[1][0]).toBe(5000);
  expect(filled.distance[0][1]).toBe(Math.round(haversine(a, b) * 1.3));
  expect(filled.duration[1][0]).toBe(720);
  expect(formatDistance(850)).toBe("850 m");
  expect(formatDistance(4230)).toBe("4,2 km");
  expect(formatDuration(65 * 60)).toBe("1 giờ 5 phút");
  expect(formatDuration(20)).toBe("1 phút");
});

test("Đơn lập chuyến được: Shop tự giao + Chờ giao / Đang giao (ngoài chuyến) / Giao không thành còn lượt; tọa độ cũ khi đã sửa địa chỉ", () => {
  const o = (status: Order["status"], carrier?: string) => ({ status, carrier: carrier ? { id: carrier, name: carrier } : undefined }) as Order;
  expect(isSelfDelivery(o("ready", "self"))).toBe(true);
  expect(isSelfDelivery(o("ready", "spx"))).toBe(false);
  expect(isSelfDelivery(o("ready"))).toBe(false);
  expect(isSelfDelivery(o("shipping", "self"))).toBe(true);
  expect(isSelfDelivery(o("shipping", "ghn"))).toBe(false);
  expect(isSelfDelivery(o("delivery_failed", "self"))).toBe(true);
  expect(isSelfDelivery(o("delivery_failed", "ghn"))).toBe(false);
  expect(isSelfDelivery(o("returning", "self"))).toBe(false);
  const geo = { lat: 10.77, lng: 106.7, source: "goong" as const, address: "12 Lê Lợi" };
  expect(geoFresh(geo, " 12 Lê Lợi ")).toBe(true);
  expect(geoFresh(geo, "99 Lê Lợi")).toBe(false);
  expect(geoFresh({ ...geo, address: undefined }, "bất kỳ")).toBe(true);
  expect(geoFresh(undefined, "12 Lê Lợi")).toBe(false);
});

test("Link Google Maps: chỉ đường xe máy tới địa chỉ chữ của đơn; gọi điện bỏ dấu cách", () => {
  const url = new URL(directionsTo(" 33/5 Hoàng Diệu 2, Phường Linh Xuân, Thành phố Hồ Chí Minh "));
  expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
  expect(url.searchParams.get("api")).toBe("1");
  expect(url.searchParams.get("travelmode")).toBe("two-wheeler");
  expect(url.searchParams.get("destination")).toBe("33/5 Hoàng Diệu 2, Phường Linh Xuân, Thành phố Hồ Chí Minh");
  expect(url.searchParams.has("origin")).toBe(false);
  expect(telLink("0944 889.900")).toBe("tel:0944889900");
});
