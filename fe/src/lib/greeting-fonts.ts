// Font riêng của thiệp lời chúc (chỉ các trang /loi-chuc, /thiep tải): viết tay, chữ ký, đánh máy, serif đậm / nghiêng, serif lớn nghiêng.
// Gắn biến vào khung thiệp (greetingFonts), CSS mẫu thiệp dùng var(--g-…)
import { Cormorant_Garamond, Dancing_Script, IBM_Plex_Mono, Noto_Serif_Display, Patrick_Hand } from "next/font/google";

const hand = Patrick_Hand({ subsets: ["latin", "vietnamese"], weight: ["400"], variable: "--g-hand", display: "swap" });
const script = Dancing_Script({ subsets: ["latin", "vietnamese"], weight: ["500"], variable: "--g-script", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin", "vietnamese"], weight: ["400", "500"], variable: "--g-mono", display: "swap" });
const serif = Cormorant_Garamond({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--g-serif", display: "swap" });
const display = Noto_Serif_Display({ subsets: ["latin", "vietnamese"], weight: ["400"], style: ["normal", "italic"], variable: "--g-display", display: "swap" });

export const greetingFonts = [hand.variable, script.variable, mono.variable, serif.variable, display.variable].join(" ");
