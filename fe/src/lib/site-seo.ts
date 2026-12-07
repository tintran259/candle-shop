// Dữ liệu có cấu trúc schema.org cho trang chủ (app/page.tsx): WebSite + Organization.
// - WebSite.name / alternateName: Google dùng làm "tên trang web" hiện trên kết quả tìm kiếm (thay vì địa chỉ www.2510candle.shop),
//   khớp cả khi khách gõ liền "2510candle". Chỉ đặt ở trang chủ (Google đọc tên trang web từ trang chủ).
// - Organization (kiểu OnlineStore — cửa hàng bán trên mạng): tên, logo, SĐT, các trang mạng xã hội (sameAs — Cài đặt › Mạng xã hội ở BO)
//   để Google / AI gắn thương hiệu với các trang đó. Trang sản phẩm, bài Cẩm nang trỏ về cùng shop này qua @id (orgRef)
import type { ShopContact } from "@/lib/shop";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

export const BRAND = "2510 Candle";
export const BRAND_ALIASES = ["2510candle", "2510 Candle Shop", "Nến thơm 2510"];
export const ORG_ID = `${SITE_URL}/#organization`;
const LOGO = { "@type": "ImageObject", url: `${SITE_URL}/pwa/icon-512.png`, width: 512, height: 512 };
// Địa chỉ xưởng + khoảng giá (Google xếp shop vào "Cửa hàng" và gợi ý hai trường này). Đổi địa chỉ thì sửa cả hồ sơ Google Maps cho khớp
const ADDRESS = { "@type": "PostalAddress", streetAddress: "67/10 Đường 38", addressLocality: "Phường Hiệp Bình", addressRegion: "Thành phố Hồ Chí Minh", addressCountry: "VN" };
const PRICE_RANGE = "85.000 ₫ – 500.000 ₫";

// Tham chiếu tới shop ở trang khác (người bán của sản phẩm, tác giả bài viết): cùng @id với trang chủ → Google hiểu là một
export const orgRef = () => ({ "@type": "OnlineStore", "@id": ORG_ID, name: BRAND, url: `${SITE_URL}/`, logo: LOGO });

// Link mạng xã hội gọn cho sameAs: bỏ tham số theo dõi (utm_…, mã chia sẻ) và #…; Facebook profile.php giữ ?id= (là địa chỉ trang)
export function cleanSocialUrl(raw: string) {
  try {
    const u = new URL(raw.trim());
    if (!/^https?:$/.test(u.protocol)) return null;
    const id = u.pathname.endsWith("/profile.php") ? u.searchParams.get("id") : null;
    u.search = id ? `?id=${id}` : "";
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function siteJsonLd(contact: ShopContact | null) {
  const home = `${SITE_URL}/`;
  const phone = contact?.phone?.trim();
  const sameAs = [...new Set((contact?.socials ?? []).map((s) => cleanSocialUrl(s.url)).filter((u): u is string => !!u))];
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${home}#website`, url: home, name: BRAND, alternateName: BRAND_ALIASES, inLanguage: "vi-VN", publisher: { "@id": ORG_ID } },
      {
        ...orgRef(),
        alternateName: BRAND_ALIASES,
        description: SITE_DESCRIPTION,
        // Ảnh đại diện cửa hàng (Google gợi ý cho "Cửa hàng"): ảnh chia sẻ 1200×630 + logo vuông
        image: [`${SITE_URL}${OG_IMAGE.url}`, LOGO.url],
        address: ADDRESS,
        priceRange: PRICE_RANGE,
        ...(phone ? { telephone: phone, contactPoint: { "@type": "ContactPoint", telephone: phone, contactType: "customer service", availableLanguage: ["vi"] } } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
    ],
  };
}
