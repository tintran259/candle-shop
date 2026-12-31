// Kho ảnh Cloudinary: BO tải ảnh thẳng lên Cloudinary, BE chỉ ký phép tải lên (khóa bí mật nằm ở BE, không lộ ra trình duyệt).
// DB chỉ lưu URL ảnh. Chưa cấu hình (thiếu biến CLOUDINARY_*) thì trả 503 — BO lưu ảnh kiểu cũ (data URL) cho tới khi cấu hình
import { Body, Controller, HttpCode, Module, Post, ServiceUnavailableException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createHash } from 'node:crypto';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { slugify, uniqueSlug } from '../common/text.js';

// Thư mục trên Cloudinary theo nơi dùng ảnh
export const RESOURCES = ['image', 'video'] as const;
export const FOLDERS = ['products', 'craft', 'orders', 'site', 'blog', 'misc', 'greetings'] as const;
// Loại tệp: ảnh (mặc định) / video (video nền hero) — Cloudinary nhận ở hai đường khác nhau, chữ ký như nhau
const ROOT = 'candle2510';

class SignDto {
  @IsOptional() @IsIn(FOLDERS) folder?: (typeof FOLDERS)[number];
  @IsOptional() @IsIn(RESOURCES) resource?: (typeof RESOURCES)[number];
  // Tên có nghĩa cho từng ảnh, BO tự đặt theo nơi dùng (vd tên sản phẩm) → public_id "nen-vanilla-20261118-151230"
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(120, { each: true }) names?: string[];
}

// Tên ảnh trên Cloudinary: tên bỏ dấu (≤ 60 ký tự) + ngày giờ VN lúc tải; trùng trong cùng lượt thì thêm -2, -3…
export function publicIds(names: string[], now = new Date()) {
  const vn = new Date(now.getTime() + 7 * 3_600_000).toISOString();
  const stamp = `${vn.slice(0, 10).replace(/-/g, '')}-${vn.slice(11, 19).replace(/:/g, '')}`;
  const taken = new Set<string>();
  return names.map((n) => {
    const id = uniqueSlug(`${slugify(n).slice(0, 60).replace(/-+$/, '') || 'anh'}-${stamp}`, taken);
    taken.add(id);
    return id;
  });
}

// Chữ ký Cloudinary: các tham số (trừ file, api_key) xếp theo tên, nối "a=1&b=2", thêm api_secret, băm SHA-1
export function signParams(params: Record<string, string | number>, secret: string) {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1')
    .update(text + secret)
    .digest('hex');
}

@ApiTags('uploads')
@ApiBearerAuth()
@Controller('admin/uploads')
export class UploadsController {
  // Trả tham số để BO POST file tới uploadUrl (multipart: file, api_key, timestamp, folder, signature). Chữ ký dùng trong 1 giờ.
  // Có names: thêm items — mỗi ảnh một public_id có nghĩa + chữ ký riêng (gửi kèm public_id)
  @Post('sign')
  @HttpCode(200)
  sign(@Body() body: SignDto) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const secret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !secret) throw new ServiceUnavailableException('Chưa cấu hình kho ảnh (Cloudinary).');
    const folder = `${ROOT}/${body.folder ?? 'misc'}`;
    const timestamp = Math.floor(Date.now() / 1000);
    return {
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${body.resource ?? 'image'}/upload`,
      apiKey,
      timestamp,
      folder,
      signature: signParams({ folder, timestamp }, secret),
      ...(body.names?.length && {
        items: publicIds(body.names).map((publicId) => ({ publicId, signature: signParams({ folder, public_id: publicId, timestamp }, secret) })),
      }),
    };
  }
}

@Module({ controllers: [UploadsController] })
export class UploadsModule {}
