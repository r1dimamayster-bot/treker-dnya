import io
p='/mnt/d/treker-dnya/styles.css'
s=io.open(p,encoding='utf-8').read()

# 1) «Хід дня» і всі картки розтягуються на всю ширину (align-self:start з десктопного грида вбивав розтяг у flex-колонці)
old='  .grid-today .card-flow{order:4}\n'
new='  .grid-today .card-flow{order:4}\n  .grid-today>.card,.grid-today .today-col .card{align-self:stretch;width:100%}\n'
assert s.count(old)==1
s=s.replace(old,new)

# 2) специфікація продуктивності: підписи — вирівняні вправо до центральної осі, числа — чіткою колонкою ліворуч від неї
old='.grid-today .stat-row .s-item{display:flex;align-items:center;justify-content:space-between;gap:12px;'
new='.grid-today .stat-row .s-item{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 14px;'
assert s.count(old)==1
s=s.replace(old,new)
old='.grid-today .stat-row .s-item .s-num{font-weight:800;white-space:nowrap;order:2;text-align:right}'
new='.grid-today .stat-row .s-item .s-num{font-weight:800;white-space:nowrap;order:2;text-align:left;min-width:64px}'
assert s.count(old)==1
s=s.replace(old,new)
old='.grid-today .stat-row .s-item .s-cap{order:1;min-width:0;flex:1}'
new='.grid-today .stat-row .s-item .s-cap{order:1;min-width:0;text-align:right}'
assert s.count(old)==1
s=s.replace(old,new)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')
