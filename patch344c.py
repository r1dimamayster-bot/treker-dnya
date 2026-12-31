# -*- coding: utf-8 -*-
"""v344 пакет 3: картка прогресу — фон користувача, більше звання, середній %; середній % у Герої"""
import io

def rd(p):
    with io.open(p, encoding='utf-8') as f: return f.read()
def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(s)

log = []
s = rd('app.js')

# ---------- 1. accSharePng: фон користувача + темна пелена ----------
old_bg = """  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1920;
  const x = cv.getContext('2d');
  // фон
  const g = x.createLinearGradient(0, 0, 1080, 1920);
  g.addColorStop(0, '#3c4a38'); g.addColorStop(.5, '#232b20'); g.addColorStop(1, '#151b13');
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  const rg = x.createRadialGradient(540, 640, 60, 540, 640, 800);
  rg.addColorStop(0, 'rgba(213,242,78,.22)'); rg.addColorStop(1, 'rgba(213,242,78,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 1080, 1920);"""
new_bg = """  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1920;
  const x = cv.getContext('2d');
  // фон: власне фото користувача (як у застосунку), поверх — темна пелена для читабельності
  let bgImg = null;
  if (p.bg) {
    try {
      const src = p.bg.startsWith('data:') || p.bg.startsWith('http') ? p.bg : p.bg;
      bgImg = await new Promise(res => {
        const im = new Image();
        im.onload = () => res(im); im.onerror = () => res(null);
        im.src = src;
        setTimeout(() => res(null), 4000);
      });
    } catch (e) { bgImg = null; }
  }
  if (bgImg) {
    const sc = Math.max(1080 / bgImg.width, 1920 / bgImg.height);
    x.drawImage(bgImg, (1080 - bgImg.width * sc) / 2, (1920 - bgImg.height * sc) / 2, bgImg.width * sc, bgImg.height * sc);
    const dim = x.createLinearGradient(0, 0, 0, 1920);
    dim.addColorStop(0, 'rgba(12,16,10,.72)'); dim.addColorStop(.5, 'rgba(12,16,10,.8)'); dim.addColorStop(1, 'rgba(12,16,10,.88)');
    x.fillStyle = dim; x.fillRect(0, 0, 1080, 1920);
  } else {
    const g = x.createLinearGradient(0, 0, 1080, 1920);
    g.addColorStop(0, '#3c4a38'); g.addColorStop(.5, '#232b20'); g.addColorStop(1, '#151b13');
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  }
  const rg = x.createRadialGradient(540, 640, 60, 540, 640, 800);
  rg.addColorStop(0, 'rgba(213,242,78,.22)'); rg.addColorStop(1, 'rgba(213,242,78,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 1080, 1920);"""
assert old_bg in s, 'share bg block not found'
s = s.replace(old_bg, new_bg)
log.append('share: user bg + veil')

# ---------- 2. більший текст звання + вирівнювання ----------
old_rk = """    x.fillStyle = rcol; x.font = '800 46px system-ui, sans-serif';
    x.fillText((typeof rankOf === 'function' ? rankOf(rk.idx) : '').toUpperCase(), svg ? 540 + 60 : 540, rankY);"""
new_rk = """    x.fillStyle = rcol; x.font = '800 68px system-ui, sans-serif';
    x.fillText((typeof rankOf === 'function' ? rankOf(rk.idx) : '').toUpperCase(), svg ? 540 + 60 : 540, rankY + 12);"""
assert old_rk in s, 'rank font block not found'
s = s.replace(old_rk, new_rk)
# інсигнію теж трохи опустити, щоб лягала по центру нового розміру
old_ins = "        x.drawImage(im, 540 - 46 - 150, rankY - 62, 92, 126);"
new_ins = "        x.drawImage(im, 540 - 46 - 170, rankY - 56, 92, 126);"
assert old_ins in s
s = s.replace(old_ins, new_ins)
log.append('share: bigger rank')

# ---------- 3. широка планка «середній відсоток» над статистичними плитками ----------
old_stats = """  // статистика — 2×2
  const stats = [[n, 'днів історії'], [done, 'завдань виконано'], [si.n, 'днів серії ≥80%'], [sd.achN, 'нагород']];"""
new_stats = """  // середній відсоток усіх днів — ключова метрика (майбутній рейтинг будуватиметься на ній)
  const cg = (typeof computeGame === 'function') ? computeGame() : {};
  const avgP = cg.avgPct || 0;
  x.fillStyle = 'rgba(213,242,78,.12)';
  x.beginPath(); x.roundRect(140, 1150, 800, 74, 22); x.fill();
  x.fillStyle = '#d5f24e'; x.font = '800 40px system-ui, sans-serif';
  x.fillText('СЕРЕДНІЙ РЕЗУЛЬТАТ: ' + avgP + '%', 540, 1200);
  // статистика — 2×2
  const stats = [[n, 'днів історії'], [done, 'завдань виконано'], [si.n, 'днів серії ≥80%'], [sd.achN, 'нагород']];"""
assert old_stats in s, 'stats block not found'
s = s.replace(old_stats, new_stats)
# зсунути плитки трохи нижче (було 1240)
old_pos = "    const bx = 170 + (i % 2) * 380, by = 1240 + Math.floor(i / 2) * 220;"
new_pos = "    const bx = 170 + (i % 2) * 380, by = 1270 + Math.floor(i / 2) * 210;"
assert old_pos in s
s = s.replace(old_pos, new_pos)
log.append('share: avg pct bar')

# ---------- 4. міні-картка у профілі: теж середній % ----------
old_mini = """      <div class="shc-stats">
        <div><b>${n}</b><span>днів</span></div>
        <div><b>${done}</b><span>завдань</span></div>
        <div><b>${si.n}</b><span>серія</span></div>
        <div><b>${sd.achN}</b><span>нагород</span></div>
      </div>"""
new_mini = """      <div class="shc-avg">середній результат: <b>${(typeof computeGame === 'function' ? computeGame().avgPct : 0)}%</b></div>
      <div class="shc-stats">
        <div><b>${n}</b><span>днів</span></div>
        <div><b>${done}</b><span>завдань</span></div>
        <div><b>${si.n}</b><span>серія</span></div>
        <div><b>${sd.achN}</b><span>нагород</span></div>
      </div>"""
assert old_mini in s, 'mini card stats not found'
s = s.replace(old_mini, new_mini)
log.append('share: mini card avg pct')

wr('app.js', s)

# ---------- 5. hero: середній % поруч із серією ----------
g = rd('game.js')
old_hs = """        <div class="g-hero-stats">
          <div class="g-streak" title="Серія днів ≥80%">🔥<b>${streakDays()}</b><span>дн.</span></div>
        </div>"""
new_hs = """        <div class="g-hero-stats">
          <div class="g-streak" title="Серія днів ≥80%">🔥<b>${streakDays()}</b><span>дн.</span></div>
          <div class="g-streak g-avgp" title="Середній відсоток виконання за всі дні — основа майбутнього рейтингу">Ø<b>${g.avgPct || 0}</b><span>%</span></div>
        </div>"""
assert old_hs in g, 'hero stats not found'
g = g.replace(old_hs, new_hs)
wr('game.js', g)
log.append('hero: avg pct tile')

# ---------- 6. css для shc-avg ----------
c = rd('styles.css')
c += """

/* ---------- v344: середній % у міні-картці ---------- */
.shc-avg { font-size: 12px; color: rgba(255,255,255,.85); margin: 2px 0 8px; }
.shc-avg b { color: #d5f24e; font-size: 14px; }
"""
wr('styles.css', c)
log.append('css: shc-avg')

print('\n'.join(log))
