// Mùi hương trên web (docs/pages/scents.md): BO thêm / sửa / ẩn / xóa (/api/admin/scents), web đọc mùi đang hiện (/api/shop/scents).
// Mỗi mùi gắn tinh dầu trong Kho → web tự liệt kê mẫu nến có công thức dùng tinh dầu đó. Thay đổi báo web làm mới ngay (tag `scents`)
import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { Public } from '../auth/auth.guard.js';
import { slugify } from '../common/text.js';
import { WebRevalidate } from '../common/web-revalidate.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { IMAGE, IMAGE_MAX } from '../site-theme/blocks.dto.js';
import { SLUG } from '../posts/post-rules.js';
import { LIMITS, SCENT_FAMILIES, toAdmin, toShop } from './scent-rules.js';

class ScentDto {
  @IsOptional() @IsString() @MaxLength(60) id?: string;
  @IsString()
  @MaxLength(LIMITS.name, { message: `Tên mùi tối đa ${LIMITS.name} ký tự.` })
  name: string;
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.nameEn, {
    message: `Tên tiếng Anh tối đa ${LIMITS.nameEn} ký tự.`,
  })
  nameEn?: string;
  // Trống = tự tạo từ tên
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.slug, { message: `Đường dẫn tối đa ${LIMITS.slug} ký tự.` })
  slug?: string;
  @IsString() @MaxLength(30) family: string;
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.tagline, {
    message: `Câu giới thiệu tối đa ${LIMITS.tagline} ký tự.`,
  })
  tagline?: string;
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.description, {
    message: `Mô tả tối đa ${LIMITS.description} ký tự.`,
  })
  description?: string;
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.notes, { message: `Nốt đầu tối đa ${LIMITS.notes} ký tự.` })
  topNotes?: string;
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.notes, {
    message: `Nốt giữa tối đa ${LIMITS.notes} ký tự.`,
  })
  heartNotes?: string;
  @IsOptional()
  @IsString()
  @MaxLength(LIMITS.notes, {
    message: `Nốt cuối tối đa ${LIMITS.notes} ký tự.`,
  })
  baseNotes?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIMITS.moods, {
    message: `Tối đa ${LIMITS.moods} gợi ý "Hợp với".`,
  })
  @IsString({ each: true })
  @MaxLength(LIMITS.mood, {
    each: true,
    message: `Mỗi gợi ý "Hợp với" tối đa ${LIMITS.mood} ký tự.`,
  })
  moods?: string[];
  @IsOptional()
  @IsString()
  @Matches(IMAGE, { message: 'Ảnh không hợp lệ.' })
  @MaxLength(IMAGE_MAX)
  image?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(LIMITS.materials, {
    message: `Gắn tối đa ${LIMITS.materials} tinh dầu.`,
  })
  @IsString({ each: true })
  materialIds?: string[];
  @IsOptional() @IsInt() @Min(0) @Max(9999) sortOrder?: number;
  @IsOptional() @IsBoolean() published?: boolean;
}

const ORDER = [{ sortOrder: 'asc' as const }, { name: 'asc' as const }];
const clean = (v?: string) => v?.trim() || null;

@Injectable()
export class ScentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly web: WebRevalidate,
  ) {}

  async list() {
    return (await this.prisma.scent.findMany({ orderBy: ORDER })).map(toAdmin);
  }

  // Kiểm tra + chuẩn hóa. Hiện trên web thì phải có mô tả
  private async data(dto: ScentDto, id: string) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Nhập tên mùi hương.');
    if (!SCENT_FAMILIES.some((f) => f.id === dto.family)) throw new BadRequestException('Nhóm hương không hợp lệ.');
    const slug = slugify(dto.slug?.trim() || name)
      .slice(0, LIMITS.slug)
      .replace(/-+$/, '');
    if (!SLUG.test(slug)) throw new BadRequestException('Đường dẫn chỉ gồm chữ không dấu, số và dấu gạch nối.');
    const taken = await this.prisma.scent.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (taken && taken.id !== id) throw new ConflictException(`Đường dẫn "${slug}" đã có mùi hương khác dùng.`);
    const materialIds = [...new Set(dto.materialIds ?? [])];
    if (materialIds.length) {
      const found = await this.prisma.material.count({
        where: { id: { in: materialIds } },
      });
      if (found !== materialIds.length) throw new BadRequestException('Có tinh dầu không còn trong Kho, chọn lại.');
    }
    const description = dto.description?.trim() ?? '';
    const published = dto.published ?? false;
    if (published && !description) throw new BadRequestException('Viết mô tả trước khi hiện mùi hương trên web.');
    return {
      slug,
      name,
      nameEn: clean(dto.nameEn),
      family: dto.family,
      tagline: clean(dto.tagline),
      description,
      topNotes: clean(dto.topNotes),
      heartNotes: clean(dto.heartNotes),
      baseNotes: clean(dto.baseNotes),
      moods: [...new Set((dto.moods ?? []).map((m) => m.trim()).filter(Boolean))],
      image: clean(dto.image),
      materialIds,
      sortOrder: dto.sortOrder ?? 0,
      published,
    };
  }

  async create(dto: ScentDto) {
    const id = dto.id ?? `scent-${Date.now().toString(36)}`;
    if (
      await this.prisma.scent.findUnique({
        where: { id },
        select: { id: true },
      })
    )
      throw new ConflictException('Mùi hương đã tồn tại.');
    const row = await this.prisma.scent.create({
      data: { id, ...(await this.data(dto, id)) },
    });
    this.web.scents();
    return toAdmin(row);
  }

  async replace(id: string, dto: ScentDto) {
    if (
      !(await this.prisma.scent.findUnique({
        where: { id },
        select: { id: true },
      }))
    )
      throw new NotFoundException('Không tìm thấy mùi hương.');
    const row = await this.prisma.scent.update({
      where: { id },
      data: await this.data(dto, id),
    });
    this.web.scents();
    return toAdmin(row);
  }

  async remove(id: string) {
    const { count } = await this.prisma.scent.deleteMany({ where: { id } });
    if (!count) throw new NotFoundException('Không tìm thấy mùi hương.');
    this.web.scents();
  }

  // Web: mùi đang hiện + mẫu nến (mọi trạng thái — web chỉ giữ mẫu đang bán) có công thức dùng tinh dầu của mùi
  async shopList() {
    const scents = await this.prisma.scent.findMany({
      where: { published: true },
      orderBy: ORDER,
    });
    const oils = [...new Set(scents.flatMap((s) => s.materialIds))];
    const lines = oils.length
      ? await this.prisma.productRecipeLine.findMany({
          where: { materialId: { in: oils } },
          select: { productId: true, materialId: true },
        })
      : [];
    return scents.map((s) => toShop(s, [...new Set(lines.filter((l) => s.materialIds.includes(l.materialId)).map((l) => l.productId))]));
  }
}

@ApiTags('scents')
@ApiBearerAuth()
@Controller('admin/scents')
export class ScentsController {
  constructor(private readonly scents: ScentsService) {}

  @Get()
  list() {
    return this.scents.list();
  }

  @Post()
  create(@Body() body: ScentDto) {
    return this.scents.create(body);
  }

  @Put(':id')
  replace(@Param('id') id: string, @Body() body: ScentDto) {
    return this.scents.replace(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.scents.remove(id);
  }
}

@ApiTags('shop')
@Public()
@Controller('shop/scents')
export class ShopScentsController {
  constructor(private readonly scents: ScentsService) {}

  // Mọi mùi đang hiện (ít mục nên trả một lần, kèm mô tả) — trang danh sách và trang chi tiết dùng chung
  @Get()
  list() {
    return this.scents.shopList();
  }
}

@Module({
  controllers: [ScentsController, ShopScentsController],
  providers: [ScentsService, WebRevalidate],
})
export class ScentsModule {}
