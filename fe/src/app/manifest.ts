import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION } from "@/lib/site";

// PWA: thêm web vào màn hình chính điện thoại (docs/pwa.md). Không có service worker — luôn tải bản mới nhất.
// Icon: nền đỏ thương hiệu #660b19 (= --color-wine) + chữ "2510" trắng, tạo từ logo trắng 1600px — public/pwa, app/icon.png, app/favicon.ico; iPhone dùng app/apple-icon.png
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "2510 Candle — Nến thơm thủ công",
    short_name: "2510 Candle",
    description: SITE_DESCRIPTION,
    lang: "vi",
    start_url: "/",
    scope: "/",
    display: "standalone",
    // Màn hình mở app (Android): nền đỏ, cùng màu icon
    background_color: "#660b19",
    // Thanh trạng thái khi mở app: đỏ, cùng dải thông báo đầu trang
    theme_color: "#660b19",
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
