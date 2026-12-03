// Báo chủ shop qua Telegram: đúng bot + chat; thiếu biến / đang chạy test thì không gửi; Telegram từ chối / mạng lỗi thì chỉ ghi log (không lộ token)
import { Logger } from '@nestjs/common';
import { Telegram } from './telegram.js';

describe('Telegram', () => {
  const env = { ...process.env };
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    process.env.NODE_ENV = 'development';
    process.env.TELEGRAM_BOT_TOKEN = '123:ma-bot-thu';
    process.env.TELEGRAM_CHAT_ID = '987';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    process.env = { ...env };
  });

  it('gửi tin tới bot của shop, đúng chat, tắt xem trước link', async () => {
    await new Telegram().send('Có lời nhắn mới');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.telegram.org/bot123:ma-bot-thu/sendMessage');
    expect(init).toMatchObject({ method: 'POST', headers: { 'content-type': 'application/json' } });
    expect(JSON.parse(init.body as string)).toEqual({ chat_id: '987', text: 'Có lời nhắn mới', link_preview_options: { is_disabled: true } });
  });

  it('không gửi: thiếu token, thiếu chat id, đang chạy test', async () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    await new Telegram().send('a');
    process.env.TELEGRAM_BOT_TOKEN = '123:ma-bot-thu';
    delete process.env.TELEGRAM_CHAT_ID;
    await new Telegram().send('b');
    process.env.TELEGRAM_CHAT_ID = '987';
    process.env.NODE_ENV = 'test';
    expect(new Telegram().enabled).toBe(false);
    await new Telegram().send('c');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Telegram từ chối / mạng lỗi: ghi log kèm gợi ý, không ném lỗi, không ghi token', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401 }).mockRejectedValueOnce(new Error('ECONNRESET'));
    await expect(new Telegram().send('a')).resolves.toBeUndefined();
    await expect(new Telegram().send('b')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(2);
    const logged = warn.mock.calls.flat().join(' ');
    expect(logged).toContain('kiểm tra TELEGRAM_BOT_TOKEN');
    expect(logged).not.toContain('ma-bot-thu');
  });
});
