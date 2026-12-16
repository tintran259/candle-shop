// Thẻ sản phẩm PDF (docs/pages/product-cards.md): dữ liệu mỗi thẻ — concept / danh mục, giá giảm, tối đa 2 ảnh, thông số bỏ dòng trống, theo thứ tự chọn
import { expect, test } from "@playwright/test";
import { productCard, productCards, productCardsFileName } from "@/lib/product-cards";
import { defaultCategories } from "@/lib/products/categories";
import { defaultConcepts } from "@/lib/products/concepts";
import { sampleProducts } from "@/lib/products/sample";

const base = sampleProducts[0];

test("Thẻ: concept đầu tiên (không ẩn) rồi mới tới danh mục; giá giảm + giá gốc; tối đa 2 ảnh", () => {
  const p = { ...base, conceptIds: ["noel"], salePrice: base.price - 10_000, images: ["a.jpg", "b.jpg", "c.jpg"] };
  expect(productCard(p, defaultCategories, defaultConcepts)).toMatchObject({ eyebrow: "Noel", price: base.price - 10_000, oldPrice: base.price, images: ["a.jpg", "b.jpg"] });
  const hidden = defaultConcepts.map((c) => ({ ...c, hidden: true }));
  const cat = defaultCategories.find((c) => c.id === base.categoryId)!.name.vi;
  expect(productCard(p, defaultCategories, hidden).eyebrow).toBe(cat);
  const plain = productCard({ ...base, salePrice: undefined, conceptIds: [] }, defaultCategories, defaultConcepts);
  expect(plain).toMatchObject({ eyebrow: cat, price: base.price });
  expect(plain.oldPrice).toBeUndefined();
});

test("Thông số: đủ thứ tự, bỏ dòng trống, trọng lượng có dấu chấm nghìn", () => {
  const full = productCard({ ...base, dimensions: " 8 × 8 × 9 cm ", weight: 1200, scent: "Cam, Quế", burnTime: 40, waxType: "Sáp đậu nành" }, defaultCategories, defaultConcepts);
  expect(full.specs).toEqual([
    ["Kích thước", "8 × 8 × 9 cm"],
    ["Trọng lượng", "1.200 g"],
    ["Nốt hương", "Cam, Quế"],
    ["Thời gian cháy", "Khoảng 40 giờ"],
    ["Loại sáp", "Sáp đậu nành"],
  ]);
  const bare = productCard({ ...base, dimensions: "  ", weight: undefined, scent: undefined, burnTime: undefined, waxType: undefined }, defaultCategories, defaultConcepts);
  expect(bare.specs).toEqual([]);
});

test("Danh sách theo thứ tự chọn, bỏ id không còn; tên file", () => {
  const [a, b] = sampleProducts;
  expect(productCards([b.id, "khong-co", a.id], sampleProducts, defaultCategories, defaultConcepts).map((c) => c.id)).toEqual([b.id, a.id]);
  expect(productCardsFileName(new Date("2026-12-16T10:00:00Z"))).toBe("the-san-pham-2510-candle-2026-12-16.pdf");
});
