// Kích thước trang chủ web thu nhỏ trong khung xem trước (components/site-theme/preview-page.tsx, preview-hero.tsx): bề ngang trang, chiều cao hero,
// phần chữ + nút dưới ly nến (điện thoại). Thanh thông báo, thanh điều hướng cao như fe/src/components/site-header.module.css
export const PAGE = {
  desktop: { w: 1280, hero: 800, text: 0 },
  mobile: { w: 390, hero: 740, text: 212 },
};
export const ANNOUNCE_H = 28;
export const BAR_H = 76;
export type Device = keyof typeof PAGE;

// Thẻ Xưởng nến trong khung xem trước — chọn như BE (be/src/shop/shop.module.ts home()): mẫu chọn ở giao diện còn bán trên web (Đang bán,
// danh mục hiện, đúng mùa) theo thứ tự — đủ 3 thì lấy hết (hơn 3: băng chuyền), thiếu thì bù mẫu nổi bật rồi mẫu khác (tối đa 3).
// Web không có thẻ mẫu giả: 1–2 mẫu thì canh giữa, không có mẫu nào thì báo "Mẫu nến mới đang được cập nhật" + nút liên hệ
export type PreviewCard = { id: string; name: string; category: string; price: number; image?: string };
type CardProduct = { id: string; name: string; price: number; salePrice?: number; images: string[]; categoryId: string; status: string; isFeatured: boolean; conceptIds?: string[] };

export function previewCards(
  productIds: string[] | undefined,
  products: CardProduct[],
  categories: { id: string; hidden: boolean; name: { vi: string } }[],
  onWeb: (p: CardProduct) => boolean,
): PreviewCard[] {
  const listed = products.filter((p) => p.status === "active" && categories.some((c) => c.id === p.categoryId && !c.hidden) && onWeb(p));
  const picked = (productIds ?? []).flatMap((id) => listed.find((p) => p.id === id) ?? []);
  const rest = listed.filter((p) => !picked.includes(p));
  const cards = picked.length >= 3 ? picked : [...picked, ...rest.filter((p) => p.isFeatured), ...rest.filter((p) => !p.isFeatured)].slice(0, 3);
  return cards.map((p) => ({ id: p.id, name: p.name, category: categories.find((c) => c.id === p.categoryId)?.name.vi ?? "", price: p.salePrice ?? p.price, image: p.images[0] }));
}

// Màu, font của trang chủ web (fe/src/app/globals.css) dùng trong khung xem trước
export const C = {
  cream: "#f5f2e9",
  mist: "#eee9de",
  ink: "#312d28",
  muted: "#615e54",
  wine: "oklch(33% 0.122 20)", // = đỏ của hero, cũng là nền dải thông báo
  copper: "#876042",
  rule: "#bbb4a4",
  // Hero ly nến + thanh điều hướng
  paper: "#fefbfb",
  red: "oklch(33% 0.122 20)",
  redDim: "oklch(23% 0.088 20)",
  dim: "oklch(68% 0.035 25)",
  soft: "oklch(86% 0.035 20)", // lời mời thắp (--soft)
};
export const serif = "'Cormorant Garamond', 'Times New Roman', serif";
export const sans = "Inter, system-ui, sans-serif";
export const heroSerif = "'Noto Serif Display', Georgia, serif";
export const heroSans = "'Hanken Grotesk', system-ui, sans-serif";
// Đường viền ly trong khung ảnh vuông (chép từ .onJar ở fe/src/components/sections/hero-scene.module.css)
export const JAR_OUTLINE =
  "polygon(71.4% 60.5%, 71.1% 61.9%, 70.8% 63.2%, 70.6% 64.6%, 70.4% 65.9%, 70.2% 67.3%, 69.8% 68.7%, 69.4% 70%, 68.8% 71.3%, 68% 72.5%, 67% 73.5%, 65.9% 74.4%, 64.7% 75.2%, 63.5% 75.8%, 62.2% 76.3%, 60.9% 76.8%, 59.6% 77.2%, 58.4% 77.6%, 57.3% 78%, 56% 78.2%, 54.8% 78.5%, 53.6% 78.6%, 52.4% 78.7%, 51.2% 78.8%, 50% 78.8%, 48.8% 78.8%, 47.6% 78.7%, 46.4% 78.7%, 45.2% 78.5%, 44% 78.3%, 42.7% 78%, 41.5% 77.7%, 40.3% 77.3%, 39% 76.9%, 37.7% 76.5%, 36.4% 75.9%, 35.2% 75.3%, 33.9% 74.6%, 32.7% 73.7%, 31.7% 72.7%, 30.9% 71.5%, 30.3% 70.2%, 29.8% 68.8%, 29.5% 67.4%, 29.2% 66%, 29.1% 64.6%, 28.8% 63.3%, 28.6% 61.9%, 28.6% 60.5%, 28.4% 59.1%, 28.2% 57.6%, 28.2% 56.1%, 28.3% 54.7%, 28.4% 53.1%, 28.3% 51.5%, 28.2% 49.7%, 28.3% 47.9%, 28.7% 46.2%, 29.1% 44.4%, 29.7% 42.7%, 31.1% 41.5%, 32.7% 40.8%, 34.3% 40.1%, 36% 39.5%, 37.6% 39%, 39.2% 38.6%, 40.8% 38.2%, 42.4% 38.1%, 44% 38%, 45.5% 38%, 47.1% 38.1%, 48.5% 38.2%, 50% 38.3%, 51.4% 38.4%, 52.9% 38.5%, 54.4% 38.4%, 55.9% 38.5%, 57.5% 38.4%, 59.1% 38.4%, 60.9% 38.5%, 62.5% 38.8%, 64.1% 39.4%, 65.6% 40.1%, 67.1% 41%, 68.6% 41.8%, 69.9% 43%, 70.6% 44.7%, 71.1% 46.4%, 71.4% 48.1%, 71.3% 50%, 71.4% 51.6%, 71.5% 53.2%, 71.4% 54.7%, 71.6% 56.2%, 71.8% 57.6%, 71.8% 59%)";
