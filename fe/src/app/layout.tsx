import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { heroBody, heroDisplay } from "@/lib/fonts";
import { OG_BASE, OG_IMAGE, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site";

const cormorant = Cormorant_Garamond({ subsets: ["latin", "vietnamese"], weight: ["400"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin", "vietnamese"], weight: ["400"], variable: "--font-inter", display: "swap" });

const description = SITE_DESCRIPTION;
// metadataBase: link ảnh chia sẻ (Zalo, Facebook) thành tuyệt đối theo SITE_URL. Ảnh chia sẻ mặc định = ảnh hero; trang chi tiết dùng ảnh mẫu nến
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description,
  openGraph: { ...OG_BASE, title: SITE_TITLE, description, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description, images: [OG_IMAGE.url] },
  alternates: { canonical: "/" },
  // Thêm vào màn hình chính trên iPhone: mở toàn màn hình, tên dưới icon (manifest: app/manifest.ts)
  appleWebApp: { capable: true, title: "2510 Candle", statusBarStyle: "default" },
};

// Thanh trạng thái / thanh địa chỉ điện thoại: đỏ thương hiệu, cùng màu dải thông báo (≈ --color-wine)
export const viewport: Viewport = { themeColor: "#660b19" };

// Đánh dấu có JS (CSS ẩn sẵn phần tử có hiệu ứng) + cách người dùng đang thao tác: bấm Tab → data-kbd (hiện vòng focus, globals.css),
// chạm / bấm chuột → bỏ. Trước đây vòng focus hiện cả khi chạm (vd đóng ô tìm kiếm, focus trả về nút → viền trắng quanh nút / logo)
const KBD_SCRIPT = `document.documentElement.classList.add('js');
addEventListener('keydown',function(e){if(e.key==='Tab')document.documentElement.dataset.kbd='1'},true);
addEventListener('pointerdown',function(){delete document.documentElement.dataset.kbd},true);`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${cormorant.variable} ${inter.variable} ${heroDisplay.variable} ${heroBody.variable}`} suppressHydrationWarning>
      <head>
        {/* Đánh dấu có JS trước khi vẽ trang — CSS ẩn sẵn phần tử có hiệu ứng, tránh nháy */}
        <script dangerouslySetInnerHTML={{ __html: KBD_SCRIPT }} />
      </head>
      <body>
        {children}
        {/* Vercel Web Analytics: lượt xem trang, không cookie. Chỉ gửi số liệu khi chạy trên Vercel đã bật Analytics (máy dev chỉ ghi log) */}
        <Analytics />
        {/* Vercel Speed Insights: đo tốc độ thật trên máy khách (Core Web Vitals: LCP, INP, CLS…) theo từng trang. Bật ở Vercel › Speed Insights */}
        <SpeedInsights />
      </body>
    </html>
  );
}
