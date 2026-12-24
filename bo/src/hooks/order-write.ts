// Tạo / sửa đơn từ form (docs/pages/orders.md#gửi-đơn): khác các thao tác khác, chờ BE nhận mới đổi giao diện.
// BE từ chối thì ném lỗi để form giữ dữ liệu đã nhập
import { ordersStore as store, rememberOrders } from "@/hooks/orders-store";
import { reloadCustomers } from "@/hooks/use-customers";
import { reloadDiscounts } from "@/hooks/use-discounts";
import { reloadInventory } from "@/hooks/use-inventory";
import { api } from "@/lib/api";
import { staffName } from "@/lib/auth";
import { upsert } from "@/lib/local-store";
import { applyEdit, type EditOrderInput } from "@/lib/orders/edit";
import { createOrder, editOrder } from "@/lib/orders/remote";
import type { Order } from "@/lib/orders/types";

// Đơn tạo tại BO: thêm lên đầu danh sách, trả đơn của BE (mã do BE cấp)
export const create = async (order: Order) => {
  try {
    return await store.send(
      order,
      () => createOrder(order).then((r) => r.order),
      (o) => upsert(o, true),
    );
  } finally {
    void Promise.all([reloadInventory(), reloadCustomers(), reloadDiscounts()]);
  }
};

// Sửa đơn sau khi tạo. Trả danh sách thay đổi (rỗng = không đổi gì, không gửi)
export const edit = async (id: string, input: EditOrderInput) => {
  const order = store.get().find((o) => o.id === id);
  if (!order) return [];
  const { order: next, changes } = applyEdit(order, input, staffName());
  if (!changes.length) return changes;
  try {
    await store.send(next, () => editOrder(id, input).then((r) => r.order), upsert);
    return changes;
  } catch (e) {
    // Có thể máy khác vừa đổi đơn (vd đã Bắt đầu làm): lấy riêng đơn này, không tải lại cả kho — đơn rời kho thì form đang sửa bị đóng
    if (store.online)
      api<Order>("GET", `/admin/orders/${id}`)
        .then((o) => rememberOrders([o]))
        .catch(() => undefined);
    throw e;
  } finally {
    void Promise.all([reloadInventory(), reloadCustomers(), reloadDiscounts()]);
  }
};
