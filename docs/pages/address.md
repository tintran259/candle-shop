# Ô địa chỉ

Ô nhập địa chỉ dùng chung của BO (`bo/src/components/form/address-input.tsx`). Nhập hoặc dán cả địa chỉ thì BO tự nhận tỉnh / phường và điền vào các ô chọn (giống ô địa chỉ của SPX). Cũng có thể chọn tay.

## Dùng ở đâu

| Chỗ | Trường lưu | Mã hành chính |
|---|---|---|
| Đơn hàng › Tạo đơn / Sửa đơn › **Địa chỉ giao** | `Order.shippingAddress` | `Order.shippingArea` |
| Cài đặt › Người gửi › **Địa chỉ lấy hàng** | `sender.address` | `sender.area` |

Trang Khách hàng chỉ hiện các địa chỉ lấy từ đơn, không có ô nhập. Web cho khách không có ô địa chỉ (khách đặt qua Zalo).

## Địa chỉ mới / Địa chỉ cũ

Cả ô là một khối nền kem: dòng hướng dẫn "Gõ hoặc dán cả địa chỉ — tự điền tỉnh / phường" + nút chuyển bên phải (điện thoại: xuống dòng), ô chữ, các ô chọn, rồi dòng ghi chú. Nút chuyển (ô đang chọn chữ màu nhấn đậm):

- **Địa chỉ mới** (mặc định): 34 tỉnh / thành, 2 cấp **Tỉnh › Phường / Xã / Đặc khu**. Theo sắp xếp đơn vị hành chính từ 1/7/2025 (Nghị quyết 202/2025/QH15).
- **Địa chỉ cũ**: 63 tỉnh / thành, 3 cấp **Tỉnh › Quận / Huyện › Phường / Xã / Thị trấn**. Dành cho khách quen viết kiểu cũ.

Chữ khách nhập có quận / huyện (vd "Q.3"), hoặc là tỉnh đã sáp nhập (vd "Bình Dương") thì ô **tự chuyển sang Địa chỉ cũ** và báo dưới ô. Bấm Mới / Cũ bằng tay thì chỉ tự nhận trong bộ đó.

## Tự nhận địa chỉ

Mỗi lần gõ, BO dò tên trong chữ (`bo/src/lib/address/detect.ts`):

- Không phân biệt dấu, hoa / thường. Hiểu các cách viết tắt: `P.` / `F` / `P12` (phường), `Q.` / `Q3` (quận), `H.` (huyện), `TX` (thị xã), `TT` (thị trấn), `TP` / `TP.HCM` / `HCM` / `Sài Gòn`, `HN`, `BRVT`…
- Ưu tiên tên ghi đủ loại ("Phường Bến Thành"), rồi tên đứng riêng giữa hai dấu phẩy ("…, Bến Thành, …"), rồi tên nhiều chữ nằm giữa câu. Trùng thì lấy đoạn nằm sau (địa chỉ viết từ nhỏ tới lớn).
- Không ghi tỉnh mà ghi phường đủ loại, và phường đó chỉ có ở một tỉnh: tự chọn tỉnh đó.
- Nhận đủ: dòng xanh **"Đã tự nhận: Phường …, Tỉnh …"** (BO tự điền, chưa chọn tay).
- Mới nhận ra tỉnh mà chưa có phường: ô Phường viền vàng, dòng nhắc "Chọn phường / xã để giao đúng."
- **Ô chữ chỉ giữ số nhà, tên đường**: tên phường / quận / tỉnh nhận ra được cắt khỏi ô (có hay không có dấu phẩy: "45 Tân Lập Đông Hòa Hồ Chí Minh" → ô chữ "45 Tân Lập", ô chọn Thành phố Hồ Chí Minh / Phường Đông Hòa). Dán (nút Dán, Ctrl + V, Dán & nhập tự động) thì cắt ngay; gõ tay thì cắt khi rời ô. Tên đứng ngay sau số nhà mà không có "Phường / P." ("12 Bến Thành") coi là tên đường, giữ lại.
- **Lựa chọn giữ nguyên** khi chữ không còn tên (xóa "Hồ Chí Minh" khỏi ô không mất tỉnh / phường). Chỉ đổi khi chữ nhận ra tỉnh / quận / phường khác lựa chọn, hoặc xóa trắng ô; bỏ chọn bằng nút × của ô chọn.

## Chuỗi địa chỉ lưu vào đơn

- **Chuỗi** = số nhà, tên đường (chữ đã cắt tên) + tên phường, (quận), tỉnh **còn thiếu** — ghép ngay khi gõ, rời ô không đổi chuỗi (bấm Tạo đơn / Lưu ngay sau đó không lệch nháp). Chữ đã có tên đó (kể cả viết tắt) thì không thêm lần nữa. Vd nhập "9 Pasteur" rồi chọn Phường Bến Thành → lưu "9 Pasteur, Phường Bến Thành, Thành phố Hồ Chí Minh".
- Dòng **"Sẽ lưu: …"** dưới ô hiện đúng chuỗi sẽ lưu khi chuỗi khác chữ đang nhập.
- Đổi lựa chọn tỉnh / phường: đoạn tên cũ (đứng riêng giữa dấu phẩy) bị bỏ khỏi chữ rồi ghép tên mới.
- In phiếu, nhãn giao hàng, copy, Google Maps, Excel vẫn dùng chuỗi như trước.

## Mã hành chính

- `{ kind: "new" | "old", province, district?, ward }` (mã số theo danh mục; `district` chỉ có ở địa chỉ cũ). Chỉ lưu khi đã chọn đủ: tỉnh + phường, thêm quận với địa chỉ cũ.
- Đơn cũ chưa có mã: mở Sửa đơn, BO tự nhận từ chữ. Chữ đã ghi đủ tên thì lưu mã khi bấm Lưu. Chỉ đổi mã (chữ giữ nguyên) thì BE lưu lặng lẽ, không ghi lịch sử.
- Đơn gửi lại (khiếu nại) chép mã của đơn gốc. Chọn "Khách đã có" thì điền địa chỉ + mã của đơn gần nhất.
- BE chỉ kiểm dạng mã (`be/src/common/address-area.ts`), không tra danh mục. Mã dùng sau này cho việc nối hãng vận chuyển (SPX…) hoặc tính phí theo tỉnh.

## Dán & nhập tự động

- **Nút "Dán" trên ô địa chỉ**: lấy chữ trong bộ nhớ tạm (xuống dòng đổi thành dấu phẩy), dán vào ô rồi tự nhận tỉnh / phường như khi gõ.
- **Nút "Dán & nhập tự động"** ở đầu mục Khách hàng (Tạo / Sửa đơn): mở hộp dán tin nhắn của khách (tự lấy sẵn bộ nhớ tạm nếu trình duyệt cho phép), xem trước từng ô **Tên khách / Số điện thoại / Email / Khách đặt qua / Địa chỉ giao** (nhận ra / "Chưa nhận ra"), bấm **"Điền N ô vào form"**. Chỉ điền ô nhận ra được, ô khác giữ nguyên; địa chỉ ghép gọn "số nhà, tên đường, Phường …, Tỉnh …" kèm mã (`tidyAddress`); điền SĐT thì bỏ chọn "Khách đã có" để BO nhận lại theo SĐT; Sửa đơn không đổi kênh đặt.
- Cách đọc (`bo/src/lib/orders/paste.ts`, `parseCustomer`):
  - Có nhãn: `Tên:` / `Họ tên:` / `Người nhận:`, `SĐT:` / `ĐT:` / `Phone:` / `Zalo:`, `Email:`, `Địa chỉ:` / `Đ/c:` / `Giao tới:`, `Đặt qua:` / `Kênh:` / `Nguồn:`.
  - Không nhãn: SĐT là dãy 10 số (0… hoặc +84…, có thể có dấu cách / chấm / gạch; lưu dạng `0944 889 900`), email theo dạng `a@b.c`; phần còn lại dòng nào có số nhà / từ chỉ đường, phường, quận… hoặc tên tỉnh là địa chỉ, dòng ngắn toàn chữ là tên. Tên và địa chỉ chung một dòng (vd "Ngô Thanh Vy 12 Lê Lợi…") thì tách ở chỗ bắt đầu số nhà.
  - Bỏ lời chào ("Chị ơi", "Hello shop"), dòng đặt hàng ("em đặt 2 cây vanilla nhé"), lời cảm ơn; "giao về / ship tới …" thì phần sau là địa chỉ.
  - Kênh đặt theo từ khóa: Zalo; Facebook / FB / Messenger; "tại cửa hàng"; "gọi điện"; Instagram / TikTok / Shopee → Khác.
- Trình duyệt chặn đọc bộ nhớ tạm (Safari, http): hộp vẫn mở, dán tay bằng Ctrl+V / giữ để dán.

## Dữ liệu

- Nguồn: [provinces.open-api.vn](https://provinces.open-api.vn) (`/api/v2/?depth=2` mới, `/api/v1/?depth=3` cũ), tải ngày 16/12/2026. Lưu gọn ở `bo/src/lib/address/data/new.json` (90 KB) và `old.json` (295 KB). Build thành chunk riêng (gzip 27 KB + 80 KB), chỉ tải khi mở ô địa chỉ, không gọi API ngoài lúc chạy.
- Đã sửa theo Nghị quyết 202/2025: nguồn ghi Quảng Ninh, Bắc Ninh, Đồng Nai là "Thành phố", BO đổi lại "Tỉnh".
- Danh mục cũ là bản cuối trước sáp nhập (đã gồm các lần nhập phường 2023–2024, vd Quận 3 không còn Phường 13).
- Cập nhật dữ liệu: tải lại hai file JSON trên rồi chuyển sang dạng `[mã, tên, [con…]]` như file hiện có (script tạm, không để trong repo).
- Không tải được dữ liệu: ô báo lỗi, vẫn lưu được chữ đã nhập (không có mã).

## Kiểm thử

- `bo/e2e/logic/address.spec.ts`: dữ liệu (34 / 3.321 / 63), tự nhận địa chỉ mới / cũ / viết tắt / thiếu tỉnh, ghép chuỗi không lặp, bỏ tên cũ khi đổi lựa chọn, cắt tên khỏi chữ không dấu phẩy (giữ tên đường trùng tên phường), giữ lựa chọn khi chữ bớt tên.
- `bo/e2e/logic/paste-customer.spec.ts`: đọc tin nhắn nhiều dòng / có nhãn / một dòng / tên dính địa chỉ, kênh đặt, họ trùng từ chỉ đường (Ngô, Tô…), định dạng SĐT.
- `bo/e2e/address.spec.ts`: Tạo đơn (tự nhận, tự chuyển địa chỉ cũ, chọn tay, đơn lưu chuỗi + mã), Cài đặt › Địa chỉ lấy hàng, Dán & nhập tự động + nút Dán của ô địa chỉ; địa chỉ không dấu phẩy (dán / gõ / Ctrl + V, xóa tên tỉnh khỏi chữ vẫn giữ lựa chọn, đơn lưu chuỗi gọn + mã, mở Sửa đơn).
- `be/test/address-area.e2e-spec.ts`: đơn lưu / sửa / bỏ mã, mã sai dạng → 400, địa chỉ mới bỏ `district`, Cài đặt lưu `sender.area`.
