// Hủy đơn đã thu tiền: số tiền hoàn admin sửa được lúc hủy (0 = không hoàn) và đổi lại sau khi hủy (POST /:id/refund-due). DB thật, schema bo_test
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
  await t.post('/api/admin/categories', { id: 'fruit', name: { vi: 'Trái cây', en: '' } }).expect(201);
  await t.post('/api/admin/products', { name: 'Nến cam', price: 170000, images: ['cam.jpg'], categoryId: 'fruit', size: 'small', status: 'active', isNew: false, isFeatured: false }).expect(201);
});

// Trả đủ 170.000 ₫, cọc 50% → lỗi do khách gợi ý hoàn 85.000 ₫
const order = () => ({
  customer: { name: 'Khánh', phone: '0901 234 567' },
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
const create = async () => (await t.post('/api/admin/orders', order()).expect(201)).body.order.id as string;
const cancel = (id: string, body: object) => t.post(`/api/admin/orders/${id}/cancel`, { reason: 'Khách bom hàng', fault: 'customer', ...body });

describe('Hủy đơn: số tiền hoàn', () => {
  it('bỏ trống thì theo gợi ý (giữ cọc); sửa được; 0 = không hoàn; không quá số đã thu', async () => {
    expect((await cancel(await create(), {}).expect(200)).body.order.refundDue).toBe(85000);
    expect((await cancel(await create(), { refund: 50000 }).expect(200)).body.order.refundDue).toBe(50000);
    const none = (await cancel(await create(), { refund: 0 }).expect(200)).body.order;
    expect(none.refundDue).toBeUndefined();
    await cancel(await create(), { refund: 170001 }).expect(400);
  });

  it('đổi số tiền cần hoàn sau khi hủy: 0 = không hoàn, ghi lịch sử; đã ghi hoàn hoặc chưa hủy thì chặn', async () => {
    const open = await create();
    await t.post(`/api/admin/orders/${open}/refund-due`, { amount: 0 }).expect(400); // chưa hủy
    const id = await create();
    await cancel(id, {}).expect(200);
    await t.post(`/api/admin/orders/${id}/refund-due`, { amount: 999999 }).expect(400);
    expect((await t.post(`/api/admin/orders/${id}/refund-due`, { amount: 30000 }).expect(200)).body.refundDue).toBe(30000);
    const cleared = (await t.post(`/api/admin/orders/${id}/refund-due`, { amount: 0 }).expect(200)).body;
    expect(cleared.refundDue).toBeUndefined();
    expect(cleared.history.at(-1)).toMatchObject({ kind: 'payment', note: 'Không hoàn tiền cho khách' });

    const paid = await create();
    await cancel(paid, {}).expect(200);
    await t.post(`/api/admin/orders/${paid}/refund`, { amount: 85000, images: ['ck.jpg'] }).expect(200);
    await t.post(`/api/admin/orders/${paid}/refund-due`, { amount: 0 }).expect(400); // đã ghi hoàn
  });
});
