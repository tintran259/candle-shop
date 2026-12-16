# Thẻ sản phẩm (PDF)

Nút **Xuất thẻ sản phẩm** ở BO › Sản phẩm (`/products`, cạnh Xuất bảng giá) → file PDF khổ **A4 ngang, mỗi trang một sản phẩm** theo mẫu A (ý tưởng ảnh báo giá 16/12/2026). Dùng gửi khách qua Zalo / Facebook hoặc in.

## Hộp chọn

- **Sản phẩm**: ô chọn nhiều, mặc định mọi mẫu đang bán theo thứ tự trang Sản phẩm; nút **Tất cả đang bán** / **Bỏ chọn**. Chọn được cả mẫu đang ẩn (ghi "(đang ẩn)"). Thứ tự trang = thứ tự trong ô.
- **Dòng dưới logo**: chữ nhỏ trong khối nâu, mặc định "Nến thơm thủ công" (tối đa 40 ký tự, để trống thì bỏ).
- Có mẫu chưa nhập Kích thước hoặc Trọng lượng: dòng nhắc "N sản phẩm chưa có kích thước hoặc trọng lượng — thẻ bỏ dòng đó." (vẫn xuất được).
- Chân hộp: "N trang · A4 ngang" + **Tải PDF** (chưa chọn thì tắt). Tên file `the-san-pham-2510-candle-YYYY-MM-DD.pdf`.

## Một trang

- Nền kem, thẻ trắng bo góc.
- **Trên:** ảnh 1 (lớn, bên trái); bên phải ảnh 2 + khối nâu có logo 2510 và dòng dưới logo. Chỉ có một ảnh thì khối logo cao cả cột; không có ảnh thì ô "Chưa có ảnh".
- **Dưới:** dòng nhỏ = concept đầu tiên đang hiện của mẫu (vd "Noel"), không có thì danh mục; **tên**; **giá** (đang giảm thì giá giảm + giá gốc gạch); gạch dọc; **bảng thông số** Kích thước · Trọng lượng ("1.200 g") · Nốt hương · Thời gian cháy ("Khoảng 40 giờ") · Loại sáp — trường trống thì bỏ dòng.
- Ảnh tải ở cỡ gấp đôi khung, cắt giữa đúng tỉ lệ khung, đổi sang JPEG (react-pdf không đọc WebP). Ảnh lỗi / quá 8 giây thì bỏ.

## Code

- Dữ liệu: `bo/src/lib/product-cards.ts` (`productCard`, `productCards`, khổ trang / khung ảnh `CARD_*`).
- Nút + hộp: `bo/src/components/product-cards/product-cards-button.tsx`; tạo file: `product-cards-export.tsx`; mẫu PDF: `product-cards-pdf.tsx` (tải riêng khi bấm, cùng `@react-pdf/renderer` với [bảng giá sỉ](./price-list.md)).
- Dùng chung với bảng giá: font `bo/src/components/pdf/pdf-fonts.ts` (Be Vietnam Pro), ảnh + tải file `bo/src/components/pdf/pdf-image.ts` (`toJpeg(src, w, h)`, `saveBlob`).

## Kiểm thử

- `bo/e2e/logic/product-cards.spec.ts`: concept / danh mục, giá giảm, tối đa 2 ảnh, thông số đủ thứ tự / bỏ dòng trống / dấu chấm nghìn, thứ tự chọn, tên file.
- `bo/e2e/product-cards.spec.ts`: mặc định mọi mẫu đang bán, nhắc thiếu thông số, bỏ chọn thì tắt nút, chọn một mẫu, tải PDF (đúng số trang).
