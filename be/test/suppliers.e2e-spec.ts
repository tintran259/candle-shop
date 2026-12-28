// Nguồn sỉ nguyên liệu: thêm (link hoặc SĐT bắt buộc một), sửa, ảnh thay icon, xóa; Kho ảnh biết ảnh đang dùng; xóa toàn bộ dữ liệu xóa cả nguồn sỉ
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await resetDb(t.prisma);
});
afterAll(async () => {
  await t.app.close();
});

it('thêm, kiểm tra link / SĐT, sửa, xóa; chưa đăng nhập thì 401', async () => {
  await t.anon().get('/api/admin/suppliers').expect(401);
  // Thiếu cả link lẫn SĐT
  await t.post('/api/admin/suppliers', { name: 'Sáp Minh Long' }).expect(400);
  await t.post('/api/admin/suppliers', { name: '  ', phone: '0901234567' }).expect(400);
  await t.post('/api/admin/suppliers', { name: 'A', phone: '123' }).expect(400);
  // Địa chỉ không thay được link / SĐT; tối đa 300 ký tự
  await t.post('/api/admin/suppliers', { name: 'A', address: '12 Lê Lợi' }).expect(400);
  await t
    .post('/api/admin/suppliers', {
      name: 'A',
      phone: '0901234567',
      address: 'a'.repeat(301),
    })
    .expect(400);
  await t.post('/api/admin/suppliers', { name: 'A', link: 'không phải link' }).expect(400);
  await t
    .post('/api/admin/suppliers', {
      name: 'A',
      phone: '0901234567',
      icon: 'khong-co',
    })
    .expect(400);

  const wax = await t
    .post('/api/admin/suppliers', {
      id: 'sup-wax',
      name: ' Sáp Minh Long ',
      description: 'Sáp đậu nành, giao 2 ngày',
      icon: 'factory',
      link: 'shopee.vn/sapminhlong',
      address: ' 12 Hải Thượng Lãn Ông,\nPhường Chợ Lớn, TP.HCM ',
    })
    .expect(201);
  expect(wax.body).toMatchObject({
    id: 'sup-wax',
    name: 'Sáp Minh Long',
    description: 'Sáp đậu nành, giao 2 ngày',
    icon: 'factory',
    link: 'https://shopee.vn/sapminhlong',
    address: '12 Hải Thượng Lãn Ông, Phường Chợ Lớn, TP.HCM',
  });
  expect(wax.body.phone).toBeUndefined();
  await t
    .post('/api/admin/suppliers', {
      id: 'sup-wax',
      name: 'Trùng',
      phone: '0901234567',
    })
    .expect(409);

  // Có ảnh thì bỏ icon
  const jar = await t
    .post('/api/admin/suppliers', {
      name: 'Hũ thủy tinh Bình Tây',
      phone: '+84 90 123 4567',
      image: 'https://res.cloudinary.com/x/image/upload/v1/candle2510/misc/hu-binh-tay.webp',
      icon: 'inbox',
    })
    .expect(201);
  expect(jar.body).toMatchObject({
    phone: '+84 90 123 4567',
    image: expect.stringContaining('hu-binh-tay'),
  });
  expect(jar.body.icon).toBeUndefined();
  expect(jar.body.id).toMatch(/^sup-/);

  const list = await t.get('/api/admin/suppliers').expect(200);
  expect(list.body.map((s: { name: string }) => s.name).sort()).toEqual(['Hũ thủy tinh Bình Tây', 'Sáp Minh Long']);

  await t
    .put('/api/admin/suppliers/sup-wax', {
      name: 'Sáp Minh Long',
      phone: '0909 999 999',
    })
    .expect(200);
  const after = (await t.get('/api/admin/suppliers').expect(200)).body.find((s: { id: string }) => s.id === 'sup-wax');
  expect(after).toMatchObject({ phone: '0909 999 999' });
  expect(after.link).toBeUndefined();
  expect(after.address).toBeUndefined();
  expect(after.icon).toBeUndefined();
  await t.put('/api/admin/suppliers/khong-co', { name: 'X', phone: '0901234567' }).expect(404);

  await t.del('/api/admin/suppliers/sup-wax').expect(204);
  await t.del('/api/admin/suppliers/sup-wax').expect(404);
  expect((await t.get('/api/admin/suppliers').expect(200)).body).toHaveLength(1);

  // Xóa toàn bộ dữ liệu xóa cả nguồn sỉ
  await t.post('/api/admin/reset', { confirm: 'XÓA HẾT' }).expect(204);
  expect((await t.get('/api/admin/suppliers').expect(200)).body).toEqual([]);
});

it('địa chỉ kèm mã tỉnh / phường như Tạo đơn: lưu, kiểm dạng, bỏ địa chỉ thì bỏ mã', async () => {
  const area = { kind: 'new', province: 79, ward: 26740 };
  await t.post('/api/admin/suppliers', { name: 'A', phone: '0901234567', address: '12 Lê Lợi', area: { kind: 'xyz', province: 79, ward: 1 } }).expect(400);
  await t.post('/api/admin/suppliers', { name: 'A', phone: '0901234567', address: '12 Lê Lợi', area: { kind: 'new', province: 79 } }).expect(400);

  const s = await t.post('/api/admin/suppliers', { id: 'sup-a', name: 'A', phone: '0901234567', address: '12 Lê Lợi, Phường Sài Gòn, Thành phố Hồ Chí Minh', area }).expect(201);
  expect(s.body.area).toEqual(area);
  // Địa chỉ cũ (3 cấp) giữ quận; địa chỉ mới bỏ quận gửi thừa
  const old = await t
    .put('/api/admin/suppliers/sup-a', {
      name: 'A',
      phone: '0901234567',
      address: '12 Lê Lợi, Phường Bến Nghé, Quận 1, TP Hồ Chí Minh',
      area: { kind: 'old', province: 79, district: 760, ward: 26740 },
    })
    .expect(200);
  expect(old.body.area).toEqual({ kind: 'old', province: 79, district: 760, ward: 26740 });
  const fresh = await t.put('/api/admin/suppliers/sup-a', { name: 'A', phone: '0901234567', address: '12 Lê Lợi', area: { ...area, district: 760 } }).expect(200);
  expect(fresh.body.area).toEqual(area);

  // Xóa địa chỉ: mã gửi kèm cũng bỏ
  const none = await t.put('/api/admin/suppliers/sup-a', { name: 'A', phone: '0901234567', area }).expect(200);
  expect(none.body.address).toBeUndefined();
  expect(none.body.area).toBeUndefined();
});
