// SEO trang bài Cẩm nang (app/cam-nang/[slug]/page.tsx): thẻ meta (tiêu đề / mô tả SEO đặt ở BO, trống thì lấy tiêu đề / đoạn mở đầu), canonical,
// Open Graph kiểu article (ảnh bìa 1200×630) + dữ liệu có cấu trúc schema.org BlogPosting + BreadcrumbList
import type { Metadata } from "next";
import { coverUrl, postUrl, topics, type PostPage } from "@/lib/posts";
import { OG_BASE, OG_IMAGE, SITE_URL } from "@/lib/site";

const BRAND = "2510 Candle";

// Mô tả ≤ 160 ký tự, cắt ở ranh giới từ
const clip = (s: string, max = 160) => {
  const text = s.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:–-]+$/, "")}…`;
};

export const postDescription = (p: PostPage) => clip(p.seoDescription || p.excerpt || p.content.replace(/[#>*_[\]()!-]/g, " "));
const shareImage = (p: PostPage) => (p.cover?.startsWith("https://") ? { url: coverUrl(p.cover, 1200, "1200:630"), width: 1200, height: 630, alt: p.title } : OG_IMAGE);

export function postMetadata(p: PostPage): Metadata {
  const title = `${p.seoTitle || p.title} | ${BRAND}`;
  const description = postDescription(p);
  const url = postUrl(p);
  const image = shareImage(p);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...OG_BASE, type: "article", title: p.seoTitle || p.title, description, url, images: [image], publishedTime: p.publishedAt, modifiedTime: p.updatedAt },
    twitter: { card: "summary_large_image", title: p.seoTitle || p.title, description, images: [image.url] },
  };
}

export function postJsonLd(p: PostPage) {
  const url = `${SITE_URL}${postUrl(p)}`;
  const image = shareImage(p).url;
  const crumbs = [
    { name: "Trang chủ", url: SITE_URL },
    { name: "Cẩm nang", url: `${SITE_URL}/cam-nang` },
    { name: topics[p.topic]?.label ?? "Bài viết", url: `${SITE_URL}/cam-nang?chu-de=${topics[p.topic]?.param ?? ""}` },
    { name: p.title, url },
  ];
  const org = { "@type": "Organization", name: BRAND, url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/pwa/icon-512.png` } };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: p.title,
        description: postDescription(p),
        image: [image.startsWith("http") ? image : `${SITE_URL}${image}`],
        datePublished: p.publishedAt,
        dateModified: p.updatedAt,
        author: org,
        publisher: org,
        mainEntityOfPage: url,
        articleSection: topics[p.topic]?.label,
        inLanguage: "vi-VN",
      },
      { "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })) },
    ],
  };
}
