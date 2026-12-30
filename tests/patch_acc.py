# Переписує openAccEdit у зручний одноколонковий екран налаштувань.
from pathlib import Path

p = Path('app.js')
s = p.read_text(encoding='utf-8')

start = s.index('function openAccEdit() {')
end = s.index('/* ---------------- графік окремого завдання за весь час ---------------- */')

new_fn = '''function openAccEdit() {
  const p = ACC.accounts[ACC.current]?.profile || {};
  const n = Object.keys(S.log || {}).length;
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  m.classList.add('wide', 'accwide');
  const si = (typeof streakInfo === 'function') ? streakInfo() : { n: streakDays() };
  const rk = (typeof rankInfo === 'function') ? rankInfo() : null;
  const rcol = rk && typeof rankColor === 'function' ? rankColor(rk.idx) : '#a9c83a';
  const done = Object.values(S.log || {}).reduce((a, d) =>
    a + Object.values(d.tasks || {}).filter(e => e.done).length, 0);
  const sd = accShareData();
  const meta = [p.bday ? 'нар. ' + p.bday.split('-').reverse().join('.') + accAge(p.bday) : '',
    n ? '· ' + n + ' дн. історії' : ''].filter(Boolean).join(' ');
  const cloud = cloudOn();
  const row = (id, ico, title, tag, body) => `<div class="acc-block">
      <div class="acc-bh acc-coll-h" data-action="acc-coll" data-t="${id}">${ico} ${title}${tag ? `<i class="acc-tag${tag[1] ? ' on' : ''}">${tag[0]}</i>` : ''}<span class="acc-coll-ico">▸</span></div>
      <div id="${id}" hidden>${body}</div>
    </div>`;
  m.innerHTML = `<h3>Профіль</h3>
   <div class="acc-body">
    <div class="acc-hero2">
      <button class="acc-ph2" data-action="acc-photo-set" title="змінити фото профілю">${p.photo ? `<img src="${p.photo}">` : '🧍'}<i class="acc-ph2-edit">✎</i></button>
      <input type="file" id="accEditPhotoFile" accept="image/*" hidden>
      <div class="acc-hero-mid">
        <b>${esc(p.name || 'Мій акаунт')} <button class="acc-editname" data-action="acc-rename" title="перейменувати">✎</button></b>
        <span>${esc(meta) || 'особистий профіль'}</span>
        <div class="acc-rankrow">${rk ? `<span class="acc-ins">${accInsigniaSvg(rk.idx, 18, 25)}</span><em style="color:${rcol}">${rankOf(rk.idx)}</em>` : ''}${sd.lv ? `<i>· рівень ${sd.lv}</i>` : ''}</div>
      </div>
    </div>
    <div class="acc-stats">
      <div class="acc-stat"><b>${n}</b><span>днів історії</span></div>
      <div class="acc-stat"><b>${done}</b><span>виконано</span></div>
      <div class="acc-stat"><b>${si.n}</b><span>серія ≥80%</span></div>
      <div class="acc-stat"><b>${sd.achN}</b><span>нагород</span></div>
    </div>

    <div class="acc-group">Синхронізація та захист</div>
    ${row('accCloudBody', '☁', 'Хмарна синхронізація', cloud ? [esc(supaUser.email || 'увімкнено'), 1] : ['лише локально', 0],
      cloud
        ? `<div class="acc-cloud"><span class="acc-cloud-em">☁ ${esc(supaUser.email || 'Google-акаунт')}</span>
            ${typeof cloudIsDown === 'function' && cloudIsDown()
              ? '<span class="cloud-warn">⚠ хмара тимчасово недоступна — дані безпечно лишаються на цьому пристрої</span>'
              : '<span class="muted">прогрес синхронізується між пристроями</span>'}
            <button class="btn ghost sm" data-action="cloud-out">вийти з Google</button></div>`
        : `<div class="acc-cloud"><span class="muted">Дані лише на цьому пристрої. Увійди — і прогрес синхронізується між телефоном і комп'ютером.</span>
            <button class="btn sm" data-action="cloud-in">🔵 Увійти через Google</button></div>`)}
    ${row('accPwBody', '🔒', 'Пароль профілю', p.pw ? ['увімкнено', 1] : ['без пароля', 0],
      `${p.pw
        ? `<div class="f-row"><label>Поточний пароль</label>
            <input type="password" id="accCurPw" class="acc-in" placeholder="поточний пароль" autocomplete="current-password"></div>`
        : `<div class="muted" style="margin:2px 0 10px">Акаунт відкривається без запиту — можеш встановити пароль нижче.</div>`}
      <div class="f-row"><label>Новий пароль</label>
        <input type="password" id="accNewPw" class="acc-in" placeholder="Щонайменше 12 символів" autocomplete="new-password"></div>
      <div class="f-row"><label for="accRepeatPw">Повтори пароль</label>
        <input type="password" id="accRepeatPw" class="acc-in" autocomplete="new-password"></div>
      <p class="muted">Пароль блокує відкриття профілю, але не шифрує дані чи резервні копії. Не використовуй пароль Google.</p>
      <div class="acc-err" id="accEditErr" hidden></div>
      <div class="acc-pw-row">
        ${p.pw ? '<button class="btn ghost danger-t" data-action="acc-pw-del">Видалити пароль</button>' : ''}
        <button class="btn" data-action="acc-pw-save">Зберегти пароль</button>
      </div>`)}

    <div class="acc-group">Оформлення</div>
    ${row('accBgBody', '🖼', 'Фон верхньої панелі', p.bg ? ['увімкнено', 1] : '',
      `<div class="acc-mng">
        <button class="btn ghost sm" data-action="acc-bgpick">📷 ${p.bg ? 'Змінити фото' : 'Завантажити фото'}</button>
        ${p.bg ? '<button class="btn ghost sm" data-action="acc-bgdel">🗑 Прибрати</button>' : ''}
      </div>
      ${p.bg
        ? `<div class="f-row" style="margin-top:8px"><label>Видимість фото: <b id="bgOpV">${p.bgOp == null ? 45 : p.bgOp}%</b></label>
            <input type="range" class="f-range" min="10" max="90" step="5" value="${p.bgOp == null ? 45 : p.bgOp}" oninput="bgOpLive(this)"></div>
          <div class="bg-crop" id="bgCrop"><div class="bg-crop-img" id="bgCropImg"></div><div class="bg-crop-ov"></div><div class="bg-crop-tag">✥ тягни фото — так воно ляже в панель</div></div>`
        : '<div class="muted" style="font-size:11.5px;margin-top:6px">своя фотографія фоном верхньої панелі трекера</div>'}`)}
    <div class="acc-block">
      <div class="acc-bh">🎨 Тема</div>
      <div class="acc-mng" style="margin-top:8px">
        ${[['light','🌿 Світла'],['dark','🌙 Темна'],['sand','🏜 Пісочна']].map(([k, l]) =>
          `<button class="btn ghost sm${(S.game.theme || 'light') === k ? ' acc-theme-on' : ''}" data-action="acc-theme" data-v="${k}">${l}</button>`).join('')}
      </div>
    </div>

    <div class="acc-group">Дії</div>
    <div class="acc-grid">
      <button class="acc-act" data-action="acc-share"><i>📤</i><span>Поділитись прогресом</span></button>
      <button class="acc-act" data-action="acc-export"><i>💾</i><span>Резервна копія</span></button>
      <button class="acc-act" data-action="acc-list"><i>👥</i><span>Перемкнути профіль</span></button>
      <button class="acc-act" data-action="bonus-code"><i>🎁</i><span>Бонус-код</span></button>
      <button class="acc-act" data-action="tour-again"><i>🎓</i><span>Навчання ще раз</span></button>
      <button class="acc-act" data-action="acc-rate-open"><i>💬</i><span>Залишити відгук</span></button>
    </div>

    <div class="acc-share-card shc" style="${accBgStyle(p)}">
      ${p.bg ? '' : '<div class="shc-glow"></div>'}
      <div class="shc-ph"${p.bg ? ' style="border-color:rgba(255,255,255,.55)"' : ''}>${p.photo ? `<img src="${p.photo}">` : '🧍'}</div>
      <b class="shc-name">${esc(p.name || 'Мій акаунт')}</b>
      <div class="shc-rankrow">
        ${rk ? `<span class="shc-ins">${accInsigniaSvg(rk.idx, 24, 33)}</span>` : ''}
        <span class="shc-rank" style="color:${rcol}">${rk && typeof rankOf === 'function' ? rankOf(rk.idx) : ''}</span>
        ${sd.lv ? `<span class="shc-lv">рівень ${sd.lv}</span>` : ''}
      </div>
      <div class="shc-stats">
        <div><b>${n}</b><span>днів</span></div>
        <div><b>${done}</b><span>завдань</span></div>
        <div><b>${si.n}</b><span>серія</span></div>
        <div><b>${sd.achN}</b><span>нагород</span></div>
      </div>
      <div class="shc-foot">🌱 Трекер дня</div>
    </div>

    <div class="acc-group acc-danger-h">Небезпечна зона</div>
    <div class="acc-mng acc-danger">
      <button class="btn ghost sm" data-action="acc-exit-site">🚪 Вийти на сайт</button>
      <button class="btn ghost danger-t sm" data-action="new-game" title="скинути весь прогрес — про завдання спитає окремо">↻ Нова гра</button>
      <button class="btn ghost danger-t sm" data-action="acc-delme" title="видалити цей акаунт з усіма даними назавжди">🗑 Видалити акаунт</button>
    </div>
    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Закрити</button>
    </div>
   </div>`;
  document.getElementById('modalBackdrop').hidden = false;
  document.getElementById('accEditPhotoFile').onchange = e => {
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
  };
}

'''
s = s[:start] + new_fn + s[end:]
p.write_text(s, encoding='utf-8')
print('openAccEdit rewritten')
