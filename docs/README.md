# Tài liệu 2510 Back Office

Bộ tài liệu để chủ shop duyệt chức năng. Ghi theo những gì BO đang chạy, phần chưa làm được đánh dấu rõ.

Hướng dẫn cho Claude Code (cấu trúc dự án, cách chạy trên máy mới, quy ước, trạng thái và việc còn lại): [CLAUDE.md](../CLAUDE.md).

Bắt đầu từ [Workflow đơn hàng](./workflow.md).

## Tài liệu theo trang

| Trang | Đường dẫn | Tài liệu | Tình trạng |
|---|---|---|---|
| Đăng nhập | `/login` | [login.md](./pages/login.md) | Đã có, PIN 6 số qua BE |
| Phần chung (menu, tìm kiếm, thông báo) | | [common.md](./pages/common.md) | Đã có |
| Dashboard | `/` | [dashboard.md](./pages/dashboard.md) | Đã có, số thật từ đơn trong BO |
| Đơn hàng | `/orders` | [orders.md](./pages/orders.md) | Đã có, gồm hoàn tiền và giao hàng lỗi |
| Sản phẩm trưng bày | `/products` | [products.md](./pages/products.md) | Đã có: công thức chọn thẳng từ Kho (hũ, sáp %, tinh dầu theo tỉ lệ, nguyên liệu khác), nhân bản. Thay trang Thủ công (bỏ 22/12/2026) |
| Danh mục | `/categories` | [categories.md](./pages/categories.md) | Đã có, web chưa đọc |
| Concept (dịp lễ) | `/concepts` | [concepts.md](./pages/concepts.md) | Đã có, web lọc theo concept |
| Mùi hương | `/scents` | [scents.md](./pages/scents.md) | Đã có: nhóm hương, tháp hương, mô tả, ảnh 4:5, tinh dầu trong Kho (web tự liệt kê mẫu nến). Web `/mui-huong` |
| Sản phẩm hủy đơn | `/cancelled-products` | [cancelled-products.md](./pages/cancelled-products.md) | Đã có |
| Pha màu | `/color-mix` | [color-mix.md](./pages/color-mix.md) | Đã có: màu muốn có + gram bột → gram từng màu; bột oxit / màu nước, dữ liệu mẫu đổ thử, kiểm chứng |
| Kho nguyên liệu | `/inventory` | [inventory.md](./pages/inventory.md) | Đã có |
| Phiếu kho | `/inventory/movements` | [stock-movements.md](./pages/stock-movements.md) | Đã có |
| Khách hàng | `/customers` | [customers.md](./pages/customers.md) | Đã có |
| Liên hệ | `/messages` | [messages.md](./pages/messages.md) | Đã có: lời nhắn khách gửi ở form cuối trang chủ web, lọc, nhắn Zalo, đánh dấu đã xử lý, xóa |
| Thẻ sản phẩm (PDF) | Nút ở `/products` | [product-cards.md](./pages/product-cards.md) | Đã có: A4 ngang, mỗi trang một mẫu — ảnh, logo, tên, giá, kích thước, trọng lượng, nốt hương, giờ cháy, loại sáp |
| Bảng giá sỉ (PDF) | Nút ở `/products`, `/inventory` | [price-list.md](./pages/price-list.md) | Đã có: xuất PDF dạng menu cho khách sỉ — nến thơm + nguyên liệu bán lại, giá lẻ / giá sỉ (% chiết khấu nhập lúc xuất) |
| Cẩm nang (blog) | `/posts` | [blog.md](./pages/blog.md) | Đã có: viết bài (Markdown rút gọn, thanh công cụ, chèn ảnh / thẻ mẫu nến, xem trước), SEO (đường dẫn, tiêu đề / mô tả, xem trước Google), nháp / đăng / gỡ, ghim. Web `/cam-nang` |
| Giao đơn | `/deliveries` | [delivery.md](./pages/delivery.md) | Đã có: đơn Shop tự giao đang Chờ giao — chọn đơn + điểm xuất phát, xếp thứ tự giao ngắn nhất (OpenStreetMap, miễn phí), danh sách theo thứ tự (không có bản đồ) — mỗi đơn có trạng thái, Đã trả đủ / Cần thu, nút Google Maps, Gọi khách, Đã giao; Bắt đầu giao, Giao không được trên điện thoại |
| Thiệp lời chúc | `/greetings`, web `/loi-chuc`, `/thiep/<mã>` | [greetings.md](./pages/greetings.md) | Đã có (giai đoạn 1): khách tạo thiệp trên web (6 mẫu, lời chúc + 3 ảnh) → mã + QR; shop gắn đơn thì thiệp mở, in thẻ QR (PDF); shop tạo hộ; mục Thiệp trong chi tiết đơn |
| Nguồn sỉ | `/suppliers` | [suppliers.md](./pages/suppliers.md) | Đã có: danh bạ nơi mua sỉ nguyên liệu (tên, mô tả, ảnh / icon, link hoặc SĐT), gọi / Zalo / mở link trên thẻ. Thay mục Đánh giá (trang tạm) trên menu |
| Ô địa chỉ | Tạo / sửa đơn, Cài đặt › Người gửi | [address.md](./pages/address.md) | Đã có: địa chỉ mới (34 tỉnh) / cũ (63 tỉnh), tự nhận tỉnh / quận / phường từ chữ nhập (như SPX), lưu chuỗi + mã hành chính |
| Mã giảm giá | `/discounts` | [discounts.md](./pages/discounts.md) | Đã có |
| Cài đặt | `/settings` | [settings.md](./pages/settings.md) | Đã có |
| Kho ảnh | `/settings/media` | [media.md](./pages/media.md) | Đã có: mọi ảnh trên Cloudinary, lọc thư mục, tìm, ảnh đang dùng ở đâu, xóa ảnh không dùng |
| Giao diện web | `/settings/site-theme` | [site-theme.md](./pages/site-theme.md) | Đã có: danh sách + chi tiết giao diện (thông báo, logo, hero), gắn concept; nháp / đăng riêng từng giao diện |

## Kiểm thử

Test E2E bằng Playwright ở `bo/e2e/`, chạy `pnpm test:e2e` trong `bo`. Độ phủ từng trang, test đang trượt và test case còn thiếu ở [testing.md](./testing.md).

## Đặc tả kỹ thuật cho BE

| Tài liệu | Nội dung |
|---|---|
| [inventory.md](./inventory.md) | Nguyên liệu, phiếu kho, tiêu hao, trừ kho, API |
| [backend.md](./backend.md) | Cài đặt BE (Neon), bảng, nhập dữ liệu từ BO, đăng nhập PIN |
| [api.md](./api.md) | Mọi endpoint của BE: đầu vào, đầu ra, mã lỗi, ví dụ |

## Web bán hàng

[frontend.md](./frontend.md): trang chủ `fe` (Next.js + GSAP) theo Figma "Ember & Earth" — bóc tách design, màu chữ, hiệu ứng, ảnh, chỗ chưa nối.

Yêu cầu dữ liệu đơn hàng cho BE nằm ở [orders.md](./pages/orders.md#việc-của-be).

## Ứng dụng trên điện thoại

[pwa.md](./pwa.md): thêm BO và web vào màn hình chính (icon, mở toàn màn hình), cách làm trên iPhone / Android.

## Giới hạn hiện tại

- **Dữ liệu trên máy chủ:** BO đọc / ghi qua BE (Postgres trên Neon), máy nào đăng nhập cũng thấy cùng dữ liệu ([backend.md](./backend.md#bo-dùng-api)). Chưa đưa lên mạng (giai đoạn 5). Sao lưu bằng file ở [Cài đặt › Sao lưu dữ liệu](./pages/settings.md#sao-lưu-dữ-liệu), khôi phục bằng `pnpm db:import` ở BE.
- **Web không có đặt hàng / tự phối nến:** khách đặt qua nút Liên hệ; nến theo yêu cầu chỉ tạo ở BO (popup Nến theo yêu cầu khi tạo đơn, giá nhập tay).
- **Đăng nhập:** một người dùng, không phân quyền. BE đã có đăng nhập bằng **PIN 6 số** (khóa tăng dần khi nhập sai, xem [backend.md](./backend.md#đăng-nhập)). Màn đăng nhập BO chỉ có ô PIN 6 số, BE kiểm tra và trả token ([pages/login.md](./pages/login.md)).
