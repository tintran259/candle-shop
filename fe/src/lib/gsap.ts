"use client";
// Đăng ký plugin GSAP một lần cho cả trang
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

// Chỉ chạy hiệu ứng khi người dùng không bật "giảm chuyển động"
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const MOTION_REDUCE = "(prefers-reduced-motion: reduce)";

export { gsap, ScrollTrigger, SplitText, useGSAP };

// Chữ trồi lên từ dưới mặt nạ (SplitText mask): mặt nạ nới thêm 0,22em trên / dưới (globals.css .split-line-mask, .split-char-mask) để dấu tiếng Việt
// trên chữ in hoa (Ở, Ấ, Ả) và chân chữ (g, y) không bị xén → chữ phải bắt đầu thấp hơn (150% chiều cao) để không ló dấu trước khi chạy
export const RISE = 150;
