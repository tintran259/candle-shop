# Ứng dụng trên màn hình chính (PWA)

BO và web bán hàng (`fe`) đều thêm được vào màn hình chính điện thoại: có icon riêng, mở toàn màn hình như ứng dụng (không có thanh địa chỉ). Làm ngày 25/11/2026.

## Cách thêm vào điện thoại

| Máy | Cách làm |
|---|---|
| **iPhone** (Safari) | Mở trang → nút Chia sẻ (ô vuông có mũi tên) → **Thêm vào MH chính** → Thêm |
| **Android** (Chrome) | Mở trang → menu ⋮ → **Cài đặt ứng dụng** (hoặc **Thêm vào màn hình chính**). Chrome có thể tự hiện gợi ý cài |
| Máy tính (Chrome / Edge) | Biểu tượng cài đặt ở cuối thanh địa chỉ |

Tên dưới icon: **2510 BO** (Back Office), **2510 Candle** (web). Icon BO nền nâu mocha `#6b5242` (màu thanh menu BO), icon web nền **đỏ thương hiệu `#660b19`** (= `--color-wine` của web) + chữ "2510" trắng (từ 28/12/2026 theo màu chủ đạo trắng đỏ; trước là nâu logo `#866142` + chữ kem).

**BO trên iPhone:** ứng dụng ở màn hình chính có bộ nhớ riêng, tách với Safari — lần đầu mở phải **đăng nhập PIN lại** (bình thường, không phải lỗi).

## Cách làm (kỹ thuật)

| | BO (`bo/`, Vite) | Web (`fe/`, Next 16) |
|---|---|---|
| Manifest | `public/manifest.webmanifest` | `src/app/manifest.ts` (Next tạo `/manifest.webmanifest`) |
| Icon | `public/pwa/` — `icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png` (180) | `public/pwa/` (192, 512, maskable) + `src/app/apple-icon.png` (180, Next tự gắn) |
| Thẻ trong `<head>` | `index.html`: `manifest`, `apple-touch-icon`, `theme-color`, `apple-mobile-web-app-*` | `layout.tsx`: `appleWebApp` trong `metadata`, `themeColor` trong `viewport` |
| Màu | `#6b5242` (mocha) | icon / màn hình mở app `#660b19`, thanh trạng thái / thanh trình duyệt (`theme_color`, `themeColor`) cũng `#660b19` — cùng màu dải thông báo đầu trang (28/12/2026; trước là nâu đen `#282720`) |

- **Không có service worker** (không chạy ngoại tuyến): cài lên màn hình chính không cần service worker, và không có bộ nhớ đệm thì mỗi lần mở luôn là bản mới nhất sau khi deploy (BO đã có hàng đợi ghi khi mất mạng, `lib/write-queue.ts`). Cần chạy ngoại tuyến hoặc thông báo đẩy thì mới thêm.
- **Icon maskable:** Android cắt icon thành hình tròn / bo góc — logo nằm trong vùng an toàn (80% giữa), nền phủ kín.
- **Tạo lại icon** khi đổi logo: BO từ `bo/public/logo-2510-mark-light.png` đặt giữa nền mocha (logo rộng 68%, maskable 56%); web từ logo trắng 1600px `design/images/logo-2510.png` (như `fe/public/brand/logo-2510.png`; cắt phần "2510", giữ trắng) đặt giữa nền đỏ `#660b19`: logo rộng 80% (khung chữ nằm trong vòng tròn Google / Android cắt), apple-icon 82%, maskable 62%. **favicon.ico** (`make-favicon`): 16px chỉ **ngọn lửa**, 32px **cây nến có lửa** (số 1 trong logo) trên nền đỏ bo góc — chữ "2510" ở cỡ tab không đọc được; ô 48px vẫn là chữ "2510" (Google). Tab trình duyệt lấy `favicon.ico` (khai báo 48×48, gần cỡ tab hơn `icon.png` 512) rồi chọn ảnh 16 / 32 trong file. Vẽ ở cỡ gấp 8 lần rồi thu nhỏ LANCZOS; cỡ nhỏ (favicon 16 / 32 / 48, icon 192, apple 180) làm dày nét 0,15–0,45 px để không nhạt / đứt → `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico` (16 / 32 / 48), `public/pwa/*`. Dùng Python + Pillow, ảnh PNG không trong suốt.
- **Kết quả tìm kiếm Google** dùng icon của web (`app/icon.png` / `favicon.ico`, cỡ bội số 48px). Đổi icon thì Google cập nhật khi thu thập lại trang (vài ngày tới vài tuần); muốn nhanh hơn: Search Console › Kiểm tra URL trang chủ › Yêu cầu lập chỉ mục.
- Kiểm tra: Chrome / Edge DevTools › Application › Manifest (không lỗi, có nút cài). Đổi icon thì điện thoại phải gỡ icon cũ rồi thêm lại mới thấy icon mới.
