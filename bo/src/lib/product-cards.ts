// Thẻ sản phẩm PDF (docs/pages/product-cards.md): mỗi trang một sản phẩm theo mẫu A (ảnh lớn + ảnh nhỏ + khối logo, tên, giá, bảng thông số).
// Phần dữ liệu thuần (không DOM, không react-pdf) để test logic riêng
import type { Category } from "@/lib/products/categories";
import type { Concept } from "@/lib/products/concepts";
import type { Product } from "@/lib/products/types";

export type ProductCard = {
  id: string;
  name: string;
  // Dòng nhỏ trên tên: concept đầu tiên (không ẩn), không có thì danh mục
  eyebrow?: string;
  // Giá đang bán (giá giảm nếu có) + giá gốc gạch khi đang giảm
  price: number;
  oldPrice?: number;
  // Tối đa 2 ảnh: ảnh lớn, ảnh nhỏ
  images: string[];
  // Thông số có giá trị, theo thứ tự cố định
  specs: [string, string][];
};

// Khổ trang A4 ngang và khung ảnh (pt) — mẫu PDF vẽ theo, phần xuất cắt ảnh đúng tỉ lệ này
export const CARD_PAGE = { w: 842, h: 595 };
export const CARD_BIG = { w: 470, h: 330 };
export const CARD_SMALL = { w: 278, h: 196 };

const grams = new Intl.NumberFormat("vi-VN");

export function productCard(p: Product, categories: Category[], concepts: Concept[]): ProductCard {
  const concept = concepts.find((c) => !c.hidden && p.conceptIds?.includes(c.id));
  const category = categories.find((c) => c.id === p.categoryId);
  const specs: [string, string | undefined][] = [
    ["Kích thước", p.dimensions?.trim()],
    ["Trọng lượng", p.weight ? `${grams.format(p.weight)} g` : undefined],
    ["Nốt hương", p.scent?.trim()],
    ["Thời gian cháy", p.burnTime ? `Khoảng ${p.burnTime} giờ` : undefined],
    ["Loại sáp", p.waxType?.trim()],
  ];
  return {
    id: p.id,
    name: p.name,
    eyebrow: concept?.name.vi ?? category?.name.vi,
    price: p.salePrice ?? p.price,
    oldPrice: p.salePrice ? p.price : undefined,
    images: p.images.slice(0, 2),
    specs: specs.filter((s): s is [string, string] => !!s[1]),
  };
}

// Theo thứ tự đã chọn; bỏ id không còn
export function productCards(ids: string[], products: Product[], categories: Category[], concepts: Concept[]): ProductCard[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids.flatMap((id) => {
    const p = byId.get(id);
    return p ? [productCard(p, categories, concepts)] : [];
  });
}

export const productCardsFileName = (date = new Date()) => `the-san-pham-2510-candle-${date.toISOString().slice(0, 10)}.pdf`;
