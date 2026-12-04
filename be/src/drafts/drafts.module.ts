// Trạng thái phụ của BO, lưu theo tài khoản thay vì từng trình duyệt:
// đơn đang tạo dở (docs/pages/orders.md#đơn-nháp), sản phẩm đang thêm dở (docs/pages/products.md#sản-phẩm-nháp) và id các thông báo đã đọc.
// Hai bản nháp chung bảng OrderDraft, phân biệt theo id: 'current' (đơn), 'product' (sản phẩm)
import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsObject, IsString } from 'class-validator';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

class DraftDto {
  // Giá trị form (Tạo đơn: ngày làm xong dạng YYYY-MM-DD; không giữ nguyên liệu, không tính lượt mã giảm giá)
  @IsObject() values: Record<string, unknown>;
}

const ORDER = 'current';
const PRODUCT = 'product';

class ReadDto {
  @ArrayMaxSize(1000) @IsString({ each: true }) ids: string[];
}

@Injectable()
export class DraftsService {
  constructor(private readonly prisma: PrismaService) {}

  async draft(id: string) {
    const row = await this.prisma.orderDraft.findUnique({ where: { id } });
    return row ? { values: row.values, savedAt: row.savedAt.toISOString() } : null;
  }

  async saveDraft(id: string, values: Record<string, unknown>) {
    const data = { values: values as Prisma.InputJsonValue, savedAt: new Date() };
    await this.prisma.orderDraft.upsert({ where: { id }, create: { id, ...data }, update: data });
    return this.draft(id);
  }

  async clearDraft(id: string) {
    await this.prisma.orderDraft.deleteMany({ where: { id } });
  }

  async readIds() {
    return (await this.prisma.notificationRead.findMany({ orderBy: { readAt: 'asc' } })).map((r) => r.id);
  }

  async markRead(ids: string[]) {
    await this.prisma.notificationRead.createMany({ data: [...new Set(ids)].map((id) => ({ id })), skipDuplicates: true });
    return this.readIds();
  }
}

@ApiTags('drafts')
@ApiBearerAuth()
@Controller('admin')
export class DraftsController {
  constructor(private readonly drafts: DraftsService) {}

  @Get('order-draft')
  orderDraft() {
    return this.drafts.draft(ORDER);
  }

  @Put('order-draft')
  saveOrderDraft(@Body() body: DraftDto) {
    return this.drafts.saveDraft(ORDER, body.values);
  }

  @Delete('order-draft')
  @HttpCode(204)
  clearOrderDraft() {
    return this.drafts.clearDraft(ORDER);
  }

  // Sản phẩm đang thêm dở (form Thêm sản phẩm), một bản cho cả BO
  @Get('product-draft')
  productDraft() {
    return this.drafts.draft(PRODUCT);
  }

  @Put('product-draft')
  saveProductDraft(@Body() body: DraftDto) {
    return this.drafts.saveDraft(PRODUCT, body.values);
  }

  @Delete('product-draft')
  @HttpCode(204)
  clearProductDraft() {
    return this.drafts.clearDraft(PRODUCT);
  }

  @Get('notifications/read')
  readIds() {
    return this.drafts.readIds();
  }

  @Post('notifications/read')
  @HttpCode(200)
  markRead(@Body() body: ReadDto) {
    return this.drafts.markRead(body.ids);
  }
}

@Module({ controllers: [DraftsController], providers: [DraftsService] })
export class DraftsModule {}
