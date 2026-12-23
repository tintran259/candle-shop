// Xóa toàn bộ dữ liệu BO, chỉ giữ đăng nhập (Cài đặt › Xóa toàn bộ dữ liệu). Phải gửi đúng câu xác nhận để không lỡ tay gọi nhầm
import { BadRequestException, Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { WebRevalidate } from '../common/web-revalidate.js';
import { wipeBoData } from '../common/wipe.js';
import { PrismaService } from '../prisma/prisma.service.js';

export const RESET_PHRASE = 'XÓA HẾT';

class ResetDto {
  @IsString() confirm: string;
}

@ApiTags('reset')
@ApiBearerAuth()
@Controller('admin/reset')
export class ResetController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly web: WebRevalidate,
  ) {}

  // Lần GET cài đặt sau đó tự tạo lại giá trị mặc định
  @Post()
  @HttpCode(204)
  async reset(@Body() body: ResetDto) {
    if (body.confirm.trim().toUpperCase() !== RESET_PHRASE) throw new BadRequestException(`Gõ đúng "${RESET_PHRASE}" để xác nhận.`);
    await this.prisma.$transaction((tx) => wipeBoData(tx), { timeout: 60_000 });
    // Giao diện web đã đăng bị xóa → web về nội dung có sẵn ngay
    this.web.siteTheme();
    this.web.posts();
    this.web.scents();
  }
}

@Module({ controllers: [ResetController], providers: [WebRevalidate] })
export class ResetModule {}
