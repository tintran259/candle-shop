import { OrderCreateDrawer } from "@/components/orders/order-create-drawer";
import { OrderDrawer } from "@/components/orders/order-drawer";
import { PrintHost } from "@/components/orders/order-print";
import type { OrdersApi } from "@/hooks/use-orders";
import { useDrawerTarget, useOpenParam } from "@/lib/use-open-param";

// Chi tiết đơn (?order=id) + sửa đơn (?edit=id) mở ngay trên trang đang đứng (vd Giao đơn) — đóng thì ở lại trang đó, không sang Đơn hàng
export function OrderDetailHost({ api }: { api: OrdersApi }) {
  const [openId, setOpenId] = useOpenParam("order");
  const { shown } = useDrawerTarget(openId);
  const [editId, setEditId] = useOpenParam("edit");
  const { shown: editShown, key: editKey } = useDrawerTarget(editId);
  const editing = editShown ? api.orders.find((o) => o.id === editShown) : undefined;
  return (
    <>
      <OrderDrawer open={!!openId} order={api.orders.find((o) => o.id === shown)} api={api} onClose={() => setOpenId(null)} onEdit={setEditId} />
      {editing && <OrderCreateDrawer key={`edit:${editKey}`} open={!!editId} order={editing} onClose={() => setEditId(null)} />}
      <PrintHost />
    </>
  );
}
