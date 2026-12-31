// Mảnh dùng chung của các mẫu thiệp: tem, dấu bưu điện, con dấu sáp, hũ nến in nổi, ảnh, mép giấy xơ, cỡ chữ theo độ dài tên
import { useId } from "react";
import s from "./paper.module.css";

export { s };

// Tên dài thì chữ nhỏ lại: base px khi tên ≤ chars ký tự
export const fit = (text: string, base: number, chars: number) => Math.round(base * Math.min(1, Math.max(0.42, chars / Math.max(1, text.length))));
const cssUrl = (src: string) => `url("${src.replace(/"/g, "%22")}")`;

// Ảnh khách gửi (data URL hoặc URL Cloudinary) — nền cover, có chữ mô tả cho trình đọc màn hình
export function Pic({ src, className, style }: { src: string; className?: string; style?: React.CSSProperties }) {
  return <div role="img" aria-label="Ảnh kèm lời chúc" className={`${s.photo} ${className ?? ""}`} style={{ backgroundImage: cssUrl(src), ...style }} />;
}

export function Stamp({ style }: { style?: React.CSSProperties }) {
  return (
    <div className={s.stamp} style={style} aria-hidden>
      <div className={s.stampIn}>
        <svg width="34" height="40" viewBox="0 0 34 40" fill="none" stroke="#f3e2cf" strokeWidth="1.3">
          <path d="M17 4c-3 4-3 7 0 9 3-2 3-5 0-9z" />
          <path d="M17 13v4" />
          <path d="M6 17h22l-1 18H7z" />
        </svg>
        2510 ₫
      </div>
    </div>
  );
}

// Dấu bưu điện tròn: chữ chạy quanh vòng + chữ giữa; lines: thêm ba gạch sóng bên phải
export function Postmark({ text, center, color, style, lines }: { text: string; center?: string; color: string; style?: React.CSSProperties; lines?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden className={s.abs} style={{ width: 96, height: 96, opacity: 0.75, overflow: "visible", ...style }} viewBox="0 0 120 120">
      <defs>
        <path id={id} d="M60 60m-42 0a42 42 0 1 1 84 0a42 42 0 1 1-84 0" />
      </defs>
      <g fill="none" stroke={color} strokeWidth="1.6" opacity=".55">
        <circle cx="60" cy="60" r="52" />
        <circle cx="60" cy="60" r="32" />
        {lines && <path d="M112 50h60M112 60h60M112 70h60" />}
      </g>
      <text fontFamily="var(--g-mono)" fontSize="10" fill={color} opacity=".6" letterSpacing="2">
        <textPath href={`#${id}`}>{text}</textPath>
      </text>
      {center && (
        <text x="60" y="64" textAnchor="middle" fontFamily="var(--g-mono)" fontSize="11" fill={color} opacity=".6">
          {center}
        </text>
      )}
    </svg>
  );
}

// Con dấu sáp đỏ in số 2510
export function Seal({ style }: { style?: React.CSSProperties }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden className={s.abs} style={{ width: 92, height: 92, ...style }} viewBox="0 0 100 100">
      <defs>
        <filter id={`w${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="9" />
        </filter>
        <radialGradient id={`g${id}`} cx="40%" cy="35%">
          <stop offset="0" stopColor="#a8323e" />
          <stop offset=".6" stopColor="#7a1a26" />
          <stop offset="1" stopColor="#4f0c15" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="44" fill={`url(#g${id})`} filter={`url(#w${id})`} />
      <circle cx="50" cy="50" r="30" fill="none" stroke="#5a0f19" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="30" fill="none" stroke="#c0505b" strokeWidth="1" transform="translate(-1 -1)" opacity=".6" />
      <text x="50" y="58" textAnchor="middle" fontFamily="var(--g-serif)" fontSize="24" fontWeight="600" fill="#4a0b13">
        2510
      </text>
      <text x="49" y="57" textAnchor="middle" fontFamily="var(--g-serif)" fontSize="24" fontWeight="600" fill="#c0505b" opacity=".45">
        2510
      </text>
    </svg>
  );
}

// Dáng ly 2510 in chìm (không màu)
export function EmbossCup({ size, style, wick = true }: { size: number; style?: React.CSSProperties; wick?: boolean }) {
  return (
    <svg aria-hidden className={s.emboss} style={style} width={size} height={size} viewBox="0 0 120 120">
      <path fill="currentColor" d="M60 6c-7 9-7 16 0 21 7-5 7-12 0-21z" />
      {wick && <rect x="58.5" y="27" width="3" height="12" fill="currentColor" />}
      <path fill="currentColor" d="M8 44c12-6 22 2 34-2s24-5 36 0 22 1 34-3c2 22 1 44-5 62-3 9-10 14-20 14H33c-10 0-17-5-20-14C7 88 6 66 8 44z" />
    </svg>
  );
}

// Mép giấy xơ: đường viền răng cưa nhỏ, cố định theo seed (máy chủ và trình duyệt vẽ giống nhau)
export function deckle(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return ((h >>> 8) % 1000) / 1000;
  };
  const j = () => (rnd() * 0.9).toFixed(2);
  const pts: string[] = [];
  const n = 60;
  for (let i = 0; i <= n; i++) pts.push(`${((i / n) * 100).toFixed(1)}% ${j()}%`);
  for (let i = 0; i <= n; i++) pts.push(`${(100 - +j() * 1.6).toFixed(2)}% ${((i / n) * 100).toFixed(1)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${((i / n) * 100).toFixed(1)}% ${(100 - +j()).toFixed(2)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(+j() * 1.6).toFixed(2)}% ${((i / n) * 100).toFixed(1)}%`);
  return `polygon(${pts.join(",")})`;
}

// Ảnh 2–3: hàng ảnh nhỏ nghiêng nhẹ dưới lời chúc (frame: kiểu viền theo mẫu)
export function MorePhotos({ photos, frame, style }: { photos: string[]; frame: React.CSSProperties; style?: React.CSSProperties }) {
  if (!photos.length) return null;
  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 18, ...style }}>
      {photos.map((p, i) => (
        <Pic key={i} src={p} style={{ width: 120, height: 140, flex: "none", transform: `rotate(${i ? 3 : -3}deg)`, ...frame }} />
      ))}
    </div>
  );
}
