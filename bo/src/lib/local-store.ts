import { useSyncExternalStore } from "react";
import { ApiError } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { notifyError } from "@/lib/notify";
import { enqueue, flushWrites, pendingWrites } from "@/lib/write-queue";

// Giả lập độ trễ tải ở chế độ dữ liệu trên trình duyệt để giao diện xử lý trạng thái "đang tải" giống khi có BE. Đặt 0 để tắt.
export const MOCK_LATENCY_MS = 400;

// Kho dữ liệu dùng chung: mọi component đọc một bản, đổi là cùng render lại.
// - Có `remote` và đang dùng BE (data-mode.ts): tải bằng API khi có component đầu tiên cần, set() chỉ đổi bản trong bộ nhớ.
//   Thao tác sửa dùng sync(): đổi ngay trên giao diện rồi gọi API, BE trả về thì lấy bản của BE, lỗi thì báo và tải lại.
// - Không thì lưu trên trình duyệt (localStorage) như trước. migrate: đổi bản lưu cũ sang cấu trúc mới ngay khi đọc
// Mọi kho đã tạo, theo khóa — để sao lưu lấy đủ dữ liệu đang hiển thị (cả dữ liệu mặc định chưa từng ghi)
export const registeredStores = new Map<string, { get: () => unknown; online: boolean; loaded: () => boolean; reload: () => Promise<unknown> }>();

export { flushWrites };

// Dữ liệu luôn mới khi dùng nhiều thiết bị: quay lại tab / mở lại app sau REFRESH_AFTER_MS thì tải lại các kho đang dùng
// (sau khi gửi xong thay đổi đang chờ — không ghi đè thao tác chưa lưu)
const REFRESH_AFTER_MS = 30_000;
let hiddenAt = 0;
export async function refreshStores() {
  if (pendingWrites() > 0) await flushWrites();
  await Promise.all([...registeredStores.values()].filter((s) => s.online && s.loaded()).map((s) => s.reload()));
}
if (typeof document !== "undefined" && REMOTE)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= REFRESH_AFTER_MS) void refreshStores();
  });

// Báo thành công sau một thao tác sync() vừa gọi: chỉ chạy khi máy chủ đã nhận. Bị từ chối thì sync đã báo lỗi, không báo "đã lưu" nữa
let lastWrite: Promise<boolean> = Promise.resolve(true);
export const afterSave = (done: () => void) => void lastWrite.then((ok) => ok && done());

export function createLocalStore<T>(key: string, fallback: T, migrate?: (saved: T) => T, remote?: () => Promise<T>) {
  const online = REMOTE && !!remote;
  // undefined = chưa tải xong
  let state: T | undefined;
  let loading = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  // Số lần dữ liệu trên BE đổi do máy này (thao tác ghi đã tới BE) hoặc được tải lại khi quay lại tab —
  // danh sách lọc ở BE (useServerPage) dựa vào số này để tải lại; tải lần đầu không tính (không gọi API lần hai)
  let writes = 0;
  const writeListeners = new Set<() => void>();
  const bumpWrites = () => {
    writes++;
    writeListeners.forEach((l) => l());
  };

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const saved = JSON.parse(raw) as T;
        return migrate ? migrate(saved) : saved;
      }
    } catch {
      // Dữ liệu hỏng hoặc trình duyệt chặn bộ nhớ — dùng dữ liệu mẫu
    }
    return fallback;
  };

  // Tải (lại) từ BE. Lỗi thì báo và để lần mở trang sau thử lại
  const load = async () => {
    loading = true;
    try {
      const data = await remote!();
      state = migrate ? migrate(data) : data;
      emit();
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 401)) notifyError(e instanceof Error ? e.message : "Không tải được dữ liệu.");
    } finally {
      loading = false;
    }
  };

  // Tải lại sau một thao tác ghi. Còn thao tác khác đang chờ gửi (vd tạo nguyên liệu rồi sản xuất mẻ đầu) thì đợi chạy hết mới tải một lần —
  // tải giữa chừng sẽ lấy bản BE chưa có các thao tác sau, giao diện nháy sai (nguyên liệu vừa tạo báo "Hết hàng" rồi mới hết)
  let reloadQueued = false;
  const reloadWhenIdle = () => {
    // pendingWrites() gồm cả thao tác đang chạy
    if (pendingWrites() <= 1) return load();
    if (reloadQueued) return;
    reloadQueued = true;
    void flushWrites().then(() => {
      reloadQueued = false;
      return load();
    });
  };

  // Bắt đầu tải một lần duy nhất
  const ensureLoaded = () => {
    if (state !== undefined || loading) return;
    if (online) return void load();
    loading = true;
    setTimeout(() => {
      state = read();
      loading = false;
      emit();
    }, MOCK_LATENCY_MS);
  };

  const snapshot = () => state;
  // Dùng khi ghi: nếu chưa tải xong thì đọc ngay để không mất dữ liệu (BE: chưa tải thì dùng dữ liệu mặc định)
  const get = () => (online ? (state ?? fallback) : (state ??= read()));

  // null = xóa bản lưu, quay về dữ liệu mẫu.
  // Trả false khi trình duyệt hết chỗ lưu (thường do quá nhiều ảnh) — giữ nguyên dữ liệu cũ
  const set = (next: T | null) => {
    if (!online)
      try {
        if (next) localStorage.setItem(key, JSON.stringify(next));
        else localStorage.removeItem(key);
      } catch (e) {
        if (e instanceof DOMException && e.name === "QuotaExceededError") return false;
      }
    state = next ?? fallback;
    emit();
    return true;
  };

  // Đổi ngay trên giao diện, rồi gọi BE (chỉ khi dùng BE). request trả hàm áp bản BE trả về vào dữ liệu hiện tại,
  // hoặc "reload" để tải lại cả kho (thao tác đổi nhiều thứ cùng lúc, vd sản xuất trừ nhiều nguyên liệu).
  // Các yêu cầu chạy lần lượt theo thứ tự gọi, chung mọi kho (tạo nguyên liệu xong mới sản xuất mẻ đầu; tạo sản phẩm xong mới gắn vào nến hủy đơn).
  // BE từ chối (vd tên trùng) thì báo lỗi của BE và tải lại để giao diện khớp dữ liệu thật
  const sync = (next: T, request?: () => Promise<((current: T) => T) | "reload" | void>) => {
    const ok = set(next);
    // Mất mạng thì write-queue giữ thao tác và tự gửi lại; BE từ chối thì báo lỗi, tải lại
    let settle: (saved: boolean) => void = () => {};
    lastWrite = online && request ? new Promise((resolve) => (settle = resolve)) : Promise.resolve(ok);
    if (online && request)
      void enqueue(
        () =>
          request().then((apply) => {
            settle(true);
            const done = apply === "reload" ? reloadWhenIdle() : typeof apply === "function" ? void set(apply(get())) : undefined;
            bumpWrites();
            return done;
          }),
        (e) => {
          settle(false);
          if (!(e instanceof ApiError && e.status === 401)) notifyError(e instanceof Error ? e.message : "Không lưu được, thử lại.");
          return load();
        },
      );
    return ok;
  };

  // Ghi mà giao diện phải chờ kết quả (vd tạo đơn): KHÔNG đổi trước, BE nhận rồi mới đưa bản của BE vào kho và trả về; BE từ chối thì ném lỗi cho nơi gọi xử lý.
  // Vẫn đi qua hàng đợi chung: sau các thao tác đang chờ, mất mạng thì tự gửi lại cùng khóa. local: bản ghi khi lưu trên trình duyệt
  const send = <R>(local: R, request: () => Promise<R>, apply: (saved: R) => (current: T) => T) =>
    new Promise<R>((resolve, reject) => {
      if (!online) return set(apply(local)(get())) ? resolve(local) : reject(new Error("Trình duyệt hết chỗ lưu."));
      void enqueue(
        async () => {
          const saved = await request();
          // Kho chưa tải xong thì để lượt tải lấy về, không ghi đè bằng danh sách thiếu
          if (state !== undefined) set(apply(saved)(state));
          bumpWrites();
          resolve(saved);
        },
        async (e) => reject(e),
      );
    });

  // Lưu / xóa từ form: như send() (chờ BE nhận mới đổi giao diện, lỗi thì ném ra để form giữ nguyên) nhưng request viết như của sync().
  // change: đổi dữ liệu khi lưu trên trình duyệt, hoặc khi BE không trả bản mới (xóa)
  const commit = (change: (current: T) => T, request: () => Promise<((current: T) => T) | "reload" | void>) =>
    new Promise<void>((resolve, reject) => {
      if (!online) return set(change(get())) ? resolve() : reject(new Error("bộ nhớ trình duyệt đã đầy, bớt ảnh rồi lưu lại."));
      void enqueue(
        async () => {
          const apply = await request();
          if (apply === "reload") await reloadWhenIdle();
          // BE trả nội dung khác hàm (vd { deleted: 1 } khi xóa) thì dùng change
          else if (state !== undefined) set((typeof apply === "function" ? apply : change)(state));
          bumpWrites();
          resolve();
        },
        async (e) => {
          reject(e);
          // BE từ chối vì dữ liệu đã khác (máy khác vừa sửa / xóa): lấy bản mới. Máy chủ lỗi (5xx) thì tải lại cũng không được
          if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 401) void load();
        },
      );
    });

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    ensureLoaded();
    return () => listeners.delete(listener);
  };

  const reload = () => (online ? load().then(bumpWrites) : Promise.resolve());
  registeredStores.set(key, { get, online, loaded: () => state !== undefined, reload });
  const subscribeWrites = (l: () => void) => {
    writeListeners.add(l);
    return () => void writeListeners.delete(l);
  };
  return { get, set, sync, send, commit, subscribe, snapshot, fallback, online, reload, writes: () => writes, subscribeWrites };
}

export type LocalStore<T> = ReturnType<typeof createLocalStore<T>>;

// Số lần ghi của kho (xem writes trong createLocalStore) — không kích hoạt tải kho
export const useStoreWrites = <T>(store: LocalStore<T>) => useSyncExternalStore(store.subscribeWrites, store.writes);

// Trả về dữ liệu (dữ liệu mẫu trong lúc tải) + cờ loading để trang hiện skeleton
export function useLocalStore<T>(store: LocalStore<T>) {
  const value = useSyncExternalStore(store.subscribe, store.snapshot);
  return { data: value ?? store.fallback, loading: value === undefined };
}

// Thay một phần tử theo id bằng bản BE trả về (thêm vào nếu chưa có)
export const upsert =
  <T extends { id: string }>(item: T, atStart = false) =>
  (list: T[]) =>
    list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : atStart ? [item, ...list] : [...list, item];
