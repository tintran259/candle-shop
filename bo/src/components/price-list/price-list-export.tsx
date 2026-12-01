// Tạo và tải file PDF bảng giá (docs/pages/price-list.md). Thư viện PDF + mẫu PDF chỉ tải khi bấm xuất (tách bundle)
import { imageUrl } from "@/lib/craft/image-url";
import { priceListFileName, type PriceSection } from "@/lib/price-list";
import type { PriceListPdfProps } from "./price-list-pdf";

const THUMB = 160;

// Ảnh → JPEG vuông data URL (react-pdf chỉ đọc JPEG / PNG; ảnh Cloudinary trả WebP / AVIF, ảnh chọn từ máy là WebP).
// Giải mã bằng thẻ <img> (đọc được nhiều loại ảnh hơn createImageBitmap, kể cả JPEG lớn), cắt giữa thành ô vuông. Lỗi thì bỏ ảnh
async function toJpeg(src: string | undefined): Promise<string | undefined> {
  if (!src) return undefined;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl(src, THUMB / 2) ?? src;
    // Ảnh tải quá 8 giây thì bỏ (không để cả file treo vì một ảnh)
    await Promise.race([img.decode(), new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000))]);
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) return undefined;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = THUMB;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, THUMB, THUMB);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, THUMB, THUMB);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return undefined;
  }
}

export async function downloadPriceList(props: Omit<PriceListPdfProps, "logo" | "sections"> & { sections: PriceSection[] }) {
  const [{ pdf }, { PriceListPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./price-list-pdf")]);
  const sections = await Promise.all(props.sections.map(async (sec) => ({ ...sec, rows: await Promise.all(sec.rows.map(async (r) => ({ ...r, image: await toJpeg(r.image) }))) })));
  const blob = await pdf(<PriceListPdf {...props} sections={sections} logo={`${window.location.origin}/logo-2510-light.png`} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = priceListFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return blob.size;
}
