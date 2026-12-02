// sitemap.xml cho công cụ tìm kiếm: trang chủ, trang Sản phẩm, từng mẫu đang bán (GET /shop/products), Cẩm nang + từng bài đã đăng (GET /shop/posts).
// Làm mới mỗi giờ; BE lỗi thì chỉ các trang chính. Trang chủ ghi có "/" cuối — khớp địa chỉ chuẩn (canonical) Search Console đang dùng
import type { MetadataRoute } from "next";
import { getPosts, postUrl } from "@/lib/posts";
import { getShopProducts, productUrl } from "@/lib/shop";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, posts] = await Promise.all([getShopProducts(), getPosts()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/products`, changeFrequency: "daily", priority: 0.9 },
    ...(data?.products ?? []).map((p) => ({ url: `${SITE_URL}${productUrl(p)}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/cam-nang`, changeFrequency: "weekly", priority: 0.8 },
    ...(posts ?? []).map((p) => ({ url: `${SITE_URL}${postUrl(p)}`, lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
