// Mã QR kiểu 2510 Candle: chấm tròn, ba mắt định vị đỏ rượu vang, huy hiệu tròn đỏ có ngọn lửa ở giữa (mức sửa lỗi H — che ~5% vẫn quét được).
// Trả về các đường vẽ (đơn vị = ô QR) để web dựng SVG (greeting-result.tsx) và BO vẽ vào PDF thẻ QR (qr-tags-pdf.tsx). Có 2 bản:
// fe/src/lib/qr-art.ts và bo/src/lib/greetings/qr-art.ts — sửa cả hai
import QRCode from "qrcode";

export const QR_COLORS = { dark: "#2b241e", eye: "#660b19", badge: "#660b19", flame: "#f7efe2", core: "#e9a23b", light: "#ffffff" };
// Ngọn lửa trong khung 24 × 24: lưỡi lửa ngoài + lõi
const FLAME = "M12 1.6c.7 3.3-1.1 5.2-3 7.2C7.1 10.8 5.4 13 5.4 16a6.6 6.6 0 0 0 13.2 0c0-2.7-1.2-4.6-2.7-6.2-.3 1.7-1.1 2.7-2.3 3.3.5-3.9-.5-8.5-1.6-11.5z";
const CORE = "M12 12.6c-1.7 1.7-2.7 3-2.7 4.5a2.7 2.7 0 0 0 5.4 0c0-1.5-1-2.8-2.7-4.5z";

// Hình chữ nhật bo góc / hình tròn (đường kín)
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const dot = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

export type QrArt = {
  size: number; // cạnh cả mã gồm lề, tính bằng ô
  dots: string; // chấm dữ liệu tròn (màu dark)
  eyes: string; // ba mắt định vị (màu eye, fill-rule evenodd)
  logo: { cx: number; cy: number; r: number; flame: string; core: string; scale: number }; // huy hiệu tròn giữa mã + ngọn lửa trong khung 24
};

export function qrArt(text: string, quiet = 2): QrArt {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = modules.size;
  const size = n + quiet * 2;
  // Vùng logo tròn ở giữa: đường kính ~22% cạnh mã (+ viền trắng), bỏ chấm có tâm nằm trong
  const hole = Math.round(n * 0.22) | 1;
  const c0 = quiet + n / 2;
  const clear = hole / 2 + 0.7;
  const inEye = (r: number, c: number) => (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
  const dots: string[] = [];
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const x = c + quiet + 0.5;
      const y = r + quiet + 0.5;
      if (modules.get(r, c) && !inEye(r, c) && (x - c0) ** 2 + (y - c0) ** 2 >= clear ** 2) dots.push(dot(x, y, 0.45));
    }
  // Mắt: viền bo 1 ô, tròng gần tròn. Đừng bo viền tròn hơn: từ 1,4 ô bộ giải mã OpenCV không nhận ra mắt (docs/pages/greetings.md#mã-qr)
  const eyes = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ].map(([r, c]) => rr(c + quiet, r + quiet, 7, 7, 1) + rr(c + quiet + 1, r + quiet + 1, 5, 5, 0.6) + rr(c + quiet + 2, r + quiet + 2, 3, 3, 1.2));
  const badge = hole / 2 + 0.2;
  return { size, dots: dots.join(""), eyes: eyes.join(""), logo: { cx: c0, cy: c0, r: badge, flame: FLAME, core: CORE, scale: (badge * 1.45) / 24 } };
}

// SVG hoàn chỉnh: nền trắng bo góc, chấm, mắt, huy hiệu lửa
export function qrSvg(text: string) {
  const { size, dots, eyes, logo } = qrArt(text);
  const k = logo.scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${size * 0.07}" fill="${QR_COLORS.light}"/><path d="${dots}" fill="${QR_COLORS.dark}"/><path d="${eyes}" fill="${QR_COLORS.eye}" fill-rule="evenodd"/><circle cx="${logo.cx}" cy="${logo.cy}" r="${logo.r}" fill="${QR_COLORS.badge}"/><g transform="translate(${logo.cx - 12 * k} ${logo.cy - 12.4 * k}) scale(${k})"><path d="${logo.flame}" fill="${QR_COLORS.flame}"/><path d="${logo.core}" fill="${QR_COLORS.core}"/></g></svg>`;
}
