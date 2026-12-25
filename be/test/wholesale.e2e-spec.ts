// Đơn sỉ: chiết khấu theo đơn, nguyên liệu bán lại trừ / hoàn Kho theo kg, 100 ml, cái. DB thật, schema bo_test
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
  await t.prisma.material.create({ data: { id: 'wax', name: 'Sáp', category: 'wax', unit: 'g', tracked: true, stock: 5000, lowStock: 0, unitCost: 100 } });
  await t.prisma.material.create({ data: { id: 'oil', name: 'Tinh dầu cam', category: 'fragrance', unit: 'ml', tracked: true, stock: 500, lowStock: 0, unitCost: 2000 } });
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

const nen = (quantity = 2, price = 136000) => ({ kind: 'product', productId: 'nen-cam', price, quantity });
const wax = (quantity = 2, price = 104000) => ({ kind: 'material', materialId: 'wax', price, quantity });
const oil = (quantity = 1, price = 208000) => ({ kind: 'material', materialId: 'oil', price, quantity });
const order = (lines: object[], over: object = {}) => ({
  customer: { name: 'Đại lý An', phone: '0901 234 567' },
  shippingAddress: '1 Lê Lợi, Q.1, TP.HCM',
  shippingMethod: 'self',
  carrierId: 'self',
  lines,
  wholesale: 20,
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: true,
  readyDate: '2026-12-30',
  channel: 'zalo',
  ...over,
});
const create = async (lines: object[], over?: object) => (await t.post('/api/admin/orders', order(lines, over)).expect(201)).body.order;
const advance = (id: string) => t.post(`/api/admin/orders/${id}/advance`);
const cancel = (id: string, outcome?: string) => t.post(`/api/admin/orders/${id}/cancel`, { reason: 'Khách đổi ý', fault: 'shop', outcome });
const stock = async (id = 'wax') => (await t.prisma.material.findUnique({ where: { id } }))!.stock;
const edit = (lines: object[], over: object = {}) => ({ customer: order([]).customer, shippingAddress: '1 Lê Lợi, Q.1, TP.HCM', readyDate: '2026-12-30', lines, ...over });

describe('Tạo đơn sỉ', () => {
  it('Nến + nguyên liệu: lưu % sỉ, đơn vị bán; Bắt đầu làm trừ Kho đúng lượng, chốt giá vốn', async () => {
    const o = await create([nen(), wax(), oil()]);
    expect(o).toMatchObject({ wholesale: 20, subtotal: 688000, total: 688000 });
    expect(o.items[1]).toMatchObject({ name: 'Sáp', unit: 'kg', quantity: 2, recipe: [{ materialId: 'wax', quantity: 1000 }] });
    expect(o.items[2]).toMatchObject({ name: 'Tinh dầu cam', unit: '100 ml' });
    expect(o.items[0].unit).toBeUndefined();
    const started = (await advance(o.id).expect(200)).body;
    // Nến 2 × 100 g + sáp 2 kg; tinh dầu 100 ml
    expect(await stock()).toBe(2800);
    expect(await stock('oil')).toBe(400);
    expect(started.materialCost).toBe(420000);
  });

  it('Thiếu Kho theo kg thì 409; nguyên liệu đã xóa, % ngoài 0–90, kèm mã giảm giá thì 400', async () => {
    const res = await t.post('/api/admin/orders', order([wax(6)])).expect(409);
    expect(res.body.shortages).toEqual([{ materialId: 'wax', name: 'Sáp', need: 6000, available: 5000 }]);
    expect((await t.post('/api/admin/orders', order([{ ...wax(), materialId: 'nope' }])).expect(400)).body.message).toContain('không còn trong Kho');
    await t.post('/api/admin/orders', order([nen()], { wholesale: 91 })).expect(400);
    expect((await t.post('/api/admin/orders', order([nen()], { discountCode: 'TET10' })).expect(400)).body.message).toContain('Đơn sỉ');
  });

  it('Lọc Đơn sỉ ở danh sách; đơn lẻ không có trường wholesale', async () => {
    const a = await create([nen()], { wholesale: 0 });
    const b = await create([nen()], { wholesale: undefined });
    expect(b.wholesale).toBeUndefined();
    const page = (await t.get('/api/admin/orders/page?wholesale=1').expect(200)).body;
    expect(page.items.map((o: { id: string }) => o.id)).toEqual([a.id]);
  });
});

describe('Sửa đơn sỉ', () => {
  it('Đổi %, chuyển bán lẻ ghi lịch sử; không gửi wholesale thì giữ; gửi lại y nguyên thì không ghi gì', async () => {
    const o = await create([nen(), wax()]);
    const same = await t.put(`/api/admin/orders/${o.id}`, edit([nen(), wax()])).expect(200);
    expect(same.body.changes).toEqual([]);
    const changed = (await t.put(`/api/admin/orders/${o.id}`, edit([nen(2, 119000), wax()], { wholesale: 30 })).expect(200)).body;
    expect(changed.order.wholesale).toBe(30);
    expect(changed.changes).toContain('Bán sỉ: chiết khấu 30%');
    const more = (await t.put(`/api/admin/orders/${o.id}`, edit([nen(2, 119000), wax(3)])).expect(200)).body;
    expect(more.changes).toContain('Sản phẩm: Nến cam ×2, Sáp (kg) ×3');
    const retail = (await t.put(`/api/admin/orders/${o.id}`, edit([nen(2, 170000)], { wholesale: null })).expect(200)).body;
    expect(retail.order.wholesale).toBeUndefined();
    expect(retail.changes).toContain('Chuyển sang bán lẻ');
  });

  it('Nến theo yêu cầu gửi lại y nguyên: không ghi "Cấu hình sản phẩm"', async () => {
    const candle = { kind: 'custom', custom: 'Hũ thủy tinh', recipe: [{ materialId: 'wax', quantity: 150 }], price: 200000, quantity: 1 };
    const o = await create([candle]);
    expect((await t.put(`/api/admin/orders/${o.id}`, edit([{ ...candle, name: 'Nến theo yêu cầu' }])).expect(200)).body.changes).toEqual([]);
  });
});

describe('Hủy đơn sỉ', () => {
  it('Đã làm xong: nến giữ lại làm hàng có sẵn, nguyên liệu bán lại hoàn về Kho', async () => {
    const o = await create([nen(), wax()]);
    await advance(o.id).expect(200);
    await advance(o.id).expect(200);
    expect(await stock()).toBe(2800);
    const done = (await cancel(o.id).expect(200)).body;
    expect(done).toMatchObject({ kept: 2, restored: 1, stocked: 0, order: { cancelOutcome: 'stocked' } });
    expect(await stock()).toBe(4800);
  });

  it('Làm dở / hỏng: chỉ hoàn phần bán lại, giá vốn mất còn phần nến', async () => {
    const o = await create([nen(), wax()]);
    await advance(o.id).expect(200);
    const done = (await cancel(o.id, 'consumed').expect(200)).body;
    expect(await stock()).toBe(4800);
    expect(done.order.materialCost).toBe(20000);
  });

  it('Chỉ có nguyên liệu: không hỏi đã làm chưa, hoàn hết về Kho', async () => {
    const o = await create([wax(), oil()]);
    await advance(o.id).expect(200);
    const done = (await cancel(o.id).expect(200)).body;
    expect(done.order.cancelOutcome).toBe('returned');
    expect(await stock()).toBe(5000);
    expect(await stock('oil')).toBe(500);
  });

  it('Khiếu nại gửi bù: dòng nguyên liệu giữ đơn vị bán', async () => {
    const o = await create([wax()]);
    for (let i = 0; i < 2; i++) await advance(o.id).expect(200);
    await t.post(`/api/admin/orders/${o.id}/ship`, {}).expect(200);
    await advance(o.id).expect(200);
    const r = (await t.post(`/api/admin/orders/${o.id}/complaints`, { reason: 'Thiếu 1 kg', resolution: 'resend', picks: [{ itemId: o.items[0].id, quantity: 1 }], readyDate: '2026-12-31' })).body;
    expect(r.replacement.items[0]).toMatchObject({ unit: 'kg', quantity: 1, price: 0 });
  });
});
