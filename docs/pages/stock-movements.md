# Phiếu kho

**Đường dẫn:** `/inventory/movements`

**Mục đích:** xem và lọc mọi phiếu kho của xưởng: nhập thêm, xuất / hao hụt, kiểm kê, sản xuất, trừ theo đơn, sửa giá nhập. Số tồn từng nguyên liệu vẫn ở [Kho nguyên liệu](./inventory.md).

## Vị trí

- Sidebar: mục **Phiếu kho** nằm ngay dưới **Kho nguyên liệu**, thụt vào như mục con. Mở trang này thì chỉ Phiếu kho sáng.
- Trang Kho nguyên liệu không còn khối Phiếu kho gần đây. Lịch sử của một nguyên liệu vẫn có trong drawer nguyên liệu.

## Bố cục

- **Đầu trang:** tiêu đề, link về Kho nguyên liệu, nút **Xuất Excel** (các phiếu đang lọc ra `phieu-kho-YYYY-MM-DD.xlsx`: thời gian, loại, nguyên liệu, mã nội bộ, thay đổi, tồn sau, đơn vị, tiền lô, giá mỗi đơn vị, giá trước khi sửa, mã đơn, mã mẻ, ghi chú, người ghi), nút **Ghi phiếu kho** (cùng popup với nút Phiếu kho ở trang Kho).
- **Thẻ thống kê** theo bộ lọc đang chọn:

| Thẻ | Cách tính |
|---|---|
| Số phiếu | Số phiếu khớp bộ lọc |
| Tiền nhập | Tổng tiền lô các phiếu **Nhập thêm** |
| Phiếu cộng tồn | Phiếu có lượng dương: nhập thêm, thành phẩm sản xuất, kiểm kê tăng |
| Phiếu trừ tồn | Phiếu có lượng âm: xuất, theo đơn, nguyên liệu dùng sản xuất, kiểm kê giảm |

- **Bộ lọc** (nằm trên URL, gửi link được, đổi bộ lọc thì về trang 1):
  - Tìm: tên nguyên liệu (không dấu), ghi chú, mã đơn, mã mẻ `SX-…`.
  - Loại phiếu.
  - Nguyên liệu.
  - Khoảng ngày (tính cả hai đầu).
  - **Xóa bộ lọc** khi đang lọc.
- **Lọc ở BE** (`GET /api/admin/stock-movements/page`, [api.md](../api.md)): BO chỉ nhận trang đang xem + tổng theo bộ lọc; ô tìm đợi ngừng gõ 0,3 giây mới gọi; đang tải trang mới thì giữ trang cũ (mờ đi), không nháy trống. Ghi phiếu mới thì tải lại trang. Xuất Excel lấy mọi phiếu khớp bộ lọc từ `GET /api/admin/stock-movements`.
- **Danh sách:** mới nhất trước, có phân trang 10 / 20 / 50. Mỗi phiếu ghi loại, nguyên liệu (bấm mở drawer ở Kho), thời gian, người ghi, mã đơn, mã mẻ (bấm để lọc các phiếu cùng mẻ), ghi chú, tiền lô / chi phí mẻ, lượng thay đổi và số còn.

## Chưa có

- Chế độ dữ liệu trên trình duyệt (bộ e2e) vẫn lọc trên máy, tối đa 500 phiếu.

## Kiểm thử

Cách chạy và độ phủ chung ở [testing.md](../testing.md).

**Đã có test:** `stock-movements`: lọc theo loại, nguyên liệu, khoảng ngày, tìm mã đơn / mã mẻ / tên không dấu; tiền nhập và đếm phiếu cộng / trừ tồn; sidebar Phiếu kho nằm dưới Kho nguyên liệu và sáng đúng mục; trang Kho không còn khối Phiếu kho gần đây; lọc trên URL, không khớp thì báo; nút Ghi phiếu kho; xuất Excel các phiếu đang lọc. `e2e-be/inventory`: trang Phiếu kho gọi BE theo trang, gõ tìm không dấu chỉ gọi BE khi ngừng gõ, lọc nguyên liệu trên URL.
