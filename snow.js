/* ================= сніг (v331) =================
   Падає потихеньку поверх усього, накопичується біля нижнього краю.
   Чим довше сесія — тим густіше падає й швидше росте замет;
   за ~годину безперервного сидіння може вкрити весь екран.
   Струс телефона (devicemotion) змітає весь сніг. */
(function snowInit() {
  const cv = document.createElement('canvas');
  cv.id = 'snowCv';
  cv.setAttribute('aria-hidden', 'true');
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(cv));
  if (document.body) document.body.appendChild(cv);

  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const COLS = 48;                 // стовпчики замету вздовж низу екрана
  let drifts = new Array(COLS).fill(0);
  const flakes = [];
  const t0 = Date.now();

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  /* інтенсивність: перші хвилини — рідкісні сніжинки, далі густіше.
     rate 1 ≈ спокійний сніг; до 60 хвилин сесії виростає приблизно вдесятеро */
  const intensity = () => 1 + Math.min(9, (Date.now() - t0) / 60000 / 6);

  function spawn() {
    if (flakes.length > Math.min(240, 18 * intensity())) return;
    flakes.push({
      x: Math.random() * W,
      y: -8,
      r: 1 + Math.random() * 2.2,          // радіус сніжинки
      v: .8 + Math.random() * 1.3,          // швидкість падіння
      ph: Math.random() * Math.PI * 2,     // фаза гойдання
      sw: .3 + Math.random() * .6          // амплітуда гойдання
    });
  }

  function snowline(x) {                   // висота замету в точці x (px від низу)
    const c = Math.max(0, Math.min(COLS - 1, Math.floor(x / W * COLS)));
    return drifts[c];
  }

  function land(f) {
    const c = Math.max(0, Math.min(COLS - 1, Math.floor(f.x / W * COLS)));
    const add = f.r * .15;
    drifts[c] += add;
    /* сніг розповзається на сусідні стовпчики — замет рівніший */
    if (c > 0) drifts[c - 1] += add * .4;
    if (c < COLS - 1) drifts[c + 1] += add * .4;
  }

  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    acc += dt;
    /* частота появи сніжинок масштабується інтенсивністю */
    const need = intensity() * dt / 200;
    for (let i = 0; i < need; i++) spawn();
    if (Math.random() < need % 1) spawn();

    ctx.clearRect(0, 0, W, H);

    /* замет: біла хвиляста маса від низу екрана */
    const maxDrift = Math.max(...drifts);
    if (maxDrift > 0.5) {
      ctx.beginPath();
      ctx.moveTo(0, H);
      const cw = W / (COLS - 1);
      for (let i = 0; i < COLS; i++) {
        const x = i * cw, y = H - drifts[i];
        if (i === 0) ctx.lineTo(x, y);
        else {
          const px = (i - .5) * cw, py = H - (drifts[i - 1] + drifts[i]) / 2;
          ctx.quadraticCurveTo(px, py, x, y);
        }
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, H - maxDrift - 30, 0, H);
      g.addColorStop(0, 'rgba(255,255,255,.96)');
      g.addColorStop(1, 'rgba(226,238,248,.97)');
      ctx.fillStyle = g;
      ctx.fill();
      /* блискітки на поверхні замету */
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < COLS; i += 3) {
        const y = H - drifts[i];
        if (drifts[i] > 6) {
          ctx.beginPath();
          ctx.arc(i * cw + 6, y + 4 + (i % 5), 1.1, 0, 7);
          ctx.fill();
        }
      }
    }

    /* сніжинки */
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.ph += dt / 900;
      f.x += Math.sin(f.ph) * f.sw * dt / 16;
      f.y += f.v * dt / 16;
      const floor = H - snowline(f.x) - f.r;
      if (f.y >= floor) { land(f); flakes.splice(i, 1); continue; }
      if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* струс телефона змітає сніг: різке прискорення понад поріг, не частіше ніж раз на 2 с */
  window._snowClear = () => { drifts = drifts.map(() => 0); flakes.length = 0; };
  let lastShake = 0, lx = null, ly = null, lz = null;
  addEventListener('devicemotion', e => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    if (lx !== null) {
      const d = Math.abs(a.x - lx) + Math.abs(a.y - ly) + Math.abs(a.z - lz);
      if (d > 32 && Date.now() - lastShake > 2000) {
        lastShake = Date.now();
        drifts = drifts.map(() => 0);
        flakes.length = 0;
      }
    }
    lx = a.x; ly = a.y; lz = a.z;
  });
})();
