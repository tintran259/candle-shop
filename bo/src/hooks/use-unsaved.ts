import { App } from "antd";
import { useCallback, useEffect } from "react";
import { useBlocker } from "react-router";

// Một hộp hỏi chung khi bỏ phần đang gõ (docs/pages/common.md#thay-đổi-chưa-lưu) — chỉ hỏi khi thật sự có thay đổi
const question = {
  title: "Bỏ các thay đổi chưa lưu?",
  content: "Những gì bạn vừa nhập sẽ không được lưu lại.",
  okText: "Bỏ thay đổi",
  okButtonProps: { danger: true },
  cancelText: "Tiếp tục sửa",
};

// Drawer / hộp thoại có form: askLeave(đã sửa chưa, đóng) — chưa sửa gì thì đóng luôn
export function useAskLeave() {
  const { modal } = App.useApp();
  return useCallback((dirty: boolean, leave: () => void) => (dirty ? void modal.confirm({ ...question, onOk: leave }) : leave()), [modal]);
}

// Trang, hoặc drawer mở bằng tham số trên URL (param, vd ?order=): đóng, bấm Back, sang trang khác, đóng tab đều hỏi lại.
// Đổi tham số khác trên URL (lọc, phân trang) thì không hỏi
export function useLeaveGuard(dirty: boolean, param?: string) {
  const { modal } = App.useApp();
  const blocker = useBlocker(({ currentLocation: a, nextLocation: b }) => {
    if (!dirty) return false;
    return a.pathname !== b.pathname || (!!param && new URLSearchParams(a.search).get(param) !== new URLSearchParams(b.search).get(param));
  });
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    // Mỗi lần vẽ lại blocker là đối tượng mới → đóng hộp cũ khi mở lại, luôn chỉ một hộp hỏi
    const ask = modal.confirm({ ...question, onOk: () => blocker.proceed(), onCancel: () => blocker.reset() });
    return () => ask.destroy();
  }, [blocker, modal]);
  useEffect(() => {
    if (!dirty) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [dirty]);
}
