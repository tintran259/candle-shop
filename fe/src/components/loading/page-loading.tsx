// Màn chờ khi trang đang lấy dữ liệu từ BE (app/**/loading.tsx — Next hiện ngay khi bấm link / mở trang, thay trang trắng).
// Khung tĩnh: thanh điều hướng có logo + menu (vẫn bấm đi trang khác được), khối xương nhấp nháy nhẹ theo bố cục trang sắp hiện.
// Không dùng data-reveal (CSS ẩn sẵn chờ hiệu ứng) và không gọi BE. Chờ lâu (BE đang khởi động) thì SlowNotice báo thêm
import Link from "next/link";
import { nav } from "@/content/home";
import { Container, cx, Logo } from "@/components/ui/primitives";
import { SlowNotice } from "@/components/loading/slow-notice";
import s from "@/components/site-header.module.css";

// Khối xương: nền nhạt nhấp nháy (tắt khi máy bật giảm chuyển động)
export function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse bg-rule/30 motion-reduce:animate-none", className)} />;
}

export function LoadingShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Cùng dáng site-header.tsx: nền trắng, cao 76px (+28px dải thông báo), logo + chữ đỏ bằm, menu bên phải */}
      <header className={s.top} data-gathered>
        <div className={s.notice}>
          <p>
            <span>&nbsp;</span>
          </p>
        </div>
        <div className={s.bar}>
          <div className={s.row}>
            <Link href="/" aria-label="2510 Candle — về trang chủ" className={s.logo}>
              <Logo className="w-[124px] lg:w-[160px]" />
            </Link>
            <nav aria-label="Điều hướng chính" className={s.menu}>
              <ul>
                {nav.shop.map((n) => (
                  <li key={n.label}>
                    <Link href={n.href} className={s.item}>
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </header>
      <main id="main" aria-busy="true" className="min-h-[100svh] bg-cream">
        <p role="status" className="sr-only">
          Đang tải trang…
        </p>
        {children}
      </main>
      <SlowNotice />
    </>
  );
}

// Đầu trang kiểu Sản phẩm / Cẩm nang: dòng nhỏ, chữ lớn, đoạn mô tả
export function HeadBones() {
  return (
    <>
      <Bone className="h-3 w-56" />
      <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <Bone className="h-[clamp(48px,6vw,84px)] w-[min(520px,80%)]" />
        <div className="space-y-2 md:w-[380px]">
          <Bone className="h-3 w-full" />
          <Bone className="h-3 w-2/3 md:ml-auto" />
        </div>
      </div>
    </>
  );
}

export function PageBones({ children }: { children: React.ReactNode }) {
  return (
    <LoadingShell>
      <div className="pt-[116px] pb-24 md:pt-[148px]">
        <Container>{children}</Container>
      </div>
    </LoadingShell>
  );
}
