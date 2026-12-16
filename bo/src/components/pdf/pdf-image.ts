// Ảnh cho PDF: đổi sang JPEG data URL (react-pdf chỉ đọc JPEG / PNG; ảnh Cloudinary trả WebP / AVIF, ảnh chọn từ máy là WebP).
// Giải mã bằng thẻ <img> (đọc được nhiều loại ảnh hơn createImageBitmap, kể cả JPEG lớn), cắt giữa theo tỉ lệ khung w × h. Lỗi thì bỏ ảnh
import { imageUrl } from "@/lib/craft/image-url";

// w, h: cỡ ảnh xuất (px); fetch: cạnh dài cần tải (Cloudinary thu nhỏ trước, giữ tỉ lệ)
export async function toJpeg(src: string | undefined, w: number, h = w): Promise<string | undefined> {
  if (!src) return undefined;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = (w === h ? imageUrl(src, w / 2) : imageUrl(src, Math.max(w, h) / 2, false)) ?? src;
    // Ảnh tải quá 8 giây thì bỏ (không để cả file treo vì một ảnh)
    await Promise.race([img.decode(), new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000))]);
    const { naturalWidth: nw, naturalHeight: nh } = img;
    if (!nw || !nh) return undefined;
    const scale = Math.min(nw / w, nh / h);
    const sw = w * scale;
    const sh = h * scale;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, (nw - sw) / 2, (nh - sh) / 2, sw, sh, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return undefined;
  }
}

// Tải file về máy
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
