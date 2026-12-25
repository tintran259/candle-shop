// Nhập đơn từ Excel (BO › Đơn hàng › Nhập Excel — docs/api.md#nhập-đơn-từ-excel). BO đọc file, dựng sẵn dữ liệu Tạo đơn / Sửa đơn;
// BE làm lần lượt từng đơn bằng đúng các thao tác như bấm tay (tạo đơn, sửa đơn, chuyển bước, giao cho vận chuyển) — mỗi thao tác một giao dịch,
// lỗi đơn nào thì báo đơn đó, đơn khác vẫn nhập. Chỉ chuyển bước tiến, không lùi
import { Injectable } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsIn, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { CreateOrderDto, EditOrderDto } from './orders.dto.js';
import { OrderEditService } from './order-edit.service.js';
import { OrderFlowService } from './order-flow.service.js';
import { OrdersService } from './orders.service.js';

const FLOW = ['pending', 'paid', 'producing', 'ready', 'shipping', 'completed'] as const;
type Step = (typeof FLOW)[number];
const LABEL: Record<Step, string> = { pending: 'Chờ thanh toán', paid: 'Đã thanh toán', producing: 'Đang làm', ready: 'Chờ giao', shipping: 'Đang giao', completed: 'Hoàn tất' };

export class ImportItemDto {
  // Dòng Excel đầu tiên của đơn — để BO báo kết quả theo dòng
  @IsInt() @Min(1) row: number;
  // Đơn mới: dữ liệu như POST /admin/orders. Đơn có sẵn: id (+ edit nếu có thay đổi)
  @IsOptional() @ValidateNested() @Type(() => CreateOrderDto) create?: CreateOrderDto;
  @IsOptional() @IsString() id?: string;
  @IsOptional() @ValidateNested() @Type(() => EditOrderDto) edit?: EditOrderDto;
  // Trạng thái muốn tới (chỉ tiến)
  @IsOptional() @IsIn(FLOW) target?: Step;
}

export class ImportOrdersDto {
  @ArrayMinSize(1, { message: 'File không có đơn nào để nhập.' }) @ArrayMaxSize(500) @ValidateNested({ each: true }) @Type(() => ImportItemDto) items: ImportItemDto[];
}

export type ImportResult = { row: number; ok: boolean; code?: string; action: 'create' | 'update' | 'none'; status?: string; message?: string };

const errorText = (e: unknown) => {
  const r = (e as { getResponse?: () => unknown }).getResponse?.();
  const m = r && typeof r === 'object' ? (r as { message?: unknown }).message : undefined;
  return Array.isArray(m) ? m.join(' ') : typeof m === 'string' ? m : e instanceof Error ? e.message : 'Lỗi không rõ.';
};

@Injectable()
export class OrderImportService {
  constructor(
    private readonly orders: OrdersService,
    private readonly editor: OrderEditService,
    private readonly flow: OrderFlowService,
  ) {}

  async run(dto: ImportOrdersDto, by: string): Promise<ImportResult[]> {
    const results: ImportResult[] = [];
    // Lần lượt (không song song): mã đơn cấp theo thứ tự, Kho trừ đúng thứ tự trong file
    for (const item of dto.items) results.push(await this.one(item, by));
    return results;
  }

  private async one(item: ImportItemDto, by: string): Promise<ImportResult> {
    let action: ImportResult['action'] = 'none';
    let order: { id: string; code: string; status: string };
    try {
      if (item.create) {
        // BE tự cấp id / mã đơn; khách bị chặn, thiếu nguyên liệu: chủ shop tự nhập file nên vẫn tạo (thiếu thì dừng trước Bắt đầu làm)
        Object.assign(item.create, { id: undefined, allowBlocked: true, allowShort: true });
        order = (await this.orders.create(item.create, by)).order;
        action = 'create';
      } else if (item.id) {
        if (item.edit) item.edit.allowShort = true;
        order = item.edit ? (await this.editor.edit(item.id, item.edit, by)).order : await this.orders.get(item.id);
        if (item.edit) action = 'update';
      } else return { row: item.row, ok: false, action, message: 'Thiếu dữ liệu đơn.' };
    } catch (e) {
      return { row: item.row, ok: false, action, message: errorText(e) };
    }
    // Chuyển bước tới trạng thái trong file. Lỗi giữa chừng (Kho thiếu, cần mã vận đơn…) thì dừng, đơn giữ bước đã tới
    const to = item.target ? FLOW.indexOf(item.target) : -1;
    while (FLOW.indexOf(order.status as Step) >= 0 && FLOW.indexOf(order.status as Step) < to) {
      try {
        order = order.status === 'ready' ? await this.flow.ship(order.id, {}, by) : await this.flow.advance(order.id, by);
        if (action === 'none') action = 'update';
      } catch (e) {
        return { row: item.row, ok: true, code: order.code, action, status: order.status, message: `Dừng ở ${LABEL[order.status as Step]}: ${errorText(e)}` };
      }
    }
    return { row: item.row, ok: true, code: order.code, action, status: order.status };
  }
}
