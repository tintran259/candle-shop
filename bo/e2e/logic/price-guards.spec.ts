// Chỗ có thể bán lỗ âm thầm: nến theo yêu cầu giá nhập tay, sản phẩm sau khi giá nhập đổi, mã giảm giá trên đơn, cọc đơn nhỏ
// (docs/pages/products.md#giá-vốn, docs/pages/orders.md#giá-vốn)
import { expect, test } from "@playwright/test";
import { mockInventory } from "@/lib/inventory/mock";
import { toMap } from "@/lib/inventory/stock";
import { depositAmount, goodsCheck, orderTotals } from "@/lib/orders/create";
import { belowCost, depositCheck, depositLoss, lowMargin, priceCheck, suggestFullPrice, suggestPrice } from "@/lib/pricing";
import { applyFilters, defaultFilters } from "@/lib/products/filters";
import { productPriceCheck, productsToReview } from "@/lib/products/pricing";
import { sampleProducts } from "@/lib/products/sample";

const map = toMap(mockInventory.materials);
const review50 = { minMargin: 50, depositPercent: 50, shipping: 30_000 };

test.describe("Nến theo yêu cầu: giá nhập tay so với giá vốn công thức", () => {
  test("Giá gợi ý = vốn × hệ số, ít nhất đủ lãi tối thiểu, làm tròn lên 5.000 ₫", () => {
    expect(suggestPrice(60_000, { priceMarkup: 2.5, minMargin: 50 })).toBe(150_000);
    // Hệ số thấp hơn mức lãi: 60.000 / (1 − 0,7) = 200.000
    expect(suggestPrice(60_000, { priceMarkup: 2, minMargin: 70 })).toBe(200_000);
    expect(suggestPrice(61_000, { priceMarkup: 2.5, minMargin: 0 })).toBe(155_000);
  });
  test("Giá thấp hơn vốn / lãi dưới mức thì báo; thiếu giá nhập thì vốn chưa đủ", () => {
    expect(belowCost(priceCheck(50_000, 60_000, []))).toBe(true);
    expect(lowMargin(priceCheck(100_000, 60_000, []), 50)).toBe(true);
    expect(lowMargin(priceCheck(150_000, 60_000, []), 50)).toBe(false);
    expect(priceCheck(150_000, 60_000, []).margin).toBeCloseTo(0.6);
  });
});

test.describe("Khách chỉ cọc rồi không nhận hàng", () => {
  const s = { priceMarkup: 2.5, minMargin: 50, depositPercent: 50, shipping: 30_000 };
  test("Cọc − nguyên liệu − ship ước tính; giá thấp nhất để không lỗ làm tròn lên 5.000 ₫", () => {
    // Bán 200.000, nguyên liệu 90.000: cọc 100.000 − 90.000 − 30.000 = −20.000
    const d = depositCheck(200_000, 90_000, s);
    expect(d).toMatchObject({ deposit: 100_000, cost: 90_000, shipping: 30_000, left: -20_000, minPrice: 240_000 });
    expect(depositLoss(d)).toBe(true);
    // Bán 240.000: cọc 120.000 vừa đủ bù → không lỗ
    expect(depositLoss(depositCheck(240_000, 90_000, s))).toBe(false);
    // Cọc 30%: cần (90.000 + 30.000) / 0,3 = 400.000
    expect(depositCheck(0, 90_000, { depositPercent: 30, shipping: 30_000 }).minPrice).toBe(400_000);
  });
  test("Giá gợi ý lấy mức cao nhất: hệ số, lãi tối thiểu, đủ bù khi bỏ cọc", () => {
    // 90.000 × 2,5 = 225.000; lãi 50% → 180.000; bỏ cọc → 240.000
    expect(suggestFullPrice(90_000, s)).toBe(240_000);
    // Nguyên liệu 20.000: hệ số 50.000, bỏ cọc (20.000 + 30.000) / 0,5 = 100.000
    expect(suggestFullPrice(20_000, s)).toBe(100_000);
    // Miễn phí giao: theo hệ số
    expect(suggestFullPrice(90_000, { ...s, shipping: 0 })).toBe(225_000);
  });
  test("Sản phẩm bỏ cọc thì lỗ vào danh sách cần xem lại dù lãi đủ", () => {
    const brown = sampleProducts.find((p) => p.id === "brown-relac")!;
    const cost = productPriceCheck(brown, map)!.floor;
    // Giá đủ lãi 50% nhưng cọc không bù nổi nguyên liệu + 30.000 ship
    const price = Math.ceil((cost * 2) / 1000) * 1000;
    const p = { ...brown, price, salePrice: undefined };
    const review = productsToReview([p], map, { ...review50, shipping: 1_000_000 });
    expect(review.get(brown.id)?.deposit.left).toBeLessThan(0);
    expect(productsToReview([p], map, { ...review50, shipping: 0 }).size).toBe(0);
  });
});

test.describe("Sản phẩm trưng bày: giá bán so với giá vốn hiện tại", () => {
  const brown = sampleProducts.find((p) => p.id === "brown-relac")!;
  test("Giá giảm được dùng để so; chưa có công thức thì không kiểm tra", () => {
    const c = productPriceCheck({ ...brown, price: 500_000, salePrice: 1_000 }, map)!;
    expect(c.price).toBe(1_000);
    expect(belowCost(c)).toBe(true);
    expect(productPriceCheck({ ...brown, recipe: undefined }, map)).toBeNull();
  });
  test("Giá nhập tăng sau khi tạo sản phẩm → sản phẩm vào danh sách cần xem lại; lọc chỉ các sản phẩm này", () => {
    expect(productsToReview(sampleProducts, map, review50).size).toBe(0);
    // Giá nhập mọi nguyên liệu tăng 20 lần
    const pricey = toMap(mockInventory.materials.map((m) => (m.unitCost === undefined ? m : { ...m, unitCost: m.unitCost * 20 })));
    const review = productsToReview(sampleProducts, pricey, review50);
    expect(review.size).toBeGreaterThan(0);
    const shown = applyFilters(sampleProducts, { ...defaultFilters, review: true }, review);
    expect(shown.map((p) => p.id).sort()).toEqual([...review.keys()].sort());
  });
});

test.describe("Đơn hàng: tiền hàng sau giảm giá so với giá vốn", () => {
  test("Không tính phí giao; giảm giá làm tiền hàng thấp hơn vốn thì báo", () => {
    const totals = orderTotals([{ kind: "product", price: 300_000, quantity: 1 }], 30_000, "full", 250_000, 50);
    const c = goodsCheck(totals, 80_000);
    expect(c.price).toBe(50_000);
    expect(belowCost(c)).toBe(true);
    const fine = goodsCheck(orderTotals([{ kind: "product", price: 300_000, quantity: 1 }], 30_000, "full", 0, 50), 80_000);
    expect(belowCost(fine)).toBe(false);
    expect(lowMargin(fine, 50)).toBe(false);
    expect(lowMargin(goodsCheck({ subtotal: 100_000, discount: 0 }, 60_000), 50)).toBe(true);
  });
});

test("Cọc: làm tròn tới nghìn, ít nhất 1.000 ₫, không quá tổng", () => {
  expect(depositAmount(765_000, 50)).toBe(383_000);
  expect(depositAmount(1_400, 50)).toBe(1_000);
  expect(depositAmount(900, 50)).toBe(900);
  expect(depositAmount(0, 50)).toBe(0);
  expect(depositAmount(500_000, 0)).toBe(0);
});
