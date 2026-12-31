# Thiệp lời chúc

Khách viết lời chúc + ảnh, chọn mẫu thiệp trên web. Shop in mã QR thành thẻ nhỏ, gửi kèm hũ nến. Người nhận mở camera quét mã là đọc được thiệp. Miễn phí kèm đơn nến.

Giai đoạn 1 (31/12/2026): lời chúc + tối đa 3 ảnh. Chưa có video.

## Luồng

1. Khách vào web `/loi-chuc` (menu **Lời chúc**). Mục 01 hiện mẫu đang chọn + nút **Xem & đổi mẫu** mở **catalog** (modal, `template-catalog.tsx`): lọc Tất cả / Hằng ngày / Dịp lễ (`group` trong `templates/index.ts`), lưới bìa thu nhỏ, xem trước Bìa / Bên trong với lời chúc đang viết, nút **Dùng mẫu này** (điện thoại: bấm mẫu → xem trước, nút quay lại danh sách; Esc / bấm nền để đóng). Nhập Gửi tới / Ký tên / Lời chúc (≤ 300 ký tự, có mẫu câu gợi ý), thêm ảnh (nén trên máy: cạnh dài ≤ 1600px, WebP). Có xem trước Bìa / Bên trong.
2. Bấm **Tạo thiệp** → thiệp **nháp** + màn hình kết quả:
   - mã thiệp `XXXX-XXXX`;
   - mã QR (chỉ hình QR, không chữ phụ): chấm tròn, mắt định vị đỏ, huy hiệu lửa ở giữa — xem [Mã QR](#mã-qr);
   - nút Chép mã, Tải ảnh QR (PNG 1024px vẽ lại từ SVG, giữ nguyên kiểu);
   - nút **Chép tin nhắn & mở Zalo**: chép sẵn câu có mã thiệp, mở Zalo của shop (SĐT ở BO › Cài đặt). Zalo không cho điền sẵn tin nên khách tự dán;
   - **link sửa** `/loi-chuc/sua/<mã>#<mã sửa>`. Mã sửa nằm sau dấu `#` nên không gửi lên máy chủ web. Ai có link đều sửa được.
   Máy khách nhớ các thiệp đã tạo (localStorage), hiện "Thiệp bạn đã tạo trên máy này" cuối trang.
3. Khách gửi mã cho shop khi đặt nến. Ở BO, shop **gắn thiệp vào đơn**: nhập mã ở ô Mã thiệp khi Tạo đơn, ở trang Thiệp lời chúc (nút Gắn đơn, nhập mã đơn) hoặc trong chi tiết đơn (mục Thiệp lời chúc, nhập mã thiệp). Gắn đơn cho thiệp nháp thì thiệp **mở**.
4. Shop **In thẻ QR** (PDF), gửi kèm hũ nến.
5. Người nhận quét QR → `/thiep/<mã>`: bìa vừa màn hình, **buộc ruy băng satin đỏ** (dây dọc + ngang gặp nhau ở góc dưới trái, nơ ở chỗ gặp — `ribbon.tsx`). Chạm để mở: nơ phồng rồi bung rơi, bốn đoạn dây tuột ra bốn phía, bìa nhấc lên mờ dần (~1,25 giây) → bên trong. Xem lại bìa thì không buộc ruy băng nữa; máy bật giảm chuyển động thì mở ngay → + "Ngọn nến này được đổ tay tại 2510 Candle · Xem các mẫu nến". Không quét được thì vào `/thiep`, gõ mã in dưới QR.

## Trạng thái

| Trạng thái | Người nhận mở link | Khách sửa | Ghi chú |
|---|---|---|---|
| Chờ gắn đơn (`draft`) | "Thiệp đang được chuẩn bị" — không lộ nội dung | Được (link sửa) | Quá **7 ngày** chưa gắn đơn thì tự xóa (cả ảnh) — BE dọn khi có thiệp mới, tối đa mỗi giờ một lần |
| Đã mở (`active`) | Đọc được, BE đếm lượt xem | Không (BE trả 409) | Thiệp shop tạo hộ mở ngay |
| Đã ẩn (`hidden`) | "Không tìm thấy thiệp" | Không | Mở lại được ở BO |

Bỏ gắn đơn không đổi trạng thái.

## Mẫu thiệp

6 mẫu kiểu đồ giấy thật. Thiết kế ở scratchpad lúc làm (design2.html); code ở `fe/src/components/greetings/templates/`.

| id | Tên | Bìa → bên trong |
|---|---|---|
| `thu-tay` | Thư tay | Phong bì kraft niêm sáp 2510, tem, dấu bưu điện → giấy viết thư: ảnh 1 thành polaroid dán băng keo, ảnh 2–3 xếp lệch phía sau; chữ viết tay mực xanh |
| `buu-thiep` | Bưu thiếp | Mặt ảnh (không có ảnh thì dùng ảnh hũ nến của shop) → mặt sau: tem, dấu bưu điện, dòng kẻ |
| `kraft` | Nhãn kraft | Giấy kraft, dây gai, con dấu mực đỏ có tên → phiếu đánh máy, ảnh ghim, dấu "Với thương mến" |
| `in-noi` | In nổi | Giấy cotton mép xơ, ly 2510 in chìm, tên ép kim đỏ → chữ serif, nhiều khoảng trắng |
| `valentine` | Valentine | Ảnh chủ shop gửi (`fe/public/greeting/valentine-bia.webp`, đã xóa chữ in sẵn) + chữ "Happy Valentine's Day" do web vẽ, tên người nhận → giấy kem, khung đỏ, nhành hoa |
| `tet` | Tết | Phong bao lì xì chủ shop gửi (`tet-bia.webp`, giữ nguyên chữ) + "gửi <tên>" ánh vàng → nền đỏ nhung, khung vàng, hai nhành đào |

Cách vẽ:
- Trang thiệp luôn gọi BE thật, kể cả khi `SHOP_MOCK=1` (không có thiệp mẫu). Thử trên máy: web phải chạy ở địa chỉ có trong `FRONTEND_URL` của BE (mặc định `http://localhost:3000`), không thì trình duyệt chặn (CORS) và form báo mất kết nối.
- Mỗi trang thiệp vẽ ở khung 390px (bìa cao 800px, bên trong cao theo nội dung). `Stage` (`stage.tsx`) phóng to / thu nhỏ theo chỗ hiển thị: ô chọn mẫu, xem trước, cả màn hình.
- Chữ thiệp dùng font riêng (`fe/src/lib/greeting-fonts.ts`): Patrick Hand, Dancing Script, IBM Plex Mono, Cormorant Garamond, Noto Serif Display — đều có dấu tiếng Việt, chỉ tải ở trang thiệp. Tên dài thì chữ nhỏ lại (`fit()`).

**Thêm mẫu:** thêm id ở `be/src/greetings/code.ts` (`TEMPLATES`), `fe/src/lib/greetings.ts`, `bo/src/lib/greetings/types.ts`; vẽ `Cover` / `Inside` rồi khai báo ở `templates/index.ts`.

## BO › Bán hàng › Thiệp lời chúc (`/greetings`)

- Lọc: Tất cả / Chờ gắn đơn / Đã mở / Đã ẩn. Tìm theo mã thiệp (gõ thường, có gạch hay dấu cách đều được), tên, mã đơn.
- Mỗi dòng: mã, người nhận, mẫu, người gửi, số ảnh, ai tạo; đơn hàng (nút Gắn đơn / mã đơn); trạng thái + "Tự xóa sau n ngày"; lượt xem.
- Thao tác: In thẻ QR; menu: Xem nội dung (kèm link người nhận), Mở trên web, Sửa nội dung, Ẩn / Mở lại, Xóa (xóa cả ảnh trên Cloudinary).
- **Tạo thiệp hộ khách**: thiệp mở ngay, nhập mã đơn thì gắn luôn. Ảnh chọn ở BO (cạnh ≤ 800px) gửi dạng data URL, BE tải lên.
- Chọn nhiều dòng → **In n thẻ QR**. Có thiệp chưa mở thì hỏi lại trước khi in.

Chi tiết đơn có mục **Thiệp lời chúc** (`components/greetings/order-greetings.tsx`):
- thiệp đã gắn (Xem / In thẻ QR / Bỏ gắn);
- ô nhập mã thiệp khách gửi + **Gắn thiệp**. Không thấy mã trong kho thì tải lại một lần (khách vừa tạo sau khi mở BO). Thiệp đang gắn đơn khác thì báo;
- **Tạo thiệp hộ khách**, mã đơn điền sẵn.

Form **Tạo đơn** có ô **Mã thiệp lời chúc** (mục Ghi chú, `components/orders/order-form/greeting-field.tsx`):
- gõ mã khách gửi (thường / có gạch / dấu cách đều được) → kiểm tra ngay: không có thiệp, thiệp đang gắn đơn khác, thiệp đang ẩn thì báo lỗi và không cho tạo đơn; đúng thì hiện "Thiệp gửi … · mẫu · trạng thái → mở khi tạo đơn";
- tạo đơn xong (đã có mã đơn) BO gắn thiệp vào đơn, thông báo "Đã tạo đơn … · gắn thiệp gửi …". Gắn lỗi thì đơn vẫn giữ, chỉ báo để gắn lại ở chi tiết đơn;
- sửa đơn không có ô này — gắn / bỏ gắn ở mục Thiệp trong chi tiết đơn.

Nút **Dán & nhập tự động** (form Tạo đơn) nhận mã thiệp trong tin khách dán: câu Zalo mẫu của web ("Mã thiệp: K7QM-2X9P"), link `/thiep/<mã>` / `/loi-chuc/sua/<mã>`, hoặc dạng `K7QM-2X9P` đứng riêng (phải có cả chữ lẫn số). Mã được lấy khỏi tin (không lẫn vào địa chỉ / ghi chú), hiện dòng **Mã thiệp** trong bảng xem trước và điền vào ô Mã thiệp (`takeGreetingCode` trong `bo/src/lib/orders/paste.ts`). Sửa đơn không nhận mã thiệp.

## In thẻ QR

`components/greetings/qr-tags-pdf.tsx`, @react-pdf tải riêng khi bấm.
- Khổ A4 dọc, 9 thẻ 55 × 85 mm mỗi trang, viền nét đứt để cắt, lỗ xỏ dây.
- Mặt trước: 2510 CANDLE, "Một lời chúc dành cho", tên người nhận, QR (~32 mm, mức sửa lỗi M, trên nền trắng), "Mở camera, quét để đọc lời chúc", mã chữ.
- Mặt sau (trang kế): nền đỏ rượu vang, logo, "Thắp một ngọn, dịu cả ngày", tên miền. Thứ tự từng hàng đảo ngược → in hai mặt **lật cạnh dài** thì trùng thẻ.
- QR dẫn tới `VITE_SITE_URL/thiep/<mã>` (mặc định web thật).

## Mã QR

Vẽ ở `fe/src/lib/qr-art.ts` (web) và `bo/src/lib/greetings/qr-art.ts` (thẻ in PDF) — hai bản giống nhau, sửa cả hai:
- mức sửa lỗi **H** (để chừa chỗ giữa cho logo, ô logo ~22% cạnh mã ≈ 5% diện tích);
- chấm dữ liệu **tròn** (đường kính 0,9 ô) màu nâu đậm `#2b241e`;
- ba mắt định vị **đỏ rượu vang** `#660b19`: viền bo 1 ô, tròng gần tròn — **đừng bo viền tròn hơn**: từ 1,4 ô trở lên bộ giải mã OpenCV không nhận ra mắt;
- giữa mã: **huy hiệu tròn đỏ** có ngọn lửa kem lõi vàng, quanh huy hiệu một vòng trắng (bỏ chấm có tâm nằm trong); nền trắng bo góc, lề 2 ô.

Đã thử quét bằng ZXing (lõi máy quét Android): đọc được từ 160px trở lên, thẻ PDF từ 100 dpi. OpenCV chập chờn với mọi kiểu (cả QR vuông thường) nên không dùng làm thước đo.

## Bảo mật, riêng tư

- Mã 8 ký tự không có I / O / 0 / 1: hơn 1 nghìn tỉ mã, đoán mò gần như không trúng. Thiệp nháp không lộ nội dung cho người chỉ có mã.
- Mã sửa: 18 byte ngẫu nhiên; DB chỉ giữ bản băm sha256, so bằng `timingSafeEqual`.
- Chống spam khi tạo trên web: ô bẫy bot + gửi dưới 3 giây → 400; mỗi IP tối đa 5 thiệp / giờ, 30 lần sửa / 10 phút → 429.
- `/thiep/*` và `/loi-chuc/sua/*`: `noindex` và chặn trong robots.txt. Ảnh chia sẻ link dùng ảnh chung của shop, không có tên người nhận.
- Ảnh: BE nhận data URL JPEG / PNG / WebP ≤ ~1 MB mỗi ảnh, tải lên Cloudinary thư mục `candle2510/greetings`. Thiếu `CLOUDINARY_*` thì giữ data URL. Kho ảnh tính ảnh thiệp là "đang dùng".

## Code

- BE `be/src/greetings/`: `code.ts` (mã, mã sửa, giới hạn IP), `photos.ts` (tải / xóa ảnh), `greetings.service.ts`, `greetings.module.ts`, `greetings.dto.ts`. Bảng `Greeting`, migration `greetings`. API: [api.md](../api.md#thiệp-lời-chúc).
- Web:
  - trang: `fe/src/app/loi-chuc/`, `fe/src/app/thiep/`;
  - component: `fe/src/components/greetings/`;
  - chữ: `fe/src/content/greetings.ts`;
  - gọi BE: `fe/src/lib/greetings.ts`.
- BO:
  - `bo/src/pages/greetings.tsx`;
  - `bo/src/components/greetings/`;
  - `bo/src/hooks/use-greetings.ts`;
  - `bo/src/lib/greetings/types.ts`.
- Test:
  - `be/src/greetings/code.spec.ts`;
  - `be/test/greetings.e2e-spec.ts`;
  - `bo/e2e/greetings.spec.ts`.
