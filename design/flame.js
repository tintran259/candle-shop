// Hũ nến ở đầu trang: rê chuột vào bấc (hoặc chạm, phím Enter) thì thắp, cháy tới khi tải lại trang. Trên hũ có dòng hướng dẫn, chữ đổi theo chuột hay chạm.
// Lửa vẽ từng điểm theo nhiễu mượt nên không lặp lại; chỉ chạy khi đã thắp và còn nhìn thấy. Máy bật giảm chuyển động thì vẽ một hình tĩnh.
{
  const canvas = document.querySelector('.flame');
  const scene = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const { width: W, height: H } = canvas;
  const frame = ctx.createImageData(W, H);
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // Bảng nhiễu dựng sẵn 64 × 64: tra bảng nhanh hơn tính lại từng điểm
  const GRID = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); });
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const at = (a, b) => GRID[((b & 63) << 6) | (a & 63)];
    const top = at(i, j) * (1 - u) + at(i + 1, j) * u, low = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
    return top * (1 - v) + low * v;
  };

  // Màu theo độ nóng: rìa cam đỏ, thân cam, vàng, tim gần trắng; chân lửa xanh trong
  const RAMP = [[196, 52, 8], [240, 112, 20], [255, 170, 58], [255, 216, 128], [255, 246, 218]], BLUE = [92, 104, 190];
  const colour = (h) => { const s = clamp(h) * 3.999, i = Math.floor(s); return mix(RAMP[i], RAMP[i + 1], s - i); };
  // Thân lửa thấp, phủ hết bề ngang bấc gỗ (bấc chiếm ±0.65 khung vẽ) + ngọn chính + hai lưỡi phụ lúc có lúc không: tâm, chiều cao, nửa bề rộng, độ dao động chiều cao
  const TONGUES = [[0, 0.4, 1, 0.2], [0.09, 0.72, 0.46, 0.4], [-0.46, 0.46, 0.36, 0.8], [0.37, 0.44, 0.33, 0.8]];

  const draw = (t) => {
    const lean = (noise(t * 0.55, 3) - 0.5) * 0.3;
    const live = TONGUES.map(([c, h, w, sway], i) => [c + (noise(t * 0.4, i * 9 + 5) - 0.5) * 0.3 * (i ? 1 : 0.2), h * (1 + (noise(t * 1.2, i * 7 + 20) - 0.5) * sway), w * (0.92 + 0.2 * noise(t * 0.8, i * 5 + 40))]);
    for (let y = 0; y < H; y++) {
      const v = 1 - y / (H - 1), drift = v * v * lean, curl = 0.75 * Math.pow(v, 1.15);
      for (let x = 0; x < W; x++) {
        const k = (y * W + x) * 4, raw = (x / (W - 1)) * 2 - 1;
        const u = raw + drift + (noise(raw * 1.6 + 8, v * 2.6 - t * 1.7) - 0.5) * curl + (noise(raw * 4 + 30, v * 6.5 - t * 3.1) - 0.5) * curl * 0.35;
        let gap = 1, low = 0;
        for (const [c, h, w] of live) {
          const s = v / h;
          if (s >= 1) continue;
          const d = 1 - Math.abs(u - c) / (w * 1.32 * Math.pow(s + 0.3, 0.34) * Math.pow(1 - s, 0.72));
          if (d > 0) { gap *= 1 - d * smooth(0, 0.55, 1 - s); low = Math.max(low, 1 - s); }
        }
        // Không cho lửa lấn ra ngoài hai đầu bấc (±0.65), càng lên cao càng thu vào giữa
        const edge = 0.755 - 0.42 * v;
        const f = (1 - gap) * (1 - smooth(edge - 0.17, edge, Math.abs(raw)));
        if (f <= 0.001) { frame.data[k + 3] = 0; continue; }
        const base = 1 - smooth(0.02, 0.2, v);
        const c = mix(colour(smooth(0.05, 0.9, f) * (0.5 + 0.62 * low) * (1 - base * 0.5)), BLUE, base * 0.4 * (1 - f));
        frame.data[k] = c[0]; frame.data[k + 1] = c[1]; frame.data[k + 2] = c[2];
        frame.data[k + 3] = 255 * smooth(0, 0.5, f) * (0.45 + 0.55 * smooth(0, 0.14, v)) * (0.35 + 0.65 * smooth(0, 0.35, low));
      }
    }
    ctx.putImageData(frame, 0, 0);
    // Ánh sáng quanh hũ phập phồng theo chiều cao lưỡi lửa giữa
    scene.style.setProperty('--flick', (0.84 + 0.2 * (live[1][1] - 0.54) / 0.28).toFixed(3));
  };

  const hero = document.querySelector('.hero'), wick = document.querySelector('.wick');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let id = 0, seen = true, lit = false;
  const loop = (ms) => { draw(ms / 1000); id = requestAnimationFrame(loop); };
  const run = () => {
    cancelAnimationFrame(id);
    if (!lit) return;
    if (still.matches) draw(3);
    else if (seen) id = requestAnimationFrame(loop);
  };
  const light = () => {
    if (lit) return;
    lit = true;
    hero.classList.add('is-lit');
    wick.hidden = true;
    run();
  };

  wick.addEventListener('pointerenter', light);
  wick.addEventListener('click', light);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(canvas);
  still.addEventListener('change', run);
}
