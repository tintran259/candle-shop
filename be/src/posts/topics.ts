// Chủ đề bài Cẩm nang (docs/pages/blog.md#chủ-đề): 3 chủ đề có sẵn nằm trong code (không xóa được, không cần dữ liệu) + chủ đề chủ shop thêm ở BO (bảng PostTopic).
// id: mã lưu ở bài (Post.topic); slug: đường dẫn lọc trên web (/cam-nang?chu-de=<slug>). Xóa được chủ đề đã thêm khi không còn bài nào dùng
import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import { Public } from '../auth/auth.guard.js';
import { WebRevalidate } from '../common/web-revalidate.js';
import { fold, slugify } from '../common/text.js';
import { PrismaService } from '../prisma/prisma.service.js';

export type Topic = { id: string; name: string; slug: string };

export const DEFAULT_TOPICS: Topic[] = [
  { id: 'care', name: 'Cách dùng nến', slug: 'cach-dung-nen' },
  { id: 'scent', name: 'Chọn mùi hương', slug: 'chon-mui' },
  { id: 'gift', name: 'Quà tặng', slug: 'qua-tang' },
];
export const TOPIC_NAME_MAX = 40;

class TopicDto {
  @IsString() @MaxLength(TOPIC_NAME_MAX, { message: `Tên chủ đề tối đa ${TOPIC_NAME_MAX} ký tự.` }) name: string;
}

@Injectable()
export class TopicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly web: WebRevalidate,
  ) {}

  // Có sẵn trước, rồi chủ đề thêm theo thứ tự tạo
  async list(): Promise<Topic[]> {
    const custom = await this.prisma.postTopic.findMany({ orderBy: { createdAt: 'asc' }, select: { id: true, name: true, slug: true } });
    return [...DEFAULT_TOPICS, ...custom];
  }

  async exists(id: string) {
    return DEFAULT_TOPICS.some((t) => t.id === id) || !!(await this.prisma.postTopic.findUnique({ where: { id }, select: { id: true } }));
  }

  // Tên trùng (không phân biệt hoa / thường / dấu) → 409. id = slug = tên bỏ dấu
  async create(dto: TopicDto) {
    const name = dto.name.trim().replace(/\s+/g, ' ');
    if (!name) throw new BadRequestException('Nhập tên chủ đề.');
    const slug = slugify(name).slice(0, 60).replace(/-+$/, '');
    if (!slug) throw new BadRequestException('Tên chủ đề cần có chữ hoặc số.');
    const all = await this.list();
    if (all.some((t) => fold(t.name) === fold(name) || t.slug === slug || t.id === slug)) throw new ConflictException(`Chủ đề "${name}" đã có.`);
    const row = await this.prisma.postTopic.create({ data: { id: slug, name, slug }, select: { id: true, name: true, slug: true } });
    this.web.posts();
    return row;
  }

  // Xóa chủ đề đã thêm. Chủ đề có sẵn → 400; đang có bài (kể cả nháp) → 409, không xóa (bài không bị mất chủ đề)
  async remove(id: string) {
    if (DEFAULT_TOPICS.some((t) => t.id === id)) throw new BadRequestException('Không xóa được chủ đề có sẵn.');
    const row = await this.prisma.postTopic.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Không tìm thấy chủ đề.');
    const used = await this.prisma.post.count({ where: { topic: id } });
    if (used) throw new ConflictException(`Chủ đề "${row.name}" đang có ${used} bài — chuyển các bài sang chủ đề khác trước khi xóa.`);
    await this.prisma.postTopic.delete({ where: { id } });
    this.web.posts();
  }
}

@ApiTags('posts')
@ApiBearerAuth()
@Controller('admin/post-topics')
export class TopicsController {
  constructor(private readonly topics: TopicsService) {}

  @Get()
  list() {
    return this.topics.list();
  }

  @Post()
  create(@Body() body: TopicDto) {
    return this.topics.create(body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.topics.remove(id);
  }
}

@ApiTags('shop')
@Public()
@Controller('shop/post-topics')
export class ShopTopicsController {
  constructor(private readonly topics: TopicsService) {}

  @Get()
  list() {
    return this.topics.list();
  }
}
