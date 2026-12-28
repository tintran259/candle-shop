// Nguồn sỉ nguyên liệu (docs/pages/suppliers.md): danh bạ nơi mua sỉ — tên, mô tả, ảnh hoặc icon, link hoặc SĐT (ít nhất một), địa chỉ + mã tỉnh / phường.
// Chỉ lưu thông tin liên lạc, chưa nối với Kho (nguyên liệu, phiếu nhập)
import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { AreaDto, areaFromDb, areaToDb } from '../common/address-area.js';
import { Prisma, type Supplier } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Tên icon có sẵn ở BO (lib/suppliers/types.ts)
export const SUPPLIER_ICONS = ['shop', 'truck', 'factory', 'inbox', 'experiment', 'fire', 'color', 'gift', 'global', 'phone'] as const;

class SupplierDto {
  @IsOptional() @IsString() @MaxLength(60) id?: string;
  @IsString() @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  // URL ảnh (Cloudinary) hoặc data URL khi chưa cấu hình kho ảnh (body JSON tối đa 10 MB)
  @IsOptional() @IsString() image?: string;
  @IsOptional() @IsString() @MaxLength(30) icon?: string;
  @IsOptional() @IsString() @MaxLength(500) link?: string;
  @IsOptional()
  @IsString()
  @MaxLength(30)
  @Matches(/^[\d\s+().-]*$/, {
    message: 'Số điện thoại chỉ gồm số, dấu cách, + ( ) . -',
  })
  phone?: string;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  // Mã tỉnh / (quận) / phường của địa chỉ — ô địa chỉ như Tạo đơn, không bắt buộc
  @IsOptional() @ValidateNested() @Type(() => AreaDto) area?: AreaDto;
}

const opt = <T>(v: T | null) => v ?? undefined;
const toDto = (s: Supplier) => ({
  id: s.id,
  name: s.name,
  description: opt(s.description),
  image: opt(s.image),
  icon: opt(s.icon),
  link: opt(s.link),
  phone: opt(s.phone),
  address: opt(s.address),
  area: areaFromDb(s.area),
  createdAt: s.createdAt.toISOString(),
});

// Link không có giao thức thì thêm https:// (vd "shopee.vn/abc")
export const normalizeLink = (v?: string) => {
  const s = v?.trim();
  if (!s) return null;
  return /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
};

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return (
      await this.prisma.supplier.findMany({
        orderBy: [{ createdAt: 'desc' }, { name: 'asc' }],
      })
    ).map(toDto);
  }

  private data(dto: SupplierDto) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Nhập tên nguồn sỉ.');
    const link = normalizeLink(dto.link);
    if (link && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(link)) throw new BadRequestException('Link không hợp lệ.');
    const phone = dto.phone?.trim() || null;
    if (phone && phone.replace(/\D/g, '').length < 8) throw new BadRequestException('Số điện thoại quá ngắn.');
    if (!link && !phone) throw new BadRequestException('Nhập link hoặc số điện thoại.');
    const icon = dto.icon?.trim() || null;
    if (icon && !(SUPPLIER_ICONS as readonly string[]).includes(icon)) throw new BadRequestException('Icon không hợp lệ.');
    // Có ảnh thì không cần icon
    const image = dto.image?.trim() || null;
    const address = dto.address?.trim().replace(/\s+/g, ' ') || null;
    return {
      name,
      description: dto.description?.trim() || null,
      image,
      icon: image ? null : icon,
      link,
      phone,
      address,
      // Không còn địa chỉ thì bỏ luôn mã
      area: address ? areaToDb(dto.area) : Prisma.DbNull,
    };
  }

  async create(dto: SupplierDto) {
    const data = this.data(dto);
    const id = dto.id ?? `sup-${Date.now().toString(36)}`;
    if (await this.prisma.supplier.findUnique({ where: { id } })) throw new ConflictException('Nguồn sỉ đã tồn tại.');
    return toDto(await this.prisma.supplier.create({ data: { id, ...data } }));
  }

  async replace(id: string, dto: SupplierDto) {
    await this.find(id);
    return toDto(
      await this.prisma.supplier.update({
        where: { id },
        data: this.data(dto),
      }),
    );
  }

  async remove(id: string) {
    await this.find(id);
    await this.prisma.supplier.delete({ where: { id } });
  }

  private async find(id: string) {
    const row = await this.prisma.supplier.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Không tìm thấy nguồn sỉ.');
    return row;
  }
}

@ApiTags('suppliers')
@ApiBearerAuth()
@Controller('admin/suppliers')
export class SuppliersController {
  constructor(private readonly suppliers: SuppliersService) {}

  @Get()
  list() {
    return this.suppliers.list();
  }

  @Post()
  create(@Body() body: SupplierDto) {
    return this.suppliers.create(body);
  }

  @Put(':id')
  replace(@Param('id') id: string, @Body() body: SupplierDto) {
    return this.suppliers.replace(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.suppliers.remove(id);
  }
}

@Module({ controllers: [SuppliersController], providers: [SuppliersService] })
export class SuppliersModule {}
