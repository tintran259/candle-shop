// Bài Cẩm nang mẫu khi SHOP_MOCK=1 (chỉ để thử giao diện trên máy, không gọi BE). Mẫu nến gắn kèm theo id trong lib/shop-mock.ts
import type { PostPage } from "@/lib/posts";

const day = (d: number) => new Date(Date.UTC(2026, 11, 2) - d * 864e5).toISOString();

const care = `Lần đốt đầu tiên quyết định hũ nến cháy đều hay bị lõm suốt cả "đời" của nó. Chỉ cần nhớ vài điều nhỏ dưới đây.

## Vì sao nến bị lõm?

Sáp có "trí nhớ": lần đầu đốt, vùng sáp tan chảy rộng bao nhiêu thì những lần sau sẽ chỉ tan tới đó. Đốt quá ngắn, nến **tạo đường hầm** quanh bấc và phần sáp sát thành hũ bị bỏ phí.

## Lần đốt đầu tiên

- Đốt liên tục **2–3 giờ**, tới khi lớp sáp tan chảy phủ kín mặt hũ.
- Đặt nến nơi kín gió, cách xa rèm và đồ dễ cháy.
- Không đốt quá 4 giờ một lần để bấc không bị nấm đen.

[[san-pham:sang-chu-nhat]]

## Cắt bấc trước mỗi lần đốt

Giữ bấc khoảng *5 mm*. Bấc dài làm lửa cao, khói đen và bám muội lên thành hũ.

> Mẹo của xưởng: dùng kéo cắt bấc hoặc bấm móng tay, cắt khi sáp đã nguội hẳn.

![Hũ nến đang cháy trên khối đá travertine](/images/care.jpg)

## Khi nào nên dừng?

Khi sáp còn khoảng 1 cm dưới đáy hũ. Hũ thủy tinh rửa sạch có thể dùng cắm hoa hoặc đựng bút — xem thêm [các mẫu nến](/products).`;

const gift = `Noel năm nay tặng gì cho người thương mà vừa ấm áp vừa không bị "đụng hàng"? Một hũ nến thơm đổ tay theo mùi họ thích là lựa chọn khó sai.

## Chọn mùi theo tính cách

- Người thích sự ấm cúng: hương **gỗ, vani, hổ phách**.
- Người năng động: hương **cam chanh, trà xanh**.
- Người lãng mạn: hương **hoa hồng, nhài**.

[[san-pham:gio-vang]]

## Gói quà và thiệp

Xưởng nhận khắc tên và viết thiệp tay miễn phí. Nhắn Zalo trước 2–3 ngày để kịp đổ nến theo đơn.`;

export const mockPosts: PostPage[] = [
  {
    slug: "dot-nen-lan-dau-the-nao-de-khong-bi-lom",
    title: "Đốt nến lần đầu thế nào để không bị lõm?",
    excerpt: "Lần đốt đầu tiên quyết định hũ nến cháy đều hay bị lõm. Ba điều nhỏ giúp nến thơm cháy đẹp tới tận đáy hũ.",
    cover: "/images/care.jpg",
    topic: "care",
    pinned: true,
    publishedAt: day(0),
    updatedAt: day(0),
    readMinutes: 2,
    content: care,
    productIds: ["sang-chu-nhat", "vao-rung"],
    seoTitle: "Cách đốt nến thơm lần đầu không bị lõm",
    seoDescription: "Hướng dẫn đốt nến thơm lần đầu 2–3 giờ, cắt bấc 5 mm và những mẹo nhỏ giúp nến cháy đều tới đáy hũ.",
  },
  {
    slug: "qua-noel-cho-nguoi-thuong",
    title: "Quà Noel cho người thương: chọn nến thơm theo tính cách",
    excerpt: "Gợi ý chọn mùi nến thơm làm quà Noel theo tính cách người nhận, kèm cách gói quà và viết thiệp.",
    cover: "/images/golden-hour.jpg",
    topic: "gift",
    pinned: false,
    publishedAt: day(4),
    updatedAt: day(4),
    readMinutes: 1,
    content: gift,
    productIds: ["gio-vang", "hong-nhung"],
  },
  {
    slug: "mui-nen-nao-de-ngu",
    title: "Mùi nến nào giúp dễ ngủ?",
    excerpt: "Oải hương, trà trắng hay gỗ đàn hương — những mùi nhẹ nhàng cho phòng ngủ.",
    cover: "/images/sunday-morning.jpg",
    topic: "scent",
    pinned: false,
    publishedAt: day(9),
    updatedAt: day(9),
    readMinutes: 1,
    content: "Mùi hương nhẹ giúp thư giãn trước giờ ngủ.\n\n## Oải hương\n\nDịu và quen thuộc.\n\n[[san-pham:oai-huong]]",
    productIds: ["oai-huong"],
  },
  {
    slug: "mot-me-nen-ra-doi-the-nao",
    title: "Một mẻ nến ra đời thế nào",
    excerpt: "Từ cân sáp, pha mùi tới lúc ủ nến 48 giờ — một ngày ở xưởng 2510.",
    cover: "/images/story.jpg",
    topic: "studio",
    pinned: false,
    publishedAt: day(15),
    updatedAt: day(15),
    readMinutes: 1,
    content: "Mỗi mẻ nến bắt đầu từ việc cân sáp đậu nành.\n\n## Pha mùi\n\nTinh dầu được thêm khi sáp còn 80 độ.",
    productIds: [],
  },
];
