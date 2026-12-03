// Báo chủ shop qua Telegram (bot riêng của shop, docs/backend.md#báo-lời-nhắn-mới-qua-telegram) — hiện dùng khi web có lời nhắn mới.
// Cần TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID; thiếu biến / đang chạy test thì không gửi. Lỗi chỉ ghi log (không ném ra ngoài; không ghi token vào log)
import { Injectable, Logger } from '@nestjs/common';

// Gợi ý khi Telegram từ chối: 401 sai token; 400 thường là sai chat id hoặc chưa bấm Start với bot; 403 bot bị chặn
const HINTS: Record<number, string> = {
  400: ' — kiểm tra TELEGRAM_CHAT_ID và đã bấm Start với bot chưa',
  401: ' — kiểm tra TELEGRAM_BOT_TOKEN',
  403: ' — bot đã bị chặn hoặc chưa được thêm vào nhóm',
};

@Injectable()
export class Telegram {
  private readonly log = new Logger('Telegram');

  get enabled() {
    return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) && process.env.NODE_ENV !== 'test';
  }

  async send(text: string) {
    if (!this.enabled) return;
    try {
      const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text, link_preview_options: { is_disabled: true } }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) this.log.warn(`Telegram trả ${res.status}${HINTS[res.status] ?? ''}`);
    } catch {
      this.log.warn('Không gửi được tin Telegram (mạng hoặc Telegram lỗi)');
    }
  }
}
