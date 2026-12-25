# Phần chung của BO

## Menu bên trái

| Nhóm | Mục | Số trên menu |
|---|---|---|
| Tổng quan | Dashboard | |
| Bán hàng | Đơn hàng | Đơn cần xử lý: Chờ thanh toán / Chờ xác nhận (trả khi nhận hàng), Đã thanh toán (chưa bấm Bắt đầu làm), Giao không thành, Đã hoàn về |
| | Khách hàng, Liên hệ, Nguồn sỉ, Mã giảm giá | Liên hệ: lời nhắn chưa xử lý |
| Sản phẩm | Sản phẩm trưng bày, Danh mục, Sản phẩm hủy đơn | |
| | Kho nguyên liệu (mục con Phiếu kho) | Nguyên liệu đã hết hàng |
| Hệ thống | Cài đặt | |

Số hiện dạng viên trắng chữ nâu đậm (`.nav-badge`, `styles/layout-header.css`), bằng 0 thì ẩn; trỏ chuột (điện thoại: chạm) vào số để xem số đó đếm gì.

Nút ở đầu trang thu gọn menu: còn icon, tên nhóm thay bằng vạch ngăn. Trên điện thoại, menu mở từ cạnh màn hình.

Logo và khối tài khoản luôn đứng yên, chỉ phần menu cuộn khi màn hình thấp. Mục đang mở có nền sáng hơn và vạch màu nhấn bên trái; mục con (Phiếu kho) có đường nhánh nối lên mục cha.

Cuối menu là tên tài khoản và nút **Đăng xuất**. Chưa đăng nhập thì mọi trang chuyển về [Đăng nhập](./login.md).

## Tìm kiếm trên header

Mở bằng ô tìm kiếm hoặc `Ctrl K`. Tìm không phân biệt dấu trong:

- Trang và thao tác nhanh: Thêm sản phẩm, Tạo mã giảm giá.
- Đơn hàng, khách hàng, sản phẩm trưng bày, mã giảm giá.
- Nguyên liệu trong Kho.

Hiện kết quả mở gần đây khi chưa gõ. Chưa tìm được từng sản phẩm hủy đơn, danh mục và từng mục trong Cài đặt.

## Thông báo

Chuông trên header tự tổng hợp từ dữ liệu:

| Loại | Khi nào |
|---|---|
| Cần xử lý | Đơn trễ hạn làm xong; đơn cần xong hôm nay, ngày mai; đơn Giao không thành, Đã hoàn về; đơn chờ hoàn tiền; nguyên liệu hết hoặc sắp hết; mã giảm giá sắp hết hạn |
| Hoạt động mới | Đơn mới chờ thanh toán; đơn đã nhận cọc hoặc đã thanh toán |

Bấm một thông báo để mở đúng đơn hoặc đúng bộ lọc.

## Quy ước dùng chung

- <a id="form-mới-mỗi-lần-mở"></a>**Form mới mỗi lần mở:** drawer / hộp thoại có form dùng chung cho nhiều mục phải có `key` đổi mỗi lần mở (`useDrawerTarget` trong `bo/src/lib/use-open-param.ts`). Không có thì form giữ dữ liệu của mục mở trước: xem A, đóng, mở B rồi Lưu là ghi đè B. Test: `bo/e2e/fresh-forms.spec.ts`.
- **Drawer mở theo đường dẫn:** gửi link cho người khác sẽ mở đúng đơn, đúng sản phẩm. Nút Back đóng drawer.
- **Đóng drawer = quay lại chỗ vừa đứng** (23/12/2026, `useOpenParam` ở `lib/use-open-param.ts`): đóng là lùi một bước như nút Back, kể cả khi drawer mở từ trang khác. Vd chi tiết đơn → **Hồ sơ** khách → đóng thì về lại chi tiết đơn; Phiếu kho → nguyên liệu → đóng về Phiếu kho; Sửa đơn → Lưu → về chi tiết đơn. Mở thẳng từ link ngoài (chưa có bước trước) thì đóng chỉ bỏ drawer, ở lại danh sách. Tạo đơn xong chuyển sang chi tiết đơn bằng cách thay bước (đóng không quay lại form tạo).
- **Phân trang trên đường dẫn:** tải lại vẫn giữ trang đang xem.
- **Thay đổi chưa lưu:** đóng drawer sửa hoặc rời trang Cài đặt sẽ được hỏi lại.
- **Nút Dữ liệu mẫu:** có ở nhiều trang, xóa dữ liệu trên trình duyệt và quay về dữ liệu mẫu. Sẽ bỏ khi có BE.
- **Khung tải:** mỗi trang có skeleton đúng bố cục, chạy hết chiều rộng màn hình. Trang có drawer mở theo URL (Đơn hàng, Khách hàng): khung chờ và trang đã tải phải trả cùng dạng `<>{nội dung}{drawer}</>`, để danh sách tải xong không dựng lại drawer (trượt ra hai lần).
- **Điện thoại (dưới 576px):** không trang nào cuộn ngang. Bảng Đơn hàng, Khách hàng, Mã giảm giá, đơn gần đây ở Tổng quan, Kho, Danh mục gộp cột phụ xuống dưới cột chính — mỗi dòng một ô gọn (vd đơn: mã, tổng tiền, khách, trạng thái, thanh toán, ngày làm xong), chỉ giữ công tắc và nút thao tác (`bo/src/components/compact-columns.tsx`). Bảng Đơn hàng trên điện thoại bỏ ô chọn in nhiều đơn. Màn cảm ứng nới vùng chạm của công tắc nhỏ, ô tích, nút sao chép, nút phân trang lên ~40px. Ô tiêu đề cột ghim (khi bảng cuộn ngang trên màn vừa) có nền, không lộ chữ cột khác.

## Lưu dữ liệu

Hai kiểu ghi (`bo/src/lib/local-store.ts`):

- **Form (Lưu / Tạo / Xóa trong drawer, popup, trang Cài đặt, Giao diện web, Cẩm nang…):** `store.commit()` — chờ BE nhận rồi mới đổi dữ liệu, báo "Đã lưu" và đóng form. BE từ chối hoặc lỗi thì báo **"Chưa lưu được: …"**, form giữ nguyên phần vừa nhập để bấm lại. Trong lúc chờ nút Lưu quay và khóa, bấm đúp chỉ gửi một lần (`hooks/use-saving.ts`).
- **Thao tác nhanh (công tắc, chuyển bước đơn, đánh dấu, kéo thứ tự):** `sync()` — giao diện đổi ngay, gửi BE ở nền; thông báo thành công chỉ hiện khi BE nhận (`afterSave`). BE từ chối thì báo lỗi và tải lại dữ liệu đúng.

Mất mạng: lệnh nằm trong hàng đợi, có mạng thì tự gửi lại; thông báo thành công cũng đợi tới lúc đó.

## Máy tính bảng

Tới **1024px** (`bo/src/lib/use-media.ts`): menu trái tự thu gọn còn icon (bấm nút Mở menu thì mở đủ chữ), các bảng Đơn hàng, Khách hàng, Mã giảm giá, Kho, Cẩm nang thành danh sách thẻ như điện thoại (Đơn hàng vẫn giữ ô chọn để in nhiều đơn), Sản phẩm mặc định xem dạng lưới. Tên trang trên header luôn một dòng, ô tìm kiếm hẹp lại theo chỗ còn trống. Phân trang không vừa thì xuống dòng.

Các hàng ở Cài đặt (Phí vận chuyển, Đơn vị vận chuyển, Mạng xã hội) đổi bố cục theo **bề ngang của khối** (`.settings-rows`, container query dưới 560px), không theo màn hình. Nút sao chép và công tắc có vùng chạm khoảng 40px (`styles/touch.css`).

## Thay đổi chưa lưu

Đóng form khi đang gõ dở thì hỏi **"Bỏ các thay đổi chưa lưu?"** (Bỏ thay đổi / Tiếp tục sửa); chưa sửa gì thì đóng luôn. Dùng chung `bo/src/hooks/use-unsaved.ts`:

- `useAskLeave()`: drawer / hộp thoại có form (Sản phẩm, Mã giảm giá, Sửa đơn, Danh mục, Concept, Mùi hương, Nguồn sỉ, Nguyên liệu).
- `useLeaveGuard(dirty, param?)`: trang (Cài đặt, Giao diện web, Cẩm nang) và ghi chú trong chi tiết đơn / hồ sơ khách — đóng, bấm Back, sang trang khác, đóng tab đều hỏi.
- Tạo đơn và Thêm sản phẩm tự lưu nháp nên không hỏi.

## Màn hẹp

Đã kiểm ở 360 / 820 / 1126 / 1400px (`bo/e2e/layout-narrow.spec.ts`):

- **Dưới 992px:** Danh mục, Concept dùng dạng gọn như điện thoại; Giao diện web gộp concept + thời gian áp dụng vào ô tên — công tắc, nút sửa / xóa luôn nằm trong khung.
- **Dưới 1600px:** bảng Đơn hàng để ngày làm xong dưới mã đơn, nhãn thanh toán dưới trạng thái, cột Tổng tiền ghim bên phải.
- **Dưới 1200px:** Pha màu đưa hai nút của thẻ Kết quả xuống cuối thẻ.
- **Số tiền** dùng dấu cách không ngắt trước ₫ (`formatMoneyShort`; câu có sẵn số tiền dùng `keepMoney`) nên ₫ không rớt xuống dòng. Số lớn trên thẻ thu nhỏ theo bề ngang thẻ (`.stat-fit`). Thanh chọn nhiều mục trên điện thoại dùng `.seg-tight`.
- Chuyển trang thì về đầu trang; nút Back giữ chỗ đang đứng.

## Lọc ở BE

Danh sách tăng nhanh lọc / tìm / phân trang **ở BE**, BO chỉ nhận trang đang xem (tải cả danh sách về trình duyệt rồi lọc thì nặng và giật layout khi dữ liệu nhiều). Làm theo đợt:

- Đã chuyển (đợt 1): **Đơn hàng** (`GET /admin/orders/page`), **Phiếu kho** (`GET /admin/stock-movements/page`), **Khách hàng** (`GET /admin/customers/page`).
- **BO không còn tải mọi đơn** (`bo/src/hooks/orders-store.ts`): kho đơn trong máy chỉ giữ đơn còn việc phải làm (`GET /admin/orders?scope=active` — số trên menu, thông báo, Xưởng, giữ Kho, Giao đơn, Kho đang giữ) + các đơn vừa xem / mở (`rememberOrders`, thao tác được ngay). Phần còn lại hỏi BE đúng phần cần:
  - chi tiết đơn mở từ link, đơn đã giao trong chuyến: `useOrder` / `useEnsureOrders` (tải theo id khi thiếu);
  - đơn của một khách (hồ sơ khách, Tạo đơn, mục Khách hàng trong chi tiết đơn), đơn dùng một mã, 7 đơn mới nhất ở Tổng quan, tìm kiếm chung: `useOrderList` (`GET /admin/orders/page` với `phone` / `discount` / `limit` / `q`);
  - Tổng quan: `GET /admin/orders/dashboard?since=` (đơn của kỳ + kỳ trước); tổng đã giảm ở Mã giảm giá: `GET /admin/orders/discount-saved`; Nhập Excel: chỉ tải đơn có mã trong file (`codes`).
  - Các danh sách này tải lại khi một thao tác ghi đơn tới BE xong hoặc quay lại tab (`useOrdersVersion`).
- **Sản phẩm, Kho, Danh mục giữ lọc ở BO** (quyết định 23/12/2026): danh sách nhỏ, cả danh sách vẫn phải tải cho form Tạo đơn / công thức / bảng giá PDF / tìm kiếm, và bộ lọc Cần xem lại giá / Chưa dùng trong sản phẩm tính giá vốn theo công thức ở BO — chuyển sang BE không nhẹ hơn mà thêm lượt gọi mỗi lần đổi bộ lọc. Danh mục không có bộ lọc. Thay vào đó chống giật:
  - Ô tìm `components/form/search-input.tsx` (`SearchInput`): chữ đang gõ giữ trong ô, ngừng gõ 0,2 giây mới lọc — trang không render lại theo từng phím, bảng không co giãn từng phím.
  - `useUpdateSearch` (`lib/use-update-search.ts`) bỏ qua khi tham số URL không đổi (vd đang ở trang 1 mà đổi bộ lọc lại "về trang 1") — trước đây mỗi phím gõ điều hướng một lần, render lại cả khung app.
  - Đo bằng Playwright (layout shift + long task): gõ tìm ở Sản phẩm từ 4 tác vụ dài 60–130 ms còn 0, ở Kho layout shift khi gõ 0,173 → 0,031; layout shift không do thao tác ở cả 3 trang = 0.

Hook chung `bo/src/lib/use-server-page.ts`: `useServerPage(key, fetcher, local, deps)` — key = đường dẫn API + bộ lọc + trang (vd `orders?status=paid&page=1…`), deps = **số lần ghi** của kho liên quan (`useStoreWrites` trong `lib/local-store.ts`: tăng khi một thao tác ghi tới BE xong hoặc tải lại các kho lúc quay lại tab; kho tải lần đầu **không** tính).
- Mở trang chỉ gọi BE **một lần**: cùng key + cùng số lần ghi thì dùng chung lượt gọi đang chạy (StrictMode ở máy dev chạy effect hai lần; hai chỗ cùng hỏi một danh sách); kho tải xong không làm trang gọi lại. Test: `bo/e2e-be/requests.spec.ts`.
- Đổi trạng thái / bộ lọc / trang: giữ danh sách cũ, phủ **vòng quay đang tải** (`Spin`, hiện sau 0,12 giây; khung danh sách có `aria-busy`); có thao tác ghi thì tải lại ở nền, không hiện đang tải. Kết quả về trễ của lần gọi cũ bị bỏ.
- `useDebounced` cho ô tìm (0,3 giây). Chế độ dữ liệu trên trình duyệt (bộ e2e) tính `local()` trên máy, cùng dạng kết quả.

## Nút và thông báo

Cập nhật 22/12/2026 (`bo/src/styles/controls.css`, `bo/src/App.tsx`):

- **Một chiều cao cho mọi nút:** nút thường / chính / nguy hiểm / chỉ icon (cả nút trong hộp xác nhận, Popconfirm) cao bằng ô nhập — **36px trên máy tính, 40px trên điện thoại** (dưới 768px, theme `controlHeight` đổi theo màn hình nên ô nhập / ô chọn cũng 40px). `size="small"` / `"large"` không còn đổi chiều cao nút. Không áp cho nút chữ / link nằm trong dòng chữ, tab, nút OK của lịch chọn ngày. Trang Giao đơn bỏ chiều cao 44px riêng, dùng chung quy định này.
- **Thông báo (message) trên điện thoại:** chữ 13px, đệm mỏng — một dòng gọn; cùng lúc tối đa 2 thông báo.
- **Danh sách thả xuống — bo góc đồng tâm** (token `Select`, `TreeSelect`, `Cascader`, `Dropdown`, `DatePicker` ở `theme.ts`): khung 12px, lựa chọn 8px, cách mép 4px nên lựa chọn đang chọn / đang trỏ nằm gọn trong góc khung (trước đây khung dùng bo 20px của thẻ, góc lựa chọn lệch khỏi góc khung). Dấu ✓ ở ô chọn nhiều cách chữ 8px (`styles/controls.css`).
- **Khung cảnh báo trong trang (Alert) — một kiểu cho mọi nơi** (`bo/src/styles/alerts.css` + token `Alert` ở `theme.ts`): bo góc 12px, tiêu đề 14px đậm, mô tả 13px, icon 18px, đệm 12px 16px. Nút kèm theo (vd "Chỉ xem các sản phẩm này") nằm bên phải trên máy tính; **trên điện thoại xuống hàng riêng dưới nội dung**, thẳng cột với chữ — trước đây nút chiếm bên phải làm chữ bị ép thành cột hẹp.

## Mẫu dùng chung trên điện thoại

Dưới 576px (`bo/src/styles/mobile.css`), dùng ở Đơn hàng, Sản phẩm trưng bày, Khách hàng (Lọc: loại khách, nhãn, sắp xếp), Kho nguyên liệu (Lọc: loại, sắp xếp — `components/inventory/inventory-toolbar.tsx`):

- **Đầu trang:** bỏ dòng mô tả. Nút đầu trang trong `.page-actions`: nút chính cả hàng ở trên, các nút phụ chia đôi hàng dưới.
- **Số liệu:** `components/stat-strip.tsx` (`StatStrip`) — máy tính thẻ lớn, điện thoại một dải thẻ nhỏ cuộn ngang. Ghi chú dưới số có màu theo `tone` (đỏ / cam / xám), số có thể tô màu (`color`, vd Hết hàng đỏ).
- **Nhóm / trạng thái (Segmented)** nhiều mục thì cuộn ngang trong thẻ lọc.
- **Đầu trang:** `components/page-header.tsx` (`PageHeader`: tiêu đề, mô tả ẩn trên điện thoại, nút trong `.page-actions`) — dùng ở Concept, Danh mục, Mùi hương, Sản phẩm hủy đơn, Cài đặt.
- **Bảng thành thẻ:** Kho (`inventory/material-card.tsx`: tồn + trạng thái + ngưỡng, thanh mức tồn, nút **Nhập**), Mùi hương (ảnh, tên, câu giới thiệu, nhóm · trạng thái · số mẫu nến), Sản phẩm hủy đơn (sản phẩm + mã đơn · số lượng · trạng thái; bấm thẻ mở drawer có nút Tạo / Bỏ), Concept / Danh mục (cột cố định: tay kéo, tên + thời gian bán + số sản phẩm một hàng, công tắc "Web", Sửa / Xóa). Không dòng tiêu đề (trừ Concept / Danh mục), bảng `tableLayout="fixed"` để tên dài không đẩy tràn.
- **Kho › Cần nhập thêm:** các ô thành dải cuộn ngang.
- **Lọc:** Phiếu kho (Loại phiếu, Nguyên liệu, Từ ngày / Đến ngày — `inventory/movement-toolbar.tsx`), Mùi hương (Nhóm hương, Trạng thái).
- **Nút xác nhận gắn đáy màn hình:** trên điện thoại (< 576px) nút chính của trang (Tạo đơn, Thêm sản phẩm / nguyên liệu / mùi hương / concept / danh mục / nguồn sỉ, Tạo mã, Viết bài, Thêm giao diện, Ghi phiếu kho, Lưu nháp / Đăng, Mặc định + Lưu cài đặt) bọc trong `<div className="mobile-dock">` — thanh cố định ở đáy, cuộn không đổi chỗ, nút chia đều chiều ngang, chừa vùng an toàn của máy. Trang có thanh này thì nội dung tự đệm đáy 84px (`.app-content:has(.mobile-dock)`). Máy tính: `display: contents`, nút vẫn ở đầu trang như cũ. CSS ở `styles/mobile.css`.
- **Cài đặt:** Mặc định + Lưu cài đặt nằm trên thanh đáy (điện thoại); dòng "Có thay đổi chưa lưu" chỉ hiện trên máy tính. Khối form (`FormSection`) đệm 16px. **Đơn vị vận chuyển** trên điện thoại: mỗi đơn vị là một thẻ — hàng 1 tên + nút xóa, hàng 2 link tra cứu, hàng 3 hai công tắc có chữ "Đang dùng" / "Bắt buộc mã" (một dòng, không xuống hàng; máy tính vẫn là một hàng, chữ ẩn).
- **Không để chữ ngắn xuống dòng / đè nhau** (rà lại toàn bộ trang ở 390px, 23/12/2026):
  - Nút đầu trang (`.page-actions`): nút chữ dài không vừa nửa hàng thì xuống hàng riêng và giãn cả hàng (`min-width: fit-content`), không bị cắt (vd "Tạo nhanh concept lễ").
  - Ô nhiều dòng có bộ đếm ký tự (`showCount`): dòng hướng dẫn bên dưới chừa 88px bên phải cho bộ đếm (`styles/forms.css`) — trước đây "0 / 2000" đè lên chữ hướng dẫn của Mô tả sản phẩm.
  - Drawer Sản phẩm: Thời gian cháy / Trọng lượng xếp dọc có khoảng cách.
  - Mã giảm giá: loại ưu đãi hiện "Giảm % · Giảm tiền · Freeship" (máy tính giữ tên đầy đủ). Tổng quan: thẻ "Kho đang giữ". Phiếu kho: số liệu dùng `StatStrip` (bỏ dòng giải thích trên điện thoại). Liên hệ: bảng một cột (khách → nội dung → nút). Pha màu: ô thông số một cột. Chi tiết đơn: tên bước một dòng, bước Thanh toán ghi "Trả tiền", Đang giao ghi "Giao". Tạo đơn: hai nút Thêm vật dụng / Thêm vật dụng mặc định xếp dọc cả hàng. Cẩm nang: bộ đếm cách nhãn Tiêu đề / Mô tả SEO.
- **Chân drawer dùng chung** (`components/drawer-footer.tsx`: `DrawerFooter` + `DrawerStatus`) cho drawer Sản phẩm, Nguyên liệu, Mã giảm giá, Mùi hương, Nguồn sỉ, Sản phẩm hủy đơn. Máy tính một hàng: Xóa / Bỏ nháp, dòng trạng thái, rồi nút phụ + nút chính dồn phải. Điện thoại hai hàng: trên là trạng thái ("Đã lưu nháp" có dấu tích xanh, "Có thay đổi chưa lưu") bên trái + Xóa / Bỏ nháp bên phải; dưới là nút phụ (Hủy / Đóng / Bỏ, 1 phần) + nút chính (2 phần), cao 44px (`.drawer-footer-actions`, `styles/mobile.css`). Tạo / Sửa đơn có chân riêng (tổng tiền + Tạo đơn).
- **Phân trang** luôn ở giữa (mọi màn hình); trên điện thoại dòng "1–10 / 25 …" nằm hàng riêng, các nút trang một hàng bên dưới — chỉ trang đầu, trang đang xem, trang cuối + hai mũi tên (`showLessItems` ở `lib/use-page-query.ts`, bỏ nút "•••", nút 36px) để danh sách nhiều trang (vd 24 trang phiếu kho) không rớt dòng.
- **Bộ lọc:** ô tìm + nút **Lọc** (huy hiệu số bộ lọc đang bật) → bảng lọc trượt từ dưới lên (`components/filter-sheet.tsx`: `FilterSheet`, `FilterField`, `FilterButton`); đổi là lọc ngay, nút **Xem n …** đóng bảng, **Xóa bộ lọc**.

## Kiểm thử

Cách chạy và độ phủ chung ở [testing.md](../testing.md).

**Đã có test:**

- `common`: số đỏ menu Đơn hàng và Kho khớp dữ liệu, nhập kho thì số giảm; thông báo mở đúng chỗ, đánh dấu đã đọc; tìm kiếm `Ctrl K`, phím `/`, tìm không dấu đơn, khách, sản phẩm, nguyên liệu, mở gần đây, không có kết quả; thu gọn menu; menu điện thoại.
- `back-navigation`: khách → đơn → hồ sơ khách, đóng lần lượt về đúng chỗ; mở thẳng link thì đóng ở lại danh sách.
- `drawers`: mở drawer theo đường dẫn, Back đóng drawer, giữ trang khi mở và đóng, link sai báo không tìm thấy, nguyên liệu mở ở Kho.
- `chunk-reload`: lỗi tải code trang thì tự tải lại một lần, vẫn lỗi thì báo lỗi tiếng Việt và giữ menu.
- `layout-width`: nội dung và khung tải chạy hết chiều rộng, không tràn ngang.

## Trên điện thoại (cảm ứng)

Cập nhật 26/11/2026:

- **Tooltip** dùng chung `bo/src/components/tooltip.tsx` (eslint chặn import `Tooltip` thẳng từ `antd`). Máy có chuột: rê chuột hiện như cũ. Máy cảm ứng: tooltip bọc **nút / link** không hiện — chạm **một lần** là bấm (trước đây iPhone coi lần chạm đầu là "rê chuột", phải chạm 2 lần, vd nút ảnh chính / xem / xóa ảnh, Sao chép SĐT, Nhắn Zalo). Nút đang khóa và chữ / nhãn / biểu tượng thông tin thì **chạm để xem**.
- Hiệu ứng rê chuột trong CSS (`:hover`) chỉ áp dụng khi máy có chuột (`@media (hover: hover)`), không "dính" sau khi chạm.
- **Vạch Home iPhone:** `viewport-fit=cover` + `env(safe-area-inset-*)` (`bo/src/styles/safe-area.css`): cuối trang, chân drawer (nút Lưu / Hủy), drawer không có chân đều chừa khoảng dưới, không dính vạch Home. Máy không có vạch Home thì không đổi gì.
- Nút nhỏ dưới ảnh (ảnh chính / xem / xóa) trên màn cảm ứng to 36 × 36 px cho dễ chạm.
- **Ô nhập không làm phóng to trang:** iPhone tự phóng to khi chạm ô nhập có chữ < 16px (antd 14px) → layout lệch, nút chân drawer bị cắt. Màn cảm ứng: chữ trong Input / Select / InputNumber / DatePicker / ô văn bản 16px (`bo/src/styles/touch.css`). Không khóa phóng to (`maximum-scale`) để vẫn phóng to bằng hai ngón được.
- **Menu điện thoại:** cao theo phần màn hình nhìn thấy (`100dvh`, trừ vạch Home) — khối tài khoản + nút Đăng xuất luôn nằm trong màn hình (trước đây `100vh` trên iPhone cao hơn màn hình, đẩy xuống dưới vạch Home). Mở menu: khóa cuộn trang phía sau, menu cuộn tới mục đang mở; đóng bằng chạm nền tối hoặc phím Esc. Logo sáng bỏ lớp nền gần trong suốt (thành khung mờ trên nền nâu).
- **Drawer Sản phẩm › Phụ kiện khác:** điện thoại xếp ô nguyên liệu cả hàng, lượng + giá + xóa hàng dưới (trước đây một hàng, ô nguyên liệu bị ép ~30px, danh sách thả xuống không đọc được).
- **Không cuộn trang phía dưới:** mở dialog / drawer / xem ảnh lớn / menu điện thoại thì khóa cả `html` (`bo/src/lib/scroll-lock.ts` theo dõi khóa của antd — `<style rc-util-key="rc-util-locker-…">` chỉ khóa `body`, iPhone vẫn vuốt cuộn được trang dưới) — đóng thì trang giữ đúng vị trí cũ. Chỉ khóa `html`, `body` để `overflow: visible` (đè khóa body của antd): khóa cả hai thì `body` thành khung cuộn riêng, menu trái (sticky) bị đẩy lên và cắt phần dưới khi trang đang cuộn (test `common.spec.ts` "Mở drawer khi trang đang cuộn"). Danh sách thả xuống, lịch, dialog, drawer: `overscroll-behavior: contain` (`styles/touch.css`) — cuộn tới cuối danh sách thì dừng, trước đây trang phía dưới cuộn theo.
- Rà khổ 390 px (17 trang): không trang nào tràn ngang; Concept trước đây tràn hàng nút đầu trang — nay xuống dòng.

## Kiểm tra chính tả

BO tắt gạch đỏ kiểm tra chính tả của trình duyệt trong mọi ô nhập (`<body spellcheck="false">` ở `bo/index.html`, kế thừa cho cả hộp thoại) — trình duyệt hay báo sai chữ tiếng Việt.
