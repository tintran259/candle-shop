import { slugify } from "@/lib/craft/groups";
import { sorters, type SortKey } from "@/lib/products/labels";
import type { Product, ProductSize } from "@/lib/products/types";

export type ProductFilters = {
  q: string;
  status: "all" | "active" | "hidden";
  categoryId?: string;
  conceptId?: string;
  size?: ProductSize;
  sort: SortKey;
  // Chỉ sản phẩm cần xem lại giá (thấp hơn vốn / lãi dưới mức)
  review?: boolean;
};

export const defaultFilters: ProductFilters = { q: "", status: "all", sort: "newest" };
export type ViewMode = "table" | "grid";

// Tìm không phân biệt dấu: "nen moon" khớp "Moon Morning". review: id các sản phẩm cần xem lại giá.
// family: id danh mục và các con của nó — lọc theo danh mục cha gồm cả sản phẩm của danh mục con
export function applyFilters(list: Product[], f: ProductFilters, review?: ReadonlyMap<string, unknown>, family?: (id: string) => string[]) {
  const q = slugify(f.q);
  const cats = f.categoryId ? new Set(family ? family(f.categoryId) : [f.categoryId]) : undefined;
  return list
    .filter((p) => f.status === "all" || p.status === f.status)
    .filter((p) => !cats || cats.has(p.categoryId))
    .filter((p) => !f.conceptId || !!p.conceptIds?.includes(f.conceptId))
    .filter((p) => !f.size || p.size === f.size)
    .filter((p) => !f.review || !!review?.has(p.id))
    .filter((p) => !q || slugify(p.name).includes(q) || p.slug.includes(q))
    .sort(sorters[f.sort]);
}
