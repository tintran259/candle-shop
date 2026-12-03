// sitemap.xml cho công cụ tìm kiếm: trang chủ, trang Sản phẩm, từng mẫu đang bán (GET /shop/products), Cẩm nang + từng bài đã đăng (GET /shop/posts).
// Dựng mỗi lượt đọc (connection()): bản lưu sẵn làm mới mỗi giờ (revalidate) không tự làm mới trên Vercel — 03/12/2026 sau 22 giờ vẫn còn bài đã xóa,
// thiếu bài mới. Dữ liệu BE vẫn lưu đệm 60 giây (bài viết: BO đăng / gỡ thì làm mới ngay). BE lỗi thì chỉ các trang chính.
// Trang chủ ghi có "/" cuối — khớp địa chỉ chuẩn (canonical) Search Console đang dùng
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getPosts, postUrl } from "@/lib/posts";
import { getShopProducts, productUrl } from "@/lib/shop";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [data, posts] = await Promise.all([getShopProducts(), getPosts()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/products`, changeFrequency: "daily", priority: 0.9 },
    ...(data?.products ?? []).map((p) => ({ url: `${SITE_URL}${productUrl(p)}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/cam-nang`, changeFrequency: "weekly", priority: 0.8 },
    ...(posts ?? []).map((p) => ({ url: `${SITE_URL}${postUrl(p)}`, lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
