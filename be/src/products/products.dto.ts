// Dữ liệu gửi lên cho Sản phẩm trưng bày (docs/pages/products.md). Giống drawer thêm / sửa của BO
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsBoolean, IsIn, IsInt, IsObject, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { RecipeLineDto } from '../materials/materials.dto.js';

export const SIZES = ['small', 'medium', 'big'] as const;
export const STATUS = ['active', 'hidden'] as const;

export class ProductDto {
  // Bỏ trống thì lấy slug làm id. Sửa sản phẩm giữ id cũ dù đổi slug
  @IsOptional() @IsString() @MaxLength(80) id?: string;
  @IsString() @MinLength(1, { message: 'Nhập tên sản phẩm.' }) @MaxLength(120) name: string;
  // Bỏ trống thì tạo từ tên
  @IsOptional() @IsString() @MaxLength(80) slug?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsInt() @Min(1000, { message: 'Nhập giá bán.' }) price: number;
  @IsOptional() @IsInt() @Min(0) salePrice?: number;
  // Ảnh đầu tiên là ảnh chính: URL hoặc data URL (BO đang lưu ảnh dạng chuỗi)
  @ArrayMinSize(1, { message: 'Cần ít nhất 1 ảnh.' }) @ArrayMaxSize(10) @IsString({ each: true }) images: string[];
  @IsString() @MinLength(1, { message: 'Chọn danh mục.' }) categoryId: string;
  // Concept (dịp lễ) — không bắt buộc, nhiều concept. Sửa toàn bộ (PUT) mà không gửi thì sản phẩm rời mọi concept
  @IsOptional() @ArrayMaxSize(20) @IsString({ each: true }) conceptIds?: string[];
  // Cỡ trên web, BO suy ra từ dung tích hũ
  @IsIn(SIZES) size: (typeof SIZES)[number];
  @IsOptional() @IsString() @MaxLength(120) scent?: string;
  @IsOptional() @IsString() @MaxLength(120) waxType?: string;
  @IsOptional() @IsInt() @Min(1) @Max(1000) burnTime?: number;
  // Kích thước ghi tự do ("8 × 8 × 9 cm"), trọng lượng (gram)
  @IsOptional() @IsString() @MaxLength(60) dimensions?: string;
  @IsOptional() @IsInt() @Min(1) @Max(100000) weight?: number;
  // Công thức 1 cây (BO dựng từ khung Công thức: hũ, sáp, tinh dầu, nguyên liệu khác): trừ Kho khi Bắt đầu làm
  @IsOptional() @ValidateNested({ each: true }) @Type(() => RecipeLineDto) recipe?: RecipeLineDto[];
  // Cây đã làm sẵn còn ở shop. Bỏ trống thì giữ số đang có
  @IsOptional() @IsInt() @Min(0) @Max(10000) readyStock?: number;
  // Lựa chọn Thủ công cũ ({ selection, extras }) — BO không gửi nữa (bỏ Thủ công 22/12/2026), nhận để không lỗi bản BO cũ
  @IsOptional() @IsObject() build?: Record<string, unknown>;
  @IsIn(STATUS) status: (typeof STATUS)[number];
  @IsBoolean() isNew: boolean;
  @IsBoolean() isFeatured: boolean;
}

// Bật / tắt trên bảng và thao tác hàng loạt khi chọn nhiều
export class BulkPatchDto {
  @ArrayMinSize(1) @IsString({ each: true }) ids: string[];
  @IsOptional() @IsIn(STATUS) status?: (typeof STATUS)[number];
  @IsOptional() @IsBoolean() isNew?: boolean;
  @IsOptional() @IsBoolean() isFeatured?: boolean;
}

export class IdsDto {
  @ArrayMinSize(1) @IsString({ each: true }) ids: string[];
}
