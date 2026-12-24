// Hủy do nhập trùng: đơn Hoàn tất ghi trùng → Đã hủy, khoản thu không tính, hoàn Kho đúng lượng đã trừ, trả lượt mã; các trường hợp chặn. DB thật, schema bo_test
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(async () => {
  await t.app.close();
});

let wax: string;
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
  wax = (await t.prisma.material.create({ data: { id: 'sap-dua', name: 'Sáp dừa', category: 'wax', unit: 'g', stock: 1000, unitCost: 200 } })).id;
  await t.prisma.discount.create({ data: { id: 'giam10', code: 'GIAM10', type: 'percent', value: 10, startsAt: '2020-01-01', createdAt: '2020-01-01' } });
});

const body = (phone: string) => ({
  customer: { name: 'Khánh', phone },
  shippingAddress: '1 Lê Lợi',
  shippingMethod: 'self',
  carrierId: 'self',
  lines: [{ kind: 'custom', name: 'Nến riêng', custom: 'Hũ gốm', recipe: [{ materialId: wax, quantity: 100 }], price: 170000, quantity: 1 }],
  discountCode: 'GIAM10',
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: true,
  readyDate: '2026-12-30',
  channel: 'zalo',
});
const create = async (phone = '0901 234 567') => (await t.post('/api/admin/orders', body(phone)).expect(201)).body.order as { id: string; code: string };
const complete = async (phone?: string) => {
  const o = await create(phone);
  const act = (a: string, b?: object) => t.post(`/api/admin/orders/${o.id}/${a}`, b).expect(200);
  await act('advance');
  await act('advance');
  await act('ship', { carrierId: 'self', cost: 20000 });
  await act('advance');
  return o;
};
// Đơn Hoàn tất đặt thẳng trong DB — test chặn không cần đi đủ các bước (mỗi bước một lượt gọi tới Neon)
const done = async (phone?: string) => {
  const o = await create(phone);
  await t.prisma.order.update({ where: { id: o.id }, data: { status: 'completed' } });
  return o;
};
const dup = (id: string, originalId: string) => t.post(`/api/admin/orders/${id}/cancel-duplicate`, { originalId });
const stock = async () => (await t.prisma.material.findUniqueOrThrow({ where: { id: wax } })).stock;
const used = async () => (await t.prisma.discount.findUniqueOrThrow({ where: { id: 'giam10' } })).used;

describe('Hủy do nhập trùng', () => {
  it('đơn trùng thành Đã hủy: khoản thu không tính, bỏ phí vận chuyển, hoàn Kho và lượt mã; đơn đúng giữ nguyên; không làm lại lần hai', async () => {
    const a = await complete();
    const b = await complete('0901234567');
    expect(await stock()).toBe(800);
    expect(await used()).toBe(2);

    const res = (await dup(b.id, a.id).expect(200)).body;
    expect(res.restored).toBe(1);
    expect(res.order).toMatchObject({ status: 'cancelled', cancelReason: `Nhập trùng với đơn ${a.code}`, cancelOutcome: 'returned' });
    expect(res.order.payments.every((p: { status: string }) => p.status === 'failed')).toBe(true);
    expect(res.order.refundDue).toBeUndefined();
    expect(res.order.shippingCost).toBeUndefined();
    expect(res.order.history.at(-1).note).toContain(a.code);
    expect(await stock()).toBe(900);
    expect(await used()).toBe(1);
    const original = (await t.get(`/api/admin/orders/${a.id}`).expect(200)).body;
    expect(original).toMatchObject({ status: 'completed' });
    expect(original.payments[0].status).toBe('success');

    await dup(b.id, a.id).expect(400);
    expect(await stock()).toBe(900);
  });

  it('chặn: đơn chưa hoàn tất, chính nó, khác số điện thoại, đơn đúng đã hủy / không có, đơn có khiếu nại', async () => {
    const a = await done();
    const b = await done();
    const open = await create();
    const other = await done('0909 999 999');
    await dup(open.id, a.id).expect(400);
    await dup(b.id, b.id).expect(400);
    await dup(b.id, other.id).expect(400);
    await dup(b.id, 'khong-co').expect(404);
    await t.post(`/api/admin/orders/${open.id}/cancel`, { reason: 'Thử', fault: 'shop' }).expect(200);
    await dup(b.id, open.id).expect(400);
    await t.post(`/api/admin/orders/${b.id}/complaints`, { reason: 'Vỡ hũ', images: [], resolution: 'none' }).expect(201);
    await dup(b.id, a.id).expect(400);
    expect((await t.get(`/api/admin/orders/${b.id}`)).body.status).toBe('completed');
  });
});
