import { App } from "antd";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { locateOrder } from "@/hooks/use-delivery";
import { geoFresh } from "@/lib/delivery/types";
import type { Order } from "@/lib/orders/types";

const needsGeo = (o: Order) => !!o.shippingAddress.trim() && !geoFresh(o.shippingGeo, o.shippingAddress);

// Tìm vị trí các đơn ở Lập chuyến (docs/pages/delivery.md). missing: bản đồ không có địa chỉ này; failed: không gọi được dịch vụ bản đồ
export function useLocate(candidates: Order[]) {
  const { message } = App.useApp();
  const [locating, setLocating] = useState<Set<string>>(new Set());
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const mark = (set: typeof setMissing, id: string, on: boolean) =>
    set((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const locate = async (o: Order) => {
    mark(setLocating, o.id, true);
    try {
      const geo = await locateOrder(o);
      mark(setMissing, o.id, !geo);
      mark(setFailed, o.id, false);
      return geo;
    } catch (e) {
      mark(setFailed, o.id, true);
      throw e;
    } finally {
      mark(setLocating, o.id, false);
    }
  };

  // Bấm nút Tìm vị trí: lỗi thì nói rõ
  const tryLocate = (o: Order) => locate(o).catch((e: unknown) => void message.error(e instanceof Error ? e.message : "Chưa tìm được vị trí, thử lại."));

  // Tự tìm vị trí ở nền khi mở trang cho đơn chưa có / địa chỉ đã sửa — lần lượt (BE xếp hàng 1 lượt / giây), mỗi đơn một lần mỗi lần mở trang.
  // Lỗi mạng / máy chủ bản đồ quá tải thì dừng (đơn đó ghi "Không gọi được bản đồ"), còn nút Tìm vị trí / Nhập vị trí để bấm tay
  const tried = useRef(new Set<string>());
  const needKey = candidates
    .filter(needsGeo)
    .map((o) => `${o.id}:${o.shippingAddress}`)
    .join("|");
  const autoLocate = useEffectEvent(async (cancelled: () => boolean) => {
    for (const o of candidates.filter((x) => needsGeo(x) && !tried.current.has(x.id))) {
      if (cancelled()) return;
      tried.current.add(o.id);
      try {
        await locate(o);
      } catch {
        return;
      }
    }
  });
  useEffect(() => {
    if (!needKey) return;
    let stop = false;
    void autoLocate(() => stop);
    return () => {
      stop = true;
    };
  }, [needKey]);

  return { locating, missing, failed, locate, tryLocate };
}
