// Kích thước trang chủ web thu nhỏ trong khung xem trước (components/site-theme/preview-page.tsx, preview-hero.tsx): bề ngang trang, chiều cao hero,
// phần chữ + nút dưới hũ nến (điện thoại). Thanh thông báo, thanh điều hướng cao như fe/src/components/site-header.module.css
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
  // Hero hũ nến + thanh điều hướng
  paper: "#fefbfb",
  red: "oklch(33% 0.122 20)",
  redDim: "oklch(23% 0.088 20)",
  dim: "oklch(68% 0.035 25)",
};
export const serif = "'Cormorant Garamond', 'Times New Roman', serif";
export const sans = "Inter, system-ui, sans-serif";
export const heroSerif = "'Noto Serif Display', Georgia, serif";
export const heroSans = "'Hanken Grotesk', system-ui, sans-serif";
// Đường viền hũ trong khung ảnh vuông (chép từ .onJar ở fe/src/components/sections/hero-scene.module.css)
export const JAR_OUTLINE =
  "polygon(71.9% 55%, 71.7% 57.1%, 71.7% 59.3%, 71.8% 61.6%, 71.7% 64%, 71.4% 66.5%, 70.8% 68.9%, 69.6% 71.1%, 67.8% 72.8%, 65.9% 74.3%, 63.7% 75.5%, 61.5% 76.6%, 59.3% 77.4%, 57% 78.1%, 54.7% 78.6%, 52.4% 78.9%, 50% 78.8%, 47.7% 78.8%, 45.3% 78.7%, 42.9% 78.3%, 40.6% 77.7%, 38.3% 77%, 36% 76%, 33.8% 74.7%, 32% 73%, 30.6% 70.9%, 29.7% 68.6%, 29% 66.2%, 28.6% 63.9%, 28.6% 61.5%, 28.5% 59.3%, 28.4% 57.1%, 28% 55%, 27.7% 52.8%, 27.6% 50.5%, 27.8% 48.3%, 28.2% 46%, 29% 43.8%, 31.3% 42.5%, 33.5% 41.5%, 35.5% 40.5%, 37.4% 39.6%, 39.2% 38.9%, 41.1% 38.3%, 43% 38%, 44.8% 37.8%, 46.5% 37.6%, 48.3% 37.6%, 50% 37.5%, 51.7% 37.6%, 53.4% 37.7%, 55.1% 38.1%, 56.8% 38.6%, 58.5% 39.2%, 60.3% 39.6%, 62.4% 39.9%, 64.8% 40.2%, 67.5% 40.7%, 69.5% 42%, 70.9% 43.9%, 71.7% 46%, 72.2% 48.3%, 72.3% 50.6%, 72.1% 52.8%)";
