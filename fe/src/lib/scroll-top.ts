// Cuộn mượt lên đầu trang (giảm chuyển động thì nhảy thẳng) — nút Về đầu trang, logo trên thanh điều hướng
export function scrollToTop() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
}
