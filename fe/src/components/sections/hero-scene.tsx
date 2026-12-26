// Cảnh hũ nến của hero: lụa, hũ, quầng sáng, lửa (lib/flame.ts), câu chữ lớn đè lên hũ, lời mời thắp và vùng bấm trên bấc
// Ảnh đã nén sẵn (35 KB + 64 KB) nên để unoptimized: Next nén thêm lần nữa thì hũ bị rỗ trên màn lớn
import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { hero as copy } from "@/content/home";
import { startFlame } from "@/lib/flame";
import s from "./hero-scene.module.css";

// Cỡ chữ chuẩn vừa 26 ký tự một hàng (màn hẹp: mỗi dòng 14 ký tự, 2 dòng) — BO đặt câu dài hơn thì thu lại cho khỏi tràn
const fit = (title: string[]) =>
  ({
    "--fit": Math.min(1, 26 / title.join(" ").length),
    "--fitNarrow": Math.min(1, 14 / Math.max(...title.map((l) => l.length)), 2 / title.length),
  }) as CSSProperties;

export function HeroScene({ title, lit, onLight }: { title: string[]; lit: boolean; onLight: () => void }) {
  const scene = useRef<HTMLDivElement>(null);
  const flame = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (lit && flame.current && scene.current) return startFlame(flame.current, scene.current);
  }, [lit]);

  // Khoảng trắng giữa các dòng: màn rộng câu nằm một hàng
  const lines = title.map((l, i) => (
    <span key={i}>
      {l}
      {i < title.length - 1 && " "}
    </span>
  ));

  return (
    <div className={s.stage} style={fit(title)}>
      <div ref={scene} className={s.scene}>
        <Image src={copy.silk} alt="" width={1536} height={1536} loading="eager" unoptimized className={s.silk} />
        <Image src={copy.jar.src} alt={copy.jar.alt} width={1536} height={1536} loading="eager" fetchPriority="high" unoptimized className={s.jar} />
        <span aria-hidden className={s.warmth} />
        <canvas ref={flame} width={120} height={168} aria-hidden className={s.flame} />
        <h1 className={s.line}>{lines}</h1>
        {/* Cùng câu chữ, màu đỏ bằm, chỉ hiện trong đường viền hũ */}
        <div aria-hidden className={s.onJar}>
          <div className={s.line}>{lines}</div>
        </div>
        <div aria-hidden className={s.hint}>
          <span className={s.mouse}>{copy.hint.mouse}</span>
          <span className={s.touch}>{copy.hint.touch}</span>
        </div>
        {!lit && <button type="button" aria-label="Thắp nến" onPointerMove={onLight} onClick={onLight} className={s.wick} />}
      </div>
    </div>
  );
}
