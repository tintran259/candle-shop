// Trang Đơn hàng lọc / tìm / sắp xếp / phân trang ở BE: GET /api/admin/orders/page. DB thật, schema bo_test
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
  // Hạn làm xa hẳn: ngày cố định gần hiện tại sẽ thành "trễ hạn" khi qua ngày đó (late=1 hỏng)
  readyDate: '2099-12-31',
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
  // Minh trả tiền sau: đơn tạo sau cùng
  await t.post('/api/admin/orders', { ...order('Minh', '0904 555 666'), paymentPlan: 'later', received: false }).expect(201);
});

type Page = {
  items: { code: string; customer: { name: string }; status: string }[];
  total: number;
  counts: Record<string, number>;
  summary: { late: number; toCollect: number };
};
const page = async (qs = '') => (await t.get(`/api/admin/orders/page?${qs}`).expect(200)).body as Page;

describe('Đơn hàng theo trang', () => {
  it('một trang đơn đầy đủ + tổng, số theo trạng thái tính trên mọi đơn', async () => {
    const p1 = await page('limit=3');
    expect(p1.total).toBe(8);
    expect(p1.items).toHaveLength(3);
    // mới đặt nhất trước: đơn của Minh tạo sau cùng
    expect(p1.items[0].customer.name).toBe('Minh');
    expect((await page('limit=3&page=3')).items).toHaveLength(2);
    expect(p1.counts.all).toBe(8);
    expect(p1.counts.paid + p1.counts.pending).toBe(8);
  });

  it('lọc trạng thái / thanh toán, tìm tên không dấu, số điện thoại, mã đơn', async () => {
    const later = await page('payment=later');
    expect(later.items.map((o) => o.customer.name)).toEqual(['Minh']);
    expect((await page('payment=paid')).total).toBe(7);
    expect((await page(`status=${later.items[0].status}`)).items.map((o) => o.customer.name)).toContain('Minh');
    expect((await page('q=khanh')).total).toBe(2);
    expect((await page('q=0903 999')).total).toBe(4);
    const code = later.items[0].code;
    expect((await page(`q=${code.toLowerCase()}`)).items.map((o) => o.code)).toEqual([code]);
    // Ký tự đặc biệt không khớp đơn nào (không phải "chưa tìm gì")
    expect((await page('q=%25')).total).toBe(0);
  });

  it('late=1 chỉ đơn trễ hạn làm, khớp số ở thẻ Cần làm', async () => {
    expect((await page('late=1')).total).toBe(0);
    const { id } = (await page('q=Minh')).items[0] as unknown as { id: string };
    await t.prisma.order.update({ where: { id }, data: { readyDate: '2020-01-01' } });
    const late = await page('late=1&sort=ready-soon');
    expect(late.items.map((o) => o.customer.name)).toEqual(['Minh']);
    expect(late.summary.late).toBe(1);
    await t.get('/api/admin/orders/page?late=x').expect(400);
  });

  it('Đã bán của sản phẩm đếm từ đơn: hủy đơn thì giảm ngay', async () => {
    const sold = async () => ((await t.get('/api/admin/products').expect(200)).body as { sold: number }[])[0].sold;
    expect(await sold()).toBe(8);
    const paid = (await page('q=Lan')).items[0] as unknown as { id: string };
    await t.post(`/api/admin/orders/${paid.id}/cancel`, { reason: 'Hết hàng', fault: 'shop' }).expect(200);
    expect(await sold()).toBe(7);
  });
});

describe('Đơn cho các trang khác (không tải mọi đơn)', () => {
  it('scope=active chỉ đơn còn việc; lọc theo SĐT, mã đơn, id', async () => {
    const all = (await t.get('/api/admin/orders').expect(200)).body as { id: string; code: string; status: string }[];
    // Đơn chưa thu tiền bị hủy: hết việc. Đơn đã thu đủ bị hủy do shop: còn phải hoàn tiền nên vẫn giữ
    const unpaid = all.find((o) => o.status === 'pending')!;
    const paid = all.find((o) => o.status === 'paid')!;
    await t.post(`/api/admin/orders/${unpaid.id}/cancel`, { reason: 'Khách đổi ý', fault: 'customer' }).expect(200);
    await t.post(`/api/admin/orders/${paid.id}/cancel`, { reason: 'Hết hàng', fault: 'shop' }).expect(200);
    const active = ((await t.get('/api/admin/orders?scope=active').expect(200)).body as { id: string }[]).map((o) => o.id);
    expect(active).toHaveLength(all.length - 1);
    expect(active).not.toContain(unpaid.id);
    expect(active).toContain(paid.id);
    expect((await page('phone=0903999888&limit=5000')).total).toBe(4);
    expect((await page(`codes=${all[0].code},${all[1].code}`)).total).toBe(2);
    expect((await page(`ids=${all[2].id}`)).items.map((o) => o.code)).toEqual([all[2].code]);
  });

  it('Tổng quan: đơn của kỳ + ngày đơn đầu tiên của từng khách; tổng tiền đã giảm', async () => {
    const d = (await t.get('/api/admin/orders/dashboard?since=2020-01-01').expect(200)).body as { orders: unknown[]; firstDays: string[] };
    expect(d.orders).toHaveLength(8);
    expect(d.firstDays).toHaveLength(4);
    expect((await t.get('/api/admin/orders/dashboard?since=2999-01-01').expect(200)).body.firstDays).toEqual([]);
    await t.get('/api/admin/orders/dashboard').expect(400);
    expect((await t.get('/api/admin/orders/discount-saved').expect(200)).body).toEqual({ saved: 0 });
  });
});

describe('Số tiền thực nhận và đơn thử', () => {
  const pending = async () =>
    (await t.post('/api/admin/orders', { ...order('Cúc', '0905 111 222'), paymentPlan: 'deposit', depositPercent: 50, received: false }).expect(201)).body.order as {
      id: string;
      payments: { amount: number }[];
    };

  it('Xác nhận đã thanh toán: ghi số thực nhận, kèm lịch sử; bỏ trống thì đúng số đang chờ', async () => {
    const a = await pending();
    await t.post(`/api/admin/orders/${a.id}/advance`, { received: 0 }).expect(400);
    const got = (await t.post(`/api/admin/orders/${a.id}/advance`, { received: 60000 }).expect(200)).body;
    expect(got.status).toBe('paid');
    expect(got.payments).toMatchObject([{ amount: 60000, status: 'success' }]);
    expect(got.history.some((e: { kind?: string; note?: string }) => e.kind === 'payment' && e.note?.startsWith('Thực nhận'))).toBe(true);
    const b = await pending();
    const same = (await t.post(`/api/admin/orders/${b.id}/advance`).expect(200)).body;
    expect(same.payments).toMatchObject([{ amount: b.payments[0].amount, status: 'success' }]);
  });

  it('Đơn thử không vào Tổng quan, số liệu khách, Đã đặt, còn phải thu; vẫn nằm trong danh sách; bỏ nhãn thì tính lại', async () => {
    const sold = async () => ((await t.get('/api/admin/products').expect(200)).body as { sold: number }[])[0].sold;
    const board = async () => (await t.get('/api/admin/orders/dashboard?since=2020-01-01').expect(200)).body as { orders: unknown[]; firstDays: string[] };
    const minh = (await page('q=Minh')).items[0] as unknown as { id: string };
    const before = await page();
    const marked = (await t.patch(`/api/admin/orders/${minh.id}/test`, { isTest: true }).expect(200)).body;
    expect(marked.isTest).toBe(true);
    expect(await sold()).toBe(7);
    expect((await board()).orders).toHaveLength(7);
    expect((await board()).firstDays).toHaveLength(3);
    const after = await page();
    expect(after.counts.all).toBe(before.counts.all);
    const customers = (await t.get('/api/admin/customers/page?q=Minh').expect(200)).body as { items: { stats: { orderCount: number } }[] };
    expect(customers.items[0].stats.orderCount).toBe(0);
    await t.patch(`/api/admin/orders/${minh.id}/test`, { isTest: false }).expect(200);
    expect(await sold()).toBe(8);
    await t.patch(`/api/admin/orders/${minh.id}/test`, {}).expect(400);
  });
});
