// Thiệp lời chúc (docs/pages/greetings.md, docs/api.md#thiệp-lời-chúc)
//   Web (công khai): POST /api/shop/greetings (tạo, trả mã thiệp + mã sửa), GET /api/shop/greetings/:code (xem; header X-Edit-Token = người tạo),
//                    PATCH /api/shop/greetings/:code (sửa khi còn nháp, cần X-Edit-Token)
//   BO: GET / POST /api/admin/greetings, PATCH / DELETE /api/admin/greetings/:id
import { Body, Controller, Delete, Get, Headers, HttpCode, Module, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../auth/auth.guard.js';
import { AdminCreateGreetingDto, AdminUpdateGreetingDto, CreateGreetingDto, GreetingDto } from './greetings.dto.js';
import { GreetingsService } from './greetings.service.js';

@ApiTags('shop')
@Public()
@Controller('shop/greetings')
export class ShopGreetingsController {
  constructor(private readonly greetings: GreetingsService) {}

  @Post()
  @HttpCode(201)
  create(@Body() dto: CreateGreetingDto, @Req() req: Request) {
    return this.greetings.create(dto, req.ip ?? 'unknown');
  }

  @Get(':code')
  get(@Param('code') code: string, @Headers('x-edit-token') token?: string) {
    return this.greetings.get(code, token);
  }

  @Patch(':code')
  update(@Param('code') code: string, @Headers('x-edit-token') token: string | undefined, @Body() dto: GreetingDto, @Req() req: Request) {
    return this.greetings.update(code, token, dto, req.ip ?? 'unknown');
  }
}

@ApiTags('greetings')
@ApiBearerAuth()
@Controller('admin/greetings')
export class GreetingsController {
  constructor(private readonly greetings: GreetingsService) {}

  @Get()
  list() {
    return this.greetings.list();
  }

  @Post()
  @HttpCode(201)
  create(@Body() dto: AdminCreateGreetingDto) {
    return this.greetings.adminCreate(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: AdminUpdateGreetingDto) {
    return this.greetings.adminUpdate(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.greetings.adminRemove(id);
  }
}

@Module({ controllers: [ShopGreetingsController, GreetingsController], providers: [GreetingsService] })
export class GreetingsModule {}
