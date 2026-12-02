// Bài Cẩm nang (blog) từ BE: GET /api/shop/posts (danh sách bài đã đăng, không kèm nội dung), GET /api/shop/posts/<slug> (một bài).
// Lưu đệm 60 giây, tag `posts` — BO đăng / sửa / gỡ / xóa bài thì BE báo làm mới ngay (app/api/revalidate). SHOP_MOCK=1: bài mẫu (lib/posts-mock.ts)
import { cache } from "react";
import { API_URL } from "@/lib/shop";

export const POSTS_TAG = "posts";

export type PostCard = { slug: string; title: string; excerpt?: string; cover?: string; topic: string; pinned: boolean; publishedAt: string; updatedAt: string; readMinutes: number };
export type PostPage = PostCard & { content: string; productIds: string[]; seoTitle?: string; seoDescription?: string };

// Chủ đề (GET /api/shop/post-topics): 3 chủ đề có sẵn + chủ đề chủ shop thêm ở BO. id: mã lưu ở bài; slug: đường dẫn lọc (?chu-de=)
export type PostTopic = { id: string; name: string; slug: string };
// Chủ đề có sẵn (như BE be/src/posts/topics.ts) — dùng khi BE lỗi / BE cũ chưa có danh sách chủ đề
export const DEFAULT_TOPICS: PostTopic[] = [
  { id: "care", name: "Cách dùng nến", slug: "cach-dung-nen" },
  { id: "scent", name: "Chọn mùi hương", slug: "chon-mui" },
  { id: "gift", name: "Quà tặng", slug: "qua-tang" },
];

// Ảnh bìa Cloudinary cắt theo tỉ lệ (vd "4:3"), đúng cỡ, định dạng tốt nhất. Ảnh khác (ảnh có sẵn của web) giữ nguyên
export function coverUrl(src: string, width: number, ratio: string) {
  if (!src.startsWith("https://res.cloudinary.com/") || !src.includes("/image/upload/")) return src;
  return src.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_fill,g_auto,ar_${ratio},w_${width}/`);
}

export const postUrl = (p: Pick<PostCard, "slug">) => `/cam-nang/${encodeURIComponent(p.slug)}`;

// Hàm (không phải hằng): mỗi lần gọi một bộ hẹn giờ 20 giây mới
const opts = () => ({ next: { revalidate: 60, tags: [POSTS_TAG] }, signal: AbortSignal.timeout(20_000) });

// null = BE lỗi / đang khởi động (trang báo thử lại)
export const getPosts = cache(async (): Promise<PostCard[] | null> => {
  if (process.env.SHOP_MOCK === "1") return (await import("@/lib/posts-mock")).mockPosts.map(({ content, productIds, ...card }) => (void content, void productIds, card));
  try {
    const res = await fetch(`${API_URL}/shop/posts`, opts());
    return res.ok ? ((await res.json()) as PostCard[]) : null;
  } catch {
    return null;
  }
});

export const getPostTopics = cache(async (): Promise<PostTopic[]> => {
  if (process.env.SHOP_MOCK === "1") return DEFAULT_TOPICS;
  try {
    const res = await fetch(`${API_URL}/shop/post-topics`, opts());
    return res.ok ? ((await res.json()) as PostTopic[]) : DEFAULT_TOPICS;
  } catch {
    return DEFAULT_TOPICS;
  }
});

// undefined = không có bài (404); null = BE lỗi
export const getPost = cache(async (slug: string): Promise<PostPage | null | undefined> => {
  if (process.env.SHOP_MOCK === "1") return (await import("@/lib/posts-mock")).mockPosts.find((p) => p.slug === slug);
  try {
    const res = await fetch(`${API_URL}/shop/posts/${encodeURIComponent(slug)}`, opts());
    if (res.status === 404) return undefined;
    return res.ok ? ((await res.json()) as PostPage) : null;
  } catch {
    return null;
  }
});

// Ngày đăng kiểu Việt Nam (giờ VN): 02/12/2026
export const postDate = (iso: string) => new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

// Bài liên quan: cùng chủ đề trước, rồi bài mới khác; bỏ bài đang xem
export const relatedPosts = (all: PostCard[], current: PostCard, n = 3) =>
  [...all.filter((p) => p.slug !== current.slug && p.topic === current.topic), ...all.filter((p) => p.slug !== current.slug && p.topic !== current.topic)].slice(0, n);
