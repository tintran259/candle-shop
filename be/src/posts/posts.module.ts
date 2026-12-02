// Cẩm nang (blog) trên web (docs/pages/blog.md): BO viết / sửa / đăng / gỡ / xóa bài (/api/admin/posts), web đọc bài đã đăng (/api/shop/posts).
// Mỗi thay đổi báo web làm mới ngay (tag `posts`, common/web-revalidate.ts)
import { BadRequestException, Body, ConflictException, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Public } from '../auth/auth.guard.js';
import { WebRevalidate } from '../common/web-revalidate.js';
import { slugify } from '../common/text.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { IMAGE, IMAGE_MAX } from '../site-theme/blocks.dto.js';
import { LIMITS, SLUG, toAdmin, toCard, toPage } from './post-rules.js';
import { ShopTopicsController, TopicsController, TopicsService } from './topics.js';

class PostDto {
  @IsOptional() @IsString() @MaxLength(60) id?: string;
  @IsString() @MaxLength(LIMITS.title, { message: `Tiêu đề tối đa ${LIMITS.title} ký tự.` }) title: string;
  // Trống = tự tạo từ tiêu đề
  @IsOptional() @IsString() @MaxLength(LIMITS.slug, { message: `Đường dẫn tối đa ${LIMITS.slug} ký tự.` }) slug?: string;
  @IsOptional() @IsString() @MaxLength(LIMITS.excerpt, { message: `Đoạn mở đầu tối đa ${LIMITS.excerpt} ký tự.` }) excerpt?: string;
  @IsOptional() @IsString() @Matches(IMAGE, { message: 'Ảnh bìa không hợp lệ.' }) @MaxLength(IMAGE_MAX) cover?: string;
  // Mã chủ đề có sẵn hoặc đã thêm (topics.ts) — kiểm tra lúc lưu
  @IsString() @MaxLength(60) topic: string;
  @IsOptional() @IsString() @MaxLength(LIMITS.content, { message: 'Nội dung bài quá dài.' }) content?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(LIMITS.products, { message: `Gắn tối đa ${LIMITS.products} mẫu nến.` }) @IsString({ each: true }) productIds?: string[];
  @IsOptional() @IsBoolean() pinned?: boolean;
  @IsOptional() @IsString() @MaxLength(LIMITS.seoTitle, { message: `Tiêu đề SEO tối đa ${LIMITS.seoTitle} ký tự.` }) seoTitle?: string;
  @IsOptional() @IsString() @MaxLength(LIMITS.seoDescription, { message: `Mô tả SEO tối đa ${LIMITS.seoDescription} ký tự.` }) seoDescription?: string;
  @IsOptional() @IsBoolean() published?: boolean;
}

const ORDER = [{ pinned: 'desc' as const }, { publishedAt: 'desc' as const }, { createdAt: 'desc' as const }];

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly web: WebRevalidate,
    private readonly topics: TopicsService,
  ) {}

  async list() {
    return (await this.prisma.post.findMany({ orderBy: ORDER })).map(toAdmin);
  }

  // Kiểm tra + chuẩn hóa. Đăng thì phải có nội dung
  private async data(dto: PostDto, id: string) {
    const title = dto.title.trim();
    if (!title) throw new BadRequestException('Nhập tiêu đề bài.');
    const slug = slugify(dto.slug?.trim() || title)
      .slice(0, LIMITS.slug)
      .replace(/-+$/, '');
    if (!SLUG.test(slug)) throw new BadRequestException('Đường dẫn chỉ gồm chữ không dấu, số và dấu gạch nối.');
    const taken = await this.prisma.post.findUnique({ where: { slug }, select: { id: true } });
    if (taken && taken.id !== id) throw new ConflictException(`Đường dẫn "${slug}" đã có bài khác dùng.`);
    if (!(await this.topics.exists(dto.topic))) throw new BadRequestException('Chủ đề không hợp lệ.');
    const content = dto.content?.trim() ?? '';
    const published = dto.published ?? false;
    if (published && !content) throw new BadRequestException('Bài cần có nội dung trước khi đăng.');
    return {
      slug,
      title,
      excerpt: dto.excerpt?.trim() || null,
      cover: dto.cover?.trim() || null,
      topic: dto.topic,
      content,
      productIds: [...new Set(dto.productIds ?? [])],
      pinned: dto.pinned ?? false,
      seoTitle: dto.seoTitle?.trim() || null,
      seoDescription: dto.seoDescription?.trim() || null,
      published,
    };
  }

  // Ghim bài này thì bỏ ghim các bài khác (tối đa một bài nổi bật). Lần đăng đầu ghi publishedAt
  private async write(id: string, dto: PostDto, create: boolean) {
    const data = await this.data(dto, id);
    const row = await this.prisma.$transaction(async (tx) => {
      const old = create ? null : await tx.post.findUnique({ where: { id } });
      if (!create && !old) throw new NotFoundException('Không tìm thấy bài viết.');
      if (data.pinned) await tx.post.updateMany({ where: { pinned: true, id: { not: id } }, data: { pinned: false } });
      const publishedAt = data.published ? (old?.publishedAt ?? new Date()) : (old?.publishedAt ?? null);
      return create ? tx.post.create({ data: { id, ...data, publishedAt } }) : tx.post.update({ where: { id }, data: { ...data, publishedAt } });
    });
    this.web.posts();
    return toAdmin(row);
  }

  async create(dto: PostDto) {
    const id = dto.id ?? `post-${Date.now().toString(36)}`;
    if (await this.prisma.post.findUnique({ where: { id } })) throw new ConflictException('Bài viết đã tồn tại.');
    return this.write(id, dto, true);
  }

  async replace(id: string, dto: PostDto) {
    if (!(await this.prisma.post.findUnique({ where: { id }, select: { id: true } }))) throw new NotFoundException('Không tìm thấy bài viết.');
    return this.write(id, dto, false);
  }

  async remove(id: string) {
    const { count } = await this.prisma.post.deleteMany({ where: { id } });
    if (!count) throw new NotFoundException('Không tìm thấy bài viết.');
    this.web.posts();
  }

  // Web: bài đã đăng (không kèm nội dung), ghim trước rồi mới đăng trước
  async shopList() {
    return (await this.prisma.post.findMany({ where: { published: true }, orderBy: ORDER })).map(toCard);
  }

  async shopPost(slug: string) {
    const row = await this.prisma.post.findFirst({ where: { slug, published: true } });
    if (!row) throw new NotFoundException('Không tìm thấy bài viết.');
    return toPage(row);
  }
}

@ApiTags('posts')
@ApiBearerAuth()
@Controller('admin/posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  list() {
    return this.posts.list();
  }

  @Post()
  create(@Body() body: PostDto) {
    return this.posts.create(body);
  }

  @Put(':id')
  replace(@Param('id') id: string, @Body() body: PostDto) {
    return this.posts.replace(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.posts.remove(id);
  }
}

@ApiTags('shop')
@Public()
@Controller('shop/posts')
export class ShopPostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  list() {
    return this.posts.shopList();
  }

  @Get(':slug')
  one(@Param('slug') slug: string) {
    return this.posts.shopPost(slug);
  }
}

@Module({ controllers: [PostsController, ShopPostsController, TopicsController, ShopTopicsController], providers: [PostsService, TopicsService, WebRevalidate] })
export class PostsModule {}
