import sys; sys.stdout.reconfigure(encoding="utf-8")
import json, time, urllib.request
import websocket
tab = json.load(urllib.request.urlopen(urllib.request.Request('http://localhost:9333/json/new?' + urllib.parse.quote('http://localhost:53315/app.html', safe=''), method='PUT')))
ws = websocket.create_connection(tab['webSocketDebuggerUrl'], timeout=60)
mid=[0]
def send(m,p=None):
    mid[0]+=1; ws.send(json.dumps({'id':mid[0],'method':m,'params':p or {}}))
    while True:
        r=json.loads(ws.recv())
        if r.get('id')==mid[0]: return r.get('result',{})
send('Page.enable'); send('Page.navigate',{'url':'http://localhost:53315/app.html'})
time.sleep(1)
send('Runtime.evaluate',{'expression':"navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))).then(()=>caches.keys()).then(ks=>Promise.all(ks.map(k=>caches.delete(k))))",'awaitPromise':True})
send('Page.navigate',{'url':'http://localhost:53315/app.html'})
time.sleep(7)
def ev(x):
    r=send('Runtime.evaluate',{'expression':x,'returnByValue':True,'awaitPromise':True})
    res=r.get('result',{})
    return res.get('description') if res.get('subtype')=='error' else res.get('value')
# старий pbonus у localStorage — примусово показати модалку і перевірити хронологію
print(ev('''(()=>{
  const b=G().pbonus[0];
  showPbonusAward(b);
  const bd=document.getElementById('gLvlBackdrop');
  const modal=bd.querySelector('.g-lvl-award');
  bd.hidden=true;
  openTimeline();
  const tl=[...document.querySelectorAll('.tl-ev')].map(e=>e.className).filter(c=>c.includes('pbonus'));
  document.getElementById('modalBackdrop').hidden=true;
  return 'modalTxt='+modal.textContent+' | tl_pbonus_events='+tl.length;
})()'''))
ws.close()
