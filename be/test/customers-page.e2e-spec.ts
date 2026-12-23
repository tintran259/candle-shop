// Trang Khách hàng lọc / tìm / sắp xếp / phân trang ở BE: GET /api/admin/customers/page. Số liệu tính từ đơn, gộp theo SĐT. DB thật, schema bo_test
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(async () => {
  await t.app.close();
});

const order = (name: string, phone: string) => ({
  customer: { name, phone },
  shippingAddress: '1 Lê Lợi, Q.1, TP.HCM',
  shippingMethod: 'self',
  carrierId: 'self',
  lines: [{ kind: 'product', productId: 'nen-cam', price: 170000, quantity: 1 }],
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: true,
  readyDate: '2026-12-30',
  channel: 'zalo',
});

beforeEach(async () => {
  await resetDb(t.prisma);
  await t
    .put('/api/admin/settings', {
      depositPercent: 50,
      maxDeliveryAttempts: 2,
      resendFee: 25000,
      dailyCapacity: 50,
      leadDays: 2,
      minMargin: 50,
      priceMarkup: 2.5,
      sender: { name: '2510 Candle', phone: '', address: '' },
      shippingOptions: [{ id: 'self', name: 'Shop tự giao', fee: 0, days: 1, enabled: true }],
      carriers: [{ id: 'self', name: 'Shop tự giao', requireCode: false, enabled: true }],
    })
    .expect(200);
  await t
    .post('/api/admin/categories', {
      id: 'fruit',
      name: { vi: 'Trái cây', en: '' },
    })
    .expect(201);
  await t
    .post('/api/admin/products', {
      name: 'Nến cam',
      price: 170000,
      images: ['cam.jpg'],
      categoryId: 'fruit',
      size: 'small',
      status: 'active',
      isNew: false,
      isFeatured: false,
    })
    .expect(201);
  for (let i = 0; i < 2; i++) await t.post('/api/admin/orders', order('Khánh', '0901 234 567')).expect(201);
  await t.post('/api/admin/orders', order('Lan', '0902 000 111')).expect(201);
  for (let i = 0; i < 4; i++) await t.post('/api/admin/orders', order('Hoa', '0903 999 888')).expect(201);
  await t
    .post('/api/admin/customers', {
      name: 'Minh',
      phone: '0904 555 666',
      tags: ['Quà tặng'],
    })
    .expect(201);
});

type Row = {
  customer: { name: string };
  stats: { orderCount: number; spent: number; segment: string };
};
type Page = {
  items: Row[];
  total: number;
  counts: Record<string, number>;
  summary: Record<string, number>;
  tags: string[];
};
const page = async (qs = '') => (await t.get(`/api/admin/customers/page?${qs}`).expect(200)).body as Page;

describe('Khách hàng theo trang', () => {
  it('số liệu từ đơn, nhóm khách, đếm theo nhóm, tổng quan', async () => {
    const all = await page('sort=spent');
    expect(all.total).toBe(4);
    expect(all.items.map((r) => [r.customer.name, r.stats.orderCount, r.stats.spent, r.stats.segment])).toEqual([
      ['Hoa', 4, 680000, 'vip'],
      ['Khánh', 2, 340000, 'returning'],
      ['Lan', 1, 170000, 'new'],
      ['Minh', 0, 0, 'none'],
    ]);
    expect(all.counts).toMatchObject({
      all: 4,
      vip: 1,
      returning: 1,
      new: 1,
      none: 1,
      'at-risk': 0,
      blocked: 0,
    });
    expect(all.summary).toMatchObject({
      customers: 4,
      buyers: 3,
      returning: 2,
      spentTotal: 1190000,
    });
    expect(all.tags).toEqual(['Quà tặng']);
  });

  it('lọc nhóm / nhãn, tìm không dấu hoặc theo số điện thoại, phân trang', async () => {
    expect((await page('segment=vip')).items.map((r) => r.customer.name)).toEqual(['Hoa']);
    expect((await page('tag=Quà tặng')).items.map((r) => r.customer.name)).toEqual(['Minh']);
    expect((await page('q=khanh')).items.map((r) => r.customer.name)).toEqual(['Khánh']);
    expect((await page('q=0902 000')).items.map((r) => r.customer.name)).toEqual(['Lan']);
    const p2 = await page('sort=orders&page=2&limit=3');
    expect(p2.total).toBe(4);
    expect(p2.items.map((r) => r.customer.name)).toEqual(['Minh']);
  });
});
