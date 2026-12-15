// Mùi hương (docs/pages/scents.md): thông tin từng mùi cho trang web /mui-huong. API /api/admin/scents (docs/api.md#mùi-hương)
import { slugify } from "@/lib/posts/types";
import type { Product } from "@/lib/products/types";

export type Scent = {
  id: string;
  // Đường dẫn trên web (/mui-huong/<slug>); trống khi lưu thì tạo từ tên
  slug: string;
  name: string;
  nameEn?: string;
  family: ScentFamily;
  // Câu giới thiệu ngắn dưới tên
  tagline?: string;
  // Mô tả (chữ thường, xuống dòng / gạch đầu dòng như mô tả sản phẩm)
  description: string;
  topNotes?: string;
  heartNotes?: string;
  baseNotes?: string;
  // "Hợp với": phòng ngủ, đọc sách… (tối đa 6)
  moods: string[];
  image?: string;
  // Tinh dầu trong Kho — web tự liệt kê mẫu nến có công thức dùng các tinh dầu này
  materialIds: string[];
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

// Cùng danh sách với BE (be/src/scents/scent-rules.ts SCENT_FAMILIES)
export const SCENT_FAMILIES = [
  { id: "hoa", name: "Hương hoa" },
  { id: "go", name: "Hương gỗ" },
  { id: "cam-chanh", name: "Cam chanh" },
  { id: "ngot", name: "Ngọt ấm" },
  { id: "tuoi-mat", name: "Tươi mát" },
  { id: "thao-moc", name: "Thảo mộc" },
  { id: "trai-cay", name: "Trái cây" },
  { id: "cay-nong", name: "Cay nồng" },
] as const;
export type ScentFamily = (typeof SCENT_FAMILIES)[number]["id"];
export const familyName = (id: string) => SCENT_FAMILIES.find((f) => f.id === id)?.name ?? id;

export const LIMITS = { name: 80, nameEn: 80, slug: 100, tagline: 160, description: 3000, notes: 200, moods: 6, mood: 30, materials: 10 } as const;

export const scentSlug = (s: Pick<Scent, "slug" | "name">) => slugify(s.slug.trim() || s.name);

// Mẫu nến dùng tinh dầu của mùi (theo công thức) — như BE tính cho web; web chỉ hiện mẫu đang bán
export const productsOfScent = (s: Pick<Scent, "materialIds">, products: Product[]) => products.filter((p) => p.recipe?.some((l) => s.materialIds.includes(l.materialId)));

export const emptyScent = (): Scent => {
  const now = new Date().toISOString();
  return { id: `scent-${Date.now().toString(36)}`, slug: "", name: "", family: "hoa", description: "", moods: [], materialIds: [], sortOrder: 0, published: false, createdAt: now, updatedAt: now };
};

// Dữ liệu mẫu cho chế độ dữ liệu trên trình duyệt (bộ e2e của BO)
export const mockScents: Scent[] = [
  {
    id: "scent-vanilla",
    slug: "vanilla-madagascar",
    name: "Vanilla Madagascar",
    nameEn: "Madagascar Vanilla",
    family: "ngot",
    tagline: "Ngọt ấm như bánh vừa ra lò.",
    description: "Vani ngọt dịu, phảng phất caramel.\n- Hợp buổi tối se lạnh\n- Dễ dùng cho người mới",
    topNotes: "Cam ngọt",
    heartNotes: "Vani, caramel",
    baseNotes: "Xạ hương trắng",
    moods: ["Phòng ngủ", "Thư giãn"],
    materialIds: ["oil-vanilla"],
    sortOrder: 1,
    published: true,
    createdAt: "2026-12-10T03:00:00.000Z",
    updatedAt: "2026-12-10T03:00:00.000Z",
  },
  {
    id: "scent-lavender",
    slug: "lavender-provence",
    name: "Lavender Provence",
    family: "thao-moc",
    tagline: "Cánh đồng oải hương lúc chiều.",
    description: "",
    moods: [],
    materialIds: ["oil-lavender"],
    sortOrder: 2,
    published: false,
    createdAt: "2026-12-11T03:00:00.000Z",
    updatedAt: "2026-12-11T03:00:00.000Z",
  },
];
