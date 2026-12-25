# Sản phẩm trưng bày

**Đường dẫn:** `/products`, lọc sẵn theo danh mục `?category=<id>`, sửa `?edit=<id>`, thêm mới `?edit=new`, tạo từ nến hủy `?edit=from:<id>`, nhân bản `?edit=copy:<id>`

**Mục đích:** quản lý các mẫu nến hiện trên web để khách đặt, xưởng làm trong 2–3 ngày.

Sản phẩm trưng bày **không có số tồn thành phẩm**. Khách đặt thì xưởng làm mới, nguyên liệu tính theo công thức của sản phẩm.

**Bắt đầu trống:** không còn sản phẩm mẫu. Mọi sản phẩm tạo mới bằng cách chọn công thức từ Kho (mục Công thức), nên khách đặt là giữ và trừ đúng Kho. Bỏ nút Dữ liệu mẫu.

## Trang danh sách

- **Thẻ thống kê:** Sản phẩm, Đang bán, Đang giảm giá, Nổi bật.
- **Bộ lọc:** trạng thái (Tất cả, Đang bán, Tạm ẩn), tìm theo tên hoặc slug không dấu, danh mục, kích thước.
- **Sắp xếp:** mới nhất, bán chạy, nổi bật trước, giá tăng dần, giá giảm dần.
- **Đã đặt** (trước ghi "Đã bán"): BE đếm từ đơn mỗi lần đọc: số cây trên các đơn chưa hủy (gồm cả đơn chưa làm xong), không tính đơn gửi bù và nến theo yêu cầu. Hủy / sửa đơn thì đổi ngay.
- **Kiểu xem:** bảng hoặc lưới. Điện thoại mặc định lưới.
- **Trên từng dòng:** bật/tắt bán, bật/tắt nổi bật, **Nhân bản**, sửa. Xóa nằm trong drawer sửa hoặc khi chọn nhiều.
- **Chọn nhiều:** hiện, ẩn hoặc xóa hàng loạt.
- **Trên điện thoại (dưới 576px):** bỏ dòng mô tả; **Thêm sản phẩm** cả hàng, Xuất bảng giá / Xuất thẻ sản phẩm chia đôi hàng dưới; thẻ thống kê thành dải thẻ nhỏ cuộn ngang; trạng thái cả hàng, rồi ô tìm + nút **Lọc** (bảng lọc từ dưới lên: Sắp xếp, Danh mục, Concept, Kích thước; nút **Xem n sản phẩm**) + kiểu xem. Cảnh báo "n sản phẩm cần xem lại giá bán" có nút xuống hàng dưới nội dung. Xem [common.md](./common.md#mẫu-dùng-chung-trên-điện-thoại).

## Giá vốn

Giá bán (hoặc giá giảm nếu có) so với giá vốn công thức 1 cây theo **giá nhập bình quân hiện tại** trong Kho, không phải giá lúc tạo sản phẩm. Giá nhập tăng làm sản phẩm thấp hơn vốn, lãi dưới mức tối thiểu ở [Cài đặt](./settings.md), hoặc khách bỏ cọc thì lỗ (xem dưới) thì:

- Đầu trang có thông báo **N sản phẩm cần xem lại giá bán**, nút **Chỉ xem các sản phẩm này** để lọc (bấm lại **Xem tất cả**).
- Dưới giá trên bảng và thẻ lưới có nhãn **Thấp hơn vốn X ₫** (đỏ), **Bỏ cọc lỗ X ₫** hoặc **Lãi thấp Y%** (cam), rê chuột xem giá vốn và phép tính khi bỏ cọc.
- Không tự đổi giá; mở sản phẩm để xem gợi ý giá dưới ô Giá bán. Sản phẩm chưa có công thức không kiểm tra.
- Dưới ô giá có dòng "Khách cọc 50% rồi không nhận: cọc … − nguyên liệu … − ship … = còn / lỗ …", lỗ thì ghi giá thấp nhất để không lỗ.
- **Gợi ý giá** lấy mức cao nhất của: giá vốn × hệ số, mức đạt lãi tối thiểu, mức đủ bù khi khách bỏ cọc.

**Khách chỉ cọc rồi không nhận hàng:** cọc (% ở Cài đặt, trên giá bán) − nguyên liệu − **phí giao của phương thức mặc định** (phương thức đang bật đầu tiên ở Cài đặt › Phí vận chuyển) phải ≥ 0. Kiểm tra lúc đặt giá sản phẩm, không báo lúc tạo đơn (giá trên đơn đã theo giá sản phẩm). Giá thấp nhất để không lỗ = (nguyên liệu + phí ship) ÷ % cọc, làm tròn lên 5.000 ₫. Vd nguyên liệu 90.000 ₫, cọc 50%, phí giao 30.000 ₫ → bán 200.000 ₫ thì lỗ 20.000 ₫ khi khách bỏ cọc, cần từ 240.000 ₫.

## Drawer thêm, sửa

**Bố cục:** máy tính rộng (≥ 1200px) drawer 1120px, **hai cột** — trái khai báo sản phẩm (xem trước, thông tin cơ bản, công thức, phân loại, ảnh, hiển thị, số liệu); phải **Tóm tắt nguyên liệu** (tổng tiền) + **Giá** (giá bán, giá giảm), đứng yên khi cuộn để luôn thấy giá khi đổi công thức (`styles/product-drawer.css`). Màn hẹp hơn: một cột 680px (điện thoại cả màn hình), Tóm tắt + Giá nằm dưới phần công thức. Khối Giá và Phân loại ở `components/products/product-sections.tsx`. **Thẻ xem trước** đầu drawer (`product-preview.tsx`): ảnh bên trái; bên phải nhãn, tên, **giá dưới tên**, tag danh mục / concept (tên dài thì cắt "…"), thông số — drawer hẹp hay danh mục dài không đè lên giá.

| Khối | Trường | Quy tắc |
|---|---|---|
| Thông tin cơ bản | Tên, slug, mô tả | Slug tự tạo theo tên, không được trùng. Mô tả tối đa 2000 ký tự. Trên web: dòng trống = đoạn mới, xuống dòng một lần giữ nguyên dòng, dòng bắt đầu bằng `•` hoặc `-` thành danh sách (vd "Đặc điểm:" rồi "• Nốt đầu: Nho đen, lá chanh") |
| Giá (cột phải / dưới phần công thức) | Giá bán, giá giảm | Giá giảm phải thấp hơn giá bán. Dưới ô giá có Vốn · lãi và Gợi ý giá bán |
| Công thức | Hũ, sáp, tinh dầu, nguyên liệu khác — chọn thẳng từ Kho | Xem mục Công thức |
| Tóm tắt nguyên liệu | Mô tả, cỡ hũ, giá vốn, nguyên liệu trừ Kho, số cây Kho đủ làm | Chỉ xem. Nguyên liệu ghi "cần / **dùng được**" (tồn − phần đơn Đã thanh toán đang giữ, kèm "(giữ N)"; rê chuột xem tồn thực tế) và số cây Kho đủ làm tính theo phần dùng được — như khi tạo đơn. Tạo / sửa sản phẩm không giữ, không trừ Kho |
| Phân loại & đặc tính | Danh mục, concept, nốt hương, kích thước, thời gian cháy, trọng lượng | **Nốt hương** tự điền tên tinh dầu đã chọn ở phần Công thức (bỏ chữ "Tinh dầu" đầu tên, nhiều nhất đứng trước, không ghi %, vd "Lavender, Vanilla"); sửa tay thì giữ chữ đã sửa, nút **Dùng tên tinh dầu** điền lại. Không còn Độ thơm (Nhẹ / Vừa / Đậm, bỏ 04/12/2026). Danh mục bắt buộc, lấy từ trang [Danh mục](./categories.md), sản phẩm mới chọn sẵn danh mục đầu tiên đang hiện. Concept (dịp lễ) không bắt buộc, chọn nhiều, lấy từ trang [Concept](./concepts.md). Không còn ô Nhỏ / Vừa / Lớn — xem mục Cỡ lọc. Loại sáp tự suy ra |
| Hình ảnh | Nhiều ảnh, ảnh đầu là ảnh chính | Bắt buộc ít nhất 1 ảnh |
| Hiển thị | Đang bán, nhãn Mới, Nổi bật | Tắt Đang bán thì ẩn khỏi web |
| Số liệu | Đánh giá, số đã đặt | Chỉ xem khi sửa |

## Công thức

Thay trang Thủ công (bỏ 22/12/2026). Một khung chọn thẳng từ Kho (`components/formula/formula-editor.tsx`, dùng chung với popup [Nến theo yêu cầu](./orders.md#nến-theo-yêu-cầu) ở Đơn hàng), cho **1 cây**:

| Dòng | Cách nhập | Ghi chú |
|---|---|---|
| Hũ | Chọn một hũ trong Kho (loại Hũ & nắp, có **Loại hũ** + dung tích) | Dưới ô: "150ml · đổ 120 g sáp · cháy ~30 giờ" theo [Sáp đổ / Giờ cháy của hũ](./inventory.md#hũ-sáp-đổ-giờ-cháy). Nắp (không có loại hũ) chọn ở Nguyên liệu khác |
| Sáp | Chọn một hoặc nhiều loại sáp + **Gram sáp** | Gram sáp tự điền theo Sáp đổ của hũ (chưa nhập thì 80% dung tích, 1 ml ≈ 1 g); đổi hũ thì đổi theo, trừ khi đã sửa tay. Nhiều loại sáp: ô **%** từng loại (mặc định chia đều; hai loại thì sửa một bên, bên kia tự đủ 100); tổng khác 100% thì báo và chia theo tỉ lệ |
| Tinh dầu | Chọn một hoặc nhiều tinh dầu + **Tỉ lệ tinh dầu** (% theo gram sáp, mặc định 8%) | Lượng = gram sáp × tỉ lệ, vd "9,6 ml tinh dầu cho 120 g sáp". Nhiều mùi: ô % như sáp |
| Nguyên liệu khác | Thêm từng dòng: nguyên liệu + lượng cho 1 cây | Bấc, nắp, màu, trang trí, bao bì… Không trùng |

- **Bắt buộc** với sản phẩm mới: ít nhất một nguyên liệu ("Chọn ít nhất một nguyên liệu."). Dòng nguyên liệu khác thiếu nguyên liệu / lượng, hoặc chọn sáp mà không có gram, thì báo lỗi. Kiểm tra khi bấm Lưu (không kiểm tra theo từng phím); đang báo lỗi thì sửa tới đâu kiểm tra lại tới đó, đúng là lỗi tự mất.
- **Nhẹ khi gõ** (23/12/2026): khung chia thành các phần nhớ riêng (`components/formula/formula-rows.tsx`: Hũ / Sáp / Tinh dầu / Nguyên liệu khác) — gõ ở phần nào chỉ phần đó vẽ lại; Tóm tắt nguyên liệu, kiểm tra giá, Nốt hương và cột tóm tắt của popup Nến theo yêu cầu tính ở mức ưu tiên thấp (`useDeferredValue`) nên có thể chậm một nhịp sau khi gõ. Ô chọn nguyên liệu chỉ hiện tên khi đã chọn (số tồn, mức Sắp hết / Hết hiện trong danh sách).
- **Công thức trừ Kho** (`recipe`) = hũ × 1 + sáp chia theo % + tinh dầu chia theo % + nguyên liệu khác, cùng nguyên liệu thì cộng, làm tròn 0,1 (`lib/formula.ts`). Đây là dữ liệu duy nhất được lưu: mở lại sản phẩm thì khung dựng lại từ `recipe` theo loại nguyên liệu (hũ đầu tiên có loại hũ → Hũ, sáp → % theo lượng, tinh dầu → tỉ lệ + %, còn lại → Nguyên liệu khác). Sản phẩm cũ (lưu theo Thủ công), nến hủy đơn, đơn cũ mở lên đều đúng, không cần chuyển dữ liệu.
- **Tóm tắt nguyên liệu**: mô tả công thức (vd "Hũ gốm trụ 150ml · 120 g sáp: Sáp đậu nành · Vanilla (8%) · Bấc cotton"), "Hũ 150ml, 120 g sáp, cháy ~30 giờ", giá vốn nguyên liệu, nguyên liệu cho 1 cây (trừ Kho) kèm số dùng được, **Kho đủ làm N cây**.
- **Giá bán, Giá giảm** nằm **dưới** phần công thức (máy tính rộng: cột phải). Ngay dưới ô giá: "Vốn X · lãi Y%" so với giá thực bán (giá giảm nếu có), thấp hơn vốn báo đỏ, lãi dưới mức tối thiểu ở [Cài đặt](./settings.md) báo cam, kèm nút **Gợi ý giá bán**.
- **Tự suy ra, không chọn tay:**
  - loại sáp: tên các loại sáp đã chọn, nhiều nhất đứng trước, vd "Sáp đậu nành + Sáp dừa";
  - thời gian cháy để trống thì lấy Giờ cháy của hũ;
  - cỡ lọc theo dung tích hũ (mục dưới).
- **Thời gian cháy, Trọng lượng, Kích thước** (cạnh Nốt hương): trọng lượng là số gram (1–100.000), kích thước ghi tự do tối đa 60 ký tự (vd "8 × 8 × 9 cm", "Ø 7 × 8 cm"). Không bắt buộc; có thì hiện ở xem trước ("200 g · 8 × 8 × 9 cm"), bảng / lưới sản phẩm, bảng giá sỉ PDF và web (thẻ: kích thước · giờ cháy; trang chi tiết: dòng Kích thước, Trọng lượng; trọng lượng vào dữ liệu SEO `weight`).
- Bỏ `Product.build` (lựa chọn Thủ công cũ): lưu lại sản phẩm thì BE xóa trường này.

## Nhân bản

Nút **Nhân bản** (biểu tượng chép) trên từng dòng bảng / thẻ lưới mở drawer **Nhân bản sản phẩm** (`?edit=copy:<id>`) điền sẵn mọi thông tin + công thức của sản phẩm gốc (`copyProduct` ở `components/products/product-form.ts`):

- Tên thêm "(bản sao)", slug mới không trùng (đổi tên thì slug đổi theo).
- **Tạm ẩn** và bỏ **Nổi bật** để sửa xong (tên, mùi, ảnh…) mới bật bán.
- Cách nhanh để tạo nhiều mùi cùng một mẫu hũ: nhân bản rồi đổi tinh dầu + tên. Không đổi gì sản phẩm gốc; số đã bán / đánh giá của bản sao bắt đầu từ 0.

## Cỡ lọc (Nhỏ / Vừa / Lớn)

Bỏ khỏi form từ 16/12/2026 — chỗ hiển thị dùng **Kích thước** nhập tay. Trường `size` vẫn lưu để BO lọc kích thước ở trang Sản phẩm:

- **Tự suy ra** theo dung tích hũ khi lưu: ≤ 150ml Nhỏ, ≤ 220ml Vừa, lớn hơn là Lớn. Chưa chọn hũ thì giữ cỡ đã lưu (sản phẩm mới: Vừa).
- Web, thẻ, trang chi tiết, bảng giá sỉ không còn ghi "Cỡ nhỏ / vừa / lớn".

## Sản phẩm nháp

Giống [đơn nháp](./orders.md#đơn-nháp): form **Thêm sản phẩm** tự lưu nháp khi nhập (chờ ngừng gõ 0,4 giây), một bản cho cả BO.

- **Đóng form không hỏi, nháp vẫn giữ.** Nút đầu trang đổi thành **Tiếp tục sản phẩm nháp**; mở lại thì điền tiếp và báo "Đang tiếp tục sản phẩm nháp lưu lúc HH:mm DD/MM". Chân drawer ghi "Đã lưu nháp".
- **Bỏ nháp** (chân drawer, hỏi lại) xóa hẳn. **Thêm sản phẩm** thành công thì xóa nháp.
- Chân drawer trên điện thoại hai hàng: trên là "Đã lưu nháp" (dấu tích xanh) / "Có thay đổi chưa lưu" + Bỏ nháp / Xóa, dưới là Hủy + nút chính cao 44px (`components/products/product-drawer-footer.tsx` dùng chân drawer chung `DrawerFooter`). Máy tính một hàng như cũ.
- Nháp **không lên web**, không giữ / trừ Kho — chỉ là giá trị form. Ảnh chưa lưu (data URL) nằm trong nháp, bấm Thêm sản phẩm mới tải lên kho ảnh.
- Chỉ khi thêm mới: sửa sản phẩm và tạo từ nến hủy đơn không dùng nháp (sửa vẫn hỏi "Bỏ các thay đổi chưa lưu?").
- Chế độ BE lưu ở `GET` / `PUT` / `DELETE /api/admin/product-draft` (chung bảng `OrderDraft`, id `product`); chế độ local ở `localStorage` `bo-product-draft-v1`.

## Công thức và Kho

- **Giữ:** đơn nhận cọc hoặc đủ tiền thì giữ nguyên liệu theo công thức.
- **Trừ:** bấm Bắt đầu làm thì trừ theo công thức × số lượng.
- **Đổi công thức:** đơn đã bắt đầu làm không đổi, đơn chưa làm dùng công thức mới.
- **Sản phẩm cũ chưa có công thức:** vẫn bán được nhưng không giữ, không trừ Kho, có nhãn "Chưa có công thức". Sửa sản phẩm để thêm.

## Xóa sản phẩm

- **Còn đơn đang mở** (chưa Hoàn tất / Đã hủy) thì không xóa được, cả khi xóa hàng loạt: hộp Xóa chỉ báo mã đơn, BE trả 409. Lý do: nến có sẵn không chụp công thức trên đơn, sản phẩm mất thì đơn không trừ được Kho và giá vốn thành 0 ₫. Muốn ngừng bán thì tắt **Đang bán**.
- Đơn đã xong giữ tên, giá, giá vốn đã chốt nên xóa sản phẩm không ảnh hưởng.
- Đơn cũ lỡ mất sản phẩm: **Bắt đầu làm** và **gửi bù** bị chặn, báo tên sản phẩm; Sửa đơn để chọn sản phẩm khác.
- Code: BE `orders/order-usage.ts`, BO `lib/orders/usage.ts`, nút dùng chung `components/remove-button.tsx`. Test: BE `order-usage`, BO `remove-guards`, BE thật `product-remove`.

## Hàng có sẵn

Số cây đã làm xong còn ở shop (`Product.readyStock`), hiện "Có sẵn N cây" ở danh sách, sửa được ở ô **Có sẵn (cây)** trong drawer.

- **Tăng** khi hủy đơn đã làm xong (nến trưng bày), hoặc khi tạo sản phẩm từ nến hủy đơn (điền sẵn số cây).
- **Bắt đầu làm** lấy hàng có sẵn trước: phần đó không trừ nguyên liệu, số đã lấy ghi ở `OrderItem.fromStock`. Giá vốn của đơn vẫn tính đủ theo công thức, vì đơn hủy cũ không chịu phần này.
- Cây có sẵn đủ cả đơn thì không cần nguyên liệu: tạo đơn và Bắt đầu làm không báo thiếu, kể cả khi Kho đang âm vì đơn khác.
- Hủy đơn chưa làm, hủy do nhập trùng thì trả lại đúng số đã lấy.
- Chỉ dùng trong BO, web không hiện. Code: BE `orders/ready-stock.ts`, BO `lib/orders/materials.ts`.

## Tạo từ nến hủy đơn

Từ trang [Sản phẩm hủy đơn](./cancelled-products.md), drawer mở với tên, slug, giá, mô tả, ảnh, công thức đã điền sẵn và ghi rõ nguồn đơn hủy. Công thức lấy từ nến theo yêu cầu trên đơn (dựng lại thành Hũ / Sáp / Tinh dầu / Nguyên liệu khác); bản ghi cũ chưa có công thức thì admin tự nhập. Mặc định **tắt Đang bán** (chỉ có vài cây còn lại), xem lại rồi mới bật. Tạo thành công thì bản ghi hủy đơn đổi nhãn. Đóng drawer thì không đổi gì.

## Chỉnh ảnh

Mọi ô ảnh trên BO có nút **Chỉnh ảnh** (biểu tượng kéo), mở khung `components/form/image-crop-modal.tsx` (thư viện `react-image-crop`): **kéo các nút ở cạnh / góc khung để đổi cỡ** (giữ tỉ lệ thì chỉ có 4 nút góc; Tự do có thêm 4 nút cạnh), kéo giữa khung để di chuyển (phím mũi tên cũng được), xoay trái / phải 90° (xoay thì khung về cỡ lớn nhất), chọn **tỉ lệ khung** hoặc **Tự do**, **Đặt lại**. Phần ngoài khung bị làm tối; dưới khung hiện **cỡ ảnh sau khi cắt** (px) để biết còn đủ nét. Bấm **Áp dụng** thì cắt thẳng vào ảnh (data URL WebP, giữ nền trong suốt) — vẫn chờ bấm Lưu form mới tải lên kho ảnh. Vì cắt vào ảnh nên web, BO, ảnh chia sẻ đều hiện đúng khung đã chọn (không phụ thuộc Cloudinary tự cắt `g_auto`).

- **Cắt từ ảnh gốc:** ảnh vừa chọn được cắt từ file gốc độ nét cao rồi mới thu về cạnh tối đa của ô (sản phẩm 800px, hero 2400px…), không cắt từ bản xem trước đã nén. Chỉnh lại trong cùng phiên thì mở đúng khung + tỉ lệ lần trước trên ảnh gốc (`lib/crop.ts`, nhớ trong bộ nhớ, mất khi tải lại trang). Ảnh đã lưu trên Cloudinary: mở ảnh đã lưu (tức ảnh đã cắt lần trước) — muốn lấy lại phần đã cắt thì chọn lại ảnh từ máy.
- **Tỉ lệ theo nơi dùng** (cái đầu, gắn nhãn "· web", là tỉ lệ web đang dùng):

| Ô ảnh | Tỉ lệ cho chọn |
|---|---|
| Sản phẩm, nguyên liệu Kho, Nguồn sỉ | 1:1 · web, 4:3, 3:4, Tự do |
| Ảnh khiếu nại / hoàn tiền của đơn, ảnh chèn trong bài Cẩm nang | Tự do (mở ra là cả ảnh), 1:1, 4:3, 3:4 |
| Hero (Giao diện web) | 3:2 · web, 16:9, Tự do — điện thoại cắt bớt hai bên theo Điểm lấy nét |
| Khối Câu chuyện, chân trang | 3:2 · web, Tự do |
| Khối Nghệ thuật đốt nến, Gửi lời nhắn | 1:1 · web, Tự do |
| Ảnh bìa bài Cẩm nang | 16:9 · web, Tự do |
| Logo | Không cắt (giữ nền trong suốt; SVG giữ nguyên) |

- Ô một ảnh (hero, khối trang chủ, ảnh bìa) có khung xem trước theo tỉ lệ web. Ảnh chèn trong bài Cẩm nang: chọn ảnh xong mở khung Chỉnh ảnh, **Áp dụng** mới tải lên và chèn (Hủy = không chèn).

## Chưa có

- **Giới hạn số lượng** khi sản phẩm tạo từ một cây nến hủy: khách vẫn đặt được nhiều lần.

## Kiểm thử

Cách chạy và độ phủ chung ở [testing.md](../testing.md).

**Đã có test:**

- `workshop-cost`: giá vốn 1 cây và % lãi trong form sản phẩm.
- `products`: thẻ thống kê, tab trạng thái, tìm, lọc kích thước và danh mục, sắp xếp, bảng / lưới, điện thoại mặc định lưới, công tắc nổi bật và đang bán, ẩn / hiện / xóa hàng loạt, thêm sản phẩm (slug theo tên, giá giảm, danh mục chọn sẵn, công thức chọn từ Kho, thiếu nguyên liệu báo lỗi, Giá nằm dưới phần công thức, máy tính rộng hai cột (giá đứng yên bên phải khi cuộn), tóm tắt cỡ và số cây Kho đủ làm, công thức, cỡ lọc theo hũ, không còn ô Nhỏ / Vừa / Lớn, loại sáp tự suy ra, trọng lượng + kích thước, ảnh), nốt hương theo tinh dầu (% hai mùi tự đủ 100), nhân bản (tên bản sao, tạm ẩn, công thức chép nguyên), slug trùng, sản phẩm chưa có công thức, đổi ảnh chính, xóa trong drawer.
- `start-empty`: Đơn hàng, Sản phẩm trưng bày, Sản phẩm hủy đơn bắt đầu trống, không còn nút Dữ liệu mẫu, Kho giữ nguyên.
- `price-guards`: sản phẩm bán thấp hơn vốn có thông báo, nhãn cạnh giá, lọc riêng rồi xem lại tất cả.
- `logic/price-guards`: so theo giá giảm nếu có, không có công thức thì bỏ qua, giá nhập tăng thì sản phẩm vào danh sách cần xem lại, bộ lọc.
- `logic/products`: bộ lọc và 5 cách sắp xếp, phần trăm giảm, chuyển form, mở rồi lưu lại sản phẩm cũ không đổi công thức, tạo từ nến hủy đơn, nhân bản, công thức (hũ → cỡ, sáp chia %, tinh dầu = sáp × tỉ lệ, loại sáp, giờ cháy theo hũ, mô tả), nốt hương, nguyên liệu theo công thức (không công thức thì không giữ, không trừ Kho; chỉ đơn Đã thanh toán giữ; báo thiếu).
- `image-crop`: kéo góc khung (giữ vuông) rồi lưu ảnh đã cắt vuông nhỏ hơn 800px (WebP), xoay; Tự do kéo cạnh đổi tỉ lệ, chỉnh lại nhớ tỉ lệ cũ, Hủy giữ nguyên ảnh; hero có nút Chỉnh ảnh, khung xem trước 3:2, logo không có nút chỉnh.
- Một phần ở `drawers`, `categories`, `cancelled-products`, `orders-decisions`.

## Xuất bảng giá sỉ (PDF)

Nút **Xuất bảng giá** ở đầu trang: xuất PDF dạng menu cho khách sỉ / đại lý (nến thơm đang bán, nguyên liệu bán lại; giá lẻ / giá sỉ). Xem [price-list.md](./price-list.md).

## Xuất thẻ sản phẩm (PDF)

Nút **Xuất thẻ sản phẩm** ở đầu trang: PDF A4 ngang, mỗi trang một mẫu (ảnh, logo, tên, giá, kích thước, trọng lượng, nốt hương, giờ cháy, loại sáp). Xem [product-cards.md](./product-cards.md).
