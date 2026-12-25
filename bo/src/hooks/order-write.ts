// Tạo / sửa đơn từ form (docs/pages/orders.md#gửi-đơn): khác các thao tác khác, chờ BE nhận mới đổi giao diện.
// BE từ chối thì ném lỗi để form giữ dữ liệu đã nhập
import { ordersStore as store, rememberOrders } from "@/hooks/orders-store";
import { reloadCustomers } from "@/hooks/use-customers";
import { releaseDiscount, reloadDiscounts } from "@/hooks/use-discounts";
import { reloadInventory, restoreOrder } from "@/hooks/use-inventory";
import { reloadProducts, returnReady } from "@/hooks/use-products";
import { api } from "@/lib/api";
import { staffName } from "@/lib/auth";
import { upsert } from "@/lib/local-store";
import { applyEdit, type EditOrderInput } from "@/lib/orders/edit";
import { cancelledDuplicate } from "@/lib/orders/duplicates";
import { createOrder, editOrder } from "@/lib/orders/remote";
import type { Order } from "@/lib/orders/types";

// Đơn tạo tại BO: thêm lên đầu danh sách, trả đơn của BE (mã do BE cấp)
export const create = async (order: Order, allowShort?: boolean) => {
  try {
    return await store.send(
      order,
      () => createOrder(order, allowShort).then((r) => r.order),
      (o) => upsert(o, true),
    );
  } catch (e) {
    // Lỗi máy chủ có thể xảy ra sau khi đơn đã ghi: tải lại đơn để bấm lại thì cảnh báo trùng (recentDuplicate) thấy đơn đó
    void store.reload();
    throw e;
  } finally {
    void Promise.all([reloadInventory(), reloadCustomers(), reloadDiscounts(), reloadProducts()]);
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
    void Promise.all([reloadInventory(), reloadCustomers(), reloadDiscounts(), reloadProducts()]);
  }
};

// Hủy đơn Hoàn tất do nhập trùng với original. Trả số nguyên liệu được hoàn về Kho (BE tự hoàn Kho, trả lượt mã)
export const cancelDuplicate = async (order: Order, original: Order) => {
  let restored = 0;
  try {
    await store.send(
      cancelledDuplicate(order, original, staffName()),
      async () => {
        const r = await api<{ order: Order; restored: number }>("POST", `/admin/orders/${order.id}/cancel-duplicate`, { originalId: original.id });
        restored = r.restored;
        return r.order;
      },
      upsert,
    );
    if (!store.online) {
      restored = restoreOrder(order.code);
      returnReady(order);
      if (order.discountCode) releaseDiscount(order.discountCode);
    }
    return restored;
  } finally {
    void Promise.all([reloadInventory(), reloadCustomers(), reloadDiscounts(), reloadProducts()]);
  }
};
