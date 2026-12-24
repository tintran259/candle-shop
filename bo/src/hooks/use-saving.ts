import { App } from "antd";
import { useRef, useState } from "react";
import { ApiError } from "@/lib/api";

// Lưu / xóa từ form: chờ máy chủ nhận rồi mới báo thành công (docs/pages/common.md#lưu-dữ-liệu).
// run trả true khi đã lưu — nơi gọi mới đóng form. Lỗi thì báo "Chưa lưu được…", trả false, form giữ nguyên để bấm lại.
// Khóa ngay khi bấm (ref, không đợi vẽ lại) nên bấm đúp chỉ gửi một lần
export function useSaving() {
  const { message } = App.useApp();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);

  const run = async (work: () => Promise<unknown>, done?: string) => {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      await work();
      if (done) message.success(done);
      return true;
    } catch (e) {
      // 401: đã chuyển về trang đăng nhập
      if (!(e instanceof ApiError && e.status === 401)) message.error(`Chưa lưu được: ${e instanceof Error && e.message ? e.message : "có lỗi, thử lại."}`);
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return { saving, run };
}
