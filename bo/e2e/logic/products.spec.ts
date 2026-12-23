// Sản phẩm trưng bày: bộ lọc, sắp xếp, chuyển form, nguyên liệu theo công thức (docs/pages/products.md)
import { expect, test } from "@playwright/test";
import { copyProduct, fromCancelled, fromFormValues, sizeFromCapacity, toFormValues } from "@/components/products/product-form";
import { describeFormula, emptyFormula, formulaOf, formulaRecipe, scentOf, type Formula } from "@/lib/formula";
import type { CancelledProduct } from "@/lib/cancelled/types";
import { toMap, type MaterialMap } from "@/lib/inventory/stock";
import type { Material } from "@/lib/inventory/types";
import { availableMap, heldNeeds, linesNeeds, shortages } from "@/lib/orders/materials";
import type { Order } from "@/lib/orders/types";
import { applyFilters, defaultFilters } from "@/lib/products/filters";
import { discountPercent } from "@/lib/products/labels";
import { sampleProducts as mockProducts } from "@/lib/products/sample";
import { mockInventory } from "@/lib/inventory/mock";

const mats = mockInventory.materials;
const mmap = toMap(mats);
import type { Product } from "@/lib/products/types";

const names = (list: Product[]) => list.map((p) => p.name);
const filter = (over: Partial<typeof defaultFilters>) => names(applyFilters(mockProducts, { ...defaultFilters, ...over }));

test.describe("Bộ lọc và sắp xếp", () => {
  test("Trạng thái Đang bán / Tạm ẩn", () => {
    expect(filter({ status: "hidden" })).toEqual(["Lavender Dream"]);
    expect(filter({ status: "active" })).toHaveLength(7);
  });
  test("Danh mục và kích thước lọc cùng nhau", () => {
    expect(filter({ categoryId: "parfum" }).sort()).toEqual(["Moon Morning", "Moonlight Aurora", "Woman Secret"]);
    expect(filter({ categoryId: "parfum", size: "big" })).toEqual(["Moonlight Aurora"]);
  });
  test("Tìm không dấu theo tên hoặc slug", () => {
    expect(filter({ q: "MOON" }).sort()).toEqual(["Moon Morning", "Moonlight Aurora"]);
    expect(filter({ q: "citrus-bloom" })).toEqual(["Citrus Bloom"]);
  });
  test("5 cách sắp xếp", () => {
    expect(filter({ sort: "newest" })[0]).toBe("Woman Secret");
    expect(filter({ sort: "bestseller" })[0]).toBe("Moon Morning");
    // Giá tăng dần theo giá thực bán (giá giảm nếu có)
    expect(filter({ sort: "price-asc" }).slice(0, 2)).toEqual(["Vanilla Relax", "Citrus Bloom"]);
    expect(filter({ sort: "price-desc" })[0]).toMatch(/Beach Sunshine|Moonlight Aurora/);
    expect(filter({ sort: "featured" }).slice(0, 3).sort()).toEqual(["Brown Relac", "Moon Morning", "Vanilla Relax"]);
  });
  test("Phần trăm giảm làm tròn, không giảm thì 0", () => {
    expect(discountPercent({ price: 925_000, salePrice: 825_000 })).toBe(11);
    expect(discountPercent({ price: 500_000 })).toBe(0);
    expect(discountPercent({ price: 500_000, salePrice: 600_000 })).toBe(0);
  });
});

test.describe("Chuyển form ↔ sản phẩm", () => {
  test("Sản phẩm mới: slug từ tên, làm tròn giá, bỏ khoảng trắng, chưa có công thức thì không lưu mảng rỗng", () => {
    const p = fromFormValues(
      { ...toFormValues(undefined, mmap), name: "  Nến Hoa Nhài ", slug: "", price: 500_400.6, salePrice: null, images: ["a.png"], scent: "  ", categoryId: "nature" },
      undefined,
      mmap,
    );
    expect(p).toMatchObject({ id: "nen-hoa-nhai", slug: "nen-hoa-nhai", name: "Nến Hoa Nhài", price: 500_401, salePrice: undefined, scent: undefined, recipe: undefined, status: "active", sold: 0 });
  });
  test("Sửa sản phẩm giữ id và số liệu dù đổi slug", () => {
    const old = mockProducts[0];
    const p = fromFormValues({ ...toFormValues(old, mmap), slug: "brown-relac-2" }, old, mmap);
    expect(p).toMatchObject({ id: old.id, slug: "brown-relac-2", sold: old.sold, rating: old.rating, createdAt: old.createdAt });
  });
  test("Tạm ẩn khi tắt Đang bán", () => {
    expect(fromFormValues({ ...toFormValues(mockProducts[0], mmap), active: false }, mockProducts[0], mmap).status).toBe("hidden");
  });
  test("Mở sản phẩm cũ rồi lưu lại: công thức dựng lại từ recipe, không đổi lượng", () => {
    for (const old of mockProducts.filter((p) => p.recipe?.length)) {
      const back = fromFormValues(toFormValues(old, mmap), old, mmap).recipe ?? [];
      const sorted = (l: { materialId: string; quantity: number }[]) => [...l].sort((x, y) => x.materialId.localeCompare(y.materialId));
      expect(sorted(back), old.name).toEqual(sorted(old.recipe!));
    }
  });
  test("Tạo từ nến hủy đơn: slug tự tránh slug đã có, công thức dựng lại theo loại nguyên liệu", () => {
    const item = { name: "Brown Relac", price: 700_000, images: ["x.png"], custom: "Hũ thủy tinh · Sáp dừa" } as CancelledProduct;
    const recipe = [
      { materialId: "jar-clear-glass-150", quantity: 1 },
      { materialId: "wax-soy", quantity: 100 },
    ];
    const v = fromCancelled(item, mockProducts, recipe, mmap);
    expect(v).toMatchObject({
      slug: "brown-relac-2",
      price: 700_000,
      description: "Hũ thủy tinh · Sáp dừa",
      formula: { jarId: "jar-clear-glass-150", wax: 100, waxes: [{ materialId: "wax-soy", percent: 100 }] },
    });
  });
  test("Nhân bản: chép công thức + thông tin, tên thêm (bản sao), slug mới, tạm ẩn, bỏ Nổi bật", () => {
    const old = mockProducts.find((p) => p.isFeatured && p.recipe?.length)!;
    const v = copyProduct(old, mockProducts, mmap);
    expect(v).toMatchObject({ name: `${old.name} (bản sao)`, price: old.price, categoryId: old.categoryId, images: old.images, active: false, isFeatured: false });
    expect(mockProducts.some((p) => p.slug === v.slug)).toBe(false);
    expect(formulaRecipe(v.formula).length).toBe(old.recipe!.length);
  });
  test("Công thức: hũ → cỡ, sáp chia %, tinh dầu = sáp × tỉ lệ, loại sáp, giờ cháy theo hũ", () => {
    const map = toMap(mats.map((m) => (m.id === "jar-clear-glass-200" ? { ...m, fill: 160, burnHours: 35 } : m)));
    const formula: Formula = {
      jarId: "jar-clear-glass-200",
      wax: 160,
      waxes: [
        { materialId: "wax-soy", percent: 50 },
        { materialId: "wax-coconut", percent: 50 },
      ],
      load: 0.08,
      scents: [{ materialId: "oil-vanilla", percent: 100 }],
      extras: [
        { materialId: "wick-cotton", quantity: 1 },
        { materialId: "box-gift", quantity: 1 },
      ],
    };
    const v = { ...toFormValues(undefined, map), name: "A", images: ["a.png"], categoryId: "nature", formula };
    const p = fromFormValues(v, undefined, map);
    expect(p.recipe).toEqual([
      { materialId: "jar-clear-glass-200", quantity: 1 },
      { materialId: "wax-soy", quantity: 80 },
      { materialId: "wax-coconut", quantity: 80 },
      { materialId: "oil-vanilla", quantity: 12.8 },
      { materialId: "wick-cotton", quantity: 1 },
      { materialId: "box-gift", quantity: 1 },
    ]);
    expect(p).toMatchObject({ size: "medium", waxType: "Sáp đậu nành + Sáp dừa", burnTime: 35 });
    expect(formulaOf(p.recipe, map)).toEqual(formula);
    expect(describeFormula(formula, map)).toBe("Hũ thủy tinh trong 200ml · 160 g sáp: Sáp đậu nành 50% + Sáp dừa 50% · Tinh dầu Vanilla (8%) · Bấc cotton · Hộp quà cứng kèm thiệp");
    expect(sizeFromCapacity(150)).toBe("small");
    expect(sizeFromCapacity(250)).toBe("big");
  });
});

test.describe("Nguyên liệu theo công thức", () => {
  const mat = (id: string, stock: number, tracked = true) => ({ id, name: id, category: "wax", unit: "g", tracked, stock, lowStock: 0, updatedAt: "" }) as Material;
  const map: MaterialMap = toMap([mat("wax-soy", 1000), mat("jar", 5), mat("no-scent", 0, false)]);
  const products = [
    {
      id: "a",
      recipe: [
        { materialId: "wax-soy", quantity: 200 },
        { materialId: "jar", quantity: 1 },
        { materialId: "no-scent", quantity: 1 },
      ],
    },
    { id: "old" },
  ] as Product[];
  const source = { map, products };

  test("Trừ theo công thức × số lượng, bỏ nguyên liệu không theo dõi tồn", () => {
    expect([...linesNeeds([{ productId: "a", quantity: 3 }], source)]).toEqual([
      ["wax-soy", 600],
      ["jar", 3],
    ]);
  });
  test("Sản phẩm chưa có công thức không giữ, không trừ Kho", () => {
    expect(linesNeeds([{ productId: "old", quantity: 5 }], source).size).toBe(0);
  });
  test("Công thức lưu trên đơn được dùng thay cho công thức hiện tại của sản phẩm", () => {
    expect(linesNeeds([{ productId: "a", recipe: [{ materialId: "wax-soy", quantity: 50 }], quantity: 2 }], source).get("wax-soy")).toBe(100);
  });
  test("Chỉ đơn Đã thanh toán giữ nguyên liệu, phần còn lại là số dùng được", () => {
    const order = (status: Order["status"]) => ({ status, items: [{ productId: "a", quantity: 2 }] }) as unknown as Order;
    const held = heldNeeds([order("paid"), order("pending"), order("producing"), order("cancelled")], source);
    expect(held.get("wax-soy")).toBe(400);
    const usable = availableMap(map, held);
    expect(usable.get("wax-soy")?.stock).toBe(600);
    expect(map.get("wax-soy")?.stock).toBe(1000);
    // 4 cây cần 800g sáp, 4 hũ; dùng được 600g sáp, 3 hũ
    expect(shortages(linesNeeds([{ productId: "a", quantity: 4 }], source), usable).map((s) => [s.m.id, s.need])).toEqual([
      ["wax-soy", 800],
      ["jar", 4],
    ]);
    expect(shortages(linesNeeds([{ productId: "a", quantity: 3 }], source), usable)).toEqual([]);
  });
});

test("Nốt hương gợi ý = tên tinh dầu đã chọn (bỏ chữ Tinh dầu), nhiều nhất đứng trước, không ghi %", () => {
  const f = (scents: Formula["scents"]) => ({ ...emptyFormula(), wax: 100, scents });
  expect(scentOf(f([]), mmap)).toBeUndefined();
  expect(scentOf(f([{ materialId: "oil-vanilla", percent: 100 }]), mmap)).toBe("Vanilla");
  expect(
    scentOf(
      f([
        { materialId: "oil-vanilla", percent: 30 },
        { materialId: "oil-lavender", percent: 70 },
      ]),
      mmap,
    ),
  ).toBe("Lavender, Vanilla");
});
