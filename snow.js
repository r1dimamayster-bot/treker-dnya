/* ================= сніг (v332) =================
   Жартівлива фіча: у нас сніг іде навіть тоді, коли надворі його немає!
   У повітрі — лише кілька сніжинок (щоб не відволікали),
   а замет унизу росте ВІД ЧАСУ: за ~годину сесії екран замітає повністю.
   Закрив і відкрив застосунок — і сніг розтанув. Вимикається в налаштуваннях. */
(function snowInit() {
  if (localStorage.getItem('tdSnowOn') !== '1') return;   // сніг — лише коли користувач сам увімкнув

  const cv = document.createElement('canvas');
  cv.id = 'snowCv';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none';
  if (document.body) document.body.appendChild(cv);
  else document.addEventListener('DOMContentLoaded', () => document.body.appendChild(cv));

  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const COLS = 48;
  let drifts = new Array(COLS).fill(0);
  const flakes = [];
  const t0 = Date.now();

  /* хвилястість поверхні замету — плавні довгі хвилі (синуси з випадковими фазами),
     а не випадковий шум: інакше виходили гострі зубці замість м'яких заметів */
  const _ph1 = Math.random() * 7, _ph2 = Math.random() * 7, _ph3 = Math.random() * 7;
  const _k1 = 1.5 + Math.random(), _k2 = 3 + Math.random() * 2, _k3 = 6 + Math.random() * 3;
  const bumpy = new Array(COLS).fill(0).map((_, i) => {
    const t = i / (COLS - 1) * Math.PI * 2;
    return .82
      + .11 * Math.sin(t * _k1 + _ph1)
      + .05 * Math.sin(t * _k2 + _ph2)
      + .02 * Math.sin(t * _k3 + _ph3);
  });

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  /* замет росте строго від часу: H за 60 хвилин сесії */
  const targetDrift = () => Math.min(1, (Date.now() - t0) / 3600000) * H;

  function spawn() {
    if (flakes.length >= 9) return;   // у повітрі завжди лише жменька сніжинок
    flakes.push({
      x: Math.random() * W,
      y: -8,
      r: 1 + Math.random() * 1.6,
      v: .8 + Math.random() * 1.1,
      ph: Math.random() * Math.PI * 2,
      sw: .3 + Math.random() * .5
    });
  }

  function snowline(x) {
    const c = Math.max(0, Math.min(COLS - 1, Math.floor(x / W * COLS)));
    return drifts[c];
  }

  let last = performance.now(), acc = 0, joked = false;
  function frame(now) {
    if (document.body && document.body.classList.contains('sand')) {   // у пустелі снігу не буває
      cv.style.display = 'none'; requestAnimationFrame(frame); return;
    }
    cv.style.display = '';
    const dt = Math.min(50, now - last); last = now;

    /* плавно доганяємо цільову висоту замету */
    const tgt = targetDrift();
    for (let i = 0; i < COLS; i++) {
      const want = Math.min(H, tgt * bumpy[i]);
      if (drifts[i] < want) drifts[i] = Math.min(want, drifts[i] + dt * .02);
    }

    /* рідкісні сніжинки — одна приблизно на півтори секунди */
    acc += dt;
    if (acc > 1500) { acc = 0; spawn(); }

    ctx.clearRect(0, 0, W, H);

    const maxDrift = Math.max.apply(null, drifts);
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
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < COLS; i += 3) {
        const y = H - drifts[i];
        if (drifts[i] > 6 && drifts[i] < H - 30) {
          ctx.beginPath();
          ctx.arc(i * cw + 6, y + 4 + (i % 5), 1.1, 0, 7);
          ctx.fill();
        }
      }
    }

    /* жарт, коли екран замело повністю */
    if (tgt >= H && !joked) {
      joked = true;
      const fs = Math.max(15, Math.round(W / 24));
      ctx.font = 'bold ' + fs + 'px system-ui,sans-serif';
      ctx.textAlign = 'center';
      const cx = W / 2, cy = H * .32;
      const lines = [
        '❄️ Тебе замело! ❄️',
        'Надворі снігу немає, а в нас — є!',
        'Закрий і відкрий застосунок — і сніг розтане 🙂'
      ];
      ctx.fillStyle = 'rgba(30,45,70,.92)';
      lines.forEach((t, k) => ctx.fillText(t, cx, cy + k * (fs * 1.7)));
    }

    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.ph += dt / 900;
      f.x += Math.sin(f.ph) * f.sw * dt / 16;
      f.y += f.v * dt / 16;
      if (f.y >= H - snowline(f.x) - f.r) { flakes.splice(i, 1); continue; }
      if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window._snowClear = () => { drifts = drifts.map(() => 0); flakes.length = 0; };
})();
