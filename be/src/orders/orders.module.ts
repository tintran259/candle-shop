// Đơn hàng (docs/pages/orders.md, docs/workflow.md). Mọi thao tác trả đơn sau khi đổi, đúng dạng Order của BO
import { Body, Controller, Get, HttpCode, Module, Param, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { DashboardQuery, discountSaved, orderDashboard } from './order-dashboard.js';
import { OrderPageQuery, orderPage } from './order-page.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthedRequest } from '../auth/auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SettingsModule } from '../settings/settings.module.js';
import {
  AdvanceDto,
  CancelDto,
  ComplaintDto,
  CreateOrderDto,
  DuplicateDto,
  EditOrderDto,
  NoteDto,
  OrderQuery,
  ReasonDto,
  RefundDto,
  RefundDueDto,
  ResendDto,
  ReturnDto,
  ScheduleDto,
  ShipDto,
  TestDto,
} from './orders.dto.js';
import { OrderAfterService } from './order-after.service.js';
import { OrderDuplicateService } from './order-duplicate.service.js';
import { OrderEditService } from './order-edit.service.js';
import { OrderFlowService } from './order-flow.service.js';
import { ImportOrdersDto, OrderImportService } from './order-import.service.js';
import { OrdersService } from './orders.service.js';
import { heldNeeds } from './order-stock.js';

const by = (req: AuthedRequest) => req.session?.name ?? 'Admin';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('admin/orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly editor: OrderEditService,
    private readonly flow: OrderFlowService,
    private readonly after: OrderAfterService,
    private readonly importer: OrderImportService,
    private readonly duplicate: OrderDuplicateService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  list(@Query() q: OrderQuery) {
    return this.orders.list(q.status, q.scope);
  }

  // Tổng quan: đơn có thể rơi vào kỳ đang xem + kỳ trước, đơn đang xử lý, ngày đơn đầu tiên của từng khách
  @Get('dashboard')
  dashboard(@Query() q: DashboardQuery) {
    return orderDashboard(this.prisma, q.since);
  }

  // Tổng tiền đã giảm qua mã giảm giá (đầu trang Mã giảm giá)
  @Get('discount-saved')
  discountSaved() {
    return discountSaved(this.prisma);
  }

  // Trang Đơn hàng: lọc / tìm / sắp xếp / phân trang ở BE, chỉ trả đầy đủ các đơn của trang
  @Get('page')
  page(@Query() q: OrderPageQuery) {
    return orderPage(this.prisma, q);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.orders.get(id);
  }

  @Post()
  create(@Body() body: CreateOrderDto, @Req() req: AuthedRequest) {
    return this.orders.create(body, by(req));
  }

  // Nhập đơn từ Excel: BO dựng sẵn dữ liệu từng đơn, BE làm lần lượt, trả kết quả từng đơn
  @Post('import')
  @HttpCode(200)
  import(@Body() body: ImportOrdersDto, @Req() req: AuthedRequest) {
    return this.importer.run(body, by(req));
  }

  @Put(':id')
  edit(@Param('id') id: string, @Body() body: EditOrderDto, @Req() req: AuthedRequest) {
    return this.editor.edit(id, body, by(req));
  }

  @Post(':id/advance')
  @HttpCode(200)
  advance(@Param('id') id: string, @Body() body: AdvanceDto, @Req() req: AuthedRequest) {
    return this.flow.advance(id, by(req), body?.received);
  }

  @Post(':id/ship')
  @HttpCode(200)
  ship(@Param('id') id: string, @Body() body: ShipDto, @Req() req: AuthedRequest) {
    return this.flow.ship(id, body, by(req));
  }

  @Put(':id/shipment')
  updateShipment(@Param('id') id: string, @Body() body: ShipDto, @Req() req: AuthedRequest) {
    return this.flow.updateShipment(id, body, by(req));
  }

  @Post(':id/delivery-failed')
  @HttpCode(200)
  failDelivery(@Param('id') id: string, @Body() body: ReasonDto, @Req() req: AuthedRequest) {
    return this.flow.failDelivery(id, body.reason, by(req));
  }

  @Post(':id/redeliver')
  @HttpCode(200)
  redeliver(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.flow.redeliver(id, by(req));
  }

  @Post(':id/unship')
  @HttpCode(200)
  unship(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.flow.unship(id, by(req));
  }

  @Post(':id/return')
  @HttpCode(200)
  startReturn(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.flow.startReturn(id, by(req));
  }

  @Post(':id/receive-return')
  @HttpCode(200)
  receiveReturn(@Param('id') id: string, @Body() body: ReturnDto, @Req() req: AuthedRequest) {
    return this.flow.receiveReturn(id, body, by(req));
  }

  @Post(':id/resend')
  @HttpCode(200)
  resend(@Param('id') id: string, @Body() body: ResendDto, @Req() req: AuthedRequest) {
    return this.flow.resend(id, body, by(req));
  }

  @Patch(':id/ready-date')
  reschedule(@Param('id') id: string, @Body() body: ScheduleDto, @Req() req: AuthedRequest) {
    return this.flow.reschedule(id, body.readyDate, by(req));
  }

  @Patch(':id/internal-note')
  setInternalNote(@Param('id') id: string, @Body() body: NoteDto, @Req() req: AuthedRequest) {
    return this.flow.setInternalNote(id, body.internalNote, by(req));
  }

  // Đơn thử: không tính vào doanh thu, báo cáo; Kho và các bước vẫn như đơn thường
  @Patch(':id/test')
  setTest(@Param('id') id: string, @Body() body: TestDto, @Req() req: AuthedRequest) {
    return this.flow.setTest(id, body.isTest, by(req));
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@Param('id') id: string, @Body() body: CancelDto, @Req() req: AuthedRequest) {
    return this.after.cancel(id, body, by(req));
  }

  // Đơn Hoàn tất nhập trùng với đơn khác: hủy, không tính tiền, hoàn Kho
  @Post(':id/cancel-duplicate')
  @HttpCode(200)
  cancelDuplicate(@Param('id') id: string, @Body() body: DuplicateDto, @Req() req: AuthedRequest) {
    return this.duplicate.cancel(id, body.originalId, by(req));
  }

  @Post(':id/refund')
  @HttpCode(200)
  recordRefund(@Param('id') id: string, @Body() body: RefundDto, @Req() req: AuthedRequest) {
    return this.after.recordRefund(id, body, by(req));
  }

  @Post(':id/refund-due')
  @HttpCode(200)
  setRefundDue(@Param('id') id: string, @Body() body: RefundDueDto, @Req() req: AuthedRequest) {
    return this.after.setRefundDue(id, body.amount, by(req));
  }

  @Post(':id/refund-overpaid')
  @HttpCode(200)
  refundPart(@Param('id') id: string, @Body() body: RefundDto, @Req() req: AuthedRequest) {
    return this.after.refundPart(id, body, by(req));
  }

  @Post(':id/complaints')
  complain(@Param('id') id: string, @Body() body: ComplaintDto, @Req() req: AuthedRequest) {
    return this.after.complain(id, body, by(req));
  }
}

// Nguyên liệu đang giữ cho các đơn Đã thanh toán: { materialId: lượng }. Tồn dùng được = tồn − đang giữ
@ApiTags('orders')
@ApiBearerAuth()
@Controller('admin/stock-holds')
export class StockHoldsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list() {
    return Object.fromEntries(await heldNeeds(this.prisma));
  }
}

@Module({
  imports: [SettingsModule],
  controllers: [OrdersController, StockHoldsController],
  providers: [OrdersService, OrderEditService, OrderFlowService, OrderAfterService, OrderImportService, OrderDuplicateService],
})
export class OrdersModule {}
