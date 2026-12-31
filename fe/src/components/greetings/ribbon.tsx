// Ruy băng satin buộc ngoài bìa thiệp (trang người nhận /thiep/<mã>), vẽ trong khung 390 × 800 của bìa nên phóng to theo Stage.
// Dây dọc + dây ngang gặp nhau ở góc dưới trái (tránh chữ / con dấu giữa bìa), nơ ở chỗ gặp. opening: nơ bung rơi xuống, bốn đoạn dây tuột ra bốn phía
import fx from "./ribbon.module.css";

const X = 62; // dây dọc
const Y = 652; // dây ngang
const W = 26; // bề rộng dây

export function Ribbon({ opening }: { opening: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 390 800" className={`${fx.ribbon} ${opening ? fx.opening : ""}`}>
      <defs>
        <linearGradient id="rb-v" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#4f0611" />
          <stop offset=".35" stopColor="#9d1a2e" />
          <stop offset=".5" stopColor="#c8364a" />
          <stop offset=".65" stopColor="#9d1a2e" />
          <stop offset="1" stopColor="#4f0611" />
        </linearGradient>
        <linearGradient id="rb-h" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4f0611" />
          <stop offset=".35" stopColor="#9d1a2e" />
          <stop offset=".5" stopColor="#c8364a" />
          <stop offset=".65" stopColor="#9d1a2e" />
          <stop offset="1" stopColor="#4f0611" />
        </linearGradient>
        <radialGradient id="rb-loop" cx=".55" cy=".4" r=".7">
          <stop offset="0" stopColor="#d24357" />
          <stop offset=".55" stopColor="#9a172b" />
          <stop offset="1" stopColor="#560713" />
        </radialGradient>
        <filter id="rb-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#1a0306" floodOpacity=".35" />
        </filter>
      </defs>

      <g filter="url(#rb-shadow)">
        <rect className={`${fx.piece} ${fx.up}`} x={X - W / 2} y={-10} width={W} height={Y + 10} fill="url(#rb-v)" />
        <rect className={`${fx.piece} ${fx.down}`} x={X - W / 2} y={Y} width={W} height={800 - Y + 10} fill="url(#rb-v)" />
        <rect className={`${fx.piece} ${fx.left}`} x={-10} y={Y - W / 2} width={X + 10} height={W} fill="url(#rb-h)" />
        <rect className={`${fx.piece} ${fx.right}`} x={X} y={Y - W / 2} width={400 - X} height={W} fill="url(#rb-h)" />

        <g transform={`translate(${X} ${Y})`}>
          <g className={fx.bow}>
            <path d="M-3 6 L-30 70 L-19 63 L-12 76 L6 10 Z" fill="url(#rb-v)" />
            <path d="M3 6 L28 72 L17 65 L10 78 L-5 10 Z" fill="url(#rb-v)" />
            <path d="M0 0 C-16 -34 -66 -38 -62 -6 C-59 18 -24 14 0 0 Z" fill="url(#rb-loop)" />
            <path d="M0 0 C16 -34 66 -38 62 -6 C59 18 24 14 0 0 Z" fill="url(#rb-loop)" />
            <path d="M-4 -2 C-16 -22 -48 -26 -48 -8" fill="none" stroke="#3d040c" strokeOpacity=".35" strokeWidth="2" />
            <path d="M4 -2 C16 -22 48 -26 48 -8" fill="none" stroke="#3d040c" strokeOpacity=".35" strokeWidth="2" />
            <rect x="-10" y="-11" width="20" height="22" rx="6" fill="url(#rb-v)" />
            <path d="M-6 -7 h12" stroke="#e8667a" strokeOpacity=".6" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}
