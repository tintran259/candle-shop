// Nội dung trang chủ (bố cục theo Figma "Ember & Earth", chữ tiếng Việt cho 2510 Candle). Sửa chữ / ảnh ở đây, không cần đụng component.
// Mẫu nến, giá, mùi hương luôn đọc từ BE (khối Xưởng nến, trang Sản phẩm) — không có mẫu giả: shop chưa có mẫu thì hiện shopEmpty

export type Photo = { src: string; alt: string; width: number; height: number };
export type Link = { label: string; href: string };

export const brand = "2510 Candle";

export const announcement = "Mỗi hũ nến được đổ tay theo đơn của bạn · Hoàn thành trong 2–3 ngày";

export const nav = {
  // Sau "Sản phẩm" web tự chèn concept đang mùa (vd "Noel" → /products?concept=noel — site-shell.tsx); Câu chuyện, Cách đốt nến ở chân trang
  shop: [
    { label: "Sản phẩm", href: "/products" },
    { label: "Mùi hương", href: "/mui-huong" },
    { label: "Lời chúc", href: "/loi-chuc" },
    { label: "Cẩm nang", href: "/cam-nang" },
    { label: "Liên hệ", href: "/#contact" },
  ] satisfies Link[],
  // Nút mở hộp tìm kiếm (phím tắt Ctrl / ⌘ + K)
  search: "Tìm kiếm",
  // Góc dưới bảng menu điện thoại
  place: "Shop online HCMC",
};

export const search = {
  title: "Tìm kiếm",
  close: "Đóng",
  placeholder: "Tìm mẫu nến, mùi hương…",
  loading: "Đang tải sản phẩm…",
  error: "Chưa tải được sản phẩm — thử lại sau ít phút.",
  suggest: "Gợi ý cho bạn",
  // Shop chưa có mẫu nào đang bán (chưa gõ gì)
  empty: "Mẫu nến đang được cập nhật",
  found: (n: number) => `${n} kết quả`,
  none: (q: string) => `Không tìm thấy mẫu nến nào cho “${q}”`,
  all: (n: number) => `Xem tất cả ${n} kết quả`,
  browse: "Xem tất cả sản phẩm",
};

export const hero = {
  // Mỗi phần tử một dòng trên điện thoại; màn rộng nằm chung một hàng
  title: ["Thắp một ngọn,", "dịu cả ngày"],
  // Google hay lấy dòng này làm đoạn mô tả trên kết quả tìm kiếm → có cụm "nến thơm"
  text: "Nến thơm đổ tay theo đơn, xong trong 2 đến 3 ngày.",
  cta: { label: "Xem mẫu nến", href: "#collection" },
  order: { label: "Soạn lời nhắn đặt", href: "#contact" },
  // Lời mời thắp nến: máy có chuột / màn hình chạm
  hint: { mouse: "Rê chuột vào bấc nến để thắp", touch: "Chạm vào bấc nến để thắp" },
  // Hai ảnh vuông 1536px cùng khung: hũ đã tách nền + tấm lụa. Đổi ảnh hũ thì chỉnh lại đường viền, vị trí bấc trong hero-scene.module.css
  jar: { src: "/images/hero/hu-nen-v2.webp", alt: "Ly nến thạch cao trắng khắc chữ 2510 Candle, bấc gỗ, đặt trên lụa đỏ bằm" },
  silk: "/images/hero/lua-do-v1.webp",
};

export const promises = ["Nguyên liệu chọn lọc", "Đổ tay tỉ mỉ", "Hương thơm dịu nhẹ", "Cho những phút chậm lại"];

export const collection = {
  title: "Xưởng nến",
  heading: "Ngày đẹp bắt đầu từ một ánh nến.",
  note: "Đổ tay tỉ mỉ. Chăm chút từng chi tiết.",
  eyebrow: "Bộ sưu tập đặc trưng",
  more: { label: "Xem tất cả nến", href: "/products" },
};

// Shop chưa có mẫu nào đang bán (mới mở, đang cập nhật): khối Xưởng nến ở trang chủ + trang Sản phẩm (components/products/shop-empty.tsx).
// Có SĐT ở BO › Cài đặt thì nút Liên hệ đặt nến (Zalo), không thì nút tới form Gửi lời nhắn
export const shopEmpty = {
  eyebrow: "Sắp lên kệ",
  title: "Mẫu nến mới đang được cập nhật",
  text: "Các mẫu nến đang được đưa lên web. Cần nến cho dịp nào, bạn nhắn shop để được tư vấn mùi hương và đổ nến theo ý bạn.",
  // Đọc trong nhãn nút cho trình đọc màn hình: "Liên hệ đặt nến theo ý bạn qua Zalo"
  contactFor: "theo ý bạn",
  message: { label: "Gửi lời nhắn", href: "/#contact" },
  hint: "Đổ tay theo đơn · Hoàn thành trong 2–3 ngày",
};

export const story = {
  eyebrow: "Bàn tay chúng tôi. Nghi thức nhỏ của bạn.",
  kicker: "Tạo nên bầu không khí",
  title: ["Câu", "chuyện"],
  heading: ["Làm chậm rãi.", "Để sống trọn vẹn."],
  body: [
    "Chúng tôi tin những nghi thức nhỏ nhất cũng có thể làm một ngày trở nên khác đi. Một mùi hương quen. Một ánh nến lay động. Một khoảnh khắc chỉ của riêng bạn.",
    "Vì vậy chúng tôi gửi chút tâm huyết vào từng hũ nến: sáp đậu nành tự nhiên, mùi hương được chọn kỹ và những chiếc hũ đáng để giữ lại.",
  ],
  cta: { label: "Thêm một chút về chúng tôi", href: "#story" },
  photo: { src: "/images/story.jpg", alt: "Hũ nến gốm đen với nắp đồng và vài hạt bạch đậu khấu trên gờ đá", width: 1200, height: 896 } satisfies Photo,
};

// Cách đốt nến: mô tả có cụm khách hay tìm (đốt nến thơm, mùi thơm, cháy bao lâu) — BO › Giao diện web sửa được, để trống thì dùng chữ này
export const care = {
  title: ["Nghệ thuật", "đốt nến"],
  link: { label: "Mẹo nhỏ. Ánh nến bền lâu.", href: "#care" },
  steps: [
    { title: "Cắt tỉa bấc", text: "Trước mỗi lần đốt nến thơm, cắt bấc còn khoảng 0,5 cm để ngọn lửa êm, ít khói đen và mùi hương lan đều hơn." },
    { title: "Để nến cháy đủ lâu", text: "Lần đốt đầu tiên, để nến cháy tới khi sáp tan đều sát thành hũ (thường 2–3 giờ) — nến không bị lõm giữa, cháy lâu và giữ mùi thơm tới cuối." },
    { title: "Giữ lại chiếc hũ", text: "Khi nến thơm đã cháy hết, rửa phần sáp còn lại bằng nước ấm và cho chiếc hũ một cuộc đời thứ hai: ly, chậu cây nhỏ hay hũ đựng đồ." },
  ],
  photo: { src: "/images/care.jpg", alt: "Hũ nến và cành ô liu trong hốc tường đá ngập nắng", width: 928, height: 1152 } satisfies Photo,
};

export const reminder = {
  eyebrow: "Một lời nhắn nhỏ",
  quote: ["“Không phải khoảnh khắc nào cũng cần nhiều hơn.", "Có những lúc chỉ cần một chút ấm áp.”"],
  signature: "Theo cách của 2510 Candle",
};

// Khối "Gửi lời nhắn" cuối trang chủ (sections/contact.tsx): khách để lại tên, SĐT, nội dung → BO › Liên hệ
export const contact = {
  title: ["Gửi", "lời nhắn"],
  heading: "Cần tư vấn chọn nến hay đặt quà?",
  text: "Để lại lời nhắn, chúng tôi sẽ nhắn Zalo hoặc gọi lại cho bạn trong ngày.",
  fields: { name: "Họ và tên", phone: "Số điện thoại (Zalo)", email: "Email (không bắt buộc)", message: "Bạn cần chúng tôi giúp gì?" },
  submit: "Gửi lời nhắn",
  errors: { name: "Vui lòng nhập họ tên.", phone: "Số điện thoại không đúng.", email: "Email không đúng.", message: "Vui lòng nhập nội dung." },
  note: "Thông tin chỉ dùng để liên lạc lại với bạn.",
  sending: "Đang gửi…",
  // Gửi xong: form được thay bằng lời cảm ơn (sections/contact-form.tsx)
  thanks: {
    eyebrow: "Đã gửi lời nhắn",
    title: (name: string) => `Cảm ơn ${name}!`,
    text: (phone: string) => `Chúng tôi đã nhận được lời nhắn và sẽ nhắn Zalo hoặc gọi lại qua số ${phone} trong ngày.`,
    again: "Gửi lời nhắn khác",
  },
  failed: "Chưa gửi được, bạn thử lại sau ít phút nhé.",
  photo: { src: "/images/newsletter.jpg", alt: "Bàn tay đặt cạnh hũ nến đang cháy trên khối đá travertine", width: 928, height: 1152 } satisfies Photo,
};

export const footer = {
  tagline: "Nến chăm chút. Nghi thức ấm áp.",
  columns: [
    {
      title: "Khám phá",
      links: [
        { label: "Tất cả nến", href: "/products" },
        { label: "Mùi hương", href: "/mui-huong" },
        { label: "Cẩm nang", href: "/cam-nang" },
        { label: "Câu chuyện", href: "/#story" },
        { label: "Cách đốt nến", href: "/#care" },
      ],
    },
    {
      title: "Hỗ trợ",
      links: [{ label: "Liên hệ", href: "/#contact" }],
    },
  ] satisfies { title: string; links: Link[] }[],
  // Cột mạng xã hội: lấy từ BO › Cài đặt › Mạng xã hội (GET /shop/contact), chưa có mạng nào thì ẩn cột
  follow: "Theo dõi",
  legal: [
    { label: "Chính sách bảo mật", href: "#" },
    { label: "Điều khoản", href: "#" },
  ] satisfies Link[],
  photo: { src: "/images/footer.jpg", alt: "Hũ nến và nắp đồng trên bậc đá travertine ngập nắng, bóng lá ô liu", width: 1200, height: 896 } satisfies Photo,
};

// Trang Sản phẩm (/products) — dữ liệu sản phẩm lấy từ BE
export const productsPage = {
  // H1 của trang (dòng nhỏ trên chữ lớn) — có cụm khách hay tìm; chữ lớn "Sản phẩm" chỉ để trang trí
  eyebrow: "Nến thơm thủ công · Bộ sưu tập 2510",
  title: "Sản phẩm",
  // Đoạn giới thiệu cuối trang (SEO): nến thơm thủ công, nguyên liệu, dùng ở đâu, quà tặng, cách đặt
  about: {
    title: "Nến thơm thủ công 2510 Candle",
    text: [
      "Mỗi hũ nến thơm của 2510 Candle được đổ tay theo đơn, từ sáp tự nhiên và tinh dầu, hoàn thành trong 2–3 ngày. Bạn chọn mùi hương theo khoảnh khắc: hương hoa nhẹ nhàng cho phòng ngủ, hương gỗ ấm cho phòng khách, hương trái cây tươi mát cho góc làm việc.",
      "Nến thơm handmade cũng là món quà tặng ý nghĩa cho sinh nhật, ngày lễ hay dịp cảm ơn — mỗi hũ đều có thể đặt riêng mùi và kiểu dáng. Nhắn cho xưởng qua Zalo hoặc Messenger để được tư vấn và đặt nến.",
    ],
  },
  text: "Mỗi hũ nến được đổ tay theo đơn của bạn và hoàn thành trong 2–3 ngày. Chọn mùi hương hợp với khoảnh khắc của bạn.",
  all: "Tất cả",
  allConcepts: "Mọi dịp",
  subcategories: "Danh mục con",
  soon: "Sắp mở",
  byConcept: "Theo dịp",
  sort: { label: "Sắp xếp", featured: "Nổi bật", priceAsc: "Giá thấp đến cao", priceDesc: "Giá cao đến thấp" },
  count: (n: number) => `${n} mẫu nến`,
  range: (from: number, to: number, n: number) => `${from}–${to} / ${n} mẫu nến`,
  // 12 chia hết cho 3 cột (máy tính) và 2 cột (điện thoại) — hàng cuối không bao giờ lẻ
  pageSize: 12,
  pagination: { label: "Phân trang", prev: "Trước", next: "Sau", page: (n: number) => `Trang ${n}` },
  empty: "Chưa có mẫu nến nào trong mục này.",
  results: (q: string) => `Kết quả cho “${q}”`,
  clear: "Xóa tìm kiếm",
  error: "Chưa tải được sản phẩm — máy chủ có thể đang khởi động. Bạn thử tải lại sau ít phút nhé.",
  retry: "Tải lại",
  badgeNew: "Mới",
  // Nút trên thẻ sản phẩm: mở chat Zalo theo SĐT người gửi ở BO › Cài đặt (GET /api/shop/contact); chưa có SĐT thì ẩn nút
  contact: { label: "Liên hệ đặt nến", aria: (name: string) => `Liên hệ đặt nến ${name} qua Zalo (mở cửa sổ mới)` },
  burn: (h: number) => `cháy khoảng ${h} giờ`,
};

// Trang chi tiết sản phẩm (/products/<slug>)
export const productDetail = {
  home: "Trang chủ",
  products: "Sản phẩm",
  concepts: "Thuộc dịp",
  specs: { scent: "Mùi hương", dimensions: "Kích thước", weight: "Trọng lượng", wax: "Loại sáp", burn: "Thời gian cháy" },
  weight: (g: number) => `${g.toLocaleString("vi-VN")} g`,
  burn: (h: number) => `Khoảng ${h} giờ`,
  madeToOrder: "Đổ tay theo đơn của bạn · Hoàn thành trong 2–3 ngày",
  saleUntil: (names: string[], date: string) => `Bán theo dịp ${names.join(", ")} đến hết ${date}`,
  noContact: "Liên hệ shop để đặt mẫu này.",
  back: "Xem tất cả sản phẩm",
  care: "Để nến cháy đẹp",
  gallery: (n: number, total: number) => `Ảnh ${n} / ${total}`,
  suggest: { eyebrow: "Gợi ý cho bạn", title: "Có thể bạn cũng thích", more: "Xem tất cả nến" },
  notFound: { title: "Không tìm thấy mẫu nến", text: "Mẫu nến này không còn bán hoặc đường dẫn chưa đúng.", back: "Xem các mẫu đang có" },
};

// Concept (dịp lễ) đang chọn chưa có mẫu: đếm ngược tới ngày mở bán / báo chưa có mẫu
export const conceptEmpty = {
  upcomingEyebrow: "Sắp mở bán",
  upcomingTitle: (name: string) => `Bộ sưu tập ${name} sẽ mở bán sau`,
  units: ["Ngày", "Giờ", "Phút", "Giây"],
  opensOn: (start: string, end: string | null) => (end ? `Mở bán từ ${start} đến hết ${end}` : `Mở bán từ ${start}`),
  preorderHint: "Muốn đặt trước? Nhắn cho shop qua Zalo.",
  emptyEyebrow: "Chưa có mẫu",
  emptyTitle: (name: string) => `Dịp ${name} chưa có mẫu nến nào`,
  emptyText: "Các mẫu nến cho dịp này đang được chuẩn bị. Bạn quay lại sau ít hôm, hoặc nhắn shop để được tư vấn đổ nến riêng theo ý bạn.",
  customHint: "Shop nhận đổ nến riêng theo dịp — nhắn qua Zalo để được tư vấn.",
};
