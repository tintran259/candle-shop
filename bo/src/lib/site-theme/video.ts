// Video nền hero (BO › Giao diện web). Chọn video: chỉ giữ tệp trên máy + link xem trước (blob:) — chưa tải lên đâu.
// Bấm Lưu nháp / Đăng: uploadVideo() tải thẳng lên Cloudinary (chữ ký BE, resource "video") rồi thay bằng URL.
// Video không lưu trong DB: chưa cấu hình kho ảnh (BE 503) thì báo lỗi. Chế độ dữ liệu trên trình duyệt (chỉ e2e) đổi thành data URL
import { api, ApiError } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";

// Cloudinary gói Free chỉ biến đổi (nén, đổi cỡ) video tới 40 MB khi xem
export const MAX_VIDEO_MB = 40;
// Lớn hơn thì nhắc nén bớt — khách xem trên điện thoại tải lâu
export const HEAVY_VIDEO_MB = 15;

// Tệp đang chờ tải lên, theo link xem trước
const pending = new Map<string, File>();

export const isPendingVideo = (src: string) => src.startsWith("blob:");

export function pickVideo(file: File) {
  const url = URL.createObjectURL(file);
  pending.set(url, file);
  return url;
}

type Signed = { uploadUrl: string; apiKey: string; timestamp: number; folder: string; signature: string; items?: { publicId: string; signature: string }[] };

// Gọi khi Lưu: video mới chọn → URL Cloudinary; video đã có URL giữ nguyên. name: tên có nghĩa trên Cloudinary (vd "Giao diện Tết video hero")
export async function uploadVideo(src: string, name: string): Promise<string> {
  if (!isPendingVideo(src)) return src;
  const file = pending.get(src);
  if (!file) throw new Error("Video đã chọn không còn trên máy — chọn lại video.");
  if (!REMOTE) return new Promise((ok, fail) => Object.assign(new FileReader(), { onload: (e: ProgressEvent<FileReader>) => ok(String(e.target?.result)), onerror: fail }).readAsDataURL(file));
  let signed: Signed;
  try {
    signed = await api<Signed>("POST", "/admin/uploads/sign", { folder: "site", resource: "video", names: [name] });
  } catch (e) {
    if (e instanceof ApiError && e.status === 503) throw new Error("Chưa cấu hình kho ảnh (Cloudinary) — chưa tải video lên được. Xem docs/backend.md#kho-ảnh-cloudinary.");
    throw e;
  }
  const item = signed.items?.[0];
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("folder", signed.folder);
  if (item) form.append("public_id", item.publicId);
  form.append("signature", item?.signature ?? signed.signature);
  const res = await fetch(signed.uploadUrl, { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) throw new Error(`Không tải được video lên${data.error?.message ? `: ${data.error.message}` : ""}.`);
  pending.delete(src);
  URL.revokeObjectURL(src);
  return data.secure_url;
}

// Video trên Cloudinary: nén tự động, bề ngang tối đa width, luôn MP4 (mọi trình duyệt chạy được). Video khác giữ nguyên — như fe/src/lib/shop.ts
const CLOUD = /^https:\/\/res\.cloudinary\.com\/.+\/video\/upload\//;
export function videoUrl(src: string, width: number) {
  if (!CLOUD.test(src)) return src;
  return src.replace("/video/upload/", `/video/upload/q_auto,vc_auto,c_limit,w_${width}/`).replace(/\.\w+$/, ".mp4");
}
// Ảnh khung đầu của video (hiện trong lúc video tải / máy bật giảm chuyển động)
export function videoPoster(src: string, width: number) {
  if (!CLOUD.test(src)) return undefined;
  return src.replace("/video/upload/", `/video/upload/so_0,q_auto,c_limit,w_${width}/`).replace(/\.\w+$/, ".jpg");
}
