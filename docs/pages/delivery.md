# Giao đơn (shop tự giao)

BO › Bán hàng › **Giao đơn** (`/deliveries`). Dùng cho các đơn **Shop tự giao**. Chủ shop chọn đơn và điểm xuất phát, hệ thống xếp thứ tự giao có **tổng quãng đường ngắn nhất**, rồi đi giao từng đơn trên điện thoại.

Trang **không hiện bản đồ**: chỉ có danh sách đơn theo thứ tự giao, mỗi đơn có nút **Google Maps** mở app chỉ đường tới địa chỉ của đơn. Để xếp thứ tự, BE dùng **OpenStreetMap**: miễn phí, không cần đăng ký hay key.

| Việc | Dịch vụ |
|---|---|
| Tìm vị trí theo địa chỉ | Nominatim |
| Đo quãng đường theo đường phố | OSRM |

BE gọi Nominatim / OSRM thay trình duyệt.

Chạy BE **trên máy** mà mọi đơn đều báo lỗi tìm vị trí: DNS của nhà mạng có thể không phân giải được `nominatim.openstreetmap.org`. Đổi DNS của máy sang 1.1.1.1 hoặc 8.8.8.8.

## Đơn nào được lập chuyến

- Mọi đơn **Shop tự giao** đã làm xong mà chưa giao xong: đơn vị lúc giao (`shipment.carrierId`), chưa giao thì đơn vị chọn lúc tạo / sửa đơn (`carrier.id = "self"`) — `isSelfDelivery` ở `bo/src/lib/delivery/types.ts`. Đơn đang:
  - **Chờ giao** (`ready`) — gồm đơn kết thúc chuyến mà chưa giao (trả về Chờ giao) và đơn trong chuyến đã lưu bị xóa;
  - **Đang giao** (`shipping`) mà **không** nằm trong chuyến đang chạy (vd bấm Giao cho vận chuyển › Shop tự giao ở trang đơn) — nhãn **Đang giao · chưa có chuyến**; vào chuyến thì giữ Đang giao, không ghi giao lần nữa;
  - hoặc **Giao không thành** (`delivery_failed`) còn lượt giao — nhãn **Giao lại · đã hỏng n/3** (tối đa theo Cài đặt › số lần giao) kèm lý do lần trước. Hết lượt thì đơn đã tự chuyển **Đang hoàn về**, không còn trong danh sách.
- Mỗi đơn: mã (bấm mở **chi tiết đơn ngay trên trang Giao đơn**, `?order=id`, đóng thì ở lại — `components/orders/order-detail-host.tsx`), khách, SĐT, **ảnh + tên sản phẩm** ("2× Moon Morning, …"), địa chỉ, ngày làm xong, tình trạng vị trí. Lộ trình / chuyến cũng có ảnh + tên sản phẩm và mã đơn bấm được.
- Lọc theo **ngày làm xong**, tích chọn từng đơn hoặc **Chọn tất cả**.
- Mọi màn hình cùng thứ tự: **1. Điểm xuất phát** → **2. Chọn đơn** → **3. Lộ trình** (máy tính: bước 1, 2 bên trái, lộ trình bên phải).
- Mỗi chuyến tối đa **25 đơn**.
- Đơn đang nằm trong một chuyến đã lưu (chưa đi) có nhãn **Trong chuyến …**.

## Vị trí của đơn

Mỗi đơn lưu tọa độ địa chỉ giao trong `Order.shippingGeo`: `{ lat, lng, source, address, approx? }`.

- **Tự tìm** (`source: auto`): **mở trang là tự tìm ở nền** cho các đơn chưa có vị trí / địa chỉ đã sửa, lần lượt từng đơn (hiện "Đang tìm vị trí…"; mỗi đơn một lần mỗi lần mở trang, lỗi mạng / quá tải thì dừng). Vẫn bấm **Tìm vị trí** được, và **Lập lộ trình** tự tìm nốt đơn còn thiếu. Nominatim thử lần lượt từ đầy đủ tới gần đúng:
  1. Cả địa chỉ.
  2. Bỏ số nhà.
  3. Tên đường + tỉnh.
  4. Phường + tỉnh.
- **Không có đúng số nhà** thì vị trí là **gần đúng** (`approx`): phải bỏ bớt mới tìm thấy, hoặc kết quả chỉ là một con đường / khu vực (Nominatim `category` `highway`, `boundary`, `place`, `landuse`). Danh sách báo "Vị trí gần đúng — thứ tự giao có thể lệch một chút". OpenStreetMap ít số nhà trong hẻm ở Việt Nam, nên gặp khá thường. Chỉ ảnh hưởng thứ tự: nút Google Maps chỉ đường theo **địa chỉ chữ**, không theo tọa độ.
- **Nhập vị trí** (`source: manual`): nút ở đơn chưa có vị trí / vị trí gần đúng. Mở địa chỉ trên Google Maps, chép tọa độ (`10.7769, 106.7009`) hoặc link đầy đủ rồi dán vào; link rút gọn không có tọa độ. Đọc ở `lib/delivery/coords.ts`, chỉ nhận tọa độ trong Việt Nam.
- **Không gọi được dịch vụ bản đồ** (mạng, máy chủ quá tải) thì đơn ghi "Không gọi được bản đồ — thử lại hoặc nhập vị trí" và bấm Tìm vị trí có báo lỗi (`hooks/use-locate.ts`).
- `address` = địa chỉ lúc lấy tọa độ. Sửa địa chỉ đơn thì tọa độ cũ không còn dùng (hiện "Địa chỉ đã sửa, cần tìm lại vị trí").
- Không tìm thấy gì thì báo "Không tìm thấy trên bản đồ — sửa địa chỉ đơn hoặc nhập vị trí". Đơn đó không được xếp vào chuyến.
- Lưu tọa độ **không ghi lịch sử đơn**. Đơn giao bù (khiếu nại) chép luôn tọa độ của đơn gốc.

## Điểm xuất phát, quay về

- **Địa chỉ lấy hàng** (Cài đặt › Người gửi): tọa độ lưu ở `sender.geo`, tìm một lần rồi dùng lại. Lưu Cài đặt vẫn giữ tọa độ này.
- **Vị trí hiện tại**: định vị của máy, phải cho phép quyền vị trí.
- **Quay về điểm xuất phát**: chọn cho từng chuyến, mặc định tắt. Bật thì lộ trình tính cả chặng quay về.

## Cách tính lộ trình

1. BE hỏi OSRM **ma trận quãng đường / thời gian** giữa mọi cặp điểm (điểm xuất phát + các đơn), một lượt gọi.
   - Kiểu xe ô tô của máy chủ OSRM công cộng — gần với xe máy trong phố. Thời gian chỉ để tham khảo.
   - Cặp không đo được thì ước lượng: đường chim bay × 1,3, 25 km/h.
2. BO tìm thứ tự có tổng quãng đường ngắn nhất (`bo/src/lib/delivery/route.ts`):
   - **≤ 12 đơn**: quy hoạch động (Held–Karp), chắc chắn ngắn nhất.
   - **Nhiều hơn**: đi tới đơn gần nhất, rồi cải thiện bằng 2-opt + dời từng đơn tới khi không ngắn hơn được.
   - Có tính đường một chiều (ma trận không đối xứng).
3. Kết quả hiện:
   - **thứ tự giao**, mỗi chặng ghi quãng đường · thời gian;
   - **tổng quãng đường / thời gian chạy xe**;
   - mỗi đơn: **trạng thái**, **Đã trả đủ** hoặc **Cần thu X ₫**, ghi chú của khách, các nút **Google Maps**, **Gọi khách**, **Đã giao** (xem [Đi giao](#đi-giao)).

Lập lại cùng các điểm thì BO dùng lại ma trận đã có (không gọi OSRM lần nữa).

**Tải lại trang không mất lộ trình:** đơn đã chọn, lọc ngày, điểm xuất phát, quay về và lộ trình vừa lập giữ trong bản nháp trên máy (localStorage `bo-delivery-draft-v1`, `bo/src/lib/delivery/draft.ts`) tới khi bấm **Bắt đầu giao** hoặc **Lưu chuyến** — lúc đó chuyến đã lưu ở BE (chuyến đang giao luôn hiện lại sau khi tải trang). Lộ trình có đơn không còn (vd Xóa toàn bộ dữ liệu) thì bỏ lộ trình.

## Lưu chuyến / Bắt đầu giao

- **Lưu chuyến**: lưu kế hoạch (bảng `DeliveryTrip`, trạng thái `planned`), đơn không đổi. Ở tab **Chuyến đã lưu**:
  - bấm **Bắt đầu giao** để đi;
  - hoặc **xóa** chuyến (đơn không đổi).
- **Bắt đầu giao**:
  - các đơn trong chuyến còn Chờ giao chuyển **Đang giao**, giống "Giao cho vận chuyển" với đơn vị Shop tự giao, không có mã vận đơn; đơn đã Đang giao (ngoài chuyến) giữ nguyên;
  - đơn Giao không thành chuyển **Giao lại** (Đang giao, lịch sử "Giao lại lần n");
  - chuyến chuyển `active`.

## Đi giao

Chuyến đang giao hiện trên đầu trang: tiến độ `x/n đơn`, từng đơn theo thứ tự. Nút to, xếp dọc, bấm được bằng một tay trên điện thoại.

Mỗi đơn (cả ở lộ trình vừa lập lẫn chuyến đang giao) hiện **trạng thái đơn**, **Đã trả đủ** / **Cần thu X ₫** (số còn phải thu, `remaining`), **Đã giao hỏng n/3** nếu đã từng giao không được, và lý do lần gần nhất khi đang Giao không thành. Hộp hỏi lại (Đã giao, Kết thúc chuyến) hiện giữa màn hình để không tràn mép trên điện thoại.

| Nút | Việc |
|---|---|
| **Google Maps** | Mở app Google Maps chỉ đường xe máy từ vị trí hiện tại tới **địa chỉ chữ** của đơn (Google tìm số nhà / hẻm tốt hơn tọa độ OSM) |
| **Gọi khách** | Gọi SĐT của khách |
| **Đã giao** | Hỏi lại "Đã thu X ₫?" nếu còn phải thu → đơn **Hoàn tất** (tự ghi nhận thu nốt tiền, như ở trang đơn). Có cả ở lộ trình vừa lập: đơn còn Chờ giao thì ghi Giao cho vận chuyển (Shop tự giao) rồi Hoàn tất; đơn Giao không thành thì ghi Giao lại rồi Hoàn tất |
| **Giao không được** | (đơn Đang giao, trong chuyến) Nhập lý do → đơn **Giao không thành**, số lần giao cộng dồn qua mọi chuyến. Lần thứ 3 (tối đa ở Cài đặt) → **Đang hoàn về** |
| **Giao lại** | (đơn Giao không thành còn lượt, trong chuyến) Chuyển lại **Đang giao** để giao tiếp trong chuyến này — không bỏ sót đơn. Không bấm thì đơn vẫn nằm trong danh sách **Lập chuyến mới** để giao chuyến sau |

- Mọi đơn đã Hoàn tất / hoàn về / hủy thì chuyến **tự kết thúc** (`done`). Còn đơn Giao không thành (giao lại được) thì chuyến chờ: bấm Giao lại, hoặc **Kết thúc chuyến**. Còn đơn chưa giao xong thì báo "n đơn chưa giao xong nằm ở Lập chuyến mới để giao lần sau".
- Kết thúc khi còn đơn **Đang giao** (chưa bấm Đã giao / Giao không được) thì hỏi lại; các đơn đó **trả về Chờ giao** (`POST /admin/orders/:id/unship`): bỏ lượt giao hiện tại (cả phí lượt đó), **không** tính lượt giao hỏng (số lần đã hỏng trước đó giữ nguyên), lịch sử ghi "Chưa giao — kết thúc chuyến, trả về Chờ giao", và đơn trở lại danh sách **Lập chuyến mới**.
- Tab Chuyến đã lưu giữ 10 chuyến xong gần nhất.

## Trên điện thoại

- Danh sách đơn không cuộn lồng; bấm cả thẻ đơn để chọn / bỏ chọn.
- Nút **Lập lộ trình · n đơn** / **Bắt đầu giao** + **Lưu chuyến** nằm ở thanh dính đáy màn hình (chỉ khi đã chọn đơn hoặc có lộ trình). Lập xong tự cuộn tới lộ trình; Bắt đầu giao thì cuộn lên chuyến Đang giao.
- Nút từng đơn xếp lưới 2 cột, cao 44px: Google Maps · Gọi khách / Đã giao · Giao không được (hoặc Giao lại). Ở lộ trình vừa lập, Đã giao là nút phụ (nút chính là Bắt đầu giao).
- Đơn đã xong (Hoàn tất / hoàn về / hủy) mờ đi. Nút **Kết thúc chuyến** ở cuối danh sách, cả hàng.

## Giới hạn của dịch vụ miễn phí

| Dịch vụ | Giới hạn | Cách BE xử lý |
|---|---|---|
| Nominatim | Tối đa **1 lượt / giây**, cần User-Agent riêng | BE xếp hàng các lượt tìm (cách nhau 1,1 giây). Lập chuyến nhiều đơn chưa có vị trí sẽ mất vài giây mỗi đơn — chỉ lần đầu, vì tọa độ được lưu vào đơn |
| OSRM | Máy chủ demo, không cam kết luôn chạy | Lỗi / quá tải thì báo "thử lại" (`503` / `429`) |

**Chạy BE trên máy mà mọi đơn đều không tìm được vị trí:** một số nhà mạng không phân giải `nominatim.openstreetmap.org` (`nslookup` ra NXDOMAIN). Đổi DNS của máy sang `1.1.1.1` hoặc `8.8.8.8`.

Biến môi trường (không bắt buộc) — xem [backend.md](../backend.md#bản-đồ-openstreetmap-trang-giao-đơn).

## Kỹ thuật

| Phần | File |
|---|---|
| BE gọi OSM | `be/src/geo/osm.ts` |
| BE API (`/api/admin/geo`, `/api/admin/delivery`) | `be/src/delivery/delivery.module.ts` |
| Kiểu tọa độ (BE) | `be/src/common/geo-point.ts` |
| BO trang | `bo/src/pages/deliveries.tsx` |
| BO component | `bo/src/components/delivery/` (`stop-list.tsx` danh sách theo thứ tự, `stop-actions.tsx` thông tin + nút từng đơn) |
| BO logic | `bo/src/lib/delivery/` (`route.ts` tìm thứ tự, `distance.ts` ước lượng, `geo.ts` gọi BE, `links.ts` link Google Maps theo địa chỉ) |
| BO kho dữ liệu | `bo/src/hooks/use-delivery.ts` |

**Chế độ dữ liệu local (e2e):**
- không gọi mạng;
- tọa độ giả cố định theo chữ địa chỉ quanh TP.HCM;
- quãng đường ước lượng;
- chuyến lưu ở localStorage `bo-delivery-trips-v1` (bản nháp Lập chuyến mới luôn ở `bo-delivery-draft-v1`, cả khi dùng BE).

**Test:**

| Loại | File |
|---|---|
| BO logic | `bo/e2e/logic/delivery.spec.ts` (so với thử mọi thứ tự) |
| BO giao diện | `bo/e2e/delivery.spec.ts` |
| BE unit | `be/src/geo/osm.spec.ts` |
| BE e2e | `be/test/delivery.e2e-spec.ts` |
