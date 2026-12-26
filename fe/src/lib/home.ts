// Giao diện trang chủ từ BE (GET /api/shop/home, docs/api.md#web-bán-hàng): thanh thông báo, logo, hero do chủ shop sửa ở
// BO › Cài đặt › Giao diện web — BE đã chọn sẵn giao diện của concept đang trong mùa — và 3 mẫu nổi bật cho khối "Xưởng nến".
// Trường trống / BE lỗi thì web dùng nội dung có sẵn (content/home.ts). Lưu đệm 60 giây như danh sách sản phẩm
import { cache } from "react";
import { footerContent, type BlocksTheme, type FooterContent } from "@/lib/blocks";
import { API_URL, formatPrice, isDataUrl, productUrl, type ShopCategory, type ShopProduct } from "@/lib/shop";
import { announcement as defaultAnnouncement, collection, hero as defaultHero } from "@/content/home";

export type SiteTheme = {
  themeId?: string | null;
  conceptId: string | null;
  announcementOn: boolean;
  announcement?: string;
  logo: { light?: string; dark?: string };
  hero: { title?: string; text?: string; cta?: string };
  // Khối Xưởng nến: chữ do BO sửa (mẫu chọn tay BE đã xếp sẵn vào featured)
  collection?: { title?: string; heading?: string; note?: string; eyebrow?: string };
} & BlocksTheme;
type HomeData = { theme: SiteTheme; featured: ShopProduct[]; categories: ShopCategory[] };

// Tag lưu đệm của giao diện web: BE báo POST /api/revalidate?tag=site-theme khi đăng / gỡ giao diện → làm mới ngay (app/api/revalidate/route.ts)
export const SITE_THEME_TAG = "site-theme";

// cache(): khung trang (thanh thông báo, logo) và trang chủ cùng đọc trong một lượt dựng — chỉ gọi một lần
export const getHome = cache(async (): Promise<HomeData | null> => {
  if (process.env.SHOP_MOCK === "1") return (await import("@/lib/shop-mock")).mockHome;
  try {
    const res = await fetch(`${API_URL}/shop/home`, { next: { revalidate: 60, tags: [SITE_THEME_TAG] }, signal: AbortSignal.timeout(20_000) });
    return res.ok ? ((await res.json()) as HomeData) : null;
  } catch {
    return null;
  }
});

// Khung trang mọi trang: thanh thông báo + logo
// Khung trang mọi trang: thanh thông báo + logo + chân trang (ảnh, khẩu hiệu)
export type Chrome = { announcement: string | null; logo: { light?: string; dark?: string }; footer: FooterContent };
export async function getChrome(): Promise<Chrome> {
  const t = (await getHome())?.theme;
  return { announcement: t && !t.announcementOn ? null : t?.announcement || defaultAnnouncement, logo: t?.logo ?? {}, footer: footerContent(t?.footer) };
}

// Hero: BO đổi được câu lớn (title), dòng giới thiệu (text), nhãn nút (cta); trống thì nội dung có sẵn.
// Ảnh / video nền, điểm lấy nét, nhãn nhỏ (eyebrow), câu lớn đáy (mark) ở BO là của hero trước, hero hũ nến không dùng
export function heroContent(t: SiteTheme["hero"] | undefined) {
  const title = t?.title?.split("\n").filter((l) => l.trim());
  return {
    title: title?.length ? title : defaultHero.title,
    text: t?.text || defaultHero.text,
    cta: { label: t?.cta || defaultHero.cta.label, href: defaultHero.cta.href },
    order: defaultHero.order,
  };
}
export type HeroContent = ReturnType<typeof heroContent>;

// Chữ khối "Xưởng nến": BO để trống thì dùng nội dung có sẵn
export function collectionText(t: SiteTheme["collection"] | undefined) {
  return { title: t?.title || collection.title, heading: t?.heading || collection.heading, note: t?.note || collection.note, eyebrow: t?.eyebrow || collection.eyebrow };
}
export type CollectionText = ReturnType<typeof collectionText>;

// Thẻ "Xưởng nến": mẫu thật từ BE (mẫu chủ shop chọn ở BO › Giao diện web; chọn chưa đủ 3 thì BE thêm mẫu cho đủ), bấm mở trang chi tiết.
// [] = shop chưa có mẫu nào đang bán (khối báo mẫu sắp lên kệ + nút liên hệ); null = BE lỗi (chỉ còn link xem tất cả). Không có thẻ mẫu giả
export type FeaturedCard = { key: string; name: string; category: string; price: string; notes: string; details: string; href: string; photo?: { src: string; alt: string } };
export function featuredCards(home: HomeData | null): FeaturedCard[] | null {
  if (!home) return null;
  return home.featured.map((p) => {
    const image = p.images.find((s) => !isDataUrl(s));
    return {
      key: p.id,
      name: p.name,
      category: home.categories.find((c) => c.id === p.categoryId)?.name ?? "",
      price: formatPrice(p.salePrice ?? p.price),
      notes: p.scent ?? "",
      details: [p.dimensions, p.burnTime && `cháy khoảng ${p.burnTime} giờ`].filter(Boolean).join(" · "),
      href: productUrl(p),
      photo: image ? { src: image, alt: p.name } : undefined,
    };
  });
}
