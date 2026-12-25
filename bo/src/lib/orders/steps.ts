// Đổi trạng thái đơn trên giao diện (giống be/src/orders/order-flow.service.ts) + bước nào làm được ngay từ danh sách
import { SELF_CARRIER } from "@/lib/delivery/types";
import { formatMoney } from "@/lib/format";
import { isDeliveryIssue, isPayLater, nextActionOf, nextStatus, remaining } from "@/lib/orders/labels";
import { shipmentNote } from "@/lib/orders/shipping";
import type { Order, OrderEvent, OrderStatus, Shipment } from "@/lib/orders/types";
import type { Carrier } from "@/lib/settings/types";

const now = () => new Date().toISOString();
// by: người làm
export const addLog = (o: Order, by: string, status: OrderStatus, note?: string, kind: OrderEvent["kind"] = "status") => [...o.history, { at: now(), kind, status, note, by }];

// Ghi nhận đã thu phần còn lại
const collect = (o: Order, by: string): Order => {
  const amount = remaining(o);
  if (!amount) return o;
  const payment = { id: `pay-${Date.now()}`, provider: "cod" as const, amount, status: "success" as const, createdAt: now() };
  return { ...o, payments: [...o.payments, payment], history: addLog(o, by, o.status, `Thu nốt ${amount.toLocaleString("vi-VN")} ₫ khi giao`, "payment") };
};

// Khoản đang chờ khách trả (cọc / đủ)
export const waitingPayment = (o: Order) => o.payments.find((p) => p.status === "pending");

// Khoản đang chờ thành đã nhận; received: số thực nhận khi khác số dự kiến
const receive = (o: Order, by: string, received?: number): Order => {
  const waiting = waitingPayment(o);
  const changed = received !== undefined && waiting && waiting.amount !== received;
  return {
    ...o,
    payments: o.payments.map((p) => (p.status === "pending" ? { ...p, status: "success" as const, amount: p === waiting ? (received ?? p.amount) : p.amount } : p)),
    history: changed ? addLog(o, by, o.status, `Thực nhận ${formatMoney(received)} (dự kiến ${formatMoney(waiting.amount)})`, "payment") : o.history,
  };
};

// Sang bước kế tiếp; khách đã nhận nghĩa là đã thu đủ. extra: trường ghi kèm, vd giá vốn chốt lúc Bắt đầu làm
export function advanced(current: Order, by: string, extra?: Partial<Order>, received?: number): Order {
  const to = nextStatus(current.status);
  if (!to) return current;
  const o = to === "completed" ? collect(current, by) : to === "paid" ? receive(current, by, received) : current;
  return { ...o, ...extra, status: to, history: addLog(o, by, to) };
}

export const shipped = (o: Order, by: string, shipment: Shipment): Order =>
  o.status === "ready" ? { ...o, status: "shipping", shipment, shippingCost: (o.shippingCost ?? 0) + (shipment.cost ?? 0), history: addLog(o, by, "shipping", shipmentNote(shipment)) } : o;

// Đơn Shop tự giao: Bắt đầu giao không cần mã vận đơn, phí. undefined = phải nhập ở hộp Giao cho vận chuyển
export function selfShipment(o: Order, carriers: Carrier[]): Shipment | undefined {
  if (o.carrier?.id !== SELF_CARRIER) return undefined;
  const carrier = carriers.find((c) => c.id === SELF_CARRIER);
  return carrier && !carrier.requireCode ? { carrierId: SELF_CARRIER, carrier: carrier.name, at: now() } : undefined;
}

// Bước kế tiếp làm ngay được từ danh sách / hàng loạt (docs/pages/orders.md#chuyển-bước-hàng-loạt): không đụng tới tiền, không phải nhập gì.
// label: tên bước; skip: lý do phải mở đơn. blocked: lý do chưa Bắt đầu làm được (thiếu nguyên liệu, sản phẩm đã xóa)
export function quickStep(o: Order, carriers: Carrier[], blocked?: string): { label: string; skip?: undefined } | { skip: string; label?: undefined } {
  const label = nextActionOf(o);
  if (isDeliveryIssue(o.status)) return { skip: "giao lỗi, mở đơn để xử lý" };
  if (!label) return { skip: "không còn bước tiếp theo" };
  if (o.status === "pending" && !isPayLater(o)) return { skip: "cần xác nhận tiền đã nhận" };
  if (o.status === "paid" && blocked) return { skip: blocked };
  if (o.status === "ready" && !selfShipment(o, carriers)) return { skip: "cần nhập mã vận đơn, phí vận chuyển" };
  if (o.status === "shipping" && remaining(o) > 0) return { skip: `còn thu ${formatMoney(remaining(o))}` };
  return { label };
}
