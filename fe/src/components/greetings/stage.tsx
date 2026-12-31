"use client";
// Khung phóng to / thu nhỏ trang thiệp (vẽ ở bề ngang 390px): fit "width" = vừa bề ngang chỗ chứa, cao theo nội dung;
// "contain" = vừa cả ngang lẫn cao chỗ chứa (chỗ chứa phải có chiều cao). max: không phóng quá mức này. Chưa đo xong thì ẩn (tránh nháy cỡ sai)
import { useLayoutEffect, useRef, useState } from "react";

export function Stage({ children, fit = "width", max = 1.2, className }: { children: React.ReactNode; fit?: "width" | "contain"; max?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ k: 0, h: 800 });

  useLayoutEffect(() => {
    const measure = () => {
      const b = box.current;
      const i = inner.current;
      if (!b || !i) return;
      const h = i.offsetHeight;
      let k = b.clientWidth / 390;
      if (fit === "contain" && b.clientHeight) k = Math.min(k, b.clientHeight / h);
      setSize({ k: Math.min(k, max), h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box.current!);
    ro.observe(inner.current!);
    return () => ro.disconnect();
  }, [fit, max]);

  return (
    <div ref={box} className={className} style={{ position: "relative", ...(fit === "width" && { height: size.h * size.k }) }}>
      <div
        ref={inner}
        style={{ position: "absolute", left: "50%", top: 0, width: 390, transform: `translateX(-50%) scale(${size.k})`, transformOrigin: "top center", visibility: size.k ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}
