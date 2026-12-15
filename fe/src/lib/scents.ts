// Mùi hương từ BE: GET /api/shop/scents (mọi mùi đang hiện, kèm mô tả và mẫu nến dùng tinh dầu của mùi — BO › Sản phẩm › Mùi hương).
// Lưu đệm 60 giây, tag `scents` — BO thêm / sửa / ẩn / xóa thì BE báo làm mới ngay (app/api/revalidate). SHOP_MOCK=1: mùi mẫu (lib/scents-mock.ts)
import { cache } from "react";
import { API_URL } from "@/lib/shop";

export const SCENTS_TAG = "scents";

export type Scent = {
  slug: string;
  name: string;
  nameEn?: string;
  family: string;
  familyName: string;
  tagline?: string;
  description: string;
  notes: { top?: string; heart?: string; base?: string };
  moods: string[];
  image?: string;
  // Mẫu nến có công thức dùng tinh dầu của mùi (mọi trạng thái) — trang tự giữ mẫu đang bán
  productIds: string[];
  updatedAt: string;
};

export const scentUrl = (s: Pick<Scent, "slug">) => `/mui-huong/${encodeURIComponent(s.slug)}`;
export const familyUrl = (family?: string) => (family ? `/mui-huong?nhom=${encodeURIComponent(family)}` : "/mui-huong");

// Ảnh tải lên ở BO (Cloudinary) cắt đúng tỉ lệ khung; ảnh chưa tải lên (data URL) không dùng ở danh sách
export const scentImage = (s: Pick<Scent, "image">) => (s.image && !s.image.startsWith("data:") ? s.image : undefined);

const opts = () => ({ next: { revalidate: 60, tags: [SCENTS_TAG] }, signal: AbortSignal.timeout(20_000) });

// null = BE lỗi / đang khởi động (trang báo thử lại)
export const getScents = cache(async (): Promise<Scent[] | null> => {
  if (process.env.SHOP_MOCK === "1") return (await import("@/lib/scents-mock")).mockScents;
  try {
    const res = await fetch(`${API_URL}/shop/scents`, opts());
    return res.ok ? ((await res.json()) as Scent[]) : null;
  } catch {
    return null;
  }
});

// Mùi có trong một mẫu nến (trang chi tiết sản phẩm)
export const scentsOfProduct = (all: Scent[] | null, productId: string) => (all ?? []).filter((s) => s.productIds.includes(productId));

// Mùi khác: cùng nhóm trước, rồi mùi còn lại; bỏ mùi đang xem
export const relatedScents = (all: Scent[], current: Scent, n = 3) =>
  [...all.filter((s) => s.slug !== current.slug && s.family === current.family), ...all.filter((s) => s.slug !== current.slug && s.family !== current.family)].slice(0, n);

// Nhóm hương có mùi, theo thứ tự xuất hiện
export const familiesOf = (all: Scent[]) => [...new Map(all.map((s) => [s.family, { id: s.family, name: s.familyName }])).values()];
