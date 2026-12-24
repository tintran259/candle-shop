// Vật dụng kèm đơn (hộp, thiệp…): danh sách mặc định trong Cài đặt, giữ / trừ / hoàn Kho như nguyên liệu của nến, không tính tiền khách. DB thật, schema bo_test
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
      shippingOptions: [
        { id: 'self', name: 'Shop tự giao', fee: 0, days: 1, enabled: true },
      ],
      carriers: [
        { id: 'self', name: 'Shop tự giao', requireCode: false, enabled: true },
      ],
      orderSupplies: [{ materialId: 'box', quantity: 1 }],
    })
    .expect(200);
  await t
    .post('/api/admin/materials', {
      id: 'box',
      name: 'Hộp quà',
      category: 'packaging',
      unit: 'pcs',
      tracked: true,
      stock: 5,
      openingTotal: 50000,
    })
    .expect(201);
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
});

const order = (supplies: object[]) => ({
  customer: { name: 'Khánh', phone: '0901 234 567' },
  shippingAddress: '1 Lê Lợi, Q.1, TP.HCM',
  shippingMethod: 'self',
  carrierId: 'self',
  lines: [
    { kind: 'product', productId: 'nen-cam', price: 170000, quantity: 1 },
  ],
  supplies,
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: true,
  readyDate: '2026-12-30',
  channel: 'zalo',
});
const stock = async () =>
  (await t.prisma.material.findUnique({ where: { id: 'box' } }))!.stock;

describe('Vật dụng kèm đơn', () => {
  it('tính tiền khách: có giá thì cộng giá × lượng vào tạm tính, không giá là tặng; sửa đơn tính lại', async () => {
    const o = (
      await t
        .post(
          '/api/admin/orders',
          order([{ materialId: 'box', quantity: 2, price: 15000 }]),
        )
        .expect(201)
    ).body.order;
    expect(o.supplies).toEqual([
      { materialId: 'box', name: 'Hộp quà', quantity: 2, price: 15000 },
    ]);
    expect(o.subtotal).toBe(200000);
    expect(o.total).toBe(200000);
    const base = {
      customer: o.customer,
      shippingAddress: o.shippingAddress,
      readyDate: o.readyDate,
      lines: order([]).lines,
    };
    const gift = (
      await t
        .put(`/api/admin/orders/${o.id}`, {
          ...base,
          supplies: [{ materialId: 'box', quantity: 2 }],
        })
        .expect(200)
    ).body.order;
    expect(gift.total).toBe(170000);
    // Không gửi supplies: giữ vật dụng cũ (đang tặng), tạm tính không đổi
    expect(
      (
        await t
          .put(`/api/admin/orders/${o.id}`, { ...base, note: 'x' })
          .expect(200)
      ).body.order.total,
    ).toBe(170000);
  });

  it('Giá bán của nguyên liệu (gợi ý giá khi tính tiền khách): lưu, đọc lại, xóa về trống', async () => {
    const box = async () =>
      (await t.get('/api/admin/materials').expect(200)).body.find(
        (m: { id: string }) => m.id === 'box',
      );
    expect((await box()).salePrice).toBeUndefined();
    await t.patch('/api/admin/materials/box', { salePrice: 35000 }).expect(200);
    expect((await box()).salePrice).toBe(35000);
    await t.patch('/api/admin/materials/box', { salePrice: -1 }).expect(400);
    await t.patch('/api/admin/materials/box', { salePrice: null }).expect(200);
    expect((await box()).salePrice).toBeUndefined();
  });

  it('Cài đặt lưu danh sách mặc định', async () => {
    expect(
      (await t.get('/api/admin/settings').expect(200)).body.orderSupplies,
    ).toEqual([{ materialId: 'box', quantity: 1 }]);
  });

  it('không tính tiền khách; giữ Kho khi Đã thanh toán, trừ khi Bắt đầu làm (vào giá vốn), hoàn khi hủy chưa làm', async () => {
    const o = (
      await t
        .post(
          '/api/admin/orders',
          order([
            { materialId: 'box', quantity: 2 },
            { materialId: 'box', quantity: 1 },
          ]),
        )
        .expect(201)
    ).body.order;
    expect(o.total).toBe(170000);
    expect(o.supplies).toEqual([
      { materialId: 'box', name: 'Hộp quà', quantity: 3 },
    ]);
    // Còn 5, đơn trên đang giữ 3 → đơn cần 3 nữa bị chặn
    expect(
      (
        await t
          .post(
            '/api/admin/orders',
            order([{ materialId: 'box', quantity: 3 }]),
          )
          .expect(409)
      ).body.message,
    ).toContain('Hộp quà');
    await t
      .post('/api/admin/orders', order([{ materialId: 'ghost', quantity: 1 }]))
      .expect(400);

    // Sửa đơn: đổi vật dụng, ghi lịch sử
    const base = {
      customer: o.customer,
      shippingAddress: o.shippingAddress,
      readyDate: o.readyDate,
      lines: order([]).lines,
    };
    const e = (
      await t
        .put(`/api/admin/orders/${o.id}`, {
          ...base,
          supplies: [{ materialId: 'box', quantity: 2 }],
        })
        .expect(200)
    ).body;
    expect(e.order.supplies).toEqual([
      { materialId: 'box', name: 'Hộp quà', quantity: 2 },
    ]);
    expect(e.changes).toContain('Vật dụng kèm đơn: Hộp quà ×2');

    const started = (
      await t.post(`/api/admin/orders/${o.id}/advance`).expect(200)
    ).body;
    expect(await stock()).toBe(3);
    expect(started.materialCost).toBe(20000);
    await t
      .post(`/api/admin/orders/${o.id}/cancel`, {
        reason: 'Khách đổi ý',
        outcome: 'returned',
        fault: 'shop',
      })
      .expect(200);
    expect(await stock()).toBe(5);
  });

  it('Bắt đầu làm không lấy phần đang giữ cho đơn xác nhận trước', async () => {
    const create = async (quantity: number) =>
      (
        await t
          .post('/api/admin/orders', order([{ materialId: 'box', quantity }]))
          .expect(201)
      ).body.order.id as string;
    const first = await create(3);
    const second = await create(2);
    // Hộp hỏng 1 cái: còn 4, đơn trước giữ 3
    await t.prisma.material.update({
      where: { id: 'box' },
      data: { stock: 4 },
    });
    const res = await t
      .post(`/api/admin/orders/${second}/advance`)
      .expect(409);
    expect(res.body.message).toContain('đơn xác nhận trước');
    expect(await stock()).toBe(4);
    await t.post(`/api/admin/orders/${first}/advance`).expect(200);
    expect(await stock()).toBe(1);
  });
});
