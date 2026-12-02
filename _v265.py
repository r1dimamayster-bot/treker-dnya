import io
p='/mnt/d/treker-dnya/styles.css'
s=io.open(p,encoding='utf-8').read()

# мобільна: текстовий блок героя може звужуватись і переноситись (flex:none забороняв — текст ліз за край)
old='  .hero-sub{font-size:12px}'
new='''  .hero-sub{font-size:12px}
  .hero-tt{flex:1 1 auto;min-width:0;padding-bottom:4px}
  .hero-main{gap:12px}
  .hero-title{font-size:26px;overflow-wrap:break-word}
  .hero-sub{overflow-wrap:break-word}'''
assert s.count(old)==1
s=s.replace(old,new)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')
