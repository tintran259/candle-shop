// Nhập đơn từ Excel (docs/api.md#nhập-đơn-từ-excel): BO dựng sẵn dữ liệu Tạo đơn / Sửa đơn, BE làm lần lượt — tạo đơn rồi chuyển bước tới trạng thái trong file
// (trừ Kho, ghi thu tiền như bấm tay), sửa đơn có sẵn + chuyển bước tiến; lỗi đơn nào báo đơn đó. DB thật, schema bo_test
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
  await t
    .put('/api/admin/settings', {
      depositPercent: 50,
      maxDeliveryAttempts: 3,
      resendFee: 25000,
      dailyCapacity: 20,
      leadDays: 2,
      minMargin: 50,
      priceMarkup: 2.5,
      sender: { name: '2510 Candle', phone: '', address: '' },
      shippingOptions: [{ id: 'standard', name: 'Tiêu chuẩn', fee: 30000, days: 3, enabled: true }],
      carriers: [
        { id: 'self', name: 'Shop tự giao', requireCode: false, enabled: true },
        { id: 'ghn', name: 'Giao Hàng Nhanh', requireCode: true, enabled: true },
      ],
    })
    .expect(200);
  await t.post('/api/admin/materials', { id: 'soy', name: 'Sáp đậu nành', category: 'wax', unit: 'g', tracked: true, stock: 1000, openingTotal: 100000 }).expect(201);
  await t.post('/api/admin/categories', { id: 'xmas', name: { vi: 'Giáng sinh', en: '' } }).expect(201);
  await t
    .post('/api/admin/products', {
      id: 'tree',
      name: 'Christmas Tree',
      price: 170000,
      images: ['tree.jpg'],
      categoryId: 'xmas',
      size: 'small',
      status: 'active',
      isNew: false,
      isFeatured: false,
      recipe: [{ materialId: 'soy', quantity: 100 }],
    })
    .expect(201);
});

const create = (over: object = {}) => ({
  customer: { name: 'Thanh Tâm', phone: '0363480361', email: '' },
  shippingAddress: '81 đường Bình Chiểu, Tam Bình, Hồ Chí Minh',
  shippingMethod: 'standard',
  shippingFee: 0,
  carrierId: 'self',
  lines: [{ kind: 'product', productId: 'tree', price: 180000, quantity: 1 }],
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: true,
  readyDate: '2026-12-20',
  channel: 'other',
  internalNote: 'Nhập từ Excel · Mùi hương: Christmas Tree – Ngọt',
  ...over,
});
const stock = async () => (await t.get('/api/admin/materials').expect(200)).body.find((m: { id: string }) => m.id === 'soy').stock as number;

it('chưa đăng nhập 401; danh sách trống / trạng thái lạ 400', async () => {
  await t
    .anon()
    .post('/api/admin/orders/import')
    .send({ items: [{ row: 2, create: create() }] })
    .expect(401);
  await t.post('/api/admin/orders/import', { items: [] }).expect(400);
  await t.post('/api/admin/orders/import', { items: [{ row: 2, create: create(), target: 'cancelled' }] }).expect(400);
});

it('đơn mới: tạo rồi chuyển bước tới Hoàn tất (trừ Kho, thu đủ), tới Đang giao (Shop tự giao); đơn lỗi không chặn đơn khác', async () => {
  const res = await t
    .post('/api/admin/orders/import', {
      items: [
        { row: 2, create: create(), target: 'completed' },
        { row: 3, create: create({ customer: { name: 'Lỗi', phone: '0900000000', email: '' }, lines: [{ kind: 'product', productId: 'khong-co', price: 1000, quantity: 1 }] }), target: 'paid' },
        { row: 4, create: create({ paymentPlan: 'later', lines: [{ kind: 'product', productId: 'tree', price: 170000, quantity: 2 }] }), target: 'shipping' },
      ],
    })
    .expect(200);
  const [a, bad, c] = res.body;
  expect(a).toMatchObject({ row: 2, ok: true, action: 'create', status: 'completed' });
  expect(bad).toMatchObject({ row: 3, ok: false, action: 'none' });
  expect(bad.message).toBeTruthy();
  expect(c).toMatchObject({ row: 4, ok: true, action: 'create', status: 'shipping' });

  const orders = (await t.get('/api/admin/orders').expect(200)).body as {
    code: string;
    status: string;
    total: number;
    payments: { amount: number; status: string }[];
    shipment?: { carrier: string };
  }[];
  expect(orders).toHaveLength(2);
  const done = orders.find((o) => o.code === a.code)!;
  expect(done.total).toBe(180000);
  expect(done.payments.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0)).toBe(180000);
  expect(orders.find((o) => o.code === c.code)!.shipment?.carrier).toBe('Shop tự giao');
  // Bắt đầu làm đã trừ Kho: 100 g + 2 × 100 g
  expect(await stock()).toBe(700);
});

it('đơn có sẵn: sửa thông tin + chuyển bước tiến; không lùi; đơn vị cần mã vận đơn thì dừng ở Chờ giao và báo', async () => {
  const o = (await t.post('/api/admin/orders', create({ readyDate: '2026-12-21' })).expect(201)).body.order;
  const edit = { customer: { name: 'Thanh Tâm (sửa)', phone: '0363480361', email: '' }, shippingAddress: o.shippingAddress, shippingFee: 0, readyDate: '2026-12-22', note: '', internalNote: '' };
  let [r] = (await t.post('/api/admin/orders/import', { items: [{ row: 5, id: o.id, edit, target: 'ready' }] }).expect(200)).body;
  expect(r).toMatchObject({ ok: true, code: o.code, action: 'update', status: 'ready' });
  const saved = (await t.get(`/api/admin/orders/${o.id}`).expect(200)).body;
  expect(saved.customer.name).toBe('Thanh Tâm (sửa)');
  expect(saved.readyDate).toBe('2026-12-22');

  // Trạng thái trong file lùi hơn → giữ nguyên, không đổi gì
  [r] = (await t.post('/api/admin/orders/import', { items: [{ row: 5, id: o.id, target: 'paid' }] }).expect(200)).body;
  expect(r).toMatchObject({ ok: true, action: 'none', status: 'ready' });

  // Đơn GHN cần mã vận đơn: tới Chờ giao rồi dừng, báo lý do
  const g = (await t.post('/api/admin/orders', create({ carrierId: 'ghn' })).expect(201)).body.order;
  [r] = (await t.post('/api/admin/orders/import', { items: [{ row: 6, id: g.id, target: 'completed' }] }).expect(200)).body;
  expect(r).toMatchObject({ ok: true, action: 'update', status: 'ready' });
  expect(r.message).toContain('Dừng ở Chờ giao');
  expect(r.message).toContain('mã vận đơn');
});
