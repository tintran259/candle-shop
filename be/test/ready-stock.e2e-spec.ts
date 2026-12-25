// Nhận đơn khi thiếu nguyên liệu (allowShort) và hàng có sẵn: nến của đơn hủy đã làm bán lại không trừ nguyên liệu lần nữa. DB thật, schema bo_test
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
      maxDeliveryAttempts: 2,
      resendFee: 25000,
      dailyCapacity: 20,
      leadDays: 2,
      minMargin: 50,
      priceMarkup: 2.5,
      sender: { name: '2510 Candle', phone: '', address: '' },
      shippingOptions: [{ id: 'self', name: 'Shop tự giao', fee: 0, days: 1, enabled: true }],
      carriers: [{ id: 'self', name: 'Shop tự giao', requireCode: false, enabled: true }],
    })
    .expect(200);
  await t.prisma.material.create({ data: { id: 'wax', name: 'Sáp', category: 'wax', unit: 'g', tracked: true, stock: 250, lowStock: 0, unitCost: 100 } });
  await t.post('/api/admin/categories', { id: 'fruit', name: { vi: 'Trái cây', en: '' } }).expect(201);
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
      recipe: [{ materialId: 'wax', quantity: 100 }],
    })
    .expect(201);
});

const order = (quantity: number, over: object = {}) => ({
  customer: { name: 'Khánh', phone: '0901 234 567' },
  shippingAddress: '1 Lê Lợi, Q.1, TP.HCM',
  shippingMethod: 'self',
  carrierId: 'self',
  lines: [{ kind: 'product', productId: 'nen-cam', price: 170000, quantity }],
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: true,
  readyDate: '2026-12-30',
  channel: 'zalo',
  ...over,
});
const create = async (quantity: number, over?: object) => (await t.post('/api/admin/orders', order(quantity, over)).expect(201)).body.order.id as string;
const advance = (id: string) => t.post(`/api/admin/orders/${id}/advance`);
const cancel = (id: string, outcome?: string) => t.post(`/api/admin/orders/${id}/cancel`, { reason: 'Khách đổi ý', fault: 'shop', outcome });
const stock = async () => (await t.prisma.material.findUnique({ where: { id: 'wax' } }))!.stock;
const ready = async () => (await t.get('/api/admin/products/nen-cam').expect(200)).body.readyStock as number;

describe('Thiếu nguyên liệu', () => {
  it('Tạo / sửa đơn thiếu Kho: 409 kèm danh sách, allowShort thì nhận; Bắt đầu làm vẫn chặn tới khi nhập đủ', async () => {
    const res = await t.post('/api/admin/orders', order(4)).expect(409);
    expect(res.body.shortages).toEqual([{ materialId: 'wax', name: 'Sáp', need: 400, available: 250 }]);
    const id = await create(4, { allowShort: true });
    expect((await advance(id).expect(409)).body.message).toContain('Sáp');
    expect(await stock()).toBe(250);
    const edit = { customer: order(5).customer, shippingAddress: 'x', readyDate: '2026-12-30', lines: order(5).lines };
    await t.put(`/api/admin/orders/${id}`, edit).expect(409);
    await t.put(`/api/admin/orders/${id}`, { ...edit, allowShort: true }).expect(200);
    await t.prisma.material.update({ where: { id: 'wax' }, data: { stock: 500 } });
    await advance(id).expect(200);
    expect(await stock()).toBe(0);
  });
});

describe('Hàng có sẵn', () => {
  it('Hủy đơn đã làm xong: cộng hàng có sẵn; đơn sau lấy trước, chỉ trừ nguyên liệu phần làm thêm, giá vốn tính đủ', async () => {
    const a = await create(1);
    await advance(a).expect(200);
    await advance(a).expect(200); // Chờ giao
    expect(await stock()).toBe(150);
    const done = (await cancel(a).expect(200)).body;
    expect(done).toMatchObject({ kept: 1, order: { cancelOutcome: 'stocked' } });
    expect(await ready()).toBe(1);

    // 2 cây: 1 có sẵn + 1 làm mới. Kho 150 g chỉ đủ một cây mới mà vẫn nhận được
    const b = await create(2);
    const started = (await advance(b).expect(200)).body;
    expect(started.items[0].fromStock).toBe(1);
    expect(started.materialCost).toBe(20000);
    expect(await stock()).toBe(50);
    expect(await ready()).toBe(0);

    // Chưa làm: trả lại đúng cây đã lấy + nguyên liệu đã trừ
    await cancel(b, 'returned').expect(200);
    expect(await stock()).toBe(150);
    expect(await ready()).toBe(1);
  });

  it('Cây có sẵn lấy hết: tạo và Bắt đầu làm được dù Kho đang thiếu vì đơn xác nhận trước', async () => {
    await create(4, { allowShort: true }); // giữ 400 g, Kho có 250 g → còn dùng được −150 g
    await t.prisma.product.update({ where: { id: 'nen-cam' }, data: { readyStock: 1 } });
    const b = await create(1);
    const started = (await advance(b).expect(200)).body;
    expect(started.items[0].fromStock).toBe(1);
    expect(await stock()).toBe(250);
    expect(await ready()).toBe(0);
    // Hết cây có sẵn thì vẫn chặn như cũ
    await t.post('/api/admin/orders', order(1)).expect(409);
  });

  it('Đang làm: làm dở / hỏng thì không cộng; sửa sản phẩm không gửi readyStock thì giữ số cũ', async () => {
    const a = await create(1);
    await advance(a).expect(200);
    await cancel(a, 'consumed').expect(200);
    expect(await ready()).toBe(0);
    const p = (await t.get('/api/admin/products/nen-cam').expect(200)).body;
    const body = { name: p.name, price: p.price, images: p.images, categoryId: p.categoryId, size: p.size, status: p.status, isNew: false, isFeatured: false, recipe: p.recipe };
    await t.put('/api/admin/products/nen-cam', { ...body, readyStock: 3 }).expect(200);
    await t.put('/api/admin/products/nen-cam', body).expect(200);
    expect(await ready()).toBe(3);
  });

  it('Hủy do nhập trùng: đơn đúng phải là đơn đã làm hoặc đã giao', async () => {
    const a = await create(1);
    for (let i = 0; i < 2; i++) await advance(a).expect(200);
    await t.post(`/api/admin/orders/${a}/ship`, {}).expect(200);
    await advance(a).expect(200);
    const b = await create(1);
    expect((await t.post(`/api/admin/orders/${a}/cancel-duplicate`, { originalId: b }).expect(400)).body.message).toContain('đã làm hoặc đã giao');
    await advance(b).expect(200);
    await t.post(`/api/admin/orders/${a}/cancel-duplicate`, { originalId: b }).expect(200);
    expect(await stock()).toBe(150);
  });
});
