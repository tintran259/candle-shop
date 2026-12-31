# API Backend

Tài liệu mọi endpoint đang có của `be/`. Cách cài đặt, biến môi trường, bảng DB ở [backend.md](./backend.md). Khi chạy BE trên máy có thêm Swagger tại `/api/docs` (trên Render tắt — Render đặt sẵn `RENDER=true`; muốn bật thì thêm biến `SWAGGER=true`).

> **Trạng thái:** đã có đăng nhập (PIN), API nhóm 1 (cài đặt, danh mục, khách hàng, mã giảm giá), nhóm 2 (kho nguyên liệu, phiếu kho, sản xuất, sản phẩm), nhóm 3 (sản phẩm hủy đơn; Thủ công đã bỏ 22/12/2026) và nhóm 4 (đơn hàng, đơn nháp, thông báo đã đọc) — đủ mọi trang của BO. BO đã dùng các API này (giai đoạn 4).

## Quy ước chung

- **Địa chỉ:** `http://localhost:4000/api` khi chạy trên máy. Mọi đường dẫn dưới đây tính từ `/api`.
- **Định dạng:** JSON (`Content-Type: application/json`).
- **Đăng nhập:** mọi endpoint cần header `Authorization: Bearer <token>`, trừ `POST /auth/login` và `GET /health`. Lấy token ở `POST /auth/login`.
- **Chống ghi trùng:** yêu cầu ghi (POST / PUT / PATCH / DELETE) có thể gắn header `Idempotency-Key: <chuỗi ≤ 100 ký tự>`. Gửi lại cùng khóa, cùng method và đường dẫn trong 1 giờ thì BE trả lại kết quả lần đầu, không làm lại (BO tự gửi lại khi mất mạng). Lần đầu lỗi thì không giữ, gửi lại sẽ chạy lại. Khóa nhớ trong bộ nhớ BE (khởi động lại thì quên).
- **Giới hạn:** mỗi IP tối đa 600 request / phút (đổi bằng `RATE_LIMIT_PER_MIN`), vượt thì 429 `"Gọi máy chủ quá nhiều, thử lại sau ít phút."` kèm header `Retry-After`.
- **Tiền:** VNĐ, số nguyên (`150000` = 150.000 ₫).
- **Ngày:** ngày kiểu `"YYYY-MM-DD"` (vd ngày mã giảm giá); thời điểm kiểu ISO 8601 (`"2026-11-09T03:48:18.000Z"`); hạn token là số mili giây (`expiresAt`).
- **Trường không có giá trị** thì không có trong kết quả (không trả `null`), giống dữ liệu của BO.

### Lỗi

| Mã | Khi nào | Nội dung |
|---|---|---|
| 400 | Dữ liệu gửi lên sai | Sai kiểu / thiếu trường: `{ "message": ["PIN gồm 6 chữ số."], "error": "Bad Request", "statusCode": 400 }` (`message` là **danh sách**). Sai quy tắc nghiệp vụ: `{ "message": "Mã dài 4–20 ký tự.", "error": "Bad Request", "statusCode": 400 }` (`message` là chuỗi) |
| 401 | Chưa đăng nhập, token sai / hết hạn, PIN sai | `{ "message": "Phiên đăng nhập hết hạn, đăng nhập lại.", "error": "Unauthorized", "statusCode": 401 }` |
| 404 | Không có bản ghi | `{ "message": "Không tìm thấy khách hàng.", "error": "Not Found", "statusCode": 404 }` |
| 409 | Trùng, hoặc không được phép do dữ liệu liên quan | `{ "message": "Mã này đã tồn tại.", "error": "Conflict", "statusCode": 409 }`; một số lỗi kèm thêm trường (xem từng endpoint) |
| 429 | Nhập sai PIN nhiều lần, đang khóa | `{ "message": "...", "retryIn": 900 }` |
| 503 | Máy chủ chưa cấu hình / không kết nối được DB | `{ "message": "...", "error": "Service Unavailable", "statusCode": 503 }` |

---

## Đăng nhập

Một người dùng, đăng nhập bằng **PIN 6 số**, không phân quyền. PIN đặt bằng biến `ADMIN_PIN_HASH` (xem [backend.md](./backend.md#cài-đặt-lần-đầu)).

### `POST /auth/login`

Không cần token.

**Gửi lên**

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `pin` | string | ✔ | Đúng 6 chữ số |
| `remember` | boolean | | `true`: phiên 30 ngày (ghi nhớ thiết bị). Không gửi / `false`: 12 giờ |

```json
{ "pin": "739214", "remember": true }
```

**Trả về 200**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `token` | string | Gửi kèm mọi request: `Authorization: Bearer <token>` |
| `name` | string | `"Admin 2510"` |
| `expiresAt` | number | Hạn phiên (mili giây kể từ 1970) |

```json
{ "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....", "name": "Admin 2510", "expiresAt": 1796788189978 }
```

**Lỗi**

| Mã | Nội dung |
|---|---|
| 400 | PIN không đúng 6 chữ số — `["PIN gồm 6 chữ số."]`. Không tính vào số lần sai |
| 401 | PIN sai: `{ "message": "PIN không đúng.", "remaining": 4 }` — `remaining` là số lần còn thử trước khi bị khóa |
| 429 | Đang khóa: `{ "message": "Nhập sai PIN nhiều lần, tạm khóa đăng nhập.", "retryIn": 900 }` — `retryIn` là số giây còn khóa. Đang khóa thì nhập đúng PIN cũng bị từ chối |
| 503 | Chưa đặt `ADMIN_PIN_HASH` hoặc `JWT_SECRET`: `"Máy chủ chưa cấu hình PIN đăng nhập."` |

**Chặn đoán thử:** sai 5 lần liên tiếp thì khóa **chung toàn hệ thống** (không theo IP). Thời gian khóa tăng dần mỗi lần bị khóa: 15 phút → 1 giờ → 6 giờ → 24 giờ (giữ 24 giờ từ đó). Đăng nhập đúng thì đếm lại từ đầu. Mở khóa ngay: xóa dòng `admin` trong bảng `LoginGuard`.

### `GET /auth/me`

Phiên đăng nhập hiện tại.

**Trả về 200:** `{ "name": "Admin 2510", "expiresAt": 1796788189978 }`

**Lỗi:** 401 khi không có token, token sai hoặc hết hạn.

### `POST /auth/logout-all`

Đăng xuất mọi thiết bị (kể cả máy đang gọi): mọi token cấp trước thời điểm này bị từ chối (401). Dùng khi lỡ mất máy / nghi lộ phiên. Không gửi body. Mốc thu hồi lưu ở `LoginGuard.revokedBefore`; BE đọc lại mỗi 30 giây.

**Trả về 200:** `{ "ok": true }` · **Lỗi:** 401 chưa đăng nhập.

### `GET /health`

Không cần token. Chỉ báo máy chủ còn chạy, **không truy vấn DB** — Render health check và dịch vụ giữ thức (UptimeRobot) gọi đường này, nên BE không ngủ mà DB Neon vẫn tự ngủ khi không ai dùng.

**Trả về 200:** `{ "ok": true }`

### `GET /health/db`

Không cần token. Kiểm tra thêm kết nối DB (`SELECT 1`, đánh thức DB nếu đang ngủ). Gọi tay khi cần xem DB còn kết nối được không; đừng cho dịch vụ giữ thức gọi đường này.

**Trả về 200:** `{ "ok": true, "db": true }` · **503:** `"Không kết nối được DB."`

---

## Cài đặt

### `GET /admin/settings`

Lần đầu (DB chưa có cài đặt) tự tạo giá trị mặc định giống BO rồi trả về.

**Trả về 200: `ShopSettings`**

| Trường | Kiểu | Mặc định | Ghi chú |
|---|---|---|---|
| `depositPercent` | number | 50 | % cọc, tính trên tiền hàng |
| `maxDeliveryAttempts` | number | 3 | Số lần giao tối đa trước khi hoàn về |
| `resendFee` | number | 30000 | Phí gửi lại đơn mặc định |
| `dailyCapacity` | number | 20 | Số cây xưởng làm mỗi ngày, 0 = không giới hạn |
| `leadDays` | number | 3 | Số ngày làm tối thiểu |
| `minMargin` | number | 50 | Lãi tối thiểu (%) |
| `priceMarkup` | number | 2.5 | Hệ số gợi ý giá |
| `sender` | `{ name, phone, address, area?, geo? }` | `{ "2510 Candle", "", "" }` | Người gửi in trên nhãn, phiếu đơn. `name`, `phone` cũng hiện trên web (`GET /shop/contact`) |
| `shippingOptions` | `ShippingOption[]` | Tiêu chuẩn 0 ₫ 3 ngày; Nhanh 50.000 ₫ 1 ngày | Theo thứ tự hiển thị |
| `carriers` | `Carrier[]` | GHN, GHTK, Viettel Post, J&T Express, Shop tự giao | Theo thứ tự hiển thị |
| `orderSupplies` | `{ materialId, quantity, price? }[]` | `[]` | Vật dụng kèm đơn mặc định (hộp, thiệp…) — nút Thêm vật dụng mặc định ở Tạo đơn. `price` có = tính tiền khách |
| `socials` | `{ id, platform, label, url, enabled }[]` | `[]` | Mạng xã hội ở chân trang web, theo thứ tự. `platform`: `facebook` / `instagram` / `tiktok` / `youtube` / `threads` / `zalo` / `shopee` / `other`; `label` trống = tên nền tảng |

`ShippingOption`: `{ id: string, name: string, fee: number, days: number, enabled: boolean }`

`Carrier`: `{ id: string, name: string, trackingUrl?: string, requireCode: boolean, enabled: boolean }` — `trackingUrl` có `{code}` thay cho mã vận đơn.

```json
{
  "depositPercent": 50, "maxDeliveryAttempts": 3, "resendFee": 30000, "dailyCapacity": 20, "leadDays": 3, "minMargin": 50, "priceMarkup": 2.5,
  "sender": { "name": "2510 Candle", "phone": "", "address": "" },
  "shippingOptions": [{ "id": "standard", "name": "Tiêu chuẩn", "fee": 0, "days": 3, "enabled": true }],
  "carriers": [{ "id": "ghn", "name": "Giao Hàng Nhanh", "trackingUrl": "https://donhang.ghn.vn/?order_code={code}", "requireCode": true, "enabled": true }]
}
```

### `PUT /admin/settings`

Lưu **toàn bộ** cài đặt, thay hết phương thức giao và đơn vị vận chuyển theo đúng thứ tự gửi lên. Đơn đã tạo giữ giá trị lúc tạo.

**Gửi lên:** đủ mọi trường như `GET` trả về.

| Trường | Quy tắc |
|---|---|
| `depositPercent` | Số nguyên 1–99 |
| `maxDeliveryAttempts` | 1–10 |
| `resendFee` | ≥ 0 |
| `dailyCapacity` | 0–1000 |
| `leadDays` | 0–30 |
| `minMargin` | 0–95 |
| `priceMarkup` | Số 1–20 (có thể lẻ, vd 2.5) |
| `sender.name` | Bắt buộc, ≤ 60 ký tự. `phone` ≤ 20, `address` ≤ 300. `area`: mã hành chính như `Order.shippingArea`, không gửi = xóa mã. `geo`: tọa độ địa chỉ lấy hàng như `Order.shippingGeo` (điểm xuất phát mặc định của trang Giao đơn), không gửi = xóa |
| `shippingOptions` | ≥ 1 phương thức; ≥ 1 phương thức `enabled`; tên không trùng (không phân biệt hoa thường). Mỗi phương thức: `name` ≤ 40, `fee` ≥ 0, `days` 0–60 |
| `carriers` | ≥ 1 đơn vị; ≥ 1 đơn vị `enabled`; tên không trùng. `trackingUrl` (nếu có) bắt đầu bằng `http` và chứa `{code}` |
| `socials` | Không bắt buộc (không gửi thì giữ nguyên). Tối đa 10 (`Tối đa 10 mạng xã hội.`); `platform` trong danh sách (`Nền tảng không hợp lệ.`); `url` bắt đầu bằng `https://` (`Link mạng xã hội phải bắt đầu bằng https://`); `label` ≤ 30 ký tự |

**Trả về 200:** `ShopSettings` sau khi lưu.

**Lỗi 400:** `"Cần ít nhất một phương thức đang dùng."`, `"Tên phương thức bị trùng."`, `"Cần ít nhất một đơn vị đang dùng."`, `"Tên đơn vị bị trùng."`, `["Link bắt đầu bằng http và có {code}."]`, giá trị ngoài khoảng.

---

## Danh mục

**`Category`:** `{ id: string, name: { vi: string, en: string }, color: string, hidden: boolean, parentId: string | null }`

`parentId`: mã danh mục cha (`null` = danh mục cấp trên cùng). **Tối đa hai cấp** — quy tắc ở [pages/categories.md](./pages/categories.md#danh-mục-con).

`color` là màu tag: `default`, `magenta`, `red`, `volcano`, `orange`, `gold`, `lime`, `green`, `cyan`, `blue`, `geekblue`, `purple`.

### `GET /admin/categories`

**Trả về 200:** `Category[]` theo thứ tự sắp xếp.

### `POST /admin/categories`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `id` | string | | Bỏ trống thì tạo từ tên tiếng Việt: `"Nước hoa"` → `"nuoc-hoa"` (trùng thì thêm `-2`, `-3`…) |
| `name.vi` | string | ✔ | 1–40 ký tự |
| `name.en` | string | ✔ | ≤ 40; để `""` thì dùng tên tiếng Việt |
| `color` | string | | Mặc định `default` |
| `hidden` | boolean | | Mặc định `false` |
| `parentId` | string \| null | | Mã danh mục cha (phải là danh mục cấp trên cùng). Bỏ trống / `null` = danh mục cha |

```json
{ "name": { "vi": "Nước hoa", "en": "Perfume" }, "color": "purple" }
```

**Trả về 201:** `Category` vừa tạo (thêm vào cuối danh sách).

**Lỗi 409:** `"Đã có danh mục tên này."` (so không dấu, không phân biệt hoa thường), `"Mã danh mục đã tồn tại."`, `"Chỉ chọn được danh mục cấp trên cùng làm danh mục cha (tối đa hai cấp)."`. **Lỗi 404:** `"Không tìm thấy danh mục cha."`

### `PATCH /admin/categories/:id`

Gửi trường cần đổi: `name?`, `color?`, `hidden?`, `parentId?` (`null` = thành danh mục cha; cùng quy tắc như trên).

**Trả về 200:** `Category` sau khi sửa. **Lỗi:** 404 không có danh mục / không có danh mục cha; 409 tên trùng, `"Danh mục không thể là con của chính nó."`, cha không phải cấp trên cùng, `"Danh mục đang có danh mục con nên không thể làm con của danh mục khác."`

### `PUT /admin/categories/order`

Sắp xếp lại (kéo thả trên BO).

**Gửi lên:** `{ "ids": ["trai-cay", "nuoc-hoa"] }` — **đủ mọi** danh mục, mỗi id một lần, theo thứ tự mới.

**Trả về 200:** `Category[]` theo thứ tự mới. **Lỗi 409:** `"Danh sách sắp xếp không khớp danh mục hiện có."`

### `DELETE /admin/categories/:id`

**Trả về 204** (không có nội dung). **Lỗi:** 404; 409 khi còn danh mục con: `"Danh mục còn 2 danh mục con — chuyển hoặc xóa danh mục con trước."`; khi còn sản phẩm dùng danh mục: `"Danh mục còn 3 sản phẩm — chuyển sản phẩm sang danh mục khác trước khi xóa."`

---

## Concept

Dịp lễ / bộ sưu tập (Noel, Tết…) — phân loại thứ hai bên cạnh danh mục. Quy tắc ở [pages/concepts.md](./pages/concepts.md).

**`Concept`:** như `Category` + thời gian bán: `{ id, name: { vi, en }, color, hidden, startsOn: string | null, endsOn: string | null }` — ngày `YYYY-MM-DD` (giờ Việt Nam), `null` = không giới hạn đầu đó.

| Endpoint | Gửi lên | Trả về | Lỗi |
|---|---|---|---|
| `GET /admin/concepts` | | `Concept[]` theo thứ tự | |
| `POST /admin/concepts` | `{ id?, name: { vi, en }, color?, hidden?, startsOn?, endsOn? }` — bỏ trống `id` thì tạo từ tên, `en` rỗng thì lấy `vi` | 201 `Concept` | 409 `"Đã có concept tên này."` (so không dấu), 409 `"Mã concept đã tồn tại."` |
| `PATCH /admin/concepts/:id` | `{ name?, color?, hidden?, startsOn?, endsOn? }` — không gửi ngày thì giữ, `null` thì bỏ | `Concept` | 404, 409 tên trùng |
| `PUT /admin/concepts/order` | `{ ids }` — đủ và đúng mọi concept | `Concept[]` | 409 `"Danh sách sắp xếp không khớp concept hiện có."` |
| `DELETE /admin/concepts/:id` | | 204 — sản phẩm đang gắn concept này chỉ rời khỏi concept | 404 |

Lỗi ngày (thêm / sửa): 400 `"Ngày không đúng định dạng."` (không phải `YYYY-MM-DD`), `"Ngày không đúng."` (vd 30/02), `"Ngày kết thúc phải sau hoặc trùng ngày bắt đầu."`.

---

## Khách hàng

Hồ sơ gộp theo số điện thoại. Số đơn, đã chi, nhóm khách (VIP, Khách quen…) BO tự tính từ đơn — API chỉ giữ hồ sơ.

**`Customer`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | vd `"cus-889900"` |
| `name` | string | |
| `email` | string | Có thể `""` |
| `phone` | string | Giữ nguyên cách viết, vd `"0944 889 900"` |
| `hasAccount` | boolean | Có tài khoản trên web |
| `newsletter` | boolean | Nhận email ưu đãi |
| `tags` | string[] | Nhãn nội bộ |
| `note` | string? | Ghi chú nội bộ |
| `blocked` | boolean | Chặn đặt hàng |
| `blockReason` | string? | Có khi `blocked` |
| `createdAt` | string | ISO |

### `GET /admin/customers`

**Trả về 200:** `Customer[]`, mới tạo trước.

### `GET /admin/customers/page`

Trang Khách hàng: số liệu mua hàng tính từ đơn (gộp theo số điện thoại; không tính đơn hủy và đơn gửi bù khiếu nại), lọc / tìm / sắp xếp / phân trang ở BE.

| Query | Ghi chú |
|---|---|
| `q` | Tên / email (không dấu) hoặc từ 3 chữ số điện thoại |
| `segment` | `all` (mặc định), `vip`, `returning`, `new`, `at-risk`, `none`, `blocked` |
| `account` | `all`, `account`, `guest` |
| `tag` | Nhãn |
| `sort` | `recent` (mặc định, khách chưa mua xuống cuối), `spent`, `orders`, `newest` |
| `page`, `limit` | Từ 1; `limit` mặc định 10, tối đa 5000 (Xuất Excel) |

**Trả về 200:**

```json
{
  "items": [{ "customer": { /* Customer */ }, "stats": { "orderCount": 2, "cancelled": 0, "failedDeliveries": 0, "spent": 340000, "average": 170000, "lastOrderAt": "…", "firstOrderAt": "…", "segment": "returning" } }],
  "total": 20,
  "counts": { "all": 20, "vip": 2, "returning": 1, "new": 14, "at-risk": 0, "none": 3, "blocked": 0 },
  "summary": { "customers": 20, "newIn30": 14, "buyers": 17, "returning": 4, "spentTotal": 18500000 },
  "tags": ["Mua quà tặng"]
}
```

Nhóm: VIP (đã chi từ 3 triệu hoặc từ 4 đơn) → Lâu chưa mua (hơn 60 ngày) → Khách quen (từ 2 đơn) → Khách mới; chưa có đơn hợp lệ = Chưa mua. `counts`, `summary`, `tags` tính trên mọi khách (không theo bộ lọc). `summary.newIn30`: khách có đơn hợp lệ đầu tiên trong 30 ngày gần đây (giờ VN).

### `GET /admin/customers/:id`

**Trả về 200:** `Customer`. **Lỗi:** 404 `"Không tìm thấy khách hàng."`

### `POST /admin/customers`

Thêm khách (vd khách mới khi tạo đơn tại BO).

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `id` | string | | Bỏ trống thì `cus-` + 6 số cuối của SĐT |
| `name` | string | ✔ | 1–60 ký tự |
| `phone` | string | ✔ | 9–20 ký tự gồm số, khoảng trắng, `+ . ( ) -` |
| `email` | string | | Email hợp lệ hoặc `""` |
| `hasAccount`, `newsletter` | boolean | | Mặc định `false` |
| `tags` | string[] | | Mỗi nhãn ≤ 30 ký tự |
| `note` | string | | ≤ 500 |
| `createdAt` | string | | ISO, mặc định lúc tạo |

```json
{ "name": "Ngô Thanh Vy", "phone": "0944 889 900" }
```

**Trả về 201:** `Customer`.

**Lỗi 409:** số điện thoại đã thuộc hồ sơ khác (so theo chữ số, bỏ khoảng trắng): `{ "message": "Số này đã thuộc hồ sơ Ngô Thanh Vy.", "customerId": "cus-889900" }`; `"Mã khách đã tồn tại."`

### `PATCH /admin/customers/:id`

Gửi trường cần đổi: `name?`, `phone?`, `email?`, `newsletter?`, `tags?`, `note?`, `blocked?`, `blockReason?`.

- `tags`: bỏ khoảng trắng đầu cuối, bỏ nhãn trống và nhãn trùng.
- `note: ""` thì xóa ghi chú.
- `blocked: true` kèm `blockReason` để chặn; `blocked: false` thì xóa luôn lý do chặn.

```json
{ "blocked": true, "blockReason": "Bom hàng 2 lần" }
```

**Trả về 200:** `Customer` sau khi sửa. **Lỗi:** 404; 409 số điện thoại mới đã thuộc hồ sơ khác (kèm `customerId`).

---

## Mã giảm giá

**`Discount`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | |
| `code` | string | Viết hoa, không dấu, 4–20 ký tự |
| `description` | string? | Mô tả cho khách |
| `type` | `"percent"` \| `"fixed"` \| `"freeship"` | Giảm %, giảm số tiền, miễn phí giao |
| `value` | number | % (1–100) hoặc số tiền; `freeship` luôn `0` |
| `maxDiscount` | number? | Giảm tối đa, chỉ với `percent` |
| `minOrder` | number? | Đơn tối thiểu |
| `scope` | `"all"` \| `"products"` \| `"custom"` | Mọi sản phẩm / chỉ nến có sẵn / chỉ nến theo yêu cầu |
| `firstOrderOnly` | boolean | Chỉ khách đặt lần đầu |
| `customerIds` | string[]? | Mã riêng: chỉ các khách này dùng được. Không có = mọi khách |
| `startsAt` | string | `YYYY-MM-DD` |
| `endsAt` | string? | `YYYY-MM-DD`, không có = không hết hạn |
| `usageLimit` | number? | Tổng lượt dùng tối đa |
| `perCustomerLimit` | number? | Mỗi khách tối đa |
| `used` | number | Số lượt đã dùng |
| `active` | boolean | `false` = tạm dừng |
| `createdAt` | string | `YYYY-MM-DD` |

Trạng thái (Đang chạy, Lên lịch, Hết hạn, Hết lượt, Tạm dừng) BO tự tính từ các trường trên.

### `GET /admin/discounts`

**Trả về 200:** `Discount[]`, mới tạo trước.

### `POST /admin/discounts`

**Gửi lên:** các trường của `Discount`, trừ `used` và `createdAt` (không bắt buộc). `id` bỏ trống thì tự tạo.

| Trường | Bắt buộc | Quy tắc |
|---|---|---|
| `code` | ✔ | Tự bỏ dấu, viết hoa, bỏ ký tự khác chữ và số (`"tết 2027"` → `"TET2027"`); 4–20 ký tự; không trùng |
| `type`, `value`, `scope`, `firstOrderOnly`, `startsAt`, `active` | ✔ | `percent`: `value` 1–100. `fixed`: `value` ≥ 1000 và nhỏ hơn `minOrder` (nếu có) |
| `endsAt` | | Không trước `startsAt` |
| `customerIds` | | Mỗi id phải là khách có thật |
| `maxDiscount`, `minOrder`, `usageLimit`, `perCustomerLimit`, `description` | | `usageLimit`, `perCustomerLimit` ≥ 1; `description` ≤ 120 |

```json
{ "code": "TET2027", "description": "Khuyến mãi Tết", "type": "percent", "value": 20, "maxDiscount": 300000, "scope": "products", "firstOrderOnly": false, "startsAt": "2027-01-20", "endsAt": "2027-02-20", "usageLimit": 100, "perCustomerLimit": 1, "active": true }
```

**Trả về 201:** `Discount`.

**Lỗi:** 400 `"Mã dài 4–20 ký tự."`, `"Mức giảm từ 1 đến 100%."`, `"Nhập số tiền giảm."`, `"Đơn tối thiểu phải lớn hơn số tiền giảm."`, `"Ngày kết thúc phải sau ngày bắt đầu."`, `"Có khách không còn trong danh sách khách hàng."`; 409 `"Mã này đã tồn tại."`

### `PUT /admin/discounts/:id`

Sửa toàn bộ mã (drawer sửa mã). Gửi lên giống `POST`. **Giữ nguyên** `used` và `createdAt`. Gửi `customerIds: []` hoặc bỏ trường này thì mã thành dùng cho mọi khách.

**Trả về 200:** `Discount`. **Lỗi:** như `POST`, thêm 404.

### `PATCH /admin/discounts/:id`

Đổi nhanh trên bảng.

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `active` | boolean | Tạm dừng / bật lại |
| `used` | number | Đặt lại số lượt đã dùng (≥ 0) |

**Trả về 200:** `Discount`. **Lỗi:** 404.

### `DELETE /admin/discounts/:id`

**Trả về 204.** **Lỗi:** 404.

---

## Giao đơn

Trang Giao đơn ([pages/delivery.md](./pages/delivery.md)): tọa độ, quãng đường (OpenStreetMap, BE gọi thay trình duyệt), chuyến giao.

### `POST /admin/geo/geocode`

Body `{ address }` (3–300 ký tự). **Trả về** `{ lat, lng, formatted?, approx }`.
- `approx: true` = không có đúng số nhà, lấy vị trí của đường / phường.
- Không tìm thấy → `404`.
- Nominatim quá tải → `429`; mạng / máy chủ lỗi → `503`.
- BE giãn cách các lượt gọi 1,1 giây.

### `POST /admin/geo/matrix`

Body `{ points: [{ lat, lng }] }` (2–26 điểm). **Trả về** `{ distance: number[][], duration: number[][] }`: mét / giây từ điểm `i` tới `j` (OSRM). Cặp không có đường → `null`.

### `PUT /admin/delivery/orders/:id/geo`

Body `{ lat, lng, source: "auto" | "manual", address?, approx? }`. Lưu tọa độ địa chỉ giao của đơn, không ghi lịch sử. **Trả về** `{ orderId, geo }`. Đơn không có → `404`.

### `DELETE /admin/delivery/orders/:id/geo`

Bỏ tọa độ. **Trả về 204.**

### `GET /admin/delivery/trips`

Các chuyến chưa xong (mới nhất trước) + 10 chuyến xong gần nhất.

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | |
| `status` | `planned` / `active` / `done` | Đã lập / Đang giao / Xong |
| `start` | `{ lat, lng, label? }` | Điểm xuất phát |
| `roundTrip` | boolean | Quay về điểm xuất phát |
| `stops` | `[{ orderId, distance?, duration? }]` | Theo thứ tự giao; chặng từ điểm trước (mét / giây) |
| `distance`, `duration` | int | Tổng (gồm chặng quay về) |
| `createdAt`, `updatedAt` | ISO | |

### `POST /admin/delivery/trips`

Body như trên (không có `createdAt` / `updatedAt`; `id`, `status` tùy chọn). Tối đa 25 đơn.
- Đơn trùng / không còn → `400`.
- `id` đã có → `400`.

**Trả về 201.** Đổi trạng thái đơn (Đang giao, Khách đã nhận…) vẫn dùng các API đơn hàng.

### `PUT /admin/delivery/trips/:id`

Thay cả chuyến (thứ tự, trạng thái). Không có → `404`.

### `DELETE /admin/delivery/trips/:id`

**Trả về 204.** Đơn không đổi.

## Nguồn sỉ

Danh bạ nơi mua sỉ nguyên liệu ([pages/suppliers.md](./pages/suppliers.md)). Chỉ lưu liên lạc, chưa nối Kho.

**`Supplier`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | Bỏ trống khi thêm thì tự tạo `sup-…` |
| `name` | string | Bắt buộc, tối đa 120 ký tự, cắt khoảng trắng hai đầu |
| `description` | string? | Tối đa 1000 ký tự |
| `image` | string? | URL ảnh (Cloudinary, thư mục `misc`) hoặc data URL khi chưa cấu hình kho ảnh. Có ảnh thì `icon` bị bỏ |
| `icon` | string? | Một trong `shop`, `truck`, `factory`, `inbox`, `experiment`, `fire`, `color`, `gift`, `global`, `phone` |
| `link` | string? | Không có giao thức thì BE thêm `https://` |
| `phone` | string? | Số, dấu cách, `+ ( ) . -`; ít nhất 8 chữ số |
| `address` | string? | Địa chỉ đầy đủ, tối đa 300 ký tự, gộp khoảng trắng |
| `area` | object? | Mã hành chính `{ kind: "new" \| "old", province, district?, ward }` như `shippingArea` của đơn (BE chỉ kiểm dạng; sai dạng `400`). Không có `address` thì bỏ |
| `createdAt` | string | ISO |

Bắt buộc có **`link` hoặc `phone`** (ít nhất một), không thì `400 "Nhập link hoặc số điện thoại."`.

### `GET /admin/suppliers`

**Trả về 200:** `Supplier[]`, mới thêm trước.

### `POST /admin/suppliers`

**Gửi lên:** các trường của `Supplier` (trừ `createdAt`). **Trả về 201:** `Supplier`. `id` trùng thì `409`; tên trống, link sai, SĐT quá ngắn, icon lạ, thiếu cả link lẫn SĐT thì `400`.

### `PUT /admin/suppliers/:id`

Thay toàn bộ (cùng quy tắc như thêm). **Trả về 200:** `Supplier`. Không có thì `404`.

### `DELETE /admin/suppliers/:id`

**Trả về 204.** Không có thì `404`. Ảnh trên Cloudinary không tự xóa — dọn ở Kho ảnh (ảnh đang dùng ghi "Nguồn sỉ: <tên>").

## Mùi hương

Thông tin từng mùi cho trang web `/mui-huong` ([pages/scents.md](./pages/scents.md)).

**`Scent`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | Bỏ trống khi thêm thì tự tạo |
| `slug` | string | Đường dẫn web; trống thì tạo từ tên. Chỉ chữ không dấu, số, `-`; tối đa 100. Trùng mùi khác → `409` |
| `name` | string | Bắt buộc, tối đa 80 |
| `nameEn` | string? | Tối đa 80 |
| `family` | string | `hoa`, `go`, `cam-chanh`, `ngot`, `tuoi-mat`, `thao-moc`, `trai-cay`, `cay-nong`; khác → `400 "Nhóm hương không hợp lệ."` |
| `tagline` | string? | Tối đa 160 |
| `description` | string | Tối đa 3000. `published: true` mà trống → `400 "Viết mô tả trước khi hiện mùi hương trên web."` |
| `topNotes`, `heartNotes`, `baseNotes` | string? | Tối đa 200 mỗi ô |
| `moods` | string[] | Tối đa 6 ý × 30 ký tự, cắt khoảng trắng, bỏ trùng |
| `image` | string? | URL ảnh (Cloudinary `site`) hoặc data URL |
| `materialIds` | string[] | Nguyên liệu trong Kho (tinh dầu), tối đa 10; có id không còn → `400 "Có tinh dầu không còn trong Kho, chọn lại."` |
| `sortOrder` | number | Số nhỏ trước, bằng nhau theo tên |
| `published` | boolean | Hiện trên web |
| `createdAt`, `updatedAt` | string | ISO |

Thêm / sửa / xóa thì BE báo web làm mới tag `scents`.

### `GET /admin/scents`

**Trả về 200:** `Scent[]` theo `sortOrder`, rồi tên.

### `POST /admin/scents`

**Gửi lên:** các trường của `Scent` (trừ ngày). **Trả về 201:** `Scent`. `id` trùng → `409`.

### `PUT /admin/scents/:id`

Thay toàn bộ (cùng quy tắc). **Trả về 200:** `Scent`. Không có → `404`.

### `DELETE /admin/scents/:id`

**Trả về 204.** Không có → `404`. Ảnh trên Cloudinary không tự xóa (Kho ảnh ghi "Mùi hương: <tên>").

## Cẩm nang

Bài viết Cẩm nang (blog) trên web ([pages/blog.md](./pages/blog.md)). Mọi thay đổi báo web làm mới ngay (tag `posts`).

Một bài:

```json
{
  "id": "post-m4x2", "slug": "dot-nen-lan-dau", "title": "Đốt nến lần đầu thế nào?", "excerpt": "Ba điều nhỏ…",
  "cover": "https://res.cloudinary.com/<cloud>/image/upload/v1/candle2510/blog/cam-nang-dot-nen-bia-….webp",
  "topic": "care", "content": "## Vì sao nến bị lõm\n…", "productIds": ["brown-relac"], "pinned": false,
  "seoTitle": "Cách đốt nến thơm lần đầu", "seoDescription": "…", "published": true,
  "publishedAt": "2026-12-02T03:00:00.000Z", "createdAt": "…", "updatedAt": "…"
}
```

| Trường | Ghi chú |
|---|---|
| `title` | Bắt buộc, ≤ 120 ký tự |
| `slug` | Không bắt buộc — trống thì tạo từ tiêu đề; luôn chuẩn hóa (bỏ dấu, chữ thường, gạch nối), ≤ 100. Trùng bài khác → 409 `Đường dẫn "<slug>" đã có bài khác dùng.`; không còn chữ / số → 400 |
| `topic` | Mã chủ đề: có sẵn `care` / `scent` / `gift` hoặc chủ đề đã thêm (`POST /admin/post-topics`). Không có → 400 `Chủ đề không hợp lệ.` |
| `content` | Markdown rút gọn ([cú pháp](./pages/blog.md#cú-pháp-bài-viết)). Đăng (`published: true`) mà trống → 400 `Bài cần có nội dung trước khi đăng.` |
| `excerpt` ≤ 300, `seoTitle` ≤ 70, `seoDescription` ≤ 170 | Không bắt buộc |
| `cover` | URL `https://` hoặc data URL ảnh (chưa có Cloudinary) |
| `productIds` | ≤ 8, bỏ trùng |
| `pinned` | Ghim bài này thì các bài khác tự bỏ ghim |
| `published` | `true` = hiện trên web. `publishedAt`: lần đăng đầu, giữ khi sửa / gỡ |

### `GET /admin/post-topics`

Chủ đề: 3 chủ đề có sẵn trước, rồi chủ đề đã thêm theo thứ tự tạo — `[{ "id": "care", "name": "Cách dùng nến", "slug": "cach-dung-nen" }, …]`. `slug`: đường dẫn lọc trên web (`/cam-nang?chu-de=<slug>`). Web đọc cùng danh sách ở `GET /shop/post-topics` (không cần đăng nhập).

### `POST /admin/post-topics`

**Gửi lên:** `{ "name": "Tin xưởng" }` (≤ 40 ký tự, gộp khoảng trắng). **Trả về 201:** `{ "id": "tin-xuong", "name": "Tin xưởng", "slug": "tin-xuong" }` (mã = tên bỏ dấu). Trống / không có chữ hay số → 400; trùng tên (không phân biệt hoa / thường / dấu) hoặc trùng mã → 409 `Chủ đề "<tên>" đã có.`

### `DELETE /admin/post-topics/:id`

Xóa chủ đề đã thêm. **Trả về 204.** Chủ đề có sẵn → 400 `Không xóa được chủ đề có sẵn.`; không có → 404; đang có bài (kể cả nháp) → 409 `Chủ đề "<tên>" đang có N bài — chuyển các bài sang chủ đề khác trước khi xóa.`

### `GET /admin/posts`

Mọi bài (kể cả nháp): ghim trước, rồi mới đăng trước, rồi mới tạo trước.

### `POST /admin/posts`

Gửi bài (có thể kèm `id`; thiếu thì BE tạo). **Trả về 201** bài đã lưu. `id` đã có → 409.

### `PUT /admin/posts/:id`

Ghi đè cả bài (gỡ: gửi `published: false`). Không có → 404.

### `DELETE /admin/posts/:id`

**Trả về 204.** Không có → 404. Ảnh trên Cloudinary không tự xóa — dọn ở Kho ảnh.

## Kho nguyên liệu

Kho là nơi duy nhất giữ số tồn. Với nguyên liệu có theo dõi tồn, **số tồn và giá nhập chỉ đổi qua phiếu**: sửa thông tin không đổi được hai số này. Không sửa, không xóa phiếu; ghi sai thì ghi phiếu ngược lại. Quy tắc chi tiết ở [pages/inventory.md](./pages/inventory.md).

**`Material`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | Slug, cố định sau khi tạo, vd `"sap-dau-nanh"` |
| `name` | string | |
| `sku` | string? | Mã nội bộ / nhà cung cấp |
| `category` | `"vessel"` \| `"wax"` \| `"fragrance"` \| `"wick"` \| `"dye"` \| `"decor"` \| `"packaging"` \| `"other"` | Hũ & nắp, sáp, tinh dầu, bấc, màu, trang trí, bao bì, khác |
| `unit` | `"g"` \| `"ml"` \| `"pcs"` | |
| `tracked` | boolean | `false` = không đếm tồn, luôn coi là còn hàng |
| `stock` | number | Số tồn |
| `lowStock` | number | Dưới ngưỡng này là "Sắp hết" |
| `unitCost` | number? | Giá nhập bình quân 1 đơn vị (1 g, 1 ml, 1 cái), 2 chữ số lẻ. Không có = chưa có giá |
| `jarType`, `capacity` | string?, number? | Chỉ hũ: loại hũ và dung tích (ml) |
| `salePrice` | number? | Giá bán 1 đơn vị khi bán kèm đơn (vật dụng kèm đơn Tính tiền khách điền sẵn) |
| `fill`, `burnHours` | number? | Chỉ hũ (có `jarType` + `capacity`): gram sáp đổ 1 hũ (trống = BO lấy 80% dung tích), giờ cháy đã đo. Nắp / không loại hũ thì BE bỏ |
| `recipe` | `{ materialId, quantity }[]`? | Xưởng tự sản xuất: định mức cho 1 đơn vị. Không có = nguyên liệu mua về |
| `swatch`, `note` | string? | Màu hiển thị, ghi chú |
| `images` | string[]? | Ảnh nguyên liệu (URL kho ảnh hoặc data URL), ảnh đầu là ảnh chính. Không có = chưa có ảnh |
| `updatedAt` | string | ISO |

### `GET /admin/materials`

**Trả về 200:** `Material[]`, sắp theo loại rồi tên.

### `GET /admin/materials/:id`

**Trả về 200:** `Material`. **Lỗi:** 404 `"Không tìm thấy nguyên liệu."`

### `POST /admin/materials`

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `id` | string | | Bỏ trống thì tạo từ tên (trùng thì thêm `-2`…) |
| `name` | string | ✔ | 1–80 ký tự |
| `category`, `unit` | | ✔ | Như bảng trên |
| `tracked` | boolean | ✔ | Có `recipe` thì luôn `true` |
| `stock` | number | | **Tồn ban đầu**, ghi thành phiếu Nhập thêm "Tồn ban đầu". Chỉ khi `tracked` |
| `openingTotal` | number | | Tổng tiền đã trả cho tồn ban đầu (0 = không mất tiền), giá nhập ban đầu = `openingTotal ÷ stock` |
| `lowStock` | number | | Mặc định 0 (BO điền sẵn 500 g, 500 ml, 10 cái) |
| `unitCost` | number \| null | | Chỉ dùng khi **không** theo dõi tồn |
| `jarType`, `capacity` | | | Chỉ với `vessel`; có `jarType` thì bắt buộc `capacity` |
| `fill`, `burnHours` | number \| null | | Số nguyên 1–100000 / 1–10000. Chỉ giữ khi có `jarType` + `capacity` |
| `salePrice` | number \| null | | Giá bán 1 đơn vị, số nguyên ≥ 0. `null` = bỏ |
| `recipe` | `{ materialId, quantity }[]` | | Thành phẩm sản xuất. Số lượng làm ghi bằng `POST /:id/produce`, không gửi `stock` |
| `sku`, `swatch`, `note` | string | | ≤ 30, 30, 500 ký tự |
| `images` | string[] | | Tối đa 10. Ảnh mới tải lên kho ảnh trước (`POST /admin/uploads/sign`, thư mục `craft` — tên thư mục giữ từ bản cũ, nay là ảnh Kho) |

```json
{ "name": "Sáp đậu nành", "category": "wax", "unit": "g", "tracked": true, "stock": 5000, "openingTotal": 300000, "lowStock": 500 }
```

**Trả về 201:** `Material` (ví dụ trên ra `unitCost: 60`).

**Lỗi:**
- 400 `"Nhập tồn ban đầu để chia ra giá mỗi đơn vị."` (có `openingTotal` mà tồn 0)
- 400 `"Thành phẩm sản xuất: ghi số lượng bằng phiếu Sản xuất…"`
- 400 `"Nhập dung tích cho hũ."`
- 400 lỗi công thức, như ở `PATCH`
- 409 `"Mã nguyên liệu đã tồn tại."`

### `POST /admin/materials/batch`

Tạo nhiều nguyên liệu một lần (trước đây trang Thủ công bấm Lưu; BO hiện không gọi, giữ cho nhập dữ liệu / công cụ).

**Gửi lên:** `{ "materials": [ <như POST>, … ] }`. Id đã có thì bỏ qua. Một cái lỗi thì không tạo cái nào.

**Trả về 201:** `Material[]`, chỉ gồm các nguyên liệu vừa tạo.

### `PATCH /admin/materials/:id`

Sửa thông tin và cài đặt (nút **Lưu thông tin**). **Không** đổi số tồn.

Gửi trường cần đổi: `name`, `sku`, `category`, `unit`, `tracked`, `lowStock`, `jarType`, `capacity`, `fill`, `burnHours`, `salePrice`, `recipe`, `swatch`, `images` (thay cả danh sách, `[]` = bỏ hết ảnh), `note`. Gửi được `unitCost` chỉ khi không theo dõi tồn.

- `recipe: []` thì đổi về nguyên liệu mua về (số tồn giữ nguyên).
- Chuỗi rỗng (`""`) thì xóa trường; `capacity: null` xóa dung tích.
- Đổi sang loại khác `vessel` thì tự bỏ loại hũ, dung tích.

**Trả về 200:** `Material`.

**Lỗi:**
- 400 `"Công thức không được dùng chính nguyên liệu này."`
- 400 `"Hũ gốm đang được làm từ nguyên liệu này — không dùng ngược lại được."` (chặn vòng)
- 400 `"Công thức có nguyên liệu bị trùng."`
- 400 `"Không có nguyên liệu … trong Kho."`
- 400 `"Thành phẩm sản xuất luôn theo dõi tồn."`
- 400 `"Nguyên liệu theo dõi tồn: đổi giá bằng phiếu nhập hoặc Sửa giá."`
- 404

### `DELETE /admin/materials/:id`

Xóa nguyên liệu kèm cả lịch sử phiếu. **Trả về 204.**

**Lỗi:**
- 404
- 409 khi nguyên liệu còn nằm trong công thức sản phẩm hoặc công thức sản xuất: `"Đang dùng trong công thức của Hũ gốm 150ml, Nến cam — bỏ khỏi công thức trước khi xóa."`; hoặc đơn chưa làm cần tới (nến theo yêu cầu, vật dụng): `"Còn 1 đơn đang mở (SC…) cần nguyên liệu này — làm, sửa hoặc hủy đơn trước."`

BO hiện chỉ cảnh báo trường hợp này. BE chặn hẳn, để đơn hàng không trừ thiếu nguyên liệu.

### `POST /admin/materials/:id/movements`

Ghi phiếu tay.

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `type` | `"in"` \| `"out"` \| `"adjust"` | ✔ | Nhập thêm / Xuất, hao hụt / Kiểm kê |
| `amount` | number | ✔ | `in`, `out`: lượng (> 0). `adjust`: **số đếm thực tế** (≥ 0) |
| `lotTotal` | number | với `in` | Tổng tiền lô; `0` = không mất tiền (hàng tặng, mẫu thử) |
| `note` | string | | ≤ 200 |

Cách tính giá:
- Giá lô = `lotTotal ÷ amount`.
- Giá bình quân mới = (tồn × giá cũ + lượng nhập × giá lô) ÷ tổng. Chưa có giá hoặc hết tồn thì lấy giá lô.
- Xuất và kiểm kê không đổi giá.
- Số tồn sau phiếu làm tròn tới số nguyên.

```json
{ "type": "in", "amount": 5000, "lotTotal": 400000, "note": "Lô tháng 11" }
```

**Trả về 201:** `{ "material": Material, "movement": StockMovement }`

**Lỗi:**
- 400 `"Nhập tổng tiền đã trả cho lô, hoặc 0 nếu không mất tiền."`
- 400 `"Không xuất quá số đang có (còn 5.000 g)."`
- 400 `"Nhập số lượng lớn hơn 0."`
- 400 `"Nguyên liệu không theo dõi tồn — không ghi phiếu kho."`
- 404

### `PUT /admin/materials/:id/cost`

Sửa tay giá nhập bình quân (nút **Sửa giá** / **Đặt giá**). Ghi phiếu "Sửa giá nhập", không đổi số tồn.

**Gửi lên:** `{ "unitCost": 59.8 }` (giá 1 đơn vị, giữ 2 chữ số lẻ).

**Trả về 200:** `{ "material": Material, "movement": StockMovement | null }`. `movement` là `null` khi giá không đổi; lúc đó không ghi phiếu.

### `POST /admin/materials/:id/produce`

Sản xuất một mẻ thành phẩm (vd hũ gốm) theo `recipe`:
- Mỗi nguyên liệu một phiếu `make`, trừ định mức × số lượng, ghi chú dạng "Làm Hũ gốm 150ml · 20 cái".
- Thành phẩm được cộng bằng một phiếu `make`.
- Tất cả phiếu của mẻ chung mã mẻ `SX-…`.

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `count` | number | ✔ | Số lượng làm, số nguyên ≥ 1 |
| `total` | number | | **Tự nhập** tổng chi phí cả mẻ. Bỏ trống = theo giá nguyên liệu (lượng × giá nhập bình quân) |
| `note` | string | | Ghi chú phiếu thành phẩm, vd `"Mẻ đầu tiên"` |

Tổng chi phí ÷ số lượng ra giá mỗi đơn vị, rồi gộp vào giá bình quân của thành phẩm như một lô nhập. Ví dụ: 20 hũ, mỗi hũ 350 g thạch cao (40 ₫/g) + 2 ml màu (200 ₫/ml) = 288.000 ₫, tức 14.400 ₫/hũ.

**Trả về 201:** `{ "material": Material, "batch": "SX-K3F9A", "movements": StockMovement[] }`, phiếu thành phẩm đứng đầu.

**Lỗi:**
- 400 `"Không đủ Thạch cao (cần 35.000 g, còn 12.000)."`
- 400 `"Thạch cao chưa có giá nhập — đặt giá trong Kho, hoặc tự nhập tổng chi phí mẻ."`
- 400 `"Nguyên liệu này không có công thức sản xuất."`
- 400 `["Nhập số lượng sản xuất lớn hơn 0."]`
- 404

---

## Phiếu kho

**`StockMovement`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | |
| `materialId` | string | |
| `type` | `"in"` \| `"out"` \| `"adjust"` \| `"order"` \| `"cost"` \| `"make"` | Nhập thêm, Xuất / hao hụt, Kiểm kê, Theo đơn hàng, Sửa giá nhập, Sản xuất |
| `change` | number | + nhập, − xuất; phiếu `cost` luôn 0 |
| `after` | number | Số tồn sau phiếu |
| `note` | string? | |
| `orderCode` | string? | Đơn gây ra phiếu (`order`, hoàn kho do hủy đơn) |
| `totalCost`, `unitCost` | number? | Phiếu nhập / thành phẩm: tiền lô và giá mỗi đơn vị. Phiếu `cost`: `unitCost` là giá mới |
| `previousCost` | number? | Phiếu `cost`: giá trước khi sửa |
| `batch` | string? | Mã mẻ sản xuất |
| `by` | string | Người ghi (tên trong phiên đăng nhập) |
| `at` | string | ISO |

### `GET /admin/stock-movements`

Trả phiếu mới nhất trước. Lọc bằng query, đều không bắt buộc:

| Query | Ghi chú |
|---|---|
| `type` | Một trong các loại trên |
| `materialId` | Lịch sử một nguyên liệu (drawer nguyên liệu) |
| `from`, `to` | `YYYY-MM-DD`, tính cả hai đầu, theo giờ Việt Nam |
| `q` | Tìm theo tên nguyên liệu, ghi chú, mã đơn, mã mẻ (không dấu) |
| `limit` | 1–5000, mặc định 500 |

Ví dụ: `GET /admin/stock-movements?type=in&from=2026-11-01&to=2026-11-30&q=dau nanh`

**Trả về 200:** `StockMovement[]`. **Lỗi:** 400 khi query sai dạng.

Dùng cho Xuất Excel (mọi phiếu khớp bộ lọc, `limit=5000`) và lịch sử trong drawer nguyên liệu. Trang Phiếu kho dùng bản theo trang bên dưới.

### `GET /admin/stock-movements/page`

Trang Phiếu kho: lọc, tìm, phân trang **ở BE** — BO chỉ nhận một trang. Cùng query như trên (`type`, `materialId`, `from`, `to`, `q`) + `page` (từ 1, mặc định 1) + `limit` (mặc định 10, tối đa 100). Có `q`: BE chỉ đọc các cột chữ (tên nguyên liệu, ghi chú, mã đơn, mã mẻ) để so khớp không dấu rồi lấy trang theo id.

**Trả về 200:**

```json
{ "items": [/* StockMovement của trang */], "total": 232, "totals": { "count": 232, "lotMoney": 1250000, "inCount": 120, "outCount": 112 } }
```

`totals` tính theo bộ lọc (không theo trang): số phiếu, tổng tiền lô các phiếu Nhập thêm, số phiếu cộng / trừ tồn.

Phiếu `order` (trừ theo đơn khi Bắt đầu làm) và "Hoàn kho do hủy đơn" sẽ do API đơn hàng ghi (nhóm 4, chưa làm).

---

## Sản phẩm trưng bày

Mẫu nến hiện trên web. Không có số tồn thành phẩm: khách đặt thì xưởng làm, nguyên liệu trừ theo `recipe`. BO dựng `recipe`, `size`, `waxType` từ [Công thức](./pages/products.md#công-thức) (hũ, sáp, tinh dầu, nguyên liệu khác) rồi gửi lên; BE lưu lại và kiểm tra. Quy tắc ở [pages/products.md](./pages/products.md).

**`Product`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | Sản phẩm mới lấy slug làm id; đổi slug sau đó vẫn giữ id |
| `name`, `slug` | string | |
| `description` | string? | |
| `price` | number | Giá bán |
| `salePrice` | number? | Giá giảm, nhỏ hơn `price` |
| `images` | string[] | Ảnh đầu là ảnh chính. URL hoặc data URL |
| `categoryId` | string | |
| `conceptIds` | string[] | Concept (dịp lễ), theo thứ tự ở trang Concept. Có thể rỗng |
| `size` | `"small"` \| `"medium"` \| `"big"` | Cỡ lọc ở BO, BO tự suy ra theo dung tích hũ (không còn chọn tay, web không hiện) |
| `scent`, `waxType` | string? | Nốt hương (BO tự điền tên tinh dầu đã chọn, sửa được; tối đa 120 ký tự), loại sáp. Mô tả (`description`) tối đa 2000 ký tự |
| `burnTime` | number? | Giờ cháy |
| `dimensions` | string? | Kích thước ghi tự do, tối đa 60 ký tự (vd "8 × 8 × 9 cm") |
| `weight` | number? | Trọng lượng (gram, số nguyên 1–100000) |
| `recipe` | `{ materialId, quantity }[]`? | Công thức 1 cây. Không có = "Chưa có công thức" |
| `build` | object? | Chỉ còn ở sản phẩm cũ (lựa chọn Thủ công). BO không gửi nữa — lưu lại sản phẩm thì bị bỏ; form dựng lại từ `recipe` |
| `readyStock` | number | Số cây đã làm sẵn ở shop ([Hàng có sẵn](./pages/products.md#hàng-có-sẵn)). `PUT` không gửi thì giữ nguyên |
| `status` | `"active"` \| `"hidden"` | Đang bán / Tạm ẩn |
| `isNew`, `isFeatured` | boolean | Nhãn Mới, Nổi bật |
| `rating`, `reviewCount`, `sold` | number | Chỉ đọc. `sold` đếm từ đơn chưa hủy (không tính đơn gửi bù, nến theo yêu cầu) |
| `createdAt`, `updatedAt` | string | ISO |

### `GET /admin/products`

**Trả về 200:** `Product[]`, mới tạo trước.

### `GET /admin/products/:id`

**Trả về 200:** `Product`. **Lỗi:** 404 `"Không tìm thấy sản phẩm."`

### `POST /admin/products`

**Gửi lên:** các trường của `Product`, trừ `rating`, `reviewCount`, `sold`, `createdAt`, `updatedAt`.

| Trường | Bắt buộc | Quy tắc |
|---|---|---|
| `name` | ✔ | 1–120 ký tự |
| `slug` | | Bỏ trống thì tạo từ tên; luôn chuẩn hóa (`"Nến Cam Quế"` → `"nen-cam-que"`); không trùng |
| `price` | ✔ | Số nguyên ≥ 1.000 |
| `salePrice` | | Nhỏ hơn `price` |
| `images` | ✔ | 1–10 ảnh |
| `categoryId` | ✔ | Danh mục có thật |
| `conceptIds` | | Concept có thật (trùng thì bỏ), tối đa 20. `PUT` không gửi thì sản phẩm rời mọi concept. Lỗi 400 `"Có concept không còn — tải lại trang rồi chọn lại."` |
| `size`, `status`, `isNew`, `isFeatured` | ✔ | |
| `recipe` | | Nguyên liệu có thật, không trùng, lượng > 0 |
| `description`, `scent`, `waxType`, `burnTime`, `dimensions`, `weight` | | `description` ≤ 2000, `scent` và `waxType` ≤ 120 ký tự; `burnTime` 1–1000; `dimensions` ≤ 60 ký tự (bỏ khoảng trắng đầu cuối, trống = xóa), `weight` số nguyên 1–100000 |

```json
{
  "name": "Nến Cam Quế", "price": 250000, "images": ["https://…/cam-que.webp"], "categoryId": "trai-cay",
  "size": "small", "waxType": "Sáp đậu nành", "burnTime": 25,
  "recipe": [{ "materialId": "sap-dau-nanh", "quantity": 120 }, { "materialId": "hu-gom-150", "quantity": 1 }],
  "status": "active", "isNew": true, "isFeatured": false
}
```

**Trả về 201:** `Product`.

**Lỗi:**
- 400 `"Giá giảm phải thấp hơn giá bán."`
- 400 `"Danh mục không còn — chọn danh mục khác."`
- 400 `"Không có nguyên liệu … trong Kho."`
- 400 `["Cần ít nhất 1 ảnh."]`
- 400 `["Nhập giá bán."]`
- 409 `"Slug “nen-cam-que” đã được dùng cho Nến Cam Quế."`
- 409 `"Mã sản phẩm đã tồn tại."`

### `PUT /admin/products/:id`

Sửa toàn bộ (drawer sửa). Gửi lên giống `POST`, bỏ `id`.

- Giữ nguyên `id`, `rating`, `reviewCount`, `sold`, `createdAt`.
- Không gửi `recipe` thì công thức cũ bị bỏ; `build` cũ luôn bị bỏ khi lưu lại.
- Đơn đã tạo giữ công thức chụp lúc tạo đơn.

**Trả về 200:** `Product`. **Lỗi:** như `POST`, thêm 404.

### `PATCH /admin/products`

Bật / tắt trên bảng, và thao tác khi chọn nhiều.

**Gửi lên:** `{ "ids": ["nen-cam-que", "nen-oai-huong"], "status": "hidden" }`. `ids` bắt buộc, kèm ít nhất một trong `status`, `isNew`, `isFeatured`.

**Trả về 200:** `Product[]`, các sản phẩm đã đổi. **Lỗi:** 400 `"Không có gì để đổi."`

### `POST /admin/products/delete`

Xóa một hoặc nhiều sản phẩm. **Gửi lên:** `{ "ids": ["nen-cam-que"] }`. Đơn đã xong / đã hủy giữ tên, giá, giá vốn đã chốt nên không bị ảnh hưởng.

**Trả về 200:** `{ "deleted": 1 }`. **Lỗi:** 404 khi không xóa được sản phẩm nào; 409 khi còn đơn đang mở (không xóa sản phẩm nào): `"Còn 2 đơn đang mở (SC…, SC…) — hoàn tất hoặc hủy trước. Muốn ngừng bán thì tắt Đang bán."`

---

## Sản phẩm hủy đơn

Nến theo yêu cầu đã làm xong nhưng đơn bị hủy. Mỗi dòng nến theo yêu cầu của đơn là một bản ghi, kèm số lượng. Chỉ quản lý ở BO, không hiện trên web. Bản ghi do API đơn hàng tạo khi hủy đơn đã làm (nhóm 4, chưa làm). Quy tắc ở [pages/cancelled-products.md](./pages/cancelled-products.md).

**`CancelledProduct`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id` | string | |
| `name` | string | |
| `custom` | string? | Mô tả nến theo yêu cầu (mô tả gửi xưởng) |
| `recipe` | `{ materialId, quantity }[]`? | Công thức 1 hũ, để điền sẵn khi tạo sản phẩm trưng bày |
| `personalized` | boolean | Có chữ riêng của khách (khắc tên, lời nhắn), khó bán lại |
| `images` | string[] | |
| `price` | number | Giá một cây khách đặt |
| `quantity` | number | |
| `orderId`, `orderCode`, `customerName` | string | Đơn bị hủy |
| `cancelReason` | string | |
| `cancelledAt`, `updatedAt` | string | ISO |
| `status` | `"pending"` \| `"converted"` \| `"discarded"` | Chưa xử lý / Đã tạo sản phẩm trưng bày / Đã bỏ |
| `displayProductId` | string? | Sản phẩm trưng bày tạo từ bản ghi này (khi `converted`) |

### `GET /admin/cancelled-products`

**Trả về 200:** `CancelledProduct[]`, mới hủy trước.

### `GET /admin/cancelled-products/:id`

**Trả về 200:** `CancelledProduct`. **Lỗi:** 404 `"Không tìm thấy sản phẩm hủy đơn."`

### `PATCH /admin/cancelled-products/:id`

Đổi trạng thái.

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `status` | `"pending"` \| `"converted"` \| `"discarded"` | ✔ | |
| `displayProductId` | string | với `converted` | Sản phẩm trưng bày đã tạo (`POST /admin/products` trước, rồi gọi API này). Trạng thái khác thì tự bỏ liên kết |

```json
{ "status": "converted", "displayProductId": "nen-tu-phoi-cam" }
```

**Trả về 200:** `CancelledProduct`.

**Lỗi:**
- 400 `"Cần mã sản phẩm trưng bày đã tạo."`
- 400 `"Không tìm thấy sản phẩm trưng bày này."`
- 400 khi `status` sai
- 404

---

## Đơn hàng

Luồng đơn và quy tắc ở [pages/orders.md](./pages/orders.md) và [workflow.md](./workflow.md).

**BE tính lại tiền:**
- Tạm tính = Σ giá × số lượng, theo giá từng dòng BO gửi lên. Giá nến theo yêu cầu do admin nhập ở BO (có gợi ý theo giá vốn).
- Giảm giá tính lại theo mã, đúng quy tắc checkout.
- Cọc theo % ở Cài đặt, tính trên tiền hàng (tạm tính − giảm giá), không gồm phí giao.

**Mọi thao tác chạy trong một giao dịch.** Đơn đổi cùng lúc với Kho, mã giảm giá, hồ sơ khách và sản phẩm hủy đơn. Lỗi giữa chừng thì không đổi gì. Mỗi thao tác ghi một dòng lịch sử kèm người làm (tên trong phiên đăng nhập).

**Trạng thái:**

```
pending → paid → producing → ready → shipping → completed
                                       ↓
                              delivery_failed → returning → returned → (gửi lại) shipping
cancelled: hủy từ pending, paid, producing, ready, returned; từ completed chỉ khi nhập trùng (cancel-duplicate)
```

| `status` | Nhãn |
|---|---|
| `pending` | Chờ thanh toán |
| `paid` | Đã thanh toán: giữ nguyên liệu |
| `producing` | Đang làm: đã trừ Kho |
| `ready` | Chờ giao |
| `shipping` | Đang giao |
| `completed` | Hoàn tất |
| `delivery_failed` | Giao không thành |
| `returning` | Đang hoàn về |
| `returned` | Đã hoàn về |
| `cancelled` | Đã hủy |

Thao tác sai trạng thái trả 400, vd `"Đơn đang Chờ giao — không làm được thao tác này."`

### `Order`

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id`, `code` | string | `code` dạng `SC` + YYMMDD (giờ Việt Nam) + số thứ tự trong ngày, vd `SC261109001` |
| `status` | string | Bảng trên |
| `customer` | `{ name, email, phone }` | Chụp lúc tạo / sửa đơn |
| `shippingAddress` | string | |
| `shippingGeo` | `{ lat, lng, source, address?, approx? }`? | Tọa độ địa chỉ giao ([pages/delivery.md](./pages/delivery.md#vị-trí-của-đơn)): `source` `auto` (tự tìm) / `manual` (chỉnh tay); `address` = địa chỉ lúc lấy tọa độ; `approx` = gần đúng. Lưu bằng `PUT /admin/delivery/orders/:id/geo`; sửa đơn không xóa |
| `shippingArea` | `{ kind, province, district?, ward }`? | Mã hành chính của địa chỉ giao ([pages/address.md](./pages/address.md#mã-hành-chính)): `kind` `new` (34 tỉnh, không có `district`) / `old` (63 tỉnh); mã là số nguyên dương. Đơn cũ / không chọn thì không có |
| `shippingMethod`, `shippingName`, `shippingDays` | string, string?, number? | Phương thức giao, chụp lúc tạo đơn |
| `depositPercent` | number? | % cọc lúc tạo đơn |
| `items` | `OrderItem[]` | |
| `subtotal`, `discount`, `shippingFee`, `total` | number | `shippingFee` gồm cả phí gửi lại |
| `discountCode` | string? | |
| `paymentPlan` | `"full"` \| `"deposit"` \| `"later"` | `later` = trả toàn bộ khi nhận hàng |
| `paymentMethod` | `"vnpay"` \| `"momo"` \| `"cod"` | `cod` = tiền mặt / chuyển khoản |
| `payments` | `Payment[]` | |
| `readyDate` | string | Ngày làm xong `YYYY-MM-DD` |
| `note`, `internalNote` | string? | Ghi chú của khách / nội bộ |
| `cancelReason`, `cancelOutcome`, `cancelFault` | | Khi hủy. `cancelOutcome`: `returned` (hoàn nguyên liệu) \| `stocked` (đã làm, giữ lại bán) \| `consumed`. `cancelFault`: `customer` \| `shop` |
| `refundDue` | number? | Số phải hoàn lúc hủy |
| `refund` | `{ amount, images, note?, at, by }`? | Khoản đã hoàn sau khi hủy |
| `carrier` | `{ id, name }`? | Đơn vị vận chuyển chọn lúc tạo đơn |
| `shipment` | `{ carrierId, carrier, trackingCode?, trackingUrl?, cost?, at }`? | Lượt giao hiện tại; `cost` = phí shop trả lượt này |
| `shippingCost` | number? | Tổng phí shop đã trả đơn vị vận chuyển (mọi lượt, phí hoàn hàng) |
| `deliveryAttempts`, `deliveryIssue` | number?, string? | Số lần giao không thành của lượt hiện tại, lý do gần nhất |
| `returnCondition`, `returnNote` | `"good"` \| `"damaged"`?, string? | Khi hàng hoàn về |
| `resendFee` | number? | Tổng phí gửi lại đã cộng vào đơn |
| `supplies` | `{ materialId, name, quantity, price? }[]`? | Vật dụng kèm đơn (tên chụp lúc tạo; `price` có = tính tiền khách) |
| `materialCost` | number? | Giá vốn nguyên liệu (gồm vật dụng kèm đơn) chốt lúc Bắt đầu làm |
| `wholesale` | number? | Đơn sỉ: % chiết khấu. Không có = đơn lẻ |
| `complaints` | `Complaint[]`? | |
| `replacementFor` | `{ id, code }`? | Đơn gửi bù cho đơn gốc (0 ₫) |
| `history` | `{ at, kind?, status, note?, by }[]` | `kind`: `status` \| `payment` \| `schedule` \| `delivery` \| `edit` \| `complaint` |
| `createdAt`, `updatedAt` | string | ISO |

**`OrderItem`:** `{ id, productId?, name, image?, price, quantity, custom?, craft?, recipe?, fromStock?, unit? }`
- Nguyên liệu bán lại có `unit` (đơn vị bán) và `recipe` (lượng trừ Kho cho 1 đơn vị), không có `productId` / `custom`.
- Nến có sẵn có `productId`. `fromStock`: số cây lấy từ hàng có sẵn khi Bắt đầu làm.
- Nến theo yêu cầu có `custom` (mô tả gửi xưởng) và `recipe` (công thức 1 cây chụp lúc tạo đơn). Đơn cũ có thêm `craft` (lựa chọn từng bước của Thủ công, chỉ đọc); BE không ghi `craft` cho đơn mới.

**`Payment`:** `{ id, provider, amount, status: "pending" | "success" | "failed" | "refunded", transactionId?, kind?: "refund", images?, note?, createdAt }`. Khoản hoàn một phần là số âm, kèm `kind: "refund"`.

**`Complaint`:** `{ id, reason, images, resolution: "resend" | "refund" | "none", refundAmount?, replacementId?, replacementCode?, at, by }`

### `GET /admin/orders`

Query `status` (không bắt buộc) để lọc theo một trạng thái; `scope=active` = chỉ đơn còn việc phải làm (chưa Hoàn tất / chưa hủy, hoặc còn tiền phải hoàn cho khách). **Trả về 200:** `Order[]`, mới tạo trước. BO chỉ tải `scope=active` (kho đơn trong máy: số trên menu, thông báo, Xưởng, giữ Kho, Giao đơn); các danh sách khác hỏi `GET /admin/orders/page`.

### `GET /admin/orders/page`

Trang Đơn hàng: lọc / tìm / sắp xếp / phân trang ở BE, chỉ trả đầy đủ các đơn của trang đang xem.

| Query | Ghi chú |
|---|---|
| `q` | Mã đơn, mã vận đơn, tên khách (không dấu) hoặc từ 3 chữ số điện thoại |
| `status` | `all` (mặc định) hoặc một trạng thái đơn |
| `payment` | `unpaid`, `later`, `deposit`, `paid`, `refunding`, `refunded` (cùng cách tính với BO: đã hoàn → chờ hoàn → tiền đã thu so với tổng) |
| `from`, `to` | Ngày đặt `YYYY-MM-DD` theo giờ Việt Nam, gồm cả hai đầu |
| `late` | `1` = chỉ đơn trễ hạn làm (chưa làm xong, ngày làm xong trước hôm nay) |
| `wholesale` | `1` = chỉ đơn sỉ |
| `sort` | `newest` (mặc định), `ready-soon` (chỉ đơn chưa làm xong, trừ khi có `status`), `total-desc` |
| `page`, `limit` | Từ 1; `limit` mặc định 10, tối đa 5000 (Xuất Excel) |
| `phone` | Đơn của một khách (so số điện thoại, bỏ ký tự không phải số) — hồ sơ khách, Tạo đơn, chi tiết đơn |
| `discount` | Đơn dùng một mã giảm giá — Hiệu quả của mã |
| `codes` | Danh sách mã đơn, cách nhau dấu phẩy (tối đa 2000) — Nhập Excel |
| `ids` | Danh sách id đơn, cách nhau dấu phẩy (tối đa 500) — đơn mở từ link, đơn trong chuyến giao |

**Trả về 200:** `{ items: Order[], total, counts: { all, pending, paid, … }, summary: { late, toCollect } }` — `total` = số đơn khớp bộ lọc; `counts` (số trên từng tab) và `summary` (đơn trễ hạn làm: Chờ thanh toán / Đã thanh toán / Đang làm có ngày làm xong trước hôm nay; còn phải thu của đơn không phải Chờ thanh toán / Đã hủy) tính trên mọi đơn, không theo bộ lọc.

### `GET /admin/orders/dashboard`

Tổng quan. Query `since` (`YYYY-MM-DD`, bắt buộc — ngày đầu kỳ trước). **Trả về 200:** `{ orders: Order[], firstDays: string[] }` — `orders`: đơn đặt / đổi / có thu, hoàn tiền / sự kiện / khiếu nại từ `since` (giờ Việt Nam) cộng đơn còn việc phải làm; BO tính số liệu trên phần này như cũ. `firstDays`: ngày đặt đơn hợp lệ đầu tiên của từng số điện thoại (không tính đơn hủy, đơn gửi bù), chỉ các ngày từ `since` — để đếm khách mới.

### `GET /admin/orders/discount-saved`

**Trả về 200:** `{ saved }` — tổng tiền đã giảm qua mã của các đơn không hủy (đầu trang Mã giảm giá).

### `GET /admin/orders/:id`

**Trả về 200:** `Order`. **Lỗi:** 404 `"Không tìm thấy đơn hàng."`

### `POST /admin/orders`

Tạo đơn tại BO (khách đặt qua điện thoại, Zalo, Facebook, tại cửa hàng…).

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `id` | string | | Dạng `ord-…`. Bỏ trống thì BE tự tạo. BO gửi id đã tạo sẵn để drawer đang mở giữ đúng đơn; trùng thì 409 `"Mã đơn đã tồn tại."` |
| `customer` | `{ name, phone, email? }` | ✔ | |
| `shippingAddress` | string | ✔ | |
| `shippingArea` | object | | Như trên. Sai dạng → `400`; địa chỉ mới gửi kèm `district` thì bỏ |
| `shippingMethod` | string | ✔ | id phương thức ở Cài đặt |
| `shippingFee` | number | | Bỏ trống = phí của phương thức. Admin sửa được |
| `carrierId` | string | | Đơn vị vận chuyển dự kiến |
| `lines` | `Line[]` | ✔ | 1–50 dòng, xem dưới |
| `supplies` | `{ materialId, quantity, price? }[]` | | Vật dụng kèm đơn (tối đa 30). `price` (số nguyên ≥ 0, giá 1 đơn vị) có = tính tiền khách: `subtotal` = dòng nến + Σ `price × quantity`; không có = tặng. Luôn kiểm tra / giữ / trừ / hoàn Kho cùng sản phẩm, giá nhập vào `materialCost`. Gộp nguyên liệu trùng; nguyên liệu không có trong Kho → `400` `"Vật dụng kèm đơn: có nguyên liệu không còn trong Kho."` |
| `discountCode` | string | | Tự viết hoa, bỏ ký tự lạ. Không dùng cùng `wholesale` |
| `wholesale` | number | | Đơn sỉ: % chiết khấu so với giá lẻ, 0–90. Bỏ trống = đơn lẻ. Chỉ để ghi nhận — `price` từng dòng gửi lên đã trừ |
| `paymentPlan` | `"deposit"` \| `"full"` \| `"later"` | ✔ | Cọc / Trả đủ / **Trả sau** (không thu lúc đặt, không tạo khoản thu; khách trả toàn bộ khi nhận hàng) |
| `depositPercent` | number | | % cọc của đơn này, 1–99. Bỏ trống = % trong Cài đặt. Lưu vào đơn |
| `paymentMethod` | | ✔ | |
| `received` | boolean | ✔ | Đã nhận tiền (cọc / đủ) lúc tạo: đơn vào thẳng Đã thanh toán. Trả sau: **đã xác nhận đơn** (vào thẳng `paid`, lịch sử "Xác nhận đơn · trả tiền khi nhận hàng", không thu gì) |
| `transactionId` | string | | Mã giao dịch, khi `received` |
| `readyDate` | string | ✔ | `YYYY-MM-DD` |
| `channel` | `"phone"` \| `"zalo"` \| `"facebook"` \| `"store"` \| `"other"` | ✔ | Ghi vào lịch sử: "Tạo đơn tại BO · Zalo" |
| `note`, `internalNote` | string | | |
| `allowBlocked` | boolean | | Khách đang bị chặn: gửi `true` sau khi admin chọn "Vẫn tạo đơn" |
| `allowShort` | boolean | | Kho thiếu nguyên liệu: không gửi thì 409 kèm `shortages`; gửi `true` (admin chọn "Vẫn nhận đơn") thì vẫn tạo. `PUT /admin/orders/:id` cũng nhận |

**`Line`:**
- `{ kind: "product", productId, price, quantity, name?, image? }`: nến có sẵn. Thiếu tên / ảnh thì lấy từ sản phẩm.
- `{ kind: "custom", name?, custom, recipe, price, quantity }`: nến theo yêu cầu. Bắt buộc có `custom` và `recipe`, để giữ và trừ Kho. `name` trống thì "Nến theo yêu cầu". `craft` gửi lên bị bỏ qua.
- `{ kind: "material", materialId, price, quantity }`: nguyên liệu bán lại. BE tự lấy tên, đơn vị bán (`unit`: `"kg"` = 1000 g, `"100 ml"`, `"cái"`) và `recipe` để trừ Kho; đơn trả về có `items[].unit`.

```json
{
  "customer": { "name": "Ngô Thanh Vy", "phone": "0944 889 900" },
  "shippingAddress": "25 Hàng Bạc, Hà Nội", "shippingMethod": "standard", "carrierId": "ghn",
  "lines": [
    { "kind": "product", "productId": "nen-cam", "price": 250000, "quantity": 2 },
    { "kind": "custom", "custom": "Hũ gốm · Sáp đậu nành", "recipe": [{ "materialId": "soy", "quantity": 150 }, { "materialId": "jar", "quantity": 1 }], "price": 320000, "quantity": 1 }
  ],
  "discountCode": "GIAM10", "paymentPlan": "deposit", "paymentMethod": "cod", "received": true,
  "readyDate": "2026-11-20", "channel": "zalo"
}
```

Tính tiền ví dụ trên: tạm tính 820.000; giảm 10% = 82.000; phí giao 30.000; tổng 768.000. Cọc 50% của 738.000 = 369.000. Cọc làm tròn tới nghìn, tối thiểu 1.000 ₫.

**Kèm theo:**
- Một khoản thu bằng số cần trả lúc này: cọc hoặc đủ. `received` thì khoản này thành công, không thì đang chờ.
- Có mã giảm giá thì tăng 1 lượt dùng.
- Số điện thoại chưa có hồ sơ thì tạo hồ sơ khách vãng lai.

**Trả về 201:** `{ "order": Order, "createdCustomer": true }`

**Lỗi:**
- 400 `"Mã giảm giá: Mã đã hết hạn."`. Các lý do khác: không có mã, tạm dừng, hết lượt, chưa tới ngày, mã riêng của khách khác, chưa đủ đơn tối thiểu, chỉ khách lần đầu, khách hết lượt, sai phạm vi.
- 400 `"Dòng 2: nến theo yêu cầu cần công thức để giữ và trừ Kho."`
- 400 `"Dòng 2: nguyên liệu không còn trong Kho."`
- 400 `"Đơn sỉ đã có chiết khấu — không dùng thêm mã giảm giá."`
- 400 `"Không có phương thức giao này."`
- 409 Kho không đủ trên phần còn dùng được (tồn − đang giữ cho đơn Đã thanh toán):
  ```json
  { "message": "Kho không đủ Hũ gốm (cần 8 cái, còn 7) — giảm số lượng hoặc đổi cấu hình.", "shortages": [{ "materialId": "jar", "name": "Hũ gốm", "need": 8, "available": 7 }] }
  ```
- 409 khách bị chặn: `{ "message": "Ngô Thanh Vy đang bị chặn đặt hàng: Bom hàng.", "customerId": "cus-889900", "blocked": true }`

### `PUT /admin/orders/:id`

Sửa đơn (drawer Sửa đơn). Không sửa được đơn Hoàn tất hoặc đã hủy.

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| `customer`, `shippingAddress`, `readyDate` | ✔ | |
| `shippingArea` | | Không gửi = xóa mã. Chỉ đổi mã (chữ địa chỉ giữ nguyên): lưu, `changes` rỗng, không ghi lịch sử |
| `shippingMethod`, `shippingFee`, `carrierId` | | Bỏ trống = giữ. Đổi đơn vị vận chuyển chỉ khi chưa giao |
| `lines`, `discountCode` | | **Chỉ khi** đơn còn Chờ thanh toán / Đã thanh toán. Bỏ `lines` = giữ sản phẩm và mã |
| `wholesale` | | % chiết khấu sỉ, chỉ đổi khi gửi `lines`. Bỏ trống = giữ, `null` = về đơn lẻ. Lịch sử: "Bán sỉ: chiết khấu 30%" / "Chuyển sang bán lẻ" |
| `supplies` | | Vật dụng kèm đơn, như lúc tạo (tạm tính tính lại theo giá). Chỉ đổi khi còn sửa được sản phẩm; không gửi = giữ, `[]` = bỏ hết. Lịch sử: "Vật dụng kèm đơn: …" |
| `note`, `internalNote` | | |

Khi đổi sản phẩm:
- Kiểm tra lại Kho. Phần đơn này đang giữ được tính là dùng được.
- Tính lại giảm giá. Mã cũ của đơn bỏ qua hạn dùng và số lượt, chỉ kiểm tra lại đơn tối thiểu và phạm vi.
- Đổi mã thì trả lượt mã cũ, tính lượt mã mới.

Đơn còn Chờ thanh toán: khoản đang chờ thu đổi theo tổng mới. Số điện thoại mới chưa có hồ sơ thì tạo hồ sơ.

**Trả về 200:** `{ "order": Order, "changes": ["Sản phẩm: Nến cam ×1", "Bỏ mã giảm giá", "Tổng 768.000 ₫ → 280.000 ₫"] }`. Không có thay đổi thì `changes: []` và không ghi lịch sử. Số tiền định dạng như BO: dấu cách trước ₫ là dấu cách không ngắt.

**Lỗi:**
- 400 `"Đơn đã bắt đầu làm — không sửa sản phẩm được nữa."`
- 400 `"Đơn đã hoàn tất hoặc đã hủy — không sửa được."`
- Lỗi mã giảm giá, Kho như `POST`.

### Nhập đơn từ Excel

`POST /admin/orders/import` — BO đọc file Excel, dựng sẵn dữ liệu Tạo đơn / Sửa đơn ([Nhập Excel](pages/orders.md#nhập-excel)), BE làm **lần lượt** từng mục (mỗi mục một giao dịch như thao tác tay; mục lỗi không chặn mục khác).

```json
{ "items": [
  { "row": 2, "create": { /* như POST /admin/orders, không cần id */ }, "target": "shipping" },
  { "row": 5, "id": "ord-…", "edit": { /* như PUT /admin/orders/:id, bỏ = không sửa */ }, "target": "completed" }
] }
```

| Trường | Ghi chú |
|---|---|
| `items` | 1–500 mục |
| `row` | Dòng Excel, trả lại trong kết quả |
| `create` | Đơn mới. BE tự cấp id / mã; cho tạo cả khi khách đang bị chặn |
| `id`, `edit` | Đơn có sẵn; không gửi `edit` thì chỉ chuyển trạng thái |
| `target` | Trạng thái trong luồng (`pending` … `completed`). Chỉ tiến: Chờ giao → Đang giao gọi `ship` (đơn vị của đơn, không mã), còn lại `advance` |

**Trả về 200:** mảng `{ row, ok, code?, action: "create" | "update" | "none", status?, message? }`. Tạo / sửa lỗi → `ok: false` + `message` (lỗi Kho, sản phẩm…). Chuyển bước lỗi → vẫn `ok: true`, `status` là bước đã tới, `message: "Dừng ở Chờ giao: Nhập mã vận đơn…"`. 400 khi `items` trống / quá 500 hoặc `target` ngoài luồng.

### `POST /admin/orders/:id/advance`

Body (tùy chọn): `{ "received": 80000 }` — số tiền thực nhận khi xác nhận thanh toán (số nguyên ≥ 1), thay số của khoản đang chờ; bỏ trống = đúng số đang chờ. Khác nhau thì lịch sử ghi "Thực nhận … (dự kiến …)". Đơn không có khoản đang chờ mà gửi `received` → 400.

Chuyển bước kế tiếp. Không gửi body.

| Từ → tới | Kèm theo |
|---|---|
| `pending` → `paid` | Khoản đang chờ thành công. Bắt đầu giữ nguyên liệu |
| `paid` → `producing` | **Trừ Kho** theo công thức × số cây phải làm (số lượng trừ `readyStock` lấy được; mỗi nguyên liệu một phiếu `order`, ghi chú "Đơn SC…"), chốt `materialCost` theo giá nhập lúc này. Thiếu tồn thực tế thì 409 kèm `shortages` |
| `producing` → `ready` | |
| `shipping` → `completed` | Còn thiếu tiền thì ghi đã thu phần còn lại (khoản `cod`, lịch sử "Thu nốt … khi giao") |

Từ `ready` phải gọi `/ship`, vì cần đơn vị và mã vận đơn.

**Trả về 200:** `Order`.

### `POST /admin/orders/:id/ship`

Giao cho vận chuyển: `ready` → `shipping`.

| Trường | Ghi chú |
|---|---|
| `carrierId` | Bỏ trống = đơn vị chọn lúc tạo đơn |
| `trackingCode` | Bỏ khoảng trắng, viết hoa. Bắt buộc nếu đơn vị đòi mã (Cài đặt). Không trùng đơn khác chưa hủy |
| `cost` | Phí shop trả đơn vị cho lượt này, cộng vào `shippingCost` |

`trackingUrl` dựng từ link tra cứu của đơn vị ở Cài đặt.

**Trả về 200:** `Order`.

**Lỗi:**
- 400 `"Nhập mã vận đơn của Giao Hàng Nhanh."`
- 400 `"Chọn đơn vị vận chuyển."`
- 409 `{ "message": "Mã vận đơn GHN1 đã dùng cho đơn SC…", "orderId": "…" }`

### `PUT /admin/orders/:id/shipment`

Sửa đơn vị, mã vận đơn hoặc phí của lượt giao hiện tại. Gửi lên giống `/ship`; bỏ `carrierId` thì giữ đơn vị. Phí đổi thì bù phần chênh vào `shippingCost`. Lịch sử ghi "Đổi vận chuyển: cũ → mới".

**Trả về 200:** `Order`. **Lỗi:** như `/ship`; 400 khi đơn chưa giao.

### `POST /admin/orders/:id/delivery-failed`

Giao không thành, từ `shipping`. **Gửi lên:** `{ "reason": "Không nghe máy" }`.

Tăng `deliveryAttempts`; lịch sử ghi "Lần 1/3: …". Đủ số lần giao tối đa ở Cài đặt thì tự chuyển `returning` ("Hết 3 lần giao").

**Trả về 200:** `Order`.

### `POST /admin/orders/:id/redeliver`

Giao lại, `delivery_failed` → `shipping`. **Trả về 200:** `Order`.

### `POST /admin/orders/:id/unship`

Trả về Chờ giao, `shipping` → `ready` — dùng khi **Kết thúc chuyến** ở trang Giao đơn mà đơn chưa giao. Chỉ đơn đang giao bằng **Shop tự giao** (`shipment.carrierId = "self"`). Bỏ lượt giao hiện tại (`shipment`), trừ phí lượt đó khỏi `shippingCost`; **không** tăng `deliveryAttempts`. Lịch sử (`kind: "delivery"`) ghi "Chưa giao — kết thúc chuyến, trả về Chờ giao".

**Lỗi:** 400 đơn không ở Đang giao, hoặc `"Chỉ trả về Chờ giao được đơn Shop tự giao."`. **Trả về 200:** `Order`.

### `POST /admin/orders/:id/return`

Cho hoàn về, `delivery_failed` → `returning`. **Trả về 200:** `Order`.

### `POST /admin/orders/:id/receive-return`

Hàng đã về shop, `returning` → `returned`.

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| `condition` | ✔ | `"good"` (nến còn tốt) \| `"damaged"` |
| `note` | | |
| `returnFee` | | Phí hoàn hàng shop trả, cộng vào `shippingCost` |

**Trả về 200:** `Order`.

### `POST /admin/orders/:id/resend`

Gửi lại đơn đã hoàn về: `returned` → `shipping`, chọn lại đơn vị và mã vận đơn.

Gửi lên như `/ship`, thêm `fee`: phí khách trả thêm. Bỏ trống `fee` = phí gửi lại ở Cài đặt.

Kèm theo:
- `fee` cộng vào `shippingFee`, `total` và `resendFee`.
- `cost` cộng vào `shippingCost`.
- Đếm lại số lần giao, bỏ tình trạng hoàn về.

**Trả về 200:** `Order`.

### `PATCH /admin/orders/:id/ready-date`

Đổi ngày làm xong, khi đơn còn `pending`, `paid` hoặc `producing`. **Gửi lên:** `{ "readyDate": "2026-11-22" }`. Lịch sử ghi "Ngày làm xong mới: 22/11/2026".

**Trả về 200:** `Order`.

### `PATCH /admin/orders/:id/test`

Gắn / bỏ nhãn đơn thử: `{ "isTest": true }`. Trả đơn (có `isTest: true` khi là đơn thử). Đơn thử không tính vào báo cáo, số liệu khách / sản phẩm, xem [Đơn thử](./pages/orders.md#đơn-thử).

### `PATCH /admin/orders/:id/internal-note`

**Gửi lên:** `{ "internalNote": "Gọi trước 30 phút" }`. Gửi `""` thì xóa. Không ghi lịch sử. **Trả về 200:** `Order`.

### `POST /admin/orders/:id/cancel`

Hủy đơn khi đang `pending`, `paid`, `producing`, `ready` hoặc `returned`.

| Trường | Khi nào bắt buộc | Ghi chú |
|---|---|---|
| `reason` | Luôn | |
| `outcome` | Đơn `producing` có nến theo yêu cầu, hoặc đã trừ Kho | `"returned"`: chưa làm, hoàn nguyên liệu. `"stocked"`: đã làm xong, giữ lại bán (nến theo yêu cầu sang Sản phẩm hủy đơn, nến trưng bày cộng `readyStock`; trả `kept` = số cây). `"consumed"`: làm dở / hỏng, chỉ dùng khi đơn toàn nến có sẵn. Đơn `ready` / hoàn về còn tốt tự là `stocked`. Nguyên liệu bán lại (`items[].unit`) hoàn về Kho với cả `stocked` / `consumed`; đơn chỉ có nguyên liệu thì tự là `returned`, không cần gửi |
| `fault` | Khách đã trả tiền | `"shop"`: hoàn hết số đã thu. `"customer"`: giữ cọc, hoàn phần vượt cọc |
| `refund` | Không | Số tiền sẽ hoàn (số nguyên ≥ 0, không quá số đã thu) do admin sửa từ gợi ý; `0` = không hoàn. Bỏ trống thì tính theo `fault` |

Tự xử lý:
- Nến theo yêu cầu đã làm xong (đơn `ready`, hoặc `returned` còn tốt) thì `outcome` luôn là `stocked`.
- `returned`: hoàn **đúng lượng đã trừ** theo phiếu của đơn (phiếu Nhập thêm "Hoàn kho do hủy đơn").
- `stocked`: mỗi dòng nến theo yêu cầu thành một bản ghi Sản phẩm hủy đơn.
- Trả lượt mã giảm giá. Phần đang giữ tự nhả.
- `refundDue` = `refund` nếu có gửi, không thì số phải hoàn theo `fault` (0 → không có `refundDue`).

```json
{ "reason": "Hết hũ đẹp", "outcome": "returned", "fault": "shop" }
```

**Trả về 200:** `{ "order": Order, "restored": 2, "stocked": 0 }`: số nguyên liệu được hoàn, số bản ghi Sản phẩm hủy đơn vừa tạo.

**Lỗi 400:**
- `"Chọn đã làm hay chưa để xử lý Kho."`
- `"Chọn lỗi do ai để tính tiền hoàn."`
- `"Không hoàn quá số đã thu (…)."`
- `"Đơn có nến theo yêu cầu: chọn hoàn nguyên liệu hoặc chuyển sang Sản phẩm hủy đơn."`
- `"Chỉ hủy được trước khi giao, hoặc sau khi hàng đã hoàn về shop."`

### `POST /admin/orders/:id/cancel-duplicate`

Hủy đơn `completed` ghi trùng với đơn khác ([quy tắc](pages/orders.md#đơn-nhập-trùng)): đơn thành `cancelled` (`cancelOutcome: "returned"`), mọi khoản thu thành `failed`, bỏ `shippingCost`, hoàn Kho theo phiếu của đơn, trả lượt mã giảm giá.

**Gửi lên:** `{ "originalId": "<id đơn đúng>" }`, cùng số điện thoại khách, đã làm hoặc đã giao (không phải `pending` / `paid` / `cancelled`).

**Trả về 200:** `{ "order": Order, "restored": 4 }` (số nguyên liệu được hoàn). **Lỗi 404:** `"Không tìm thấy đơn đúng."` **Lỗi 400:** đơn chưa Hoàn tất, có khiếu nại / khoản hoàn tiền, là đơn gửi bù, trùng chính nó, đơn đúng đã hủy, khác số điện thoại.

### `POST /admin/orders/:id/refund`

Ghi khoản đã hoàn cho khách sau khi hủy (đơn có `refundDue`). Chỉ ghi được một lần.

**Gửi lên:** `{ "amount": 369000, "images": ["<ảnh chứng từ>"], "note": "Chuyển khoản" }`. `amount` ≥ 1 và không quá số đã thu.

**Trả về 200:** `Order` (có `refund`). **Lỗi 400:** `"Đơn không có khoản cần hoàn."`, `"Đơn đã ghi hoàn tiền."`, `"Không hoàn quá số đã thu (…)."`

### `POST /admin/orders/:id/refund-due`

Đổi số tiền cần hoàn của đơn đã hủy (có `cancelFault`) khi chưa ghi hoàn tiền. Ghi lịch sử thanh toán "Đổi số tiền cần hoàn: …" hoặc "Không hoàn tiền cho khách".

**Gửi lên:** `{ "amount": 50000 }`, số nguyên ≥ 0, không quá số đã thu. `0` thì bỏ `refundDue`.

**Trả về 200:** `Order`. **Lỗi 400:** đơn chưa hủy / không có lỗi do ai, `"Đơn đã ghi hoàn tiền."`, `"Không hoàn quá số đã thu (…)."`

### `POST /admin/orders/:id/refund-overpaid`

Hoàn phần thu dư, khi sửa đơn bớt hàng sau khi khách đã trả. Gửi lên giống `/refund`, `amount` không quá phần dư. Ghi một khoản âm `kind: "refund"`.

**Trả về 200:** `Order`. **Lỗi 400:** `"Đơn không thu dư."`, `"Chỉ thu dư …"`

### `POST /admin/orders/:id/complaints`

Khiếu nại sau khi giao, chỉ với đơn `completed`.

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| `reason` | ✔ | |
| `images` | | Ảnh khách gửi |
| `resolution` | ✔ | `"resend"` gửi bù \| `"refund"` hoàn một phần \| `"none"` chỉ ghi nhận |
| `refundAmount`, `refundImages`, `refundNote` | với `refund` | Tối đa số shop đang giữ của đơn. Ghi khoản âm `kind: "refund"` |
| `picks`, `readyDate` | với `resend` | `picks: [{ itemId, quantity }]`: các cây gửi bù |

Gửi bù tạo **đơn mới 0 ₫** (`replacementFor` trỏ về đơn gốc). Đơn này vào thẳng Đã thanh toán, nên giữ nguyên liệu và đi qua đủ các bước làm, giao. Kho phải đủ, không thì 409.

**Trả về 201:** `{ "order": Order, "replacement": Order | undefined }`

**Lỗi 400:** `"Chỉ ghi khiếu nại cho đơn Hoàn tất."`, `"Nhập số tiền hoàn."`, `"Hoàn tối đa …"`, `"Chọn ít nhất một cây để gửi bù."`, `"Chọn ngày làm xong của đơn gửi bù."`

### `GET /admin/stock-holds`

Nguyên liệu đang giữ cho các đơn Đã thanh toán. Tồn dùng được = tồn − đang giữ.

**Trả về 200:** `{ "soy": 390, "jar": 3 }` (`materialId` → lượng).

---

## Đơn nháp, sản phẩm nháp, thông báo đã đọc

Trạng thái phụ của BO, lưu trên máy chủ thay vì từng trình duyệt.

### `GET /admin/order-draft`

Đơn đang tạo dở trong form Tạo đơn. **Trả về 200:** `{ "values": { … }, "savedAt": "…" }`, hoặc rỗng khi không có nháp.

### `PUT /admin/order-draft`

**Gửi lên:** `{ "values": { "name": "Vy", "lines": [ … ], "readyDate": "2026-11-20" } }`: giá trị form, BE lưu nguyên. Đơn nháp không giữ nguyên liệu, không tính lượt mã.

**Trả về 200:** như `GET`.

### `DELETE /admin/order-draft`

**Trả về 204.**

### `GET` / `PUT` / `DELETE /admin/product-draft`

Sản phẩm đang thêm dở trong form Thêm sản phẩm ([docs/pages/products.md#sản-phẩm-nháp](pages/products.md#sản-phẩm-nháp)), giống đơn nháp: `PUT` gửi `{ "values": { "name": "…", "dimensions": "8 × 8 × 9 cm", "build": { … }, … } }` (giá trị form, BE lưu nguyên, ảnh chưa lưu là data URL), `GET` trả `{ "values", "savedAt" }` hoặc rỗng, `DELETE` trả 204. Chung bảng `OrderDraft` với đơn nháp nhưng riêng bản (id `product`): xóa đơn nháp không xóa sản phẩm nháp. Nháp không lên web.

### `GET /admin/notifications/read`

**Trả về 200:** `string[]`: id các thông báo đã đọc. Thông báo do BO tự suy ra từ đơn, kho, mã giảm giá.

### `POST /admin/notifications/read`

**Gửi lên:** `{ "ids": ["low-soy", "order-1"] }`. Id đã có thì bỏ qua. **Trả về 200:** `string[]`, danh sách đã đọc sau khi thêm.

---

## Pha màu

Dữ liệu trang Pha màu ([pages/color-mix.md](./pages/color-mix.md)): một bản JSON cho cả BO, BE lưu nguyên, không tính công thức.

### `GET /admin/color-mix`

**Trả về 200:** `{ "version": 1, "sets": { "oxide": { … }, "liquid": { … } } }`, hoặc rỗng khi chưa lưu lần nào (BO dùng dữ liệu minh họa).

Mỗi bộ: `{ "demo": false, "base": "#F2EFE9", "pigments": [{ "id": "ox-red", "name": "Đỏ oxit", "samples": [{ "plaster": 50, "pigment": 0.5, "hex": "#D8958A" }] }], "checks": [{ "id": "chk-1", "name": "Mẫu 1", "plaster": 50, "grams": { "ox-red": 0.5 }, "hex": "" }] }`; bộ `liquid` thêm `waterContent` (% nước trong màu) và `dropGrams` (g / giọt).

### `PUT /admin/color-mix`

**Gửi lên:** `{ "data": { "version": 1, "sets": { … } } }`, thay cả bản. **Trả về 200:** bản đã lưu.

**400:** thiếu `sets`, hoặc bộ `oxide` / `liquid` thiếu `base` (chuỗi), `pigments`, `checks` (mảng).

## Xóa toàn bộ dữ liệu

### `POST /admin/reset`

Xóa mọi dữ liệu BO trong một giao dịch: đơn hàng (kèm khoản thu, lịch sử, khiếu nại), sản phẩm, danh mục, kho và phiếu kho, khách hàng, mã giảm giá, sản phẩm hủy đơn, cài đặt, đơn nháp, thông báo đã đọc. **Giữ** đăng nhập: PIN nằm ở biến môi trường, bảng `LoginGuard` (khóa khi nhập sai) không đụng tới. Lần `GET` cài đặt sau đó tự tạo lại giá trị mặc định.

**Gửi lên:** `{ "confirm": "XÓA HẾT" }` — đúng câu này (bỏ khoảng trắng đầu cuối, không phân biệt hoa thường) để không lỡ tay gọi nhầm.

**Trả về 204.** **Lỗi:** 400 `"Gõ đúng \"XÓA HẾT\" để xác nhận."` (thiếu / sai câu); 401 chưa đăng nhập.

---

## Kho ảnh

### `POST /admin/uploads/sign`

Ký phép tải một ảnh lên Cloudinary. BO dùng kết quả để `POST` file thẳng tới Cloudinary (multipart: `file`, `api_key`, `timestamp`, `folder`, `signature`), lưu `secure_url` Cloudinary trả về vào dữ liệu (ảnh sản phẩm, lựa chọn Thủ công…). Khóa bí mật không rời BE.

**Gửi lên:** `{ "folder": "products", "names": ["Nến Vanilla", "Nến Vanilla"] }` — `folder`: `products` \| `craft` \| `orders` \| `site` \| `blog` \| `misc` (mặc định `misc`). `resource` (không bắt buộc): `image` (mặc định) \| `video` — `video` trả `uploadUrl` `…/video/upload` (video nền hero), chữ ký như ảnh. `names` (không bắt buộc, ≤ 20, mỗi tên ≤ 120 ký tự): tên có nghĩa cho từng ảnh — BO tự đặt theo nơi dùng ảnh (tên sản phẩm / nguyên liệu / lựa chọn, "Khiếu nại DH0123", "Giao diện Tết hero"), người dùng không nhập.

**Trả về 200:**

```json
{
  "uploadUrl": "https://api.cloudinary.com/v1_1/<cloud>/image/upload", "apiKey": "1234567890", "timestamp": 1731200000, "folder": "candle2510/products", "signature": "<sha1>",
  "items": [{ "publicId": "nen-vanilla-20261118-151230", "signature": "<sha1>" }, { "publicId": "nen-vanilla-20261118-151230-2", "signature": "<sha1>" }]
}
```

Chữ ký = SHA-1 của `folder=…&timestamp=…` + API Secret (cách Cloudinary quy định); Cloudinary nhận trong khoảng 1 giờ. Có `names` thì thêm `items` cùng thứ tự: **tên ảnh** (`public_id`) = tên bỏ dấu (≤ 60 ký tự, trống thì `anh`) + ngày giờ VN lúc ký, trùng trong lượt thì thêm `-2`, `-3`…; chữ ký riêng ký `folder=…&public_id=…&timestamp=…`. BO gửi thêm `public_id` khi tải ảnh đó.

**Lỗi:** 400 `folder` không hợp lệ; 401 chưa đăng nhập; 503 `"Chưa cấu hình kho ảnh (Cloudinary)."` (thiếu biến `CLOUDINARY_*` — BO tự lưu ảnh tạm trong DB).


## Kho ảnh

Trang BO › Cài đặt › Kho ảnh ([pages/media.md](pages/media.md)). Chưa cấu hình `CLOUDINARY_*` thì 503 `"Chưa cấu hình kho ảnh (Cloudinary)."`; Cloudinary lỗi thì 502 `"Không đọc được kho ảnh: …"`.

### `GET /admin/media`

Mọi ảnh và video (video nền hero) trong thư mục `candle2510/` trên Cloudinary, mới nhất trước, kèm nơi đang dùng trong DB.

**Trả về 200:**

```json
[
  {
    "publicId": "candle2510/craft/sap-dau-nanh-20261118-151230", "kind": "image", "name": "sap-dau-nanh-20261118-151230", "folder": "craft",
    "url": "https://res.cloudinary.com/<cloud>/image/upload/v1/candle2510/craft/sap-dau-nanh-20261118-151230.webp",
    "format": "webp", "bytes": 48213, "width": 800, "height": 800, "createdAt": "2026-11-18T08:12:30Z",
    "usedIn": ["Nguyên liệu: Sáp đậu nành"]
  }
]
```

`kind`: `image` \| `video`; video có thêm `duration` (số giây, làm tròn), `url` dạng `…/video/upload/…`. `folder`: `products` \| `craft` \| `orders` \| `site` \| `misc`. `usedIn` trống = ảnh không dùng. Nơi dùng: sản phẩm, nguyên liệu, lựa chọn Thủ công (đã lưu / nháp), ảnh món trong đơn, thanh toán, khiếu nại, hoàn tiền, sản phẩm hủy đơn, giao diện web (đã đăng / nháp), đơn nháp.

### `POST /admin/media/delete`

**Gửi lên:** `{ "publicIds": ["candle2510/products/anh-thua-20261117-090000"] }` (1–500).

**Trả về 200:** `{ "deleted": ["candle2510/products/anh-thua-20261117-090000"] }`. Ảnh và video gửi chung một danh sách: BE xóa như ảnh trước, mục Cloudinary báo không có thì xóa như video.

**Lỗi:** 400 danh sách rỗng; 409 có ảnh đang được dùng — `"Ảnh đang được dùng, không xóa: <tên> (<nơi dùng>)."`, không xóa ảnh nào.

---

## Giao diện web

Trang BO: [pages/site-theme.md](./pages/site-theme.md). **Danh sách giao diện**: `default` (Mặc định, luôn có — chưa có dòng trong DB thì `GET` trả bản trống, lưu lần đầu tự tạo) + các giao diện gắn concept. Mỗi giao diện có **bản đã đăng** (web dùng) và **bản nháp** riêng. Mọi thao tác trả về **cả danh sách** (Mặc định trước, rồi theo ngày tạo).

Một giao diện:

```json
{
  "id": "theme-a1b2c3d4", "name": "Giáng sinh 2026", "isDefault": false,
  "published": { "conceptIds": ["noel"], "announcement": "Noel đã mở bán", "hero": { "image": "https://res.cloudinary.com/…", "mark": "Giáng sinh an lành" } },
  "draft": null,
  "publishedAt": "2026-11-12T04:43:00.000Z", "updatedAt": "2026-11-12T04:43:00.000Z"
}
```

**Nội dung** (`published`, `draft`, body của nháp / đăng) — mọi trường không bắt buộc (trống = lấy của Mặc định / nội dung có sẵn của web):

| Trường | Ghi chú |
|---|---|
| `announcementOn` | boolean, **chỉ Mặc định** (giao diện khác gửi thì bỏ) |
| `conceptIds` | string[], **chỉ giao diện khác Mặc định** (Mặc định gửi thì bỏ). Concept không còn / trùng thì bỏ. Concept đã thuộc giao diện khác (bản nháp hoặc đã đăng) → 400 `Concept "Noel" đã thuộc giao diện "Giáng sinh 2026".` |
| `announcement` | tối đa 90 ký tự |
| `logo` | `{ light?, dark? }` — URL `https://` hoặc data URL ảnh (khi chưa cấu hình kho ảnh), tối đa 3 MB |
| `hero` | `{ image?, video?, focus?, eyebrow?, title?, text?, cta?, mark? }` — `video`: URL `https://` (Cloudinary, ≤ 500 ký tự), khác → 400 `Video hero không hợp lệ.`; ở `GET /api/shop/home` ảnh + video ghép theo cặp (giao diện concept có một trong hai thì bỏ cả cặp của Mặc định); `focus`: `left` / `center` / `right`; `eyebrow` 60, `text` 220, `cta` 30, `mark` 32 ký tự; `title` tối đa 2 dòng × 30 ký tự |
| `story` | Câu chuyện: `{ hidden?, image?, eyebrow?, kicker?, title?, heading?, body?, cta? }` — `title` 2 dòng × 20, `heading` 2 dòng × 30, `body` 3 dòng × 300 (mỗi dòng một đoạn); quá → 400 `Tên khối Câu chuyện tối đa 2 dòng, mỗi dòng 20 ký tự.`… |
| `care` | Nghệ thuật đốt nến: `{ hidden?, image?, title?, link?, steps?: { title?, text? }[] }` — tối đa 3 bước, ghép theo vị trí |
| `contact` | Gửi lời nhắn: `{ hidden?, image?, title?, heading?, text? }` — `text` ≤ 200 ký tự |
| `effect` | Hiệu ứng hero: `{ enabled?, kind? }` — `kind` `snow` / `blossom` / `sakura` / `hearts`, khác → 400 `Hiệu ứng không hợp lệ.`; web chỉ hiện khi `enabled` và có `kind` |
| `footer` | Chân trang: `{ image?, tagline? }` — `tagline` ≤ 60 ký tự. Ảnh các khối: `https://…` hoặc data URL |
| `collection` | Khối Xưởng nến: `{ title?, heading?, note?, eyebrow?, productIds? }` — `title` 20, `heading` 60, `note` 60, `eyebrow` 40 ký tự; `productIds` tối đa 12 mã sản phẩm theo thứ tự (quá 12 → 400 `Chọn tối đa 12 mẫu cho Xưởng nến.`; mã không có / trùng tự bỏ khi lưu) |

### `GET /admin/site-themes`

**Trả về 200:** danh sách giao diện.

### `POST /admin/site-themes`

Body `{ "id"?: "theme-…", "name": "Giáng sinh 2026" }` (`id`: chữ thường, số, `-`; không gửi thì BE tạo). Giao diện mới chưa có nội dung. Lỗi 400: thiếu tên, mã đã có; 409: trùng tên giao diện khác. **Trả về 201.**

### `PATCH /admin/site-themes/:id`

Body `{ "name": "…" }` — đổi tên (cả Mặc định). 404 nếu không có; 409 nếu trùng tên giao diện khác.

### `DELETE /admin/site-themes/:id`

Xóa giao diện (web thôi dùng ngay). Mặc định → 400. **Trả về 200.**

### `PUT /admin/site-themes/:id/draft`

Body là nội dung — lưu bản nháp, web chưa đổi. Lỗi 400 như bảng trên, 404 nếu không có giao diện.

### `DELETE /admin/site-themes/:id/draft`

Bỏ bản nháp. **Trả về 200.**

### `POST /admin/site-themes/:id/publish`

Body là nội dung — thành bản đã đăng, xóa nháp, ghi `publishedAt`. Web đổi sau tối đa 1 phút. **Trả về 200.**

### `POST /admin/site-themes/:id/unpublish`

Gỡ khỏi web: bỏ bản đã đăng, nội dung giữ làm bản nháp (nếu chưa có nháp). Mặc định → 400. **Trả về 200.**

## Web bán hàng

API **công khai** (không cần token) cho web khách `fe`, chỉ đọc. Không trả dữ liệu nội bộ: công thức (`recipe`), số đã bán, trạng thái, giá vốn. Web gọi từ máy chủ Next (không qua trình duyệt khách) nên không cần thêm CORS.

### `GET /shop/posts`

Không cần đăng nhập. Bài **đã đăng**, ghim trước rồi mới đăng trước, **không kèm nội dung**:

```json
[{ "slug": "dot-nen-lan-dau", "title": "…", "excerpt": "…", "cover": "https://…", "topic": "care", "pinned": true, "publishedAt": "…", "updatedAt": "…", "readMinutes": 6 }]
```

`readMinutes`: số chữ / 200, ít nhất 1 (bỏ cú pháp, link ảnh, thẻ mẫu).

### `GET /shop/posts/:slug`

Một bài đã đăng: như trên + `content`, `productIds`, `seoTitle`, `seoDescription`. Nháp / không có → 404.

### `GET /shop/scents`

Không cần đăng nhập. Mùi **đang hiện**, theo thứ tự như BO:

```json
[{ "slug": "vanilla-madagascar", "name": "Vanilla Madagascar", "nameEn": "Madagascar Vanilla", "family": "ngot", "familyName": "Ngọt ấm", "tagline": "…", "description": "…",
   "notes": { "top": "…", "heart": "…", "base": "…" }, "moods": ["Phòng ngủ"], "image": "https://…", "productIds": ["p-sang"], "updatedAt": "…" }]
```

`productIds`: sản phẩm có công thức dùng tinh dầu của mùi (mọi trạng thái — web chỉ hiện mẫu có trong `GET /shop/products`). Không trả `materialIds`.

### `GET /shop/products`

Sản phẩm **Đang bán** (`status: "active"`) thuộc danh mục **không ẩn** (danh mục con thì cha cũng không ẩn); nổi bật trước, rồi mới tạo trước. `categories`, `concepts`: chỉ danh mục / concept đang có sản phẩm trong danh sách, theo thứ tự ở BO; `categories` có thêm danh mục cha của các danh mục con đó, danh mục con có `parentId`. Concept **ẩn** không trả, và bị bỏ khỏi `conceptIds` của sản phẩm.

**Mùa:** sản phẩm có concept (không ẩn) mà không concept nào đang trong thời gian bán (giờ VN) thì **không trả** (đóng bán); `conceptIds` chỉ gồm concept đang trong mùa. `concepts` (hàng lọc) gồm **mọi concept không ẩn chưa kết thúc** — kể cả chưa có mẫu / chưa tới ngày bắt đầu (web đếm ngược hoặc báo chưa có mẫu), kèm `startsOn` / `endsOn`. Sản phẩm không thuộc concept nào luôn trả. Quy tắc: [pages/concepts.md#thời-gian](./pages/concepts.md#thời-gian).

**Trả về 200:**

```json
{
  "categories": [{ "id": "nature", "name": "Thiên nhiên", "nameEn": "Nature" }],
  "concepts": [{ "id": "noel", "name": "Noel", "nameEn": "Christmas", "startsOn": "2026-12-01", "endsOn": "2026-12-26" }],
  "products": [
    {
      "id": "brown-relac", "name": "Brown Relac", "slug": "brown-relac", "description": "…",
      "price": 925000, "salePrice": 825000, "images": ["https://res.cloudinary.com/…"], "categoryId": "nature", "conceptIds": ["noel"],
      "size": "medium", "scent": "Gỗ đàn hương, vani", "waxType": "Sáp đậu nành", "burnTime": 35, "dimensions": "8 × 8 × 9 cm", "weight": 200,
      "isNew": false, "isFeatured": true, "rating": 4.8, "reviewCount": 12
    }
  ]
}
```

Trường không có giá trị thì bỏ khỏi kết quả (`description`, `salePrice`, `scent`, `waxType`, `burnTime`, `dimensions`, `weight`).

### `GET /shop/home`

Trang chủ web: giao diện đang dùng (BE chọn concept **đầu tiên theo thứ tự** trang Concept, không ẩn, đang trong mùa, có giao diện **đã đăng** gắn với nó, rồi ghép từng trường lên bản đã đăng của Mặc định — [pages/site-theme.md](./pages/site-theme.md#web-chọn-giao-diện-thế-nào)) và 3 mẫu cho khối "Xưởng nến" (lấy từ danh sách `GET /shop/products`: mẫu chọn ở giao diện — `collection.productIds` của giao diện đang dùng, trống thì của Mặc định — theo thứ tự, bỏ mẫu không còn bán / ngoài mùa — còn từ 3 mẫu thì trả hết (tối đa 12, web chạy băng chuyền khi hơn 3); dưới 3 thì bù mẫu nổi bật, rồi mẫu khác cho đủ 3). Shop chỉ có 1–2 mẫu đang bán thì `featured` có 1–2 mẫu; chưa có mẫu nào thì `[]` — web hiện "Mẫu nến mới đang được cập nhật" + nút liên hệ, không có thẻ mẫu giả.

**Trả về 200:**

```json
{
  "theme": {
    "themeId": "theme-a1b2c3d4",
    "conceptId": "noel",
    "announcementOn": true,
    "announcement": "Mỗi hũ nến được đổ tay theo đơn của bạn",
    "logo": { "light": "https://res.cloudinary.com/…" },
    "hero": { "image": "https://res.cloudinary.com/…", "focus": "right", "mark": "Giáng sinh an lành" },
    "collection": { "heading": "Quà Noel", "productIds": ["moon-morning"] }
  },
  "featured": [{ "id": "brown-relac", "name": "Brown Relac", "…": "như một sản phẩm của /shop/products" }],
  "categories": [{ "id": "nature", "name": "Thiên nhiên", "nameEn": "Nature" }]
}
```

Không có giao diện concept nào áp dụng: `themeId`, `conceptId` là `null` (dùng Mặc định). Chưa cấu hình gì: `announcementOn: true`, `logo: {}`, `hero: {}`, `collection: {}`, `story: {}`, `care: {}`, `contact: {}`, `footer: {}`, `effect: {}` — web dùng nội dung có sẵn. `care.steps` luôn đủ 3 phần tử khi có bước nào được điền. `categories`: danh mục của các mẫu trong `featured`.

### `GET /shop/contact`

Liên hệ của shop cho web (nút "Liên hệ đặt nến" mở Zalo): tên shop và SĐT ở **Cài đặt › Người gửi**. Không trả địa chỉ lấy hàng. Chưa lưu Cài đặt thì `name` mặc định, `phone` rỗng.

**Trả về 200:** `{ "name": "2510 Candle", "phone": "0901 234 567", "socials": [{ "platform": "instagram", "label": "Instagram", "url": "https://instagram.com/2510candle" }] }` — `socials`: mạng xã hội **đang bật** ở Cài đặt, theo thứ tự; `label` đã điền sẵn tên nền tảng khi trống.

### `POST /shop/messages`

Công khai — form "Gửi lời nhắn" ở trang chủ web gửi thẳng từ trình duyệt (CORS: `FRONTEND_URL`). Xem [pages/messages.md](./pages/messages.md).

**Body:** `{ "name": "Lan", "phone": "0901 234 567", "email"?: "lan@example.com", "message": "…", "website"?: "", "elapsed": 8000 }` — `website` là ô bẫy bot; `elapsed` = mili giây từ lúc form hiện ra (dưới 3000 hoặc thiếu thì coi là bot). Bot, hoặc trùng SĐT + nội dung trong 24 giờ: vẫn trả 201 nhưng không lưu ([chống spam](./pages/messages.md#chống-spam)).

**Trả về 201:** `{ "ok": true }`. **Lỗi:** 400 (`Vui lòng nhập họ tên.`, `Số điện thoại không đúng.`, `Email không đúng.`, `Vui lòng nhập nội dung.`, `Nội dung tối đa 1000 ký tự.`), 429 quá 5 lời nhắn / 10 phút mỗi IP, hoặc quá 3 lời nhắn / 24 giờ mỗi SĐT.

## Liên hệ

BO › Bán hàng › Liên hệ ([pages/messages.md](./pages/messages.md)). `ContactMessage`: `{ id, name, phone, email, message, handled, createdAt }` (`email` trống nếu khách không để lại).

### `GET /admin/messages`

Mọi lời nhắn, mới nhất trước.

### `PATCH /admin/messages/:id`

`{ "handled": true }` — đánh dấu đã xử lý (`false` để chuyển về). Trả lại danh sách. Không có → 404.

### `DELETE /admin/messages/:id`

Xóa một lời nhắn, trả lại danh sách. Không có → 404.

## Thiệp lời chúc

Xem [pages/greetings.md](./pages/greetings.md).

`Greeting` (bản BO): `{ id, code, template, to, from, message, photos, status, source, orderId, orderCode, views, createdAt, updatedAt }`:
- `code`: 8 ký tự `A–Z 2–9`, không có I / O / 0 / 1;
- `template`: `thu-tay | buu-thiep | kraft | in-noi | valentine | tet`;
- `status`: `draft | active | hidden`;
- `source`: `web | shop`.

Giới hạn: `to` / `from` ≤ 40 ký tự, `message` ≤ 300 ký tự, `photos` ≤ 3. Mỗi ảnh là URL đã có của thiệp, hoặc data URL JPEG / PNG / WebP ≤ 1,4 triệu ký tự (BE tải lên Cloudinary `candle2510/greetings`).

### `POST /shop/greetings` (công khai)

`{ template, to, from, message, photos?, website?, elapsed? }`. Trả `{ code, template, to, from, message, photos, status: "draft", createdAt, token }` — `token` là mã sửa, chỉ trả một lần.

Lỗi:
- Ô bẫy `website` có chữ, hoặc `elapsed` < 3000 ms / không gửi → 400.
- Mỗi IP quá 5 thiệp / giờ → 429.

### `GET /shop/greetings/:code` (công khai)

Mã gõ thường / có gạch đều nhận. Kết quả:
- Có header `X-Edit-Token` đúng: nội dung thiệp, kể cả nháp, kèm `editable` (= còn nháp).
- Không có mã sửa, thiệp nháp: chỉ `{ code, status: "draft" }`.
- Không có mã sửa, thiệp đã mở: nội dung, tăng `views`.
- Không có / đã ẩn → 404.

### `PATCH /shop/greetings/:code` (công khai)

Header `X-Edit-Token`, body như khi tạo (không có `website`, `elapsed`). Ảnh đã bỏ thì xóa trên Cloudinary.

Lỗi:
- Mã sửa sai / thiếu → 403.
- Thiệp đã mở / ẩn → 409.
- Mỗi IP quá 30 lần / 10 phút → 429.

### `GET /admin/greetings`

Mọi thiệp, mới nhất trước. Không có mã sửa.

### `POST /admin/greetings`

`{ template, to, from, message, photos?, orderCode? }`. Thiệp `active`, `source: "shop"`. Ảnh nhận thêm URL `https://` có sẵn. `orderCode` không có → 404.

### `PATCH /admin/greetings/:id`

Gửi trường nào đổi trường đó: `template`, `to`, `from`, `message`, `photos`, `status`, `orderCode`.
- `orderCode`: mã đơn (không phân biệt hoa thường) → gắn đơn. Thiệp đang nháp thì chuyển `active` (trừ khi gửi kèm `status`).
- `orderCode: ""` hoặc `null` → bỏ gắn, giữ trạng thái.
- Không có đơn / thiệp → 404.

Trả thiệp sau khi sửa.

### `DELETE /admin/greetings/:id`

Xóa thiệp + ảnh trên Cloudinary. Trả `{ deleted: 1 }`. Không có → 404.
