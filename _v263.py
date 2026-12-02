import io
p='/mnt/d/treker-dnya/styles.css'
s=io.open(p,encoding='utf-8').read()

# мобільна продуктивність: замість вузьких рядків — плитки 2×2 на всю ширину
old='''  .grid-today .card-prod .card-label{text-align:center}'''
new='''  .grid-today .card-prod .card-label{text-align:center}
  /* статистика — плитки 2×2: заповнюють ширину, число велике зверху, підпис під ним */
  .grid-today .card-prod .stat-row{display:grid;grid-template-columns:1fr 1fr;gap:9px}
  .grid-today .card-prod .stat-row .s-item{display:flex;flex-direction:column;align-items:center;justify-content:center;
    gap:3px;padding:11px 8px;border:none;border-radius:14px;text-align:center;
    background:var(--fill,rgba(30,40,16,.05));box-shadow:inset 0 0 0 1px rgba(30,40,16,.06)}
  .grid-today .card-prod .stat-row .s-item .s-num{order:1;font-size:19px;font-weight:800;letter-spacing:-.01em;min-width:0;text-align:center}
  .grid-today .card-prod .stat-row .s-item .s-cap{order:2;font-size:10.5px;color:var(--muted);text-align:center;line-height:1.25}'''
assert s.count(old)==1
s=s.replace(old,new)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')
