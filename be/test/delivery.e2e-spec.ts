// Trang Giao đơn (docs/pages/delivery.md): tọa độ địa chỉ giao của đơn, tọa độ địa chỉ lấy hàng, chuyến giao. DB thật, schema bo_test.
// Không gọi máy chủ bản đồ thật (Nominatim / OSRM) — chỉ kiểm dạng dữ liệu gửi lên; phần đọc kết quả có unit test src/geo/osm.spec.ts
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
afterAll(async () => {
  await t.app.close();
});

const settings = (sender: object) => ({
  depositPercent: 50,
  maxDeliveryAttempts: 2,
  resendFee: 25000,
  dailyCapacity: 20,
  leadDays: 2,
  minMargin: 50,
  priceMarkup: 2.5,
  sender: { name: '2510 Candle', phone: '', address: '', ...sender },
  shippingOptions: [{ id: 'standard', name: 'Tiêu chuẩn', fee: 30000, days: 3, enabled: true }],
  carriers: [{ id: 'self', name: 'Shop tự giao', requireCode: false, enabled: true }],
});

beforeEach(async () => {
  await resetDb(t.prisma);
  await t.put('/api/admin/settings', settings({})).expect(200);
  await t.post('/api/admin/materials', { id: 'soy', name: 'Sáp đậu nành', category: 'wax', unit: 'g', tracked: true, stock: 5000, openingTotal: 300000 }).expect(201);
  await t.post('/api/admin/categories', { id: 'fruit', name: { vi: 'Trái cây', en: '' } }).expect(201);
  await t
    .post('/api/admin/products', {
      name: 'Nến cam',
      price: 250000,
      images: ['cam.jpg'],
      categoryId: 'fruit',
      size: 'small',
      status: 'active',
      isNew: false,
      isFeatured: false,
      recipe: [{ materialId: 'soy', quantity: 120 }],
    })
    .expect(201);
});

const order = (over: object = {}) => ({
  customer: { name: 'Ngô Thanh Vy', phone: '0944 889 900' },
  shippingAddress: '12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh',
  shippingMethod: 'standard',
  lines: [{ kind: 'product', productId: 'nen-cam', price: 250000, quantity: 1 }],
  paymentPlan: 'full',
  paymentMethod: 'cod',
  received: false,
  readyDate: '2026-12-20',
  channel: 'zalo',
  ...over,
});

const GEO = { lat: 10.7725, lng: 106.698, source: 'auto', address: '12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh' };
const START = { lat: 10.8411, lng: 106.7222, label: '67/10 Đường 38, Hiệp Bình' };

it('đổi địa chỉ / đo quãng đường: chưa đăng nhập 401, sai dạng 400 (chặn trước khi gọi máy chủ bản đồ)', async () => {
  await t.anon().post('/api/admin/geo/geocode').send({ address: '12 Lê Lợi, Quận 1' }).expect(401);
  await t.post('/api/admin/geo/geocode', { address: 'a' }).expect(400);
  await t.post('/api/admin/geo/matrix', { points: [START] }).expect(400);
  await t.post('/api/admin/geo/matrix', { points: [START, { lat: 200, lng: 0 }] }).expect(400);
  await t.post('/api/admin/geo/matrix', { points: Array.from({ length: 27 }, () => START) }).expect(400);
});

it('tọa độ của đơn: lưu, trả kèm đơn, giữ khi sửa đơn, xóa được; sai dạng 400; đơn không có 404', async () => {
  const o = (await t.post('/api/admin/orders', order()).expect(201)).body.order;
  expect(o.shippingGeo).toBeUndefined();
  await t.put(`/api/admin/delivery/orders/${o.id}/geo`, { ...GEO, approx: true }).expect(200);
  expect((await t.get(`/api/admin/orders/${o.id}`).expect(200)).body.shippingGeo).toEqual({ ...GEO, approx: true });
  await t.put(`/api/admin/delivery/orders/${o.id}/geo`, GEO).expect(200);
  expect((await t.get(`/api/admin/orders/${o.id}`).expect(200)).body.shippingGeo).toEqual(GEO);

  // Sửa đơn (không gửi tọa độ) không làm mất tọa độ — BO so geo.address với địa chỉ mới để biết tọa độ đã cũ
  await t.put(`/api/admin/orders/${o.id}`, { customer: o.customer, shippingAddress: '99 Lê Lợi, TP.HCM', readyDate: o.readyDate }).expect(200);
  expect((await t.get(`/api/admin/orders/${o.id}`).expect(200)).body.shippingGeo).toEqual(GEO);

  await t.put(`/api/admin/delivery/orders/${o.id}/geo`, { ...GEO, lat: 91 }).expect(400);
  await t.put(`/api/admin/delivery/orders/${o.id}/geo`, { ...GEO, source: 'gps' }).expect(400);
  await t.put('/api/admin/delivery/orders/khong-co/geo', GEO).expect(404);

  await t.del(`/api/admin/delivery/orders/${o.id}/geo`).expect(204);
  expect((await t.get(`/api/admin/orders/${o.id}`).expect(200)).body.shippingGeo).toBeUndefined();
});

it('tọa độ địa chỉ lấy hàng lưu trong Cài đặt › Người gửi', async () => {
  const geo = { lat: START.lat, lng: START.lng, source: 'manual' };
  const s = await t.put('/api/admin/settings', settings({ address: '67/10 Đường 38', geo })).expect(200);
  expect(s.body.sender.geo).toEqual(geo);
  expect((await t.get('/api/admin/settings').expect(200)).body.sender.geo).toEqual(geo);
  await t.put('/api/admin/settings', settings({ geo: { lat: 'x', lng: 1, source: 'manual' } })).expect(400);
  expect((await t.put('/api/admin/settings', settings({})).expect(200)).body.sender.geo).toBeUndefined();
});

it('chuyến giao: tạo, sửa thứ tự / trạng thái, danh sách, xóa; đơn trùng / không có bị chặn; xóa toàn bộ dữ liệu xóa chuyến', async () => {
  const a = (await t.post('/api/admin/orders', order()).expect(201)).body.order;
  const b = (await t.post('/api/admin/orders', order()).expect(201)).body.order;
  const trip = {
    id: 'trip-1',
    start: START,
    roundTrip: false,
    stops: [
      { orderId: b.id, distance: 4200, duration: 720 },
      { orderId: a.id, distance: 1800, duration: 300 },
    ],
    distance: 6000,
    duration: 1020,
  };
  const created = await t.post('/api/admin/delivery/trips', trip).expect(201);
  expect(created.body).toMatchObject({ ...trip, status: 'planned' });

  await t.post('/api/admin/delivery/trips', trip).expect(400);
  await t.post('/api/admin/delivery/trips', { ...trip, id: 'trip-2', stops: [trip.stops[0], trip.stops[0]] }).expect(400);
  await t.post('/api/admin/delivery/trips', { ...trip, id: 'trip-2', stops: [{ orderId: 'khong-co' }] }).expect(400);
  await t.post('/api/admin/delivery/trips', { ...trip, id: 'trip-2', stops: [] }).expect(400);
  await t.post('/api/admin/delivery/trips', { ...trip, id: 'trip-2', status: 'xyz' }).expect(400);

  const moved = await t.put('/api/admin/delivery/trips/trip-1', { ...trip, status: 'active', roundTrip: true, stops: [trip.stops[1], trip.stops[0]] }).expect(200);
  expect(moved.body).toMatchObject({ status: 'active', roundTrip: true, stops: [trip.stops[1], trip.stops[0]] });
  await t.put('/api/admin/delivery/trips/khong-co', trip).expect(404);

  await t.post('/api/admin/delivery/trips', { ...trip, id: 'trip-done', status: 'done' }).expect(201);
  const list = (await t.get('/api/admin/delivery/trips').expect(200)).body as { id: string }[];
  // Chuyến chưa xong lên trước
  expect(list.map((x) => x.id)).toEqual(['trip-1', 'trip-done']);

  await t.del('/api/admin/delivery/trips/trip-done').expect(204);
  await t.del('/api/admin/delivery/trips/trip-done').expect(404);

  await t.post('/api/admin/reset', { confirm: 'XÓA HẾT' }).expect(204);
  expect((await t.get('/api/admin/delivery/trips').expect(200)).body).toEqual([]);
});

it('kết thúc chuyến khi đơn còn Đang giao: trả về Chờ giao, bỏ lượt giao + phí lượt đó, không tính lượt hỏng; đơn vị khác / sai trạng thái 400', async () => {
  const toReady = async () => {
    const o = (await t.post('/api/admin/orders', order()).expect(201)).body.order;
    for (let i = 0; i < 3; i++) await t.post(`/api/admin/orders/${o.id}/advance`).expect(200);
    return o.id as string;
  };
  const id = await toReady();
  await t.post(`/api/admin/orders/${id}/unship`).expect(400); // đang Chờ giao
  await t.post(`/api/admin/orders/${id}/ship`, { carrierId: 'self', cost: 10000 }).expect(200);
  const back = (await t.post(`/api/admin/orders/${id}/unship`).expect(200)).body;
  expect(back).toMatchObject({ status: 'ready' });
  expect(back.shipment).toBeUndefined();
  expect(back.shippingCost ?? 0).toBe(0);
  expect(back.deliveryAttempts ?? 0).toBe(0);
  expect(back.history.at(-1)).toMatchObject({ status: 'ready', kind: 'delivery' });
  // Giao lại được như đơn Chờ giao
  await t.post(`/api/admin/orders/${id}/ship`, { carrierId: 'self' }).expect(200);

  await t.put('/api/admin/settings', { ...settings({}), carriers: [...settings({}).carriers, { id: 'ghn', name: 'GHN', requireCode: false, enabled: true }] }).expect(200);
  const other = await toReady();
  await t.post(`/api/admin/orders/${other}/ship`, { carrierId: 'ghn' }).expect(200);
  await t.post(`/api/admin/orders/${other}/unship`).expect(400);
});
