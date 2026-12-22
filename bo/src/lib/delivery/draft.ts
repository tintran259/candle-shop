// Bản nháp "Lập chuyến mới" trên máy này (docs/pages/delivery.md#lập-chuyến): đơn đã chọn, điểm xuất phát, quay về, lộ trình vừa lập —
// tải lại trang không mất; xóa khi Bắt đầu giao / Lưu chuyến (chuyến lúc đó đã lưu ở BE)
import type { Plan } from "@/lib/delivery/plan";
import type { Point } from "@/lib/delivery/types";

const KEY = "bo-delivery-draft-v1";

export type Draft = { selected: string[]; day?: string; mode: "sender" | "here"; here?: Point; roundTrip: boolean; plan?: Plan };

export const EMPTY_DRAFT: Draft = { selected: [], mode: "sender", roundTrip: false };

// exists: đơn còn trong danh sách — lộ trình có đơn đã bị xóa (vd Xóa toàn bộ dữ liệu) thì bỏ lộ trình, giữ phần còn lại
export function loadDraft(exists: (orderId: string) => boolean): Draft {
  try {
    const d = { ...EMPTY_DRAFT, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Draft>) };
    return { ...d, selected: d.selected.filter(exists), plan: d.plan?.stops.every((s) => exists(s.orderId)) ? d.plan : undefined };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function saveDraft(d: Draft) {
  if (!d.selected.length && !d.plan && !d.day && d.mode === "sender" && !d.roundTrip) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify(d));
}
