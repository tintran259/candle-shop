# Nguồn sỉ

Bán hàng › **Nguồn sỉ** (`/suppliers`, thay mục Đánh giá trên menu từ 01/12/2026): danh bạ nơi mua sỉ nguyên liệu (sáp, hũ, bấc, hương liệu, bao bì…). Chỉ lưu liên lạc, **chưa nối Kho** (nguyên liệu, phiếu nhập).

## Danh sách

- Mỗi nguồn một thẻ (`components/suppliers/supplier-card.tsx`), ba phần:
  - **Đầu thẻ** — ảnh hoặc icon (không có thì chữ cái đầu của tên), tên, mô tả (tối đa 2 dòng), biểu tượng bút. Bấm để sửa.
  - **Dòng thông tin** (khối nền nhạt, mỗi mục một icon) — SĐT, địa chỉ (tối đa 2 dòng), tên miền gọn của link (vd `shopee.vn`). Mục nào trống thì không hiện.
  - **Hàng nút** ở đáy thẻ, các ô bằng nhau (số cột = số nút), icon trên chữ, cao 52px, cách nhau 8px:
    - **Gọi** — gọi số (`tel:`).
    - **Zalo** — mở `zalo.me/<số>` (khi có SĐT).
    - **Link** — mở link trong tab mới.
    - **Bản đồ** — mở địa chỉ trên Google Maps (điện thoại tự mở app), bấm Đường đi ở đó để chỉ đường. Chỉ có khi nguồn có địa chỉ.
  - Tên đầy đủ cho trình đọc màn hình giữ như cũ ("Gọi <tên>: <số>", "Nhắn Zalo <tên>", "Mở link <tên>: <tên miền>", "Mở Google Maps <tên>: <địa chỉ>").
- Thẻ cùng hàng cao bằng nhau nên hàng nút thẳng hàng.
- Ô **tìm** theo tên, mô tả, địa chỉ, SĐT, link — không phân biệt dấu ("sap" khớp "Sáp").
- Mới thêm nằm trước. Điện thoại: một cột.

## Thêm / sửa (drawer)

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| Tên | Có | Tối đa 120 ký tự |
| Mô tả | | Bán gì, đặt tối thiểu, giao mấy ngày… |
| Hình đại diện | | **Chọn icon** (10 icon: cửa hàng, giao hàng, xưởng, bao bì / hũ, hương liệu, bấc / sáp, màu, quà / phụ kiện, web / sàn, liên hệ) hoặc **Tải ảnh** (1 ảnh, tải lên Cloudinary khi bấm Lưu, thư mục "Khác" ở Kho ảnh, tên ảnh theo tên nguồn) |
| Link | Link **hoặc** SĐT | Không cần gõ `https://`. Kiểm tra dạng link |
| Số điện thoại | Link **hoặc** SĐT | Số, dấu cách, `+ ( ) . -`, ít nhất 8 chữ số |
| Địa chỉ | | **Ô địa chỉ như Tạo đơn** ([address.md](./address.md)): gõ / dán cả địa chỉ → tự nhận Tỉnh › (Quận) › Phường, nút Dán, Địa chỉ mới / cũ, chọn tay được; lưu chuỗi đầy đủ + mã `area`. Dưới ô có nút **Mở Google Maps** (tắt khi chưa nhập) để xem đúng chỗ trước khi lưu. Kho, cửa hàng, sạp chợ. Không thay được link / SĐT |

Thiếu cả link lẫn SĐT thì báo "Nhập link hoặc số điện thoại." ở cả hai ô. Xóa ở chân drawer (xác nhận trước). Mở rồi đóng mà không sửa gì thì không hỏi "Bỏ thay đổi" (mã tỉnh / phường ô địa chỉ tự nhận lúc mở không tính là sửa).

## Dữ liệu

- BE: bảng `Supplier` (`address` thêm bằng migration `supplier_address`, mã `area` bằng `supplier_area`), API `/api/admin/suppliers` ([api.md](../api.md#nguồn-sỉ)). BO: `bo/src/hooks/use-suppliers.ts` (kho `bo-suppliers-v1`), trang `bo/src/pages/suppliers.tsx`, `bo/src/components/suppliers/`.
- Kho ảnh biết ảnh nguồn sỉ đang dùng ("Nguồn sỉ: <tên>"), không cho xóa nhầm. Xóa toàn bộ dữ liệu (Cài đặt) xóa cả nguồn sỉ.
- Chế độ dữ liệu trên trình duyệt (bộ e2e) có 2 nguồn mẫu.

## Kiểm thử

- BE: `be/test/suppliers.e2e-spec.ts` — thêm, link / SĐT bắt buộc một, link thêm `https://`, ảnh thay icon, sửa, xóa, xóa toàn bộ dữ liệu.
- BO: `bo/e2e/suppliers.spec.ts` — menu thay Đánh giá, nút Gọi / Zalo / link / Google Maps, báo lỗi thiếu liên lạc / SĐT ngắn, thêm, tìm không dấu, sửa, xóa; điện thoại một cột, không tràn ngang.

## Chưa làm

- Gắn nguồn sỉ vào nguyên liệu trong Kho / phiếu nhập (biết mua hàng nào ở đâu, giá lần trước).
