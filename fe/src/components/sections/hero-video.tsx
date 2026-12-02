"use client";
// Video nền hero (BO › Giao diện web › Hero › Video nền): lặp lại, không tiếng, không nút điều khiển, không nhận chuột (rê / bấm phải
// không hiện công cụ của video). Phát khi hero đang trên màn hình, cuộn khỏi thì dừng (đỡ pin / máy). Máy bật "giảm chuyển động"
// hoặc trình duyệt chặn tự phát (iPhone chế độ tiết kiệm pin) thì đứng ở ảnh khung đầu (poster)
import { useEffect, useRef } from "react";

export function HeroVideo({ src, poster, position }: { src: string; poster?: string; position: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // React không ghi thuộc tính muted ra HTML — đặt trực tiếp để trình duyệt cho tự phát
    v.muted = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      if (visible && !reduce.matches) v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(v);
    reduce.addEventListener("change", sync);
    return () => {
      io.disconnect();
      reduce.removeEventListener("change", sync);
    };
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden
      tabIndex={-1}
      className="hero-video pointer-events-none absolute inset-0 size-full object-cover"
      style={{ objectPosition: position }}
    />
  );
}
