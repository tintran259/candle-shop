# Web bán hàng `fe`

Trang chủ dựng theo Figma **"Ember & Earth — Luxury candle atelier"** ([file](https://www.figma.com/design/lIIOeOxyYe1yCN25kWrXSU/Untitled?node-id=0-1), khung `2:2`, rộng 1440). Next.js 16 + Tailwind 4 + GSAP 3.15 (ScrollTrigger, SplitText). Có **trang chủ** và **trang Sản phẩm** (`/products`, dữ liệu thật từ BE). Trang chủ: bố cục theo design, **chữ tiếng Việt, thương hiệu 2510 Candle**; thanh thông báo, logo, hero và khối "Xưởng nến" (chữ + mẫu chọn ở BO) đọc từ BE ([Giao diện web](#giao-diện-web-từ-bo)), phần còn lại là nội dung tĩnh.

```bash
cd fe && pnpm install
pnpm dev            # http://localhost:3000
pnpm typecheck && pnpm lint && pnpm build
```

Biến môi trường (`fe/.env.local`, mẫu ở `fe/.env.example`): `API_URL` — địa chỉ API của BE mà máy chủ Next gọi, mặc định `http://localhost:4000/api`; trên Render đặt `https://candle2510-be.onrender.com/api`.

**Dữ liệu giả để thử giao diện:** đặt `SHOP_MOCK=1` trong `fe/.env.local` → trang Sản phẩm dùng 20 mẫu nến giả (`src/lib/shop-mock.ts`: 4 danh mục, 3 concept Noel (đang trong mùa) / Tết / Valentine (sắp tới — mẫu chỉ thuộc 2 dịp này bị ẩn như BE, còn 15 mẫu; chọn vào thấy đếm ngược), Quà tặng (không đặt ngày, chưa có mẫu), có mẫu thuộc 2 concept, có giá giảm, nhãn Mới, nổi bật, ảnh thứ hai khi rê chuột; ảnh lấy từ `public/images`), không gọi BE, không đụng DB. Bỏ dòng đó (rồi chạy lại `pnpm dev`) để đọc BE thật. Không bật biến này trên Render.

## Giao diện web từ BO

Chủ shop sửa ở BO › Cài đặt › Giao diện web ([pages/site-theme.md](./pages/site-theme.md)); web đọc `GET /api/shop/home` ([api.md](./api.md#get-shophome)) qua `src/lib/home.ts`:

- `getHome()` — gọi BE một lần mỗi lượt dựng (`react` `cache`), lưu đệm 60 giây; trang chủ `export const revalidate = 60` (ISR). BE lỗi → `null`.
- **Giao diện web làm mới ngay:** `fetch` `/shop/home` gắn tag riêng `site-theme` (`SITE_THEME_TAG` trong `lib/home.ts`). Đăng / gỡ / xóa giao diện ở BO thì BE gọi `POST /api/revalidate?tag=site-theme` (`src/app/api/revalidate/route.ts`: chỉ nhận tag trong danh sách, header `x-revalidate-secret` = `REVALIDATE_SECRET`; chưa đặt mã thì chỉ nhận khi không phải production) → `revalidateTag('site-theme', { expire: 0 })`, lượt xem kế tiếp lấy bản mới — không cần xóa cache. 60 giây vẫn giữ cho việc tự đổi giao diện theo mùa lúc nửa đêm. Trang chủ build lúc BE không chạy thì chưa gắn tag — có tác dụng từ lần làm mới 60 giây đầu tiên.
- `getChrome()` — thanh thông báo (tắt ở BO thì ẩn) + logo sáng / tối cho **mọi trang** (`SiteShell` là server component async, truyền xuống `SiteHeader`, `SiteFooter`). Logo tải lên hiện bằng `BrandLogo` (`components/ui/primitives.tsx`); không có thì logo mặt nạ cũ tô theo màu chữ.
- `heroContent()` — BO đổi được **tiêu đề, đoạn giới thiệu, chữ trên nút**; trống thì lấy `hero` trong `content/home.ts`. Ảnh / video nền, điểm lấy nét, nhãn nhỏ, câu lớn ở BO là của hero trước 26/12/2026, web không dùng nữa.
- `components/effects/` — hiệu ứng dịp lễ trên hero (`theme.effect`, `effectKind()` trong `lib/blocks.ts`): `hero-effect.tsx` (nút tròn cho khách tắt / bật, nhớ ở `localStorage`), `particles.tsx` + `sprites.ts` (canvas: tuyết / hoa mai, đào / hoa anh đào + mai + lì xì / tim), `snow-drift.tsx` (lớp tuyết đọng). Xem [pages/site-theme.md#hiệu-ứng-dịp-lễ](pages/site-theme.md#hiệu-ứng-dịp-lễ).
- `lib/blocks.ts` — `storyContent()`, `careContent()`, `contactContent()`, `footerContent()`: chữ / ảnh các khối từ `theme.story / care / contact / footer`, trống thì `content/home.ts`; `hidden` thì trang chủ không render khối đó. Chân trang nhận qua `getChrome().footer`.
- `collectionText()` — chữ khối "Xưởng nến" (tên khối, câu dẫn, ghi chú, nhãn) từ `theme.collection`, trống thì `content/home.ts`.
- `featuredCards()` — mẫu BE trả (mẫu chọn ở BO trước, BE đã xếp sẵn, tối đa 12; chọn ít hơn 3 thì BE bù mẫu nổi bật rồi mẫu khác cho đủ 3 nếu có): 1–2 thẻ canh giữa, mỗi thẻ rộng một cột; 3 thẻ là lưới, **hơn 3 là băng chuyền tự cuộn vô hạn** (`sections/collection.tsx`: danh sách nhân đôi, `animate-marquee` trong `globals.css` trượt nửa chiều dài, 7 giây mỗi thẻ; nằm ngoài `Container` nên tràn hết bề ngang màn hình, kể cả màn rộng hơn 1440px; rê chuột / focus thì dừng; bản sao `inert` + `aria-hidden`; giảm chuyển động thì hàng vuốt ngang, bỏ bản sao). Thẻ: `sections/collection-card.tsx` (tên, danh mục, giá, mùi hương, kích thước · giờ cháy; bấm mở trang chi tiết; ảnh data URL bỏ → khung logo).
  **Không có thẻ mẫu giả** (03/12/2026 bỏ 3 thẻ có sẵn — giá bịa, ảnh còn chữ thương hiệu khác). Shop chưa có mẫu nào đang bán (BE trả `featured: []`) → `ShopEmpty` (`components/products/shop-empty.tsx`, chữ `shopEmpty` trong `content/home.ts`): "Sắp lên kệ — Mẫu nến mới đang được cập nhật", lời mời nhắn shop + nút **Liên hệ đặt nến** (Zalo, như thẻ sản phẩm; chưa có SĐT ở Cài đặt thì nút "Gửi lời nhắn" tới `/#contact`) + "Đổ tay theo đơn · Hoàn thành trong 2–3 ngày"; ẩn nhãn bộ sưu tập và link "Xem tất cả nến". BE lỗi (`featuredCards()` trả `null`) → không thẻ, chỉ còn link "Xem tất cả nến".

`SHOP_MOCK=1`: `mockHome` trong `lib/shop-mock.ts` (thanh thông báo "Dữ liệu giả…", 3 mẫu giả đầu tiên).

## Trang Sản phẩm (`/products`)

Menu **Sản phẩm**, "Xem tất cả nến" và "Tất cả nến" ở chân trang dẫn tới đây. Dữ liệu: `GET /api/shop/products` ([api.md](./api.md#web-bán-hàng)) — sản phẩm trưng bày **Đang bán** ở BO, thuộc danh mục không ẩn.

- **Bộ lọc trên URL** (`components/products/use-list-params.ts`): `?q=` (tìm kiếm), `?concept=`, `?category=`, `?sort=gia-tang|gia-giam`, `?page=` — chỉ ghi giá trị khác mặc định, giá trị lạ (concept / danh mục không còn, trang âm…) về mặc định. Đổi bộ lọc dùng `history.replaceState` (Next đồng bộ với `useSearchParams`, không tải lại trang, không thêm mục lịch sử): tải lại / gửi link / mở chi tiết rồi Quay lại vẫn đúng bộ lọc và trang. Đổi dịp → danh mục về Tất cả; đổi bộ lọc / sắp xếp → về trang 1.
- Dựng ở máy chủ Next mỗi lượt xem (`await connection()` trong `src/app/products/page.tsx`) nên HTML có sẵn đúng thẻ của bộ lọc trên URL; dữ liệu BE lưu đệm 60 giây (`lib/shop.ts`): sửa sản phẩm ở BO thì web đổi sau tối đa 1 phút (chỉ giao diện web có lệnh làm mới ngay). BE lỗi / đang khởi động thì hiện thông báo + nút Tải lại, lần sau tự thử lại.
- **Hàng lọc Concept** (dịp lễ: Mọi dịp · Noel · Tết…, nút viền; nút đang chọn nền rượu vang) phía trên — chỉ hiện khi BE có concept đang trong mùa (BO › [Concept](./pages/concepts.md); mẫu ngoài mùa BE không trả nên tự ẩn khỏi web — xem [thời gian](./pages/concepts.md#thời-gian)); `?concept=<id>` mở sẵn. Đổi concept thì danh mục về Tất cả, số đếm danh mục tính trong concept đang chọn. Concept chưa có mẫu (`components/products/concept-empty.tsx`): chưa tới ngày bắt đầu → nút ghi "· Sắp mở", chọn vào hiện **đếm ngược** tới 00:00 giờ VN ngày mở bán + nút Liên hệ đặt trước (hết giờ tự tải lại); đang trong mùa nhưng chưa gắn mẫu → "Dịp … chưa có mẫu nến nào" + nút Liên hệ. Hàng danh mục / sắp xếp ẩn trong hai trường hợp này. Dưới là thanh danh mục (Tất cả + từng danh mục **cha**, kèm số mẫu gồm cả danh mục con; điện thoại vuốt ngang; tab đang chọn có gạch chân rượu vang; chọn danh mục cha có con thì ngay dưới hiện hàng danh mục con (`components/products/subcategory-nav.tsx`: nhãn tên cha + "Tất cả (3) · <các con> (n)" chữ thường 13px, mục đang chọn màu rượu vang gạch chân; điện thoại nằm trên ô Sắp xếp) — `?category=<mã con>` mở sẵn cha + con, xem [Danh mục con](./pages/categories.md#danh-mục-con)), sắp xếp Nổi bật (thứ tự BE trả) / giá thấp → cao / cao → thấp — ô chọn tự dựng (`components/products/sort-select.tsx`, thay `<select>` vì danh sách của `<select>` do trình duyệt vẽ không đổi kiểu được), dùng được bằng bàn phím theo mẫu combobox (↑ ↓, Enter, Esc) — giá giảm tính theo `salePrice`. Đổi lựa chọn thì thẻ hiện lại so le (GSAP).
- **Phân trang** (`components/products/pagination.tsx`): tối đa **12 mẫu / trang** (`productsPage.pageSize` trong `content/home.ts`; 12 chia hết cho 3 cột máy tính và 2 cột điện thoại nên hàng cuối không lẻ), ← Trước · số trang · Sau →; nhiều trang thì rút gọn bằng "…" (giữ trang đầu, trang cuối, hai trang quanh trang đang xem). Chuyển trang thì cuộn lên đầu danh sách; đổi danh mục / sắp xếp thì về trang 1. Dòng đếm hiện "13–23 / 23 mẫu nến". Trang đang xem chưa ghi lên URL (tải lại trang về trang 1).
- Thẻ (`components/products/product-card.tsx`): ảnh vuông (Cloudinary tự cắt vuông + đổi định dạng; rê chuột phóng nhẹ, có ảnh thứ hai thì chuyển sang), nhãn **Mới** / **−x%**, danh mục, tên, giá (giá giảm màu rượu vang + giá gốc gạch), nốt hương, kích thước · giờ cháy, nút **Liên hệ đặt nến** mở chat Zalo của shop (tab mới). Ảnh lỗi / chưa có ảnh thì hiện logo nhạt. Thẻ là cột co giãn cao bằng thẻ cao nhất cùng hàng, nút luôn ở đáy (cách chữ tối thiểu 20px) → mô tả dài / ngắn thì nút các thẻ vẫn thẳng hàng. **Số Zalo:** lấy SĐT người gửi ở **BO › Cài đặt › Người gửi** qua `GET /api/shop/contact` (làm mới mỗi 60 giây); chuẩn hóa `0901 234 567` / `+84 901…` → `zalo.me/0901234567` (`zaloUrl` trong `lib/shop.ts`). Chưa có SĐT hoặc không gọi được BE thì ẩn nút. Chế độ dữ liệu giả dùng số giả `0901 234 567`.
- **Ảnh data URL** (BO chưa cấu hình Cloudinary — ảnh lưu thẳng trong DB, mỗi ảnh có thể vài trăm KB – vài MB): bỏ khỏi dữ liệu danh sách, `/api/products` (hộp tìm kiếm) và gợi ý (`listable` / `withoutDataImages` trong `lib/shop.ts`) — thẻ hiện logo nhạt; trang chi tiết vẫn hiện. Cách triệt để: điền `CLOUDINARY_*` ở BE.
- **Shop chưa có mẫu nào đang bán** (không tìm kiếm, không chọn concept): ẩn thanh danh mục / sắp xếp, hiện `ShopEmpty` như trang chủ (H2 "Mẫu nến mới đang được cập nhật" + nút liên hệ) thay câu "không có mẫu".
- Bấm ảnh / tên thẻ mở trang chi tiết (liên kết ở tên phủ cả thẻ; nút Liên hệ nằm trên lớp đó nên vẫn bấm riêng). `?category=<id>` mở sẵn một danh mục (breadcrumb, "Xem tất cả nến" ở trang chi tiết).

## Trang chi tiết (`/products/<slug>`)

`src/app/products/[slug]/page.tsx` — tìm theo `slug` trong `GET /api/shop/products` (cùng lưu đệm 60 giây, BE không cần API riêng). Mẫu không còn bán / sai slug → trang 404 (`src/app/not-found.tsx`, cùng khung trang).

- Breadcrumb: Trang chủ / Sản phẩm / <danh mục> / <tên> (danh mục con: … / <cha> / <con> / <tên>; dòng nhỏ trên tên "Cha · Con"). Dưới giá: nhãn các concept của mẫu (bấm → trang Sản phẩm lọc theo concept). Mọi concept của mẫu đều có ngày kết thúc thì trên nút Liên hệ ghi "Bán theo dịp Noel đến hết 26/12/2026" (`saleEndsOn` trong `lib/shop.ts`).
- Bộ ảnh (`components/products/product-gallery.tsx`): ảnh lớn vuông + hàng ảnh nhỏ (từ 2 ảnh, tối đa 8); bấm hoặc ← → đổi ảnh, ảnh lớn mờ dần sang ảnh mới. Nhãn Mới / −x%.
- Cột thông tin (máy tính: đứng yên khi cuộn cạnh ảnh): danh mục, tên, giá (giá giảm + giá gốc gạch), mô tả (`components/products/product-description.tsx`: dòng trống = đoạn mới, xuống dòng một lần giữ nguyên dòng, dòng bắt đầu bằng `•` `-` `*` `–` thành danh sách chấm rượu vang sát nhau, "Nhãn: nội dung" trong danh sách thì nhãn chữ đậm màu hơn), bảng thông số (mùi hương = Nốt hương, kích thước, trọng lượng "200 g", loại sáp, thời gian cháy — trường trống thì ẩn dòng; trọng lượng cũng vào JSON-LD `weight` đơn vị GRM), "Đổ tay theo đơn · 2–3 ngày", nút **Liên hệ đặt nến** nền rượu vang (`components/products/contact-button.tsx`, dùng chung với thẻ; chưa có SĐT ở Cài đặt thì hiện "Liên hệ shop để đặt mẫu này."), mẹo đốt nến (3 bước như trang chủ).
- **Gợi ý cho bạn** (`suggestProducts` trong `lib/shop.ts`): 4 mẫu, điểm = 2 × số concept chung + 1 nếu cùng danh mục; cùng điểm giữ thứ tự BE (nổi bật trước). Lưới 2 cột (điện thoại) / 4 cột, dùng lại thẻ sản phẩm.
- SEO (`lib/product-seo.ts`): tiêu đề, mô tả (≤ 160 ký tự, cắt ở ranh giới từ), canonical, Open Graph + thẻ X ảnh lớn (ảnh https đầu tiên của mẫu, thu về 1200px; chưa có thì ảnh mặc định) và dữ liệu có cấu trúc schema.org `Product` (url, sku, brand, giá VND, `MadeToOrder`, `NewCondition`) + `BreadcrumbList` (Trang chủ › Sản phẩm › danh mục › mẫu).
- Hộp tìm kiếm: chọn một mẫu → trang chi tiết của mẫu đó.

## Màn chờ khi tải

Trang lấy dữ liệu từ BE (Sản phẩm, chi tiết mẫu, Cẩm nang, bài viết) có `loading.tsx` riêng — Next hiện ngay khi bấm link / mở trang thay vì trang trắng: thanh điều hướng tĩnh (logo + menu, vẫn bấm được) + khối xương nhấp nháy theo bố cục trang (`components/loading/page-loading.tsx`: `LoadingShell`, `Bone`, `HeadBones`, `PageBones`). `app/loading.tsx` là màn chờ chung (trang chủ). Chờ quá 4 giây (BE trên Render đang thức dậy) thì hiện thẻ "Máy chủ đang khởi động…" ở đáy màn hình — chỉ dùng CSS (`.slow-notice` trong `globals.css`), vì màn chờ có thể hiện trước khi JS chạy xong. Màn chờ không dùng `data-reveal` / `data-intro` (CSS ẩn sẵn chờ hiệu ứng) và không gọi BE.

## Cẩm nang (`/cam-nang`)

Danh sách bài + trang bài, dữ liệu `GET /api/shop/posts` (`lib/posts.ts`, tag `posts`, lưu đệm 60 giây — BO đăng / sửa bài thì BE báo làm mới ngay). Nội dung Markdown rút gọn vẽ bằng `lib/markdown.ts` + `components/blog/post-body.tsx`; SEO ở `lib/post-seo.ts` (BlogPosting + BreadcrumbList); chữ cố định ở `content/blog.ts`. `sitemap.xml` có `/cam-nang` + từng bài; trang chủ ghi `https://…/` (có `/` cuối, khớp canonical). Chi tiết: [pages/blog.md](pages/blog.md).

## Mùi hương (`/mui-huong`)

Danh sách mùi (lọc nhóm `?nhom=`) + trang từng mùi, dữ liệu `GET /api/shop/scents` (`lib/scents.ts`, tag `scents`, lưu đệm 60 giây — BO sửa thì BE báo làm mới ngay). Trang mùi liệt kê mẫu đang bán dùng tinh dầu của mùi; trang sản phẩm có dòng "Về mùi hương" dẫn sang. SEO ở `lib/scent-seo.ts`; chữ cố định `content/scents.ts`. `sitemap.xml` có `/mui-huong` + từng mùi. Chi tiết: [pages/scents.md](pages/scents.md).

## Tìm kiếm

- Thanh điều hướng: Sản phẩm · *[concept đang mùa, vd Noel]* · Mùi hương (`/mui-huong`) · Lời chúc (`/loi-chuc`, [pages/greetings.md](pages/greetings.md)) · Cẩm nang (`/cam-nang`) · Liên hệ (`/#contact`) — xem [pages/blog.md](pages/blog.md#trên-web); Câu chuyện, Cách đốt nến ở chân trang. Bên phải nút **Tìm kiếm** (kính lúp; điện thoại: nút kính lúp cạnh Menu, và mục "Tìm kiếm" trong menu). Phím tắt **Ctrl / ⌘ + K** ở mọi trang. Đã bỏ Tài khoản, Giỏ hàng.
- Hộp tìm kiếm (`components/search/search-dialog.tsx`, gắn vào `<body>` bằng portal): nền tối mờ, khung nền kem trượt xuống, ô nhập chữ lớn. Chưa gõ: gợi ý 4 mẫu đầu (nổi bật trước); shop chưa có mẫu nào thì ghi "Mẫu nến đang được cập nhật" thay chữ "Gợi ý". Gõ: tối đa 6 kết quả ngay (ảnh, tên, danh mục · nốt hương, giá) + "Xem tất cả N kết quả".
- Khớp (`lib/search.ts`): không phân biệt hoa / thường và dấu, mọi từ gõ phải khớp **đầu một từ** trong tên / nốt hương / mô tả / loại sáp / danh mục (kể cả tên danh mục cha) / concept ("noel" ra các mẫu Noel) ("hong" khớp "Hồng", không khớp "phong"); khớp tên xếp trước.
- Bàn phím: ↑ ↓ chọn, Enter mở kết quả đang chọn (chưa chọn thì xem tất cả), Esc đóng và trả focus về nút đã mở, Tab không thoát khỏi hộp.
- Dữ liệu: `/api/products` của chính web (`src/app/api/products/route.ts`) — máy chủ Next lấy từ BE, cùng lưu đệm 60 giây với trang Sản phẩm; tải một lần khi mở hộp lần đầu.
- Kết quả đầy đủ: `/products?q=<từ khóa>` — trang Sản phẩm lọc theo từ khóa, hiện "Kết quả cho “…”" + "Xóa tìm kiếm"; số đếm danh mục theo kết quả, ẩn danh mục không có kết quả. Chọn một mẫu trong hộp → `/products?q=<tên mẫu>` (chưa có trang chi tiết).
- Hiệu ứng lặp lại theo thao tác (dòng kết quả, lưới sản phẩm, menu điện thoại) dùng `gsap.fromTo` có đích cố định: `gsap.from` chạy chồng khi gõ / bấm nhanh sẽ lấy trạng thái đang mờ dở làm đích, phần tử bị kẹt mờ.

Khung chung mọi trang: `components/site-shell.tsx` (bỏ qua tới nội dung, thanh điều hướng, chân trang, nút Liên hệ nổi + nút về đầu trang, hiệu ứng cuộn). `overHero` (trang chủ): thanh điều hướng trong suốt trên hero; trang khác luôn nền trắng. Mục đang xem có gạch chân. Liên kết sang mục trang chủ dùng `/#story`, `/#care` để bấm được từ trang khác.

## Bóc tách design

| Figma | Khối | Thành phần | File |
|---|---|---|---|
| (không theo Figma, 26/12/2026) | Thông báo + điều hướng | Dải tối 28px + thanh 76px. Đầu trang chủ: trong suốt, chữ chìm theo hero tới khi thắp nến, nội dung trải tối đa 1680px. Bấm logo khi đang ở trang chủ thì cuộn mượt về đầu, thấy trọn hero (`lib/scroll-top.ts`). Cuộn quá 24px (hoặc trang khác, hoặc mở menu): nền trắng hết bề ngang, logo + chữ đỏ bằm, nội dung trượt vào khung 1440px; dải thông báo thu lại; thanh luôn đi theo, không ẩn. Dưới 1024px: hamburger hai nét | `components/site-header.tsx`, `site-header.module.css` |
| (không theo Figma, 26/12/2026) | Hero | Hũ nến trên lụa đỏ bằm, bản thiết kế ở `design/`. Xem [Hero hũ nến](#hero-hũ-nến) | `sections/hero.tsx`, `sections/hero-scene.tsx`, `lib/flame.ts` |
| `2:6` | Cam kết | 4 nhãn in hoa canh giữa, vạch dọc giữa các nhãn (điện thoại: lưới 2×2) | `sections/promises.tsx` |
| `2:7` | Bộ sưu tập | "ATELIER" 90px, câu dẫn + ghi chú canh phải, nhãn bộ sưu tập, 3 thẻ nến (ảnh 416×420, nhóm hương, tên + giá, nốt hương, dung tích), "Explore all candles ↗" | `sections/collection.tsx` |
| `2:8` | Câu chuyện | Nhãn + "CRAFTING ATMOSPHERE" + ảnh 760×510 (trái); "OUR ESSENCE" 82px, tiêu đề phụ, 2 đoạn văn, liên kết (phải); đường kẻ khép | `sections/story.tsx` |
| `2:9` | Cách đốt nến | "The art of a good burn" 76px, liên kết nhỏ, 3 bước đánh số 01–03 ngăn bằng đường kẻ; ảnh hốc đá 512×506 | `sections/care.tsx` |
| `2:10` | Lời nhắn | Nhãn, trích dẫn 49px màu rượu vang canh giữa, chữ ký | `sections/reminder.tsx` |
| `2:11` | Gửi lời nhắn (thay khối Nhận tin của Figma) | Ảnh 590×600 (trái); "Gửi lời nhắn" 86px, câu dẫn, mô tả, form liên hệ ô gạch chân (họ tên, SĐT, email, nội dung) + nút "Gửi lời nhắn ↗" | `sections/contact.tsx`, `contact-form.tsx` |
| `2:12` | Chân trang | Tên thương hiệu 48px, khẩu hiệu, 3 cột liên kết (Explore / Here to help / Stay a little), ảnh 512×338, đường kẻ, bản quyền + Privacy / Terms / USD. Cột "Theo dõi" lấy mạng xã hội đang bật ở BO › Cài đặt (`GET /shop/contact`, `SiteShell` truyền vào), mở tab mới; chưa có thì ẩn cột | `components/site-footer.tsx` |

Thêm ngoài Figma: **nút Liên hệ nổi** (`components/contact-fab.tsx`, 02/12/2026) — góc dưới phải mọi trang, luôn hiện (vị trí dễ chạm nhất trên điện thoại); bấm bung menu lên trên: **Messenger** (`messengerUrl()` ở `lib/shop.ts`: link Facebook ở BO › Cài đặt › Mạng xã hội → `m.me/<trang>`, `profile.php?id=` → `m.me/<id>`); máy tính (chuột) đổi sang `facebook.com/messages/t/<trang>` (`messengerWebUrl()`) vì `m.me` chuyển sang messenger.com mà khách thường chưa đăng nhập ở đó — điện thoại giữ `m.me` để mở ứng dụng; Messenger luôn cần khách đăng nhập Facebook và **Zalo** (`zaloUrl()` từ SĐT ở Cài đặt), mở tab mới; kênh chưa có thì ẩn, không kênh nào thì không có nút. Đóng: bấm lại nút, bấm ra ngoài, Esc (focus về nút). Menu mở thì ẩn tạm nút về đầu trang (`html[data-contact-open]`). Khung bao nút Liên hệ `pointer-events-none` (menu ẩn vẫn chiếm chỗ phía trên, từng đè làm nút về đầu trang bấm không được), chỉ nút và menu đang mở nhận bấm. **Nút về đầu trang** (`components/back-to-top.tsx`) nằm ngay trên nút Liên hệ (`raised`) — hiện khi cuộn qua một màn hình, vòng tròn chạy theo tiến độ cuộn, bấm thì cuộn mượt lên đầu và đưa focus về logo; liên kết **"Bỏ qua tới nội dung chính"** (Tab đầu tiên); menu điện thoại đóng bằng Esc, mở thì focus vào menu. **Menu điện thoại, máy tính bảng** (`site-header.tsx`, dưới 1024px): bảng trắng trượt từ trên xuống (CSS), nền tối phía sau, "Shop online HCMC" ở góc phải dưới; đóng bằng nút X, Esc, chạm ra ngoài hoặc chọn một mục; đang mở thì khóa cuộn, `main` và chân trang `inert`; giảm chuyển động thì hiện / ẩn ngay.

**Focus:** vòng focus chung (`:focus-visible`) nằm trong `@layer base` — viết ngoài layer thì đè mất class Tailwind (vd ô email `focus-visible:outline-none`, ô này báo focus bằng gạch chân đỏ). Ô email bị Chrome tự điền vẫn giữ nền kem. Liên kết nhỏ có vùng bấm nới bằng đệm dọc + lề âm (bố cục không đổi).

Dùng chung (`components/ui/primitives.tsx`): `Container` (rộng 1440, lề 64px / 40px máy tính bảng / 20px điện thoại), `ArrowLink` (chữ nhỏ + ↗), `Photo` (ảnh có hiệu ứng mở khung + trôi chậm).

**Khác Figma:** chữ tiếng Việt và thương hiệu 2510 Candle thay Ember & Earth (thanh thông báo dùng thông tin thật "đổ tay theo đơn, 2–3 ngày" thay câu miễn phí giao hàng $75; bỏ chọn tiền tệ USD); logo ở thanh điều hướng (sáng trên hero, đỏ bằm khi thanh nền trắng) và chân trang (màu đồng); hero và thanh điều hướng theo thiết kế riêng (26/12/2026). Bố cục trên điện thoại / máy tính bảng do code tự xếp (Figma chỉ có bản 1440).

## Hero hũ nến

Từ 26/12/2026. Hũ nến trong bóng tối; rê chuột (điện thoại: chạm) vào bấc thì nến cháy, nền, hũ, chữ cùng sáng lên, cháy tới khi tải lại trang.

- `hero.tsx` khung + đoạn giới thiệu + 2 nút ("Xem mẫu nến" → `#collection`; "Soạn lời nhắn đặt" → `#contact`, ẩn khi BO ẩn khối Gửi lời nhắn). `hero-scene.tsx` lụa, hũ, lửa, câu lớn, lời mời thắp, vùng bấm trên bấc. Trạng thái thắp là `data-lit` trên `#top`.
- **Câu lớn hai màu:** hai lớp chữ trùng nhau, lớp đỏ bằm chỉ hiện trong đường viền hũ (`clip-path` ở `.onJar`). Câu đặt ở BO dài hơn thì chữ tự thu nhỏ (`fit()`).
- **Lửa** `lib/flame.ts`: vẽ canvas, dừng khi cuộn khỏi hero; máy bật giảm chuyển động thì đứng yên.
- Cao đúng một màn hình (`100svh`, máy tính tối thiểu 640px). `--bar` là chỗ của thanh thông báo + điều hướng: đổi chiều cao thanh thì sửa theo. BO có bản xem trước riêng (`bo/src/components/site-theme/preview-hero.tsx`) — đổi hero hay thanh điều hướng thì sửa cả hai.
- **Ảnh ly** (31/12/2026, `hero/hu-nen-v2.webp`, 39 KB): ly thạch cao 80 × 70 mm của shop (miệng lượn sóng, vết búa, chữ "2510 Candle" khắc), dựng từ file 3D STL bằng three.js — trắng thạch cao ấm `#f3f0ea`, có vân + lỗ khí, tối trong vết lõm / chữ khắc, bóng tiếp xúc ở đáy; nhìn xuống 18° để còn thấy mặt sáp + bấc gỗ (13 mm, nhô 4 mm), chiều cao nén 12% cho dáng bè như ly thật; đáy ly ở cùng chỗ hũ cũ (rộng 680, cao 636 px trong khung 1536). Lửa (`.flame`) đặt đáy khung lên mép cháy của bấc; quầng sáng ấm (`.warmth`) chỉ phủ lòng ly (lửa không rọi thân ngoài — phủ xuống thì dải dưới miệng ly bị nhuộm cam, mất vân).
- **Đổi ảnh ly:** ảnh vuông 1536px đã tách nền, đặt tên file mới, rồi chỉnh đường viền `.onJar` và vị trí `.wick`, `.flame`, `.warmth`, `.hint` (tính theo % khung ảnh); bản xem trước BO: ảnh `bo/public/site-preview/`, `JAR_OUTLINE` (`bo/src/lib/site-theme/preview.ts`), vị trí lời mời trong `preview-hero.tsx`.
- Font của hero và thanh điều hướng: Noto Serif Display, Hanken Grotesk (`lib/fonts.ts`, gắn ở `app/layout.tsx`).

### Màu và chữ (`app/globals.css`)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `cream` | `#f5f2e9` | Nền trang |
| `wine` | `oklch(33% 0.122 20)` (≈ `#660b19`) | Đỏ bằm của hero: tiêu đề (class `display`), tên nến, liên kết, thanh điều hướng. Hero và thanh điều hướng đọc chung token này; BO chép ở `bo/src/lib/site-theme/preview.ts` |
| `ink` | `#312d28` | Câu phụ dưới tiêu đề, chữ đậm trong đoạn văn |
| `muted` | `#615e54` | Chữ thường, nhãn |
| `night` | `#282720` | Nút Về đầu trang, nền hộp tìm kiếm, báo chậm. Dải thông báo đổi sang `wine` (28/12/2026) cho liền thanh trạng thái điện thoại (`themeColor` / `theme_color` `#660b19`) và hero |
| `rule` / `divider` / `field` | `#bbb4a4` / `#c9c3b4` / `#9d9585` | Đường kẻ, vạch dọc, gạch chân ô email |
| `linen` / `sand` / `mist` | `#f5f2e9` / `#e2d7bd` / `#eee9de` | Chữ sáng trên hero |

Logo: `public/brand/logo-2510.png` (tách từ file gốc, nền trong suốt, 1600×374) dùng làm mặt nạ CSS — component `Logo`, màu theo class chữ (`text-linen`, `text-copper` `#876042` = màu gốc logo).

Font: **Cormorant Garamond** (tiêu đề, class `display`) và **Inter** (chữ thường), tải qua `next/font` (tự host, có bộ chữ tiếng Việt).

## Hiệu ứng (GSAP)

`components/motion-root.tsx` bọc cả trang; section là server component, chỉ gắn thuộc tính:

| Thuộc tính | Hiệu ứng | Dùng ở |
|---|---|---|
| `data-reveal="lines"` | Từng dòng trồi lên khỏi mặt nạ (SplitText) | OUR ESSENCE, The art of a good burn, STAY A LITTLE, tiêu đề phụ |
| `data-reveal="chars"` | Từng chữ cái trồi lên so le | ATELIER, tên thương hiệu ở chân trang |
| `data-reveal="words"` | Trích dẫn sáng dần từng chữ theo vị trí cuộn (scrub) | Lời nhắn |
| `data-reveal="fade"` | Trồi 28px + hiện dần, so le theo nhóm (`ScrollTrigger.batch`) | Nhãn, đoạn văn, thẻ, cột liên kết |
| `data-reveal="clip"` | Khung ảnh mở từ dưới lên, ảnh thu từ 1.25 về 1 | Mọi ảnh |
| `data-reveal="line"` / `"vline"` | Đường kẻ chạy ngang / vạch dọc mọc lên | Đường kẻ section, bước, cam kết |
| `data-parallax="6"` | Ảnh trôi chậm khi cuộn (ảnh lớn hơn khung 16%) | Mọi ảnh |

Riêng: hero (CSS, xem [Hero hũ nến](#hero-hũ-nến)), thanh điều hướng + menu điện thoại (CSS). Rê chuột (CSS): ảnh sản phẩm phóng nhẹ, tên nến có gạch chân chạy ra, mũi tên ↗ nhích.

- **Giảm chuyển động** (cài đặt hệ điều hành): không hiệu ứng, hiện hết ngay (`gsap.matchMedia`).
- **Mặt nạ không xén dấu tiếng Việt:** khung cắt của SplitText (`mask`) mặc định cao đúng line-height tiêu đề (1–1,07) → mất móc dấu hỏi / mũ trên chữ in hoa (XƯỞNG thành "XƯỚNG", SẢN PHẨM) và chân chữ g, y. Dòng / chữ tách có class `split-line` / `split-char` → khung `split-line-mask` / `split-char-mask` được nới 0,22em trên dưới (padding + margin âm, `globals.css`), chữ bắt đầu thấp hơn (`RISE` = 150% ở `lib/gsap.ts`) để không ló dấu trước khi trồi lên. Thêm SplitText mới có `mask` thì nhớ đặt `linesClass` / `charsClass` như vậy.
- **Không nháy:** script trong `<head>` gắn class `js`, CSS ẩn sẵn phần tử có hiệu ứng tới khi GSAP chạy; tự hiện sau 3 giây nếu script lỗi; không có JS thì hiện bình thường.

## Ảnh

Ảnh ở `fe/public/images/` (JPEG): `hero/hu-nen-v2.webp` + `hero/lua-do-v1.webp` (hero), `hero-2510-v2` (ảnh hero cũ, không còn dùng), 7 ảnh tải từ Figma (75–170 KB): `sunday-morning`, `golden-hour`, `into-the-woods`, `story`, `care`, `newsletter`, `footer`. Thay ảnh: **đặt tên file mới** rồi sửa đường dẫn trong `src/content/home.ts` — chép đè cùng tên thì trình duyệt vẫn hiện ảnh cũ tới 4 giờ (Next lưu đệm ảnh theo đường dẫn), giữ gần đúng tỉ lệ (ảnh cắt `object-cover`); chữ mô tả (`alt`) sửa trong `src/content/home.ts`. `next/image` tự đổi cỡ và định dạng khi chạy.

## Nội dung và chỗ chưa nối

Chữ, liên kết còn lại ở `src/content/home.ts` (cũng là giá trị dự phòng khi BO để trống / BE lỗi).

- **SEO / chia sẻ link:** `app/robots.ts` (`/robots.txt`, chặn `/api/`), `app/sitemap.ts` (`/sitemap.xml`: trang chủ, Sản phẩm, từng mẫu đang bán, Cẩm nang + từng bài; **dựng mỗi lượt đọc** bằng `await connection()` — bản ISR 1 giờ trước đây không được Vercel làm mới: 03/12/2026 vẫn còn bài đã xóa sau 22 giờ, header `Age` ~79 000 giây. Dữ liệu BE vẫn lưu đệm 60 giây nên Google đọc nhiều lần không làm BE chậm), `metadataBase` + ảnh chia sẻ mặc định ở `app/layout.tsx` (`public/brand/og-2510-kem.png` 1200×630, từ 28/12/2026: logo đỏ `#660b19` trên nền kem `#f5f2e9` như web, viền mảnh + slogan "Nến chăm chút. Nghi thức ấm áp." màu nâu đậm `#312d28` (Cormorant Garamond) — bản nền trắng chữ đỏ chói mắt nên bỏ, chỉ logo mang màu đỏ + "Nến thơm đổ tay theo đơn · 2–3 ngày" (Inter); dựng bằng HTML rồi chụp bằng Playwright. Đổi ảnh thì đặt tên file mới vì Zalo / Facebook lưu đệm theo đường dẫn — trang chủ, trang Sản phẩm, mẫu chưa có ảnh https; ảnh tĩnh, đổi logo / slogan ở BO không tự đổi ảnh này), `canonical` + Open Graph cho trang chủ (có `og:url`), trang Sản phẩm và từng mẫu. Trang nào khai báo `openGraph` riêng thì Next **thay hẳn** phần của layout (không gộp) — luôn trải `OG_BASE` (`type`, `locale`, `siteName`) + ảnh (`OG_IMAGE` khi không có ảnh riêng) từ `lib/site.ts`; thẻ X `summary_large_image` ở mọi trang. Địa chỉ gốc lấy từ biến **`SITE_URL`** (`lib/site.ts`, bắt buộc đặt khi deploy, trống = `http://localhost:3000`).
- **Tên thương hiệu trên Google:** trang chủ có schema.org `WebSite` (tên "2510 Candle", tên khác "2510candle", "2510 Candle Shop", "Nến thơm 2510" — Google dùng làm tên trang web trên kết quả) + `Organization` kiểu `OnlineStore` (`@id` `…/#organization`; logo `pwa/icon-512.png`, SĐT, địa chỉ xưởng + khoảng giá (`ADDRESS`, `PRICE_RANGE` — Google xếp shop vào "Cửa hàng" và gợi ý hai trường này; đổi địa chỉ thì sửa cả hồ sơ Google Maps), `sameAs` = các mạng xã hội ở BO › Cài đặt › Mạng xã hội, đã bỏ tham số theo dõi `utm_…` / mã chia sẻ — `cleanSocialUrl`) — `lib/site-seo.ts`. Người bán (`seller`) của sản phẩm và tác giả / nơi đăng bài Cẩm nang dùng `orgRef()` cùng `@id` → Google / AI hiểu là cùng một shop. Tên miền chính `https://www.2510candle.shop` (`2510candle.shop` chuyển 308 sang www). Google Search Console: xác minh bằng bản ghi TXT ở Hostinger, gửi `sitemap.xml`. Tiêu đề / mô tả trang chủ (`SITE_TITLE`, `SITE_DESCRIPTION` ở `lib/site.ts`) và trang Sản phẩm có cụm "nến thơm thủ công", "nến thơm handmade", "quà tặng". **Từ khóa trên trang (02/12/2026):** trang Sản phẩm — H1 là dòng nhỏ "Nến thơm thủ công · Bộ sưu tập 2510" (hiện trên trang, không giấu chữ; chữ lớn "Sản phẩm" `aria-hidden` chỉ trang trí) + đoạn giới thiệu cuối trang (`productsPage.about`: nến thơm thủ công, sáp tự nhiên, tinh dầu, phòng ngủ / phòng khách, quà tặng, đặt qua Zalo / Messenger); trang chi tiết — tiêu đề `seoName()` thêm "Nến thơm" khi tên chưa có chữ "nến" ("Nến thơm Sáng Chủ Nhật — 2510 Candle"); ảnh sản phẩm — alt `productAlt()` = tên kèm "Nến thơm" + mùi (thẻ, ảnh chi tiết, ảnh chia sẻ); trang chủ — đoạn giới thiệu hero "Nến thơm đổ tay theo đơn…", mục Nghệ thuật đốt nến mô tả có "đốt nến thơm", "mùi thơm", "2–3 giờ" (chữ mặc định, BO › Giao diện web sửa được; bản mặc định của BO `bo/src/lib/site-theme/` giữ giống). Không dùng FAQ / HowTo schema (Google đã thu hẹp hiển thị). Logo trên kết quả Google: `app/icon.png` (512×512) + `app/favicon.ico` (16 / 32 / 48 px, tạo từ icon.png) — Google cập nhật logo sau vài ngày đến vài tuần.
- **Ảnh ưu tiên tải:** Next 16 bỏ `priority` → dùng `loading="eager"` + `fetchPriority="high"` (ảnh hero, ảnh chính trang chi tiết, ảnh 3 thẻ đầu trang Sản phẩm). Ảnh chính trang chi tiết không gắn `data-reveal` và không mờ dần ở lần mở đầu (chỉ khi đổi ảnh) — là phần tử LCP. Hero dùng CSS, không GSAP; hai ảnh hero `unoptimized` (đã nén sẵn).
- **Truy cập:** SplitText chỉ gắn `aria-label` cho tiêu đề `h1–h6` (`ariaFor` trong `motion-root.tsx`); câu lớn hero là `h1`, bản màu đỏ đè trên hũ `aria-hidden`. Nút Zalo đọc "Liên hệ đặt nến <tên> qua Zalo" (khớp chữ trên nút).
- **Gửi lời nhắn** (`#contact`, chân trang Hỗ trợ › Liên hệ dẫn tới): trình duyệt gửi thẳng `POST {API_URL}/shop/messages` (địa chỉ truyền từ máy chủ vào form; BE cho phép qua CORS `FRONTEND_URL`), có ô bẫy bot, lỗi từng ô, đang gửi / thành công / lỗi — xem [pages/messages.md](./pages/messages.md).
- **Hiệu ứng cuộn khi mở trang ở giữa** (`/#story`, `/#care`, `/#contact` từ chân trang): `motion-root.tsx` không dùng `once: true` (ScrollTrigger tự hủy giữa lúc tạo → lỗi "reading 'end'"), dùng `toggleActions: "play none none none"`; chữ "fade" hiện cả khi cuộn ngược lên, và sau cú nhảy tới `#…` (nghe sự kiện cuộn gốc, dừng 150 ms) thì hiện nốt phần đã qua mốc — phần phía trên màn hình hiện ngay, phần trong màn trồi lên so le.
- **Search / Account / Bag, Shipping & returns, Contact us, Instagram, Pinterest, Privacy / Terms / USD:** đang trỏ `#` (chưa có trang).
- Menu Shop all / Our story / The journal và các liên kết trong trang cuộn tới khối tương ứng.

## Đưa lên Vercel

Web chạy trên **Vercel** (nền tảng của Next.js: không ngủ, CDN, tối ưu ảnh sẵn). BE vẫn ở Render. `fe/vercel.json`: chạy hàm máy chủ ở **Singapore** (`sin1`, gần BE + Neon), chỉ build lại khi thư mục `fe/` đổi (`ignoreCommand`). CI có job **Web (fe)** (typecheck, lint, build bằng dữ liệu giả) — Vercel tự deploy khi push, không chờ CI.

**Lần đầu (chủ dự án làm trên vercel.com):**

1. **Add New › Project** → chọn repo GitHub này → **Root Directory: `fe`** (Framework tự nhận Next.js, pnpm theo `packageManager`).
2. **Environment Variables** (Production):

   | Biến | Giá trị |
   |---|---|
   | `API_URL` | `https://candle2510-be.onrender.com/api` |
   | `SITE_URL` | Địa chỉ Vercel cấp, vd `https://candle2510.vercel.app` (biết sau lần deploy đầu — điền rồi **Redeploy**) |
   | `REVALIDATE_SECRET` | Chuỗi ngẫu nhiên (vd `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`), **cùng giá trị** đặt ở BE |
   | `SHOP_MOCK` | Không đặt |

3. **Deploy**. Xong thì copy địa chỉ `https://….vercel.app`, điền `SITE_URL` (bước 2) và Redeploy.
4. **BE trên Render** (service `candle2510-be` › Environment): `FRONTEND_URL` = địa chỉ web (có thể thêm `,http://localhost:3000` để dev vẫn chạy), `REVALIDATE_SECRET` = cùng giá trị bước 2 → Save (BE tự khởi động lại).

**Kiểm tra sau deploy:** trang chủ hiện nội dung từ BO (không có chữ "Dữ liệu giả"); `/products` có mẫu thật; đăng giao diện ở BO → web đổi ngay; gửi thử form "Gửi lời nhắn" → hiện ở BO › Liên hệ (lỗi CORS = `FRONTEND_URL` chưa đúng); `/robots.txt`, `/sitemap.xml` trỏ đúng địa chỉ web (`https://www.2510candle.shop/…`) và có đủ mẫu / bài mới (xóa bài ở BO → tối đa 60 giây sau không còn trong sitemap).

**Lưu ý:** BE gói Free ngủ sau 15 phút — giữ UptimeRobot gọi `/api/health` để web không chờ BE thức. Bản xem trước (preview) của Vercel có địa chỉ khác nên form lời nhắn bị CORS chặn — chỉ bản Production gửi được. Đổi sang tên miền riêng sau này: thêm ở Vercel › Domains, rồi đổi `SITE_URL` (Vercel) và `FRONTEND_URL` (Render). Gói Hobby (miễn phí) của Vercel chỉ cho mục đích phi thương mại theo điều khoản của Vercel — bán hàng thật nên cân nhắc gói Pro.

**Thống kê truy cập (Vercel Web Analytics):** `@vercel/analytics` (`<Analytics />` từ `@vercel/analytics/next` trong `src/app/layout.tsx`) — đếm lượt xem trang, trang được xem, nguồn truy cập, thiết bị; không cookie, không cần biến môi trường. Bật một lần ở Vercel › Project › **Analytics** › Enable (gói Hobby có giới hạn số sự kiện / tháng), deploy lại là có số liệu. Máy dev không gửi gì (chỉ ghi log).

**Đo tốc độ (Vercel Speed Insights):** `@vercel/speed-insights` (`<SpeedInsights />` từ `@vercel/speed-insights/next` trong `src/app/layout.tsx`, cạnh `<Analytics />`) — đo Core Web Vitals trên máy khách thật (LCP, INP, CLS, FCP, TTFB), điểm 0–100 theo từng trang, tách điện thoại / máy tính. Bật ở Vercel › Project › **Speed Insights** › Enable. Không cookie, không dữ liệu cá nhân; máy dev không gửi.

## Việc còn lại

1. Ảnh 3 sản phẩm, câu chuyện, nhận tin, chân trang vẫn là ảnh Figma (hũ in chữ EMBER & EARTH) — thay bằng ảnh hũ 2510; rà lại câu chữ, tên / giá / nốt hương mẫu.
2. Trang chi tiết sản phẩm, giỏ hàng, đặt hàng (hiện khách đặt qua Liên hệ; nến theo yêu cầu chỉ tạo ở BO, giá nhập tay).
3. API nhận tin / liên hệ.
4. Đưa lên Render (thêm service Node vào `render.yaml`, đặt `API_URL`), thêm job `fe` vào CI.
