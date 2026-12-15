// Mã hành chính kèm địa chỉ (docs/pages/address.md): đơn hàng (shippingArea) và Cài đặt › Người gửi (sender.area). DB thật, schema bo_test
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(async () => {
  await t.app.close();
});

const settings = (sender: object) => ({
  depositPercent: 50,
  maxDeliveryAttempts: 2,
  resendFee: 25000,
  dailyCapacity: 20,
  leadDays: 2,
  minMargin: 50,
  priceMarkup: 2.5,
  sender: { name: '2510 Candle', phone: '', address: '', ...sender },
  shippingOptions: [{ id: 'standard', name: 'Tiêu chuẩn', fee: 30000, days: 3, enabled: true }],
  carriers: [{ id: 'self', name: 'Shop tự giao', requireCode: false, enabled: true }],
});

// Phường Bến Thành (26743), TP.HCM (79) theo danh mục mới; Quận 1 (760) theo danh mục cũ
const NEW = { kind: 'new', province: 79, ward: 26743 };
const OLD = { kind: 'old', province: 79, district: 760, ward: 26743 };

beforeEach(async () => {
  await resetDb(t.prisma);
  await t.put('/api/admin/settings', settings({})).expect(200);
  await t.post('/api/admin/materials', { id: 'soy', name: 'Sáp đậu nành', category: 'wax', unit: 'g', tracked: true, stock: 5000, openingTotal: 300000 }).expect(201);
  await t.post('/api/admin/categories', { id: 'fruit', name: { vi: 'Trái cây', en: '' } }).expect(201);
  await t
    .post('/api/admin/products', {
      name: 'Nến cam',
      price: 250000,
      images: ['cam.jpg'],
      categoryId: 'fruit',
      size: 'small',
      status: 'active',
      isNew: false,
      isFeatured: false,
      recipe: [{ materialId: 'soy', quantity: 120 }],
    })
    .expect(201);
});

const order = (over: object = {}) => ({
  customer: { name: 'Ngô Thanh Vy', phone: '0944 889 900' },
  shippingAddress: '12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh',
  shippingMethod: 'standard',
  lines: [{ kind: 'product', productId: 'nen-cam', price: 250000, quantity: 1 }],
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: false,
  readyDate: '2026-12-20',
  channel: 'zalo',
  ...over,
});

it('đơn: lưu / trả mã kèm địa chỉ, sửa đổi được, bỏ mã được; mã sai dạng → 400; không gửi mã vẫn tạo được', async () => {
  const o = (await t.post('/api/admin/orders', order({ shippingArea: NEW })).expect(201)).body.order;
  expect(o.shippingArea).toEqual(NEW);
  expect((await t.get(`/api/admin/orders/${o.id}`).expect(200)).body.shippingArea).toEqual(NEW);

  const base = { customer: o.customer, shippingAddress: '12 Lê Lợi, Phường Bến Thành, Quận 1, Thành phố Hồ Chí Minh', readyDate: o.readyDate };
  const e = await t.put(`/api/admin/orders/${o.id}`, { ...base, shippingArea: OLD }).expect(200);
  expect(e.body.order.shippingArea).toEqual(OLD);
  // Địa chỉ mới không có quận: bỏ district nếu gửi kèm
  const n = await t.put(`/api/admin/orders/${o.id}`, { ...base, shippingArea: { ...NEW, district: 760 } }).expect(200);
  expect(n.body.order.shippingArea).toEqual(NEW);
  const cleared = await t.put(`/api/admin/orders/${o.id}`, base).expect(200);
  expect(cleared.body.order.shippingArea).toBeUndefined();

  await t.post('/api/admin/orders', order({ shippingArea: { kind: 'xyz', province: 79, ward: 1 } })).expect(400);
  await t.post('/api/admin/orders', order({ shippingArea: { kind: 'new', province: 0, ward: 1 } })).expect(400);
  expect((await t.post('/api/admin/orders', order()).expect(201)).body.order.shippingArea).toBeUndefined();
});

it('Cài đặt: địa chỉ lấy hàng lưu kèm mã, bỏ mã khi không gửi', async () => {
  await t.put('/api/admin/settings', settings({ address: '67/10 Đường 38, Phường Hiệp Bình, Thành phố Hồ Chí Minh', area: { kind: 'new', province: 79, ward: 26809 } })).expect(200);
  expect((await t.get('/api/admin/settings').expect(200)).body.sender).toEqual({
    name: '2510 Candle',
    phone: '',
    address: '67/10 Đường 38, Phường Hiệp Bình, Thành phố Hồ Chí Minh',
    area: { kind: 'new', province: 79, ward: 26809 },
  });
  await t.put('/api/admin/settings', settings({ address: '67/10 Đường 38' })).expect(200);
  expect((await t.get('/api/admin/settings').expect(200)).body.sender.area).toBeUndefined();
});
