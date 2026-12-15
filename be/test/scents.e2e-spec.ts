// Mùi hương: thêm (kiểm tra nhóm hương, tinh dầu trong Kho, đường dẫn trùng, hiện trên web cần mô tả), sửa, xóa;
// web chỉ thấy mùi đang hiện, kèm mẫu nến có công thức dùng tinh dầu của mùi; xóa toàn bộ dữ liệu xóa cả mùi hương
import { createTestApp, resetDb } from './app.js';

type T = Awaited<ReturnType<typeof createTestApp>>;
let t: T;

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await resetDb(t.prisma);
  // Kho: tinh dầu Vanilla, Lavender; mẫu nến dùng Vanilla
  await t.prisma.material.createMany({
    data: [
      {
        id: 'oil-vanilla',
        name: 'Tinh dầu Vanilla',
        category: 'fragrance',
        unit: 'ml',
      },
      {
        id: 'oil-lavender',
        name: 'Tinh dầu Lavender',
        category: 'fragrance',
        unit: 'ml',
      },
    ],
  });
  await t.prisma.category.create({
    data: { id: 'thu-gian', nameVi: 'Thư giãn', nameEn: 'Relax' },
  });
  await t.prisma.product.create({
    data: {
      id: 'p-sang',
      name: 'Sáng Chủ Nhật',
      slug: 'sang-chu-nhat',
      price: 320000,
      images: [],
      categoryId: 'thu-gian',
      size: 'medium',
      recipe: { create: [{ materialId: 'oil-vanilla', quantity: 9.6 }] },
    },
  });
});
afterAll(async () => {
  await t.app.close();
});

const vanilla = {
  id: 'scent-vanilla',
  name: ' Vanilla Madagascar ',
  nameEn: 'Vanilla',
  family: 'ngot',
  tagline: 'Ngọt ấm như bánh vừa ra lò',
  description: 'Vani Madagascar ngọt dịu.\n\n• Nốt đầu: vani',
  topNotes: 'Vani',
  heartNotes: 'Caramel',
  baseNotes: 'Xạ hương',
  moods: ['Phòng ngủ', ' Phòng ngủ ', 'Buổi tối'],
  image: 'https://res.cloudinary.com/demo/image/upload/v1/candle2510/site/vanilla.webp',
  materialIds: ['oil-vanilla', 'oil-vanilla'],
  sortOrder: 1,
  published: true,
};

it('thêm, kiểm tra, sửa, xóa; chưa đăng nhập thì 401', async () => {
  await t.anon().get('/api/admin/scents').expect(401);
  await t.post('/api/admin/scents', { ...vanilla, family: 'khong-co' }).expect(400);
  expect((await t.post('/api/admin/scents', { ...vanilla, materialIds: ['khong-co'] }).expect(400)).body.message).toContain('Kho');
  expect((await t.post('/api/admin/scents', { ...vanilla, description: ' ' }).expect(400)).body.message).toContain('mô tả');
  await t
    .post('/api/admin/scents', {
      ...vanilla,
      moods: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    })
    .expect(400);

  const created = await t.post('/api/admin/scents', vanilla).expect(201);
  expect(created.body).toMatchObject({
    id: 'scent-vanilla',
    slug: 'vanilla-madagascar',
    name: 'Vanilla Madagascar',
    moods: ['Phòng ngủ', 'Buổi tối'],
    materialIds: ['oil-vanilla'],
    published: true,
  });
  // Nháp không cần mô tả; đường dẫn trùng thì báo
  await t
    .post('/api/admin/scents', {
      id: 'scent-2',
      name: 'Lavender',
      family: 'thao-moc',
      materialIds: ['oil-lavender'],
    })
    .expect(201);
  expect(
    (
      await t
        .put('/api/admin/scents/scent-2', {
          name: 'Lavender',
          family: 'thao-moc',
          slug: 'vanilla-madagascar',
        })
        .expect(409)
    ).body.message,
  ).toContain('vanilla-madagascar');

  const edited = await t
    .put('/api/admin/scents/scent-vanilla', {
      ...vanilla,
      name: 'Vani',
      slug: '',
      published: false,
    })
    .expect(200);
  expect(edited.body).toMatchObject({ slug: 'vani', published: false });
  expect((await t.get('/api/admin/scents').expect(200)).body.map((s: { id: string }) => s.id)).toEqual(['scent-2', 'scent-vanilla']);

  await t.del('/api/admin/scents/scent-2').expect(204);
  await t.del('/api/admin/scents/scent-2').expect(404);
});

it('web: chỉ mùi đang hiện, kèm tên nhóm và mẫu nến dùng tinh dầu; xóa toàn bộ dữ liệu', async () => {
  await t.post('/api/admin/scents', vanilla).expect(201);
  await t
    .post('/api/admin/scents', {
      id: 'scent-lav',
      name: 'Lavender',
      family: 'thao-moc',
      materialIds: ['oil-lavender'],
    })
    .expect(201);

  const shop = (await t.anon().get('/api/shop/scents').expect(200)).body;
  expect(shop).toHaveLength(1);
  expect(shop[0]).toMatchObject({
    slug: 'vanilla-madagascar',
    familyName: 'Ngọt ấm',
    notes: { top: 'Vani', heart: 'Caramel', base: 'Xạ hương' },
    productIds: ['p-sang'],
  });
  expect(shop[0].materialIds).toBeUndefined();

  await t.post('/api/admin/reset', { confirm: 'XÓA HẾT' }).expect(204);
  expect((await t.get('/api/admin/scents').expect(200)).body).toEqual([]);
});
