// Dữ liệu cửa hàng từ BE (API công khai GET /api/shop/products, docs/api.md#web-bán-hàng).
// Gọi ở máy chủ Next (không qua trình duyệt) nên không cần CORS; lưu đệm 60 giây (ISR) — BO sửa sản phẩm thì web cập nhật sau tối đa 1 phút
// parentId: danh mục cha (danh mục con, hai cấp) — lọc theo cha gồm cả sản phẩm của các con
export type ShopCategory = { id: string; name: string; nameEn: string; parentId?: string };
export type ShopProduct = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  salePrice?: number;
  images: string[];
  categoryId: string;
  // Concept (dịp lễ: Noel, Tết…) — có thể rỗng
  conceptIds: string[];
  aromaLevel: "soft" | "medium" | "strong";
  size: "small" | "medium" | "big";
  scent?: string;
  waxType?: string;
  burnTime?: number;
  isNew: boolean;
  isFeatured: boolean;
  rating: number;
  reviewCount: number;
};
// Concept (dịp lễ): như danh mục + thời gian bán (YYYY-MM-DD, null = không giới hạn). BE chỉ trả concept đang trong mùa
export type ShopConcept = ShopCategory & { startsOn?: string | null; endsOn?: string | null };
export type ShopData = { categories: ShopCategory[]; concepts: ShopConcept[]; products: ShopProduct[] };
// Mạng xã hội đang bật ở BO › Cài đặt (theo thứ tự) — cột "Theo dõi" ở chân trang
export type ShopSocial = { platform: string; label: string; url: string };
export type ShopContact = { name: string; phone: string; socials?: ShopSocial[] };

// Máy chủ Next gọi BE: API_URL (vd https://candle2510-be.onrender.com/api), mặc định BE trên máy
export const API_URL = (process.env.API_URL || "http://localhost:4000/api").replace(/\/$/, "");

// null = không tải được (BE đang khởi động / lỗi) — trang hiện thông báo, lần sau tự thử lại.
// SHOP_MOCK=1: dùng dữ liệu giả (lib/shop-mock.ts), không gọi BE — chỉ để thử giao diện trên máy
export async function getShopProducts(): Promise<ShopData | null> {
  if (process.env.SHOP_MOCK === "1") return (await import("@/lib/shop-mock")).mockShopData;
  try {
    const res = await fetch(`${API_URL}/shop/products`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return null;
    const data = (await res.json()) as ShopData;
    // BE cũ chưa có concept: coi như chưa có concept nào
    return { ...data, concepts: data.concepts ?? [], products: data.products.map((p) => ({ ...p, conceptIds: p.conceptIds ?? [] })) };
  } catch {
    return null;
  }
}

// Danh mục của sản phẩm kèm danh mục cha (nếu là danh mục con)
export function categoryPath(categories: ShopCategory[], id: string) {
  const category = categories.find((c) => c.id === id);
  const parent = category?.parentId ? categories.find((c) => c.id === category.parentId) : undefined;
  return { category, parent };
}

// Sản phẩm thuộc danh mục id: đúng danh mục, hoặc thuộc một danh mục con của id
export const inCategory = (categories: ShopCategory[], categoryId: string, id: string) => categoryId === id || categories.find((c) => c.id === categoryId)?.parentId === id;

export const productUrl = (p: Pick<ShopProduct, "slug">) => `/products/${encodeURIComponent(p.slug)}`;

// Gợi ý ở trang chi tiết: mẫu chung concept (dịp lễ) trước, rồi cùng danh mục, thiếu thì thêm mẫu khác; cùng mức thì giữ thứ tự BE (nổi bật trước, mới trước)
export function suggestProducts(all: ShopProduct[], current: ShopProduct, n = 4) {
  const score = (p: ShopProduct) => p.conceptIds.filter((c) => current.conceptIds.includes(c)).length * 2 + (p.categoryId === current.categoryId ? 1 : 0);
  return all
    .filter((p) => p.id !== current.id)
    .map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n)
    .map((r) => r.p);
}

// Liên hệ của shop: tên + SĐT người gửi ở BO › Cài đặt. Lỗi thì null (trang vẫn hiện, chỉ ẩn nút liên hệ)
export async function getShopContact(): Promise<ShopContact | null> {
  if (process.env.SHOP_MOCK === "1") return (await import("@/lib/shop-mock")).mockShopContact;
  try {
    const res = await fetch(`${API_URL}/shop/contact`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(20_000) });
    return res.ok ? ((await res.json()) as ShopContact) : null;
  } catch {
    return null;
  }
}

// SEO: tên sản phẩm kèm "Nến thơm" khi tên chưa có chữ "nến" (vd "Oải Hương" → "Nến thơm Oải Hương") — tiêu đề trang chi tiết, chữ mô tả ảnh
export const seoName = (name: string) => (/nến/i.test(name) ? name : `Nến thơm ${name}`);
// Chữ mô tả ảnh sản phẩm (alt): tên kèm "Nến thơm" + mùi hương — Google Hình ảnh và trình đọc màn hình
export const productAlt = (p: Pick<ShopProduct, "name" | "scent">) => (p.scent ? `${seoName(p.name)}, mùi ${p.scent.trim().replace(/^./, (c) => c.toLowerCase())}` : seoName(p.name));

// Link chat Zalo từ SĐT (bỏ dấu cách, chấm, ngoặc; +84 → 0). Không đủ số thì null — ẩn nút
export function zaloUrl(phone: string | undefined) {
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^84(?=\d{9}$)/, "0");
  return digits.length >= 9 ? `https://zalo.me/${digits}` : null;
}

// Link nhắn Messenger từ link Facebook ở BO › Cài đặt › Mạng xã hội: facebook.com/<trang> → m.me/<trang>, profile.php?id=… → m.me/<id>;
// đã là m.me thì giữ. Không có Facebook / không đọc được tên trang thì null — ẩn mục Messenger
export function messengerUrl(socials: ShopSocial[] | undefined) {
  const s = (socials ?? []).find((x) => x.platform === "facebook" || /(^|\.)(facebook\.com|fb\.com|m\.me)$/i.test(hostOf(x.url)));
  if (!s) return null;
  try {
    const u = new URL(s.url);
    if (/(^|\.)m\.me$/i.test(u.hostname)) return u.toString();
    const id = u.pathname.startsWith("/profile.php") ? u.searchParams.get("id") : u.pathname.split("/").filter(Boolean)[0];
    return id && /^[\w.-]+$/.test(id) && !["pages", "groups", "people", "share"].includes(id) ? `https://m.me/${id}` : null;
  } catch {
    return null;
  }
}
// Máy tính: m.me chuyển sang messenger.com — khách thường chưa đăng nhập ở đó (chỉ đăng nhập facebook.com) → mở khung chat ngay trong Facebook.
// Điện thoại giữ m.me (mở ứng dụng Messenger)
export function messengerWebUrl(mMe: string) {
  const id = mMe.match(/^https:\/\/m\.me\/([\w.-]+)/)?.[1];
  return id ? `https://www.facebook.com/messages/t/${id}` : mMe;
}
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
export const formatPrice = (v: number) => money.format(v);

export const aromaLabels: Record<ShopProduct["aromaLevel"], string> = { soft: "Hương nhẹ", medium: "Hương vừa", strong: "Hương đậm" };
export const sizeLabels: Record<ShopProduct["size"], string> = { small: "Cỡ nhỏ", medium: "Cỡ vừa", big: "Cỡ lớn" };

// Ảnh Cloudinary: chèn tham số để Cloudinary trả đúng cỡ + định dạng tốt nhất (như imageUrl của BO). Ảnh khác giữ nguyên
export function cloudinary(src: string, width: number) {
  if (!src.startsWith("https://res.cloudinary.com/") || !src.includes("/image/upload/")) return src;
  return src.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_fill,g_auto,ar_1:1,w_${width}/`);
}

// Ảnh Cloudinary thu về bề ngang tối đa, giữ nguyên tỉ lệ (không cắt) — dùng cho hero, logo
export function cloudinaryFit(src: string, width: number) {
  if (!src.startsWith("https://res.cloudinary.com/") || !src.includes("/image/upload/")) return src;
  return src.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

// Video Cloudinary (video nền hero): nén tự động, bề ngang tối đa width, luôn MP4 (mọi trình duyệt chạy được). Video khác giữ nguyên
const CLOUD_VIDEO = /^https:\/\/res\.cloudinary\.com\/.+\/video\/upload\//;
export function cloudinaryVideo(src: string, width: number) {
  if (!CLOUD_VIDEO.test(src)) return src;
  return src.replace("/video/upload/", `/video/upload/q_auto,vc_auto,c_limit,w_${width}/`).replace(/\.\w+$/, ".mp4");
}
// Ảnh khung đầu của video Cloudinary — hiện khi video đang tải / không tự phát được
export function cloudinaryPoster(src: string, width: number) {
  if (!CLOUD_VIDEO.test(src)) return undefined;
  return src.replace("/video/upload/", `/video/upload/so_0,q_auto,c_limit,w_${width}/`).replace(/\.\w+$/, ".jpg");
}

// Ngày bán cuối của mẫu theo concept: mọi concept của mẫu đều có ngày kết thúc thì lấy ngày muộn nhất; có concept không giới hạn thì null
export function saleEndsOn(p: ShopProduct, concepts: ShopConcept[]) {
  const mine = concepts.filter((c) => p.conceptIds.includes(c.id));
  if (!mine.length || mine.some((c) => !c.endsOn)) return null;
  return {
    date: mine
      .map((c) => c.endsOn!)
      .sort()
      .at(-1)!,
    names: mine.map((c) => c.name),
  };
}

export const formatDay = (d: string) => d.split("-").reverse().join("/");

// Concept chưa tới ngày mở bán (giờ VN)
const todayVN = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
export const isUpcoming = (c: Pick<ShopConcept, "startsOn">) => !!c.startsOn && c.startsOn > todayVN();

// Ảnh lưu thẳng trong DB dạng data URL (khi chưa cấu hình Cloudinary) có thể vài trăm KB – vài MB mỗi ảnh: nhúng vào HTML danh sách
// thì trang rất nặng. Danh sách, tìm kiếm, gợi ý bỏ các ảnh này (thẻ hiện logo thay thế); trang chi tiết vẫn hiện
export const isDataUrl = (src: string) => src.startsWith("data:");
export const withoutDataImages = (p: ShopProduct): ShopProduct => (p.images.some(isDataUrl) ? { ...p, images: p.images.filter((s) => !isDataUrl(s)) } : p);
export const listable = (d: ShopData): ShopData => ({ ...d, products: d.products.map(withoutDataImages) });
