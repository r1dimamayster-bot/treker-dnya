# -*- coding: utf-8 -*-
import io
s = io.open('/mnt/d/treker-dnya/updates.js', encoding='utf-8').read()

old = """function bgCompareHTML() {
  const theme = (name, bg, fg) =>
    `<div class="uc-theme" style="background:${bg};color:${fg}"><b>Огляд дня</b><span>${name}</span></div>`;
  const photos = [6, 0, 5].map(n =>
    `<div class="uc-photo" style="background-image:url('updates/bg${n}.jpg')"><b>Огляд дня</b></div>`).join('');
  return `<div class="uc-cmp">
    <div class="uc-cap">😴 як було — три однакові теми</div>
    <div class="uc-row">
      ${theme('світла', 'linear-gradient(115deg,#e8ecdd,#cfd6bd)', '#3a4430')}
      ${theme('темна', 'linear-gradient(115deg,#46543f,#1d241c)', '#edf2e8')}
      ${theme('пісочна', 'linear-gradient(115deg,#8a6f4d,#4d3d28)', '#f5e9d2')}
    </div>
    <div class="uc-cap">🔥 як стало — твоє фото, твій настрій</div>
    <div class="uc-row">${photos}</div>
  </div>`;
}"""
new = """function bgCompareHTML() {
  const shot = (src, cap) =>
    `<figure class="uc-shot"><img src="${src}" alt="${cap}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
  return `<div class="uc-cmp">
    <div class="uc-cap">😴 як було — плоска однотонна панель</div>
    <div class="uc-row2">
      ${shot('updates/before1.jpg', 'темна тема')}
      ${shot('updates/before2.jpg', 'пісочна тема')}
    </div>
    <div class="uc-cap">🔥 як стало — фото заливає всю панель безшовно</div>
    <div class="uc-row3">
      ${shot('updates/after1.jpg', 'пасовисько')}
      ${shot('updates/after2.jpg', 'лучка')}
      ${shot('updates/after3.jpg', 'вітрильник')}
    </div>
  </div>`;
}"""
assert s.count(old) == 1, 'bgCompare not found'
s = s.replace(old, new)

old_css = """.uc-theme,.uc-photo{height:92px;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;
  font-size:11px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.uc-theme b,.uc-photo b{font-size:13px}
.uc-photo{background-size:cover;background-position:center;position:relative;color:#fff;
  text-shadow:0 1px 6px rgba(0,0,0,.7)}
.uc-photo::before{content:'';position:absolute;inset:0;border-radius:12px;background:linear-gradient(180deg,rgba(16,22,15,.25),rgba(16,22,15,.6))}
.uc-photo b{position:relative}
@media(max-width:560px){.uc-row{grid-template-columns:1fr 1fr}.uc-theme,.uc-photo{height:74px}}"""
new_css = """.uc-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.uc-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
.uc-shot{margin:0}
.uc-shot img{width:100%;display:block;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.35);
  border:1px solid rgba(255,255,255,.12)}
.uc-shot figcaption{font-size:10.5px;color:#93a184;margin-top:4px;text-align:center}
.uc-photo{background-size:cover;background-position:center;border-radius:12px;height:80px}
@media(max-width:560px){.uc-row2,.uc-row3{grid-template-columns:1fr}}"""
assert s.count(old_css) == 1, 'css not found'
s = s.replace(old_css, new_css)

io.open('/mnt/d/treker-dnya/updates.js', 'w', encoding='utf-8', newline='').write(s)
print('updates.js ok')
