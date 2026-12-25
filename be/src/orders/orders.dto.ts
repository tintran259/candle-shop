// Dữ liệu gửi lên cho Đơn hàng (docs/pages/orders.md). Giống form Tạo đơn / Sửa đơn và các popup trong drawer đơn của BO
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsBoolean, IsEmail, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested } from 'class-validator';
import { AreaDto } from '../common/address-area.js';
import { RecipeLineDto, SupplyDto } from '../materials/materials.dto.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^[\d\s+.()-]{9,20}$/;
export const CHANNELS = { phone: 'Điện thoại', zalo: 'Zalo', facebook: 'Facebook', store: 'Tại cửa hàng', other: 'Khác' } as const;
export const STATUSES = ['pending', 'paid', 'producing', 'ready', 'shipping', 'completed', 'delivery_failed', 'returning', 'returned', 'cancelled'] as const;

export class CustomerDto {
  @IsString() @MinLength(1, { message: 'Nhập tên khách.' }) @MaxLength(60) name: string;
  @Matches(PHONE, { message: 'Số điện thoại chưa đúng.' }) phone: string;
  @IsOptional() @ValidateIf((_, v) => v !== '') @IsEmail({}, { message: 'Email chưa đúng.' }) email?: string;
}

// Một dòng: nến có sẵn (productId), nến theo yêu cầu (mô tả gửi xưởng, công thức 1 cây, giá BO đặt) hoặc nguyên liệu bán lại (materialId)
export class LineDto {
  @IsIn(['product', 'custom', 'material']) kind: 'product' | 'custom' | 'material';
  @IsOptional() @IsString() productId?: string;
  @IsOptional() @IsString() materialId?: string;
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() @MaxLength(500) custom?: string;
  // Bản BO cũ (Thủ công) còn gửi — bỏ qua, không lưu
  @IsOptional() @IsObject() craft?: Record<string, unknown>;
  @IsOptional() @ValidateNested({ each: true }) @Type(() => RecipeLineDto) recipe?: RecipeLineDto[];
  @IsInt() @Min(0) price: number;
  @IsInt() @Min(1) @Max(1000) quantity: number;
  // BE tự điền cho dòng nguyên liệu (resale.ts), không nhận từ ngoài
  unit?: string;
}

class OrderFields {
  @ValidateNested() @Type(() => CustomerDto) customer: CustomerDto;
  @IsString() @MinLength(1, { message: 'Nhập địa chỉ giao.' }) @MaxLength(300) shippingAddress: string;
  // Mã tỉnh / (huyện) / phường của địa chỉ giao — không bắt buộc (địa chỉ nhập tay)
  @IsOptional() @ValidateNested() @Type(() => AreaDto) shippingArea?: AreaDto;
  // Phí giao của đơn này (admin có thể sửa khác phí trong Cài đặt). Bỏ trống = phí của phương thức
  @IsOptional() @IsInt() @Min(0) shippingFee?: number;
  @IsOptional() @IsString() carrierId?: string;
  @Matches(DAY, { message: 'Ngày làm xong dạng YYYY-MM-DD.' }) readyDate: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @IsOptional() @IsString() @MaxLength(1000) internalNote?: string;
  // Vật dụng kèm đơn (hộp, thiệp…): không tính tiền khách, giữ / trừ Kho. Sửa đơn: chỉ đổi khi còn sửa được sản phẩm
  @IsOptional() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => SupplyDto) supplies?: SupplyDto[];
  // Đơn sỉ: % chiết khấu so với giá lẻ (giá từng dòng BO gửi đã trừ). Tạo đơn: bỏ trống = đơn lẻ. Sửa đơn: bỏ trống = giữ nguyên, null = về đơn lẻ
  @IsOptional() @IsInt() @Min(0) @Max(90) wholesale?: number | null;
}

export class CreateOrderDto extends OrderFields {
  // Bỏ trống thì BE tự tạo. BO gửi id đã tạo sẵn để đơn đang mở giữ nguyên id
  @IsOptional() @Matches(/^ord-[a-z0-9-]{3,40}$/, { message: 'Mã đơn dạng ord-…' }) id?: string;
  @IsString() shippingMethod: string;
  @ArrayMinSize(1, { message: 'Thêm ít nhất một sản phẩm.' }) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => LineDto) lines: LineDto[];
  @IsOptional() @IsString() @MaxLength(40) discountCode?: string;
  // full = trả đủ khi đặt, deposit = cọc depositPercent % tiền hàng, later = trả toàn bộ khi nhận hàng
  @IsIn(['full', 'deposit', 'later']) paymentPlan: 'full' | 'deposit' | 'later';
  // % cọc của đơn này (1–99). Bỏ trống = % trong Cài đặt
  @IsOptional() @IsInt() @Min(1) @Max(99) depositPercent?: number;
  @IsIn(['vnpay', 'momo', 'cod']) paymentMethod: 'vnpay' | 'momo' | 'cod';
  // Đã nhận tiền (cọc / đủ) lúc tạo đơn → đơn Đã thanh toán. Trả sau: đã xác nhận đơn (chưa thu gì)
  @IsBoolean() received: boolean;
  @IsOptional() @IsString() @MaxLength(100) transactionId?: string;
  @IsIn(Object.keys(CHANNELS)) channel: keyof typeof CHANNELS;
  // Khách đang bị chặn đặt hàng: phải xác nhận "Vẫn tạo đơn"
  @IsOptional() @IsBoolean() allowBlocked?: boolean;
  // Kho không đủ nguyên liệu: đã xác nhận "Vẫn nhận đơn" (mua thêm rồi mới Bắt đầu làm được)
  @IsOptional() @IsBoolean() allowShort?: boolean;
}

export class EditOrderDto extends OrderFields {
  @IsOptional() @IsString() shippingMethod?: string;
  // Chỉ khi đơn còn Chờ thanh toán / Đã thanh toán. Bỏ trống = giữ sản phẩm và mã giảm giá
  @IsOptional() @ArrayMinSize(1) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => LineDto) lines?: LineDto[];
  @IsOptional() @IsString() @MaxLength(40) discountCode?: string;
  // Kho không đủ nguyên liệu: đã xác nhận "Vẫn nhận đơn" (mua thêm rồi mới Bắt đầu làm được)
  @IsOptional() @IsBoolean() allowShort?: boolean;
}

export class ShipDto {
  // Bỏ trống = đơn vị chọn lúc tạo đơn
  @IsOptional() @IsString() carrierId?: string;
  @IsOptional() @IsString() @MaxLength(60) trackingCode?: string;
  // Phí shop trả đơn vị vận chuyển cho lượt này
  @IsOptional() @IsInt() @Min(0) cost?: number;
}

export class ResendDto extends ShipDto {
  // Phí khách trả thêm, bỏ trống = phí gửi lại trong Cài đặt
  @IsOptional() @IsInt() @Min(0) fee?: number;
}

export class ReasonDto {
  @IsString() @MinLength(1, { message: 'Nhập lý do.' }) @MaxLength(500) reason: string;
}

export class ReturnDto {
  @IsIn(['good', 'damaged']) condition: 'good' | 'damaged';
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  // Phí hoàn hàng shop trả đơn vị vận chuyển
  @IsOptional() @IsInt() @Min(0) returnFee?: number;
}

// Chuyển bước. received: số tiền thực nhận khi xác nhận đã thanh toán (bỏ trống = đúng số đang chờ)
export class AdvanceDto {
  @IsOptional() @IsInt() @Min(1) @Max(1_000_000_000) received?: number;
}

export class ScheduleDto {
  @Matches(DAY, { message: 'Ngày làm xong dạng YYYY-MM-DD.' }) readyDate: string;
}

export class NoteDto {
  @IsString() @MaxLength(1000) internalNote: string;
}

// Gắn / bỏ nhãn đơn thử
export class TestDto {
  @IsBoolean() isTest: boolean;
}

export class CancelDto extends ReasonDto {
  @IsOptional() @IsIn(['returned', 'stocked', 'consumed']) outcome?: 'returned' | 'stocked' | 'consumed';
  @IsOptional() @IsIn(['customer', 'shop']) fault?: 'customer' | 'shop';
  // Số tiền sẽ hoàn (admin sửa từ số gợi ý, 0 = không hoàn). Bỏ trống thì tính theo lỗi: shop hoàn hết, khách giữ phần cọc
  @IsOptional() @IsInt() @Min(0) refund?: number;
}

// Hủy do nhập trùng: id đơn đúng (cùng số điện thoại khách)
export class DuplicateDto {
  @IsString() @MaxLength(100) originalId: string;
}

// Đổi số tiền cần hoàn của đơn đã hủy chưa ghi hoàn (0 = không hoàn)
export class RefundDueDto {
  @IsInt() @Min(0) amount: number;
}

export class RefundDto {
  @IsInt() @Min(1) amount: number;
  @IsOptional() @ArrayMaxSize(10) @IsString({ each: true }) images?: string[];
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

class PickDto {
  @IsString() itemId: string;
  @IsInt() @Min(1) quantity: number;
}

export class ComplaintDto extends ReasonDto {
  @IsOptional() @ArrayMaxSize(10) @IsString({ each: true }) images?: string[];
  @IsIn(['resend', 'refund', 'none']) resolution: 'resend' | 'refund' | 'none';
  @IsOptional() @IsInt() @Min(1) refundAmount?: number;
  @IsOptional() @ArrayMaxSize(10) @IsString({ each: true }) refundImages?: string[];
  @IsOptional() @IsString() @MaxLength(500) refundNote?: string;
  // Gửi bù: các cây gửi lại và ngày làm xong của đơn gửi bù
  @IsOptional() @ValidateNested({ each: true }) @Type(() => PickDto) picks?: PickDto[];
  @IsOptional() @Matches(DAY) readyDate?: string;
}

export class OrderQuery {
  @IsOptional() @IsIn(STATUSES) status?: (typeof STATUSES)[number];
  // active: đơn còn việc phải làm (BO giữ sẵn trong máy cho số trên menu, thông báo, Xưởng, giữ Kho, Giao đơn)
  @IsOptional() @IsIn(['active']) scope?: 'active';
}
