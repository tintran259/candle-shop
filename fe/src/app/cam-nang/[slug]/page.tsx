// Trang bài Cẩm nang (/cam-nang/<slug>): đường dẫn, chủ đề · phút đọc · ngày, tiêu đề (H1), đoạn mở đầu, ảnh bìa, mục lục (tiêu đề ##, dính bên trái trên máy tính),
// nội dung (lib/markdown.ts — có thẻ mẫu nến giữa bài), hộp liên hệ (Zalo / Messenger / form), mẫu nến gắn với bài, 3 bài đọc tiếp. Bài chưa đăng / sai đường dẫn → 404
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { PostBody } from "@/components/blog/post-body";
import { PostCard } from "@/components/blog/post-card";
import { ProductCard } from "@/components/products/product-card";
import { Container } from "@/components/ui/primitives";
import { blog } from "@/content/blog";
import { parseMarkdown, tableOfContents } from "@/lib/markdown";
import { postJsonLd, postMetadata } from "@/lib/post-seo";
import { coverUrl, getPost, getPostTopics, getPosts, postDate, relatedPosts } from "@/lib/posts";
import { getShopContact, getShopProducts, messengerUrl, withoutDataImages, zaloUrl } from "@/lib/shop";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost(decodeURIComponent((await params).slug));
  return post ? postMetadata(post) : { title: `${blog.notFound} — 2510 Candle` };
}

const button = "inline-flex min-h-11 items-center justify-center px-5 text-[11px] tracking-[0.07em] uppercase transition-colors";

export default async function PostPage({ params }: Props) {
  const slug = decodeURIComponent((await params).slug);
  const [post, all, data, contact, topics] = await Promise.all([getPost(slug), getPosts(), getShopProducts(), getShopContact(), getPostTopics()]);
  if (!post) notFound();

  const blocks = parseMarkdown(post.content);
  const toc = tableOfContents(blocks);
  const products = new Map((data?.products ?? []).map((p) => [p.id, p]));
  const attached = post.productIds.flatMap((id) => (products.has(id) ? [withoutDataImages(products.get(id)!)] : []));
  const names = new Map((data?.categories ?? []).map((c) => [c.id, c.name]));
  const related = relatedPosts(all ?? [], post);
  const zalo = zaloUrl(contact?.phone);
  const messenger = messengerUrl(contact?.socials);
  const topic = topics.find((t) => t.id === post.topic);
  const topicNames = new Map(topics.map((t) => [t.id, t.name]));

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(postJsonLd(post, topic)).replace(/</g, "\\u003c") }} />
      <article aria-labelledby="post-title" className="pt-[116px] md:pt-[148px]">
        <Container>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] tracking-[0.12em] text-muted uppercase">
              {[{ label: blog.home, href: "/" }, { label: blog.title, href: "/cam-nang" }, ...(topic ? [{ label: topic.name, href: `/cam-nang?chu-de=${topic.slug}` }] : [])].map((c) => (
                <li key={c.href} className="flex items-center gap-2">
                  <Link href={c.href} className="py-2 transition-colors hover:text-wine">
                    {c.label}
                  </Link>
                  <span aria-hidden>/</span>
                </li>
              ))}
              <li aria-current="page" className="max-w-[260px] truncate py-2 text-ink md:max-w-[420px]">
                {post.title}
              </li>
            </ol>
          </nav>

          <header className="mx-auto mt-8 max-w-[760px] text-center md:mt-12">
            <p className="text-[10px] tracking-[0.14em] text-muted uppercase">
              {topic && `${topic.name} · `}
              {blog.minutes(post.readMinutes)} · <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
            </p>
            <h1 id="post-title" className="display mt-5 text-[clamp(36px,4.6vw,62px)] leading-[1.06] text-wine">
              {post.title}
            </h1>
            {post.excerpt && <p className="mt-6 text-[16px] leading-7 text-muted italic">{post.excerpt}</p>}
          </header>

          {post.cover && !post.cover.startsWith("data:") && (
            <div className="relative mx-auto mt-10 aspect-[16/9] max-w-[1100px] overflow-hidden bg-rule/25 md:mt-14">
              <Image src={coverUrl(post.cover, 2000, "16:9")} alt="" fill priority sizes="(min-width: 1100px) 1100px, 100vw" unoptimized={post.cover.startsWith("https://")} className="object-cover" />
            </div>
          )}

          <div className="mx-auto mt-12 grid max-w-[1100px] gap-10 md:mt-16 lg:grid-cols-[220px_1fr] lg:gap-14">
            {toc.length > 1 ? (
              <nav aria-labelledby="toc-title" className="lg:sticky lg:top-28 lg:self-start">
                <details open className="group border-y border-rule py-4 lg:border-0 lg:py-0">
                  <summary id="toc-title" className="cursor-pointer list-none text-[10px] tracking-[0.14em] text-muted uppercase lg:pointer-events-none">
                    {blog.toc}
                  </summary>
                  <ol className="mt-4 space-y-2.5 border-l border-rule pl-4">
                    {toc.map((h) => (
                      <li key={h.id}>
                        <a href={`#${h.id}`} className="block text-[13px] leading-5 text-muted transition-colors hover:text-wine">
                          {h.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </details>
              </nav>
            ) : (
              <div aria-hidden className="max-lg:hidden" />
            )}
            <div className="max-w-[720px] min-w-0">
              <PostBody blocks={blocks} products={products} />

              <aside aria-labelledby="post-contact" className="mt-14 bg-rule/15 px-6 py-8 md:px-8">
                <h2 id="post-contact" className="display text-[28px] leading-tight text-wine">
                  {blog.contact.title}
                </h2>
                <p className="mt-3 text-[13px] leading-6 text-muted">{blog.contact.text}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {zalo && (
                    <a href={zalo} target="_blank" rel="noopener noreferrer" className={`${button} bg-wine text-cream hover:bg-wine-dark`}>
                      {blog.contact.zalo}
                    </a>
                  )}
                  {messenger && (
                    <a href={messenger} target="_blank" rel="noopener noreferrer" className={`${button} border border-wine text-wine hover:bg-wine hover:text-cream`}>
                      {blog.contact.messenger}
                    </a>
                  )}
                  <Link href="/#contact" className={`${button} border border-rule text-ink hover:border-wine hover:text-wine`}>
                    {blog.contact.form}
                  </Link>
                </div>
              </aside>
            </div>
          </div>
        </Container>
      </article>

      {attached.length > 0 && (
        <section aria-labelledby="post-products" className="mt-24 md:mt-28">
          <Container>
            <h2 id="post-products" className="display border-t border-rule pt-12 text-[clamp(30px,3.2vw,44px)] text-wine">
              {blog.inPost}
            </h2>
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">
              {attached.map((p) => (
                <li key={p.id} data-reveal="fade" className="flex">
                  <ProductCard product={p} category={names.get(p.categoryId)} contactUrl={zalo} heading="h3" />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="post-related" className="mt-24 pb-24 md:mt-28 md:pb-28">
          <Container>
            <div className="flex items-end justify-between gap-4 border-t border-rule pt-12">
              <h2 id="post-related" className="display text-[clamp(30px,3.2vw,44px)] text-wine">
                {blog.related}
              </h2>
              <Link href="/cam-nang" className="py-2 text-[11px] tracking-[0.07em] text-wine uppercase">
                {blog.backToList} ↗
              </Link>
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug} data-reveal="fade" className="flex">
                  <PostCard post={p} topic={topicNames.get(p.topic)} heading="h3" />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
      {!related.length && <div className="pb-24" />}
    </SiteShell>
  );
}
