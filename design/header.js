// Header luôn đi theo: ở đầu trang trong suốt, logo và menu trải rộng tối đa 1680px; cứ cuộn là hiện nền trắng hết chiều ngang, logo và menu gom vào khung 1440px (.top.is-gathered ở style.css)
// Điện thoại: nút hamburger kéo bảng menu từ trên xuống. Đóng bằng nút, phím Esc, chạm ra ngoài hoặc chọn một mục
{
  const top = document.querySelector('.top');
  const button = top.querySelector('.burger');
  const menu = top.querySelector('.menu');
  const rest = document.querySelectorAll('main, footer');
  let open = false;

  const paint = () => top.classList.toggle('is-gathered', open || scrollY > 24);
  const setOpen = (next) => {
    if (open === next) return;
    open = next;
    top.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
    button.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    rest.forEach((part) => { part.inert = open; });
    paint();
  };

  button.addEventListener('click', () => setOpen(!open));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  top.querySelector('.logo').addEventListener('click', () => setOpen(false));
  top.querySelector('.scrim').addEventListener('click', () => setOpen(false));
  addEventListener('keydown', (e) => { if (open && e.key === 'Escape') { setOpen(false); button.focus(); } });
  // xoay ngang máy / kéo rộng cửa sổ khi menu đang mở
  matchMedia('(max-width: 40rem)').addEventListener('change', () => setOpen(false));
  addEventListener('scroll', paint, { passive: true });
  paint();
}
