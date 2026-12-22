import dayjs from "dayjs";
import { shippingDays } from "@/lib/orders/labels";
import { orderFlow, type Order } from "@/lib/orders/types";

// Màu chấm trạng thái (khớp màu tag antd)
export const dot: Record<Order["status"], string> = {
  pending: "#faad14",
  paid: "#1677ff",
  producing: "#fa8c16",
  ready: "#13c2c2",
  shipping: "#722ed1",
  completed: "#52c41a",
  delivery_failed: "#f5222d",
  returning: "#fa541c",
  returned: "#eb2f96",
  cancelled: "#bfbfbf",
};

// Mốc thời gian dưới mỗi bước: đã qua thì giờ thực tế, chưa tới thì ngày dự kiến. short (điện thoại, 6 bước nằm ngang): chỉ ngày, dự kiến ghi "~"
export function stepTime(order: Order, step: (typeof orderFlow)[number], short = false) {
  const reached = order.history.find((e) => e.status === step);
  if (reached) return dayjs(reached.at).format(short ? "DD/MM" : "HH:mm DD/MM");
  const ready = dayjs(order.readyDate);
  const plan = (d: dayjs.Dayjs) => (short ? `~${d.format("DD/MM")}` : `Dự kiến ${d.format("DD/MM")}`);
  if (step === "ready") return plan(ready);
  if (step === "completed") return plan(ready.add(shippingDays(order), "day"));
  return undefined;
}
