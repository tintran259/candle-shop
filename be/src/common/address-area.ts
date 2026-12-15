// Mã hành chính của một địa chỉ (docs/pages/address.md): BO chọn / tự nhận từ ô địa chỉ, lưu kèm chuỗi địa chỉ đầy đủ
// (Order.shippingArea, ShopSettings.senderArea). kind: new = 34 tỉnh, 2 cấp (từ 1/7/2025); old = 63 tỉnh, 3 cấp (có quận / huyện).
// Mã theo danh mục hành chính (provinces.open-api.vn) — BE chỉ kiểm dạng, không tra danh mục; chuỗi địa chỉ vẫn là bản dùng để in / giao
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Prisma } from '../generated/prisma/client.js';

export class AreaDto {
  @IsIn(['new', 'old'], { message: 'Loại địa chỉ không hợp lệ.' }) kind: 'new' | 'old';
  @IsInt() @Min(1) @Max(999) province: number;
  // Chỉ địa chỉ cũ
  @IsOptional() @IsInt() @Min(1) @Max(9999) district?: number;
  @IsInt() @Min(1) @Max(99999) ward: number;
}

export type Area = { kind: 'new' | 'old'; province: number; district?: number; ward: number };

// Ghi vào cột Json: chỉ giữ các trường đã biết; không có → NULL (xóa mã cũ khi sửa đơn bỏ chọn)
export const areaToDb = (a?: AreaDto | null) =>
  a ? ({ kind: a.kind, province: a.province, ...(a.kind === 'old' && a.district ? { district: a.district } : {}), ward: a.ward } as Prisma.InputJsonValue) : Prisma.DbNull;

// Đọc từ cột Json (hoặc file sao lưu): sai dạng thì bỏ
export function areaFromDb(v: unknown): Area | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const a = v as Record<string, unknown>;
  const int = (x: unknown) => (Number.isInteger(x) && (x as number) > 0 ? (x as number) : undefined);
  const province = int(a.province);
  const ward = int(a.ward);
  if ((a.kind !== 'new' && a.kind !== 'old') || !province || !ward) return undefined;
  const district = a.kind === 'old' ? int(a.district) : undefined;
  return { kind: a.kind, province, ...(district ? { district } : {}), ward };
}
