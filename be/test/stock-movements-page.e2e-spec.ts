// Trang Phiếu kho lọc / tìm / phân trang ở BE: GET /api/admin/stock-movements/page. DB thật, schema bo_test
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
    .post('/api/admin/materials', {
      id: 'wax',
      name: 'Sáp đậu nành',
      category: 'wax',
      unit: 'g',
      tracked: true,
      stock: 1000,
      openingTotal: 200000,
    })
    .expect(201);
  await t
    .post('/api/admin/materials', {
      id: 'box',
      name: 'Hộp quà',
      category: 'packaging',
      unit: 'pcs',
      tracked: true,
      stock: 10,
      openingTotal: 50000,
    })
    .expect(201);
  for (let i = 1; i <= 12; i++)
    await t
      .post('/api/admin/materials/wax/movements', {
        type: 'in',
        amount: 100,
        lotTotal: 10000,
        note: i === 3 ? 'Lô Hạt Mộc' : undefined,
      })
      .expect(201);
  await t
    .post('/api/admin/materials/box/movements', {
      type: 'out',
      amount: 2,
      note: 'Vỡ khi vận chuyển',
    })
    .expect(201);
});

type Page = {
  items: { materialId: string; type: string }[];
  total: number;
  totals: {
    count: number;
    lotMoney: number;
    inCount: number;
    outCount: number;
  };
};
const page = async (qs: string) =>
  (await t.get(`/api/admin/stock-movements/page?${qs}`).expect(200))
    .body as Page;

describe('Phiếu kho theo trang', () => {
  it('trả một trang + tổng theo bộ lọc, không trả cả danh sách', async () => {
    const all = await page('page=1&limit=10');
    // 2 phiếu tồn đầu + 12 nhập + 1 xuất
    expect(all.total).toBe(15);
    expect(all.items).toHaveLength(10);
    expect((await page('page=2&limit=10')).items).toHaveLength(5);
    expect(all.totals).toMatchObject({ count: 15, outCount: 1 });
    expect(all.totals.lotMoney).toBe(200000 + 50000 + 12 * 10000);
  });

  it('lọc theo loại / nguyên liệu, tìm không dấu theo tên nguyên liệu và ghi chú', async () => {
    expect((await page('type=out')).total).toBe(1);
    expect((await page('materialId=box')).total).toBe(2);
    expect((await page('q=hop qua')).total).toBe(2);
    expect((await page('q=hat moc')).total).toBe(1);
    expect((await page('q=vo khi')).items[0]).toMatchObject({
      materialId: 'box',
      type: 'out',
    });
    expect((await page('q=khong co')).total).toBe(0);
  });
});
