"use client";
// Nút Liên hệ nổi ở góc dưới phải (luôn hiện), nút Về đầu trang nằm ngay phía trên (back-to-top.tsx).
// Bấm: bung menu lên trên với các kênh nhắn tin — Messenger (từ Facebook ở BO › Cài đặt › Mạng xã hội), Zalo (SĐT ở BO › Cài đặt).
// Khung bao không nhận bấm (pointer-events-none — menu ẩn vẫn chiếm chỗ phía trên, đè nút Về đầu trang); chỉ nút và menu đang mở nhận bấm.
// Kênh nào chưa có thì ẩn; không có kênh nào thì không hiện nút. Đóng: bấm lại nút, bấm ra ngoài, phím Esc (focus trả về nút)
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { messengerWebUrl } from "@/lib/shop";

// Máy tính (chuột): Messenger mở trong facebook.com; điện thoại / cảm ứng: m.me mở ứng dụng. Máy chủ chưa biết thiết bị → coi là điện thoại
const DESKTOP = "(hover: hover) and (pointer: fine)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(DESKTOP);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useDesktop = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );

// Màu biểu tượng theo logo: Messenger nâu đồng (copper — màu gốc logo 2510), Zalo nâu đậm; chữ / biểu tượng màu kem
type Channel = { key: string; label: string; hint: string; href: string; icon: React.ReactNode; tone: string };

function MessengerIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="currentColor">
      <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.15.26.35.27.57l.05 1.78a.8.8 0 0 0 1.12.71l1.98-.87c.17-.08.36-.09.54-.04.91.25 1.87.38 2.9.38 5.64 0 10-4.13 10-9.7S17.64 2 12 2Zm6 7.46-2.94 4.66a1.5 1.5 0 0 1-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66a1.5 1.5 0 0 1 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63Z" />
    </svg>
  );
}

function ZaloIcon() {
  return (
    <span aria-hidden className="text-[10px] leading-none font-semibold tracking-[0.02em]">
      Zalo
    </span>
  );
}

// Dấu đóng vẽ bằng SVG (ký tự "×" căn theo đường chữ của font → lệch khỏi tâm nút tròn)
function CloseIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="block size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="block size-[20px]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12a8 8 0 0 1-11.6 7.14L4 20l.9-4.2A8 8 0 1 1 20 12Z" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="2" />
    </svg>
  );
}

export function ContactFab({ messenger, zalo }: { messenger: string | null; zalo: string | null }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const desktop = useDesktop();

  const channels: Channel[] = [
    ...(messenger ? [{ key: "messenger", label: "Messenger", hint: "Nhắn qua Facebook", href: desktop ? messengerWebUrl(messenger) : messenger, icon: <MessengerIcon />, tone: "bg-copper" }] : []),
    ...(zalo ? [{ key: "zalo", label: "Zalo", hint: "Chat với xưởng nến", href: zalo, icon: <ZaloIcon />, tone: "bg-[#5e4330]" }] : []),
  ];

  // Menu mở: ẩn tạm nút Về đầu trang (cùng góc, nằm sau menu) — globals.css html[data-contact-open]
  useEffect(() => {
    document.documentElement.toggleAttribute("data-contact-open", open);
    return () => document.documentElement.removeAttribute("data-contact-open");
  }, [open]);

  // Đóng khi bấm ra ngoài / Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!channels.length) return null;

  return (
    <div ref={root} className="fixed right-[calc(1rem+var(--lock-gap,0px))] bottom-4 z-50 flex pointer-events-none flex-col items-end md:right-[calc(2rem+var(--lock-gap,0px))] md:bottom-8">
      <ul
        id={menuId}
        aria-label="Kênh liên hệ"
        data-open={open || undefined}
        className="pointer-events-none mb-3 flex translate-y-2 flex-col gap-2 opacity-0 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none data-open:pointer-events-auto data-open:translate-y-0 data-open:opacity-100"
      >
        {channels.map((c) => (
          <li key={c.key}>
            <a
              href={c.href}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className="group flex min-h-12 items-center gap-3 rounded-full bg-cream py-1.5 pr-5 pl-1.5 text-ink shadow-[0_8px_24px_rgb(40_39_32/0.18)] ring-1 ring-rule/60 transition-colors duration-300 hover:bg-white"
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-full text-linen ${c.tone}`}>{c.icon}</span>
              <span className="flex flex-col leading-tight">
                <span className="text-[13px] text-ink">{c.label}</span>
                <span className="text-[11px] text-muted">{c.hint}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Đóng liên hệ" : "Liên hệ với 2510 Candle"}
        onClick={() => setOpen((v) => !v)}
        className="pointer-events-auto grid size-12 place-items-center rounded-full bg-wine text-linen shadow-[0_8px_24px_rgb(40_39_32/0.25)] ring-1 ring-linen/45 transition-colors duration-300 hover:bg-wine-dark md:size-14"
      >
        <span aria-hidden className={`grid place-items-center transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}>
          {open ? <CloseIcon /> : <ChatIcon />}
        </span>
      </button>
    </div>
  );
}
