import type { Point } from "@/lib/delivery/types";

// Đọc tọa độ dán từ Google Maps: "10.7769, 106.7009" hoặc link đầy đủ (…!3d10.77!4d106.70, …@10.77,106.70, …?q=10.77,106.70).
// Link rút gọn (maps.app.goo.gl) không chứa tọa độ. Ngoài Việt Nam → undefined (thường là dán ngược kinh độ / vĩ độ)
export function parseCoords(text: string): Point | undefined {
  const s = text.trim();
  const n = String.raw`(-?\d{1,3}\.\d+)`;
  const m = s.match(new RegExp(`!3d${n}!4d${n}`)) ?? s.match(new RegExp(`[@=]${n},\\s*${n}`)) ?? s.match(new RegExp(`^\\(?${n}\\s*[,;\\s]\\s*${n}\\)?$`));
  if (!m) return undefined;
  const [lat, lng] = [Number(m[1]), Number(m[2])];
  return lat >= 8 && lat <= 23.5 && lng >= 102 && lng <= 110 ? { lat, lng } : undefined;
}
