"use client";
// Thiệp đã tạo trên máy này (localStorage): mở lại link sửa / xem. Chưa có thì không hiện
import { useSyncExternalStore } from "react";
import { greetingPage as t } from "@/content/greetings";
import { formatCode, MINE_KEY, readMine, type Mine } from "@/lib/greetings";

const subscribe = (cb: () => void) => {
  addEventListener("storage", cb);
  return () => removeEventListener("storage", cb);
};
const none: Mine[] = [];
// Giữ cùng một mảng khi dữ liệu chưa đổi (useSyncExternalStore so tham chiếu)
let cache = { raw: "", list: none };
const snapshot = () => {
  const raw = localStorage.getItem(MINE_KEY) ?? "";
  if (raw !== cache.raw) cache = { raw, list: readMine() };
  return cache.list;
};

export function MyCards() {
  const list = useSyncExternalStore(subscribe, snapshot, () => none);
  if (!list.length) return null;
  return (
    <div className="mt-20 border-t border-rule pt-8">
      <h2 className="eyebrow text-muted">{t.mine}</h2>
      <ul className="mt-4 flex flex-wrap gap-3">
        {list.map((m) => (
          <li key={m.code}>
            <a href={`/loi-chuc/sua/${m.code}#${m.token}`} className="inline-flex items-baseline gap-3 border border-rule px-4 py-2.5 text-[13px] text-ink hover:border-wine hover:text-wine">
              <span className="tracking-[0.06em]">{formatCode(m.code)}</span>
              <span className="text-muted">gửi {m.to}</span>
              <span className="text-[11px] tracking-[0.1em] text-wine uppercase">{t.mineOpen}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
