// Chỉnh ảnh (cắt / xoay) trước khi lưu: cắt thẳng vào ảnh (không lưu tham số) nên web, BO, ảnh chia sẻ đều hiện đúng khung đã chọn.
// Ảnh vừa chọn: cắt từ file gốc độ nét cao (không phải bản đã nén 800px). Chỉnh lại lần nữa trong cùng phiên thì mở lại đúng khung cũ trên ảnh gốc
// (nhớ trong bộ nhớ, mất khi tải lại trang). Ảnh đã lưu trên Cloudinary: mở ảnh đã lưu (đã là ảnh đã cắt lần trước)
// Khung cắt tính theo % ảnh (đã xoay): x, y, width, height từ 0 đến 100
export type CropBox = { x: number; y: number; width: number; height: number };
// ratio: rộng / cao; không có = kéo tự do. label ngắn để hàng nút vừa màn hình điện thoại; title là tên đầy đủ
export type CropAspect = { label: string; title: string; ratio?: number };

export const ASPECT = {
  square: { label: "1:1", title: "Vuông", ratio: 1 },
  wide: { label: "16:9", title: "Ngang rộng", ratio: 16 / 9 },
  photo: { label: "3:2", title: "Ngang", ratio: 3 / 2 },
  landscape: { label: "4:3", title: "Ngang", ratio: 4 / 3 },
  portrait: { label: "3:4", title: "Dọc", ratio: 3 / 4 },
  // Ảnh mùi hương trên web (/mui-huong)
  tall: { label: "4:5", title: "Dọc", ratio: 4 / 5 },
  free: { label: "Tự do", title: "Kéo khung tự do, không giữ tỉ lệ" },
} satisfies Record<string, CropAspect>;

// Ảnh minh chứng (khiếu nại, hoàn tiền), ảnh trong bài Cẩm nang: mặc định kéo tự do (cả ảnh), chỉ cắt khi cần
export const FREE_FIRST: CropAspect[] = [ASPECT.free, ASPECT.square, ASPECT.landscape, ASPECT.portrait];

type Edit = { source: string; box?: CropBox; rotation?: number; aspect?: string };
const history = new Map<string, Edit>();

// Gọi khi vừa chọn file: nhớ file gốc cho ảnh xem trước (data URL) vừa tạo
export function rememberOriginal(preview: string, file: File) {
  history.set(preview, { source: URL.createObjectURL(file) });
}

// Ảnh cần mở để chỉnh + khung lần trước (nếu có)
export const editOf = (src: string): Edit => history.get(src) ?? { source: src };

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    // Ảnh Cloudinary: cần CORS để vẽ lên canvas (Cloudinary cho phép mọi nguồn)
    if (/^https?:/.test(src)) img.crossOrigin = "anonymous";
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error("Không mở được ảnh để chỉnh."));
    img.src = src;
  });

// Ảnh đã xoay (bội số 90°) vẽ lên canvas
async function turned(source: string, rotation: number) {
  const img = await load(source);
  const quarter = rotation % 180 !== 0;
  const canvas = document.createElement("canvas");
  canvas.width = quarter ? img.naturalHeight : img.naturalWidth;
  canvas.height = quarter ? img.naturalWidth : img.naturalHeight;
  const c = canvas.getContext("2d")!;
  c.translate(canvas.width / 2, canvas.height / 2);
  c.rotate((rotation * Math.PI) / 180);
  c.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return canvas;
}

// Ảnh xoay để hiện trong khung chỉnh (không xoay thì dùng thẳng ảnh gốc)
export async function rotatedView(source: string, rotation: number) {
  if (!rotation) return source;
  const canvas = await turned(source, rotation);
  return URL.createObjectURL(await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), "image/webp", 0.9)));
}

// Cắt khung box (% ảnh đã xoay), thu về cạnh dài ≤ maxSide → data URL WebP (giữ nền trong suốt)
export async function cropImage(source: string, box: CropBox, rotation: number, maxSide: number, aspect?: string): Promise<string> {
  const full = await turned(source, rotation);
  const sx = (box.x / 100) * full.width;
  const sy = (box.y / 100) * full.height;
  const sw = (box.width / 100) * full.width;
  const sh = (box.height / 100) * full.height;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(sw * scale));
  out.height = Math.max(1, Math.round(sh * scale));
  const o = out.getContext("2d")!;
  o.imageSmoothingQuality = "high";
  o.drawImage(full, sx, sy, sw, sh, 0, 0, out.width, out.height);
  const result = out.toDataURL("image/webp", 0.85);
  history.set(result, { source, box, rotation, aspect });
  return result;
}
