// Trang Cẩm nang (/cam-nang): bài nổi bật (bài ghim, không thì bài mới nhất) + lưới bài, lọc chủ đề (?chu-de=), 9 bài / trang (?trang=) —
// lọc / phân trang chạy trên trình duyệt (components/blog/post-browser.tsx).
// Bài từ BE (GET /api/shop/posts, lưu đệm 60 giây, BO đăng bài thì làm mới ngay). BE lỗi thì báo thử lại
import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteShell } from "@/components/site-shell";
import { PostBrowser } from "@/components/blog/post-browser";
import { Container } from "@/components/ui/primitives";
import { blog } from "@/content/blog";
import { getPostTopics, getPosts } from "@/lib/posts";
import { OG_BASE, OG_IMAGE } from "@/lib/site";

export const metadata: Metadata = {
  title: blog.metaTitle,
  description: blog.metaDescription,
  alternates: { canonical: "/cam-nang" },
  openGraph: { ...OG_BASE, title: blog.metaTitle, description: blog.metaDescription, url: "/cam-nang", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: blog.metaTitle, description: blog.metaDescription, images: [OG_IMAGE.url] },
};

export default async function BlogPage() {
  // Dựng ở máy chủ mỗi lượt xem để HTML có sẵn đúng bộ lọc trên URL (PostBrowser đọc useSearchParams); dữ liệu BE lưu đệm 60 giây
  await connection();
  const [posts, topics] = await Promise.all([getPosts(), getPostTopics()]);

  return (
    <SiteShell>
      <section aria-labelledby="blog-title" className="pt-[132px] pb-20 md:pt-[172px] md:pb-28">
        <Container>
          <h1 id="blog-title" data-reveal="fade" className="eyebrow">
            {blog.eyebrow}
          </h1>
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p aria-hidden data-reveal="chars" className="display text-[clamp(52px,6.25vw,90px)] leading-none tracking-[0.1em] text-wine uppercase">
              {blog.title}
            </p>
            <p data-reveal="fade" className="max-w-[420px] text-[14px] leading-6 text-muted md:pb-2 md:text-right">
              {blog.text}
            </p>
          </div>

          {posts === null ? (
            <p className="mt-16 text-[14px] text-ink">{blog.failed}</p>
          ) : !posts.length ? (
            <p className="mt-16 text-[14px] text-ink">{blog.none}</p>
          ) : (
            <PostBrowser posts={posts} topics={topics} />
          )}
        </Container>
      </section>
    </SiteShell>
  );
}
