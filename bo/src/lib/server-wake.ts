// Máy chủ chậm trả lời (BE gói Free trên Render ngủ khi lâu không dùng, khởi động lại mất ~30–60 giây).
// Request nào quá SLOW_MS chưa xong thì hỏi GET /health: không trả lời mới báo "Máy chủ đang khởi động", rồi hỏi lại tới khi được là tắt.
// Không đợi chính request bị chậm: request gửi lúc máy chủ khởi động lại có thể treo luôn, thông báo sẽ đứng mãi dù máy chủ đã chạy
import { API_URL } from "@/lib/api-url";
import { notifySlow } from "@/lib/notify";

const SLOW_MS = 5000;
const PING_TIMEOUT_MS = 3000;
const PING_EVERY_MS = 2000;
// Máy chủ đã chạy lại mà request cũ vẫn chưa có trả lời sau chừng này thì coi như treo
const HUNG_MS = 3000;

type Waiting = { onHung?: () => void };
const slow = new Set<Waiting>();
let probing = false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ping = () =>
  fetch(`${API_URL}/health`, { cache: "no-store", signal: AbortSignal.timeout(PING_TIMEOUT_MS) }).then(
    (r) => r.ok,
    () => false,
  );

async function probe() {
  if (probing) return;
  probing = true;
  let down = false;
  while (slow.size) {
    if (await ping()) {
      if (down) {
        const old = [...slow];
        setTimeout(() => old.forEach((w) => slow.has(w) && w.onHung?.()), HUNG_MS);
      }
      break;
    }
    if (!slow.size) break;
    down = true;
    notifySlow(true);
    await sleep(PING_EVERY_MS);
  }
  if (down) notifySlow(false);
  probing = false;
}

// onHung: gọi khi máy chủ đã chạy lại mà request này vẫn treo (nơi gọi hủy và gửi lại)
export async function watchSlow<T>(request: Promise<T>, onHung?: () => void): Promise<T> {
  const me: Waiting = { onHung };
  const timer = setTimeout(() => {
    slow.add(me);
    void probe();
  }, SLOW_MS);
  try {
    return await request;
  } finally {
    clearTimeout(timer);
    if (slow.delete(me) && !slow.size) notifySlow(false);
  }
}
