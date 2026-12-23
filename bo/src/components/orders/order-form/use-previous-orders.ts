import type { FormInstance } from "antd";
import { useEffect, useMemo, useRef } from "react";
import type { OrderFormValues } from "@/components/orders/order-form/model";
import { useOrderList } from "@/hooks/orders-store";
import { phoneKey } from "@/lib/customers/stats";
import { useDebounced } from "@/lib/use-server-page";

// Đơn trước của khách theo SĐT đang nhập (BE lọc theo SĐT, đợi ngừng gõ; mới nhất trước) — số đơn trước, giao lỗi, lượt dùng mã.
// Chọn khách có sẵn (customerId) mà ô địa chỉ còn trống: điền địa chỉ giao của đơn gần nhất khi tải xong
export function usePreviousOrders(form: FormInstance<OrderFormValues>, phone: string, customerId?: string, excludeId?: string) {
  const asked = useDebounced(phone);
  const { orders } = useOrderList(asked.length >= 9 ? { phone: asked } : null, (all) => all.filter((o) => phoneKey(o.customer.phone) === asked));
  const previous = useMemo(() => (phone ? orders.filter((o) => o.id !== excludeId && phoneKey(o.customer.phone) === phone) : []), [orders, phone, excludeId]);
  const filled = useRef<string | undefined>(undefined);
  useEffect(() => {
    const last = previous[0];
    if (!customerId || !last || filled.current === customerId) return;
    filled.current = customerId;
    if (!form.getFieldValue("address")) form.setFieldsValue({ address: last.shippingAddress, area: last.shippingArea });
  }, [customerId, previous, form]);
  return previous;
}
