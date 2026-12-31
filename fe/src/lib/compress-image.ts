// Nén ảnh trên trình duyệt trước khi gửi (thiệp lời chúc): cạnh dài tối đa 1600px, WebP (trình duyệt không xuất WebP thì JPEG),
// giảm dần chất lượng / cỡ tới khi dưới ~1 MB (BE nhận tối đa 1,4 triệu ký tự data URL mỗi ảnh)
const MAX_CHARS = 1_300_000;

export async function compressImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    for (const [side, q] of [
      [1600, 0.82],
      [1400, 0.75],
      [1200, 0.7],
      [1000, 0.65],
    ] as const) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * k);
      canvas.height = Math.round(bmp.height * k);
      canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      let url = canvas.toDataURL("image/webp", q);
      if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", q);
      if (url.length <= MAX_CHARS) return url;
    }
    throw new Error("Ảnh quá lớn.");
  } finally {
    bmp.close();
  }
}
