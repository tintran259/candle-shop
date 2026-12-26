import type { CSSProperties } from "react";
import { imageUrl } from "@/lib/image";
import { webAssets } from "@/lib/site-theme/types";

// Logo: ảnh tải lên, không có thì logo có sẵn tô màu (như web: sáng trên hero, đỏ bằm trên thanh trắng, đồng ở chân trang)
export function PreviewLogo({ src, color, width }: { src?: string; color: string; width: number }) {
  if (src) return <img src={imageUrl(src, width, false)} alt="" style={{ width, maxHeight: 64, objectFit: "contain", objectPosition: "left", display: "block" }} />;
  const mask: CSSProperties = {
    WebkitMaskImage: `url(${webAssets.logo})`,
    maskImage: `url(${webAssets.logo})`,
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  };
  return <span style={{ display: "block", width, aspectRatio: "1600 / 374", background: color, ...mask }} />;
}
