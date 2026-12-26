// Bục trưng bày: rê chuột / chạm / chọn bằng bàn phím một tên nến thì cây nến trên bục đổi theo, nút "Đặt mẫu này" cũng theo mẫu đang xem
{
  const $ = (id) => document.getElementById(id);
  const names = [...document.querySelectorAll('.name')];
  const show = (name) => {
    if (name.getAttribute('aria-pressed') === 'true') return;
    const { show: slug, price, note } = name.dataset;
    names.forEach((n) => n.setAttribute('aria-pressed', n === name));
    document.querySelectorAll('.shots .shot').forEach((s) => s.classList.toggle('is-on', s.dataset.slot === slug));
    $('pick-name').textContent = name.firstElementChild.textContent;
    $('pick-price').textContent = price;
    $('pick-note').textContent = note;
    $('pick-order').dataset.pick = slug;
  };
  names.forEach((name) => {
    name.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(name); });
    name.addEventListener('click', () => show(name));
  });
  // ảnh của mẫu đang ẩn thì tải sẵn khi phần này sắp vào màn hình, để đổi mẫu không bị chớp
  new IntersectionObserver(([e], seen) => {
    if (!e.isIntersecting) return;
    seen.disconnect();
    document.querySelectorAll('.shots img').forEach((i) => { i.loading = 'eager'; });
  }, { rootMargin: '600px' }).observe(document.querySelector('.shots'));
}
