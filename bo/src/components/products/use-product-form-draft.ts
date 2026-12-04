import type { FormInstance } from "antd";
import { useEffect, useRef, useState } from "react";
import type { ProductFormValues } from "@/components/products/product-form";
import { getProductDraft, productDraftHasContent, saveProductDraft } from "@/hooks/use-product-draft";

// Sản phẩm nháp (docs/pages/products.md#sản-phẩm-nháp): chỉ khi Thêm sản phẩm (không phải sửa, không phải tạo từ nến hủy đơn).
// Mở form thì điền tiếp bản đang dở; nhập đến đâu tự lưu đến đó (chờ ngừng gõ 0,4 giây), đóng form vẫn giữ; thêm xong thì xóa nháp
export function useProductFormDraft(form: FormInstance<ProductFormValues>, drafting: boolean) {
  const [restored] = useState(() => (drafting ? getProductDraft() : null));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastSaved = useRef("");

  const saveNow = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const values = form.getFieldsValue(true) as Partial<ProductFormValues>;
    const json = productDraftHasContent(values) ? JSON.stringify(values) : "";
    if (json === lastSaved.current) return;
    lastSaved.current = json;
    saveProductDraft(json ? { savedAt: new Date().toISOString(), values } : null);
  };

  // Gọi sau mỗi thay đổi của form
  const touch = () => {
    if (!drafting) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(saveNow, 400);
  };
  // Đóng form: ghi ngay phần vừa gõ
  const flush = () => {
    if (drafting && timer.current) saveNow();
  };
  // Thêm xong hoặc bỏ nháp
  const clear = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    lastSaved.current = "";
    saveProductDraft(null);
  };

  // Rời trang khi drawer đang mở: vẫn ghi phần vừa gõ
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  useEffect(() => () => flushRef.current(), []);

  return { restored, touch, flush, clear };
}
