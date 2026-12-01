// Dữ liệu có cấu trúc schema.org cho trang chủ (app/page.tsx): WebSite + Organization.
// - WebSite.name / alternateName: Google dùng làm "tên trang web" hiện trên kết quả tìm kiếm (thay vì địa chỉ www.2510candle.shop),
//   khớp cả khi khách gõ liền "2510candle". Chỉ đặt ở trang chủ (Google đọc tên trang web từ trang chủ).
// - Organization: tên, logo, SĐT, các trang mạng xã hội (sameAs — Cài đặt › Mạng xã hội ở BO) để Google gắn thương hiệu với các trang đó.
import type { ShopContact } from "@/lib/shop";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

export const BRAND = "2510 Candle";
export const BRAND_ALIASES = ["2510candle", "2510 Candle Shop", "Nến thơm 2510"];

export function siteJsonLd(contact: ShopContact | null) {
  const home = `${SITE_URL}/`;
  const phone = contact?.phone?.trim();
  const sameAs = (contact?.socials ?? []).map((s) => s.url).filter((u) => /^https?:\/\//.test(u));
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${home}#website`, url: home, name: BRAND, alternateName: BRAND_ALIASES, inLanguage: "vi-VN", publisher: { "@id": `${home}#organization` } },
      {
        "@type": "Organization",
        "@id": `${home}#organization`,
        name: BRAND,
        alternateName: BRAND_ALIASES,
        url: home,
        description: SITE_DESCRIPTION,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/pwa/icon-512.png`, width: 512, height: 512 },
        ...(phone ? { telephone: phone, contactPoint: { "@type": "ContactPoint", telephone: phone, contactType: "customer service", availableLanguage: ["vi"] } } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
    ],
  };
}
