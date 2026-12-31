// Thiệp lời chúc (docs/pages/greetings.md): khách tạo trên web (nháp + mã sửa) → sửa khi còn nháp → shop gắn đơn ở BO thì thiệp mở;
// người nhận chỉ đọc được thiệp đã mở (đếm lượt xem), thiệp ẩn 404; chống spam; shop tạo hộ; dọn nháp quá 7 ngày; Xóa toàn bộ dữ liệu cũng xóa thiệp
import { GreetingsService } from '../src/greetings/greetings.service.js';
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(async () => {
  await t.app.close();
});

beforeEach(async () => {
  await resetDb(t.prisma);
});

const PHOTO = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
const card = { template: 'thu-tay', to: ' Lan ', from: 'Minh', message: 'Tuổi mới chúc em luôn bình yên như ánh nến này.', photos: [PHOTO], elapsed: 9000 };
const shop = (ip: string) => ({
  create: (body: object) => t.anon().post('/api/shop/greetings').set('X-Forwarded-For', ip).send(body),
  get: (code: string, token?: string) =>
    t
      .anon()
      .get(`/api/shop/greetings/${code}`)
      .set(token ? { 'X-Edit-Token': token } : {}),
  patch: (code: string, token: string | undefined, body: object) =>
    t
      .anon()
      .patch(`/api/shop/greetings/${code}`)
      .set('X-Forwarded-For', ip)
      .set(token ? { 'X-Edit-Token': token } : {})
      .send(body),
});

// Đơn tối thiểu cho việc gắn thiệp (không cần qua luồng đơn)
const addOrder = (code: string) =>
  t.prisma.order.create({
    data: {
      id: `o-${code}`,
      code,
      status: 'producing',
      customerName: 'Lan',
      customerPhone: '0901234567',
      shippingAddress: '12 Lê Lợi',
      shippingMethod: 'standard',
      subtotal: 0,
      total: 0,
      paymentPlan: 'full',
      paymentMethod: 'cod',
      readyDate: '2026-12-31',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never,
  });

it('khách tạo → nháp (người nhận chỉ thấy đang chuẩn bị) → sửa bằng mã sửa → shop gắn đơn thì mở, khách hết sửa; ẩn → 404', async () => {
  const web = shop('10.1.0.1');
  const made = (await web.create(card).expect(201)).body;
  expect(made.code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
  expect(made).toMatchObject({ to: 'Lan', status: 'draft', photos: [PHOTO] });
  const { code, token } = made as { code: string; token: string };

  // Người nhận: nháp không lộ nội dung; mã gõ thường / có gạch vẫn nhận
  expect((await web.get(`${code.slice(0, 4).toLowerCase()}-${code.slice(4)}`).expect(200)).body).toEqual({ code, status: 'draft' });
  // Người tạo (có mã sửa) xem được cả nháp
  expect((await web.get(code, token).expect(200)).body).toMatchObject({ message: card.message, editable: true });

  await web.patch(code, 'sai-ma', { ...card, message: 'x' }).expect(403);
  await web.patch(code, undefined, card).expect(403);
  const edited = (await web.patch(code, token, { ...card, template: 'tet', message: 'Năm mới an lành!', photos: [] }).expect(200)).body;
  expect(edited).toMatchObject({ template: 'tet', message: 'Năm mới an lành!', photos: [] });
  // Ảnh lạ (không phải ảnh của thiệp, không phải data URL) bị từ chối
  await web.patch(code, token, { ...card, photos: ['https://evil.example/a.jpg'] }).expect(400);

  // BO: gắn đơn (gõ mã thường) → thiệp mở
  await addOrder('SC261231001');
  const [row] = (await t.get('/api/admin/greetings').expect(200)).body;
  expect(row.editHash).toBeUndefined();
  expect(row.source).toBe('web');
  await t.patch(`/api/admin/greetings/${row.id}`, { orderCode: 'sc999' }).expect(404);
  const linked = (await t.patch(`/api/admin/greetings/${row.id}`, { orderCode: 'sc261231001' }).expect(200)).body;
  expect(linked).toMatchObject({ status: 'active', orderCode: 'SC261231001', orderId: 'o-SC261231001' });

  // Người nhận đọc được, đếm lượt xem; khách không sửa được nữa
  expect((await web.get(code).expect(200)).body).toMatchObject({ to: 'Lan', message: 'Năm mới an lành!', status: 'active' });
  await web.get(code).expect(200);
  expect((await t.get('/api/admin/greetings').expect(200)).body[0].views).toBe(2);
  await web.patch(code, token, card).expect(409);

  // Bỏ gắn đơn giữ trạng thái; ẩn → 404
  expect((await t.patch(`/api/admin/greetings/${row.id}`, { orderCode: '' }).expect(200)).body).toMatchObject({ orderId: null, status: 'active' });
  await t.patch(`/api/admin/greetings/${row.id}`, { status: 'hidden' }).expect(200);
  await web.get(code).expect(404);
  await web.get('KHONGCO2').expect(404);

  await t.del(`/api/admin/greetings/${row.id}`).expect(200);
  await t.del(`/api/admin/greetings/${row.id}`).expect(404);
});

it('kiểm tra dữ liệu + chống spam: bẫy bot / gửi quá nhanh → 400, tối đa 5 thiệp / giờ mỗi IP; BO cần đăng nhập', async () => {
  const web = shop('10.1.0.2');
  const msg = async (body: object) => JSON.stringify((await web.create(body).expect(400)).body.message);
  expect(await msg({ ...card, to: ' ' })).toContain('Vui lòng nhập tên người nhận.');
  expect(await msg({ ...card, message: 'x'.repeat(301) })).toContain('Lời chúc tối đa 300 ký tự.');
  expect(await msg({ ...card, template: 'khac' })).toContain('Mẫu thiệp không đúng.');
  expect(await msg({ ...card, photos: [PHOTO, PHOTO, PHOTO, PHOTO] })).toContain('Tối đa 3 ảnh.');
  await web.create({ ...card, photos: ['data:text/html;base64,AAAA'] }).expect(400);
  await web.create({ ...card, website: 'http://spam' }).expect(400);
  await web.create({ ...card, elapsed: 800 }).expect(400);

  const flood = shop('10.1.0.3');
  for (let i = 0; i < 5; i++) await flood.create(card).expect(201);
  await flood.create(card).expect(429);
  await t.anon().get('/api/admin/greetings').expect(401);
});

it('shop tạo hộ: mở ngay, gắn đơn nếu có mã; dọn nháp quá 7 ngày chưa gắn đơn; Xóa toàn bộ dữ liệu xóa thiệp', async () => {
  await addOrder('SC261231002');
  const g = (await t.post('/api/admin/greetings', { template: 'kraft', to: 'Cô Thảo', from: 'Lớp 12A1', message: 'Cảm ơn cô!', orderCode: 'SC261231002' }).expect(201)).body;
  expect(g).toMatchObject({ status: 'active', source: 'shop', orderCode: 'SC261231002', photos: [] });
  expect((await shop('10.1.0.4').get(g.code).expect(200)).body).toMatchObject({ to: 'Cô Thảo', template: 'kraft' });

  // Nháp cũ: 8 ngày trước, chưa gắn đơn → bị dọn (chạy khi có thiệp mới); nháp đã gắn đơn thì giữ
  const old = new Date(Date.now() - 8 * 24 * 3_600_000);
  await t.prisma.greeting.create({ data: { code: 'OLDDRAFT', template: 'tet', to: 'A', from: 'B', message: 'c', createdAt: old } });
  await t.prisma.greeting.create({ data: { code: 'OLDKEEP2', template: 'tet', to: 'A', from: 'B', message: 'c', createdAt: old, orderId: 'o-SC261231002', orderCode: 'SC261231002' } });
  // Dọn tối đa mỗi giờ một lần (test trước đã dọn) → gọi thẳng với giờ sau đó 2 tiếng
  await t.app.get(GreetingsService).cleanup(Date.now() + 2 * 3_600_000);
  const codes = (await t.get('/api/admin/greetings').expect(200)).body.map((x: { code: string }) => x.code);
  expect(codes).not.toContain('OLDDRAFT');
  expect(codes).toContain('OLDKEEP2');

  await t.post('/api/admin/reset', { confirm: 'XÓA HẾT' }).expect(204);
  expect((await t.get('/api/admin/greetings').expect(200)).body).toEqual([]);
});
