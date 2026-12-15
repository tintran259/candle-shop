# Mùi hương

BO › Sản phẩm › **Mùi hương** (`/scents`). Viết thông tin từng mùi cho trang web **Mùi hương** (`/mui-huong`, `/mui-huong/<đường dẫn>`).

## Trên BO

**Danh sách** (bảng): ảnh, tên + câu giới thiệu, nhóm hương, tinh dầu đã chọn, **số mẫu nến** có công thức dùng các tinh dầu đó, trạng thái trên web. Lọc theo nhóm hương, trạng thái (đang hiện / ẩn), tìm không dấu theo tên và nốt hương. Bấm một dòng để sửa.

**Thêm / sửa** (drawer):

| Ô | Ghi chú |
|---|---|
| Tên mùi | Bắt buộc, tối đa 80 ký tự |
| Nhóm hương | Hương hoa, Hương gỗ, Cam chanh, Ngọt ấm, Tươi mát, Thảo mộc, Trái cây, Cay nồng (danh sách cố định trong code, BE và BO giống nhau) |
| Tên tiếng Anh | Không bắt buộc, hiện nhỏ dưới tên |
| Đường dẫn | Trống thì tạo từ tên (bỏ dấu). Ô hiện trước địa chỉ web. Trùng mùi khác thì BE báo `Đường dẫn "…" đã có mùi hương khác dùng.` |
| Câu giới thiệu | Tối đa 160 ký tự, hiện dưới tên và trên thẻ |
| Mô tả | Tối đa 3000 ký tự, viết như mô tả sản phẩm (xuống dòng tách đoạn, `- ` thành gạch đầu dòng). **Bắt buộc khi bật Hiện trên web** |
| Tháp hương | Nốt đầu / giữa / cuối, mỗi ô tối đa 200 ký tự. Trống thì web bỏ dòng đó |
| Hợp với | Tối đa 6 ý (gõ rồi Enter), vd Phòng ngủ, Đọc sách |
| Ảnh | Một ảnh, chỉnh ảnh mặc định **4:5** (khung ảnh trên web); thư mục Cloudinary `site`, tên "Mùi hương <tên>". Không có ảnh thì web hiện logo |
| Tinh dầu trong Kho | Chọn tinh dầu (nguyên liệu nhóm Hương liệu), tối đa 10. Ô hiện số mẫu nến dùng các tinh dầu này |
| Thứ tự | Số nhỏ đứng trước (bằng nhau thì theo tên) |
| Hiện trên web | Tắt = chỉ lưu ở BO |

Xóa mùi: chỉ mất trang mùi trên web, không ảnh hưởng Kho và sản phẩm. Xóa tinh dầu khỏi Kho mà mùi còn chọn thì ô hiện "Đã xóa khỏi Kho" — lưu lại phải bỏ chọn (BE từ chối `Có tinh dầu không còn trong Kho, chọn lại.`).

## Trên web

- Menu: Sản phẩm · *concept đang mùa* · **Mùi hương** · Cẩm nang · Liên hệ; chân trang cột Khám phá cũng có.
- `/mui-huong`: tiêu đề + lưới thẻ (ảnh 4:5, nhóm, tên, câu giới thiệu, nốt hương). Hàng nút lọc nhóm hương (chỉ các nhóm đang có mùi), lọc trên trình duyệt, địa chỉ `?nhom=<mã>`.
- `/mui-huong/<đường dẫn>`: breadcrumb Trang chủ / Mùi hương / Nhóm, ảnh, tên, câu giới thiệu, mô tả, **Tháp hương**, **Hợp với**, nút **Đặt nến mùi này** (Zalo), **Nến mang mùi …** (mẫu đang bán có công thức dùng tinh dầu đã chọn; không có thì báo đang cập nhật), **Mùi hương khác** (3 mùi, cùng nhóm trước).
- Trang chi tiết sản phẩm: dòng **Về mùi hương** dẫn sang trang các mùi có tinh dầu trong công thức của mẫu.
- SEO: canonical, ảnh chia sẻ 1200×630 từ ảnh mùi, BreadcrumbList (`fe/src/lib/scent-seo.ts`); `sitemap.xml` có `/mui-huong` + từng mùi.
- Dữ liệu `GET /api/shop/scents` (lưu đệm 60 giây, tag `scents`); BO thêm / sửa / xóa thì BE báo web làm mới ngay. BE lỗi thì trang báo thử lại.

## Kỹ thuật

- Bảng `Scent` (migration `20261215100000_scents`), BE `be/src/scents/` (`scent-rules.ts`, `scents.module.ts`). API: [api.md#mùi-hương](../api.md#mùi-hương).
- BO: `bo/src/lib/scents/types.ts`, `hooks/use-scents.ts` (kho `bo-scents-v1`), `pages/scents.tsx`, `components/scents/scent-drawer.tsx`.
- Web: `fe/src/lib/scents.ts`, `components/scents/`, `app/mui-huong/`, chữ cố định `content/scents.ts`, dữ liệu giả khi `SHOP_MOCK=1` ở `lib/scents-mock.ts`.
- Xóa toàn bộ dữ liệu (Cài đặt) xóa cả mùi hương. Kho ảnh ghi ảnh đang dùng là "Mùi hương: <tên>".
- Test: BE `be/test/scents.e2e-spec.ts`, BO `bo/e2e/scents.spec.ts`.
