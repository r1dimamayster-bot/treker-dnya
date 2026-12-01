# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

old = '''    } else {
      const url = location.origin + location.pathname;
      const blob = new Blob(['[InternetShortcut]\\nURL=' + url + '\\nIconFile=' + url.replace(/app\\.html$/, '') + 'icon-192.png\\nIconIndex=0'], { type: 'text/plain' });
      const a2 = document.createElement('a');
      a2.download = 'Трекер дня.url';
      a2.href = URL.createObjectURL(blob);
      a2.click();
      if (typeof gToast === 'function') gToast('🖥', 'Ярлик завантажено', 'перетягни файл «Трекер дня.url» з Завантажень на робочий стіл');
    }'''
new = '''    } else {
      // рідне встановлення недоступне: апка ВЖЕ встановлена або браузер не дав подію.
      // замість битого .url-файла показуємо зрозумілі варіанти
      const m = document.getElementById('modal');
      m.classList.remove('wide', 'accwide');
      m.innerHTML = '<h3>🖥 Трекер як застосунок</h3>' +
        '<div style="line-height:1.7;font-size:14px">' +
        '<p>Схоже, застосунок <b>вже встановлений</b> на цьому пристрої — перевір:</p>' +
        '<ol style="padding-left:20px;margin:10px 0">' +
        '<li>Подивись у <b>правий край адресного рядка</b> — кнопка «Відкрити в додатку» запускає апку у власному вікні</li>' +
        '<li>Ярлик «Трекер дня» шукай у <b>меню Пуск</b> або на робочому столі</li>' +
        '</ol>' +
        '<p>Якщо його там нема — встанови через браузер:</p>' +
        '<ol style="padding-left:20px;margin:10px 0">' +
        '<li><b>Chrome:</b> іконка монітора в адресному рядку або меню ⋮ → «Установити сторінку як застосунок…»</li>' +
        '<li><b>Edge:</b> меню ⋯ → «Програми» → «Інсталювати цей сайт як програму»</li>' +
        '</ol>' +
        '<p class="muted" style="font-size:12px">Застосунок відкривається без браузерного рядка, оновлюється автоматично і працює офлайн.</p></div>' +
        '<div class="modal-actions"><button class="btn lime" data-action="close-modal">Зрозуміло</button></div>';
      document.getElementById('modalBackdrop').hidden = false;
    }'''
assert s.count(old) == 1, 'install count %d' % s.count(old)
s = s.replace(old, new)
io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')
