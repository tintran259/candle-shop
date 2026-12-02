// Kho ảnh: danh sách ảnh Cloudinary kèm nơi dùng, chặn xóa ảnh đang dùng — Cloudinary giả lập bằng cách thay fetch
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;
const keys = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'] as const;
const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
const realFetch = globalThis.fetch;

const url = (id: string) => `https://res.cloudinary.com/demo-cloud/image/upload/v1/${id}.webp`;
const img = (id: string, folder: string) => ({
  public_id: id,
  resource_type: 'image',
  asset_folder: folder,
  format: 'webp',
  bytes: 1000,
  width: 800,
  height: 600,
  created_at: '2026-11-18T08:00:00Z',
  secure_url: url(id),
});
const video = { ...img('candle2510/site/giao-dien-mac-dinh-video-hero-20261202-101010', 'candle2510/site'), resource_type: 'video', format: 'mp4', duration: 12.4 };
video.secure_url = video.secure_url.replace('/image/', '/video/').replace('.webp', '.mp4');
const calls: { url: string; method: string; body?: string }[] = [];

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await resetDb(t.prisma);
  calls.length = 0;
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const u = String(input);
    calls.push({ url: u, method: init?.method ?? 'GET', body: init?.body as string | undefined });
    if (u.endsWith('/resources/search'))
      return new Response(
        JSON.stringify({ resources: [img('candle2510/craft/sap-dau-nanh-20261118-151230', 'candle2510/craft'), img('candle2510/products/thua-20261118-151230', 'candle2510/products'), video] }),
      );
    // Cloudinary giả: xóa ảnh thì video báo not_found (khác loại), xóa video thì báo deleted
    if (init?.method === 'DELETE' && u.includes('/resources/image/'))
      return new Response(JSON.stringify({ deleted: { 'candle2510/products/thua-20261118-151230': 'deleted', [video.public_id]: 'not_found' } }));
    if (init?.method === 'DELETE') return new Response(JSON.stringify({ deleted: { [video.public_id]: 'deleted' } }));
    return realFetch(input, init);
  }) as typeof fetch;
});
afterAll(async () => {
  globalThis.fetch = realFetch;
  for (const k of keys)
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  await t.app.close();
});

test('chưa cấu hình kho ảnh thì 503; danh sách kèm nơi dùng; chặn xóa ảnh đang dùng, xóa được ảnh thừa', async () => {
  for (const k of keys) delete process.env[k];
  await t.get('/api/admin/media').expect(503);
  await t.anon().get('/api/admin/media').expect(401);
  Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'demo-cloud', CLOUDINARY_API_KEY: '1234567890', CLOUDINARY_API_SECRET: 'bi-mat-thu' });

  const used = 'candle2510/craft/sap-dau-nanh-20261118-151230';
  await t.post('/api/admin/materials', { name: 'Sáp đậu nành', category: 'wax', unit: 'g', tracked: false, images: [url(used)] }).expect(201);
  const r = await t.get('/api/admin/media').expect(200);
  expect(r.body).toEqual([
    expect.objectContaining({ publicId: used, name: 'sap-dau-nanh-20261118-151230', folder: 'craft', usedIn: ['Nguyên liệu: Sáp đậu nành'] }),
    expect.objectContaining({ publicId: 'candle2510/products/thua-20261118-151230', kind: 'image', folder: 'products', usedIn: [] }),
    expect.objectContaining({ publicId: video.public_id, kind: 'video', duration: 12, folder: 'site', usedIn: [] }),
  ]);
  expect(JSON.parse(calls[0].body!).expression).toBe('(resource_type:image OR resource_type:video) AND folder:candle2510/*');

  const blocked = await t.post('/api/admin/media/delete', { publicIds: [used, 'candle2510/products/thua-20261118-151230'] }).expect(409);
  expect(blocked.body.message).toContain('Nguyên liệu: Sáp đậu nành');
  expect(calls.some((c) => c.method === 'DELETE')).toBe(false);

  const d = await t.post('/api/admin/media/delete', { publicIds: ['candle2510/products/thua-20261118-151230'] }).expect(200);
  expect(d.body.deleted).toEqual(['candle2510/products/thua-20261118-151230']);
  expect(calls.find((c) => c.method === 'DELETE')!.url).toContain('public_ids[]=candle2510%2Fproducts%2Fthua-20261118-151230');
  await t.post('/api/admin/media/delete', { publicIds: [] }).expect(400);

  // Video: đang dùng ở giao diện web thì chặn; bỏ khỏi giao diện thì xóa được (xóa như ảnh báo not_found → xóa như video)
  await t.put('/api/admin/site-themes/default/draft', { hero: { video: video.secure_url } }).expect(200);
  expect((await t.get('/api/admin/media').expect(200)).body[2].usedIn).toEqual(['Giao diện web: Mặc định (nháp)']);
  await t.post('/api/admin/media/delete', { publicIds: [video.public_id] }).expect(409);
  await t.del('/api/admin/site-themes/default/draft').expect(200);
  calls.length = 0;
  const dv = await t.post('/api/admin/media/delete', { publicIds: [video.public_id] }).expect(200);
  expect(dv.body.deleted).toEqual([video.public_id]);
  expect(calls.filter((c) => c.method === 'DELETE').map((c) => c.url.split('/resources/')[1].split('?')[0])).toEqual(['image/upload', 'video/upload']);
});
