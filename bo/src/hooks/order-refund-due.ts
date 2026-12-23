import { patch } from "@/hooks/use-orders";
import { staffName } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { orderAction } from "@/lib/orders/remote";

// Đổi số tiền cần hoàn của đơn đã hủy chưa ghi hoàn (thỏa thuận lại với khách), 0 = không hoàn — BE POST /admin/orders/:id/refund-due
export const setRefundDue = (id: string, amount: number) =>
  patch(
    id,
    (o) => ({
      ...o,
      refundDue: amount || undefined,
      history: [
        ...o.history,
        { at: new Date().toISOString(), kind: "payment", status: o.status, note: amount ? `Đổi số tiền cần hoàn: ${formatMoney(amount)}` : "Không hoàn tiền cho khách", by: staffName() },
      ],
    }),
    () => orderAction(id, "POST", "refund-due", { amount }),
  );
