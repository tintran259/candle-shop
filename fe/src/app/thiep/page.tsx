// Nhập mã thiệp bằng tay (/thiep) khi camera không quét được QR — mã in dưới QR trên thẻ
import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { CodeLookup } from "@/components/greetings/code-lookup";
import { Container } from "@/components/ui/primitives";
import { greetingLookup as t } from "@/content/greetings";

export const metadata: Metadata = { title: t.metaTitle, alternates: { canonical: "/thiep" }, robots: { index: false, follow: true } };

export default function LookupPage() {
  return (
    <SiteShell>
      <section className="pt-[132px] pb-28 md:pt-[172px]">
        <Container>
          <div className="mx-auto max-w-[480px] text-center">
            <p className="eyebrow text-copper">{t.eyebrow}</p>
            <h1 className="display mt-4 text-[clamp(40px,5vw,64px)] text-wine">{t.title}</h1>
            <p className="mt-4 text-[15px] leading-7 text-muted">{t.text}</p>
            <CodeLookup />
          </div>
        </Container>
      </section>
    </SiteShell>
  );
}
