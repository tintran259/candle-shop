// Màn chờ quá 4 giây (BE trên Render đang thức dậy): thẻ nhỏ cuối màn hình "Máy chủ đang khởi động…" có vòng quay — như BO (watchSlow).
// Chỉ dùng CSS (globals.css .slow-notice: hiện sau 4 giây) — màn chờ có thể hiện trước khi JS của trang chạy xong, hẹn giờ bằng JS sẽ không kịp.
// Trình đọc màn hình đã nghe "Đang tải trang…" (page-loading.tsx) nên thẻ này aria-hidden
export function SlowNotice() {
  return (
    <div aria-hidden className="slow-notice pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-5">
      <p className="flex items-center gap-3 bg-night px-5 py-3 text-[12px] text-linen shadow-[0_8px_24px_rgb(40_39_32/0.25)]">
        <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-linen/30 border-t-linen motion-reduce:animate-none" />
        Máy chủ đang khởi động — trang sẽ hiện sau ít giây…
      </p>
    </div>
  );
}
