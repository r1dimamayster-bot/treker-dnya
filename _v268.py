# -*- coding: utf-8 -*-
import io

# ---- game.js: легенди під графіками → компактна ⓘ що розкривається натисканням (details/summary — без JS)
p = '/mnt/d/treker-dnya/game.js'
s = io.open(p, encoding='utf-8').read()

old = """    <div class="g-spark-foot"><span>висота = % дня · середнє ${g.avgPct}%</span>
      <span class="g-lg"><i style="background:#a9c83a"></i>≥80 <i style="background:#d5b24e"></i>55+ <i style="background:#e8963c"></i>35+ <i style="background:#c05746"></i>&lt;35 <i></i>без завдань</span></div>"""
new = """    <div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота стовпчика = % дня · середнє <b>${g.avgPct}%</b><br>
      <i style="background:#a9c83a"></i>≥80 зелений &nbsp;<i style="background:#d5b24e"></i>55+ жовтий &nbsp;<i style="background:#e8963c"></i>35+ оранжевий &nbsp;<i style="background:#c05746"></i>&lt;35 червоний &nbsp;<i></i>без завдань</div></details></div>"""
assert s.count(old) == 1, 'prod legend not found'
s = s.replace(old, new)

old = """    <div class="g-spark-foot"><span class="g-lg"><i style="background:#a9c83a"></i>≥80 пік <i style="background:#d5b24e"></i>55+ стабільна <i style="background:#e8963c"></i>35+ просідає <i style="background:#c05746"></i>&lt;35 відновлення <i></i>без даних</span>
      <span>висота = середній % за 3 дні</span></div>"""
new = """    <div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота = середній % за 3 дні<br>
      <i style="background:#a9c83a"></i>≥80 пік &nbsp;<i style="background:#d5b24e"></i>55+ стабільна &nbsp;<i style="background:#e8963c"></i>35+ просідає &nbsp;<i style="background:#c05746"></i>&lt;35 відновлення &nbsp;<i></i>без даних</div></details></div>"""
assert s.count(old) == 1, 'forma legend not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# ---- styles.css: стиль кнопки i і випадайки
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = '.g-spark-foot{display:flex;justify-content:space-between;font-size:11px;color:var(--muted)}'
new = old + '''
.g-lg-pop{position:relative;display:inline-block}
.g-lg-pop summary{list-style:none;cursor:pointer;width:22px;height:22px;border-radius:50%;
  display:inline-flex;align-items:center;justify-content:center;font:700 12px/1 system-ui;
  border:1px solid rgba(255,255,255,.25);color:var(--muted);user-select:none}
.g-lg-pop summary::-webkit-details-marker{display:none}
.g-lg-pop[open] summary{background:rgba(213,242,78,.15);border-color:rgba(213,242,78,.5);color:#d5f24e}
.g-lg-drop{position:absolute;right:0;bottom:28px;z-index:30;width:240px;padding:10px 12px;
  background:#232b1e;border:1px solid rgba(213,242,78,.25);border-radius:12px;font-size:11px;
  line-height:1.7;color:#c9d2bc;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.g-lg-drop i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:2px;vertical-align:-1px;background:#5a6552}'''
assert s.count(old) == 1, 'spark foot css not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
