"use client";
// Người nhận xem thiệp (/thiep/<mã>): bìa vừa màn hình, buộc ruy băng (ribbon.tsx); chạm để mở → nơ bung, dây tuột, bìa mờ dần → bên trong (cuộn nếu lời chúc dài) + chân trang 2510 Candle.
// Cũng dùng cho người tạo xem lại thiệp nháp (trang sửa thiệp)
import Link from "next/link";
import { useState } from "react";
import { greetingView as t } from "@/content/greetings";
import { greetingFonts } from "@/lib/greeting-fonts";
import type { GreetingCard } from "@/lib/greetings";
import { Ribbon } from "./ribbon";
import { Stage } from "./stage";
import { templateOf } from "./templates";
import fx from "./card.module.css";

// Nền tối thì chữ chân trang sáng
const isDark = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 140;
};

export function CardView({ card }: { card: GreetingCard }) {
  const tpl = templateOf(card.template);
  const [open, setOpen] = useState(false);
  // Ruy băng chỉ buộc lần đầu: xem lại bìa thì bìa không còn ruy băng
  const [tied, setTied] = useState(true);
  const [opening, setOpening] = useState(false);
  const dark = isDark(tpl.backdrop);
  const toggle = (v: boolean) => {
    setOpen(v);
    window.scrollTo({ top: 0 });
  };
  const unwrap = () => {
    if (opening) return;
    if (!tied || matchMedia("(prefers-reduced-motion: reduce)").matches) return (setTied(false), toggle(true));
    setOpening(true);
    setTimeout(() => {
      setOpening(false);
      setTied(false);
      toggle(true);
    }, 1250);
  };

  return (
    <div className={`${greetingFonts} min-h-[100dvh]`} style={{ background: tpl.backdrop }}>
      {open ? (
        <div key="inside" className={fx.enter}>
          <div className="mx-auto max-w-[468px]">
            <Stage>
              <tpl.Inside card={card} />
            </Stage>
          </div>
          <footer className={`flex flex-col items-center gap-3 px-6 pt-8 pb-12 text-center text-[13px] ${dark ? "text-[#e9dccb]" : "text-ink"}`}>
            <p>{t.foot}</p>
            <div className="flex gap-6 text-[11px] tracking-[0.14em] uppercase">
              <button type="button" onClick={() => toggle(false)} className="underline underline-offset-4">
                {t.back}
              </button>
              <Link href="/products" className="underline underline-offset-4">
                {t.shop}
              </Link>
            </div>
          </footer>
        </div>
      ) : (
        <button key="cover" type="button" onClick={unwrap} aria-label={t.open} className={`block h-[100dvh] w-full cursor-pointer ${fx.enter}`}>
          <Stage fit="contain" max={1.3} className={`h-full w-full ${opening ? fx.leave : fx.invite}`}>
            <div className="relative">
              <tpl.Cover card={card} />
              {tied && <Ribbon opening={opening} />}
            </div>
          </Stage>
        </button>
      )}
    </div>
  );
}
