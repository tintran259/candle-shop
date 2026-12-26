// Nội dung bài Cẩm nang: vẽ các khối Markdown rút gọn (lib/markdown.ts) bằng React — không chèn HTML thô.
// Thẻ mẫu nến ([[san-pham:id]]) lấy từ danh sách sản phẩm đang bán; mẫu không còn bán thì bỏ qua
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { blog } from "@/content/blog";
import type { Block, Inline } from "@/lib/markdown";
import { cloudinary, cloudinaryFit, formatPrice, productAlt, productUrl, type ShopProduct } from "@/lib/shop";

function Text({ c }: { c: Inline[] }) {
  return c.map((n, i) => {
    if (n.t === "text") return <Fragment key={i}>{n.v}</Fragment>;
    if (n.t === "b")
      return (
        <strong key={i} className="font-semibold text-ink">
          <Text c={n.c} />
        </strong>
      );
    if (n.t === "i")
      return (
        <em key={i}>
          <Text c={n.c} />
        </em>
      );
    const external = /^https?:\/\//.test(n.href);
    return (
      <a key={i} href={n.href} className="text-wine underline decoration-wine/40 underline-offset-4 transition-colors hover:decoration-wine" {...(external && { target: "_blank", rel: "noopener" })}>
        <Text c={n.c} />
      </a>
    );
  });
}

// Thẻ mẫu nến giữa bài: ảnh vuông nhỏ, tên, giá, "Xem mẫu"
function ProductInline({ p }: { p: ShopProduct }) {
  const img = p.images.find((s) => !s.startsWith("data:"));
  return (
    <aside className="group relative my-10 flex items-center gap-5 border border-rule bg-cream/60 p-4">
      <div className="relative size-24 shrink-0 overflow-hidden bg-rule/25 md:size-28">
        {img && <Image src={cloudinary(img, 240)} alt={productAlt(p)} fill unoptimized sizes="112px" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
      </div>
      <div className="min-w-0">
        <p className="text-[10px] tracking-[0.12em] text-muted uppercase">{blog.inPost}</p>
        <p className="display mt-1 text-[24px] leading-tight text-wine">
          <Link href={productUrl(p)} className="after:absolute after:inset-0 after:content-['']">
            {p.name}
          </Link>
        </p>
        <p className="mt-1 text-[13px] text-ink tabular-nums">
          {formatPrice(p.salePrice ?? p.price)}
          {p.salePrice && <s className="ml-2 text-[12px] text-muted">{formatPrice(p.price)}</s>}
        </p>
        <p className="mt-2 text-[11px] tracking-[0.07em] text-wine uppercase">{blog.viewProduct} ↗</p>
      </div>
    </aside>
  );
}

export function PostBody({ blocks, products }: { blocks: Block[]; products: Map<string, ShopProduct> }) {
  return (
    <div className="text-[15px] leading-[1.85] text-muted md:text-[16px]">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h2":
            return (
              <h2 key={i} id={b.id} className="display mt-14 mb-4 scroll-mt-28 text-[30px] leading-[1.15] text-wine md:text-[34px]">
                {b.text}
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} id={b.id} className="mt-10 mb-3 scroll-mt-28 text-[17px] font-semibold text-ink">
                {b.text}
              </h3>
            );
          case "p":
            return (
              <p key={i} className="my-5">
                <Text c={b.c} />
              </p>
            );
          case "quote":
            return (
              <blockquote key={i} className="display my-8 border-l-2 border-copper pl-6 text-[22px] leading-snug text-wine">
                <Text c={b.c} />
              </blockquote>
            );
          case "ul":
          case "ol": {
            const L = b.t;
            return (
              <L key={i} className={`my-5 space-y-2 pl-6 ${L === "ul" ? "list-disc" : "list-decimal"} marker:text-copper`}>
                {b.items.map((it, j) => (
                  <li key={j} className="pl-1">
                    <Text c={it} />
                  </li>
                ))}
              </L>
            );
          }
          case "img":
            return (
              <figure key={i} className="my-10">
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh trong bài: cỡ gốc không biết trước, Cloudinary tự đổi cỡ */}
                <img src={cloudinaryFit(b.src, 1440)} alt={b.alt} loading="lazy" className="h-auto w-full" />
                {b.alt && <figcaption className="mt-3 text-center text-[12px] text-muted">{b.alt}</figcaption>}
              </figure>
            );
          case "product": {
            const p = products.get(b.id);
            return p ? <ProductInline key={i} p={p} /> : null;
          }
        }
      })}
    </div>
  );
}
