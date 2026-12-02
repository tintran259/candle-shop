// Thẻ bài Cẩm nang: ảnh bìa (rê chuột phóng nhẹ), chủ đề · phút đọc, tiêu đề, đoạn mở đầu (bản lớn), ngày đăng. Liên kết ở tiêu đề phủ cả thẻ.
// featured: bài nổi bật đầu trang — ảnh trái, chữ phải trên máy tính
import Image from "next/image";
import Link from "next/link";
import { blog } from "@/content/blog";
import { cx, Logo } from "@/components/ui/primitives";
import { coverUrl, postDate, postUrl, type PostCard as Post } from "@/lib/posts";

// topic: tên chủ đề của bài (lấy từ danh sách chủ đề — lib/posts.ts getPostTopics)
export function PostCard({ post: p, topic, featured = false, heading: H = "h2" }: { post: Post; topic?: string; featured?: boolean; heading?: "h2" | "h3" }) {
  const cover = p.cover && !p.cover.startsWith("data:") ? p.cover : null;
  return (
    <article className={cx("group relative flex w-full flex-col", featured && "md:grid md:grid-cols-[1.25fr_1fr] md:items-center md:gap-12")}>
      <div className={cx("relative overflow-hidden bg-rule/25", featured ? "aspect-[16/10]" : "aspect-[4/3]")}>
        {cover ? (
          <Image
            src={coverUrl(cover, featured ? 1400 : 800, featured ? "16:10" : "4:3")}
            alt=""
            fill
            sizes={featured ? "(min-width: 768px) 55vw, 100vw" : "(min-width: 768px) 30vw, 100vw"}
            priority={featured}
            unoptimized={cover.startsWith("https://")}
            className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid size-full place-items-center text-copper/30">
            <Logo className="w-1/2" />
          </div>
        )}
      </div>
      <div className={cx("flex flex-col", featured ? "mt-6 md:mt-0" : "mt-5")}>
        <p className="text-[10px] tracking-[0.12em] text-muted uppercase">
          {topic && `${topic} · `}
          {blog.minutes(p.readMinutes)}
        </p>
        <H className={cx("display mt-3 text-wine", featured ? "text-[clamp(30px,3.2vw,44px)] leading-[1.08]" : "text-[24px] leading-[1.15]")}>
          <Link href={postUrl(p)} className="after:absolute after:inset-0 after:content-['']">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
              {p.title}
            </span>
          </Link>
        </H>
        {p.excerpt && <p className={cx("mt-3 text-[13px] leading-6 text-muted", !featured && "line-clamp-3")}>{p.excerpt}</p>}
        <p className="mt-4 text-[11px] text-muted tabular-nums">
          <time dateTime={p.publishedAt}>{postDate(p.publishedAt)}</time>
          {featured && <span className="ml-4 text-wine uppercase tracking-[0.07em]">{blog.read} ↗</span>}
        </p>
      </div>
    </article>
  );
}
