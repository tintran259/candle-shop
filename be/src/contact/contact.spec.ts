// Lời nhắn mới từ web → báo chủ shop qua Telegram: chỉ khi thật sự lưu (bot, gửi quá nhanh, trùng nội dung thì không báo); tin báo không chứa thông tin khách
import type { PrismaService } from '../prisma/prisma.service.js';
import type { Telegram } from '../common/telegram.js';
import { ContactService, type MessageDto } from './contact.module.js';

const msg = (extra: Partial<MessageDto> = {}) => ({ name: 'Ngọc Lan', phone: '0901 234 567', message: 'Mình muốn đặt 2 hũ nến Noel', elapsed: 5000, ...extra }) as MessageDto;
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('ContactService — báo lời nhắn mới qua Telegram', () => {
  const env = { ...process.env };
  let prisma: { contactMessage: Record<'findMany' | 'create' | 'count', ReturnType<typeof vi.fn>> };
  let telegram: { enabled: boolean; send: ReturnType<typeof vi.fn> };
  let service: ContactService;
  beforeEach(() => {
    process.env.BO_URL = 'http://localhost:3001,https://bo.test/';
    prisma = { contactMessage: { findMany: vi.fn().mockResolvedValue([]), create: vi.fn().mockResolvedValue({}), count: vi.fn().mockResolvedValue(2) } };
    telegram = { enabled: true, send: vi.fn().mockResolvedValue(undefined) };
    service = new ContactService(prisma as unknown as PrismaService, telegram as unknown as Telegram);
  });
  afterEach(() => {
    process.env = { ...env };
  });

  it('lưu lời nhắn rồi báo: số lời nhắn chưa xử lý + link BO bản thật; không kèm tên / SĐT / nội dung của khách', async () => {
    await expect(service.send(msg(), '1.1.1.1')).resolves.toEqual({ ok: true });
    await vi.waitFor(() => expect(telegram.send).toHaveBeenCalledTimes(1));
    expect(prisma.contactMessage.count).toHaveBeenCalledWith({ where: { handled: false } });
    const text = telegram.send.mock.calls[0][0] as string;
    expect(text).toBe('Có lời nhắn mới trên web 2510 Candle (2 lời nhắn chưa xử lý).\nXem ở BO: https://bo.test/messages');
    for (const secret of ['Ngọc Lan', '0901', 'hũ nến Noel']) expect(text).not.toContain(secret);
  });

  it('không báo: bot điền ô bẫy, gửi quá nhanh, trùng nội dung trong 24 giờ', async () => {
    await service.send(msg({ website: 'spam.example' }), '1.1.1.1');
    await service.send(msg({ elapsed: 500 }), '1.1.1.1');
    prisma.contactMessage.findMany.mockResolvedValue([{ phone: '+84 901 234 567', message: 'mình muốn đặt 2 hũ nến  noel' }]);
    await service.send(msg(), '1.1.1.1');
    await flush();
    expect(prisma.contactMessage.create).not.toHaveBeenCalled();
    expect(telegram.send).not.toHaveBeenCalled();
  });

  it('chưa cài Telegram: không đếm, không gửi; lỗi khi báo không ảnh hưởng khách gửi', async () => {
    telegram.enabled = false;
    await service.send(msg(), '1.1.1.1');
    await flush();
    expect(prisma.contactMessage.count).not.toHaveBeenCalled();
    expect(telegram.send).not.toHaveBeenCalled();

    telegram.enabled = true;
    prisma.contactMessage.count.mockRejectedValue(new Error('DB lỗi'));
    await expect(service.send(msg({ message: 'Lời nhắn khác' }), '2.2.2.2')).resolves.toEqual({ ok: true });
    await flush();
    expect(telegram.send).not.toHaveBeenCalled();
  });
});
