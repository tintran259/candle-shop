// Dữ liệu gửi lên của thiệp lời chúc — web (khách tạo / sửa) và BO (shop tạo hộ / sửa / gắn đơn)
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { LIMITS, STATUSES, TEMPLATES, type Status, type Template } from './code.js';
import { MAX_PHOTO_CHARS } from './photos.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class GreetingDto {
  @IsIn(TEMPLATES, { message: 'Mẫu thiệp không đúng.' }) template: Template;
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên người nhận.' })
  @MaxLength(LIMITS.to, { message: `Tên người nhận tối đa ${LIMITS.to} ký tự.` })
  to: string;
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập tên người gửi.' })
  @MaxLength(LIMITS.from, { message: `Tên người gửi tối đa ${LIMITS.from} ký tự.` })
  from: string;
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng viết lời chúc.' })
  @MaxLength(LIMITS.message, { message: `Lời chúc tối đa ${LIMITS.message} ký tự.` })
  message: string;
  // URL ảnh đã có của thiệp (giữ) hoặc data URL ảnh mới (BE tải lên)
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIMITS.photos, { message: `Tối đa ${LIMITS.photos} ảnh.` })
  @IsString({ each: true })
  @MaxLength(MAX_PHOTO_CHARS, { each: true, message: 'Ảnh quá lớn.' })
  photos?: string[];
}

// Khách tạo trên web: kèm ô bẫy bot + số mili giây từ lúc mở trang (như form Liên hệ)
export class CreateGreetingDto extends GreetingDto {
  @IsOptional() @IsString() @MaxLength(200) website?: string;
  @IsOptional() @IsInt() @Min(0) elapsed?: number;
}

// Shop tạo hộ: thiệp mở ngay; có mã đơn thì gắn luôn
export class AdminCreateGreetingDto extends GreetingDto {
  @Transform(trim) @IsOptional() @IsString() @MaxLength(40) orderCode?: string;
}

// Shop sửa: gửi trường nào đổi trường đó. orderCode "" / null = bỏ gắn đơn
export class AdminUpdateGreetingDto {
  @IsOptional() @IsIn(TEMPLATES, { message: 'Mẫu thiệp không đúng.' }) template?: Template;
  @Transform(trim) @IsOptional() @IsString() @IsNotEmpty({ message: 'Vui lòng nhập tên người nhận.' }) @MaxLength(LIMITS.to) to?: string;
  @Transform(trim) @IsOptional() @IsString() @IsNotEmpty({ message: 'Vui lòng nhập tên người gửi.' }) @MaxLength(LIMITS.from) from?: string;
  @Transform(trim) @IsOptional() @IsString() @IsNotEmpty({ message: 'Vui lòng viết lời chúc.' }) @MaxLength(LIMITS.message) message?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(LIMITS.photos, { message: `Tối đa ${LIMITS.photos} ảnh.` }) @IsString({ each: true }) @MaxLength(MAX_PHOTO_CHARS, { each: true }) photos?: string[];
  @IsOptional() @IsIn(STATUSES) status?: Status;
  @Transform(trim) @IsOptional() @IsString() @MaxLength(40) orderCode?: string | null;
}
