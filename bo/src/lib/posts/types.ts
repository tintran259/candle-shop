// Cẩm nang (blog) trên web (docs/pages/blog.md) — cùng dạng với BE (be/src/posts/post-rules.ts). API /api/admin/posts (docs/api.md#cẩm-nang)
import { fold } from "@/lib/search";

// Chủ đề: 3 chủ đề có sẵn (như BE be/src/posts/topics.ts) + chủ đề thêm ở BO (hooks/use-post-topics.ts). id lưu ở bài, slug là đường dẫn lọc trên web
export type PostTopic = { id: string; name: string; slug: string };
export const DEFAULT_TOPICS: PostTopic[] = [
  { id: "care", name: "Cách dùng nến", slug: "cach-dung-nen" },
  { id: "scent", name: "Chọn mùi hương", slug: "chon-mui" },
  { id: "gift", name: "Quà tặng", slug: "qua-tang" },
];
export const TOPIC_NAME_MAX = 40;
export const isDefaultTopic = (id: string) => DEFAULT_TOPICS.some((t) => t.id === id);

export type Post = {
  id: string;
  // Đường dẫn trên web: /cam-nang/<slug>
  slug: string;
  title: string;
  // Đoạn mở đầu (hiện dưới tiêu đề, ở thẻ bài; trống mô tả SEO thì Google dùng đoạn này)
  excerpt?: string;
  cover?: string;
  // Mã chủ đề (PostTopic.id)
  topic: string;
  // Markdown rút gọn (lib/posts/markdown.ts)
  content: string;
  // Mẫu nến gắn kèm cuối bài
  productIds: string[];
  // Bài nổi bật đầu trang Cẩm nang (tối đa một bài)
  pinned: boolean;
  seoTitle?: string;
  seoDescription?: string;
  published: boolean;
  // Lần đăng đầu (giữ khi sửa / gỡ)
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

// Giới hạn — khớp BE
export const LIMITS = { title: 120, slug: 100, excerpt: 300, seoTitle: 60, seoTitleMax: 70, seoDescription: 160, seoDescriptionMax: 170, products: 8 };
// Bài ngắn hơn thì nhắc (Google ưu tiên bài đủ ý)
export const MIN_WORDS = 600;

// Đường dẫn từ tiêu đề: bỏ dấu, chữ thường, gạch nối (như BE slugify)
export const slugify = (s: string) =>
  fold(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LIMITS.slug)
    .replace(/-+$/, "");

// Số chữ + phút đọc (~200 chữ / phút) — như BE readMinutes
export function wordCount(content: string) {
  return content
    .replace(/\[\[san-pham:[^\]]*\]\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\]\([^)]*\)/g, " ")
    .replace(/[#>*_[\]-]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}
export const readMinutes = (content: string) => Math.max(1, Math.round(wordCount(content) / 200));

export const newPost = (): Post => {
  const now = new Date().toISOString();
  return { id: `post-${Date.now().toString(36)}`, slug: "", title: "", topic: "care", content: "", productIds: [], pinned: false, published: false, publishedAt: null, createdAt: now, updatedAt: now };
};

// Địa chỉ web (xem bài trên web): VITE_SITE_URL, mặc định web thật
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://www.2510candle.shop").replace(/\/$/, "");
