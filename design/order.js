// Soạn lời nhắn đặt nến: đổi mẫu, số lượng, dịp, ghi chú thì lời nhắn và tiền nến đổi theo. Không gửi đi đâu, khách tự dán vào Zalo.
{
  const $ = (id) => document.getElementById(id);
  const qty = $('qty'), season = $('season'), note = $('note');
  const count = () => Math.min(99, Math.max(1, Math.round(Number(qty.value)) || 1));

  const write = () => {
    const pick = document.querySelector('[name=candle]:checked');
    const when = season.value ? ` cho dịp ${season.value}` : '';
    const extra = note.value.trim() ? ` Ghi chú: ${note.value.trim().replace(/[.\s]+$/, '')}.` : '';
    $('message').textContent = `Chào 2510 Candle, mình muốn đặt ${count()} ${pick.dataset.name}${when}.${extra} Xưởng báo giúp mình ngày nhận nhé.`;
    $('sum').textContent = `${(count() * Number(pick.dataset.price)).toLocaleString('vi-VN')}\u00a0₫`;
    document.querySelector('[data-step="-1"]').disabled = count() <= 1;
    document.querySelector('[data-step="1"]').disabled = count() >= 99;
    $('status').textContent = 'Zalo mở ra thì dán lời nhắn vào khung chat.';
  };

  $('order').addEventListener('input', write);
  $('order').addEventListener('submit', (e) => e.preventDefault());
  qty.addEventListener('change', () => { qty.value = count(); write(); });
  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    qty.value = Math.min(99, Math.max(1, count() + Number(b.dataset.step)));
    write();
  }));
  document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', () => { $(`c-${a.dataset.pick}`).checked = true; write(); }));
  document.querySelectorAll('[data-season]').forEach((a) => a.addEventListener('click', () => { season.value = a.dataset.season; write(); }));

  $('send').addEventListener('click', () => {
    const done = () => { $('status').textContent = 'Đã chép. Dán vào khung chat Zalo là xong.'; };
    const failed = () => { $('status').textContent = 'Máy không cho chép tự động. Bạn bôi đen lời nhắn rồi chép giúp nhé.'; };
    if (navigator.clipboard) navigator.clipboard.writeText($('message').textContent).then(done, failed);
    else failed();
  });
  write();
}
