// Sửa thiệp lời chúc (/loi-chuc/sua/<mã>#<mã sửa>): mã sửa nằm sau dấu # (không gửi lên máy chủ web, không vào log) — trình duyệt đọc rồi hỏi BE.
// Không cho công cụ tìm kiếm lập chỉ mục
import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { GreetingEditor } from "@/components/greetings/greeting-editor";
import { Container } from "@/components/ui/primitives";
import { greetingEdit as t } from "@/content/greetings";
import { API_URL, getShopContact, zaloUrl } from "@/lib/shop";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: t.metaTitle, robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

export default async function EditGreetingPage({ params }: Props) {
  const [{ code }, contact] = await Promise.all([params, getShopContact()]);
  return (
    <SiteShell>
      <section className="pt-[132px] pb-24 md:pt-[172px]">
        <Container>
          <h1 className="display text-[clamp(36px,4.4vw,60px)] text-wine">{t.title}</h1>
          <div className="mt-12">
            <GreetingEditor code={decodeURIComponent(code)} endpoint={`${API_URL}/shop/greetings`} siteUrl={SITE_URL} zalo={zaloUrl(contact?.phone)} />
          </div>
        </Container>
      </section>
    </SiteShell>
  );
}
