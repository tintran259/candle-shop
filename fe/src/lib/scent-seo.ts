// SEO trang một mùi hương (app/mui-huong/[slug]/page.tsx): thẻ meta (tiêu đề "Mùi <tên>", mô tả = câu giới thiệu / mô tả), canonical, ảnh chia sẻ 1200×630
// (ảnh mùi trên Cloudinary, chưa có thì ảnh mặc định) + BreadcrumbList Trang chủ › Mùi hương › Nhóm › Mùi
import type { Metadata } from "next";
import { coverUrl } from "@/lib/posts";
import { familyUrl, scentImage, scentUrl, type Scent } from "@/lib/scents";
import { OG_BASE, OG_IMAGE, SITE_URL } from "@/lib/site";
import { BRAND } from "@/lib/site-seo";

// Mô tả ≤ 160 ký tự, cắt ở ranh giới từ
const clip = (s: string, max = 160) => {
  const text = s.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:–-]+$/, "")}…`;
};

export const scentDescription = (s: Scent) => clip([s.tagline, s.description].filter(Boolean).join(" — ") || `Mùi ${s.name} trong nến thơm thủ công ${BRAND}.`);

const shareImage = (s: Scent) => {
  const src = scentImage(s);
  return src?.startsWith("https://") ? { url: coverUrl(src, 1200, "1200:630"), width: 1200, height: 630, alt: s.name } : OG_IMAGE;
};

export function scentMetadata(s: Scent): Metadata {
  const title = `Mùi ${s.name} — ${s.familyName} | ${BRAND}`;
  const description = scentDescription(s);
  const url = scentUrl(s);
  const image = shareImage(s);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...OG_BASE, title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export function scentJsonLd(s: Scent) {
  const crumbs = [
    { name: "Trang chủ", url: SITE_URL },
    { name: "Mùi hương", url: `${SITE_URL}/mui-huong` },
    { name: s.familyName, url: `${SITE_URL}${familyUrl(s.family)}` },
    { name: s.name, url: `${SITE_URL}${scentUrl(s)}` },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
  };
}
