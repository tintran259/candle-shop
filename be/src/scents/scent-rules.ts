// Quy tắc Mùi hương (docs/pages/scents.md): nhóm hương, giới hạn, chuyển dữ liệu cho BO / web
import type { Scent } from '../generated/prisma/client.js';

// Nhóm hương (mã lưu ở Scent.family) — BO (bo/src/lib/scents/types.ts) dùng cùng danh sách; web nhận tên nhóm từ API
export const SCENT_FAMILIES = [
  { id: 'hoa', name: 'Hương hoa' },
  { id: 'go', name: 'Hương gỗ' },
  { id: 'cam-chanh', name: 'Cam chanh' },
  { id: 'ngot', name: 'Ngọt ấm' },
  { id: 'tuoi-mat', name: 'Tươi mát' },
  { id: 'thao-moc', name: 'Thảo mộc' },
  { id: 'trai-cay', name: 'Trái cây' },
  { id: 'cay-nong', name: 'Cay nồng' },
] as const;
export const familyName = (id: string) => SCENT_FAMILIES.find((f) => f.id === id)?.name ?? id;

export const LIMITS = {
  name: 80,
  nameEn: 80,
  slug: 100,
  tagline: 160,
  description: 3000,
  notes: 200,
  moods: 6,
  mood: 30,
  materials: 10,
} as const;

const opt = <T>(v: T | null) => v ?? undefined;

// Bản đầy đủ cho BO
export const toAdmin = (s: Scent) => ({
  id: s.id,
  slug: s.slug,
  name: s.name,
  nameEn: opt(s.nameEn),
  family: s.family,
  tagline: opt(s.tagline),
  description: s.description,
  topNotes: opt(s.topNotes),
  heartNotes: opt(s.heartNotes),
  baseNotes: opt(s.baseNotes),
  moods: s.moods,
  image: opt(s.image),
  materialIds: s.materialIds,
  sortOrder: s.sortOrder,
  published: s.published,
  createdAt: s.createdAt.toISOString(),
  updatedAt: s.updatedAt.toISOString(),
});

// Bản cho web: kèm tên nhóm và các mẫu nến có công thức dùng tinh dầu của mùi này (web tự lọc mẫu đang bán)
export const toShop = (s: Scent, productIds: string[]) => ({
  slug: s.slug,
  name: s.name,
  nameEn: opt(s.nameEn),
  family: s.family,
  familyName: familyName(s.family),
  tagline: opt(s.tagline),
  description: s.description,
  notes: {
    top: opt(s.topNotes),
    heart: opt(s.heartNotes),
    base: opt(s.baseNotes),
  },
  moods: s.moods,
  image: opt(s.image),
  productIds,
  updatedAt: s.updatedAt.toISOString(),
});
