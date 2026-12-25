# Bảng giá sỉ (PDF)

Xuất file PDF dạng menu gửi **khách sỉ / đại lý** (01/12/2026). Nút **Xuất bảng giá** ở đầu trang [Sản phẩm trưng bày](./products.md) và [Kho nguyên liệu](./inventory.md) — cùng một hộp chọn. Chỉ tạo file trên trình duyệt, không lưu gì lên BE, không đổi giá trên web.

## Hộp chọn

Ba khối (`bo/src/components/price-list/price-list-button.tsx`, ô riêng ở `price-list-fields.tsx`, kiểu ở `bo/src/styles/price-list.css`):

| Khối | Gồm |
|---|---|
| **Giá sỉ** | % chiết khấu so với giá lẻ (bắt buộc, 0–90) — ô nhập + nút chọn nhanh 10 / 15 / 20 / 25 / 30%. Dòng ví dụ trên giá thật của sản phẩm đầu tiên ("giá lẻ 925.000 ₫ → giá sỉ 740.000 ₫"). **Nhập lúc xuất**, không lưu vào sản phẩm |
| **Nội dung** | Hai thẻ bật / tắt: **Nến thơm** (số sản phẩm đang bán) và **Nguyên liệu** (bán lại). Không có dữ liệu thì thẻ khóa. Bật nguyên liệu thì hiện **Lời trên giá nhập** (0–500%, chọn nhanh 20 / 30 / 50 / 100%) và **chip nhóm nguyên liệu** — chỉ hiện nhóm có nguyên liệu đã có giá nhập, kèm số lượng |
| **Trình bày** | Tiêu đề (mặc định "Bảng giá sỉ"), Điều kiện / ghi chú (vd "Đơn sỉ từ 10 sản phẩm") |

Hộp **ở giữa màn hình**, không cao quá màn hình: chỉ phần nội dung cuộn bên trong (thanh cuộn mảnh trong hộp, tiêu đề + nút Tải PDF đứng yên). Chân hộp: tóm tắt "40 dòng · nến thơm 7, hũ & nắp 21…" cạnh nút **Tải PDF**; không có dòng nào thì ghi "Chưa có dòng nào để xuất" và khóa nút. Điện thoại: hộp cả màn hình, thẻ một cột, nút chọn nhanh chia đều một hàng. Lựa chọn lần trước được nhớ trên trình duyệt này (localStorage `bo-price-list-options`).

## Cảnh báo chiết khấu

Trong khối Giá sỉ (khi bật Nến thơm), `price-list-risk.tsx` + `discountRisks()` ở `lib/price-list.ts`, chỉ hiện trong BO — **PDF không ghi giá vốn**, không chặn xuất:

- Giá vốn 1 cây = công thức sản phẩm × giá nhập bình quân hiện tại trong Kho (như cảnh báo giá ở trang Sản phẩm, `productPriceCheck`). Chiết khấu tính trên giá lẻ nên ăn thẳng vào lãi (lời 30% trên vốn, chiết khấu 20% → còn lãi ~4%).
- **Đỏ:** có sản phẩm giá sỉ thấp hơn giá vốn (ghi số tiền lỗ). **Cam:** lãi trên giá sỉ dưới 10% (`THIN_MARGIN`). **Xanh:** mọi sản phẩm lãi từ 10%. Liệt kê tối đa 5 sản phẩm tệ nhất (giá sỉ · vốn · lãi / lỗ).
- Luôn ghi **chiết khấu tối đa để không sản phẩm nào lỗ** (làm tròn xuống).
- Sản phẩm chưa có công thức hoặc có nguyên liệu chưa có giá nhập: không kiểm tra được, ghi số lượng.
- **Nguyên liệu bán lại** (khối Nguyên liệu, dưới ô Lời trên giá nhập — `MaterialRiskAlert`, `materialMarkupRisk()`): giá sỉ = giá nhập × (1 + % lời) × (1 − % chiết khấu), làm tròn như trong file. **Đỏ:** có nguyên liệu giá sỉ thấp hơn giá nhập (vd lời 0%, chiết khấu 20%). **Cam:** lãi trên giá sỉ dưới 10%. **Xanh:** mọi nguyên liệu lãi từ 10%. Ghi % lời tối thiểu để hòa vốn (= 1 / (1 − chiết khấu) − 1, vd chiết khấu 20% → 25%) và để còn lãi 10% (vd 39%), nút **Dùng lời X%** điền sẵn. Tính theo các nhóm đang chọn, bỏ nguyên liệu nháp / chưa có giá nhập.

## Cách tính giá

- **Nến thơm:** giá lẻ = giá niêm yết của sản phẩm (`price`, không tính giá khuyến mãi); giá sỉ = giá lẻ × (1 − chiết khấu).
- **Nguyên liệu:** giá lẻ = giá nhập bình quân × đơn vị bán × (1 + % lời); giá sỉ = giá lẻ × (1 − chiết khấu). Đơn vị bán: gram → **kg**, ml → **100 ml**, cái → **cái**. Bỏ nguyên liệu chưa có giá nhập.
- **Làm tròn:** từ 10.000 ₫ tròn nghìn, dưới đó tròn trăm (vd 693.750 → 694.000 ₫; 5.850 → 5.900 ₫).
- File **không có giá nhập, không có tên / liên lạc nguồn sỉ**.

Ví dụ (chiết khấu 25%, lời 30%): nến 925.000 ₫ → sỉ 694.000 ₫; sáp đậu nành giá nhập 90 ₫/g → lẻ 117.000 ₫/kg, sỉ 88.000 ₫/kg.

% chiết khấu và % lời của lần xuất gần nhất được dùng để điền giá khi [tạo đơn sỉ](./orders.md#đơn-sỉ) (`lib/price-list-options.ts`, nhớ trên trình duyệt này).

## File PDF

Kiểu **menu**, tông thương hiệu: dải đầu **nâu chủ đạo của logo `#866142`** (chữ kem, tương phản ~4,4–4,7 : 1), màu nhấn nâu cam `#b5652e` cho giá sỉ. A4 dọc.

- **Dải đầu (trang 1, tràn mép giấy):** logo sáng, vạch ngăn, dòng nhỏ "2510 Candle · Dành cho khách sỉ", tiêu đề lớn; bên phải ngày cập nhật, **SĐT** kèm biểu tượng điện thoại (Cài đặt › Người gửi, trống thì `0335339650`; bấm mở Zalo), **Instagram** kèm logo Instagram (Cài đặt › Mạng xã hội — Instagram đang bật đầu tiên, chưa có thì `@2510.candle`; bấm mở trang), địa chỉ (Cài đặt › Người gửi, trống thì bỏ). Biểu tượng vẽ bằng SVG (`price-list-pdf-contact.tsx`).
- **Dòng điều kiện:** nhãn "Sỉ −25%" + "Giá sỉ đã giảm 25% so với giá lẻ. Giá tính bằng VNĐ · <ghi chú>".
- **Concept lên đầu, rồi Nến thơm:** mỗi concept (không ẩn, chưa kết thúc mùa, theo thứ tự trang Concept) có sản phẩm đang bán thành một phần riêng — dòng nhỏ "Concept · thời gian bán" + tên concept; sau đó phần **Nến thơm** gồm các sản phẩm còn lại. Sản phẩm thuộc nhiều concept chỉ hiện ở concept đứng trước (không lặp); concept ẩn / đã kết thúc thì sản phẩm về phần Nến thơm (`productSections()`). Mỗi phần: tiêu đề + số mẫu, **danh sách dạng bảng** (cột Sản phẩm / Giá lẻ / **Giá sỉ**): mỗi dòng ảnh vuông 44 pt, tên, dòng phụ (danh mục · mùi · kích thước · giờ cháy), giá lẻ (nhạt), giá sỉ (đậm, nâu cam). Dòng không bị cắt giữa hai trang; tiêu đề phần / nhóm luôn đi cùng dòng đầu tiên (không nằm lẻ cuối trang). Các khối nằm thẳng trong trang — bọc lồng thì react-pdf ngắt trang bị chồng dòng.
- **Nguyên liệu:** tiêu đề phần + số mặt hàng, mỗi nhóm một bảng (tên nhóm chữ hoa nhỏ, cột Tên / Giá lẻ / **Giá sỉ**, giá kèm đơn vị "/ kg", "/ 100 ml", "/ cái"). Mỗi dòng có **ảnh thu nhỏ** (ảnh chính trong Kho); chưa có ảnh thì ô nhạt + chữ cái đầu của tên.
- **Chân trang** (mọi trang): tên shop · SĐT · tiêu đề, "Trang x / y".
- Tên file `bang-gia-si-2510-candle-YYYY-MM-DD.pdf`.

## Kỹ thuật

- `bo/src/lib/price-list.ts`: tính các phần và giá (không vẽ). `bo/src/components/price-list/`: `price-list-button.tsx` (nút + hộp chọn), `price-list-risk.tsx` (cảnh báo chiết khấu), `price-list-export.tsx` (đổi ảnh sang JPEG, tạo và tải file), `price-list-pdf.tsx` (mẫu PDF).
- Thư viện `@react-pdf/renderer` **4.9.0**, tải riêng khi bấm xuất (~1,3 MB, không nằm trong phần tải lúc mở BO). `bo/package.json` cố định `@react-pdf/font` **4.1.2** (`pnpm.overrides`): bản 4.1.3 / 4.2.0 dùng `pdfkit` 0.21 khác renderer 4.9.0 (`pdfkit` 0.20.1) → hai bản pdfkit, lỗi "Standard font Helvetica is not registered" và treo khi tạo PDF. Nâng renderer thì bỏ override, kiểm tra `pnpm why pdfkit` chỉ còn một bản.
- Font trong `bo/public/fonts` (giấy phép OFL): **Be Vietnam Pro** Regular / Medium / SemiBold cho cả tiêu đề và chữ thường (`BeVietnamPro-OFL.txt`). Đủ dấu tiếng Việt và ký hiệu ₫. Chỉ tải khi bấm xuất.
- Ảnh: react-pdf chỉ đọc JPEG / PNG — ảnh (Cloudinary WebP / AVIF, ảnh chọn từ máy WebP, JPEG lớn) được giải mã bằng `<img>`, cắt vuông 160 px, đổi JPEG trước khi vẽ. Ảnh lỗi thì ô trống.

## Kiểm thử

- `bo/e2e/logic/price-list.spec.ts`: làm tròn, giá sỉ, chỉ sản phẩm đang bán + thứ tự, nguyên liệu theo kg / 100 ml / cái + % lời, bỏ chưa có giá / nháp, không lộ giá nhập, gộp phần, concept lên đầu (không lặp, bỏ concept ẩn / kết thúc), tên file, tên Instagram, cảnh báo chiết khấu (lỗ / lãi mỏng / tối đa không lỗ / chưa kiểm tra được), cảnh báo nguyên liệu (lỗ / lãi mỏng, % lời hòa vốn / đủ lãi).
- `bo/e2e/price-list.spec.ts`: mở hộp ở Sản phẩm (một sản phẩm gắn concept Noel → tóm tắt "noel 1, nến thơm …"), chọn nhanh 25%, bật thẻ Nguyên liệu (chip chỉ nhóm có giá), tải PDF (đúng tên, đầu file `%PDF-`), cảnh báo chiết khấu (90% → đỏ), nguyên liệu lời 30% < chiết khấu 25% → đỏ, bấm Dùng lời 49% hết đỏ, nhớ lựa chọn khi mở ở Kho, tắt hết thì khóa nút; điện thoại không tràn ngang, thẻ một cột.

## Chưa làm

- Giá sỉ theo bậc số lượng; giá sỉ riêng từng sản phẩm; nến theo yêu cầu trong bảng giá.
