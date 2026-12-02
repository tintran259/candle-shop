// Màn chờ khi trang đang lấy dữ liệu từ BE (app/**/loading.tsx — Next hiện ngay khi bấm link / mở trang, thay trang trắng).
// Khung tĩnh: thanh điều hướng có logo + menu (vẫn bấm đi trang khác được), khối xương nhấp nháy nhẹ theo bố cục trang sắp hiện.
// Không dùng data-reveal / data-intro (CSS ẩn sẵn chờ hiệu ứng) và không gọi BE. Chờ lâu (BE đang khởi động) thì SlowNotice báo thêm
import Link from "next/link";
import { nav } from "@/content/home";
import { Container, cx, Logo } from "@/components/ui/primitives";
import { SlowNotice } from "@/components/loading/slow-notice";

// Khối xương: nền nhạt nhấp nháy (tắt khi máy bật giảm chuyển động)
export function Bone({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse bg-rule/30 motion-reduce:animate-none", className)} />;
}

export function LoadingShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 bg-cream/92 backdrop-blur">
        <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto] items-center px-5 md:grid-cols-[1fr_auto_1fr] md:px-10 xl:px-16">
          <Link href="/" aria-label="2510 Candle — về trang chủ" className="justify-self-start py-2 text-copper">
            <Logo className="w-[124px] md:w-[150px]" />
          </Link>
          <nav aria-label="Điều hướng chính" className="hidden md:block">
            <ul className="flex gap-10">
              {nav.shop.map((n) => (
                <li key={n.label}>
                  <Link href={n.href} className="py-2 text-[11px] tracking-[0.09em] text-ink uppercase">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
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
