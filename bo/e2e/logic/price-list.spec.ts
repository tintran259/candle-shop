// Bảng giá sỉ PDF (docs/pages/price-list.md): giá sỉ = giá lẻ − % chiết khấu, nguyên liệu bán lại = giá nhập × đơn vị bán + % lời,
// làm tròn, chỉ sản phẩm đang bán, bỏ nguyên liệu chưa có giá / nháp, không lộ giá nhập
import { expect, test } from "@playwright/test";
import type { Material } from "@/lib/inventory/types";
import { buildPriceList, discountRisks, instagramHandle, materialMarkupRisk, materialSections, priceListFileName, productSection, productSections, roundPrice, wholesaleOf } from "@/lib/price-list";
import { defaultCategories } from "@/lib/products/categories";
import { sampleProducts } from "@/lib/products/sample";

const mat = (over: Partial<Material>): Material => ({ id: "m", name: "M", category: "wax", unit: "g", tracked: true, stock: 0, lowStock: 0, updatedAt: "2026-12-01", ...over });

test("Làm tròn giá: từ 10.000 ₫ tròn nghìn, dưới đó tròn trăm; giá sỉ = giá lẻ − %", () => {
  expect(roundPrice(693_750)).toBe(694_000);
  expect(roundPrice(5_850)).toBe(5_900);
  expect(wholesaleOf(925_000, 25)).toBe(694_000);
  expect(wholesaleOf(600_000, 0)).toBe(600_000);
});

test("Sản phẩm: chỉ đang bán, theo thứ tự danh mục rồi tên, mô tả gọn", () => {
  const products = [...sampleProducts, { ...sampleProducts[0], id: "an", name: "Ẩn", status: "hidden" as const }];
  const sec = productSection(products, defaultCategories, 20);
  expect(sec.rows.map((r) => r.id)).not.toContain("an");
  expect(sec.rows).toHaveLength(sampleProducts.filter((p) => p.status === "active").length);
  const order = sec.rows.map((r) => defaultCategories.findIndex((c) => r.meta?.startsWith(c.name.vi)));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  const first = sec.rows[0];
  expect(first.wholesale).toBe(wholesaleOf(first.retail, 20));
  expect(first.meta).not.toMatch(/Cỡ (nhỏ|vừa|lớn)/);
  // Mô tả dùng kích thước nhập tay (không còn Nhỏ / Vừa / Lớn)
  const sized = productSection([{ ...sampleProducts[0], dimensions: "8 × 8 × 9 cm" }], defaultCategories, 0);
  expect(sized.rows[0].meta).toContain("8 × 8 × 9 cm");
});

test("Nguyên liệu bán lại: giá nhập × kg / 100 ml / cái + % lời; bỏ chưa có giá, nháp; không có giá nhập trong kết quả", () => {
  const materials = [
    mat({ id: "soy", name: "Sáp đậu nành", unit: "g", unitCost: 90 }), // 90 ₫/g → 90.000 ₫/kg
    mat({ id: "oil", name: "Tinh dầu", category: "fragrance", unit: "ml", unitCost: 1500 }), // 150.000 ₫/100 ml
    mat({ id: "jar", name: "Hũ", category: "vessel", unit: "pcs", unitCost: 35_000, capacity: 200 }),
    mat({ id: "free", name: "Chưa giá", unitCost: undefined }),
    mat({ id: "draft", name: "Nháp", unitCost: 50, draft: true }),
    mat({ id: "wick", name: "Bấc", category: "wick", unit: "pcs", unitCost: 1000 }),
  ];
  const secs = materialSections(materials, ["wax", "fragrance", "vessel"], 30, 20);
  // Theo thứ tự nhóm của Kho: Hũ & nắp, Sáp, Tinh dầu; Bấc không chọn thì không có
  expect(secs.map((s) => s.title)).toEqual(["Hũ & nắp", "Sáp", "Tinh dầu"]);
  const all = secs.flatMap((s) => s.rows);
  expect(all.map((r) => r.id).sort()).toEqual(["jar", "oil", "soy"]);
  expect(all.find((r) => r.id === "soy")).toMatchObject({ unit: "kg", retail: 117_000, wholesale: 94_000 });
  expect(all.find((r) => r.id === "oil")).toMatchObject({ unit: "100 ml", retail: 195_000, wholesale: 156_000 });
  expect(all.find((r) => r.id === "jar")).toMatchObject({ unit: "cái", meta: "200 ml", retail: 46_000, wholesale: 37_000 });
  // Không lộ giá nhập
  expect(JSON.stringify(secs)).not.toContain("unitCost");
});

test("Gộp phần theo lựa chọn; phần trống bị bỏ; tên file theo ngày", () => {
  const data = { products: sampleProducts, categories: defaultCategories, materials: [mat({ unitCost: 90 })] };
  const base = { title: "Bảng giá sỉ", discount: 20, products: true, materials: false, markup: 30, categories: ["wax" as const] };
  expect(buildPriceList(base, data).map((s) => s.title)).toEqual(["Nến thơm"]);
  expect(buildPriceList({ ...base, materials: true }, data).map((s) => s.title)).toEqual(["Nến thơm", "Sáp"]);
  expect(buildPriceList({ ...base, products: false, materials: true, categories: ["wick"] }, data)).toEqual([]);
  expect(priceListFileName(new Date("2026-12-01T05:00:00Z"))).toBe("bang-gia-si-2510-candle-2026-12-01.pdf");
});

test("Instagram ở dải đầu PDF: lấy từ Cài đặt › Mạng xã hội, không có thì @2510.candle", () => {
  const ig = (url: string, enabled = true) => ({ platform: "instagram", url, enabled });
  expect(instagramHandle([])).toBe("2510.candle");
  expect(instagramHandle([ig("https://www.instagram.com/abc.shop/?hl=vi")])).toBe("abc.shop");
  expect(instagramHandle([ig("https://instagram.com/@xyz")])).toBe("xyz");
  expect(instagramHandle([ig("https://instagram.com/off", false)])).toBe("2510.candle");
});

test("Cảnh báo chiết khấu: lỗ / lãi mỏng theo giá vốn công thức, chiết khấu tối đa không lỗ, bỏ qua sản phẩm chưa kiểm tra được", () => {
  const base = sampleProducts[0];
  const map = new Map([
    ["wax", mat({ id: "wax", unitCost: 100 })],
    ["nocost", mat({ id: "nocost" })],
  ]);
  // Vốn 100.000 ₫: giá 130.000 (lời 30%) và 200.000; một sản phẩm chưa công thức, một nguyên liệu chưa giá nhập, một ngừng bán
  const products = [
    { ...base, id: "a", name: "A", status: "active" as const, price: 130_000, recipe: [{ materialId: "wax", quantity: 1000 }] },
    { ...base, id: "b", name: "B", status: "active" as const, price: 200_000, recipe: [{ materialId: "wax", quantity: 1000 }] },
    { ...base, id: "c", name: "C", status: "active" as const, price: 90_000, recipe: [] },
    { ...base, id: "d", name: "D", status: "active" as const, price: 90_000, recipe: [{ materialId: "nocost", quantity: 1 }] },
    { ...base, id: "e", name: "E", status: "hidden" as const, price: 1_000, recipe: [{ materialId: "wax", quantity: 1000 }] },
  ];
  const at = (discount: number) => discountRisks(products, map, discount);
  // 20%: A giá sỉ 104.000, lãi ~3,8% → lãi mỏng; B 160.000 lãi 37,5% → ổn
  expect(at(20).risks).toEqual([{ id: "a", name: "A", wholesale: 104_000, cost: 100_000, margin: 4_000 / 104_000, loss: false }]);
  expect(at(20).unchecked).toBe(2);
  expect(at(20).maxSafe).toBe(23);
  // 25%: A 97.500 → 98.000 < vốn → lỗ
  expect(at(25).risks.map((r) => [r.id, r.loss])).toEqual([["a", true]]);
  // 10%: A 117.000, lãi ~14,5% → không cảnh báo
  expect(at(10).risks).toEqual([]);
});

test("Concept lên đầu: mỗi concept một phần (thứ tự trang Concept, kèm thời gian bán), rồi Nến thơm phần còn lại; không lặp, bỏ concept ẩn / đã kết thúc", () => {
  const [a, b, c, d, e] = sampleProducts.filter((p) => p.status === "active");
  const products = [
    { ...a, conceptIds: ["tet", "noel"] },
    { ...e, conceptIds: ["tet"] },
    { ...b, conceptIds: ["noel"] },
    { ...c, conceptIds: ["old"] },
    { ...d, conceptIds: ["secret"] },
  ];
  const concepts = [
    { id: "noel", name: { vi: "Noel", en: "Christmas" }, color: "red", hidden: false, startsOn: "2020-12-01", endsOn: "2099-12-26" },
    { id: "tet", name: { vi: "Tết", en: "Tet" }, color: "gold", hidden: false },
    { id: "old", name: { vi: "Hè 2020", en: "Summer" }, color: "blue", hidden: false, endsOn: "2020-08-31" },
    { id: "secret", name: { vi: "Ẩn", en: "Hidden" }, color: "blue", hidden: true },
  ];
  const secs = productSections(products, defaultCategories, concepts, 20);
  expect(secs.map((s) => [s.kind, s.title, s.subtitle])).toEqual([
    ["concept", "Noel", "01/12/2020 – 26/12/2099"],
    ["concept", "Tết", undefined],
    ["product", "Nến thơm", undefined],
  ]);
  // a thuộc cả Tết và Noel → chỉ ở Noel (concept đứng trước trên trang Concept)
  expect(secs[0].rows.map((r) => r.id).sort()).toEqual([a.id, b.id].sort());
  expect(secs[1].rows.map((r) => r.id)).toEqual([e.id]);
  const all = secs.flatMap((s) => s.rows.map((r) => r.id));
  expect(new Set(all).size).toBe(all.length);
  expect(secs.at(-1)!.rows.map((r) => r.id)).toContain(c.id);
  expect(secs.at(-1)!.rows.map((r) => r.id)).toContain(d.id);
});

test("Cảnh báo nguyên liệu: % lời không bù đủ % chiết khấu → giá sỉ thấp hơn giá nhập; % lời tối thiểu để hòa vốn / còn lãi 10%", () => {
  // Giá nhập 100 ₫/g → 100.000 ₫/kg
  const ms = [mat({ id: "a", unitCost: 100 }), mat({ id: "b", unitCost: 100, draft: true }), mat({ id: "c", category: "wick", unit: "pcs", unitCost: 2000 })];
  // Lời 0%, chiết khấu 20%: sỉ 80.000 < 100.000 → lỗ (bỏ nháp, bỏ nhóm không chọn)
  expect(materialMarkupRisk(ms, ["wax"], 0, 20)).toEqual({ total: 1, loss: 1, thin: 0, breakEven: 25, safe: 39 });
  // Lời 30%: 130.000 × 0,8 = 104.000 → lãi ~3,8% → lãi mỏng
  expect(materialMarkupRisk(ms, ["wax"], 30, 20)).toMatchObject({ loss: 0, thin: 1 });
  // Lời 50%: kg 150.000 × 0,8 = 120.000, bấc 3.000 × 0,8 = 2.400 → cùng lãi ~16,7% → ổn
  expect(materialMarkupRisk(ms, ["wax", "wick"], 50, 20)).toMatchObject({ total: 2, loss: 0, thin: 0 });
  // Không chiết khấu: hòa vốn ở 0%
  expect(materialMarkupRisk(ms, ["wax"], 0, 0)).toMatchObject({ loss: 0, breakEven: 0, safe: 12 });
});
