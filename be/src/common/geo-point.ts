// Tọa độ một địa chỉ (docs/pages/delivery.md): tự tìm theo chữ (source auto, approx = gần đúng — chưa đúng số nhà) hoặc chỉnh tay (manual).
// address = chuỗi địa chỉ lúc lấy tọa độ — địa chỉ đổi thì BO biết tọa độ đã cũ và lấy lại. Dùng cho Order.shippingGeo, ShopSettings.senderGeo
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Prisma } from '../generated/prisma/client.js';

export const GEO_SOURCES = ['auto', 'manual'] as const;

export class GeoDto {
  @IsNumber() @Min(-90) @Max(90) lat: number;
  @IsNumber() @Min(-180) @Max(180) lng: number;
  @IsIn(GEO_SOURCES, { message: 'Nguồn tọa độ không hợp lệ.' }) source: (typeof GEO_SOURCES)[number];
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsBoolean() approx?: boolean;
}

export type Geo = { lat: number; lng: number; source: (typeof GEO_SOURCES)[number]; address?: string; approx?: boolean };

const num = (x: unknown, max: number) => (typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= max ? x : undefined);

// Ghi vào cột Json: chỉ giữ các trường đã biết; không có → NULL
export const geoToDb = (g?: GeoDto | null) =>
  g ? ({ lat: g.lat, lng: g.lng, source: g.source, ...(g.address ? { address: g.address } : {}), ...(g.approx ? { approx: true } : {}) } as Prisma.InputJsonValue) : Prisma.DbNull;

// Đọc từ cột Json (hoặc file sao lưu): sai dạng thì bỏ
export function geoFromDb(v: unknown): Geo | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const g = v as Record<string, unknown>;
  const lat = num(g.lat, 90);
  const lng = num(g.lng, 180);
  if (lat === undefined || lng === undefined || !(GEO_SOURCES as readonly unknown[]).includes(g.source)) return undefined;
  return { lat, lng, source: g.source as Geo['source'], ...(typeof g.address === 'string' && g.address ? { address: g.address } : {}), ...(g.approx === true ? { approx: true } : {}) };
}
