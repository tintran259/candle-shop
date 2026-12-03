// Logo có đọc được trên nền của nó không (docs/pages/site-theme.md): Logo tối nằm trên nền kem (trang Sản phẩm, Cẩm nang, chân trang, menu điện thoại),
// Logo sáng nằm trên ảnh hero tối. Lấy các điểm ảnh đặc (không trong suốt) của logo, tính độ tương phản WCAG của từng điểm với màu nền rồi lấy trung vị:
// logo một màu ra đúng màu chữ, logo nhiều màu (chữ + mũ Noel…) ra màu chiếm phần lớn. Dưới MIN_CONTRAST thì cảnh báo.
// Đo thật 03/12/2026: logo Noel màu kem đặt ở ô Logo tối = 1,52 trên nền kem (gần như không thấy); logo nâu đồng có sẵn của web = 4,95
export const MIN_CONTRAST = 2.5;

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (r: number, g: number, b: number) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const hexLuminance = (hex: string) => luminance(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));

// Điểm ảnh RGBA (getImageData) → trung vị độ tương phản với nền (null: ảnh trong suốt hết). solid: không có chỗ nào trong suốt (JPG, PNG nền đặc — web hiện cả khung nền)
export function logoContrast(rgba: ArrayLike<number>, backdrop: string): { contrast: number | null; solid: boolean } {
  const bg = hexLuminance(backdrop);
  const ratios: number[] = [];
  let solid = true;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const alpha = rgba[i + 3];
    if (alpha < 250) solid = false;
    if (alpha < 128) continue;
    const l = luminance(rgba[i], rgba[i + 1], rgba[i + 2]);
    ratios.push((Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05));
  }
  ratios.sort((a, b) => a - b);
  return { contrast: ratios.length ? ratios[Math.floor(ratios.length / 2)] : null, solid };
}

// "contrast": khó thấy trên nền; "solid": ảnh không có nền trong suốt; null: ổn / không đọc được ảnh
export type LogoIssue = "contrast" | "solid" | null;

export function logoIssue(rgba: ArrayLike<number>, backdrop: string): LogoIssue {
  const { contrast, solid } = logoContrast(rgba, backdrop);
  if (solid) return "solid";
  return contrast !== null && contrast < MIN_CONTRAST ? "contrast" : null;
}

// Đọc ảnh (data URL vừa chọn / link Cloudinary — Cloudinary cho trang khác đọc điểm ảnh), thu nhỏ còn 96px rồi đánh giá. Không đọc được thì null (không cảnh báo)
export async function checkLogo(src: string, backdrop: string): Promise<LogoIssue> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  try {
    await img.decode();
    const width = 96;
    const height = img.naturalWidth && img.naturalHeight ? Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * width)) : 24;
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);
    return logoIssue(ctx.getImageData(0, 0, width, height).data, backdrop);
  } catch {
    return null;
  }
}
