// Cẩm nang (blog): BO viết / sửa / đăng / gỡ / xóa bài; web chỉ đọc bài đã đăng; đường dẫn tự tạo, không trùng; ghim tối đa một bài
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;
const URL = '/api/admin/posts';
const body = (over: object = {}) => ({ title: 'Đốt nến lần đầu thế nào?', topic: 'care', content: '## Vì sao nến bị lõm\nĐốt lần đầu đủ 2–3 giờ.', ...over });

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await resetDb(t.prisma);
});
afterAll(async () => {
  await t.app.close();
});

test('tạo nháp → đăng → sửa → gỡ → xóa; web chỉ thấy bài đã đăng; chưa đăng nhập 401', async () => {
  await t.anon().get(URL).expect(401);
  const draft = (await t.post(URL, body({ id: 'p1', excerpt: '  Mẹo nhỏ.  ' })).expect(201)).body;
  expect(draft).toMatchObject({ id: 'p1', slug: 'dot-nen-lan-dau-the-nao', excerpt: 'Mẹo nhỏ.', published: false, publishedAt: null, productIds: [], pinned: false });
  expect((await t.anon().get('/api/shop/posts').expect(200)).body).toEqual([]);
  await t.anon().get('/api/shop/posts/dot-nen-lan-dau-the-nao').expect(404);

  const pub = (await t.put(`${URL}/p1`, body({ published: true, productIds: ['a', 'a', 'b'] })).expect(200)).body;
  expect(pub.published).toBe(true);
  expect(pub.productIds).toEqual(['a', 'b']);
  const first = pub.publishedAt;
  expect(first).toEqual(expect.any(String));

  const list = (await t.anon().get('/api/shop/posts').expect(200)).body;
  expect(list).toEqual([expect.objectContaining({ slug: 'dot-nen-lan-dau-the-nao', topic: 'care', readMinutes: 1, publishedAt: first })]);
  expect(list[0]).not.toHaveProperty('content');
  const page = (await t.anon().get('/api/shop/posts/dot-nen-lan-dau-the-nao').expect(200)).body;
  expect(page).toMatchObject({ title: 'Đốt nến lần đầu thế nào?', productIds: ['a', 'b'] });
  expect(page.content).toContain('## Vì sao nến bị lõm');

  // Sửa bài đã đăng: giữ ngày đăng đầu; đổi đường dẫn tay (bỏ dấu, chữ thường)
  const edited = (await t.put(`${URL}/p1`, body({ published: true, slug: 'Đốt Nến Lần Đầu' })).expect(200)).body;
  expect(edited).toMatchObject({ slug: 'dot-nen-lan-dau', publishedAt: first });

  // Gỡ: web không thấy, vẫn giữ ngày đăng đầu
  expect((await t.put(`${URL}/p1`, body({ slug: 'dot-nen-lan-dau' })).expect(200)).body).toMatchObject({ published: false, publishedAt: first });
  expect((await t.anon().get('/api/shop/posts').expect(200)).body).toEqual([]);

  await t.del(`${URL}/p1`).expect(204);
  await t.del(`${URL}/p1`).expect(404);
  expect((await t.get(URL).expect(200)).body).toEqual([]);
});

test('chặn dữ liệu sai: thiếu tiêu đề, chủ đề lạ, đăng bài trống, đường dẫn trùng / sai, quá nhiều mẫu', async () => {
  await t.post(URL, body({ title: '   ' })).expect(400);
  await t.post(URL, body({ topic: 'khac' })).expect(400);
  expect((await t.post(URL, body({ content: '  ', published: true })).expect(400)).body.message).toBe('Bài cần có nội dung trước khi đăng.');
  await t.post(URL, body({ id: 'p1' })).expect(201);
  expect((await t.post(URL, body({ id: 'p2' })).expect(409)).body.message).toBe('Đường dẫn "dot-nen-lan-dau-the-nao" đã có bài khác dùng.');
  await t.post(URL, body({ id: 'p1', slug: 'khac' })).expect(409);
  await t.post(URL, body({ id: 'p3', slug: '!!!' })).expect(400);
  await t.post(URL, body({ id: 'p4', slug: 'b4', productIds: Array.from({ length: 9 }, (_, i) => `m${i}`) })).expect(400);
  await t.post(URL, body({ id: 'p5', slug: 'b5', cover: 'javascript:alert(1)' })).expect(400);
  await t.put(`${URL}/khong-co`, body()).expect(404);
});

test('chủ đề: 3 chủ đề có sẵn + chủ đề thêm ở BO (tên trùng / trống bị chặn), bài dùng được chủ đề mới, web đọc danh sách chủ đề', async () => {
  const base = (await t.get('/api/admin/post-topics').expect(200)).body;
  expect(base.map((x: { id: string }) => x.id)).toEqual(['care', 'scent', 'gift']);
  expect(base[2]).toEqual({ id: 'gift', name: 'Quà tặng', slug: 'qua-tang' });
  await t.anon().post('/api/admin/post-topics').send({ name: 'Tin xưởng' }).expect(401);
  const added = (await t.post('/api/admin/post-topics', { name: '  Tin   xưởng ' }).expect(201)).body;
  expect(added).toEqual({ id: 'tin-xuong', name: 'Tin xưởng', slug: 'tin-xuong' });
  expect((await t.post('/api/admin/post-topics', { name: 'TIN XUONG' }).expect(409)).body.message).toBe('Chủ đề "TIN XUONG" đã có.');
  await t.post('/api/admin/post-topics', { name: 'quà tặng' }).expect(409);
  await t.post('/api/admin/post-topics', { name: '   ' }).expect(400);
  await t.post('/api/admin/post-topics', { name: 'x'.repeat(41) }).expect(400);
  await t.post(URL, body({ topic: 'tin-xuong', published: true })).expect(201);
  await t.post(URL, body({ slug: 'khac', topic: 'chua-co' })).expect(400);
  expect((await t.anon().get('/api/shop/post-topics').expect(200)).body.at(-1)).toEqual(added);
  expect((await t.anon().get('/api/shop/posts').expect(200)).body[0].topic).toBe('tin-xuong');

  // Xóa: chủ đề có sẵn không xóa được; đang có bài thì chặn (ghi số bài); hết bài dùng thì xóa được
  await t.del('/api/admin/post-topics/gift').expect(400);
  expect((await t.del('/api/admin/post-topics/tin-xuong').expect(409)).body.message).toBe('Chủ đề "Tin xưởng" đang có 1 bài — chuyển các bài sang chủ đề khác trước khi xóa.');
  const [only] = (await t.get(URL).expect(200)).body;
  await t.put(`${URL}/${only.id}`, body({ slug: only.slug, topic: 'care', published: true })).expect(200);
  await t.del('/api/admin/post-topics/tin-xuong').expect(204);
  await t.del('/api/admin/post-topics/tin-xuong').expect(404);
  expect((await t.get('/api/admin/post-topics').expect(200)).body).toHaveLength(3);
});

test('ghim: tối đa một bài, bài ghim lên đầu danh sách web; bài mới đăng sau xếp trước bài cũ', async () => {
  await t.post(URL, body({ id: 'a', title: 'Bài A', published: true })).expect(201);
  await t.post(URL, body({ id: 'b', title: 'Bài B', published: true, pinned: true })).expect(201);
  await t.post(URL, body({ id: 'c', title: 'Bài C', published: true })).expect(201);
  expect((await t.anon().get('/api/shop/posts').expect(200)).body.map((p: { title: string }) => p.title)).toEqual(['Bài B', 'Bài C', 'Bài A']);
  await t.put(`${URL}/a`, body({ title: 'Bài A', published: true, pinned: true })).expect(200);
  const admin = (await t.get(URL).expect(200)).body;
  expect(admin.filter((p: { pinned: boolean }) => p.pinned).map((p: { id: string }) => p.id)).toEqual(['a']);
});
