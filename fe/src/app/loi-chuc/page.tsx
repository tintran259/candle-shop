// Trang tạo thiệp lời chúc (/loi-chuc, docs/pages/greetings.md): khách viết lời chúc + ảnh, chọn mẫu → nhận mã thiệp + QR, gửi mã cho shop khi đặt nến.
// Gửi thẳng từ trình duyệt tới BE (endpoint như form Liên hệ). Nút Zalo lấy SĐT ở BO › Cài đặt
import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { GreetingForm } from "@/components/greetings/greeting-form";
import { MyCards } from "@/components/greetings/my-cards";
import { Container } from "@/components/ui/primitives";
import { greetingPage as t } from "@/content/greetings";
import { API_URL, getShopContact, zaloUrl } from "@/lib/shop";
import { OG_BASE, OG_IMAGE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: t.metaTitle,
  description: t.metaDescription,
  alternates: { canonical: "/loi-chuc" },
  openGraph: { ...OG_BASE, title: t.metaTitle, description: t.metaDescription, url: "/loi-chuc", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: t.metaTitle, description: t.metaDescription, images: [OG_IMAGE.url] },
};

// SĐT Zalo của shop đọc lại mỗi phút
export const revalidate = 60;

export default async function GreetingPage() {
  const contact = await getShopContact();
  return (
    <SiteShell>
      <section aria-labelledby="greeting-title" className="pt-[132px] pb-24 md:pt-[172px]">
        <Container>
          <p className="eyebrow text-copper">{t.eyebrow}</p>
          <h1 id="greeting-title" className="display mt-4 max-w-[760px] text-[clamp(40px,5vw,72px)] text-wine">
            {t.title}
          </h1>
          <p className="mt-5 max-w-[620px] text-[15px] leading-7 text-muted">{t.lead}</p>
          <ol className="mt-10 mb-16 grid gap-6 border-y border-rule py-6 sm:grid-cols-3">
            {t.steps.map((s, i) => (
              <li key={s.title} className="flex items-baseline gap-4">
                <span className="display text-[26px] text-copper">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[14px] text-ink">
                  {s.title}
                  <small className="block text-[12px] text-muted">{s.note}</small>
                </span>
              </li>
            ))}
          </ol>
          <GreetingForm endpoint={`${API_URL}/shop/greetings`} siteUrl={SITE_URL} zalo={zaloUrl(contact?.phone)} />
          <MyCards />
        </Container>
      </section>
    </SiteShell>
  );
}
