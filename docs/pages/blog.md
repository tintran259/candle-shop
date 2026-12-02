# Cẩm nang (blog)

Bài viết trên web cho khách và Google: mẹo dùng nến, chọn mùi, quà tặng, hậu trường xưởng. Mục đích chính là **SEO**: bài trả lời câu khách hay tìm ("nến thơm có độc không", "cách đốt nến không bị lõm", "quà Noel cho bạn gái"…) kéo khách từ Google vào web, rồi dẫn sang trang mẫu nến.

- **BO:** Bán hàng › **Cẩm nang** (`/posts`, viết bài `/posts/new`, sửa `/posts/:id`).
- **Web:** `/cam-nang` (danh sách) và `/cam-nang/<đường-dẫn>` (một bài). Menu web: Sản phẩm · *[concept đang mùa]* · Cẩm nang · Liên hệ.
- **BE:** bảng `Post`, API `/api/admin/posts` (BO) và `/api/shop/posts` (web) — [api.md](../api.md#cẩm-nang).

## Viết bài ở BO

**Danh sách** (`bo/src/pages/posts.tsx`): ảnh bìa, tiêu đề + đường dẫn, chủ đề, trạng thái (Đã đăng / Nháp), giờ cập nhật; bài ghim có ghim đồng. Lọc Tất cả / Đã đăng / Nháp, tìm theo tiêu đề / đường dẫn (không dấu). Bấm dòng để sửa, nút **Viết bài** để thêm.

**Màn viết bài** (`bo/src/pages/post.tsx`), trên máy tính chia 2 cột:

| Cột | Gồm |
|---|---|
| Trái | Khối **Cách viết bài** (4 bước + ký hiệu thanh công cụ; bài trống thì mở sẵn và có nút **Dùng khung bài mẫu** điền bố cục: mở đầu, các mục `##`, danh sách, mẹo, kết bài — `components/posts/post-guide.tsx`), ô có nhãn: **Tiêu đề bài** (bắt buộc), đoạn mở đầu (≤ 300 ký tự — hiện dưới tiêu đề và ở thẻ bài), tab **Soạn** / **Xem trước**, số chữ + phút đọc, nhắc khi bài dưới 600 chữ hoặc chưa có ảnh bìa |
| Phải | **Cài đặt bài:** chủ đề (thêm chủ đề mới ngay trong ô — [Chủ đề](#chủ-đề)), ảnh bìa (ngang từ 1200px, cũng là ảnh khi chia sẻ link), ghim lên đầu trang Cẩm nang, mẫu nến gắn kèm (≤ 8, hiện cuối bài). **Google:** đường dẫn (trống = tự tạo từ tiêu đề, bỏ dấu), tiêu đề SEO (đếm ký tự, nên ≤ 60), mô tả SEO (nên ≤ 160), khung xem trước kết quả Google |

**Nút:** bài nháp có **Lưu nháp** / **Đăng lên web**; bài đã đăng có **Lưu** (web cập nhật ngay) / **Gỡ khỏi web** (thành nháp) / **Xem trên web**. **Xóa** hỏi lại. Rời trang khi còn thay đổi chưa lưu thì hỏi lại.

**Kiểm tra trước khi lưu:** phải có tiêu đề; đường dẫn không trùng bài khác (báo ngay dưới ô Đường dẫn); đăng thì phải có nội dung. Ghim một bài thì bài đang ghim khác tự bỏ ghim. Lần đăng đầu ghi ngày đăng — sửa / gỡ rồi đăng lại vẫn giữ ngày này.

**Ảnh:** ảnh bìa tải lên Cloudinary khi bấm Lưu (thư mục `candle2510/blog`, tên `cam-nang-<tiêu-đề>-bia-…`). Ảnh chèn giữa bài tải lên **ngay khi chèn** (link ảnh nằm trong nội dung) — chèn rồi không lưu bài thì ảnh thành ảnh thừa, dọn ở [Kho ảnh](media.md) (lọc Cẩm nang). Kho ảnh ghi ảnh đang dùng là "Cẩm nang: <tiêu đề>".

## Chủ đề

3 chủ đề **có sẵn** nằm trong code (không xóa được): Cách dùng nến (`care`, lọc `?chu-de=cach-dung-nen`), Chọn mùi hương (`scent`, `chon-mui`), Quà tặng (`gift`, `qua-tang`) — `be/src/posts/topics.ts`. Hậu trường (`studio`) đã bỏ khỏi danh sách có sẵn (02/12/2026): bài đang dùng thì migration `20261202160000_drop_studio_topic` chuyển nó thành chủ đề đã thêm (xóa được khi hết bài).

**Thêm chủ đề:** ô **Chủ đề** ở cột phải màn viết bài → cuối danh sách thả xuống có ô "Thêm chủ đề mới" → gõ tên (≤ 40 ký tự) → Enter hoặc **Thêm** → chủ đề được tạo và chọn luôn cho bài đang viết (bấm Lưu bài để giữ). Tên trùng chủ đề đã có (không phân biệt hoa / thường / dấu, vd "qua tang" trùng "Quà tặng") báo ngay dưới ô. Mã và đường dẫn lọc = tên bỏ dấu (vd "Tin xưởng" → `tin-xuong`, web `/cam-nang?chu-de=tin-xuong`). **Xóa chủ đề:** chủ đề đã thêm có nút thùng rác bên phải trong danh sách thả xuống → hỏi lại → xóa. Chủ đề đang có bài dùng (kể cả nháp và bài đang viết) thì nút mờ, rê vào thấy số bài — chuyển các bài sang chủ đề khác trước (BE cũng chặn: 409). 3 chủ đề có sẵn không có nút xóa. Chưa có sửa tên chủ đề.

Lưu ở bảng `PostTopic` (chỉ chủ đề thêm); BO `hooks/use-post-topics.ts` + `components/posts/topic-select.tsx`. Web đọc `GET /api/shop/post-topics` (lỗi thì dùng 3 chủ đề có sẵn); hàng chủ đề trên web chỉ hiện chủ đề đang có bài đã đăng. Xóa toàn bộ dữ liệu thì mất chủ đề đã thêm, 3 chủ đề có sẵn vẫn còn.

## Cú pháp bài viết

Nội dung là Markdown rút gọn — thanh công cụ chèn sẵn, không cần nhớ. Khối cách nhau bằng **dòng trống**.

| Viết | Ra | Nút |
|---|---|---|
| `## Tiêu đề mục` | Tiêu đề mục (H2) — vào **mục lục** của bài | H2 |
| `### Tiêu đề nhỏ` | Tiêu đề nhỏ (H3) | H3 |
| `**chữ**` / `*chữ*` | In đậm / in nghiêng | B / I |
| `- mục` / `1. mục` | Danh sách / danh sách số | ☰ |
| `> câu` | Trích dẫn, mẹo nổi bật (chữ lớn màu rượu vang) | ❝ |
| `[chữ](/products)` | Link — trong web (`/…`) hoặc `https://…` (mở tab mới) | 🔗 |
| `![mô tả](link ảnh)` | Ảnh rộng cả cột, mô tả hiện dưới ảnh (cũng là chữ thay ảnh cho Google) | 🖼 |
| `[[san-pham:<id>]]` | Thẻ mẫu nến giữa bài (ảnh, tên, giá, "Xem mẫu") | 🛍 |

Nút khối (tiêu đề, danh sách, ảnh, thẻ mẫu) chèn ở cuối dòng đang đứng và tự cách dòng trống — không tách đôi câu. Link khác `http(s)`, `mailto:`, `tel:`, `/`, `#` bị bỏ (giữ chữ). Mẫu nến đang ẩn / không còn bán: web bỏ qua thẻ, xem trước ở BO báo "web bỏ qua".

Trình đọc: `fe/src/lib/markdown.ts` (web) và bản sao `bo/src/lib/posts/markdown.ts` (xem trước) — **sửa thì sửa cả hai**. Vẽ bằng React, không chèn HTML thô.

## Trên web

**`/cam-nang`** (`fe/src/app/cam-nang/page.tsx`): H1 "Nến thơm thủ công · Cẩm nang" (chữ lớn "CẨM NANG" chỉ trang trí), hàng chủ đề (chỉ chủ đề đang có bài) — `?chu-de=cach-dung-nen | chon-mui | qua-tang | <chủ đề đã thêm>`, bài nổi bật cỡ lớn ở trang đầu khi xem Tất cả (bài ghim, không có thì bài mới nhất; luôn tách khỏi lưới nên các trang sau không lặp bài), lưới 3 cột (máy tính bảng 2, điện thoại 1), 9 bài / trang (`?trang=2`). Lọc chủ đề / chuyển trang chạy ngay trên trình duyệt (`components/blog/post-browser.tsx`, đổi URL bằng `history.replaceState` như trang Sản phẩm) — đổi tức thì, không gọi lại máy chủ; thẻ bài hiện so le mỗi lần đổi. Mở thẳng link có `?chu-de=` thì máy chủ dựng sẵn đúng bộ lọc.

**`/cam-nang/<slug>`** (`fe/src/app/cam-nang/[slug]/page.tsx`): đường dẫn (Trang chủ / Cẩm nang / chủ đề / tên bài), chủ đề · phút đọc · ngày, tiêu đề (H1), đoạn mở đầu, ảnh bìa 16:9, **mục lục** (các `##`, dính bên trái trên máy tính; điện thoại thu gọn được ở đầu bài; chỉ hiện khi có từ 2 mục), nội dung (`components/blog/post-body.tsx`), hộp **Muốn đặt nến theo mùi riêng?** (Zalo / Messenger / Gửi lời nhắn), **Mẫu nến trong bài** (thẻ sản phẩm như trang Sản phẩm), **Đọc tiếp** (3 bài cùng chủ đề trước). Bài chưa đăng / sai đường dẫn → 404.

**SEO** (`fe/src/lib/post-seo.ts`):
- Tiêu đề trang = tiêu đề SEO (trống thì tiêu đề bài) + " | 2510 Candle"; mô tả = mô tả SEO → đoạn mở đầu → đầu bài (≤ 160 ký tự, cắt ở ranh giới từ); canonical `/cam-nang/<slug>`.
- Open Graph kiểu `article` (ảnh bìa Cloudinary cắt 1200×630, ngày đăng / sửa).
- schema.org **BlogPosting** (tác giả / nhà xuất bản: 2510 Candle) + **BreadcrumbList**.
- `sitemap.xml` có `/cam-nang` và từng bài đã đăng (kèm ngày sửa).

**Làm mới:** web lưu đệm danh sách / bài 60 giây (tag `posts`). BO lưu / đăng / gỡ / xóa bài → BE gọi `POST /api/revalidate?tag=posts` → web cập nhật ngay (cần `FRONTEND_URL` + `REVALIDATE_SECRET` như Giao diện web).

**Menu web:** "Cẩm nang" trỏ `/cam-nang` (trước đây kéo xuống khối 3 bước đốt nến ở trang chủ). Sau "Sản phẩm" web tự chèn **concept đang mùa** — concept có thời gian bán (Noel, Tết…), đã tới ngày mở bán, có mẫu, theo thứ tự ở BO — dẫn tới `/products?concept=<id>`; concept không giới hạn ngày (vd Quà tặng) không tính, hết mùa thì mục tự ẩn. "Câu chuyện" và "Cách đốt nến" chuyển xuống chân trang (cột Khám phá).

**Thử trên máy:** `SHOP_MOCK=1` có 4 bài mẫu (`fe/src/lib/posts-mock.ts`).

## Viết sao cho Google thích

- Mỗi bài trả lời **một câu hỏi** khách hay tìm; đưa cụm đó vào tiêu đề / tiêu đề SEO và đoạn đầu.
- Từ 800 chữ, chia mục bằng `##` (mục lục tự có), ảnh tự chụp kèm mô tả.
- Gắn 2–3 mẫu nến liên quan (thẻ giữa bài + Mẫu nến gắn kèm), link sang bài khác cùng chủ đề.
- **Không** nhồi lặp từ khóa, giấu chữ, hay đăng hàng loạt bài na ná — Google hạ hạng cả web. Dùng AI soạn nháp thì sửa lại bằng kinh nghiệm thật của xưởng.
- Bài theo mùa (quà Noel, quà Tết) đăng trước dịp lễ 3–4 tuần.

## Kiểm thử

- BE `test/posts.e2e-spec.ts`: nháp → đăng → sửa (giữ ngày đăng đầu, đổi đường dẫn) → gỡ → xóa; web chỉ thấy bài đã đăng, danh sách không kèm nội dung; chặn tiêu đề trống, chủ đề lạ, đăng bài trống, đường dẫn trùng / sai, quá 8 mẫu, ảnh bìa sai; ghim tối đa một bài, thứ tự ghim → mới đăng.
- BO `e2e/posts.spec.ts`: viết bài, nút H2 / in đậm, chèn mẫu nến (sau hết dòng), xem trước, Google (đường dẫn tự tạo, tiêu đề SEO), lưu nháp, đăng, hỏi lại khi rời trang, lưu, gỡ (giữ ngày đăng), lọc danh sách, đường dẫn trùng, xóa.
