import { useMemo } from "react";
import type { ProductFormValues } from "@/components/products/product-form";
import { api } from "@/lib/api";
import { createLocalStore, useLocalStore } from "@/lib/local-store";
import { notifyError } from "@/lib/notify";

// Sản phẩm đang thêm dở trong form Thêm sản phẩm (docs/pages/products.md#sản-phẩm-nháp). Một bản nháp cho cả BO,
// giống đơn nháp: chế độ BE lưu ở /api/admin/product-draft (gửi sau khi ngừng gõ 1 giây), không thì trên trình duyệt này.
// Ảnh chưa lưu (data URL) nằm luôn trong nháp, bấm Thêm sản phẩm mới tải lên kho ảnh
export type ProductDraft = { savedAt: string; values: Partial<ProductFormValues> };

const store = createLocalStore<ProductDraft | null>("bo-product-draft-v1", null, undefined, async () => {
  const d = await api<Partial<ProductDraft> | undefined>("GET", "/admin/product-draft");
  return d?.values ? (d as ProductDraft) : null;
});

let timer: ReturnType<typeof setTimeout> | undefined;
const push = (draft: ProductDraft | null) => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    (draft ? api("PUT", "/admin/product-draft", { values: draft.values }) : api("DELETE", "/admin/product-draft")).catch((e: Error) => notifyError(`Chưa lưu được sản phẩm nháp: ${e.message}`));
  }, 1000);
};

// Đọc ngay lúc mở form (không chờ tải)
export const getProductDraft = () => store.get();
// null = xóa nháp
export const saveProductDraft = (draft: ProductDraft | null) => {
  const ok = store.set(draft);
  if (store.online) push(draft);
  return ok;
};

// Có gì để giữ: tên, mô tả, ảnh, giá, nốt hương hoặc phụ kiện khác
export const productDraftHasContent = (v: Partial<ProductFormValues>) =>
  !!(
    v.name?.trim() ||
    v.description?.trim() ||
    v.images?.length ||
    v.price ||
    v.scent?.trim() ||
    !!v.formula?.jarId ||
    !!v.formula?.waxes?.length ||
    !!v.formula?.scents?.length ||
    !!v.formula?.extras?.length
  );

export function useProductDraft() {
  const { data: draft } = useLocalStore<ProductDraft | null>(store);
  return useMemo(() => ({ draft, clear: () => saveProductDraft(null) }), [draft]);
}
