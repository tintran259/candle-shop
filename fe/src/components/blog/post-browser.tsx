"use client";
// Danh sách bài Cẩm nang có lọc chủ đề (?chu-de=) + phân trang (?trang=) chạy ngay trên trình duyệt — như trang Sản phẩm (use-list-params.ts):
// bấm chủ đề / trang chỉ đổi URL (history.replaceState), không gọi lại máy chủ → đổi tức thì, không trắng trang chờ.
// Bài nổi bật (ghim / mới nhất) chỉ ở trang đầu khi xem Tất cả. Thẻ bài hiện so le mỗi lần đổi (không dùng data-reveal: MotionRoot chỉ quét lúc mở trang)
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { PostCard } from "@/components/blog/post-card";
import { cx } from "@/components/ui/primitives";
import { blog } from "@/content/blog";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import type { PostCard as Post, PostTopic } from "@/lib/posts";

const PER_PAGE = 9;
const chip = "inline-flex min-h-9 items-center border px-4 text-[10px] tracking-[0.12em] uppercase transition-colors";

const href = (topic?: PostTopic, page = 1) => {
  const q = new URLSearchParams();
  if (topic) q.set("chu-de", topic.slug);
  if (page > 1) q.set("trang", String(page));
  const s = q.toString();
  return s ? `/cam-nang?${s}` : "/cam-nang";
};

export function PostBrowser({ posts, topics }: { posts: Post[]; topics: PostTopic[] }) {
  const params = useSearchParams();
  const topic = topics.find((t) => t.slug === params.get("chu-de"));
  const names = new Map(topics.map((t) => [t.id, t.name]));
  const want = Math.max(1, Math.floor(Number(params.get("trang"))) || 1);
  const list = useRef<HTMLDivElement>(null);
  const toolbar = useRef<HTMLElement>(null);

  const shown = posts.filter((p) => !topic || p.topic === topic.id);
  // Xem Tất cả: bài nổi bật luôn tách khỏi lưới (mọi trang chia cùng một danh sách, không lặp bài), chỉ hiện cỡ lớn ở trang 1
  const featured = !topic ? shown[0] : undefined;
  const rest = featured ? shown.slice(1) : shown;
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const page = Math.min(pages, want);
  const items = rest.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const used = new Set(posts.map((p) => p.topic));

  // Đổi URL tại chỗ (useSearchParams tự cập nhật); giữ href thật trên thẻ <a> cho Google / mở tab mới
  const go = (e: React.MouseEvent<HTMLAnchorElement>, url: string, scroll = false) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.history.replaceState(null, "", url);
    if (scroll) toolbar.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };

  useGSAP(
    () => {
      const cards = list.current?.querySelectorAll("[data-card]");
      if (!cards?.length) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        // fromTo: bấm đổi liên tục thì hiệu ứng chạy chồng — đích luôn là hiện rõ
        gsap.fromTo(cards, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07, ease: "power3.out", overwrite: true });
      });
    },
    { dependencies: [topic?.id, page], scope: list },
  );

  return (
    <>
      <nav ref={toolbar} aria-label={blog.topicsLabel} className="mt-12 -mx-5 scroll-mt-24 overflow-x-auto px-5 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          {[undefined, ...topics.filter((t) => used.has(t.id))].map((k) => {
            const on = k?.id === topic?.id;
            return (
              <li key={k?.id ?? "all"} className="shrink-0">
                <a
                  href={href(k)}
                  onClick={(e) => go(e, href(k))}
                  aria-current={on ? "page" : undefined}
                  className={cx(chip, on ? "border-wine bg-wine text-cream" : "border-rule text-ink hover:border-wine hover:text-wine")}
                >
                  {k ? k.name : blog.all}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div ref={list}>
        {featured && page === 1 && (
          <div data-card className="mt-12 border-b border-rule pb-14 md:mt-14 md:pb-20">
            <PostCard post={featured} topic={names.get(featured.topic)} featured />
          </div>
        )}

        {items.length ? (
          <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
            {items.map((p) => (
              <li key={p.slug} data-card className="flex">
                <PostCard post={p} topic={names.get(p.topic)} />
              </li>
            ))}
          </ul>
        ) : (
          !featured && <p className="mt-12 text-[14px] text-ink">{blog.empty}</p>
        )}
      </div>

      {pages > 1 && (
        <nav aria-label="Phân trang" className="mt-16 flex items-center justify-center gap-6 text-[11px] tracking-[0.07em] text-ink uppercase">
          {page > 1 && (
            <a href={href(topic, page - 1)} onClick={(e) => go(e, href(topic, page - 1), true)} className="py-2 hover:text-wine">
              {blog.prev}
            </a>
          )}
          <span className="text-muted">
            {blog.page(page)} / {pages}
          </span>
          {page < pages && (
            <a href={href(topic, page + 1)} onClick={(e) => go(e, href(topic, page + 1), true)} className="py-2 hover:text-wine">
              {blog.next}
            </a>
          )}
        </nav>
      )}
    </>
  );
}
