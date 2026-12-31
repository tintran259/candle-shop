# Đơn hàng

**Đường dẫn:** `/orders`, mở đơn `?order=<id>`, tạo đơn `?order=new`

**Mục đích:** theo dõi đơn từ lúc đặt tới khi giao xong. Quy trình đầy đủ ở [Workflow](../workflow.md).

**Bắt đầu trống:** không còn đơn mẫu, bỏ nút Dữ liệu mẫu. Chưa có đơn thì trang ghi "Chưa có đơn hàng nào." kèm nút **Tạo đơn hàng đầu tiên**.

## Trạng thái

| Trạng thái | Nghĩa | Nút bước tiếp | Hủy được |
|---|---|---|---|
| Chờ thanh toán (đơn trả sau: **Chờ xác nhận**) | Khách chưa trả cọc hoặc tiền / đơn trả sau chưa chốt | Xác nhận đã thanh toán ([xem / sửa số tiền đã nhận](#xác-nhận-tiền-đã-nhận); đơn trả sau: **Xác nhận đơn**, không thu tiền) | Có |
| Đã thanh toán (đơn cọc, đơn trả sau: **Đã xác nhận**) | Đã nhận cọc hoặc đủ tiền / đơn trả sau đã chốt. Giữ nguyên liệu | Bắt đầu làm | Có |
| Đang làm | Xưởng đang đổ và ủ hương | Đã làm xong | Có |
| Chờ giao | Đã làm xong | Giao cho vận chuyển (chọn đơn vị, nhập mã vận đơn); đơn Shop tự giao: **Bắt đầu giao** | Có |
| Đang giao | Bên vận chuyển đang giao | Khách đã nhận, Giao không thành | Không |
| Giao không thành | Giao lỗi, chờ quyết định | Giao lại, Hoàn về | Không |
| Đang hoàn về | Hàng đang về shop | Đã nhận lại hàng | Không |
| Đã hoàn về | Hàng đã về shop | Gửi lại đơn | Có |
| Hoàn tất | Khách đã nhận, đã thu đủ tiền | | Chỉ khi [nhập trùng](#đơn-nhập-trùng) |
| Đã hủy | Đơn đã hủy | | |

## Trang danh sách

- **Thẻ thống kê:** Chờ thanh toán, Cần làm (kèm số đơn trễ hạn), Chờ giao, Giao lỗi cần xử lý, Còn phải thu.
- **Tab trạng thái:** có số đếm từng trạng thái, gồm cả 3 trạng thái giao hàng lỗi. Tab không đủ chỗ thì nằm trong nút **…**. Tab của trạng thái chờ shop xử lý (Chờ thanh toán / Chờ xác nhận, Đã thanh toán, Giao không thành, Đã hoàn về) còn đơn thì có **chấm màu nhấn + chữ đậm** — cùng danh sách với số trên menu Đơn hàng (`attentionStatuses` trong `lib/orders/labels.ts`), kể cả tab nằm trong nút **…**.
- **Trên đường dẫn:** tab, tình trạng thanh toán, sắp xếp, trang (`?status=&payment=&sort=&page=`) — tải lại hoặc gửi link vẫn giữ.
- **Bộ lọc:** tìm theo mã đơn, mã vận đơn, tên không dấu, số điện thoại (chỉ gõ ký tự đặc biệt như `%` thì không ra đơn nào); lọc tình trạng thanh toán (Chưa thanh toán, Đã cọc, Đã thanh toán đủ, Chờ hoàn tiền, Đã hoàn tiền); khoảng ngày đặt.
- **Đơn sỉ:** nút **Đơn sỉ** (điện thoại: **Chỉ đơn sỉ** trong bảng Lọc) chỉ hiện [đơn sỉ](#đơn-sỉ), `?wholesale=1`. Đơn sỉ có nhãn **Đơn sỉ −20%** cạnh mã đơn.
- **Sắp xếp:** Mới đặt nhất, Sắp tới hạn làm (chỉ đơn chưa làm xong, trừ khi chọn riêng một tab trạng thái), Giá trị cao nhất.
- **Bảng:** mã đơn, khách, sản phẩm, ngày làm xong kèm cảnh báo hạn, thanh toán, trạng thái (kèm đơn vị vận chuyển và mã vận đơn), tổng tiền. Màn hẹp: xem [common.md](./common.md#màn-hẹp).
- **Lọc ở BE** (`GET /admin/orders/page`, `orderPageQuery` / `localOrderPage` trong `lib/orders/filters.ts`): BO chỉ nhận đơn của trang đang xem + tổng, số trên tab và thẻ thống kê từ BE; ô tìm đợi ngừng gõ 0,3 giây; đang tải giữ trang cũ (mờ đi). Đơn của trang lấy bản trong máy nếu có, nên vừa sửa / chuyển bước là bảng đổi ngay rồi tải lại trang ở nền.
- **Chọn nhiều đơn** bằng ô đầu dòng: hiện thanh "Đã chọn N đơn" với nút **Chuyển bước** ([mục dưới](#chuyển-bước-hàng-loạt)), **In N đơn** (phiếu đơn hoặc nhãn giao hàng), **Xuất Excel** và **Bỏ chọn**. Bấm ô chọn không mở đơn. Đổi tab hoặc bộ lọc thì bỏ chọn.
- **Xuất Excel** ở đầu trang: xuất mọi đơn khớp bộ lọc (không chỉ trang đang xem), xem [Xuất Excel](#xuất-excel).
- **Trên điện thoại (dưới 576px):**
  - Đầu trang: bỏ dòng mô tả; nút **Excel** (menu Xuất Excel / Tải file mẫu / Nhập Excel) + **Tạo đơn hàng** một hàng.
  - Thẻ thống kê thành **dải thẻ nhỏ cuộn ngang** (`components/stat-strip.tsx`, xem [common.md](./common.md#mẫu-dùng-chung-trên-điện-thoại)).
  - Bộ lọc: ô tìm + nút **Lọc** (số bộ lọc đang bật) → bảng lọc trượt từ dưới lên: Thanh toán, Ngày đặt (Hôm nay / 7 ngày qua / Tháng này + Từ ngày / Đến ngày), Sắp xếp; đổi là lọc ngay, nút **Xem n đơn** đóng bảng, **Xóa bộ lọc** (`components/orders/order-filter-sheet.tsx`).
  - Mỗi đơn một thẻ: mã + tổng tiền, khách + SĐT, ảnh nhỏ + sản phẩm "1× Moon Morning, 2× …" (tối đa 2 dòng), địa chỉ giao (một dòng), trạng thái + thanh toán + "Xong 25/12 · Còn 3 ngày". Bảng không có dòng tiêu đề.
- **Chi tiết đơn trên điện thoại** (thẻ tiến trình, `components/orders/order-process.tsx` + `styles/order-process.css`): nút bước tiếp theo cả hàng trên cùng, các nút phụ (Sửa đơn, Hủy đơn, Giao không thành…) hai nút một hàng; 6 bước **nằm ngang** (tên bước chữ nhỏ, chỉ ngày; dự kiến ghi "~25/12"); mốc Đặt / Làm xong / Còn thu cách nhau bằng khoảng trắng (bỏ dấu chấm bị lơ lửng khi xuống dòng).

## Hình thức thanh toán

| Hình thức | Thu lúc đặt | Thu khi giao | Bước đầu của đơn |
|---|---|---|---|
| **Cọc x%** | Cọc x% tiền hàng (x điền sẵn theo Cài đặt, sửa được 1–99% cho từng đơn) | Phần còn lại + phí giao | Chờ thanh toán → Đã thanh toán khi nhận cọc |
| **Trả đủ** | Toàn bộ tổng đơn | — | Chờ thanh toán → Đã thanh toán khi nhận đủ |
| **Trả sau** | Không thu gì | Toàn bộ tổng đơn (Khách đã nhận thì ghi đã thu đủ) | **Chờ xác nhận** → bấm **Xác nhận đơn** → **Đã xác nhận** (giữ nguyên liệu như đơn đã cọc) |

- Đơn lưu lại % cọc đã chọn; hủy đơn lỗi do khách thì giữ đúng % đó (trên tiền hàng).
- Trả sau: khối Thanh toán của đơn ghi "Khách trả toàn bộ khi nhận hàng", tình trạng thanh toán **Trả khi nhận hàng** (lọc được ở danh sách). Hủy đơn trả sau chưa thu gì thì không hỏi lỗi do ai.
- Sửa đơn không đổi hình thức thanh toán.

## Tạo đơn hàng

Drawer 2 cột trên màn rộng: form bên trái, tóm tắt dính bên phải.

| Khối | Trường | Quy tắc |
|---|---|---|
| Khách hàng | Hồ sơ có sẵn, tên, SĐT, email, kênh đặt, địa chỉ ([ô địa chỉ](./address.md): tự nhận tỉnh / phường, địa chỉ mới / cũ); nút [Dán & nhập tự động](./address.md#dán--nhập-tự-động) điền tên, SĐT, email, kênh đặt, địa chỉ từ tin nhắn của khách | SĐT trùng hồ sơ thì tự nhận ra khách. Khách bị chặn thì hỏi lại trước khi tạo |
| Sản phẩm | Nến có sẵn, Nến theo yêu cầu, số lượng | Sản phẩm đang ẩn vẫn chọn được, có nhãn "Đang ẩn". Thiếu nguyên liệu cho cả đơn thì hỏi lại, vẫn nhận được ([Thiếu nguyên liệu](#thiếu-nguyên-liệu)) |
| Giao hàng | Phương thức, phí vận chuyển (khách trả), đơn vị vận chuyển, ngày xưởng làm xong | Phí tự điền theo phương thức, sửa được cho đơn này. Đơn vị vận chuyển chọn từ [Cài đặt](./settings.md#đơn-vị-vận-chuyển), lúc giao chọn sẵn đơn vị này. Mặc định xong sau 3 ngày |
| Thanh toán | Mã giảm giá, hình thức **Cọc / Trả đủ / Trả sau**, ô **% cọc** (khi Cọc), kênh thanh toán (Trả sau: "Khách trả bằng"), **Đã nhận tiền** (Trả sau: **Xác nhận đơn luôn**), mã giao dịch (không có khi Trả sau) | % cọc điền sẵn theo Cài đặt, sửa được cho đơn này (khác Cài đặt thì ghi "Cài đặt: 50%"). Tóm tắt đơn: Cọc → "Cọc 30% tiền hàng khi đặt" + "Thu nốt khi giao"; Trả sau → "Thu khi nhận hàng" toàn bộ. Áp mã thì dưới ô hiện số tiền giảm và luật thật của mã (vd "TET2027 −80%, tối đa 300.000 ₫, chỉ nến có sẵn"), không lấy mô tả tự gõ |
| Ghi chú | Ghi chú của khách, ghi chú nội bộ, Mã thiệp lời chúc (chỉ Tạo đơn — tạo xong tự gắn thiệp, xem [greetings.md](./greetings.md)) | |

**Nến theo yêu cầu:** popup chọn công thức từ Kho, giá nhập tay — xem [mục dưới](#nến-theo-yêu-cầu).

**Công thức tiền:**

```
Tổng = Tạm tính − Giảm giá + Phí giao
Cọc  = (Tạm tính − Giảm giá) × % cọc của đơn, không gồm phí vận chuyển; làm tròn tới nghìn đồng, ít nhất 1.000 ₫
       Vd 300.000 ₫ hàng + 30.000 ₫ phí giao, cọc 50% = 150.000 ₫; phí giao thu cùng phần còn lại khi giao
```

**Đơn lỗ:** tiền hàng sau giảm giá (Tạm tính − Giảm giá, không tính phí giao, giống lãi gộp) so với giá vốn nguyên liệu các dòng theo giá nhập hiện tại. Thấp hơn vốn thì khung tổng tiền báo đỏ **Đơn lỗ X ₫**; lãi dưới mức tối thiểu ở Cài đặt thì báo cam **Lãi chỉ Y%**. Chỉ cảnh báo, vẫn tạo / lưu được đơn.


### Nến theo yêu cầu

Thay popup Tự phối nến (bỏ trang Thủ công 22/12/2026). Nút **Nến theo yêu cầu** ở mục Sản phẩm mở popup (`components/orders/custom-candle-modal.tsx`):

- **Bên trái — công thức 1 cây:** cùng khung với form [Sản phẩm › Công thức](./products.md#công-thức): Hũ (gram sáp tự điền theo hũ), Sáp (một hoặc nhiều loại, % từng loại), Tinh dầu (tỉ lệ theo gram sáp, % từng mùi), Nguyên liệu khác (bấc, nắp, màu, trang trí, bao bì…). Số tồn cạnh từng nguyên liệu.
- **Bên phải — tóm tắt:**
  - **Mô tả gửi xưởng** tự điền theo công thức (vd "Hũ gốm trụ 150ml · 120 g sáp: Sáp đậu nành 50% + Sáp dừa 50% · Tinh dầu Vanilla (8%) · Bấc cotton"), sửa được (khắc chữ, lời nhắn… ghi ở đây); đã sửa tay thì có nút **Dùng mô tả theo công thức**.
  - **Giá 1 cây** nhập tay (bắt buộc). Dưới ô: "Vốn X" theo giá nhập bình quân, **Thấp hơn vốn** (đỏ) / **lãi Y%** (cam khi dưới mức tối thiểu), nút **Gợi ý** = vốn × hệ số ở Cài đặt, không thấp hơn mức lãi tối thiểu, làm tròn lên 5.000 ₫ — chỉ điền khi bấm.
  - Nguyên liệu cho 1 cây "cần / dùng được" (phần đơn khác đang giữ không tính là còn), **Kho đủ làm N cây**.
- **Thêm vào đơn · giá**: dòng tên "Nến theo yêu cầu", mô tả, giá, công thức (`recipe`). Số lượng không vượt số cây Kho làm được. Bấm **Sửa công thức** trên dòng để mở lại (công thức dựng lại từ `recipe`).
- **Công thức** lưu riêng cho nến đó trên đơn, hiện ở chi tiết đơn. Giữ và trừ Kho theo đúng công thức này; hủy đơn đã làm thì vào [Sản phẩm hủy đơn](./cancelled-products.md) kèm mô tả + công thức.
- **Đơn cũ** (tạo bằng Thủ công) giữ nguyên mô tả, giá, công thức; lựa chọn từng bước cũ (`craft`) chỉ còn để đọc (nhận nến có chữ khắc khi hủy đơn). BE không ghi `craft` cho đơn mới.
- Mã giảm giá phạm vi **Chỉ nến theo yêu cầu** chỉ tính các dòng này.
- **Điện thoại** (< 768px): popup thành tấm trượt gần full màn hình — chỉ phần nội dung cuộn, Hủy / Thêm vào đơn cố định ở đáy (chia 1 : 2), dòng nhắc chỉ hiện khi có lỗi. Gram sáp và Tỉ lệ tinh dầu xuống hàng riêng kèm nhãn ("Gram sáp cho 1 cây", "Tỉ lệ theo gram sáp"), form sản phẩm cũng vậy.

### Đơn sỉ

Bán sỉ cho đại lý. Nút **Tạo đơn sỉ** ở đầu trang Đơn hàng (`?order=new-wholesale`), hoặc chọn **Bán lẻ / Bán sỉ** ở khối Sản phẩm khi tạo / sửa đơn. Đang có đơn nháp thì nút ẩn, chỉ còn **Tiếp tục đơn nháp**. Đơn sỉ thanh toán, làm, giao, giữ / trừ Kho như đơn thường và tính vào báo cáo.

- **Chiết khấu** (0–90%) cho cả đơn, điền sẵn % của lần xuất [Bảng giá sỉ](./price-list.md) gần nhất trên trình duyệt này (chưa xuất lần nào: 20%). Lưu ở `Order.wholesale`, trống = đơn lẻ.
- **Giá từng dòng** tính và làm tròn như Bảng giá sỉ (`lib/orders/wholesale.ts`):

| Dòng | Giá lẻ | Giá sỉ |
|---|---|---|
| Nến có sẵn | Giá niêm yết, không lấy giá khuyến mãi | Giá lẻ − % |
| Nguyên liệu bán lại | Giá nhập × đơn vị bán + % lời của Bảng giá sỉ | Giá lẻ − % |
| Nến theo yêu cầu | Giá bạn đặt | Giữ nguyên, không trừ % |

- **Sửa giá từng dòng:** gõ thẳng vào ô giá. Đổi % thì dòng đã sửa tay giữ nguyên; nút **Về giá sỉ …** trả về giá tự tính. Giá thấp hơn giá nhập thì dòng báo đỏ **Dưới giá vốn**, vẫn tạo được đơn. Đơn sỉ không báo "Lãi chỉ Y%", chỉ báo khi cả đơn lỗ.
- **Nguyên liệu** (nút chỉ có ở đơn sỉ): sáp bán theo kg, tinh dầu theo 100 ml, hũ theo cái, số lượng là số nguyên. Dòng có `OrderItem.unit` và `recipe` = lượng trừ Kho cho 1 đơn vị, nên giữ Kho, báo thiếu, trừ lúc Bắt đầu làm và giá vốn tính chung với nến. Không tính vào công suất xưởng. Nguyên liệu chưa có giá nhập thì tự nhập giá bán.
- **Mã giảm giá:** không dùng cùng đơn sỉ. Chuyển sang Bán sỉ thì bỏ mã; BE từ chối nếu gửi cả hai.
- **Chuyển về Bán lẻ:** các dòng chưa sửa tay về giá bán hiện tại, dòng nguyên liệu giữ lại.
- **Hủy đơn:** nguyên liệu bán lại luôn hoàn về Kho, kể cả khi nến đã làm xong hoặc làm hỏng (trừ hàng hoàn về bị hỏng). Đơn chỉ có nguyên liệu thì không hỏi đã làm chưa.
- **Nhập Excel** không nhận dòng nguyên liệu: đơn có dòng này sửa trong BO.

### Vật dụng kèm đơn

(23/12/2026) Khối **Vật dụng kèm đơn** ở Tạo / Sửa đơn (`components/orders/order-form/supply-fields.tsx`) cho hộp đóng gói, thiệp… đi kèm cả đơn.

- **Thêm vật dụng mặc định:** thêm cả danh sách ở [Cài đặt › Vật dụng kèm đơn](./settings.md#các-mục-cài-đặt); vật dụng đã có trên đơn thì không thêm trùng. Chưa có danh sách thì nút mờ, rê chuột có hướng dẫn. Link **Sửa danh sách mặc định** mở Cài đặt ở tab mới (không mất đơn đang nhập).
- **Thêm vật dụng:** chọn thêm nguyên liệu khác trong Kho (chỉ nguyên liệu theo dõi tồn), sửa số lượng, xóa từng dòng. Mỗi vật dụng là một thẻ (`components/orders/supply-rows.tsx`, dùng chung với Cài đặt): hàng 1 chọn vật dụng + Xóa, hàng 2 Số lượng + công tắc **Tính tiền khách**, hàng 3 giá hoặc "Tặng khách · shop chịu X". Cuối khối: "Tính khách X · Shop chịu Y".
- **Tính tiền khách** (bật): ô **Giá 1 cái** điền sẵn **Giá bán** của nguyên liệu ở Kho (mục Bán kèm đơn); chưa đặt Giá bán thì gợi ý giá nhập × hệ số gợi ý giá (Cài đặt), làm tròn lên nghìn — không dùng giá nhập. Sửa được; giá × số lượng cộng vào **tạm tính** (cọc tính trên cả phần này; mã giảm giá vẫn chỉ xét các dòng nến). Vd 3 hũ 240.000 ₫ + hũ trứng 30.000 ₫ tính khách → đơn 270.000 ₫.
- **Tặng** (tắt): tổng đơn không đổi, shop chịu giá nhập.
- Dù tính khách hay tặng, giá nhập × số lượng luôn cộng vào **giá vốn** của đơn → Lãi gộp ở chi tiết đơn, Lãi trên Dashboard và cảnh báo lãi thấp / lỗ khi tạo đơn đều tính cả vật dụng. Tóm tắt đơn liệt kê từng vật dụng (giá hoặc "Tặng") và dòng "Vật dụng tặng: shop chịu X". Giá gợi ý của sản phẩm / nến theo yêu cầu vẫn tính cho 1 cây, không cộng vật dụng.
- **Kho:** như nguyên liệu của nến — đơn Đã thanh toán giữ, Bắt đầu làm trừ (phiếu "Theo đơn hàng"), hủy chưa làm thì hoàn. Thiếu thì hỏi lại như nến.
- Đổi được cùng sản phẩm (trước khi Bắt đầu làm), lịch sử ghi "Vật dụng kèm đơn: …". Sau đó khối chỉ đọc.
- Đơn lưu `supplies` (`{ materialId, name, quantity, price? }[]`, tên chụp lúc tạo; `price` có = tính tiền khách, giá 1 đơn vị). Chi tiết đơn hiện dòng **Vật dụng kèm đơn** dưới sản phẩm.

### Gửi đơn

- Bấm **Tạo đơn**: form khóa, nút quay vòng, **chờ BE nhận** rồi mới báo "Đã tạo đơn …", xóa nháp và mở chi tiết đơn (mã đơn do BE cấp).
- BE từ chối / lỗi: báo "Chưa tạo được đơn: …", form và nháp giữ nguyên để sửa rồi bấm lại.
- **Sửa đơn** (nút Lưu thay đổi) cũng vậy: chờ BE nhận rồi mới báo đã lưu và đóng form; lỗi thì báo "Chưa lưu được thay đổi: …", giữ nguyên phần vừa sửa.
- Bấm nhiều lần chỉ gửi một lần. Đang gửi thì chưa đóng form được.
- Mất mạng: form vẫn chờ, tự gửi lại khi có mạng (cùng `Idempotency-Key`, không ghi trùng).

### Thiếu nguyên liệu

- **Tạo / sửa đơn:** Kho không đủ (sau khi trừ phần đang giữ, dùng hàng có sẵn) thì cảnh báo và hỏi "Cần mua thêm …" → **Vẫn nhận đơn** / **Lưu nháp, sang Kho** (đơn đang nhập thành [đơn nháp](#đơn-nháp), chưa tạo; nhập kho xong bấm Tiếp tục đơn nháp) / **Xem lại**. Không chặn. Sửa đơn chỉ có **Vẫn lưu** / **Xem lại**. Nhập Excel không hỏi.
- **Nến theo yêu cầu** đi cùng luồng: đặt quá số cây Kho làm được thì dòng sản phẩm ghi "Kho chỉ đủ N cây, cần mua thêm", vẫn bấm Tạo đơn được và hỏi như trên.
- **Trang Kho** có thẻ **Cần mua cho đơn đã nhận**: tổng phần thiếu để làm hết các đơn đã xác nhận mà chưa làm; hết thiếu thì tự ẩn.
- **Bắt đầu làm:** còn thiếu thì báo từng nguyên liệu thiếu bao nhiêu (cần, còn) kèm nút **Sang Kho nhập hàng**; không nhập ngay trong đơn. Đơn giữ nguyên trạng thái, có nhãn **Thiếu hàng**; nhập đủ rồi bấm lại Bắt đầu làm. Số còn đã trừ phần giữ cho các đơn xác nhận trước. BE vẫn kiểm lại, thiếu là chặn.
- Code: `hooks/use-start-order.ts`, `components/orders/short-list.tsx`, `order-form/use-submit.tsx`, `components/inventory/purchase-panel.tsx`; BE nhận `allowShort`.

### Đơn nháp

Form tạo đơn tự lưu nháp mỗi khi nhập (khách, sản phẩm, nến theo yêu cầu, giao hàng, thanh toán, ghi chú), để admin đóng ra làm việc khác rồi quay lại làm tiếp.

- Tạo đơn xong hoặc bỏ nháp thì xóa nháp trên BE **ngay** (không đợi 1 giây như lúc gõ) — tải lại trang không mở lại nháp của đơn vừa tạo.
- **Đóng form** (nút **Lưu nháp**, dấu ×, phím Esc, bấm ra ngoài) không hỏi nữa, giữ nguyên nháp và báo "Đã lưu nháp đơn". Nút ở trang Đơn hàng đổi thành **Tiếp tục đơn nháp**.
- **Mở lại:** form điền lại đủ, có dòng "Đang tiếp tục đơn nháp lưu lúc …" kèm nút **Bắt đầu đơn mới** (xóa nháp, form trống, gồm cả tỉnh / phường đã chọn). Nến có sẵn lấy lại tên, ảnh, giá hiện tại; nến theo yêu cầu giữ công thức, mô tả và giá lúc chọn. Ngày làm xong đã qua thì lấy ngày gợi ý mới.
- **Bỏ đơn** (chân form): hỏi lại rồi xóa nháp.
- **Tạo đơn xong** (BE đã nhận) thì xóa nháp.
- **Mở từ hồ sơ khách** ("Tạo đơn cho khách này") khi đang có nháp: form điền khách đó, báo "Đang có đơn nháp của …" kèm nút **Mở đơn nháp**. Nhập đơn mới sẽ thay nháp cũ.
- Một nháp cho cả BO, lưu trên trình duyệt đang dùng (chưa có BE). Nháp không giữ nguyên liệu và không tính lượt mã giảm giá; kiểm tra Kho và mã chạy lại lúc tạo đơn.
- Sửa đơn có sẵn không lưu nháp, đóng khi có thay đổi vẫn hỏi "Bỏ các thay đổi?".

## Sửa đơn

Nút **Sửa đơn** trên thẻ tiến trình, mở cùng form với Tạo đơn (đường dẫn `?edit=<id>`). Không có ở đơn Hoàn tất và Đã hủy.

| Trạng thái | Sửa được |
|---|---|
| Chờ thanh toán, Đã thanh toán | Mọi thứ: khách, địa chỉ, sản phẩm, số lượng, nến theo yêu cầu, giao hàng, phí giao, ngày làm xong, mã giảm giá, ghi chú |
| Từ Đang làm trở đi | Khách, địa chỉ, giao hàng, phí giao, ngày làm xong, ghi chú. Sản phẩm khóa vì nguyên liệu đã trừ Kho; muốn đổi thì hủy đơn rồi tạo mới |

- **Tiền:** tạm tính, giảm giá, tổng tự tính lại. Đơn Chờ thanh toán: khoản đang chờ thu đổi theo tổng mới (cọc theo % lúc tạo đơn, trên tiền hàng). Đơn đã thu tiền: các khoản đã thu giữ nguyên, phần còn phải thu đổi theo tổng mới.
- **Thu dư:** tổng mới thấp hơn số đã thu thì khối Thanh toán báo "Thu dư, cần hoàn" và có nút **Ghi nhận đã hoàn phần dư** (bắt buộc ảnh chứng từ).
- **Nguyên liệu:** đơn Đã thanh toán giữ theo sản phẩm mới; khi sửa, phần đơn này đang giữ được tính là còn dùng được cho chính nó.
- **Mã giảm giá:** đổi mã thì trả lượt mã cũ, tính lượt mã mới. Giữ mã cũ thì bỏ qua hạn dùng và số lượt.
- **Lịch sử:** ghi "Sửa đơn" kèm từng thay đổi. Không đổi gì thì không ghi.
- Số điện thoại mới chưa có hồ sơ thì tạo hồ sơ khách vãng lai như lúc tạo đơn.

## Chi tiết đơn

| Khối | Nội dung | Thao tác |
|---|---|---|
| Đầu drawer | Mã đơn, tên khách | Nút **In**: In phiếu đơn, In nhãn giao hàng |
| Tiến trình | Trạng thái, hạn, 6 bước kèm thời gian, lý do giao lỗi | Bước tiếp theo, Hủy đơn, các nút giao hàng lỗi |
| Sản phẩm | Các dòng, mô tả nến theo yêu cầu, công thức 1 cây, tạm tính, giảm giá, phí, tổng, giá vốn nguyên liệu và lãi gộp | |
| Khiếu nại | Nội dung, ảnh khách gửi, cách xử lý, link đơn gửi bù | Nút Khiếu nại trên thẻ tiến trình (đơn Hoàn tất) |
| Lịch sử | Mọi sự kiện kèm người làm và thời gian | |
| Thanh toán | Tiến độ thu, đã thu, còn phải thu, các khoản, số phải hoàn, ảnh chứng từ | Ghi nhận đã hoàn tiền |
| Khách hàng | Liên hệ, phân loại khách, số lần giao lỗi, link hồ sơ, hình thức giao, đơn vị vận chuyển, mã vận đơn | Đổi ngày làm xong (trước khi làm xong), sao chép mã vận đơn, Tra cứu, Sửa vận chuyển |
| Ghi chú | Ghi chú của khách, ghi chú nội bộ | Sửa ghi chú nội bộ |

**Giá vốn và lãi gộp:** giá vốn = nguyên liệu theo công thức × giá nhập ([Kho › Giá nhập](./inventory.md#giá-nhập)). Trước khi Bắt đầu làm là **ước tính** theo giá hiện tại; bấm Bắt đầu làm thì **chốt** theo giá nhập lúc trừ Kho. Lãi gộp = tạm tính − giảm giá − tiền hoàn do khiếu nại − giá vốn + (phí giao khách trả − phí trả đơn vị vận chuyển); chưa giao thì chưa tính phần vận chuyển. **Tỉ lệ %** = (tiền hàng − giá vốn) ÷ tiền hàng, như Dashboard; có chênh phí vận chuyển thì tách dòng "Lãi hàng · n%" và "Phí vận chuyển thu dư / shop chịu". Đơn hủy hiện tiền hàng giữ lại, nguyên liệu đã mất, phí trả đơn vị vận chuyển và **Lãi sau khi hủy**. Cách tính chung ở [Dashboard › Quy tắc lãi gộp](./dashboard.md#quy-tắc-lãi-gộp). Nguyên liệu chưa có giá nhập thì báo thiếu.

**Ngày làm xong:** lịch tô vạch theo số cây xưởng đã nhận mỗi ngày (xanh còn chỗ, cam gần đầy, đỏ vượt). Đổi sang ngày vượt công suất vẫn đổi được, có thông báo cảnh báo. Xem [Cài đặt › Xưởng](./settings.md).

## Chuyển bước hàng loạt

Bước nào không liên quan tới tiền và không phải nhập gì thì làm ngay ở danh sách:

- **Trên dòng / thẻ đơn:** nút tên bước kế tiếp dưới trạng thái. Bấm nút không mở chi tiết đơn.
- **Nhiều đơn:** chọn đơn › **Chuyển bước** → hộp xem trước ghi mấy đơn sang bước nào, đơn nào bỏ qua và vì sao → chạy lần lượt. Đơn bị BE từ chối không chặn các đơn sau, báo riêng ở cuối.

| Làm ngay được | Phải mở đơn |
|---|---|
| Xác nhận đơn (trả sau), Bắt đầu làm (đủ nguyên liệu), Đã làm xong, Bắt đầu giao (Shop tự giao), Khách đã nhận (đã thu đủ) | Xác nhận đã thanh toán, Khách đã nhận khi còn thu tiền, giao qua đơn vị vận chuyển, thiếu nguyên liệu / sản phẩm đã xóa, giao lỗi |

Code: `quickStep` trong `lib/orders/steps.ts`, `hooks/use-quick-steps.ts`, `components/orders/bulk-steps.tsx`.

## Xác nhận tiền đã nhận

Bấm **Xác nhận đã thanh toán** thì mở hộp có tổng đơn và ô **Số tiền đã nhận**, điền sẵn số đang chờ (cọc hoặc đủ). Khách chuyển khác thì sửa; hộp ghi ngay "Còn thu … khi giao", "Khách đã trả đủ" hoặc "Khách trả dư …, cần hoàn lại". Khác số dự kiến thì lịch sử ghi "Thực nhận … (dự kiến …)". Thiếu nguyên liệu ở bước này chỉ hiện nhãn **Thiếu hàng**, không hỏi lại.

## Đơn thử

Khối **Ghi chú** ở chi tiết đơn có công tắc **Đơn thử** (`Order.isTest`, `PATCH /admin/orders/:id/test`). Bật / tắt lúc nào cũng được, lịch sử có ghi.

- **Không tính vào:** Dashboard (doanh thu, lãi, số đơn, khách mới, việc cần xử lý, lịch xưởng), số liệu khách, số Đã đặt của sản phẩm, tổng đã giảm, thẻ Còn phải thu / trễ hạn, thông báo, số trên menu, điều kiện mã giảm giá theo khách.
- **Vẫn như đơn thường:** nằm trong danh sách và số trên tab (nhãn **Đơn thử**), giữ / trừ Kho, đếm lượt mã. Muốn hoàn Kho và trả lượt mã thì hủy đơn.
- Đơn không xóa được, để giữ lịch sử và phiếu kho.

## Vận chuyển

### Giao cho vận chuyển

Đơn **Shop tự giao**: nút là **Bắt đầu giao**, bấm là sang Đang giao luôn, không hỏi mã vận đơn và phí (trừ khi Cài đặt bắt buộc mã cho Shop tự giao). Sửa được sau ở Sửa vận chuyển. Đơn vị khác thì như dưới.

Đơn Chờ giao bấm **Giao cho vận chuyển** thì mở popup:

- **Thu hộ (COD):** số khách còn phải trả, để nhập đúng khi tạo đơn trên app đơn vị vận chuyển. Đã trả đủ thì ghi "Không thu hộ".
- **Đơn vị vận chuyển:** đơn đã chọn đơn vị lúc tạo thì popup chỉ hiện tên đơn vị, không chọn lại (muốn đổi thì Sửa đơn trước khi giao). Đơn cũ chưa chọn đơn vị, hoặc đơn vị đã tắt ở Cài đặt, thì chọn trong popup. Sửa vận chuyển và Gửi lại đơn vẫn chọn được.
- **Phí trả đơn vị vận chuyển:** số shop trả bên vận chuyển cho lượt này, mặc định bằng phí giao khách trả, sửa được. Là chi phí, trừ vào lãi; phí vận chuyển khách trả không tính vào doanh thu. Nhập khác phí khách trả thì popup báo **"Shop chịu thêm …"** (phần chênh trừ vào lãi, không thu thêm của khách) hoặc **"Shop dư …"**. So trên tổng cả đơn: phí khách trả (gồm phí gửi lại) với phí đã trả mọi lượt.
- **Đơn vị vận chuyển:** các đơn vị đang dùng ở [Cài đặt › Đơn vị vận chuyển](./settings.md#đơn-vị-vận-chuyển).
- **Mã vận đơn:** bắt buộc nếu đơn vị đó bắt buộc mã (Shop tự giao thì không). Tự bỏ khoảng trắng, viết hoa. Mã đã dùng cho đơn khác chưa hủy thì báo "Mã này đã dùng cho đơn …".

Lưu xong đơn sang Đang giao, lịch sử ghi "Giao Hàng Nhanh · mã vận đơn …". Đơn lưu tên đơn vị và link tra cứu lúc giao, đổi Cài đặt sau đó không ảnh hưởng.

- **Sửa vận chuyển** (khối Khách hàng) khi đơn Đang giao, Giao không thành, Đang hoàn về: đổi đơn vị hoặc mã, lịch sử ghi mã cũ → mã mới.
- **Giao lại** (Giao không thành, hàng còn ở đơn vị vận chuyển) giữ đơn vị và mã vận đơn cũ.
- **Đã nhận lại hàng** có ô **Phí hoàn hàng** trả đơn vị vận chuyển (mặc định 0), cộng vào chi phí vận chuyển của đơn.
- **Gửi lại đơn** (hàng đã hoàn về shop) là lượt giao mới: popup Gửi lại đơn có phí gửi lại khách trả, phí trả đơn vị vận chuyển (mặc định bằng phí gửi lại), số thu hộ mới, dòng "Lần giao trước: …", chọn lại đơn vị (mặc định đơn vị lần trước) và nhập mã vận đơn mới. Mã của lần trước bị chặn. Lưu xong đơn sang thẳng Đang giao.
- **Tra cứu** mở trang tra cứu của đơn vị nếu Cài đặt có link.

### In đơn và nhãn giao hàng

Nút **In** ở đầu chi tiết đơn, hoặc chọn nhiều đơn trên danh sách rồi bấm **In N đơn**. Trình duyệt mở hộp thoại in, mỗi đơn một trang.

| Loại | Khổ giấy | Nội dung |
|---|---|---|
| Phiếu đơn | A5 | Người gửi, mã đơn, ngày đặt, khách, địa chỉ, hình thức giao, đơn vị và mã vận đơn, các sản phẩm (kèm mô tả nến theo yêu cầu), tạm tính, giảm giá, phí giao, tổng, đã thanh toán, còn phải thu, ghi chú của khách |
| Nhãn giao hàng | 100 × 150 mm (máy in nhiệt) | Tên shop, đơn vị và mã vận đơn, mã đơn, người gửi, người nhận (tên, SĐT, địa chỉ chữ to), nội dung hàng, ghi chú, số tiền thu hộ, "Hàng dễ vỡ" |

- Ghi chú nội bộ không in.
- Người gửi lấy ở [Cài đặt › Người gửi](./settings.md). In nhãn khi chưa có SĐT hoặc địa chỉ người gửi thì nhắc, vẫn in.
- Nhãn chưa có mã vạch. Đơn vị vận chuyển thường in nhãn riêng có mã vạch của họ; nhãn này dùng khi shop tự giao hoặc dán thêm.

### Xuất Excel

Nút **Xuất Excel** xuất danh sách đang lọc (hoặc các đơn đang chọn) ra file `don-hang-YYYY-MM-DD.xlsx` theo **mẫu sổ đơn của shop** (file "THÔNG TIN ĐƠN HÀNG"). Code: `bo/src/lib/orders/export.ts`, hook `bo/src/hooks/use-order-export.ts`.

**Trang "Thông tin"**: tiêu đề hồng, cố định cột STT + Tên khách và dòng tiêu đề, có bộ lọc. **Mỗi sản phẩm một dòng**: dòng đầu của đơn có đủ thông tin, các dòng sau của cùng đơn chỉ có sản phẩm / mùi / số lượng (để cộng Tổng bill không bị đếm trùng).

| Cột | Lấy từ |
|---|---|
| STT | Số thứ tự đơn trong file |
| TÊN KHÁCH HÀNG, SĐT, ĐỊA CHỈ | Khách, địa chỉ giao. Cột SĐT là ô chữ: giữ số 0 đầu, gõ thêm trong Excel cũng không mất |
| MẪU SẢN PHẨM | Tên sản phẩm hiện tại (nến theo yêu cầu: tên dòng, mặc định "Nến theo yêu cầu") |
| MÙI HƯƠNG | Nốt hương của sản phẩm; nến theo yêu cầu lấy phần cuối mô tả (vd "Vanilla 70% + Lavender 30%") |
| SỐ LƯỢNG | Số lượng của dòng sản phẩm |
| NGÀY GIAO | Đã giao → ngày Hoàn tất; Đang giao → ngày bàn giao; còn lại → ngày làm xong |
| TỔNG BILL | Tổng tiền đơn, gồm phí ship |
| PHÍ SHIP | Phí giao khách trả |
| HÌNH THỨC THANH TOÁN | Cách khách chọn trả: Trả full / Cọc n% / Trả khi nhận hàng (đã thu bao nhiêu xem cột ĐÃ THU) |
| TRẠNG THÁI ĐƠN | Chờ thanh toán, Đã thanh toán → Đã nhận đơn; Đang làm → Đang thực hiện; Chờ giao → Đã xong chờ giao; Đang giao; Hoàn tất → Đã giao; Giao không thành, Đang hoàn về, Đã hoàn về, Đã hủy |
| HÌNH THỨC GIAO | Đơn vị vận chuyển của đơn |
| TRẠNG THÁI CHUYỂN QUỸ | Tiền khách đã trả: đủ → ĐÃ CHUYỂN, một phần → CHUYỂN CỌC, chưa có → CHƯA CHUYỂN |
| ĐÃ THU | Tiền đã thu thật (trừ hoàn). Chỉ để xem, nhập lại file không đọc cột này |
| MÃ ĐƠN | Mã đơn (thêm so với sổ gốc) — để đối chiếu khi nhập lại file |

**Ô chọn (dropdown)** ở 6 cột: Mẫu sản phẩm, Mùi hương, Hình thức thanh toán, Trạng thái đơn, Hình thức giao, Trạng thái chuyển quỹ — áp tới dòng 1000 nên dòng thêm mới cũng có. Lựa chọn nằm ở **trang ẩn "Danh sách"**:

- Sản phẩm: mọi sản phẩm ở trang Sản phẩm.
- Mùi hương: tên ở trang Mùi hương + nốt hương của các sản phẩm.
- Hình thức thanh toán: Trả full, Cọc (% mặc định ở Cài đặt), Trả khi nhận hàng.
- Hình thức giao: đơn vị vận chuyển ở Cài đặt (muốn có "Ship SPX", "Ship grab" thì thêm ở Cài đặt › Đơn vị vận chuyển).
- Giá trị đang có trong file luôn được thêm vào danh sách. Gõ giá trị ngoài danh sách thì Excel cảnh báo nhưng vẫn cho giữ.

**Kiểu sổ đơn** (như file gốc): chữ Times New Roman, tiêu đề hồng đậm cao hơn, mọi ô có viền mảnh, dòng xen kẽ xám nhạt / trắng, căn giữa (Địa chỉ căn trái; Địa chỉ, Mẫu sản phẩm xuống dòng), dòng cao 25,5.

**Màu theo lựa chọn** (như ô chọn có màu của Google Sheets — màu này không theo file .xlsx tải từ Google Sheets nên BO tự đặt): chọn giá trị nào thì ô tô màu đó, bằng định dạng có điều kiện (chạy cả Excel lẫn Google Sheets; danh sách thả xuống của Excel không hiện màu, chọn xong ô mới đổi màu).

| Cột | Màu |
|---|---|
| Trạng thái đơn | Đã nhận đơn xanh dương · Đang thực hiện vàng · Đã xong chờ giao xanh ngọc · Đang giao cam · Đã giao xanh lá · Giao không thành đỏ · Đang hoàn về tím · Đã hoàn về xám · Đã hủy nền tối chữ trắng |
| Hình thức thanh toán | Trả full xanh lá · Cọc … (mọi %) vàng · Trả khi nhận hàng xanh dương |
| Trạng thái chuyển quỹ | ĐÃ CHUYỂN xanh lá · CHUYỂN CỌC vàng · CHƯA CHUYỂN đỏ |
| Mẫu sản phẩm, Mùi hương, Hình thức giao | Xoay vòng 8 màu nhạt theo thứ tự trong danh sách |

Bộ ghi Excel (`bo/src/lib/xlsx.ts`, không dùng thư viện) hỗ trợ: cố định cột / dòng (`freeze`), kiểu sổ (`book`, `minRows` kẻ sẵn dòng trống), cột chữ (`format: "text"`), căn trái / xuống dòng (`align`, `wrap`), ô chọn (`list`), màu theo giá trị (`colors`), trang ẩn (`hidden`). Kiểu ô tạo theo nhu cầu khi ghi (`styleBook`).

### Nhập Excel

Hai nút cạnh **Xuất Excel**:

- **Tải file mẫu** → `mau-don-hang.xlsx`: cùng cột, kiểu sổ, màu, ô chọn và trang "Danh sách" như file xuất, kẻ sẵn 50 dòng trống. Điền từ dòng 2.
- **Nhập Excel** → chọn file `.xlsx` (file mẫu, file đã xuất, hoặc sổ đơn cũ cùng tên cột). Đọc trang "Thông tin" (không có thì trang hiện đầu tiên), tìm dòng tiêu đề trong 10 dòng đầu.

Code: đọc file `bo/src/lib/xlsx-read.ts` (không thư viện, giải nén bằng `DecompressionStream`), hiểu từng đơn `bo/src/lib/orders/import.ts`, chạy `bo/src/lib/orders/import-run.ts`, hộp thoại `bo/src/components/orders/order-import.tsx` (danh sách `order-import-list.tsx`: bảng trên máy tính, thẻ trên điện thoại).

**Tách đơn:** dòng có một trong các ô của đơn (tên, SĐT, địa chỉ, ngày, bill, thanh toán, trạng thái, hình thức giao, chuyển quỹ) hoặc Mã đơn khác dòng trên là **đơn mới**; dòng chỉ có sản phẩm / mùi / số lượng là sản phẩm tiếp theo của đơn phía trên. Một ô có nhiều mẫu cũng được: `1 Christmas Tree, 2 Santa Egg` (tách theo `,` `;` `+` xuống dòng; tên sản phẩm có dấu phẩy thì khớp cả ô trước).

**Đọc từng ô:**

| Cột | Cách hiểu |
|---|---|
| MẪU SẢN PHẨM | Khớp tên ở trang Sản phẩm (không phân biệt hoa thường / dấu). Không có → lỗi |
| MÙI HƯƠNG | Ghi vào Ghi chú nội bộ: "Nhập từ Excel · Mùi hương: Mẫu – Mùi; …" |
| SĐT | Excel bỏ số 0 đầu (9 số) → tự thêm lại |
| NGÀY GIAO | Ngày Excel hoặc chữ có dd/mm(/yyyy) ("Trước 24/12") → ngày làm xong. Không đọc được → cảnh báo, lấy hôm nay (đơn có sẵn: giữ) |
| TỔNG BILL | Gồm phí ship. Tiền hàng = bill − phí ship, **chia lại đơn giá** theo tỉ lệ giá bán (giá đang giảm nếu có), làm tròn xuống; phần lẻ vào phí giao — tổng đơn đúng bằng bill. Tiền hàng khác giá bán → cảnh báo. Trống → giá bán |
| PHÍ SHIP | Phí giao khách trả. Trống (hoặc sổ cũ không có cột): phần bill **cao hơn giá bán** tính là phí ship, có cảnh báo — ghi 0 nếu không thu ship. Lớn hơn bill → lỗi |
| HÌNH THỨC THANH TOÁN | Trả full / Cọc n% (% riêng của đơn) / Trả khi nhận hàng. Sổ cũ: cột tên THANH TOÁN, chữ "Chưa thanh toán" vẫn nhận. Trống ở đơn mới → Trả khi nhận hàng |
| TRẠNG THÁI CHUYỂN QUỸ | Khác "CHƯA CHUYỂN" = đã nhận tiền (cọc / đủ). Trống: Trả full → đã nhận, Cọc → chưa |
| TRẠNG THÁI ĐƠN | Chữ của sổ hoặc nhãn BO. "Đã nhận đơn" = Đã thanh toán nếu đã nhận tiền, không thì Chờ thanh toán. Giao không thành / hoàn / hủy không chuyển bằng file (cảnh báo) |
| HÌNH THỨC GIAO | Tên hoặc mã đơn vị vận chuyển ở Cài đặt. Không có → lỗi (thêm ở Cài đặt › Đơn vị vận chuyển) |
| MÃ ĐƠN | Có → cập nhật đơn đó (không có đơn mã này → lỗi). Trống → tạo đơn mới |

**Xem trước:** bảng từng đơn — Tạo mới / Cập nhật SCxxx / Lỗi, khách, sản phẩm, tổng, trạng thái đích, lỗi (đỏ) và cảnh báo (vàng). Đơn **lỗi bị bỏ qua**, đơn khác vẫn nhập. Bấm **Nhập n đơn** → bảng kết quả từng đơn (mã đơn, Đã tạo / Đã cập nhật / Không đổi / Lỗi, trạng thái, ghi chú). Nhập xong nên Xuất Excel lại để có Mã đơn.

**Đơn mới** đi như Tạo đơn: hình thức giao đầu tiên đang bật, kênh Khác, thu tiền mặt, giữ Kho, tạo hồ sơ khách (khách đang bị chặn vẫn tạo được). Rồi **chuyển từng bước** tới Trạng thái đơn trong file như bấm tay: Đang làm trừ Kho, Chờ giao → Đang giao là bàn giao cho đơn vị vận chuyển, Hoàn tất ghi thu nốt.

**Đơn có Mã đơn:** ô trống giữ như cũ; sửa tên / SĐT / địa chỉ / ngày / hình thức giao / ghi chú mùi. Sản phẩm và tiền chỉ đổi khi đơn còn Chờ thanh toán / Đã thanh toán (đơn đã qua bước làm → cảnh báo, giữ nguyên). Trạng thái chỉ **tiến**, không lùi.

**Dừng giữa chừng:** bước nào lỗi thì dừng ở bước trước và báo lý do (vd đơn vị vận chuyển bắt buộc mã vận đơn → "Dừng ở Chờ giao", nhập mã ở trang đơn; Kho thiếu khi bắt đầu làm). Đơn vẫn được tạo / cập nhật.

Chế độ BE: một lệnh `POST /api/admin/orders/import` ([API](../api.md#nhập-đơn-từ-excel)), BE làm lần lượt từng đơn. Chế độ local (e2e): chạy bằng các thao tác của kho đơn hàng.

## Hủy đơn

Luôn phải nhập lý do, hủy xong thì trả lại lượt mã giảm giá. Đơn Đang làm có nến thủ công hoặc đã trừ Kho phải trả lời: chưa làm (hoàn nguyên liệu), đã làm xong (giữ lại bán), hoặc làm dở / hỏng (chỉ đơn toàn nến trưng bày, không hoàn). Đơn Chờ giao, hoặc hoàn về còn tốt, tự tính là đã làm xong. Nến giữ lại: nến theo yêu cầu sang [Sản phẩm hủy đơn](./cancelled-products.md), nến trưng bày cộng vào [Hàng có sẵn](./products.md#hàng-có-sẵn). Đơn đã thu tiền phải chọn lỗi do khách hay do shop; ô **Số tiền hoàn cho khách** tự điền gợi ý (lỗi shop hoàn hết, lỗi khách giữ cọc) và sửa được, 0 = không hoàn. Đơn đã hủy chưa ghi hoàn có nút **Đổi số tiền hoàn** ở khối Thanh toán (`components/orders/refund-due-modal.tsx`). Chi tiết ở [Workflow mục 4](../workflow.md#4-hủy-đơn) và [mục 5](../workflow.md#5-hoàn-tiền).

## Đơn nhập trùng

Không có xóa đơn (mất khoản thu, phiếu kho, lịch sử). Đơn ghi trùng xử lý như sau:

- **Lúc tạo đơn:** cùng số điện thoại vừa có đơn **giống hệt sản phẩm và số lượng** trong 24 giờ (không kể đơn hủy, đơn gửi bù; không kể giá) thì hỏi "Có thể trùng với đơn …" → **Xem lại** / **Vẫn tạo đơn**. Chỉ hỏi, không chặn. Nhập Excel không hỏi.
- **Đã Hoàn tất cả hai đơn** mà thực tế chỉ làm và giao một lần: mở đơn thừa, bấm **Hủy do nhập trùng**, chọn đơn đúng (cùng khách, đã làm hoặc đã giao — đơn chưa làm thì hủy chính đơn đó; đơn giống sản phẩm được chọn sẵn; khác sản phẩm thì cảnh báo). Đơn thừa:
  - thành **Đã hủy**, lý do "Nhập trùng với đơn …"; không khôi phục lại được;
  - mọi khoản thu chuyển Thất bại (không tính), bỏ phí trả vận chuyển → không vào doanh thu, lãi, số đơn, số đã bán; số liệu của ngày đã hoàn tất cũng giảm theo;
  - hoàn về Kho đúng lượng đã trừ theo phiếu của đơn, trả lại lượt mã giảm giá.
- Không có nút khi đơn đã có khiếu nại, đã hoàn tiền, hoặc là đơn gửi bù. Đơn chưa hoàn tất thì dùng **Hủy đơn**.
- Đã làm và giao thật cả hai thì là hai đơn thật, không dùng nút này.

Code: `bo/src/lib/orders/duplicates.ts`, `components/orders/duplicate-modal.tsx`, `be/src/orders/order-duplicate.service.ts`.

## Hoàn tất đơn

Bấm **Khách đã nhận** đồng nghĩa đã thu đủ. Đơn còn phần chưa thu thì hỏi xác nhận rồi tự ghi khoản thu.

## Giao hàng lỗi

Xem [Workflow mục 6](../workflow.md#6-giao-hàng-lỗi).

## Khiếu nại sau khi giao

Xem [Workflow mục 7](../workflow.md#7-khiếu-nại-sau-khi-giao).

## Việc của BE

**Trạng thái mới:** `producing`, `ready`, `delivery_failed`, `returning`, `returned`. BE hiện chỉ có PENDING, PAID, SHIPPING, COMPLETED, CANCELLED.

**Trường mới trên đơn:**

| Trường | Ý nghĩa |
|---|---|
| `cancelOutcome` | `returned`: chưa làm, hoàn Kho. `stocked`: đã làm xong, giữ lại bán (Sản phẩm hủy đơn / Hàng có sẵn). `consumed`: làm dở / hỏng, đơn toàn nến có sẵn |
| `cancelFault` | `customer` hoặc `shop` |
| `refundDue` | Số phải hoàn lúc hủy |
| `refund` | `amount`, `images`, `note`, `at`, `by` |
| `deliveryAttempts`, `deliveryIssue` | Số lần giao không thành của lượt hiện tại, lý do gần nhất. Gửi lại đơn thì đếm lại |
| `returnCondition`, `returnNote` | `good` hoặc `damaged`, ghi chú khi nhận lại |
| `resendFee` | Tổng phí gửi lại đã cộng vào `shippingFee` và `total` |
| `items[].recipe` | Công thức 1 cây của nến theo yêu cầu lúc tạo đơn |
| `supplies` | Vật dụng kèm đơn `{ materialId, name, quantity, price? }[]` — `price` có = tính tiền khách (cộng vào tạm tính), không có = tặng; luôn giữ / trừ / hoàn Kho, vào giá vốn |
| `materialCost` | Giá vốn nguyên liệu (gồm vật dụng kèm đơn) chốt lúc Bắt đầu làm |
| `carrier` | `{ id, name }` đơn vị vận chuyển chọn lúc tạo đơn. Sửa đơn đổi được khi chưa giao cho vận chuyển |
| `shippingCost` | Tổng phí shop đã trả đơn vị vận chuyển (mọi lượt giao, phí hoàn hàng). Chưa giao thì không có |
| `shipment` | Lượt giao hiện tại: `carrierId`, `carrier` (tên), `trackingCode`, `trackingUrl`, `cost` (phí trả đơn vị vận chuyển lượt này), `at`. Gửi lại đơn thì thay bằng lượt mới, lịch sử giữ mã cũ. Mã vận đơn không trùng giữa các đơn chưa hủy |
| `complaints[]` | `reason`, `images`, `resolution` (`resend`, `refund`, `none`), `refundAmount`, `replacementId`, `replacementCode`, `at`, `by` |
| `replacementFor` | `{ id, code }` của đơn gốc, có ở đơn gửi bù |
| `payments[].kind = "refund"` | Khoản hoàn một phần (thu dư, khiếu nại): số âm, kèm `images`, `note` |

**Quy tắc phía server:**

- Hủy đơn trả lại lượt mã giảm giá trong cùng transaction.
- `PATCH /api/orders/:id`: sửa theo đúng quy tắc mục Sửa đơn (khóa sản phẩm từ Đang làm), tính lại tiền, đổi lượt mã, ghi lịch sử.
- `POST /api/orders/:id/complaints`: gửi bù thì tạo đơn 0 ₫ trong cùng transaction.
- Bấm Khách đã nhận thì ghi khoản thu phần còn lại.
- Ảnh chứng từ hoàn tiền upload như ảnh khác, không lưu `data:` URL.
- Tính số giữ và trừ Kho theo [inventory.md](../inventory.md#7-số-lượng-tối-đa--trừ-kho-theo-đơn).

## Chưa có

Đơn từ web.

## Kiểm thử

Cách chạy và độ phủ chung ở [testing.md](../testing.md).

**Đã có test:**

- `wholesale`, `logic/wholesale`, `e2e-be/wholesale`, `be/test/wholesale`: đơn sỉ — giá theo %, dòng sửa tay, nguyên liệu theo kg / 100 ml / cái, cảnh báo dưới vốn, nháp, sửa đơn, lọc, trừ và hoàn Kho khi hủy, gửi bù.

- `be/test/orders-page.e2e-spec.ts`: trang đơn + tổng, số theo trạng thái, lọc thanh toán / trạng thái, tìm tên không dấu, số điện thoại, mã đơn; `scope=active` (đơn hủy chưa thu bị bỏ, đơn hủy còn phải hoàn vẫn giữ), lọc theo SĐT / mã đơn / id, Tổng quan (`dashboard`, `firstDays`), tổng đã giảm. `bo/e2e-be/orders.spec.ts` "Trang Đơn hàng lọc ở BE": chỉ nhận một trang, tìm mã đơn khi ngừng gõ, tab gửi trạng thái lên BE.

- `order-changes`: sửa đơn Đã thanh toán bớt hàng rồi ghi nhận hoàn phần dư, sửa đơn đã Bắt đầu làm (khóa sản phẩm), không đổi gì thì không ghi lịch sử, đơn Hoàn tất không có nút Sửa đơn, khiếu nại gửi bù (đơn 0 ₫, link hai chiều, nhãn trên bảng), khiếu nại hoàn một phần (bắt buộc chứng từ).
- `workshop-cost`: ngày làm xong gợi ý theo công suất, cảnh báo vượt và nút dùng ngày còn chỗ, đổi ngày sang ngày đầy, giá vốn ước tính rồi chốt khi Bắt đầu làm.
- `logic/ready-stock`, `e2e-be/short-stock`, `be/test/ready-stock`: nhận đơn khi thiếu, giữ nháp sang Kho, danh sách cần mua, báo thiếu lúc Bắt đầu làm, lấy và trả hàng có sẵn.
- `logic/duplicates`, `order-changes`, `e2e-be/order-duplicate`, `be/test/order-duplicate`: cảnh báo đơn giống trong 24 giờ, hủy do nhập trùng (tiền, Kho, lượt mã, các trường hợp chặn).
- `logic/order-changes`: quy tắc sửa đơn, tính lại tiền, thu dư, mã giảm giá, đơn gửi bù, ghi khiếu nại, khoản hoàn một phần.
- `payment-plans`: % cọc điền sẵn theo Cài đặt, sửa 30% thì tiền cọc và đơn lưu đúng; Trả sau không thu lúc đặt, Chờ xác nhận → Xác nhận đơn → Đã xác nhận, danh sách ghi Trả khi nhận hàng.
- `orders-create`: tạo đơn cho khách có sẵn, khách mới, khách bị chặn; mã giảm giá; cọc; đã nhận tiền; mã đơn theo ngày; lịch sử; đóng khi đang nhập thì lưu nháp.
- `order-draft`: đóng giữ nháp, nút Tiếp tục đơn nháp, tải lại trang vẫn còn, giá sản phẩm lấy lại giá hiện tại; Bắt đầu đơn mới (xóa cả tỉnh / phường); Bỏ đơn; tạo đơn xong xóa nháp; bấm đúp Tạo đơn chỉ một đơn; mở từ hồ sơ khách khi đang có nháp.
- `price-guards` (Nến theo yêu cầu): vốn theo công thức, giá dưới vốn báo đỏ, Gợi ý giá, mô tả tự điền, thêm vào đơn rồi Sửa công thức mở lại đúng hũ / gram / giá. Hàm dùng chung `e2e/support/custom-candle.mjs`.
- `orders-cancel`: tạo đơn Nến theo yêu cầu qua popup, Bắt đầu làm trừ Kho, hủy đơn đang làm hỏi đã làm chưa, hoàn Kho, Kho thiếu thì chặn.
- `orders-decisions`: công thức, giữ nguyên liệu, thu đủ khi hoàn tất, trả lượt mã, hoàn tiền kèm ảnh, giao hàng lỗi, gửi lại đơn (nhập mã vận đơn mới, sang thẳng Đang giao).
- `shipping`: giao cho vận chuyển (báo thu hộ, bắt buộc mã, chặn mã trùng, lưu link tra cứu), mã trên bảng và tìm theo mã, sửa vận chuyển sang Shop tự giao, khách không nhận hàng hoàn về rồi gửi lại đổi sang đơn vị khác (chặn mã cũ, thu hộ cộng phí gửi lại), in nhãn và phiếu đơn, nhắc thiếu người gửi, chọn nhiều đơn in hàng loạt, xuất Excel theo tab, thêm đơn vị vận chuyển có link tra cứu, chọn đơn vị lúc tạo đơn rồi lúc giao chỉ hiện tên (không chọn lại) và báo shop chịu thêm khi phí trả đơn vị cao hơn phí khách trả.
- `logic/shipping`: link tra cứu, chuẩn hóa mã, mã trùng, tiền thu hộ, tìm theo mã vận đơn, nội dung file Excel đơn hàng.
- `orders-list`: thẻ thống kê, lọc thanh toán, khoảng ngày, tìm số điện thoại, sắp xếp giá trị, tab dồn vào nút …, đổi ngày làm xong, ghi chú nội bộ, đơn đã làm xong không đổi ngày, sản phẩm đang ẩn có nhãn khi tạo đơn.
- `logic/orders`: tình trạng thanh toán, số tiền hoàn theo lỗi khách / lỗi shop, thứ tự trạng thái, hủy được khi nào, nhãn hạn làm xong, bộ lọc và sắp xếp.
- `logic/discounts`: áp mã khi tạo đơn, tổng tiền và tiền cọc.
- `price-guards`: thêm sản phẩm bán thấp hơn vốn vào đơn thì báo Đơn lỗ.
- `logic/price-guards`: tiền hàng sau giảm giá không tính phí giao, thấp hơn vốn / lãi thấp; cọc ít nhất 1.000 ₫, không quá tổng, đơn 0 ₫ hoặc 0% thì không cọc.
- `logic/money`: cọc tính trên tiền hàng không gồm phí giao, tiền giữ lại khi khách hủy sau khi đã gửi lại.
