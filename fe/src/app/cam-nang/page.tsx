// Trang Cẩm nang (/cam-nang): bài nổi bật (bài ghim, không thì bài mới nhất) + lưới bài, lọc chủ đề (?chu-de=), 9 bài / trang (?trang=).
// Bài từ BE (GET /api/shop/posts, lưu đệm 60 giây, BO đăng bài thì làm mới ngay). BE lỗi thì báo thử lại
import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { PostCard } from "@/components/blog/post-card";
import { Container, cx } from "@/components/ui/primitives";
import { blog } from "@/content/blog";
import { getPosts, topicByParam, topics, type Topic } from "@/lib/posts";
import { OG_BASE, OG_IMAGE } from "@/lib/site";

const PER_PAGE = 9;

export const metadata: Metadata = {
  title: blog.metaTitle,
  description: blog.metaDescription,
  alternates: { canonical: "/cam-nang" },
  openGraph: { ...OG_BASE, title: blog.metaTitle, description: blog.metaDescription, url: "/cam-nang", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: blog.metaTitle, description: blog.metaDescription, images: [OG_IMAGE.url] },
};

type Props = { searchParams: Promise<{ "chu-de"?: string; trang?: string }> };

const href = (topic?: Topic, page = 1) => {
  const q = new URLSearchParams();
  if (topic) q.set("chu-de", topics[topic].param);
  if (page > 1) q.set("trang", String(page));
  const s = q.toString();
  return s ? `/cam-nang?${s}` : "/cam-nang";
};

const chip = "inline-flex min-h-9 items-center border px-4 text-[10px] tracking-[0.12em] uppercase transition-colors";

export default async function BlogPage({ searchParams }: Props) {
  const sp = await searchParams;
  const topic = topicByParam(sp["chu-de"]);
  const posts = await getPosts();
  const shown = (posts ?? []).filter((p) => !topic || p.topic === topic);
  // Bài nổi bật chỉ ở trang đầu, không lọc chủ đề
  const featured = !topic && (Number(sp.trang) || 1) === 1 ? shown[0] : undefined;
  const rest = featured ? shown.slice(1) : shown;
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.trang) || 1));
  const items = rest.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const used = new Set((posts ?? []).map((p) => p.topic));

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
            <>
              <nav aria-label={blog.topicsLabel} data-reveal="fade" className="mt-12 -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
                <ul className="flex gap-2">
                  {[undefined, ...(Object.keys(topics) as Topic[]).filter((k) => used.has(k))].map((k) => {
                    const on = k === topic;
                    return (
                      <li key={k ?? "all"} className="shrink-0">
                        <Link
                          href={href(k)}
                          aria-current={on ? "page" : undefined}
                          className={cx(chip, on ? "border-wine bg-wine text-cream" : "border-rule text-ink hover:border-wine hover:text-wine")}
                        >
                          {k ? topics[k].label : blog.all}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {featured && (
                <div data-reveal="fade" className="mt-12 border-b border-rule pb-14 md:mt-14 md:pb-20">
                  <PostCard post={featured} featured />
                </div>
              )}

              {items.length ? (
                <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
                  {items.map((p) => (
                    <li key={p.slug} data-reveal="fade" className="flex">
                      <PostCard post={p} />
                    </li>
                  ))}
                </ul>
              ) : (
                !featured && <p className="mt-12 text-[14px] text-ink">{blog.empty}</p>
              )}

              {pages > 1 && (
                <nav aria-label="Phân trang" className="mt-16 flex items-center justify-center gap-6 text-[11px] tracking-[0.07em] text-ink uppercase">
                  {page > 1 && (
                    <Link href={href(topic, page - 1)} className="py-2 hover:text-wine">
                      {blog.prev}
                    </Link>
                  )}
                  <span className="text-muted">
                    {blog.page(page)} / {pages}
                  </span>
                  {page < pages && (
                    <Link href={href(topic, page + 1)} className="py-2 hover:text-wine">
                      {blog.next}
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </Container>
      </section>
    </SiteShell>
  );
}
