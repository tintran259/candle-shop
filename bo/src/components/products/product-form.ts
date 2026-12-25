// Chuyển qua lại giữa Product và giá trị phẳng của antd Form
import type { CancelledProduct } from "@/lib/cancelled/types";
import { formulaOf, formulaRecipe, waxTypeOf, type Formula } from "@/lib/formula";
import type { MaterialMap } from "@/lib/inventory/stock";
import type { Product, ProductSize, RecipeLine } from "@/lib/products/types";
import { slugify } from "@/lib/slug";

export type ProductFormValues = {
  name: string;
  slug: string;
  description?: string;
  price: number;
  salePrice?: number | null;
  images: string[];
  categoryId?: string;
  conceptIds: string[];
  scent?: string;
  burnTime?: number | null;
  dimensions?: string;
  weight?: number | null;
  readyStock?: number | null;
  // Công thức 1 cây (hũ, sáp, tinh dầu, nguyên liệu khác) — công thức trừ Kho suy ra từ đây
  formula: Formula;
  active: boolean;
  isNew: boolean;
  isFeatured: boolean;
};

// Cỡ lọc trên BO (Nhỏ / Vừa / Lớn) theo dung tích hũ
export function sizeFromCapacity(capacity?: number): ProductSize {
  if (!capacity || capacity <= 150) return "small";
  return capacity <= 220 ? "medium" : "big";
}

// Công thức dựng lại từ recipe đã lưu theo loại nguyên liệu trong Kho
export function toFormValues(p: Product | undefined, map: MaterialMap): ProductFormValues {
  return {
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    description: p?.description,
    price: p?.price ?? 0,
    salePrice: p?.salePrice ?? null,
    images: p?.images ?? [],
    categoryId: p?.categoryId,
    conceptIds: p?.conceptIds ?? [],
    scent: p?.scent,
    burnTime: p?.burnTime ?? null,
    dimensions: p?.dimensions,
    weight: p?.weight ?? null,
    readyStock: p?.readyStock ?? 0,
    formula: formulaOf(p?.recipe, map),
    active: (p?.status ?? "active") === "active",
    isNew: p?.isNew ?? true,
    isFeatured: p?.isFeatured ?? false,
  };
}

// Slug chưa sản phẩm nào dùng (thêm -2, -3… khi trùng)
function freeSlug(name: string, products: Product[]) {
  const base = slugify(name);
  const taken = (slug: string) => products.some((p) => p.slug === slug || p.id === slug);
  let slug = base;
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  return slug;
}

// Nhân bản: chép mọi thông tin + công thức, tên thêm "(bản sao)", tạm ẩn và bỏ Nổi bật để sửa xong mới bán
export function copyProduct(p: Product, products: Product[], map: MaterialMap): ProductFormValues {
  const name = `${p.name} (bản sao)`;
  return { ...toFormValues(p, map), name, slug: freeSlug(name, products), active: false, isFeatured: false, readyStock: 0 };
}

// Điền sẵn form từ nến hủy đơn; slug tự tránh slug đã dùng, công thức lấy từ công thức của nến trên đơn
export function fromCancelled(item: CancelledProduct, products: Product[], recipe: RecipeLine[], map: MaterialMap): ProductFormValues {
  return {
    ...toFormValues(undefined, map),
    name: item.name,
    slug: freeSlug(item.name, products),
    description: item.custom,
    price: item.price,
    images: item.images,
    formula: formulaOf(recipe, map),
    // Các cây của đơn hủy là hàng có sẵn: bán hết mới trừ nguyên liệu
    readyStock: item.quantity,
    // Chỉ có vài cây còn lại: để Tạm ẩn, xem lại rồi mới bật bán
    active: false,
  };
}

const clean = (s?: string) => s?.trim() || undefined;

// map: loại sáp, giờ cháy, cỡ lọc theo hũ trong công thức
export function fromFormValues(v: ProductFormValues, previous: Product | undefined, map: MaterialMap): Product {
  const slug = slugify(v.slug || v.name);
  const recipe = formulaRecipe(v.formula);
  const jar = v.formula.jarId ? map.get(v.formula.jarId) : undefined;
  const capacity = jar?.capacity;
  return {
    // Sản phẩm mới lấy slug làm id; sửa thì giữ id cũ dù đổi slug
    id: previous?.id ?? slug,
    name: v.name.trim(),
    slug,
    description: clean(v.description),
    price: Math.round(v.price ?? 0),
    salePrice: v.salePrice ? Math.round(v.salePrice) : undefined,
    images: v.images ?? [],
    categoryId: v.categoryId ?? "",
    conceptIds: v.conceptIds ?? [],
    // Cỡ lọc (Nhỏ / Vừa / Lớn) không chọn tay: theo dung tích hũ, chưa chọn hũ thì giữ cỡ cũ
    size: capacity ? sizeFromCapacity(capacity) : (previous?.size ?? "medium"),
    scent: clean(v.scent),
    waxType: waxTypeOf(v.formula, map) ?? previous?.waxType,
    // Để trống thì theo giờ cháy đã đo của hũ (Kho)
    burnTime: v.burnTime || jar?.burnHours || undefined,
    dimensions: clean(v.dimensions),
    weight: v.weight ? Math.round(v.weight) : undefined,
    recipe: recipe.length ? recipe : undefined,
    status: v.active ? "active" : "hidden",
    isNew: v.isNew,
    isFeatured: v.isFeatured,
    rating: previous?.rating ?? 0,
    reviewCount: previous?.reviewCount ?? 0,
    sold: previous?.sold ?? 0,
    readyStock: Math.max(0, Math.round(v.readyStock ?? 0)),
    createdAt: previous?.createdAt ?? new Date().toISOString().slice(0, 10),
    updatedAt: previous?.updatedAt ?? new Date().toISOString().slice(0, 10),
  };
}
