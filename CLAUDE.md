# 2510 Candle — hướng dẫn cho Claude Code

Đọc file này trước khi làm việc. Chi tiết nghiệp vụ nằm ở `docs/` (mục lục: [docs/README.md](docs/README.md)).

## Dự án

Shop nến thủ công "2510 Candle", làm theo đơn 2–3 ngày. Monorepo:

| Thư mục | Là gì | Công nghệ |
|---|---|---|
| `bo/` | Back Office cho chủ shop (một người dùng, không phân quyền) | Vite + React 19 + antd 6, pnpm, Playwright e2e (cổng 3011) |
| `be/` | API cho BO | NestJS 12 + Prisma 7 (`@prisma/adapter-pg`) + Postgres trên Neon (Singapore) |
| `fe/` | Web bán hàng cho khách | Next.js 16 + Tailwind 4 + GSAP, pnpm, cổng 3000. Làm lại 11/11/2026 theo bố cục Figma "Ember & Earth", chữ tiếng Việt, thương hiệu 2510 Candle: trang chủ + trang Sản phẩm (đọc `GET /api/shop/products`, biến `API_URL`) — xem [docs/frontend.md](docs/frontend.md) |
| `landing-page/` | Trang giới thiệu | Không đụng tới trừ khi được yêu cầu |
| `docs/` | Tài liệu nghiệp vụ, API, test | Tiếng Việt |

## Cách làm việc với chủ dự án

- **Trả lời bằng tiếng Việt.** Tài liệu, comment code, thông báo lỗi cho người dùng cũng bằng tiếng Việt.
- **Chỉ commit / push khi được yêu cầu.** Thói quen: làm xong → báo kết quả → hỏi "commit và push không?". Push thẳng lên `main`. Cuối commit message thêm dòng `Co-Authored-By` theo hướng dẫn của hệ thống.
- Không commit `be/tsconfig.build.tsbuildinfo` (file build tự sinh).
- Quyết định nghiệp vụ chưa rõ (ảnh hưởng luồng đơn, tiền, kho) thì hỏi bằng lựa chọn có đề xuất trước khi làm.
- Sau mỗi thay đổi: chạy typecheck, lint, test liên quan; cập nhật `docs/` (trang nghiệp vụ + `docs/api.md` nếu đổi API).
- Báo kết quả thật: test trượt thì nói rõ, test chập chờn thì chạy lại và ghi nhận.

### Bảo mật (bắt buộc)

- **Không bao giờ** commit `be/.env`, không dán connection string / mã băm PIN / `JWT_SECRET` vào code, `.env.example`, docs hay câu trả lời. Chủ dự án tự dán bí mật vào `be/.env`.
- Kiểm tra biến môi trường thì chỉ in độ dài (`${#VAR}`), không in giá trị.
- Trước khi commit: quét file staged tìm `postgresql://` thật, `npg_`, `scrypt$…`.
- Không dùng lệnh git phá hủy (`git checkout -- file`, `reset --hard`) — muốn trả file về bản commit thì `git show HEAD:path > path`.

## Quy ước code

- **Mỗi file ≤ 300 dòng**; quá thì tách component / module. Không để code thừa.
- **Prettier `--print-width 200`, chỉ chạy trên file vừa sửa** (chạy cả thư mục sẽ định dạng lại file không liên quan, vd `bo/src/lib/orders/sample.ts` — lỡ thì trả về bằng `git show HEAD:…`).
- FE: `pnpm typecheck`, `pnpm lint`, `pnpm build`. Next 16 khác bản cũ — đọc `fe/node_modules/next/dist/docs/` trước khi dùng API lạ.
- BO: `npx tsc --noEmit -p tsconfig.json`, `npx eslint src`. BE: `npx tsc --noEmit -p tsconfig.json`, `pnpm lint` (oxlint), `pnpm build`.
- Tiền là VNĐ, số nguyên. Định dạng tiền dùng `Intl` (`vi-VN`) — dấu cách trước ₫ là dấu cách không ngắt (test so chuỗi phải đổi NBSP về dấu cách).
- Script sửa file nhiều chỗ: viết file Python bằng công cụ Write rồi chạy (heredoc bash có dấu nháy, backtick hay hỏng). Script tạm để trong thư mục scratchpad, không để trong repo.

## Chạy trên máy mới

1. `cd be && pnpm install` (postinstall chạy `prisma generate`), `cd ../bo && pnpm install`.
2. Tạo `be/.env` theo `be/.env.example` — **chủ dự án tự điền**: `DATABASE_URL` (Neon, bản `-pooler`), `JWT_SECRET`, `ADMIN_PIN_HASH` (tạo bằng `pnpm auth:pin <6 số>` trong `be/`), `BO_URL`. Xem [docs/backend.md](docs/backend.md#cài-đặt-lần-đầu).
3. `cd be && pnpm db:deploy` (áp migration nếu DB chưa có), rồi `pnpm start:dev` (cổng 4000, Swagger `/api/docs`).
4. `cd bo && pnpm dev` (cổng **3001**) — BO gọi `VITE_API_URL` (mặc định `http://localhost:4000/api`; dùng BE trên Render thì đặt trong `bo/.env.local`). Đăng nhập bằng PIN 6 số.

## Kiến trúc cần nhớ

- **Máy chủ chậm** (BE Render ngủ): request quá 5 giây thì BO hỏi `GET /health`, không trả lời mới hiện "Máy chủ đang khởi động…", hỏi lại tới khi được thì tắt; yêu cầu đọc bị treo thì hủy và gửi lại một lần (`watchSlow` trong `lib/server-wake.ts`, dùng ở `lib/api.ts` và đăng nhập). Swagger chỉ bật trên máy (Render có `RENDER=true`).
- **Mất mạng / nhiều thiết bị:** hàng đợi ghi `bo/src/lib/write-queue.ts` giữ thao tác khi mất mạng, tự gửi lại kèm `Idempotency-Key` (BE: `common/idempotency.interceptor.ts`, nhớ 1 giờ) nên không ghi trùng; quay lại tab sau 30 giây thì tải lại các kho (`refreshStores`).
- **BO đọc / ghi qua API** (`bo/src/lib/local-store.ts`): mỗi kho dữ liệu tải bằng `GET` khi có trang cần; thao tác sửa đổi ngay trên giao diện rồi `sync()` gửi BE ở nền (hàng đợi chung, chạy lần lượt); BE từ chối thì báo lỗi (`lib/notify.ts`) và tải lại. Thao tác cần tải lại kho mà phía sau còn lệnh chờ gửi (vd tạo nguyên liệu rồi sản xuất mẻ đầu) thì đợi chạy hết mới tải một lần (`reloadWhenIdle`) — tải giữa chừng làm giao diện nháy dữ liệu cũ. `lib/api.ts` gắn token, 401 thì đăng xuất. **Đơn hàng không tải hết** (`hooks/orders-store.ts`): kho chỉ giữ đơn còn việc (`?scope=active`) + đơn vừa xem; trang Đơn hàng / Khách hàng / Phiếu kho lọc + phân trang ở BE (`lib/use-server-page.ts`), danh sách khác hỏi `GET /admin/orders/page` theo `phone` / `discount` / `ids`… — xem [docs/pages/common.md#lọc-ở-be](docs/pages/common.md#lọc-ở-be).
- **Chế độ dữ liệu** `bo/src/lib/data-mode.ts`: mặc định BE. `VITE_DATA_SOURCE=local` lưu localStorage như cũ — **chỉ dùng cho bộ e2e của BO** (playwright.config đặt sẵn).
- **Đơn hàng:** BE tự giữ / trừ / hoàn Kho, đếm và trả lượt mã giảm giá, tạo hồ sơ khách, tạo sản phẩm hủy đơn, tất cả trong một giao dịch. Ở chế độ BE, BO **không** làm lại các việc này (các chỗ gọi có `if (!REMOTE)`). Giá dòng nến theo yêu cầu do admin nhập (BO gợi ý vốn × hệ số), BE tin giá này — khi nối web cho khách tự đặt thì BE phải tự tính giá.
- **Hình thức thanh toán:** `deposit` (cọc % theo từng đơn, mặc định theo Cài đặt), `full`, `later` (trả khi nhận hàng: Chờ xác nhận → Xác nhận đơn → Đã xác nhận, nhãn qua `statusOf()` trong `bo/src/lib/orders/labels.ts`).
- **Công thức** (đã bỏ trang Thủ công, 22/12/2026): `recipe` (`{ materialId, quantity }[]`, 1 cây) là nguồn duy nhất; form chọn Hũ / Sáp % / Tinh dầu % + tỉ lệ / Nguyên liệu khác (`bo/src/lib/formula.ts`: `formulaOf` ↔ `formulaRecipe`, `components/formula/formula-editor.tsx`) dùng chung cho sản phẩm và popup **Nến theo yêu cầu** ở Tạo đơn. Hũ = Hũ & nắp có Loại hũ + Dung tích (nắp không có Loại hũ); `Material.fill` (gram sáp đổ, trống = 80% dung tích) và `burnHours` chỉ giữ cho hũ.
- **Đăng nhập:** PIN 6 số, JWT HS256 (có `iat`), khóa chung toàn hệ thống khi sai 5 lần (15 phút → 1 giờ → 6 giờ → 24 giờ, bảng `LoginGuard`). Đăng xuất mọi thiết bị: `POST /api/auth/logout-all` (`LoginGuard.revokedBefore`). BE có `helmet` và giới hạn 600 request / phút mỗi IP.
- **Xóa toàn bộ dữ liệu** (Cài đặt): `POST /api/admin/reset {confirm: "XÓA HẾT"}`, giữ đăng nhập.
- **Ảnh trên Cloudinary:** chọn ảnh chỉ nén + xem trước (data URL); bấm Lưu form mới `uploadImages()` → xin chữ ký `POST /api/admin/uploads/sign` → tải thẳng lên Cloudinary → lưu URL. Hiển thị qua `imageUrl()` (`bo/src/lib/image-url.ts`) chèn `f_auto,q_auto` + cỡ. Thiếu biến `CLOUDINARY_*` thì BE trả 503, BO lưu data URL như cũ (body JSON tối đa 10 MB). Xem [docs/backend.md#kho-ảnh-cloudinary](docs/backend.md#kho-ảnh-cloudinary).

## Kiểm thử

| Lệnh | Ghi chú |
|---|---|
| `cd be && pnpm test` | Unit (vitest) |
| `cd be && pnpm test:e2e` | Chạy trên **Neon, schema `bo_test`** (tự migrate, xóa trắng mỗi file test). Cần `be/.env`. ~1–2 phút |
| `cd bo && npx playwright test` | ~310 test, ~30 phút, chế độ dữ liệu local, trình duyệt Edge. Chạy một file: `npx playwright test e2e/<file>` |
| CI (`.github/workflows/ci.yml`) | Mỗi push, 3 job song song: BE typecheck / lint / unit / build / e2e, BO typecheck / lint / build / `e2e/logic`, e2e-be. DB là Postgres 18 dựng trong máy CI (không gọi Neon). Render chỉ deploy khi CI qua (`autoDeployTrigger: checksPass`) |
| `cd bo && pnpm test:e2e:be` | BO + BE thật (`bo/e2e-be/`, schema `bo_e2e`, cổng 4099 / 3013), luồng đơn chính, ~1,5 phút. Cần `be/.env`. Xem [docs/testing.md](docs/testing.md#e2e-với-be-thật) |

- **Không chạy hai lần Playwright cùng lúc** (ghi đè `test-results`). Cổng 3011 đang bị server cũ chiếm thì tắt trước.
- Test đăng nhập BO giả lập BE (`bo/e2e/support/mock-auth.ts`, PIN `739214`).
- Thử BO + BE thật trên máy: chạy BE với `DB_SCHEMA=bo_test PORT=4099 …` và BO `VITE_API_URL=http://localhost:4099/api npx vite --port 3012`; thao tác bằng script Playwright tạm, đọc lại API để đối chiếu.
- Vài test chập chờn (vd `price-guards` "báo đơn lỗ"): chạy lại trước khi kết luận.

## Triển khai

- **Render** qua Blueprint `render.yaml` (gói Free): **BE** https://candle2510-be.onrender.com (Node, Singapore; build = install + build + `db:deploy`; start `node dist/main.js`; health `/api/health` không chạm DB, `/api/health/db` kiểm DB; UptimeRobot gọi `/api/health` mỗi 10 phút để BE không ngủ, xem [docs/backend.md#giữ-be-không-ngủ-uptimerobot](docs/backend.md#giữ-be-không-ngủ-uptimerobot)) và **BO** `candle2510-bo` (Static Site, `VITE_API_URL=https://candle2510-be.onrender.com/api` gắn lúc build, rewrite mọi đường dẫn về `index.html`). Push `main` thì service có thư mục đổi tự deploy (`buildFilter`). `BO_URL` trên Render phải có địa chỉ BO (CORS). Hướng dẫn: [docs/backend.md#đưa-lên-render](docs/backend.md#đưa-lên-render).
- **Web (fe) trên Vercel:** Root Directory `fe`, `fe/vercel.json` (vùng `sin1`, chỉ build khi `fe/` đổi), biến `API_URL` (BE Render), `SITE_URL` (địa chỉ Vercel / tên miền), `REVALIDATE_SECRET` (cùng BE); BE trên Render đặt `FRONTEND_URL` = địa chỉ web (CORS form lời nhắn + lệnh làm mới). Hướng dẫn: [docs/frontend.md#đưa-lên-vercel](docs/frontend.md#đưa-lên-vercel).
- **Theo dõi lỗi Sentry:** BE `SENTRY_DSN` (`instrument.ts` + `SentryFilter`, chỉ 5xx), BO `VITE_SENTRY_DSN` (`lib/monitoring.ts`, lỗi trang + API 5xx). Không gửi dữ liệu khách. Thiếu DSN thì tắt. Xem [docs/backend.md#theo-dõi-lỗi-sentry](docs/backend.md#theo-dõi-lỗi-sentry).
- **Báo lời nhắn mới qua Telegram:** BE `TELEGRAM_BOT_TOKEN` (bí mật) + `TELEGRAM_CHAT_ID` trên Render, thiếu thì tắt (`common/telegram.ts`, gọi ở `contact/contact.module.ts`). Tin chỉ có số lời nhắn chưa xử lý + link BO, không có tên / SĐT / nội dung của khách. Xem [docs/backend.md#báo-lời-nhắn-mới-qua-telegram](docs/backend.md#báo-lời-nhắn-mới-qua-telegram).
- **Sao lưu DB:** `.github/workflows/backup.yml` mỗi đêm 02:00 (VN), `pg_dump` schema public, mã hóa bằng secret `BACKUP_PASSPHRASE`, artifact 30 ngày. Khôi phục: [docs/backend.md#sao-lưu-db-tự-động](docs/backend.md#sao-lưu-db-tự-động).
- Migration mới: `pnpm db:migrate` khi dev (hoặc tự viết SQL trong `be/prisma/migrations/<timestamp>_<tên>/`), `pnpm db:deploy` để áp; Render tự áp khi deploy.

## Trạng thái và việc còn lại (cập nhật 09/11/2026)

Đã xong: BE đủ API mọi trang BO (docs/api.md), BO dùng API, đăng nhập PIN, Trả tiền sau / cọc % theo đơn, xóa toàn bộ dữ liệu, cấu hình Render.

Còn lại, theo thứ tự đề xuất:
1. BE đã chạy trên Render (10/11/2026, DB Neon mới, chưa có dữ liệu). BO lên Render Static Site (`candle2510-bo`) — kiểm tra sau khi chủ dự án sync Blueprint và đặt `BO_URL`. Lỗi build / health thì đọc log Render họ gửi.
2. Mang dữ liệu cũ sang DB mới nếu cần: file sao lưu BO + `pnpm db:import`.
3. Kho ảnh Cloudinary: production (Render) đã có `CLOUDINARY_*` (12/11/2026). Máy dev chưa điền thì ảnh vẫn lưu data URL — web bỏ ảnh data URL khỏi danh sách / tìm kiếm / gợi ý (`listable` trong `fe/src/lib/shop.ts`). Gỡ ảnh không tự xóa trên Cloudinary — dọn ở BO › Cài đặt › Kho ảnh (`/settings/media`, BE `be/src/media/`: danh sách qua Search API, ảnh đang dùng ở đâu, chỉ xóa ảnh không dùng). Ảnh tải lên có tên có nghĩa (tên bỏ dấu + ngày giờ, BO tự đặt theo nơi dùng). Nguyên liệu Kho có ảnh riêng.
4. E2E với BE thật đã có (`bo/e2e-be/`: luồng đơn, hủy hoàn Kho) — thêm dần khi đổi API (Kho nhập / sản xuất, sửa đơn, hoàn tiền).
5. Web `fe`: trang chủ đã có (tiếng Việt; không có thẻ mẫu giả — shop chưa có mẫu đang bán thì Xưởng nến / trang Sản phẩm hiện "Mẫu nến mới đang được cập nhật" + nút liên hệ, `ShopEmpty`). Tiếp: ảnh sản phẩm thật, nối BE (đặt hàng của khách, đọc Cài đặt) — BE phải tự tính giá nến tự phối. Các comment trong BO nhắc `fe/…` dữ liệu mẫu là của bản cũ.

**Thiệp lời chúc** (31/12/2026, giai đoạn 1 — chưa có video): web `/loi-chuc` khách chọn 1 trong 6 mẫu (Thư tay, Bưu thiếp, Nhãn kraft, In nổi, Valentine, Tết — `fe/src/components/greetings/templates/`, vẽ ở khung 390px qua `Stage`), lời chúc ≤ 300 ký tự + 3 ảnh → thiệp nháp + mã `XXXX-XXXX` + QR + link sửa (`#mã sửa`, DB giữ sha256). Shop gắn đơn ở BO › Bán hàng › Thiệp lời chúc (`/greetings`) hoặc mục Thiệp trong chi tiết đơn → thiệp mở; người nhận quét QR → `/thiep/<mã>` (noindex). Nháp chưa gắn đơn quá 7 ngày tự xóa. In thẻ QR PDF A4 9 thẻ 55×85 mm, mặt sau đảo cột (lật cạnh dài). Bảng `Greeting`, BE `be/src/greetings/` (ảnh data URL → BE tải lên Cloudinary `greetings`). Form Tạo đơn có ô Mã thiệp (kiểm tra mã, tạo đơn xong tự gắn), Dán & nhập tự động nhận mã thiệp. Trang người nhận buộc ruy băng, chạm thì nơ bung (`ribbon.tsx`). QR chấm tròn, mắt đỏ, huy hiệu lửa giữa, mức H (`qr-art.ts` có 2 bản fe / bo — sửa cả hai). Menu web: Sản phẩm · concept · Mùi hương · Lời chúc · Cẩm nang · Liên hệ. Xem [docs/pages/greetings.md](docs/pages/greetings.md).

**Cẩm nang (blog)** (02/12/2026): BO › Bán hàng › Cẩm nang (`/posts`, `/posts/:id`) viết bài Markdown rút gọn (thanh công cụ, ảnh lên Cloudinary `blog`, thẻ mẫu nến `[[san-pham:id]]`, xem trước, SEO + xem trước Google), nháp / đăng / gỡ, ghim một bài; chủ đề: 4 có sẵn trong code + thêm / xóa (khi không còn bài dùng) ngay trong ô Chủ đề (bảng `PostTopic`, `/api/admin/post-topics`). Bảng `Post`, API `/api/admin/posts`, web đọc `/api/shop/posts` (tag `posts`, BE báo làm mới). Web `/cam-nang` + `/cam-nang/<slug>` (mục lục, BlogPosting, sitemap). Trình đọc Markdown có 2 bản: `fe/src/lib/markdown.ts` và `bo/src/lib/posts/markdown.ts` — sửa cả hai. Menu web: Sản phẩm · concept đang mùa · Mùi hương · Lời chúc · Cẩm nang · Liên hệ. Kho ảnh quản lý cả video (của hero cũ). Xem [docs/pages/blog.md](docs/pages/blog.md).

**Bỏ Thủ công** (22/12/2026): xóa trang / module Thủ công ở BO + BE (bảng `CraftConfig`, migration `drop_craft` chép Sáp đổ / Giờ cháy của từng cỡ hũ sang `Material.fill` / `burnHours`). Tạo đơn: nút **Nến theo yêu cầu** (`components/orders/custom-candle-modal.tsx`) — công thức chọn từ Kho + mô tả gửi xưởng + giá nhập tay (Gợi ý = vốn × hệ số, cảnh báo dưới vốn / lãi thấp), vẫn giữ / trừ / hoàn Kho và sang Sản phẩm hủy đơn như cũ; đơn cũ giữ mô tả + công thức, `craft` chỉ đọc. `Product.build` bỏ khỏi BO (BE xóa khi lưu lại). Sản phẩm có nút **Nhân bản** (`?edit=copy:<id>`, tên "(bản sao)", slug tự tránh trùng, tắt Đang bán). Kho: mục "Dùng trong sản phẩm", lọc "Chưa dùng trong sản phẩm". Xem [docs/pages/products.md#công-thức](docs/pages/products.md#công-thức), [docs/pages/orders.md#nến-theo-yêu-cầu](docs/pages/orders.md#nến-theo-yêu-cầu).

**Ô địa chỉ** (16/12/2026): Tạo / sửa đơn (Địa chỉ giao) và Cài đặt › Người gửi (Địa chỉ lấy hàng) dùng `bo/src/components/form/address-input.tsx`: nút Địa chỉ mới (34 tỉnh, 2 cấp, mặc định) / cũ (63 tỉnh, 3 cấp) + ô chữ + ô chọn Tỉnh › (Quận) › Phường. Gõ / dán địa chỉ thì tự nhận (`bo/src/lib/address/detect.ts`, hiểu viết tắt P. / Q.3 / TP.HCM…, có quận hoặc tỉnh đã sáp nhập → tự chuyển địa chỉ cũ). Lưu chuỗi đầy đủ như cũ (`shippingAddress`, thêm tên phường / tỉnh còn thiếu) + mã `Order.shippingArea` / `sender.area` (`{ kind, province, district?, ward }`, cột Json, migration `address_area`; BE chỉ kiểm dạng ở `be/src/common/address-area.ts`). Nút **Dán & nhập tự động** ở mục Khách hàng (`order-form/paste-customer.tsx`, đọc ở `bo/src/lib/orders/paste.ts`) dán tin nhắn của khách → tự điền tên, SĐT, email, kênh đặt, địa chỉ; ô địa chỉ có nút Dán. Dữ liệu provinces.open-api.vn đóng gói ở `bo/src/lib/address/data/` (chunk riêng, tải khi mở ô). Xem [docs/pages/address.md](docs/pages/address.md).

**Giao đơn** (22/12/2026): BO › Bán hàng › Giao đơn (`/deliveries`) cho đơn Chờ giao + Shop tự giao (`carrier.id = "self"`).
- Lập chuyến: chọn đơn → điểm xuất phát (Địa chỉ lấy hàng `sender.geo` / Vị trí hiện tại) → Quay về (mỗi chuyến) → thứ tự ngắn nhất. ≤ 12 đơn chính xác (Held–Karp), nhiều hơn NN + 2-opt, ở `bo/src/lib/delivery/route.ts`.
- **Không hiện bản đồ** (chủ dự án chỉ cần thứ tự): danh sách theo thứ tự, mỗi đơn có trạng thái, Đã trả đủ / Cần thu, nút Google Maps (chỉ đường tới **địa chỉ chữ**), Gọi khách, Đã giao (cả khi còn Chờ giao: ship rồi advance), Giao không được (khi đang giao) — `stop-actions.tsx`.
- Bắt đầu giao → Đang giao (`ship`; đơn Giao không thành → `redeliver`). Đơn giao hỏng còn lượt (< `maxDeliveryAttempts`, cộng dồn) có nút Giao lại trong chuyến và trở lại danh sách lập chuyến (`isSelfDelivery` gồm `delivery_failed`).
- Lựa chọn + lộ trình vừa lập giữ qua tải lại trang (localStorage `bo-delivery-draft-v1`, `lib/delivery/draft.ts`) tới khi Bắt đầu giao / Lưu chuyến.
- Tọa độ để xếp thứ tự dùng **OpenStreetMap miễn phí** (chủ dự án không dùng Goong / Google API vì phải trả phí / gắn thẻ):
  - BE gọi Nominatim (1 lượt / giây, xếp hàng) + OSRM: `be/src/geo/osm.ts`;
- Dữ liệu: tọa độ `Order.shippingGeo` / `ShopSettings.senderGeo` (`source auto | manual`, `approx` = gần đúng, chỉ làm lệch thứ tự); bảng `DeliveryTrip`; migration `delivery`.
- Xem [docs/pages/delivery.md](docs/pages/delivery.md).

**Excel đơn hàng** (22/12/2026): trang Đơn hàng có **Xuất Excel** / **Tải file mẫu** / **Nhập Excel** theo mẫu sổ đơn của shop (trang "Thông tin" 16 cột, kiểu sổ Times New Roman + viền + dòng xen kẽ, ô chọn + màu theo lựa chọn, trang ẩn "Danh sách"). Bộ ghi `bo/src/lib/xlsx.ts`, bộ đọc `bo/src/lib/xlsx-read.ts` (không thư viện). Nhập: xem trước từng đơn → đơn mới như Tạo đơn rồi chuyển bước tới trạng thái trong file, có Mã đơn thì cập nhật + chỉ chuyển tiến; Tổng bill trừ cột Phí ship rồi chia lại đơn giá; BE `POST /api/admin/orders/import` (`be/src/orders/order-import.service.ts`). Xem [docs/pages/orders.md#nhập-excel](docs/pages/orders.md#nhập-excel).

**Thiếu nguyên liệu + hàng có sẵn** (24/12/2026): Tạo / sửa đơn thiếu Kho chỉ hỏi lại ("Vẫn nhận đơn", BE nhận `allowShort`; hoặc "Lưu nháp, sang Kho"), Kho có thẻ Cần mua cho đơn đã nhận; **Bắt đầu làm** còn thiếu thì chỉ báo thiếu gì + nút sang trang Kho (chủ dự án không muốn nhập kho ngay trong đơn; `hooks/use-start-order.ts`), BE vẫn chặn nếu thiếu. Hủy đơn đã làm xong: nến trưng bày cộng `Product.readyStock`, đơn sau lấy trước không trừ nguyên liệu (`OrderItem.fromStock`, BE `orders/ready-stock.ts`, migration `ready_stock`). Xem [docs/pages/orders.md#thiếu-nguyên-liệu](docs/pages/orders.md#thiếu-nguyên-liệu), [docs/pages/products.md#hàng-có-sẵn](docs/pages/products.md#hàng-có-sẵn).

**Thao tác nhanh ở Đơn hàng + đơn thử** (25/12/2026): nút bước kế tiếp trên dòng và **Chuyển bước** nhiều đơn, chỉ bước không liên quan tiền / không phải nhập gì (`quickStep` trong `bo/src/lib/orders/steps.ts`); Xác nhận đã thanh toán mở hộp xem / sửa số tiền (`advance {received}`), đơn cọc mang nhãn Đã xác nhận; đơn Shop tự giao chỉ cần **Bắt đầu giao**; chuyến giao tự kết thúc khi mọi đơn đã xử lý. Công tắc **Đơn thử** (`Order.isTest`, migration `order_is_test`): không vào báo cáo / số liệu, Kho vẫn như đơn thường — số liệu mới tính từ đơn phải lọc `realOrders()` (BO) / `isTest: false` (BE). Đóng form đang sửa dở thì hỏi lại (`hooks/use-unsaved.ts`). Xem [docs/pages/orders.md#chuyển-bước-hàng-loạt](docs/pages/orders.md#chuyển-bước-hàng-loạt).

**Đơn sỉ** (25/12/2026): Đơn hàng › **Tạo đơn sỉ** hoặc Bán lẻ / Bán sỉ trong form (`order-form/wholesale-fields.tsx`): một % chiết khấu cả đơn (`Order.wholesale`, trống = đơn lẻ, migration `wholesale`), giá như Bảng giá sỉ PDF (`bo/src/lib/orders/wholesale.ts`), sửa tay được từng dòng, không dùng mã giảm giá. Dòng **nguyên liệu bán lại** có `OrderItem.unit` (kg / 100 ml / cái) + `recipe` = lượng trừ Kho cho 1 đơn vị (BE `orders/resale.ts`) — code mới duyệt `items` phải nhớ dòng này không phải nến (không tính công suất, không cộng hàng có sẵn, hủy thì hoàn Kho), hiện tên qua `itemLabel()`. Xem [docs/pages/orders.md#đơn-sỉ](docs/pages/orders.md#đơn-sỉ).

**Mùi hương** (15/12/2026): BO › Sản phẩm › Mùi hương (`/scents`) viết thông tin từng mùi (nhóm hương cố định 8 nhóm, câu giới thiệu, mô tả, tháp hương đầu / giữa / cuối, Hợp với, ảnh 4:5, tinh dầu trong Kho, thứ tự, hiện / ẩn). Bảng `Scent`, API `/api/admin/scents`, web đọc `/api/shop/scents` (tag `scents`, kèm `productIds` = sản phẩm có công thức dùng các tinh dầu). Web `/mui-huong` (lọc `?nhom=`) + `/mui-huong/<slug>` (mẫu nến mang mùi, mùi khác, BreadcrumbList, sitemap); trang sản phẩm có dòng "Về mùi hương". Menu web: Sản phẩm · concept · Mùi hương · Cẩm nang · Liên hệ. Xem [docs/pages/scents.md](docs/pages/scents.md).

**Bảng giá sỉ PDF** (01/12/2026): nút **Xuất bảng giá** ở Sản phẩm / Kho → PDF dạng menu cho khách sỉ: nến thơm đang bán (giá lẻ = `price`, giá sỉ = − % chiết khấu nhập lúc xuất) + nguyên liệu bán lại (giá nhập × kg / 100 ml / cái + % lời); không lộ giá nhập / nguồn sỉ. `@react-pdf/renderer` 4.9.0 tải riêng khi bấm, font Be Vietnam Pro (`bo/public/fonts`); **`pnpm.overrides` cố định `@react-pdf/font` 4.1.2** (bản mới dùng pdfkit khác → treo). Xem [docs/pages/price-list.md](docs/pages/price-list.md). **Thẻ sản phẩm PDF** (16/12/2026): nút **Xuất thẻ sản phẩm** ở Sản phẩm → A4 ngang, mỗi trang một mẫu (ảnh, logo, tên, giá, Kích thước / Trọng lượng / Nốt hương / giờ cháy / sáp); font + ảnh dùng chung ở `bo/src/components/pdf/`. Xem [docs/pages/product-cards.md](docs/pages/product-cards.md).

**Nguồn sỉ** (01/12/2026): BO › Bán hàng › Nguồn sỉ (`/suppliers`, thay mục Đánh giá trên menu) — danh bạ nơi mua sỉ nguyên liệu: tên, mô tả, ảnh (Cloudinary `misc`) hoặc icon, link hoặc SĐT (ít nhất một); thẻ có nút Gọi / Zalo / mở link, địa chỉ + nút Google Maps (25/12/2026). Bảng `Supplier`, API `/api/admin/suppliers`. Chưa nối Kho. Xem [docs/pages/suppliers.md](docs/pages/suppliers.md).

**PWA** (25/11/2026): BO và web thêm được vào màn hình chính (manifest + icon, không service worker — luôn bản mới nhất). BO `bo/public/manifest.webmanifest` + `bo/public/pwa/`, thẻ ở `bo/index.html`; web `fe/src/app/manifest.ts`, `fe/public/pwa/`, `fe/src/app/apple-icon.png`, `appleWebApp` ở `layout.tsx`. Xem [docs/pwa.md](docs/pwa.md).

**Pha màu** (18/11/2026): BO › Xưởng › Pha màu (`/color-mix`) — nhập màu muốn có + gram bột thạch cao → gram từng màu cơ bản. Hai bộ dữ liệu riêng: bột oxit, màu nước (bột g, nước và màu nước ml — coi 1 ml ≈ 1 g; trừ nước có sẵn trong màu, quy ra giọt) + tab Kết hợp (ghép hai bộ, giới hạn riêng, mẫu kiểm chứng riêng `comboChecks`). Công thức tính ở BO (`bo/src/lib/color-mix/`, Kubelka–Munk theo mẫu đổ thử thật), BE chỉ lưu JSON (`ColorMix`, `GET`/`PUT /api/admin/color-mix`). Chưa nối Kho. Xem [docs/pages/color-mix.md](docs/pages/color-mix.md).

**Bỏ độ đậm / độ thơm** (04/12/2026): không còn Nhẹ / Vừa / Đậm — công thức có một **tỉ lệ tinh dầu** (mặc định 0.08). Sản phẩm bỏ `aromaLevel` (migration `drop_aroma_level`); ô **Nốt hương** tự điền tên tinh dầu đã chọn (`scentOf` trong `bo/src/lib/formula.ts`), sửa được; web hiện Nốt hương thay Mức hương. Mô tả sản phẩm tối đa 2000 ký tự.

**Danh mục con** (04/12/2026): danh mục tối đa hai cấp (`Category.parentId`, BE chặn cấp ba / xóa cha còn con). BO: bảng Danh mục xếp con dưới cha, tag / ô chọn ghi "Cha › Con", lọc theo cha gồm cả con (`taxonomyTree` / `familyIds` trong `bo/src/lib/products/taxonomy.ts`). Ẩn cha thì sản phẩm của con cũng ẩn trên web. Web: hàng lọc chỉ có cha, chọn cha hiện hàng nút danh mục con; breadcrumb Cha / Con. Xem [docs/pages/categories.md](docs/pages/categories.md#danh-mục-con).

**Concept** (dịp lễ: Noel, Tết…, 11/11/2026): phân loại thứ hai bên cạnh danh mục, nhiều–nhiều với sản phẩm, không bắt buộc. BO trang `/concepts` (dùng chung bảng / modal với Danh mục: `taxonomy-table.tsx`, `taxonomy-modal.tsx`, kho `hooks/use-taxonomy.ts`), trường Concept ở drawer sản phẩm; web hàng lọc Concept trên hàng Danh mục. Concept có **thời gian bán** (giờ VN, trống = mọi ngày): sản phẩm chỉ hiện trên web khi có concept (không ẩn) đang trong mùa — tính lúc đọc ở `be/src/concepts/season.ts`, không đổi trạng thái sản phẩm. Xem [docs/pages/concepts.md](docs/pages/concepts.md).

**Liên hệ** (13/11/2026): form "Gửi lời nhắn" cuối trang chủ (`#contact`; thay ô đăng ký email) gửi thẳng từ trình duyệt tới BE `POST /api/shop/messages` (họ tên, SĐT, email tùy chọn, nội dung; chống spam: bẫy bot, gửi dưới 3 giây, 5 lần / 10 phút mỗi IP, trùng nội dung 24 giờ, 3 lời nhắn / SĐT / 24 giờ; gửi xong form thay bằng lời cảm ơn); BO › Bán hàng › Liên hệ (`/messages`, huy hiệu số chưa xử lý) lọc / nhắn Zalo / đánh dấu đã xử lý / xóa. Chân trang: Hỗ trợ chỉ còn Liên hệ (→ `/#contact`), Theo dõi lấy từ Cài đặt › Mạng xã hội. Lời nhắn mới → BE báo Telegram cho chủ shop (nếu đã cài bot). Xem [docs/pages/messages.md](docs/pages/messages.md).

**Hero hũ nến + thanh điều hướng mới** (26/12/2026, thiết kế ở `design/`): rê / chạm bấc thì nến cháy (`fe/src/components/sections/hero-scene.tsx`, `lib/flame.ts`); thanh điều hướng cuộn thì nền trắng, gom 1440px, dưới 1024px hamburger. BO chỉ đổi được chữ hero (tiêu đề, giới thiệu, nút) + hiệu ứng; ảnh / video hero cũ giữ trong DB, web không dùng. BO có bản xem trước riêng (`preview-hero.tsx`), sửa web thì sửa cả hai. Xem [docs/frontend.md#hero-hũ-nến](docs/frontend.md#hero-hũ-nến).

**Giao diện web** (12/11/2026): BO › Cài đặt › Giao diện web: **danh sách** (`/settings/site-theme`) + **chi tiết** (`/settings/site-theme/:id`) sửa thanh thông báo, logo sáng / tối, hero. Giao diện "Mặc định" (id `default`, không xóa) + giao diện gắn concept (mỗi concept thuộc tối đa một giao diện); BE chọn concept đầu tiên đang trong mùa có giao diện đã đăng (`be/src/site-theme/theme.ts`). Nháp / đăng / gỡ **riêng từng giao diện**. Bảng `SiteTheme` (một dòng mỗi giao diện, `published` / `draft` JSON). Web đọc `GET /api/shop/home` (`fe/src/lib/home.ts`, trang chủ ISR 60 giây), trống / lỗi thì nội dung có sẵn trong `fe/src/content/home.ts`. Đăng / gỡ / xóa giao diện thì BE gọi web `POST /api/revalidate?tag=site-theme` (`be/src/common/web-revalidate.ts`, biến `FRONTEND_URL` + `REVALIDATE_SECRET` ở cả hai bên) → web làm mới giao diện ngay; dữ liệu khác theo lưu đệm 60 giây. Ô Logo cảnh báo logo khó thấy trên nền của nó / ảnh nền đặc (`bo/src/lib/site-theme/logo-contrast.ts`). Xem [docs/pages/site-theme.md](docs/pages/site-theme.md).

Dữ liệu thật đang cần chủ dự án xử lý: hai bấc chưa có giá (`wick-cotton-wick` "Bấc cotton", `wick-wooden-wick` "Bấc gỗ"); trùng tên "Bấc cotton" với `bac-cotton`.
