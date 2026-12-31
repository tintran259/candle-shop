// Người nhận quét QR trên thẻ kèm hũ nến → /thiep/<mã> (docs/pages/greetings.md). Đọc BE mỗi lượt (không lưu đệm, BE đếm lượt xem).
// Thiệp nháp: "đang được chuẩn bị" (không lộ nội dung); không có / đã ẩn: không tìm thấy. Không cho công cụ tìm kiếm lập chỉ mục; ảnh chia sẻ không có tên người nhận
import type { Metadata } from "next";
import Link from "next/link";
import { CardView } from "@/components/greetings/card-view";
import { greetingView as t } from "@/content/greetings";
import { getGreeting } from "@/lib/greetings";
import { OG_BASE, OG_IMAGE } from "@/lib/site";

export const metadata: Metadata = {
  title: t.metaTitle,
  description: t.description,
  robots: { index: false, follow: false },
  openGraph: { ...OG_BASE, title: t.metaTitle, description: t.description, images: [OG_IMAGE] },
};

type Props = { params: Promise<{ code: string }> };

export default async function GreetingViewPage({ params }: Props) {
  const g = await getGreeting(decodeURIComponent((await params).code));
  if (g && g !== "error" && g.status !== "draft") return <CardView card={g} />;
  const [title, text] = g === "error" ? [t.errorTitle, t.errorText] : g ? [t.draftTitle, t.draftText] : [t.missingTitle, t.missingText];
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-cream px-8 text-center">
      <div className="max-w-[360px]">
        <span aria-hidden className="mx-auto block h-9 w-5 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-[radial-gradient(circle_at_50%_70%,#f6d48a,#e08a3c_60%,transparent_72%)] opacity-60" />
        <span aria-hidden className="mx-auto mt-1 block h-4 w-[2px] bg-ink/70" />
        <h1 className="display mt-8 text-[34px] leading-tight text-wine">{title}</h1>
        <p className="mt-4 text-[15px] leading-6 text-muted">{text}</p>
        <div className="mt-10 flex justify-center gap-6 border-t border-divider pt-6 text-[11px] tracking-[0.14em] text-wine uppercase">
          <Link href="/thiep">{t.retry}</Link>
          <Link href="/">2510 Candle</Link>
        </div>
      </div>
    </main>
  );
}
