import { useMemo } from "react";
import { reloadCancelled } from "@/hooks/use-cancelled-products";
import { reloadDiscounts } from "@/hooks/use-discounts";
import { reloadInventory } from "@/hooks/use-inventory";
import { reloadProducts } from "@/hooks/use-products";
import { api } from "@/lib/api";
import { create, edit } from "@/hooks/order-write";
import { ordersStore } from "@/hooks/orders-store";
import { upsert, useLocalStore } from "@/lib/local-store";
import { orderAction, shipBody } from "@/lib/orders/remote";
import { cancelOutcomeLabels, faultLabels, refundFor, returnConditionLabels } from "@/lib/orders/labels";
import { recordComplaint } from "@/lib/orders/complaint";
import { addLog, advanced, shipped } from "@/lib/orders/steps";
import { shipmentNote, shipmentText } from "@/lib/orders/shipping";
import type { CancelFault, CancelOutcome, ComplaintResolution, Order, OrderEvent, OrderStatus, Refund, ReturnCondition, Shipment } from "@/lib/orders/types";
import { staffName } from "@/lib/auth";

// Đơn hàng: /api/admin/orders (docs/api.md#đơn-hàng). Mỗi thao tác đổi ngay trên giao diện (tính như cũ), gọi BE rồi lấy đơn BE trả về;
// BE tự giữ / trừ / hoàn Kho, đếm lượt mã, tạo hồ sơ khách, sản phẩm hủy đơn nên tải lại các kho đó sau thao tác.
// Kho đơn trong máy: hooks/orders-store.ts (chế độ BE chỉ giữ đơn còn việc + đơn vừa mở)
const store = ordersStore;
// Danh sách đơn hiện tại (đọc ngay sau thao tác, vd nhập Excel nhiều đơn liền nhau)
export const currentOrders = () => store.get();

const now = () => new Date().toISOString();

// Thao tác chỉ đụng tới store nên để ngoài hook — giữ nguyên tham chiếu giữa các lần render.
// request: gọi BE, trả đơn sau khi đổi; after: tải lại kho khác bị BE đổi theo
export const patch = (id: string, fn: (o: Order) => Order, request?: () => Promise<Order>, after?: () => unknown) =>
  store.sync(
    store.get().map((o) => (o.id === id ? { ...fn(o), updatedAt: now() } : o)),
    request &&
      (async () => {
        const saved = await request();
        void after?.();
        return upsert(saved);
      }),
  );

// Như patch nhưng chờ BE nhận mới đổi (form có ảnh chứng từ: lỗi thì form giữ nguyên)
const patchWait = (id: string, fn: (o: Order) => Order, request: () => Promise<Order>) =>
  store.commit(
    (list) => list.map((o) => (o.id === id ? { ...fn(o), updatedAt: now() } : o)),
    async () => upsert(await request()),
  );

const log = (o: Order, status: OrderStatus, note?: string, kind?: OrderEvent["kind"]) => addLog(o, staffName(), status, note, kind);

// Bắt đầu làm: BE trừ Kho, lấy nến có sẵn của sản phẩm
const afterStart = () => Promise.all([reloadInventory(), reloadProducts()]);
const statusNow = (id: string) => store.get().find((o) => o.id === id)?.status;

// Chuyển sang bước kế tiếp. received: số tiền thực nhận khi xác nhận đã thanh toán
const advance = (id: string, extra?: Partial<Order>, received?: number) =>
  patch(
    id,
    (o) => advanced(o, staffName(), extra, received),
    () => orderAction(id, "POST", "advance", { received }),
    statusNow(id) === "paid" ? afterStart : undefined,
  );

// Giao cho vận chuyển (Chờ giao → Đang giao) kèm đơn vị và mã vận đơn
const ship = (id: string, shipment: Shipment) =>
  patch(
    id,
    (o) => shipped(o, staffName(), shipment),
    () => orderAction(id, "POST", "ship", shipBody(shipment)),
  );

// Chuyển bước hàng loạt: chờ BE nhận từng đơn, bị từ chối thì ném lỗi để báo đúng đơn nào (hooks/use-quick-steps.ts)
export const advanceWait = async (id: string, extra?: Partial<Order>, shipment?: Shipment) => {
  const starting = statusNow(id) === "paid";
  await patchWait(
    id,
    (o) => (shipment ? shipped(o, staffName(), shipment) : advanced(o, staffName(), extra)),
    () => (shipment ? orderAction(id, "POST", "ship", shipBody(shipment)) : orderAction(id, "POST", "advance", {})),
  );
  if (starting) void afterStart();
};

// Sửa đơn vị / mã vận đơn của lượt giao hiện tại
const updateShipment = (id: string, shipment: Shipment) =>
  patch(
    id,
    (o) => ({
      ...o,
      shipment,
      // Sửa phí của lượt này: bù phần chênh vào tổng phí đã trả
      shippingCost: (o.shippingCost ?? 0) - (o.shipment?.cost ?? 0) + (shipment.cost ?? 0),
      history: log(o, o.status, `Đổi vận chuyển: ${o.shipment ? `${shipmentNote(o.shipment)} → ` : ""}${shipmentNote(shipment)}`, "delivery"),
    }),
    () => orderAction(id, "PUT", "shipment", shipBody(shipment)),
  );

// Hoàn một phần (thu dư sau khi sửa đơn): khoản âm kèm ảnh chứng từ
const refundPart = (id: string, refund: { amount: number; images: string[]; note?: string }) =>
  patchWait(
    id,
    (o) => ({
      ...o,
      payments: [
        ...o.payments,
        { id: `pay-${Date.now().toString(36)}`, provider: "cod", amount: -Math.round(refund.amount), status: "success", kind: "refund", images: refund.images, note: refund.note, createdAt: now() },
      ],
      history: log(o, o.status, `Hoàn ${refund.amount.toLocaleString("vi-VN")} ₫ tiền thu dư`, "payment"),
    }),
    () => orderAction(id, "POST", "refund-overpaid", { amount: Math.round(refund.amount), images: refund.images, note: refund.note }),
  );

// picks, readyDate: các cây gửi bù và ngày làm xong của đơn gửi bù (gửi BE dựng đơn gửi bù)
export type ComplaintInput = {
  reason: string;
  images: string[];
  resolution: ComplaintResolution;
  refundAmount?: number;
  refundImages?: string[];
  refundNote?: string;
  replacement?: Order;
  picks?: { itemId: string; quantity: number }[];
  readyDate?: string;
};

// Khiếu nại sau khi giao; gửi bù thì tạo luôn đơn gửi bù
const complain = async (id: string, input: ComplaintInput) => {
  const order = store.get().find((o) => o.id === id);
  if (!order) throw new Error("không tìm thấy đơn.");
  const updated = recordComplaint(order, { ...input, by: staffName() });
  const { reason, images, resolution, refundAmount, refundImages, refundNote, picks, readyDate } = input;
  const apply = (list: Order[]) => [...(input.replacement ? [input.replacement] : []), ...list.map((o) => (o.id === id ? updated : o))];
  return store.commit(apply, async () => {
    await api("POST", `/admin/orders/${id}/complaints`, { reason, images, resolution, refundAmount, refundImages, refundNote, ...(resolution === "resend" && { picks, readyDate }) });
    // Đơn gửi bù do BE tạo (id, mã của BE) — tải lại cả danh sách
    return "reload";
  });
};

// refund: số tiền sẽ hoàn (admin sửa từ gợi ý, 0 = không hoàn); bỏ trống thì tính theo lỗi
export type CancelInput = { reason: string; outcome?: CancelOutcome; fault?: CancelFault; refund?: number };

const cancel = (id: string, { reason, outcome, fault, refund }: CancelInput) =>
  patch(
    id,
    (o) => {
      const note = [reason, outcome && cancelOutcomeLabels[outcome], fault && faultLabels[fault]].filter(Boolean).join(" · ");
      return {
        ...o,
        status: "cancelled",
        cancelReason: reason,
        cancelOutcome: outcome,
        cancelFault: fault,
        refundDue: (fault && (refund ?? refundFor(o, fault))) || undefined,
        history: log(o, "cancelled", note),
      };
    },
    async () => (await api<{ order: Order }>("POST", `/admin/orders/${id}/cancel`, { reason, outcome, fault, refund })).order,
    () => Promise.all([reloadInventory(), reloadCancelled(), reloadDiscounts(), reloadProducts()]),
  );

const recordRefund = (id: string, refund: Omit<Refund, "at" | "by">) =>
  patchWait(
    id,
    (o) => ({ ...o, refund: { ...refund, at: now(), by: staffName() }, history: log(o, o.status, `Đã hoàn ${refund.amount.toLocaleString("vi-VN")} ₫ cho khách`, "payment") }),
    () => orderAction(id, "POST", "refund", { amount: Math.round(refund.amount), images: refund.images, note: refund.note }),
  );

// Giao không thành; hết số lần giao thì tự chuyển hoàn về
const failDelivery = (id: string, reason: string, max: number) =>
  patch(
    id,
    (o) => {
      const deliveryAttempts = (o.deliveryAttempts ?? 0) + 1;
      const failed: Order = { ...o, status: "delivery_failed", deliveryAttempts, deliveryIssue: reason, history: log(o, "delivery_failed", `Lần ${deliveryAttempts}/${max}: ${reason}`) };
      return deliveryAttempts < max ? failed : { ...failed, status: "returning", history: log(failed, "returning", `Hết ${max} lần giao`) };
    },
    () => orderAction(id, "POST", "delivery-failed", { reason }),
  );

const redeliver = (id: string) =>
  patch(
    id,
    (o) => ({
      ...o,
      status: "shipping",
      history: log(o, "shipping", [`Giao lại lần ${(o.deliveryAttempts ?? 0) + 1}`, o.shipment && shipmentText(o.shipment)].filter(Boolean).join(" · "), "delivery"),
    }),
    () => orderAction(id, "POST", "redeliver"),
  );

const startReturn = (id: string) =>
  patch(
    id,
    (o) => ({ ...o, status: "returning", history: log(o, "returning") }),
    () => orderAction(id, "POST", "return"),
  );

// returnFee: phí hoàn hàng shop trả đơn vị vận chuyển, cộng vào chi phí vận chuyển
const receiveReturn = (id: string, returnCondition: ReturnCondition, returnNote?: string, returnFee = 0) =>
  patch(
    id,
    (o) => ({
      ...o,
      status: "returned",
      returnCondition,
      returnNote,
      shippingCost: returnFee ? (o.shippingCost ?? 0) + returnFee : o.shippingCost,
      history: log(o, "returned", [returnConditionLabels[returnCondition], returnNote, returnFee && `phí hoàn hàng ${returnFee.toLocaleString("vi-VN")} ₫`].filter(Boolean).join(" · ")),
    }),
    () => orderAction(id, "POST", "receive-return", { condition: returnCondition, note: returnNote, returnFee }),
  );

// Hàng về shop rồi gửi lại: chọn lại đơn vị, mã vận đơn mới, chuyển thẳng Đang giao. Đếm lại số lần giao, phí cộng vào đơn.
// Lịch sử giữ mã của lượt giao trước
const resend = (id: string, fee: number, shipment: Shipment) =>
  patch(
    id,
    (o) => ({
      ...o,
      status: "shipping",
      shipment,
      shippingCost: (o.shippingCost ?? 0) + (shipment.cost ?? 0),
      deliveryAttempts: 0,
      deliveryIssue: undefined,
      returnCondition: undefined,
      returnNote: undefined,
      shippingFee: o.shippingFee + fee,
      total: o.total + fee,
      resendFee: (o.resendFee ?? 0) + fee,
      history: log(o, "shipping", `Gửi lại đơn · khách trả thêm ${fee.toLocaleString("vi-VN")} ₫ · ${shipmentNote(shipment)}`, "delivery"),
    }),
    () => orderAction(id, "POST", "resend", { ...shipBody(shipment), fee }),
  );

const reschedule = (id: string, readyDate: string) =>
  patch(
    id,
    (o) => ({ ...o, readyDate, history: log(o, o.status, `Ngày làm xong mới: ${readyDate.split("-").reverse().join("/")}`, "schedule") }),
    () => orderAction(id, "PATCH", "ready-date", { readyDate }),
  );

// Gắn / bỏ nhãn đơn thử: báo cáo, số liệu khách và số Đã đặt của sản phẩm đổi theo
const setTest = (id: string, isTest: boolean) =>
  patch(
    id,
    (o) => ({ ...o, isTest: isTest || undefined, history: log(o, o.status, isTest ? "Đánh dấu đơn thử, không tính vào báo cáo" : "Bỏ nhãn đơn thử, tính lại vào báo cáo", "edit") }),
    () => orderAction(id, "PATCH", "test", { isTest }),
    reloadProducts,
  );

const setInternalNote = (id: string, internalNote: string) =>
  patch(
    id,
    (o) => ({ ...o, internalNote: internalNote.trim() || undefined }),
    () => orderAction(id, "PATCH", "internal-note", { internalNote }),
  );

const reset = () => store.set(null);

export function useOrders() {
  const { data: orders, loading } = useLocalStore(store);
  return useMemo(
    () => ({
      orders,
      loading,
      create,
      advance,
      ship,
      updateShipment,
      edit,
      refundPart,
      complain,
      cancel,
      recordRefund,
      failDelivery,
      redeliver,
      startReturn,
      receiveReturn,
      resend,
      reschedule,
      setInternalNote,
      setTest,
      reset,
    }),
    [orders, loading],
  );
}

export type OrdersApi = ReturnType<typeof useOrders>;
