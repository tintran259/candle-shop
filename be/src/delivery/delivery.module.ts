// Trang Giao đơn — shop tự giao (docs/pages/delivery.md).
// /admin/geo: đổi địa chỉ ra tọa độ, ma trận quãng đường (OpenStreetMap: Nominatim + OSRM, miễn phí) — BO tự tìm thứ tự giao ngắn nhất.
// /admin/delivery: lưu tọa độ của đơn (không ghi lịch sử đơn), chuyến giao (điểm xuất phát, thứ tự đơn, quay về hay không, trạng thái)
import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import type { DeliveryTrip } from '../generated/prisma/client.js';
import { GeoDto, geoToDb } from '../common/geo-point.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Osm } from '../geo/osm.js';

// Tối đa 1 điểm xuất phát + 25 đơn mỗi chuyến
export const MAX_STOPS = 25;

class GeocodeDto {
  @IsString() @MinLength(3) @MaxLength(300) address: string;
}

class PointDto {
  @IsNumber() @Min(-90) @Max(90) lat: number;
  @IsNumber() @Min(-180) @Max(180) lng: number;
}

class MatrixDto {
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(MAX_STOPS + 1) @ValidateNested({ each: true }) @Type(() => PointDto) points: PointDto[];
}

class StartDto extends PointDto {
  @IsOptional() @IsString() @MaxLength(300) label?: string;
}

class StopDto {
  @IsString() @MaxLength(60) orderId: string;
  @IsOptional() @IsInt() @Min(0) distance?: number;
  @IsOptional() @IsInt() @Min(0) duration?: number;
}

export const TRIP_STATUSES = ['planned', 'active', 'done'] as const;

class TripDto {
  @IsOptional() @IsString() @MaxLength(60) id?: string;
  @IsOptional() @IsIn(TRIP_STATUSES) status?: (typeof TRIP_STATUSES)[number];
  @ValidateNested() @Type(() => StartDto) start: StartDto;
  @IsBoolean() roundTrip: boolean;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(MAX_STOPS) @ValidateNested({ each: true }) @Type(() => StopDto) stops: StopDto[];
  @IsOptional() @IsInt() @Min(0) distance?: number;
  @IsOptional() @IsInt() @Min(0) duration?: number;
}

const tripDto = (t: DeliveryTrip) => ({
  id: t.id,
  status: t.status,
  start: t.start,
  roundTrip: t.roundTrip,
  stops: t.stops,
  distance: t.distance,
  duration: t.duration,
  createdAt: t.createdAt.toISOString(),
  updatedAt: t.updatedAt.toISOString(),
});

@Injectable()
export class DeliveryService {
  constructor(private readonly prisma: PrismaService) {}

  async setGeo(orderId: string, geo: GeoDto | null) {
    const found = await this.prisma.order.findUnique({ where: { id: orderId }, select: { id: true } });
    if (!found) throw new NotFoundException('Không tìm thấy đơn hàng.');
    await this.prisma.order.update({ where: { id: orderId }, data: { shippingGeo: geoToDb(geo) } });
    return { orderId, geo };
  }

  // Chuyến chưa xong (mới nhất trước) + 10 chuyến xong gần nhất
  async list() {
    const [open, done] = await Promise.all([
      this.prisma.deliveryTrip.findMany({ where: { status: { not: 'done' } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.deliveryTrip.findMany({ where: { status: 'done' }, orderBy: { updatedAt: 'desc' }, take: 10 }),
    ]);
    return [...open, ...done].map(tripDto);
  }

  private async data(dto: TripDto) {
    const ids = dto.stops.map((s) => s.orderId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Một đơn chỉ có một lần trong chuyến.');
    const found = await this.prisma.order.count({ where: { id: { in: ids } } });
    if (found !== ids.length) throw new BadRequestException('Có đơn trong chuyến không còn.');
    return {
      status: dto.status ?? 'planned',
      start: { lat: dto.start.lat, lng: dto.start.lng, ...(dto.start.label ? { label: dto.start.label } : {}) },
      roundTrip: dto.roundTrip,
      stops: dto.stops.map((s) => ({ orderId: s.orderId, ...(s.distance !== undefined ? { distance: s.distance } : {}), ...(s.duration !== undefined ? { duration: s.duration } : {}) })),
      distance: dto.distance ?? 0,
      duration: dto.duration ?? 0,
    };
  }

  async create(dto: TripDto) {
    const id = dto.id ?? `trip-${Date.now().toString(36)}`;
    if (await this.prisma.deliveryTrip.findUnique({ where: { id } })) throw new BadRequestException('Chuyến giao đã tồn tại.');
    return tripDto(await this.prisma.deliveryTrip.create({ data: { id, ...(await this.data(dto)) } }));
  }

  async replace(id: string, dto: TripDto) {
    await this.find(id);
    return tripDto(await this.prisma.deliveryTrip.update({ where: { id }, data: await this.data(dto) }));
  }

  async remove(id: string) {
    await this.find(id);
    await this.prisma.deliveryTrip.delete({ where: { id } });
  }

  private async find(id: string) {
    const t = await this.prisma.deliveryTrip.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Không tìm thấy chuyến giao.');
    return t;
  }
}

@ApiTags('geo')
@ApiBearerAuth()
@Controller('admin/geo')
export class GeoController {
  constructor(private readonly osm: Osm) {}

  @Post('geocode')
  @HttpCode(200)
  async geocode(@Body() body: GeocodeDto) {
    const found = await this.osm.geocode(body.address.trim());
    if (!found) throw new NotFoundException('Không tìm thấy địa chỉ này trên bản đồ — kiểm tra lại địa chỉ.');
    return found;
  }

  @Post('matrix')
  @HttpCode(200)
  matrix(@Body() body: MatrixDto) {
    return this.osm.matrix(body.points);
  }
}

@ApiTags('delivery')
@ApiBearerAuth()
@Controller('admin/delivery')
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  // Lưu / xóa (body null) tọa độ địa chỉ giao của đơn — không ghi lịch sử đơn
  @Put('orders/:id/geo')
  setGeo(@Param('id') id: string, @Body() body: GeoDto) {
    return this.delivery.setGeo(id, body);
  }

  @Delete('orders/:id/geo')
  @HttpCode(204)
  async clearGeo(@Param('id') id: string) {
    await this.delivery.setGeo(id, null);
  }

  @Get('trips')
  list() {
    return this.delivery.list();
  }

  @Post('trips')
  create(@Body() body: TripDto) {
    return this.delivery.create(body);
  }

  @Put('trips/:id')
  replace(@Param('id') id: string, @Body() body: TripDto) {
    return this.delivery.replace(id, body);
  }

  @Delete('trips/:id')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    await this.delivery.remove(id);
  }
}

@Module({ controllers: [GeoController, DeliveryController], providers: [Osm, DeliveryService] })
export class DeliveryModule {}
