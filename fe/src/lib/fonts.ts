// Hai font của hero + thanh điều hướng (biến gắn vào <html> ở app/layout.tsx): chữ lớn Noto Serif Display, chữ thường Hanken Grotesk
import { Hanken_Grotesk, Noto_Serif_Display } from "next/font/google";

export const heroDisplay = Noto_Serif_Display({ subsets: ["latin", "vietnamese"], weight: ["400"], variable: "--font-hero-display", display: "swap" });
export const heroBody = Hanken_Grotesk({ subsets: ["latin", "vietnamese"], weight: ["400", "500"], variable: "--font-hero-body", display: "swap" });
