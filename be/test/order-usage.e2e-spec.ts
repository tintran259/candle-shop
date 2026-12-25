// Xóa sản phẩm / nguyên liệu khi còn đơn cần tới (docs/pages/products.md#xóa-sản-phẩm). DB thật, schema bo_test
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
  const material = { category: 'wax' as const, unit: 'g' as const, tracked: true, stock: 1000, lowStock: 0, unitCost: 100 };
  await t.prisma.material.createMany({
    data: [
      { ...material, id: 'wax', name: 'Sáp' },
      { ...material, id: 'soy', name: 'Sáp đậu nành' },
      { ...material, id: 'box', name: 'Hộp quà' },
    ],
  });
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

const product = { kind: 'product', productId: 'nen-cam', price: 170000, quantity: 1 };
const custom = { kind: 'custom', custom: 'Nến đậu nành', price: 200000, quantity: 1, recipe: [{ materialId: 'soy', quantity: 100 }] };
const create = async (line: object, over: object = {}) =>
  (
    await t
      .post('/api/admin/orders', {
        customer: { name: 'Khánh', phone: '0901 234 567' },
        shippingAddress: '1 Lê Lợi, Q.1, TP.HCM',
        shippingMethod: 'self',
        carrierId: 'self',
        lines: [line],
        paymentPlan: 'full',
        paymentMethod: 'cod',
        received: true,
        readyDate: '2026-12-30',
        channel: 'zalo',
        ...over,
      })
      .expect(201)
  ).body.order as { id: string; code: string };
const advance = (id: string) => t.post(`/api/admin/orders/${id}/advance`);
const remove = () => t.post('/api/admin/products/delete', { ids: ['nen-cam'] });

it('Sản phẩm còn đơn đang mở: 409 kèm mã đơn, không xóa; đơn xong / hủy hết thì xóa được', async () => {
  const a = await create(product);
  const b = await create(product);
  const { message } = (await remove().expect(409)).body;
  expect(message).toContain('2 đơn đang mở');
  expect(message).toContain(a.code);
  await t.get('/api/admin/products/nen-cam').expect(200);
  await t.post(`/api/admin/orders/${a.id}/cancel`, { reason: 'Khách đổi ý', fault: 'shop' }).expect(200);
  await advance(b.id).expect(200);
  await remove().expect(409); // Đang làm: hủy thì còn phải cất nến vào hàng có sẵn
  await t.prisma.order.update({ where: { id: b.id }, data: { status: 'completed' } });
  expect((await remove().expect(200)).body).toEqual({ deleted: 1 });
});

it('Đơn có sản phẩm đã bị xóa từ trước: Bắt đầu làm bị chặn, không chốt giá vốn 0, Kho giữ nguyên', async () => {
  const a = await create(product);
  await t.prisma.product.delete({ where: { id: 'nen-cam' } });
  expect((await advance(a.id).expect(409)).body.message).toContain('Nến cam đã bị xóa');
  const row = await t.prisma.order.findUniqueOrThrow({ where: { id: a.id } });
  expect([row.status, row.materialCost]).toEqual(['paid', null]);
  expect((await t.prisma.material.findUniqueOrThrow({ where: { id: 'wax' } })).stock).toBe(1000);
});

it('Nguyên liệu trong nến theo yêu cầu / vật dụng của đơn chưa làm: không xóa; Bắt đầu làm rồi thì xóa được', async () => {
  const a = await create(custom, { supplies: [{ materialId: 'box', quantity: 1 }] });
  for (const id of ['soy', 'box']) expect((await t.del(`/api/admin/materials/${id}`).expect(409)).body.message).toContain(a.code);
  await advance(a.id).expect(200);
  for (const id of ['soy', 'box']) await t.del(`/api/admin/materials/${id}`).expect(204);
});
