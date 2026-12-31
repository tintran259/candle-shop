// Ảnh thiệp lời chúc: web gửi ảnh đã nén dạng data URL → BE tải lên Cloudinary (thư mục candle2510/greetings), lưu URL.
// Chưa cấu hình Cloudinary (máy dev) thì giữ data URL. Xóa thiệp / bỏ ảnh thì xóa ảnh trên Cloudinary (lỗi thì bỏ qua — dọn ở BO › Kho ảnh)
import { BadGatewayException } from '@nestjs/common';
import { destroyImages, ROOT } from '../media/cloudinary.js';
import { publicIds, signParams } from '../uploads/uploads.module.js';

// Ảnh web nén còn ~100–400 KB; trần ~1 MB mỗi ảnh
export const MAX_PHOTO_CHARS = 1_400_000;
const DATA = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
export const isPhotoData = (s: string) => s.length <= MAX_PHOTO_CHARS && DATA.test(s);
const FOLDER = `${ROOT}/greetings`;

const cloud = () => {
  const name = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  return name && key && secret ? { name, key, secret } : null;
};

// Tải một ảnh lên, trả URL https. name: tên có nghĩa (vd "thiep-K7QM2X9P") → public_id "thiep-k7qm2x9p-20261231-101500"
export async function storePhoto(dataUrl: string, name: string): Promise<string> {
  const c = cloud();
  if (!c) return dataUrl;
  const timestamp = Math.floor(Date.now() / 1000);
  const [publicId] = publicIds([name]);
  const form = new FormData();
  form.append('file', dataUrl);
  form.append('api_key', c.key);
  form.append('timestamp', String(timestamp));
  form.append('folder', FOLDER);
  form.append('public_id', publicId);
  form.append('signature', signParams({ folder: FOLDER, public_id: publicId, timestamp }, c.secret));
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${c.name}/image/upload`, { method: 'POST', body: form, signal: AbortSignal.timeout(30_000) });
    const data = (await res.json()) as { secure_url?: string };
    if (res.ok && data.secure_url) return data.secure_url;
  } catch {
    // mạng lỗi: báo bên dưới
  }
  throw new BadGatewayException('Chưa tải được ảnh lên, thử lại sau ít phút.');
}

// ".../upload/v123/candle2510/greetings/thiep-k7qm2x9p-20261231.webp" → "candle2510/greetings/thiep-k7qm2x9p-20261231"
export const photoPublicId = (url: string) => /\/(candle2510\/greetings\/[^/.]+)\.[a-z0-9]+$/i.exec(url)?.[1] ?? null;

export async function dropPhotos(urls: string[]) {
  const ids = urls.map(photoPublicId).filter((id): id is string => !!id);
  if (!ids.length || !cloud()) return;
  try {
    await destroyImages(ids);
  } catch {
    // Cloudinary lỗi: ảnh còn lại hiện "không dùng" ở Kho ảnh
  }
}
