import { useSyncExternalStore } from "react";

// Máy tính bảng (docs/pages/common.md#máy-tính-bảng): tới 1024px menu trái tự thu gọn còn icon, nhường chỗ cho nội dung
const TABLET = "(max-width: 1024px)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(TABLET);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export const useTablet = () => useSyncExternalStore(subscribe, () => window.matchMedia(TABLET).matches);
