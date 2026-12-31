// Mã thiệp / mã sửa: 8 ký tự không có I O 0 1, gõ thường / có gạch vẫn nhận; mã sửa so bản băm; giới hạn theo IP
import { formatCode, hashToken, IpLimiter, newCode, newToken, normalizeCode, tokenMatches } from './code.js';
import { photoPublicId } from './photos.js';

it('mã thiệp: 8 ký tự, không có I / O / 0 / 1; chuẩn hóa chữ khách gõ; hiện XXXX-XXXX', () => {
  for (let i = 0; i < 200; i++) expect(newCode()).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
  expect(normalizeCode(' k7qm-2x9p ')).toBe('K7QM2X9P');
  expect(formatCode('K7QM2X9P')).toBe('K7QM-2X9P');
});

it('mã sửa: khớp bản băm, sai / thiếu thì không', () => {
  const t = newToken();
  expect(t.length).toBeGreaterThanOrEqual(24);
  expect(tokenMatches(t, hashToken(t))).toBe(true);
  expect(tokenMatches(`${t}x`, hashToken(t))).toBe(false);
  expect(tokenMatches(undefined, hashToken(t))).toBe(false);
  expect(tokenMatches(t, null)).toBe(false);
});

it('giới hạn theo IP: quá lượt trong cửa sổ thì chặn, hết cửa sổ thì đếm lại', () => {
  const l = new IpLimiter(2, 1000);
  expect([l.hit('a', 0), l.hit('a', 10), l.hit('a', 20), l.hit('b', 20)]).toEqual([false, false, true, false]);
  expect(l.hit('a', 1500)).toBe(false);
});

it('public_id ảnh thiệp từ URL Cloudinary; ảnh nơi khác / data URL thì không', () => {
  expect(photoPublicId('https://res.cloudinary.com/x/image/upload/v1/candle2510/greetings/thiep-k7qm-1-20261231-101500.webp')).toBe('candle2510/greetings/thiep-k7qm-1-20261231-101500');
  expect(photoPublicId('https://res.cloudinary.com/x/image/upload/v1/candle2510/products/a.webp')).toBeNull();
  expect(photoPublicId('data:image/webp;base64,AAAA')).toBeNull();
});
