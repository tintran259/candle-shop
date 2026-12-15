// Mùi hương GIẢ — chỉ dùng khi SHOP_MOCK=1 (fe/.env.local) để thử giao diện không cần BE. Cùng dạng GET /api/shop/scents; productIds trỏ mẫu trong shop-mock.ts
import type { Scent } from "@/lib/scents";

const at = "2026-12-15T03:00:00.000Z";

export const mockScents: Scent[] = [
  {
    slug: "vanilla-madagascar",
    name: "Vanilla Madagascar",
    nameEn: "Madagascar Vanilla",
    family: "ngot",
    familyName: "Ngọt ấm",
    tagline: "Ngọt dịu như bếp nhà vừa nướng bánh xong.",
    description:
      "Vani Madagascar có vị ngọt kem, hơi khói, không gắt như vani tổng hợp. Đốt lên phòng ấm hẳn, hợp những tối se lạnh.\n\nĐặc điểm:\n• Độ lan: vừa, phòng 15–20 m²\n• Hợp với: người mới dùng nến thơm, người thích mùi ngọt nhẹ",
    notes: { top: "Kem sữa, đường nâu", heart: "Vani Madagascar", base: "Gỗ đàn hương, xạ hương" },
    moods: ["Phòng ngủ", "Buổi tối", "Đọc sách"],
    image: "/images/golden-hour.jpg",
    productIds: ["gio-vang", "dua-vani", "go-tram"],
    updatedAt: at,
  },
  {
    slug: "lavender-provence",
    name: "Lavender Provence",
    nameEn: "Provence Lavender",
    family: "thao-moc",
    familyName: "Thảo mộc",
    tagline: "Cánh đồng oải hương lúc chiều muộn.",
    description: "Oải hương Pháp thanh, hơi the, giúp thả lỏng sau ngày dài. Mùi sạch, không ngọt.\n\n• Độ lan: nhẹ\n• Hợp với: phòng ngủ, góc thiền",
    notes: { top: "Bergamot", heart: "Oải hương", base: "Gỗ trắng" },
    moods: ["Phòng ngủ", "Thư giãn"],
    image: "/images/care.jpg",
    productIds: ["oai-huong", "dem-yen"],
    updatedAt: at,
  },
  {
    slug: "tuyet-tung",
    name: "Tuyết Tùng",
    nameEn: "Cedarwood",
    family: "go",
    familyName: "Hương gỗ",
    tagline: "Rừng lá kim sau cơn mưa.",
    description: "Gỗ tuyết tùng khô, ấm, có chút khói. Mùi trầm, hợp phòng khách và không gian làm việc.",
    notes: { top: "Tiêu hồng", heart: "Tuyết tùng", base: "Cỏ hương bài" },
    moods: ["Phòng khách", "Làm việc"],
    image: "/images/into-the-woods.jpg",
    productIds: ["tuyet-tung", "vao-rung", "go-tram"],
    updatedAt: at,
  },
  {
    slug: "cam-bergamot",
    name: "Cam Bergamot",
    family: "cam-chanh",
    familyName: "Cam chanh",
    tagline: "Buổi sáng tươi, sáng sủa.",
    description: "Vỏ cam bergamot tươi, hơi đắng nhẹ, làm phòng sáng và sạch mùi. Hợp buổi sáng và bếp.",
    notes: { top: "Bergamot, chanh vàng", heart: "Trà trắng", base: "Xạ hương nhẹ" },
    moods: ["Buổi sáng", "Nhà bếp"],
    productIds: ["sang-chu-nhat", "chanh-sa"],
    updatedAt: at,
  },
];
