"use client";
// Hero "hũ nến": hũ nến 2510 trên lụa đỏ bằm trong bóng tối, rê chuột / chạm vào bấc thì nến cháy, cả khung và chữ sáng lên — cháy tới khi tải lại trang.
// Câu lớn, dòng giới thiệu, nhãn nút lấy từ BO › Giao diện web (lib/home.ts, trống thì nội dung có sẵn). Ảnh hũ và lụa cố định trong code (content/home.ts).
// Mở trang, thắp sáng đều bằng CSS (hero.module.css, hero-scene.module.css), không dùng GSAP
import { useState } from "react";
import type { EffectKind } from "@/lib/blocks";
import type { HeroContent } from "@/lib/home";
import { HeroEffect } from "@/components/effects/hero-effect";
import { HeroScene } from "@/components/sections/hero-scene";
import s from "./hero.module.css";

// effect: hiệu ứng theo giao diện (BO › Giao diện web: tuyết / hoa / tim), vẽ dưới lớp chữ và nút, khách tắt được.
// withContact: trang có khối Gửi lời nhắn (BO ẩn được) — không có thì bỏ nút thứ hai
export function Hero({ content: hero, effect, withContact }: { content: HeroContent; effect?: EffectKind; withContact: boolean }) {
  const [lit, setLit] = useState(false);
  return (
    <section id="top" data-lit={lit || undefined} className={s.hero}>
      <HeroScene title={hero.title} lit={lit} onLight={() => setLit(true)} />
      {effect && <HeroEffect kind={effect} />}
      <div className={s.text}>
        <p className={s.lead}>{hero.text}</p>
        <div className={s.actions}>
          <a href={hero.cta.href} className={s.primary}>
            {hero.cta.label}
          </a>
          {withContact && (
            <a href={hero.order.href} className={s.secondary}>
              {hero.order.label}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
