// API nhóm 3: hũ trong Kho (gram sáp đổ, giờ cháy — thay Thủ công), sản phẩm hủy đơn — DB thật, schema bo_test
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

describe('Hũ trong Kho (thay Thủ công)', () => {
  it('lưu gram sáp đổ, giờ cháy của hũ (loại hũ + dung tích); nắp (không loại hũ) và bỏ dung tích thì bỏ theo; trang Thủ công không còn', async () => {
    const jar = { id: 'jar-150', name: 'Hũ thạch cao 150ml', category: 'vessel', unit: 'pcs', tracked: true, stock: 10, lowStock: 2, jarType: 'Hũ thạch cao', capacity: 150, fill: 120, burnHours: 30 };
    expect((await t.post('/api/admin/materials', jar).expect(201)).body).toMatchObject({ capacity: 150, fill: 120, burnHours: 30 });
    expect((await t.patch('/api/admin/materials/jar-150', { burnHours: 32 }).expect(200)).body).toMatchObject({ fill: 120, burnHours: 32 });
    const r = (await t.patch('/api/admin/materials/jar-150', { jarType: '', capacity: null }).expect(200)).body;
    expect(r.fill).toBeUndefined();
    expect(r.burnHours).toBeUndefined();
    const lid = { id: 'lid-150', name: 'Nắp gỗ 150ml', category: 'vessel', unit: 'pcs', tracked: true, stock: 5, lowStock: 1, capacity: 150, fill: 100, burnHours: 20 };
    const l = (await t.post('/api/admin/materials', lid).expect(201)).body;
    expect(l.capacity).toBe(150);
    expect(l.fill).toBeUndefined();
    await t.get('/api/admin/craft').expect(404);
  });
});

describe('Sản phẩm hủy đơn', () => {
  const record = (id: string, cancelledAt: string) => ({
    id,
    name: 'Nến tự phối',
    custom: 'Hũ gốm 150ml · Sáp đậu nành',
    recipe: [{ materialId: 'soy', quantity: 120 }],
    personalized: false,
    images: [],
    price: 320000,
    quantity: 2,
    orderId: 'o1',
    orderCode: 'DH-0001',
    customerName: 'Vy',
    cancelReason: 'Khách đổi ý',
    cancelledAt: new Date(cancelledAt),
    updatedAt: new Date(cancelledAt),
  });

  it('danh sách mới hủy trước; bỏ; tạo sản phẩm trưng bày phải trỏ tới sản phẩm có thật; đặt lại chưa xử lý thì bỏ liên kết', async () => {
    await t.prisma.cancelledProduct.createMany({ data: [record('c1', '2026-11-01'), record('c2', '2026-11-05')] });
    const list = await t.get('/api/admin/cancelled-products').expect(200);
    expect(list.body.map((c: { id: string }) => c.id)).toEqual(['c2', 'c1']);
    expect(list.body[0]).toMatchObject({ status: 'pending', recipe: [{ materialId: 'soy', quantity: 120 }], quantity: 2 });
    expect((await t.patch('/api/admin/cancelled-products/c1', { status: 'discarded' }).expect(200)).body.status).toBe('discarded');
    await t.patch('/api/admin/cancelled-products/c2', { status: 'converted' }).expect(400);
    await t.patch('/api/admin/cancelled-products/c2', { status: 'converted', displayProductId: 'khong-co' }).expect(400);
    await t.post('/api/admin/categories', { id: 'fruit', name: { vi: 'Trái cây', en: '' } }).expect(201);
    await t.post('/api/admin/products', { name: 'Nến tự phối', price: 320000, images: ['a.jpg'], categoryId: 'fruit', size: 'small', status: 'active', isNew: true, isFeatured: false }).expect(201);
    const c = await t.patch('/api/admin/cancelled-products/c2', { status: 'converted', displayProductId: 'nen-tu-phoi' }).expect(200);
    expect(c.body).toMatchObject({ status: 'converted', displayProductId: 'nen-tu-phoi' });
    const back = await t.patch('/api/admin/cancelled-products/c2', { status: 'pending' }).expect(200);
    expect(back.body.displayProductId).toBeUndefined();
    await t.patch('/api/admin/cancelled-products/khong-co', { status: 'discarded' }).expect(404);
    await t.patch('/api/admin/cancelled-products/c1', { status: 'sold' }).expect(400);
  });
});
