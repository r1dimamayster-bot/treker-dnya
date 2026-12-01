# -*- coding: utf-8 -*-
import io

# 1) game.js — у Рекрута навмисно чистий погон, але користувачі читають це як баг — мінімальна мітка
pg = '/mnt/d/treker-dnya/game.js'
g = io.open(pg, encoding='utf-8').read()
old = "if (idx === 0) return '';                                        // Рекрут — чистий погон"
new = "if (idx === 0) return `<rect x=\"23\" y=\"80\" width=\"24\" height=\"5\" rx=\"2.5\" fill=\"${col}\" opacity=\".6\"/>`;  // Рекрут — тонка смужка, щоб погон не виглядав пустим"
assert g.count(old) == 1, 'ins count %d' % g.count(old)
g = g.replace(old, new)
io.open(pg, 'w', encoding='utf-8', newline='').write(g)
print('game ok')

# 2) styles.css — текст hero не вилазить, контейнер стриманий
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v237: текст hero не вилазить за межі ---------- */
.hero{overflow:hidden}
.hero-sub{overflow-wrap:break-word;max-width:100%}
.hero-main{min-width:0}
body{overflow-x:hidden}
@media(max-width:760px){
  .top-row{max-width:100%}
  .hero-sub{font-size:11.5px;line-height:1.35}
}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
