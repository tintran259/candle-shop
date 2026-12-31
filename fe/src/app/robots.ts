// robots.txt: cho công cụ tìm kiếm đọc mọi trang, trừ API nội bộ của web và thiệp lời chúc riêng tư (/thiep/<mã>, link sửa); chỉ tới sitemap.xml
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/thiep/", "/loi-chuc/sua/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
