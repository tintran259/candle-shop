# Danh mục

**Đường dẫn:** `/categories`

**Mục đích:** admin tự quản lý danh mục (loại hương) của sản phẩm trưng bày thay vì danh sách cố định Trái cây, Thiên nhiên, Nước hoa. Danh mục có **hai cấp**: danh mục cha và danh mục con (xem [Danh mục con](#danh-mục-con)).

## Trang danh sách

| Cột | Nội dung |
|---|---|
| Tay nắm ⠿ | Kéo thả dòng để sắp xếp, hoặc dùng bàn phím: Tab tới tay nắm, Space nhấc, mũi tên lên xuống, Space đặt, Esc hủy. Thứ tự này là thứ tự trong bộ lọc của web. Danh mục con chỉ đổi chỗ với các con cùng cha, danh mục cha chỉ đổi chỗ với các cha |
| Danh mục | Tag theo màu đã chọn, tên tiếng Anh bên dưới. Danh mục con thụt vào, có dấu ↳ và dòng "Thuộc &lt;cha&gt;" |
| Sản phẩm | Số sản phẩm thuộc danh mục (danh mục cha tính cả sản phẩm của các con), bấm để mở Sản phẩm trưng bày đã lọc sẵn |
| Hiện trên web | Tắt thì danh mục không hiện trong bộ lọc của web. Sản phẩm vẫn giữ danh mục. Con của danh mục cha đang ẩn ghi "Ẩn theo cha" |
| Thao tác | Sửa, xóa |

## Thêm, sửa

| Trường | Quy tắc |
|---|---|
| Tên tiếng Việt | Bắt buộc, không trùng tên khác (so không dấu) |
| Tên tiếng Anh | Để trống thì dùng tên tiếng Việt |
| Thuộc danh mục | Không bắt buộc. Trống = danh mục cha. Chỉ chọn được danh mục cấp trên cùng (không chọn chính nó). Danh mục đang có con thì ô này bị khóa |
| Màu tag | Chọn trong 12 màu có sẵn |

Mã danh mục tạo từ tên lúc thêm và **không đổi** khi sửa tên, nên sản phẩm luôn giữ đúng danh mục.

## Danh mục con

- **Tối đa hai cấp:** cha → con. Danh mục con không có con; danh mục đang có con không làm con của mục khác được. BE kiểm lại (`409`).
- Sản phẩm chọn danh mục nào cũng được (cha hoặc con). Ô Danh mục ở form sản phẩm xếp con ngay dưới cha, ghi "Cha › Con", gõ để tìm (không cần dấu).
- **BO:** tag danh mục ở bảng Sản phẩm ghi "Cha › Con"; lọc theo danh mục cha thì gồm cả sản phẩm của các con.
- **Ẩn:** ẩn danh mục cha thì các con cũng ẩn trên web (sản phẩm của con không hiện), dù con vẫn bật.
- **Web** (`/products`): hàng lọc chính chỉ có danh mục cha (số đếm gồm cả con). Chọn một danh mục cha có con thì ngay dưới hàng tab hiện điều hướng cấp hai "&lt;Tên cha&gt; — Tất cả · &lt;các con&gt;" (chữ thường, mục đang chọn gạch chân rượu vang); `?category=<mã con>` mở thẳng cha + con đó. Thẻ sản phẩm ghi tên danh mục con. Trang chi tiết: đường dẫn "Trang chủ / Sản phẩm / Cha / Con", dòng nhỏ trên tên "Cha · Con", BreadcrumbList và `category` trong JSON-LD có cả cha. Tìm kiếm trên web khớp cả tên cha.

## Xóa

- Danh mục **còn sản phẩm** thì không xóa được. Chuyển sản phẩm sang danh mục khác, hoặc tắt "Hiện trên web".
- Danh mục **còn danh mục con** thì không xóa được (nút xóa bị khóa; BE trả `409` "Danh mục còn N danh mục con…").
- Danh mục trống xóa được, có hỏi lại.

## Dữ liệu cũ

Sản phẩm lưu trước khi có trang này dùng trường loại hương `fruits`, `nature`, `parfum`. Ba mã này chính là mã của ba danh mục mẫu nên sản phẩm cũ tự vào đúng danh mục, không mất dữ liệu. Danh mục có trước khi có danh mục con đều là danh mục cha (`parentId` trống). Nhập file sao lưu: `parentId` chỉ giữ khi cha có trong file và là danh mục cấp trên cùng.

## Việc của BE

- `GET/POST/PATCH/DELETE /api/admin/categories`, mỗi bản ghi `{ id, name: { vi, en }, color, hidden, sortOrder, parentId }` (cột `Category.parentId`, khóa ngoại `ON DELETE RESTRICT`).
- Sản phẩm lưu `categoryId`. `DELETE` trả lỗi khi còn sản phẩm hoặc còn danh mục con.
- Web đọc `GET /api/shop/products`: `categories` gồm danh mục đang dùng + cha của chúng (có `parentId` nếu là con); sản phẩm thuộc con của cha đang ẩn không trả về.

## Chưa có

- Mỗi sản phẩm chỉ thuộc 1 danh mục. Phân loại thứ hai, nhiều–nhiều, theo dịp lễ: [Concept](./concepts.md) (dùng chung bảng / modal với trang này).

## Kiểm thử

Cách chạy và độ phủ chung ở [testing.md](../testing.md).

**Đã có test:**

- `categories`: danh mục mặc định, dữ liệu cũ tự vào đúng danh mục, thêm, chặn tên trùng, kéo thả bằng chuột và bàn phím, ẩn trên web, đổi tên giữ mã, chặn xóa khi còn sản phẩm, mở Sản phẩm lọc sẵn, form sản phẩm, điện thoại.
- `categories-sub`: thêm con dưới cha, con xếp ngay dưới cha, chặn xóa cha còn con, cha có con không làm con được, chỉ chọn cha cấp trên cùng, ẩn cha thì con "Ẩn theo cha"; sản phẩm thuộc con: tag "Cha › Con", lọc theo cha gồm cả con, đếm vào cha, form sản phẩm.
- `misc-extra`: chọn màu tag, để trống tên tiếng Anh thì dùng tên tiếng Việt.
- BE e2e: `group1` (Danh mục con: hai cấp, tự làm cha, cha không tồn tại, chặn xóa cha còn con), `shop` (web: con kèm cha, ẩn cha thì ẩn sản phẩm của con).
