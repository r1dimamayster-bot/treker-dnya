# -*- coding: utf-8 -*-
"""v346: великий пакет за скринами користувача"""
import io, re

def rd(p):
    with io.open(p, encoding='utf-8') as f: return f.read()
def wr(p, s):
    with io.open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(s)

log = []

# ============ game.js ============
g = rd('game.js')

# ---------- 1. фото героя — стиснення через кроппер (було сире base64 → переповнення сховища!) ----------
old_ph = """  if (e.target.id === 'gPhotoFile' && e.target.files[0]) {
    const f = e.target.files[0];
    const r = new FileReader();
    r.onload = async () => {
      const dataUrl = r.result, b64 = dataUrl.split(',')[1];
      let att = null;
      if (hasPy()) { try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {} }
      const old = G().photo;
      if (old?.startsWith('attachments/') && hasPy() && att) {
        try { window.pywebview.api.del_attach(old.split('/').pop()); } catch {}
      }
      G().photo = att ? 'attachments/' + att.file : dataUrl;
      syncAccProfile(); save(); render();
      gToast('📷', 'Фото героя оновлено', 'Виглядаєш на всі 100!');
    };
    r.readAsDataURL(f);
    e.target.value = '';
  }"""
new_ph = """  if (e.target.id === 'gPhotoFile' && e.target.files[0]) {
    const f = e.target.files[0];
    e.target.value = '';
    (async () => {
      // ОБОВ'ЯЗКОВО стискаємо через кроппер: сире base64 фото з телефона (3-8 МБ)
      // миттєво переповнює квоту сховища — звідси помилка «не вдалося зберегти зміни»
      const dataUrl = (typeof openAvatarCropper === 'function') ? await openAvatarCropper(f) : null;
      if (!dataUrl) return;
      const b64 = dataUrl.split(',')[1];
      let att = null;
      if (hasPy()) { try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {} }
      const old = G().photo;
      if (old?.startsWith('attachments/') && hasPy() && att) {
        try { window.pywebview.api.del_attach(old.split('/').pop()); } catch {}
      }
      G().photo = att ? 'attachments/' + att.file : dataUrl;
      syncAccProfile(); save(); render();
      gToast('📷', 'Фото героя оновлено', 'Виглядаєш на всі 100!');
    })();
  }"""
assert old_ph in g, 'gPhoto handler not found'
g = g.replace(old_ph, new_ph)
log.append('photo: compressed via cropper (quota fix)')

# ---------- 2. ранг: поточний місяць рахується пропорційно минулій частині ----------
old_pot = """    cur = monthScore(y, cm);
    const pot = cur >= 150 ? 3 : cur >= 130 ? 2 : cur >= 90 ? 1.5 : cur >= 50 ? 1 : cur / 50;  // незакритий — частково
    idx = Math.min(56, Math.floor(me + pot));"""
new_pot = """    cur = monthScore(y, cm);
    const pot0 = cur >= 150 ? 3 : cur >= 130 ? 2 : cur >= 90 ? 1.5 : cur >= 50 ? 1 : cur / 50;  // незакритий — частково
    // звання — це місяці служби: незакритий місяць дає лише пропорційну частину,
    // інакше новачок із кількома ідеальними днями миттєво стрибав у сержанти
    const dim = new Date(y, cm + 1, 0).getDate();
    const elapsedFrac = Math.min(1, new Date().getDate() / dim);
    const pot = pot0 * elapsedFrac;
    idx = Math.min(56, Math.floor(me + pot));"""
assert old_pot in g, 'pot block not found'
g = g.replace(old_pot, new_pot)
log.append('rank: month scaled by elapsed fraction')

wr('game.js', g)

# ============ app.js ============
s = rd('app.js')

# ---------- 3. реєстрація: прибрати «(не обов'язково)» + секції ----------
s = s.replace('<label>Область (не обов\'язково)</label>', '<label>Область</label>')
s = s.replace('<label>Місто (не обов\'язково)</label>', '<label>Місто</label>')
log.append('registration: labels cleaned')

# ---------- 4. «Шлях до звання»: автоскрол до поточної позиції ----------
old_scr = """  const rkBox = m.querySelector('.rk-scroll');
  rkBox.addEventListener('wheel', e => {                    // колесо миші гортaє роки вліво/вправо
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { rkBox.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });"""
new_scr = """  const rkBox = m.querySelector('.rk-scroll');
  rkBox.addEventListener('wheel', e => {                    // колесо миші гортaє роки вліво/вправо
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { rkBox.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  setTimeout(() => { rkBox.scrollLeft = rkBox.scrollWidth; }, 30);   // одразу показуємо поточну позицію, а не січень"""
assert old_scr in s, 'rk-scroll not found'
s = s.replace(old_scr, new_scr)
log.append('rank path: auto-scroll to current')

wr('app.js', s)

# ============ snow.js — вимкнено за замовчуванням (opt-in) ============
sn = rd('snow.js')
old_off = "  if (localStorage.getItem('tdSnowOff') === '1') return;"
new_off = "  if (localStorage.getItem('tdSnowOn') !== '1') return;   // сніг — лише коли користувач сам увімкнув"
assert old_off in sn
sn = sn.replace(old_off, new_off)
wr('snow.js', sn)
log.append('snow: opt-in')

# snow-toggle у профілі — інвертуємо логіку
s = rd('app.js')
old_t = """        <button class="btn ghost sm${localStorage.getItem('tdSnowOff') === '1' ? '' : ' acc-theme-on'}" data-action="snow-toggle">${localStorage.getItem('tdSnowOff') === '1' ? 'вимкнено' : 'увімкнено ✓'}</button>"""
new_t = """        <button class="btn ghost sm${localStorage.getItem('tdSnowOn') === '1' ? ' acc-theme-on' : ''}" data-action="snow-toggle">${localStorage.getItem('tdSnowOn') === '1' ? 'увімкнено ✓' : 'вимкнено'}</button>"""
assert old_t in s, 'snow toggle btn not found'
s = s.replace(old_t, new_t)
wr('app.js', s)
log.append('snow: toggle inverted')

# шукаємо обробник snow-toggle
s2 = rd('app.js')
import re as _re
m = _re.search(r"a === 'snow-toggle'[^}]+}", s2)
if m:
    print('HANDLER:', m.group(0)[:300])
else:
    print('HANDLER NOT FOUND')

print('\n'.join(log))
