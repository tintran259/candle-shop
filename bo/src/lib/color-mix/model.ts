// Dự đoán màu và tìm công thức (docs/pages/color-mix.md#cách-tính).
// Mô hình Kubelka–Munk một hằng số, tính riêng từng kênh RGB tuyến tính:
// - Mỗi màu cơ bản: từ các mẫu đổ thử (bột g, màu g, màu khô) suy ra nồng độ c% và ΔK/S so với mẫu trắng.
//   Giữa các mẫu thì nội suy tuyến tính (đi qua gốc 0), vượt mẫu đậm nhất thì ngoại suy tỷ lệ theo mẫu đó.
// - Hỗn hợp: K/S = K/S(trắng) + Σ ΔK/S của từng màu → đổi lại thành màu.
import { deltaE, hexToLab, hexToLinear, isHex, linearToHex, linearToLab, normHex, type Lab, type Rgb } from "./color";
import type { MixCheck, MixPercents, MixSet, Pigment } from "./types";

const ks = (r: number) => {
  const R = Math.min(0.998, Math.max(0.002, r));
  return ((1 - R) * (1 - R)) / (2 * R);
};
const reflect = (k: number) => {
  const K = Math.max(k, 1e-7);
  return 1 + K - Math.sqrt(K * K + 2 * K);
};

export type CurvePoint = { c: number; k: Rgb };
export type Curves = Record<string, CurvePoint[]>;

const baseKs = (set: MixSet) => hexToLinear(set.base).map(ks) as Rgb;

// Điểm đo của một màu, theo nồng độ tăng dần; mẫu trùng nồng độ thì lấy trung bình
// Màu của bộ Kết hợp so với mẫu trắng của chính bộ chứa nó (p.base)
export function buildCurve(set: MixSet, p: Pigment): CurvePoint[] {
  const b = p.base ? (hexToLinear(p.base).map(ks) as Rgb) : baseKs(set);
  const groups = new Map<number, Rgb[]>();
  for (const s of p.samples) {
    if (!(s.plaster > 0 && s.pigment > 0 && isHex(s.hex))) continue;
    const c = Math.round((s.pigment / s.plaster) * 100 * 10_000) / 10_000;
    const k = hexToLinear(s.hex).map((v, i) => ks(v) - b[i]) as Rgb;
    groups.set(c, [...(groups.get(c) ?? []), k]);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([c, list]) => ({ c, k: [0, 1, 2].map((i) => list.reduce((s, k) => s + k[i], 0) / list.length) as Rgb }));
}

export const buildCurves = (set: MixSet): Curves => Object.fromEntries(set.pigments.map((p) => [p.id, buildCurve(set, p)]));

// Nồng độ đậm nhất đã đo của một màu (0 = chưa có mẫu)
export const maxMeasured = (curve: CurvePoint[] | undefined) => (curve?.length ? curve[curve.length - 1].c : 0);

export function evalCurve(curve: CurvePoint[], c: number): Rgb {
  if (!curve.length || c <= 0) return [0, 0, 0];
  return [0, 1, 2].map((i) => {
    let x0 = 0;
    let y0 = 0;
    for (const p of curve) {
      if (c <= p.c) return y0 + ((p.k[i] - y0) * (c - x0)) / (p.c - x0);
      x0 = p.c;
      y0 = p.k[i];
    }
    const last = curve[curve.length - 1];
    return (last.k[i] * c) / last.c;
  }) as Rgb;
}

function mixLinear(set: MixSet, pct: MixPercents, curves: Curves): Rgb {
  const k = baseKs(set);
  for (const [id, c] of Object.entries(pct)) {
    if (!(c > 0) || !curves[id]) continue;
    const d = evalCurve(curves[id], c);
    for (let i = 0; i < 3; i++) k[i] += d[i];
  }
  return k.map(reflect) as Rgb;
}

export const predictHex = (set: MixSet, pct: MixPercents, curves = buildCurves(set)) => linearToHex(mixLinear(set, pct, curves));

// Màu đại diện của một màu cơ bản (mẫu đầu tiên có mã màu)
export const pigmentSwatch = (p: Pigment) => normHex(p.samples.find((s) => isHex(s.hex))?.hex) ?? "#CCCCCC";

export type MixSolution = { percents: MixPercents; hex: string; deltaE: number; curves: Curves };

// Giới hạn tổng % riêng cho một nhóm màu (Kết hợp: oxit tối đa x%, màu nước tối đa y%)
export type MixLimit = { ids: string[]; max: number };

// Điểm phạt khi tìm công thức (cùng đơn vị ΔE): mỗi % màu, mỗi màu dùng thêm, mỗi % vượt mẫu đậm nhất đã đo.
// Cùng độ giống thì chọn công thức ít màu, gọn; vượt mẫu đã đo chỉ là ngoại suy (thật thường đậm lên chậm hơn) — chỉ dùng khi đáng
export const PENALTY = { total: 0.05, count: 0.12, beyond: 0.5 };

// Dưới mức này coi như không dùng màu đó
const MIN_PERCENT = 0.01;

// Dò lưới thô mọi tổ hợp 2–3 màu (chỉ chấm điểm, chưa tinh chỉnh — rất nhanh), lấy điểm tốt nhất của các tổ hợp đứng đầu làm điểm xuất phát.
// Chỉ xuất phát từ gần 0 thì hay dừng ở công thức kém hơn hẳn (vd hồng #EE3F7A bộ màu nước: ΔE 32 thay vì 14)
const GRID = [0.1, 0.3, 0.6, 1, 1.5, 2, 3];
const GRID_STARTS = 16;
function coarseStarts(n: number, score: (c: number[]) => number, fits: (c: number[]) => boolean): number[][] {
  const top: { c: number[]; f: number }[] = [];
  const scan = (picked: number[]) => {
    let best: { c: number[]; f: number } | undefined;
    const c = Array<number>(n).fill(0);
    const fill = (i: number) => {
      if (i === picked.length) {
        const f = score(c);
        if (!best || f < best.f) best = { c: [...c], f };
        return;
      }
      for (const v of GRID) {
        c[picked[i]] = v;
        if (fits(c)) fill(i + 1);
      }
      c[picked[i]] = 0;
    };
    fill(0);
    if (best) top.push(best);
  };
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) {
      scan([a, b]);
      for (let d = b + 1; d < n; d++) scan([a, b, d]);
    }
  return top
    .sort((x, y) => x.f - y.f)
    .slice(0, GRID_STARTS)
    .map((x) => x.c);
}

// Tìm % từng màu (trong các màu được phép) cho màu gần target nhất, tổng không quá maxTotal % (và từng nhóm không quá giới hạn của nhóm).
// Tìm theo từng tọa độ, bước giảm dần, từ nhiều điểm xuất phát; xong thử bỏ từng màu rồi tìm lại — bỏ được mà điểm tốt hơn thì bỏ.
// Mỗi vòng thử thêm / bớt một màu, và đổi chỗ (thêm màu này, bớt màu kia cùng lượng): tổng đã chạm giới hạn thì chỉ đổi chỗ mới đi tiếp được
// (trước đây kẹt ở đó — xanh #0000FF ra công thức nhiều đỏ, bật thêm màu lại kém hơn)
export function solveMix(set: MixSet, target: string, allowed: string[], maxTotal: number, limits: MixLimit[] = []): MixSolution {
  const curves = buildCurves(set);
  const ids = allowed.filter((id) => curves[id]?.length);
  const groups = limits.map((g) => ({ idx: ids.flatMap((id, j) => (g.ids.includes(id) ? [j] : [])), max: g.max }));
  const fits = (c: number[]) => c.reduce((a, x) => a + x, 0) <= maxTotal + 1e-9 && groups.every((g) => g.idx.reduce((a, j) => a + c[j], 0) <= g.max + 1e-9);
  const cap = (j: number) => Math.min(maxTotal, ...groups.filter((g) => g.idx.includes(j)).map((g) => g.max));
  const goal: Lab = hexToLab(target);
  const b = baseKs(set);
  const n = ids.length;
  const measured = ids.map((id) => maxMeasured(curves[id]));
  const score = (c: number[]) => {
    const k = [...b];
    let total = 0;
    let count = 0;
    let beyond = 0;
    for (let j = 0; j < n; j++) {
      if (c[j] < MIN_PERCENT) continue;
      const d = evalCurve(curves[ids[j]], c[j]);
      for (let i = 0; i < 3; i++) k[i] += d[i];
      total += c[j];
      count++;
      beyond += Math.max(0, c[j] - measured[j]);
    }
    return deltaE(goal, linearToLab(k.map(reflect))) + PENALTY.total * total + PENALTY.count * count + PENALTY.beyond * beyond;
  };
  // fixed: các màu giữ ở 0 (đã bỏ)
  const descend = (start: number[], fixed: Set<number> = new Set()) => {
    let c = start.map((x) => Math.floor(x * 1000 + 1e-6) / 1000);
    let f = score(c);
    // Bước là bội của 0,001 (đúng độ mịn của kết quả) nên công thức trả về chấm điểm y như lúc tìm, không lệch vì làm tròn
    let step = 1.024;
    let improved = false;
    const attempt = (next: number[]) => {
      if (!fits(next)) return;
      const g = score(next);
      if (g >= f - 1e-9) return;
      c = next;
      f = g;
      improved = true;
    };
    while (step > 0.0009) {
      improved = false;
      for (let j = 0; j < n; j++) {
        if (fixed.has(j)) continue;
        for (const s of [step, -step]) attempt(c.map((x, i) => (i === j ? Math.max(0, x + s) : x)));
        for (let k = 0; k < n; k++) {
          if (k === j || c[k] <= 0) continue;
          const moved = Math.min(step, c[k]);
          attempt(c.map((x, i) => (i === j ? x + moved : i === k ? x - moved : x)));
        }
      }
      if (!improved) step /= 2;
    }
    return { c, f };
  };
  const starts: number[][] = [Array(n).fill(0), Array(n).fill(Math.min(0.2, maxTotal / Math.max(n, 1)))];
  for (let j = 0; j < n; j++)
    for (const v of [0.2, 1, 3]) {
      const s = Array(n).fill(0);
      s[j] = Math.min(v, cap(j));
      starts.push(s);
    }
  starts.push(...coarseStarts(n, score, fits));
  let best = { c: Array(n).fill(0) as number[], f: Infinity };
  for (const start of starts) {
    if (!fits(start)) continue;
    const r = descend(start);
    if (r.f < best.f) best = r;
  }
  // Thử bỏ từng màu đang dùng (lặp tới khi không bỏ được nữa)
  const dropped = new Set<number>();
  for (let more = true; more;) {
    more = false;
    for (let j = 0; j < n; j++) {
      if (best.c[j] <= 0 || dropped.has(j)) continue;
      const without = new Set([...dropped, j]);
      const r = descend(
        best.c.map((x, i) => (i === j ? 0 : x)),
        without,
      );
      if (r.f < best.f - 1e-9) {
        best = r;
        dropped.add(j);
        more = true;
      }
    }
  }
  const percents: MixPercents = {};
  ids.forEach((id, j) => {
    // Làm tròn xuống: tổng không vượt giới hạn
    const v = Math.floor(best.c[j] * 1000 + 1e-3) / 1000;
    if (v >= MIN_PERCENT) percents[id] = v;
  });
  const hex = predictHex(set, percents, curves);
  return { percents, hex, deltaE: deltaE(goal, hexToLab(hex)), curves };
}

// Nhớ kết quả theo bộ dữ liệu (cùng đối tượng set = dữ liệu chưa đổi) + thông số: đổi loại / chuyển tab rồi quay lại không tính lại (~20–40 ms mỗi lần)
const solved = new WeakMap<MixSet, Map<string, MixSolution>>();
export function solveMixCached(set: MixSet, target: string, allowed: string[], maxTotal: number, limits: MixLimit[] = []): MixSolution {
  const key = JSON.stringify([target, allowed, maxTotal, limits]);
  let map = solved.get(set);
  if (!map) solved.set(set, (map = new Map()));
  const hit = map.get(key);
  if (hit) return hit;
  const result = solveMix(set, target, allowed, maxTotal, limits);
  if (map.size >= 50) map.delete(map.keys().next().value!);
  map.set(key, result);
  return result;
}

// Màu mục tiêu sáng hơn mẫu trắng: màu chỉ làm tối đi, không đạt được nếu không có bột trắng
export const lighterThanBase = (set: MixSet, target: string) => hexToLab(target)[0] > hexToLab(set.base)[0] + 1;

// So màu thật của mẫu kiểm chứng với màu dự đoán
export function checkResult(set: MixSet, check: MixCheck, curves = buildCurves(set)) {
  if (!(check.plaster > 0) || !isHex(check.hex)) return null;
  const pct: MixPercents = {};
  for (const [id, g] of Object.entries(check.grams)) if (g > 0) pct[id] = (g / check.plaster) * 100;
  const predicted = predictHex(set, pct, curves);
  return { predicted, deltaE: deltaE(hexToLab(predicted), hexToLab(check.hex)) };
}

// Sai số trung bình / lớn nhất của mô hình trên các mẫu kiểm chứng đã đo
export function modelAccuracy(set: MixSet) {
  const curves = buildCurves(set);
  const list = set.checks.map((c) => checkResult(set, c, curves)).filter((r) => r !== null);
  if (!list.length) return null;
  return { count: list.length, mean: list.reduce((s, r) => s + r.deltaE, 0) / list.length, max: Math.max(...list.map((r) => r.deltaE)) };
}
