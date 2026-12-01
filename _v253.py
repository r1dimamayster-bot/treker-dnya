# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/updates.js'
s = io.open(p, encoding='utf-8').read()

# 1) прибрати підписи з макета
old = """  const shot = (src, cap) =>
    `<figure class="uc-shot"><img src="${src}" alt="${cap}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;"""
new = """  const shot = (src, cap) =>
    `<img class="uc-shot" src="${src}" alt="${cap}" loading="lazy">`;"""
assert s.count(old) == 1
s = s.replace(old, new)

# 2) CSS: курсор-зум, прибрати figure-стилі, лайтбокс
old = """.uc-shot{margin:0}
.uc-shot img{width:100%;display:block;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.35);
  border:1px solid rgba(255,255,255,.12)}
.uc-shot figcaption{font-size:10.5px;color:#93a184;margin-top:4px;text-align:center}"""
new = """.uc-shot{width:100%;display:block;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.35);
  border:1px solid rgba(255,255,255,.12);cursor:zoom-in;transition:transform .18s}
.uc-shot:hover{transform:scale(1.02)}
.upd-zoom{position:fixed;inset:0;z-index:900;background:rgba(8,10,5,.88);backdrop-filter:blur(6px);
  display:none;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}
.upd-zoom.open{display:flex}
.upd-zoom img{max-width:min(1100px,94vw);max-height:88vh;border-radius:16px;
  box-shadow:0 30px 90px rgba(0,0,0,.7);animation:updIn .3s cubic-bezier(.2,1.1,.3,1)}"""
assert s.count(old) == 1
s = s.replace(old, new)

# 3) лайтбокс-логіка: клік по картинці вікна
old = """  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });"""
new = """  const zoom = document.createElement('div');
  zoom.className = 'upd-zoom';
  zoom.innerHTML = '<img alt="перегляд">';
  document.body.appendChild(zoom);
  zoom.addEventListener('click', () => zoom.classList.remove('open'));
  bd.addEventListener('click', e => {
    const img = e.target.closest('img.uc-shot');
    if (img) {
      zoom.querySelector('img').src = img.src;
      zoom.classList.add('open');
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (zoom.classList.contains('open')) zoom.classList.remove('open');
      else close();
    }
  });"""
assert s.count(old) == 1
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
