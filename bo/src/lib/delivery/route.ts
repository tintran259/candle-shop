// Tìm thứ tự giao có tổng quãng đường ngắn nhất (docs/pages/delivery.md#cách-tính-lộ-trình).
// Điểm 0 = điểm xuất phát, 1..n = các đơn. Ma trận có thể không đối xứng (đường một chiều).
// - ≤ 12 đơn: quy hoạch động trên tập con (Held–Karp) → chắc chắn ngắn nhất
// - nhiều hơn: đi tới đơn gần nhất, rồi cải thiện bằng 2-opt (đảo đoạn) + dời từng đơn sang chỗ khác tới khi không ngắn hơn được
export const EXACT_LIMIT = 12;

type Grid = number[][];

// Tổng quãng đường của một thứ tự (chỉ số điểm 1..n), có / không quay về điểm 0
export function pathCost(d: Grid, order: number[], roundTrip: boolean) {
  let cost = 0;
  let at = 0;
  for (const i of order) {
    cost += d[at][i];
    at = i;
  }
  return roundTrip && order.length ? cost + d[at][0] : cost;
}

function exact(d: Grid, n: number, roundTrip: boolean): number[] {
  const full = (1 << n) - 1;
  // best[mask * n + j]: ngắn nhất đi qua tập mask, đang đứng ở đơn j (0-based)
  const best = new Float64Array((full + 1) * n).fill(Infinity);
  const prev = new Int8Array((full + 1) * n).fill(-1);
  for (let j = 0; j < n; j++) best[(1 << j) * n + j] = d[0][j + 1];
  for (let mask = 1; mask <= full; mask++)
    for (let j = 0; j < n; j++) {
      const here = best[mask * n + j];
      if (!(mask & (1 << j)) || here === Infinity) continue;
      for (let k = 0; k < n; k++) {
        if (mask & (1 << k)) continue;
        const next = mask | (1 << k);
        const cost = here + d[j + 1][k + 1];
        if (cost < best[next * n + k]) {
          best[next * n + k] = cost;
          prev[next * n + k] = j;
        }
      }
    }
  let end = 0;
  let min = Infinity;
  for (let j = 0; j < n; j++) {
    const cost = best[full * n + j] + (roundTrip ? d[j + 1][0] : 0);
    if (cost < min) [min, end] = [cost, j];
  }
  const order: number[] = [];
  for (let mask = full, j = end; j >= 0;) {
    order.unshift(j + 1);
    const p = prev[mask * n + j];
    mask &= ~(1 << j);
    j = p;
  }
  return order;
}

function heuristic(d: Grid, n: number, roundTrip: boolean): number[] {
  const left = new Set(Array.from({ length: n }, (_, i) => i + 1));
  let order: number[] = [];
  for (let at = 0; left.size;) {
    let pick = -1;
    for (const i of left) if (pick < 0 || d[at][i] < d[at][pick]) pick = i;
    order.push(pick);
    left.delete(pick);
    at = pick;
  }
  let cost = pathCost(d, order, roundTrip);
  for (let improved = true; improved;) {
    improved = false;
    // 2-opt: đảo đoạn i..k
    for (let i = 0; i < n - 1; i++)
      for (let k = i + 1; k < n; k++) {
        const next = [...order.slice(0, i), ...order.slice(i, k + 1).reverse(), ...order.slice(k + 1)];
        const c = pathCost(d, next, roundTrip);
        if (c < cost - 1e-9) [order, cost, improved] = [next, c, true];
      }
    // Dời một đơn sang vị trí khác
    for (let i = 0; i < n; i++)
      for (let k = 0; k < n; k++) {
        if (i === k) continue;
        const rest = order.filter((_, x) => x !== i);
        const next = [...rest.slice(0, k), order[i], ...rest.slice(k)];
        const c = pathCost(d, next, roundTrip);
        if (c < cost - 1e-9) [order, cost, improved] = [next, c, true];
      }
  }
  return order;
}

// Thứ tự giao tốt nhất: trả chỉ số điểm (1..n) theo thứ tự đi
export function bestOrder(d: Grid, roundTrip: boolean): number[] {
  const n = d.length - 1;
  if (n <= 0) return [];
  if (n === 1) return [1];
  return n <= EXACT_LIMIT ? exact(d, n, roundTrip) : heuristic(d, n, roundTrip);
}

// Từng chặng theo thứ tự (điểm trước → đơn), chặng quay về (nếu có), tổng
export function legs(m: { distance: Grid; duration: Grid }, order: number[], roundTrip: boolean) {
  let at = 0;
  const stops = order.map((i) => {
    const leg = { point: i, distance: m.distance[at][i], duration: m.duration[at][i] };
    at = i;
    return leg;
  });
  const back = roundTrip && order.length ? { distance: m.distance[at][0], duration: m.duration[at][0] } : undefined;
  const sum = (k: "distance" | "duration") => stops.reduce((s, l) => s + l[k], 0) + (back?.[k] ?? 0);
  return { stops, back, distance: sum("distance"), duration: sum("duration") };
}
