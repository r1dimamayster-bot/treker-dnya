import io
p='/mnt/d/treker-dnya/styles.css'
s=io.open(p,encoding='utf-8').read()

# мобільна навігація дня — повноцінні сенсорні мішені 42px (рекомендація Apple/Google 44px), більші відступи
old='  .week-nav .date-in{max-width:132px;font-size:12px}'
new='''  .week-nav .date-in{max-width:132px;font-size:12px}
  .card-head .week-nav{gap:7px}
  .card-head .week-nav .nav-btn,.card-head .week-nav .btn.sm{
    min-width:42px;height:42px;font-size:17px;border-radius:13px;padding:0;
    display:inline-flex;align-items:center;justify-content:center}
  .card-head .week-nav .dp-wrap{height:42px;display:inline-flex;align-items:center}
  .card-head .week-nav .dp-label{padding:10px 13px;font-size:13px}'''
assert s.count(old)==1
s=s.replace(old,new)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')
