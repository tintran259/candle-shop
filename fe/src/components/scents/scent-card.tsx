// Thẻ mùi hương: ảnh 4:5 (rê chuột phóng nhẹ; chưa có ảnh thì logo mờ trên nền kem), nhóm hương, tên, câu giới thiệu, ba nốt hương.
// Liên kết ở tên phủ cả thẻ
import Image from "next/image";
import Link from "next/link";
import { cx, Logo } from "@/components/ui/primitives";
import { coverUrl } from "@/lib/posts";
import { scentImage, scentUrl, type Scent } from "@/lib/scents";

export function ScentPhoto({ scent, width, sizes, priority = false, className }: { scent: Scent; width: number; sizes: string; priority?: boolean; className?: string }) {
  const src = scentImage(scent);
  return (
    <div className={cx("relative aspect-[4/5] overflow-hidden bg-rule/25", className)}>
      {src ? (
        <Image
          src={coverUrl(src, width, "4:5")}
          alt={`Mùi hương ${scent.name}`}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized={src.startsWith("https://")}
          className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="grid size-full place-items-center text-copper/30">
          <Logo className="w-1/2" />
        </div>
      )}
    </div>
  );
}

export function ScentCard({ scent: s, heading: H = "h2", priority = false }: { scent: Scent; heading?: "h2" | "h3"; priority?: boolean }) {
  const notes = [s.notes.top, s.notes.heart, s.notes.base].filter(Boolean);
  return (
    <article className="group relative flex w-full flex-col">
      <ScentPhoto scent={s} width={800} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" priority={priority} />
      <p className="mt-5 text-[10px] tracking-[0.12em] text-muted uppercase">{s.familyName}</p>
      <H className="display mt-2 text-[26px] leading-[1.12] text-wine">
        <Link href={scentUrl(s)} className="after:absolute after:inset-0 after:content-['']">
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
            {s.name}
          </span>
        </Link>
      </H>
      {s.tagline && <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-muted">{s.tagline}</p>}
      {notes.length > 0 && <p className="mt-3 text-[11px] leading-5 tracking-[0.04em] text-ink">{notes.join(" · ")}</p>}
    </article>
  );
}
