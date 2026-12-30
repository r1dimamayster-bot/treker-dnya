import io, os
os.chdir('/mnt/f/1127/treker-dnya')
s = io.open('app.js', encoding='utf-8').read()
BS = chr(92)

# ============ 1. утиліти зображень — вставляємо перед секцією утиліт ============
anchor = '/* ================= утиліти ================= */'
assert anchor in s
utils = '''/* ================= зображення: стиснення + кадрування =================
   фото з телефона важить 3-13 МБ — сирий base64 одразу вбиває квоту localStorage,
   тому ВСІ зображення проходять через canvas-стиснення перед збереженням */
function imgFromFile(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img decode')); };
    img.src = url;
  });
}
function imgFromURL(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('img decode'));
    img.src = src;
  });
}
/* aspect-preserve ресайз у JPEG dataURL; якщо вже менше maxDim — все одно перепаковує в jpeg */
function imgToJpeg(img, maxDim, q) {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
  cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', q == null ? 0.82 : q);
}
async function imgCompressFile(file, maxDim, q) {
  return imgToJpeg(await imgFromFile(file), maxDim, q);
}

/* кроппер аватарки: квадратний вьюпорт, панорама pointer-жестом, масштаб слайдером.
   повертає Promise<dataURL|null> — null якщо скасовано чи файл не читається */
function openAvatarCropper(file) {
  return new Promise(async res => {
    let img;
    try { img = await imgFromFile(file); }
    catch { res(null); return; }
    const ov = document.createElement('div');
    ov.className = 'crop-ov';
    ov.innerHTML = `<div class="crop-box" role="dialog" aria-label="Кадрування фото">
      <h3>Кадрування фото</h3>
      <div class="crop-vp"><img draggable="false" alt=""><div class="crop-lines"><i></i><i></i><i></i><i></i></div></div>
      <div class="crop-zoom"><b>−</b><input type="range" min="0" max="100" value="0" aria-label="Масштаб"><b>+</b></div>
      <div class="muted" style="font-size:11.5px;text-align:center">тягни фото та масштабуй — так виглядатиме аватарка</div>
      <div class="modal-actions"><button class="btn ghost" data-x="0">Скасувати</button><button class="btn lime" data-x="1">✓ Готово</button></div>
    </div>`;
    document.body.appendChild(ov);
    const vp = ov.querySelector('.crop-vp'), im = ov.querySelector('img'), zr = ov.querySelector('input');
    const iw = img.naturalWidth, ih = img.naturalHeight;
    im.src = img.src;
    let zoom = 1, cx = iw / 2, cy = ih / 2;
    const VP = () => vp.clientWidth || 280;
    const fit = () => Math.max(VP() / iw, VP() / ih);
    const clamp = () => {
      const s = fit() * zoom, hw = VP() / (2 * s), hh = VP() / (2 * s);
      cx = iw * s > VP() ? Math.min(Math.max(cx, hw), iw - hw) : iw / 2;
      cy = ih * s > VP() ? Math.min(Math.max(cy, hh), ih - hh) : ih / 2;
    };
    const apply = () => {
      clamp();
      const s = fit() * zoom;
      im.style.width = (iw * s) + 'px';
      im.style.left = (VP() / 2 - cx * s) + 'px';
      im.style.top = (VP() / 2 - cy * s) + 'px';
    };
    apply();
    zr.oninput = () => { zoom = 1 + (zr.value / 100) * 3; apply(); };
    let drag = null;
    vp.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, cx, cy };
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', e => {
      if (!drag) return;
      const s = fit() * zoom;
      cx = drag.cx - (e.clientX - drag.x) / s;
      cy = drag.cy - (e.clientY - drag.y) / s;
      apply();
    });
    vp.addEventListener('pointerup', () => { drag = null; });
    vp.addEventListener('pointercancel', () => { drag = null; });
    const done = ok => {
      ov.remove();
      if (!ok) { res(null); return; }
      const s = fit() * zoom, hw = VP() / (2 * s), hh = VP() / (2 * s);
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      cv.getContext('2d').drawImage(img, cx - hw, cy - hh, hw * 2, hh * 2, 0, 0, 256, 256);
      res(cv.toDataURL('image/jpeg', 0.85));
    };
    ov.querySelector('[data-x="1"]').onclick = () => done(true);
    ov.querySelector('[data-x="0"]').onclick = () => done(false);
    ov.addEventListener('click', e => { if (e.target === ov) done(false); });
  });
}

/* міграція-пронос: старі фото/фони збережені сирими base64 і роздувають сховище
   понад квоту — стискаємо їх на місці при старті, інакше save() падає постійно */
async function migratePhotos() {
  if (typeof ACC === 'undefined' || !ACC.accounts) return;
  let dirty = false;
  for (const id of Object.keys(ACC.accounts)) {
    const p = ACC.accounts[id] && ACC.accounts[id].profile;
    if (!p) continue;
    try {
      if (p.photo && p.photo.startsWith('data:image') && p.photo.length > 120000) {
        p.photo = imgToJpeg(await imgFromURL(p.photo), 512, 0.82);
        dirty = true;
      }
      if (p.bg && p.bg.startsWith('data:image') && p.bg.length > 700000) {
        p.bg = imgToJpeg(await imgFromURL(p.bg), 1600, 0.8);
        dirty = true;
      }
    } catch (e) { /* пошкоджене фото — не блокуємо запуск */ }
  }
  if (dirty && typeof persistAcc === 'function') persistAcc(ACC);
}

/* ================= утиліти ================= */'''
s = s.replace(anchor, utils, 1)

# ============ 2. аватарка редагування профілю — через кроппер ============
old = """  document.getElementById('accEditPhotoFile').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const prof = ACC.accounts[ACC.current]?.profile;
      if (!prof) return;
      prof.photo = r.result;
      if (typeof G === 'function') G().photo = r.result;
      persistAcc();
      openAccEdit();
      render();
    };
    r.readAsDataURL(f);
  };"""
new = """  document.getElementById('accEditPhotoFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const photo = await openAvatarCropper(f);
    if (!photo) return;
    const prof = ACC.accounts[ACC.current]?.profile;
    if (!prof) return;
    prof.photo = photo;
    if (typeof G === 'function') G().photo = photo;
    persistAcc();
    openAccEdit();
    render();
  };"""
assert old in s, 'edit avatar'
s = s.replace(old, new)

# ============ 3. аватарка створення акаунта — через кроппер ============
old = """  document.getElementById('accPhotoFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { accNewPhoto = r.result; document.getElementById('accPhotoPrev').innerHTML = `<img src="${accNewPhoto}">`; };
    r.readAsDataURL(f);
  };"""
new = """  document.getElementById('accPhotoFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const photo = await openAvatarCropper(f);
    if (!photo) return;
    accNewPhoto = photo;
    document.getElementById('accPhotoPrev').innerHTML = `<img src="${accNewPhoto}">`;
  };"""
assert old in s, 'create avatar'
s = s.replace(old, new)

# ============ 4. фото мрії — стиснення ============
old = """    const r = new FileReader();
    r.onload = async () => {
      const dataUrl = r.result, b64 = dataUrl.split(',')[1];
      let att = null;
      if (hasPy()) { try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {} }
      d.photo = att ? 'attachments/' + att.file : dataUrl;
      save(); render();
    };
    r.readAsDataURL(f);
    e.target.value = '';"""
new = """    let dataUrl;
    try { dataUrl = await imgCompressFile(f, 1280, 0.82); }
    catch { e.target.value = ''; return; }
    const b64 = dataUrl.split(',')[1];
    let att = null;
    if (hasPy()) { try { att = await window.pywebview.api.save_attach(f.name, b64); } catch {} }
    d.photo = att ? 'attachments/' + att.file : dataUrl;
    save(); render();
    e.target.value = '';"""
assert old in s, 'dream photo'
s = s.replace(old, new)

# ============ 5. вкладення нотаток — стиснення зображень ============
old = """    for (const f of e.target.files) {
      const dataUrl = await new Promise(res => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.readAsDataURL(f);
      });
      const b64 = dataUrl.split(',')[1];"""
new = """    for (const f of e.target.files) {
      let dataUrl;
      if ((f.type || '').startsWith('image/')) {
        try { dataUrl = await imgCompressFile(f, 1600, 0.82); } catch { continue; }
      } else {
        dataUrl = await new Promise(res => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.readAsDataURL(f);
        });
      }
      const b64 = dataUrl.split(',')[1];"""
assert old in s, 'notes attach'
s = s.replace(old, new)

# ============ 6. міграція при завантаженні — ПІСЛЯ loadStore (інакше ACC ще порожній) ============
old = "  lastSaved = raw || '';\n  appReady = true;"
new = "  lastSaved = raw || '';\n  try { await migratePhotos(); } catch {}   // пронос старих необтиснених фото, що блокували збереження\n  appReady = true;"
assert old in s, 'boot migration'
s = s.replace(old, new)

io.open('app.js', 'w', encoding='utf-8', newline='\n').write(s)
print('img fixes ok')
