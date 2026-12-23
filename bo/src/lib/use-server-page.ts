import { useEffect, useMemo, useRef, useState } from "react";
import { REMOTE } from "@/lib/data-mode";
import { notifyError } from "@/lib/notify";

// Một trang danh sách lọc / tìm / phân trang ở BE (docs/pages/common.md#lọc-ở-be).
// - BE: gọi fetcher mỗi khi key đổi (key = chuỗi bộ lọc + trang + version dữ liệu); trong lúc tải giữ trang cũ — layout không giật, không nháy trống.
//   Kết quả về trễ của lần gọi cũ bị bỏ qua.
// - Dữ liệu trên trình duyệt (bộ e2e): local() tính ngay trên máy, cùng dạng kết quả.
// deps: số lần ghi của kho liên quan (useStoreWrites) đổi → tải lại trang ở nền, không hiện đang tải.
// key phải gồm cả đường dẫn API (vd "orders?status=paid…"): cùng key + cùng lần đổi deps thì dùng chung một lượt gọi đang chạy —
// StrictMode (máy dev) chạy effect hai lần, hai chỗ cùng hỏi một danh sách → vẫn chỉ gọi BE một lần
const inflight = new Map<string, Promise<unknown>>();

export function useServerPage<R>(key: string, fetcher: () => Promise<R>, local: () => R, deps: unknown[] = []): { data: R | undefined; loading: boolean } {
  const version = useChangeCount(deps);
  const localData = useMemo(() => (REMOTE ? undefined : local()), [key, version]); // eslint-disable-line react-hooks/exhaustive-deps
  // done: key của lần tải gần nhất đã xong (thành công hoặc lỗi) — đang tải khi khác key hiện tại
  const [state, setState] = useState<{ data?: R; done?: string }>({});
  const seq = useRef(0);
  useEffect(() => {
    if (!REMOTE) return;
    const mine = ++seq.current;
    const id = `${key}#${version}`;
    let request = inflight.get(id) as Promise<R> | undefined;
    if (!request) {
      request = fetcher().finally(() => inflight.delete(id));
      inflight.set(id, request);
    }
    request
      .then((r) => mine === seq.current && setState({ data: r, done: key }))
      .catch((e) => {
        if (mine !== seq.current) return;
        notifyError(e instanceof Error ? e.message : "Không tải được danh sách.");
        setState((s) => ({ ...s, done: key }));
      });
  }, [key, version]); // eslint-disable-line react-hooks/exhaustive-deps
  return REMOTE ? { data: state.data, loading: state.done !== key } : { data: localData, loading: false };
}

// Giá trị trễ (ô tìm kiếm): đợi người dùng ngừng gõ rồi mới gọi BE
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// Đếm số lần deps đổi (so từng phần tử) — trạng thái suy ra trong lúc render, không cần effect
function useChangeCount(deps: unknown[]) {
  const [s, set] = useState({ deps, n: 0 });
  if (deps.length !== s.deps.length || deps.some((d, i) => d !== s.deps[i])) {
    const next = { deps, n: s.n + 1 };
    set(next);
    return next.n;
  }
  return s.n;
}
