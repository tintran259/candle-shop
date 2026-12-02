// Quy tắc bài viết Cẩm nang (docs/pages/blog.md): chủ đề, giới hạn, đường dẫn, số phút đọc
import type { Post } from '../generated/prisma/client.js';

// Chủ đề cố định (BO lib/posts/types.ts, web lib/posts.ts dùng cùng mã)
export const TOPICS = ['care', 'scent', 'gift', 'studio'] as const;
export type Topic = (typeof TOPICS)[number];

export const LIMITS = { title: 120, slug: 100, excerpt: 300, content: 3_000_000, seoTitle: 70, seoDescription: 170, products: 8 } as const;

// Đường dẫn bài: chữ thường không dấu, số, gạch nối
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Số phút đọc: ~200 chữ / phút, ít nhất 1 (bỏ cú pháp Markdown, link ảnh, thẻ sản phẩm)
export function readMinutes(content: string) {
  const text = content
    .replace(/\[\[san-pham:[^\]]*\]\]/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\]\([^)]*\)/g, ' ')
    .replace(/[#>*_[\]-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

const opt = <T>(v: T | null) => v ?? undefined;

// Bài đầy đủ (BO)
export const toAdmin = (p: Post) => ({
  id: p.id,
  slug: p.slug,
  title: p.title,
  excerpt: opt(p.excerpt),
  cover: opt(p.cover),
  topic: p.topic as Topic,
  content: p.content,
  productIds: p.productIds,
  pinned: p.pinned,
  seoTitle: opt(p.seoTitle),
  seoDescription: opt(p.seoDescription),
  published: p.published,
  publishedAt: p.publishedAt?.toISOString() ?? null,
  createdAt: p.createdAt.toISOString(),
  updatedAt: p.updatedAt.toISOString(),
});

// Thẻ bài ở danh sách web (không kèm nội dung)
export const toCard = (p: Post) => ({
  slug: p.slug,
  title: p.title,
  excerpt: opt(p.excerpt),
  cover: opt(p.cover),
  topic: p.topic as Topic,
  pinned: p.pinned,
  publishedAt: (p.publishedAt ?? p.createdAt).toISOString(),
  updatedAt: p.updatedAt.toISOString(),
  readMinutes: readMinutes(p.content),
});

// Trang bài trên web
export const toPage = (p: Post) => ({ ...toCard(p), content: p.content, productIds: p.productIds, seoTitle: opt(p.seoTitle), seoDescription: opt(p.seoDescription) });
