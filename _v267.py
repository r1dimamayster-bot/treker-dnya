import io
p='/mnt/d/treker-dnya/game.js'
s=io.open(p,encoding='utf-8').read()
# «Понад норму» більше не падає за випадковий перший день: потрібен 150%+ день І щонайменше 15 виконаних завдань загалом (~тиждень користування)
old="{ id: 'day150',   i: '🚀', n: 'Понад норму',        d: 'день закрито на 150%+',                    c: g => (g.maxDayPct || 0) >= 150 },"
new="{ id: 'day150',   i: '🚀', n: 'Понад норму',        d: 'день закрито на 150%+ (після 15 виконаних завдань)', c: g => (g.maxDayPct || 0) >= 150 && (g.totalDone || 0) >= 15 },"
assert s.count(old)==1,'day150 not found'
s=s.replace(old,new)
io.open(p,'w',encoding='utf-8',newline='').write(s)
print('ok')
