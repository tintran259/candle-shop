// Trang Mùi hương (/mui-huong): giới thiệu + lưới mùi hương, lọc nhóm hương (?nhom=) trên trình duyệt (components/scents/scent-browser.tsx).
// Mùi từ BE (GET /api/shop/scents, lưu đệm 60 giây, BO sửa thì làm mới ngay). BE lỗi thì báo thử lại
import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteShell } from "@/components/site-shell";
import { ScentBrowser } from "@/components/scents/scent-browser";
import { Container } from "@/components/ui/primitives";
import { scentsPage as t } from "@/content/scents";
import { getScents } from "@/lib/scents";
import { OG_BASE, OG_IMAGE } from "@/lib/site";

export const metadata: Metadata = {
  title: t.metaTitle,
  description: t.metaDescription,
  alternates: { canonical: "/mui-huong" },
  openGraph: { ...OG_BASE, title: t.metaTitle, description: t.metaDescription, url: "/mui-huong", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: t.metaTitle, description: t.metaDescription, images: [OG_IMAGE.url] },
};

export default async function ScentsPage() {
  // Dựng mỗi lượt xem để HTML có sẵn đúng nhóm hương trên URL (ScentBrowser đọc useSearchParams); dữ liệu BE lưu đệm 60 giây
  await connection();
  const scents = await getScents();

  return (
    <SiteShell>
      <section aria-labelledby="scents-title" className="pt-[132px] pb-20 md:pt-[172px] md:pb-28">
        <Container>
          <h1 id="scents-title" data-reveal="fade" className="eyebrow">
            {t.eyebrow}
          </h1>
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p aria-hidden data-reveal="chars" className="display text-[clamp(52px,6.25vw,90px)] leading-none tracking-[0.1em] text-wine uppercase">
              {t.title}
            </p>
            <p data-reveal="fade" className="max-w-[440px] text-[14px] leading-6 text-muted md:pb-2 md:text-right">
              {t.text}
            </p>
          </div>

          {scents === null ? <p className="mt-16 text-[14px] text-ink">{t.failed}</p> : !scents.length ? <p className="mt-16 text-[14px] text-ink">{t.none}</p> : <ScentBrowser scents={scents} />}
        </Container>
      </section>
    </SiteShell>
  );
}
