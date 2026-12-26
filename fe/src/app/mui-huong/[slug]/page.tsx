// Trang một mùi hương (/mui-huong/<slug>): đường dẫn, ảnh 4:5, nhóm hương, tên, câu giới thiệu, mô tả (như mô tả sản phẩm), tháp hương (nốt đầu / giữa / cuối),
// Hợp với, nút đặt nến (Zalo); mẫu nến đang bán dùng tinh dầu của mùi; 3 mùi khác (cùng nhóm trước). Mùi đang ẩn / sai đường dẫn → 404
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site-shell";
import { ContactButton } from "@/components/products/contact-button";
import { ProductCard } from "@/components/products/product-card";
import { ProductDescription } from "@/components/products/product-description";
import { ScentCard, ScentPhoto } from "@/components/scents/scent-card";
import { ArrowLink, Container } from "@/components/ui/primitives";
import { scentsPage as t } from "@/content/scents";
import { familyUrl, getScents, relatedScents } from "@/lib/scents";
import { scentJsonLd, scentMetadata } from "@/lib/scent-seo";
import { getShopContact, getShopProducts, withoutDataImages, zaloUrl } from "@/lib/shop";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const all = await getScents();
  return { all: all ?? [], scent: all?.find((s) => s.slug === decodeURIComponent(slug)) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { scent } = await load((await params).slug);
  return scent ? scentMetadata(scent) : { title: `${t.notFound} — 2510 Candle` };
}

export default async function ScentPage({ params }: Props) {
  const [{ all, scent: s }, data, contact] = await Promise.all([load((await params).slug), getShopProducts(), getShopContact()]);
  if (!s) notFound();

  const products = (data?.products ?? []).filter((p) => s.productIds.includes(p.id)).map(withoutDataImages);
  const names = new Map((data?.categories ?? []).map((c) => [c.id, c.name]));
  const contactUrl = zaloUrl(contact?.phone);
  const related = relatedScents(all, s);
  const notes = (["top", "heart", "base"] as const).filter((k) => s.notes[k]);

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(scentJsonLd(s)).replace(/</g, "\\u003c") }} />
      <article aria-labelledby="scent-title" className="pt-[116px] md:pt-[148px]">
        <Container>
          <nav aria-label="Breadcrumb" data-reveal="fade">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] tracking-[0.12em] text-muted uppercase">
              {[
                { label: t.home, href: "/" },
                { label: t.title, href: "/mui-huong" },
                { label: s.familyName, href: familyUrl(s.family) },
              ].map((c) => (
                <li key={c.href} className="flex items-center gap-2">
                  <Link href={c.href} className="py-2 transition-colors hover:text-wine">
                    {c.label}
                  </Link>
                  <span aria-hidden>/</span>
                </li>
              ))}
              <li aria-current="page" className="py-2 text-ink">
                {s.name}
              </li>
            </ol>
          </nav>

          <div className="mt-6 grid gap-10 md:mt-8 md:grid-cols-[1fr_1.1fr] md:gap-14 xl:gap-20">
            {/* Ảnh đầu trang là phần tử LCP — không ẩn chờ hiệu ứng */}
            <div className="md:sticky md:top-28 md:self-start">
              <ScentPhoto scent={s} width={1200} sizes="(min-width: 768px) 45vw, 100vw" priority />
            </div>

            <div>
              <p data-reveal="fade" className="eyebrow">
                <Link href={familyUrl(s.family)} className="transition-colors hover:text-wine">
                  {s.familyName}
                </Link>
              </p>
              <h1 id="scent-title" data-reveal="lines" className="display mt-3 text-[clamp(40px,4.4vw,64px)] leading-[1.05] text-wine">
                {s.name}
              </h1>
              {s.nameEn && s.nameEn !== s.name && (
                <p data-reveal="fade" className="mt-2 text-[13px] tracking-[0.06em] text-muted italic">
                  {s.nameEn}
                </p>
              )}
              {s.tagline && (
                <p data-reveal="fade" className="display mt-6 text-[22px] leading-[1.35] text-ink">
                  {s.tagline}
                </p>
              )}
              {s.description && (
                <div data-reveal="fade" className="mt-6">
                  <ProductDescription text={s.description} />
                </div>
              )}

              {notes.length > 0 && (
                <section data-reveal="fade" aria-labelledby="notes-title" className="mt-10">
                  <h2 id="notes-title" className="eyebrow">
                    {t.notesTitle}
                  </h2>
                  <dl className="mt-4 border-t border-rule">
                    {notes.map((k) => (
                      <div key={k} className="grid grid-cols-[120px_1fr] gap-4 border-b border-rule py-4 md:grid-cols-[150px_1fr]">
                        <dt>
                          <span className="block text-[10px] tracking-[0.14em] text-wine uppercase">{t.notes[k]}</span>
                          <span className="mt-1 block text-[11px] text-muted">{t.notesHint[k]}</span>
                        </dt>
                        <dd className="text-[14px] leading-6 text-ink">{s.notes[k]}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {s.moods.length > 0 && (
                <div data-reveal="fade" className="mt-8">
                  <h2 className="eyebrow">{t.moods}</h2>
                  <ul aria-label={t.moods} className="mt-4 flex flex-wrap gap-2">
                    {s.moods.map((m) => (
                      <li key={m} className="inline-flex min-h-8 items-center border border-rule px-3 text-[11px] tracking-[0.06em] text-ink">
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div data-reveal="fade" className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                {contactUrl && <ContactButton href={contactUrl} product={`mùi ${s.name}`} variant="solid" label={t.contact} />}
                <ArrowLink href="/mui-huong" className="text-wine uppercase">
                  {t.back}
                </ArrowLink>
              </div>
            </div>
          </div>
        </Container>
      </article>

      <section aria-labelledby="scent-products" className="mt-24 md:mt-32">
        <Container>
          <div className="flex flex-col gap-4 border-t border-rule pt-12 md:flex-row md:items-end md:justify-between md:pt-16">
            <h2 id="scent-products" data-reveal="lines" className="display text-[clamp(32px,3.4vw,48px)] text-wine">
              {t.products(s.name)}
            </h2>
            <div data-reveal="fade">
              <ArrowLink href="/products" className="text-wine uppercase">
                {t.productsMore}
              </ArrowLink>
            </div>
          </div>
          {products.length ? (
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:mt-12 md:grid-cols-4 md:gap-x-6">
              {products.map((p) => (
                <li key={p.id} data-reveal="fade" className="flex">
                  <ProductCard product={p} category={names.get(p.categoryId)} contactUrl={contactUrl} heading="h3" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 max-w-[520px] text-[14px] leading-6 text-muted">{t.noProducts}</p>
          )}
        </Container>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="scent-related" className="mt-24 pb-24 md:mt-32 md:pb-28">
          <Container>
            <h2 id="scent-related" data-reveal="lines" className="display border-t border-rule pt-12 text-[clamp(32px,3.4vw,48px)] text-wine md:pt-16">
              {t.related}
            </h2>
            <ul className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 md:mt-12">
              {related.map((r) => (
                <li key={r.slug} data-reveal="fade" className="flex">
                  <ScentCard scent={r} heading="h3" />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
      {!related.length && <div className="pb-24 md:pb-28" />}
    </SiteShell>
  );
}
