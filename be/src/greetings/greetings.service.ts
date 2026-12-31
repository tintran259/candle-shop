// Thiệp lời chúc (docs/pages/greetings.md). Khách tạo trên web → thiệp nháp + mã sửa; shop gắn đơn nến (BO) → thiệp mở, người nhận quét QR đọc được.
// Nháp: người nhận chỉ thấy "đang chuẩn bị", khách còn sửa được bằng mã sửa; quá 7 ngày chưa gắn đơn thì tự xóa. Đã mở / ẩn: khách không sửa nữa
import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, NotFoundException } from '@nestjs/common';
import type { Greeting } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DRAFT_DAYS, hashToken, IpLimiter, newCode, newToken, normalizeCode, tokenMatches } from './code.js';
import type { AdminCreateGreetingDto, AdminUpdateGreetingDto, CreateGreetingDto, GreetingDto } from './greetings.dto.js';
import { dropPhotos, isPhotoData, storePhoto } from './photos.js';

const MIN_ELAPSED_MS = 3000;
const DAY_MS = 24 * 3_600_000;

// Nội dung thiệp người nhận / người tạo thấy
const view = (g: Greeting) => ({ code: g.code, template: g.template, to: g.to, from: g.from, message: g.message, photos: g.photos, status: g.status, createdAt: g.createdAt });
// Bản cho BO: mọi trường trừ mã sửa
const admin = ({ editHash: _hidden, ...g }: Greeting) => g;

@Injectable()
export class GreetingsService {
  // Mỗi IP: tạo tối đa 5 thiệp / giờ, sửa 30 lần / 10 phút
  private readonly creates = new IpLimiter(5, 3_600_000);
  private readonly edits = new IpLimiter(30, 10 * 60_000);
  private cleanedAt = 0;

  constructor(private readonly prisma: PrismaService) {}

  // Ảnh: giữ ảnh đã có của thiệp, data URL mới thì tải lên; BO được dùng URL https có sẵn
  private async photos(code: string, next: string[], current: string[], fromShop: boolean) {
    return Promise.all(
      next.map(async (p, i) => {
        if (current.includes(p)) return p;
        if (isPhotoData(p)) return storePhoto(p, `thiep-${code}-${i + 1}`);
        if (fromShop && p.startsWith('https://')) return p;
        throw new BadRequestException('Ảnh không đúng định dạng (JPG, PNG, WebP).');
      }),
    );
  }

  private async freeCode() {
    for (;;) {
      const code = newCode();
      if (!(await this.prisma.greeting.findUnique({ where: { code }, select: { id: true } }))) return code;
    }
  }

  private async byCode(raw: string) {
    const g = await this.prisma.greeting.findUnique({ where: { code: normalizeCode(raw) } });
    if (!g || g.status === 'hidden') throw new NotFoundException('Không tìm thấy thiệp.');
    return g;
  }

  // Xóa nháp quá hạn chưa gắn đơn (tối đa mỗi giờ một lần, chạy khi có thiệp mới)
  async cleanup(now = Date.now()) {
    if (now - this.cleanedAt < 3_600_000) return;
    this.cleanedAt = now;
    const where = { status: 'draft', orderId: null, createdAt: { lt: new Date(now - DRAFT_DAYS * DAY_MS) } };
    const old = await this.prisma.greeting.findMany({ where, select: { photos: true } });
    if (!old.length) return;
    await this.prisma.greeting.deleteMany({ where });
    await dropPhotos(old.flatMap((g) => g.photos));
  }

  // ----- web -----

  async create(dto: CreateGreetingDto, ip: string) {
    if (dto.website || (dto.elapsed ?? 0) < MIN_ELAPSED_MS) throw new BadRequestException('Chưa tạo được thiệp, thử lại sau vài giây.');
    if (this.creates.hit(ip)) throw new HttpException('Bạn tạo nhiều thiệp quá, thử lại sau ít phút.', 429);
    void this.cleanup().catch(() => undefined);
    const code = await this.freeCode();
    const token = newToken();
    const photos = await this.photos(code, dto.photos ?? [], [], false);
    const g = await this.prisma.greeting.create({ data: { code, editHash: hashToken(token), ...this.content(dto), photos } });
    return { ...view(g), token };
  }

  // Có mã sửa đúng: xem cả thiệp nháp (kèm editable). Không có: thiệp nháp chỉ báo đang chuẩn bị; thiệp đã mở thì đếm lượt xem
  async get(raw: string, token?: string) {
    const g = await this.byCode(raw);
    if (tokenMatches(token, g.editHash)) return { ...view(g), editable: g.status === 'draft' };
    if (g.status === 'draft') return { code: g.code, status: 'draft' };
    await this.prisma.greeting.update({ where: { id: g.id }, data: { views: { increment: 1 } } });
    return view(g);
  }

  async update(raw: string, token: string | undefined, dto: GreetingDto, ip: string) {
    if (this.edits.hit(ip)) throw new HttpException('Bạn sửa nhiều lần quá, thử lại sau ít phút.', 429);
    const g = await this.byCode(raw);
    if (!tokenMatches(token, g.editHash)) throw new ForbiddenException('Link sửa thiệp không đúng.');
    if (g.status !== 'draft') throw new ConflictException('Shop đã gắn thiệp vào đơn nên không sửa được nữa — nhắn shop nếu cần đổi.');
    const photos = await this.photos(g.code, dto.photos ?? [], g.photos, false);
    const saved = await this.prisma.greeting.update({ where: { id: g.id }, data: { ...this.content(dto), photos } });
    await dropPhotos(g.photos.filter((p) => !photos.includes(p)));
    return { ...view(saved), editable: true };
  }

  private content(dto: GreetingDto) {
    return { template: dto.template, to: dto.to, from: dto.from, message: dto.message };
  }

  // ----- BO -----

  async list() {
    return (await this.prisma.greeting.findMany({ orderBy: { createdAt: 'desc' } })).map(admin);
  }

  // Mã đơn → { orderId, orderCode }; "" / null = bỏ gắn
  private async order(code: string | null | undefined) {
    if (!code) return { orderId: null, orderCode: null };
    const o = await this.prisma.order.findFirst({ where: { code: { equals: code, mode: 'insensitive' } }, select: { id: true, code: true } });
    if (!o) throw new NotFoundException(`Không tìm thấy đơn ${code}.`);
    return { orderId: o.id, orderCode: o.code };
  }

  async adminCreate(dto: AdminCreateGreetingDto) {
    const code = await this.freeCode();
    const photos = await this.photos(code, dto.photos ?? [], [], true);
    const g = await this.prisma.greeting.create({ data: { code, ...this.content(dto), photos, status: 'active', source: 'shop', ...(await this.order(dto.orderCode)) } });
    return admin(g);
  }

  // Gắn đơn cho thiệp nháp thì thiệp mở luôn (trừ khi gửi kèm trạng thái khác)
  async adminUpdate(id: string, dto: AdminUpdateGreetingDto) {
    const g = await this.prisma.greeting.findUnique({ where: { id } });
    if (!g) throw new NotFoundException('Không tìm thấy thiệp.');
    const link: { orderId?: string | null; orderCode?: string | null } = dto.orderCode === undefined ? {} : await this.order(dto.orderCode);
    const status = dto.status ?? (link.orderId && g.status === 'draft' ? 'active' : undefined);
    const photos = dto.photos && (await this.photos(g.code, dto.photos, g.photos, true));
    const saved = await this.prisma.greeting.update({
      where: { id },
      data: { template: dto.template, to: dto.to, from: dto.from, message: dto.message, ...(photos && { photos }), ...(status && { status }), ...link },
    });
    if (photos) await dropPhotos(g.photos.filter((p) => !photos.includes(p)));
    return admin(saved);
  }

  async adminRemove(id: string) {
    const g = await this.prisma.greeting.findUnique({ where: { id }, select: { photos: true } });
    if (!g) throw new NotFoundException('Không tìm thấy thiệp.');
    await this.prisma.greeting.delete({ where: { id } });
    await dropPhotos(g.photos);
    return { deleted: 1 };
  }
}
