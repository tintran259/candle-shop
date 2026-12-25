import { useMemo } from "react";
import { advanceWait } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { useStartCheck } from "@/hooks/use-start-order";
import { quickStep, selfShipment } from "@/lib/orders/steps";
import type { Order } from "@/lib/orders/types";

export type StepPlan = { ready: { order: Order; label: string }[]; skipped: { order: Order; reason: string }[] };

// Chuyển bước ngay từ danh sách đơn: một đơn (nút trên dòng) hoặc nhiều đơn đã chọn — docs/pages/orders.md#chuyển-bước-hàng-loạt
export function useQuickSteps(orders: Order[]) {
  const check = useStartCheck();
  const { settings } = useSettings();
  const plan = orders.reduce<StepPlan>(
    (r, order) => {
      const { gone, lacking } = order.status === "paid" ? check(order) : { gone: [], lacking: [] };
      const blocked = gone.length ? `sản phẩm đã bị xóa: ${gone.join(", ")}` : lacking.length ? `thiếu ${lacking.map(({ m }) => m.name).join(", ")}` : undefined;
      const step = quickStep(order, settings.carriers, blocked);
      if (step.label) r.ready.push({ order, label: step.label });
      else r.skipped.push({ order, reason: step.skip! });
      return r;
    },
    { ready: [], skipped: [] },
  );
  const labels = useMemo(() => new Map(plan.ready.map((x) => [x.order.id, x.label])), [plan.ready]);

  // Lần lượt từng đơn; đơn bị từ chối không chặn các đơn sau
  const run = async (list: Order[]) => {
    const failed: { order: Order; reason: string }[] = [];
    for (const o of list)
      try {
        await advanceWait(o.id, o.status === "paid" ? check(o).start() : undefined, o.status === "ready" ? selfShipment(o, settings.carriers) : undefined);
      } catch (e) {
        failed.push({ order: o, reason: e instanceof Error ? e.message : "không lưu được" });
      }
    return failed;
  };
  return { plan, labels, run };
}
