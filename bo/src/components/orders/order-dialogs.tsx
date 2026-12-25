import { App } from "antd";
import { ReceivedModal } from "@/components/orders/received-modal";
import { DuplicateModal } from "@/components/orders/duplicate-modal";
import { ComplaintModal } from "@/components/orders/order-complaint";
import { DeliveryFailModal, ReceiveBackModal, ResendModal, ShipModal } from "@/components/orders/order-delivery";
import type { OrdersApi } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { afterSave } from "@/lib/local-store";
import { statusMeta, statusOf } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";
import { useDrawerTarget } from "@/lib/use-open-param";

export type OrderDialog = "fail" | "back" | "resend" | "complaint" | "ship" | "duplicate" | "received";

// Các hộp thoại xử lý đơn ở khối Tiến độ (order-process.tsx)
export function OrderDialogs({ dialog, order, api, onClose }: { dialog: OrderDialog | null; order: Order; api: OrdersApi; onClose: () => void }) {
  const { message } = App.useApp();
  const { settings } = useSettings();
  // Mỗi lần mở là một form mới: mã vận đơn, lý do gõ dở ở đơn trước không nằm lại trong đơn sau
  const { key: dialogKey } = useDrawerTarget(dialog && `${order.id}:${dialog}`);
  return (
    <>
      <ReceivedModal
        key={`received:${dialogKey}`}
        open={dialog === "received"}
        order={order}
        onClose={onClose}
        onConfirm={(received) => {
          api.advance(order.id, undefined, received);
          onClose();
          afterSave(() => message.success(`Đơn ${order.code}: ${statusOf("paid", order).label}`));
        }}
      />
      <DeliveryFailModal
        key={`fail:${dialogKey}`}
        open={dialog === "fail"}
        order={order}
        max={settings.maxDeliveryAttempts}
        onClose={onClose}
        onConfirm={(reason) => {
          api.failDelivery(order.id, reason, settings.maxDeliveryAttempts);
          onClose();
          afterSave(() => message.warning(`Đã ghi nhận giao không thành đơn ${order.code}`));
        }}
      />
      <ReceiveBackModal
        key={`back:${dialogKey}`}
        open={dialog === "back"}
        order={order}
        onClose={onClose}
        onConfirm={(condition, note, returnFee) => {
          api.receiveReturn(order.id, condition, note, returnFee);
          onClose();
          afterSave(() => message.success(`Đơn ${order.code}: ${statusMeta.returned.label}`));
        }}
      />
      {dialog === "complaint" && <ComplaintModal open order={order} api={api} onClose={onClose} />}
      {dialog === "duplicate" && <DuplicateModal order={order} onClose={onClose} />}
      <ShipModal
        key={`ship:${dialogKey}`}
        open={dialog === "ship"}
        order={order}
        orders={api.orders}
        carriers={settings.carriers}
        onClose={onClose}
        onConfirm={(shipment) => {
          api.ship(order.id, shipment);
          onClose();
          afterSave(() => message.success(`Đơn ${order.code}: ${statusMeta.shipping.label}`));
        }}
      />
      <ResendModal
        key={`resend:${dialogKey}`}
        open={dialog === "resend"}
        order={order}
        orders={api.orders}
        carriers={settings.carriers}
        fee={settings.resendFee}
        onClose={onClose}
        onConfirm={(fee, shipment) => {
          api.resend(order.id, fee, shipment);
          onClose();
          afterSave(() => message.success(`Đã gửi lại đơn ${order.code} qua ${shipment.carrier}`));
        }}
      />
    </>
  );
}
