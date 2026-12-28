"""Run with Python, Playwright and installed Chrome. Uses only localhost."""
import os
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_layout(browser, base):
    audit = Path(__file__).with_name("layout.js").read_text(encoding="utf-8")
    page = browser.new_page(reduced_motion="reduce")
    page.route("https://**/*", lambda route: route.abort())
    failures = {}

    def inspect(label, selector):
        for issue in page.locator(selector).evaluate(audit):
            failures.setdefault((label, issue), []).append(width)

    widths = [320, 390, 460, 600, 760, 768, 820, 1024, 1101, 1280, 1440]
    for path in ["", "privacy.html", "terms.html", "app.html"]:
        page.goto(base + path)
        if path == "app.html":
            page.locator("#accBackdrop:not([hidden])").wait_for()
            page.evaluate("""() => {
              const data = freshData('empty');
              Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today()), theme:'dark'});
              ACC.accounts.layout = {profile:{name:'Tester'}, data};
              enterAccount('layout', true);
            }""")
        for width in widths:
            page.set_viewport_size({"width": width, "height": 844})
            page.wait_for_timeout(250)   # даємо перебудуватись: шрифти, фон, стрічка — як бачить користувач
            if path != "app.html":
                inspect(path or "landing", "body")
                continue
            for tab in ["today", "cal", "stats", "misc", "temp", "notes", "dreams",
                        "hero", "awards", "quotes", "guide"]:
                page.evaluate("""tab => {
                  const sub = ['temp','notes','dreams'].includes(tab);
                  S.ui.tab = sub ? 'misc' : tab;
                  S.ui.miscSec = sub ? tab : 'home';
                  S.ui.achOpen = 'neg';
                  render();
                }""", tab)
                inspect(tab, ".panel")
            for action in ["openAccEdit()", "openTasksMgr()", "openModal(null)", "openPause()",
                           "openQuickAdd('dream')", "openQuickAdd('note')", "openQuickAdd('temp')"]:
                page.evaluate(action)
                inspect(action, "#modal")
                if action == "openAccEdit()":
                    for section in ["accNavBody", "accPwBody", "accCloudBody", "accBgBody"]:
                        page.click(f'[data-t={section}]')
                        inspect(section, "#modal")
                page.keyboard.press("Escape")
    page.close()
    assert not failures, failures
    print("Layout checks passed")


def check_google(browser, base):
    for path, selector in [("", ".g-auth-go:visible"), ("app.html", "[data-action=cloud-in]")]:
        page = browser.new_page()
        page.set_default_timeout(8000)
        page.route("https://**/*", lambda route: route.abort())
        page.route("https://*.supabase.co/auth/v1/authorize**",
                   lambda route: route.fulfill(status=200, body="OAuth test"))
        page.goto(base + path)
        if not path:
            page.click("#startGame")
        with page.expect_request("https://*.supabase.co/auth/v1/authorize**") as request:
            page.click(selector)
        query = parse_qs(urlsplit(request.value.url).query)
        assert query["provider"] == ["google"]
        assert query["redirect_to"] == [base + "app.html"]
        page.close()
    print("Google redirect passed without CDN")


def check_tour_photo(browser, base):
    page = browser.new_page(viewport={"width":390,"height":844}, reduced_motion="reduce")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("https://**/*", lambda r: r.abort())
    page.goto(base + "app.html")
    page.wait_for_selector("#accBackdrop:not([hidden])")
    page.evaluate("""() => {
      const data = freshData('empty');
      Object.assign(data.game, {theme:'dark',qdayDay:fmtD(today()),tourDone:1});
      ACC.accounts.tour = {profile:{name:'Tester'},data};
      enterAccount('tour',true);
    }""")
    assert not page.locator(".night-snow").is_visible()
    page.emulate_media(reduced_motion="no-preference")
    assert page.locator(".night-snow i").first.evaluate("el=>el.getAnimations().length") == 1
    page.emulate_media(reduced_motion="reduce")
    for width, height in [(320,568),(390,844),(1280,800)]:
        page.set_viewport_size({"width":width,"height":height})
        page.click(".hero-rgt [data-action=acc-switch]")
        page.click("[data-action=tour-again]")
        page.wait_for_selector(".tour-spot")
        for i in range(page.locator(".tour-dots i").count()):
            geom = page.evaluate("""() => {
              const t = _tourEl.getBoundingClientRect(), m = document.querySelector('#modal').getBoundingClientRect();
              return [t.top,t.bottom,m.top,m.bottom,m.right,
                t.bottom<=m.top || t.top>=m.bottom || t.right<=m.left || t.left>=m.right];
            }""")
            assert geom[-1] and geom[0]>=0 and geom[1]<=height and geom[2]>=0 and geom[3]<=height and geom[4]<=width, (width,i,geom)
            page.click("[data-action=tour-next]")
        page.wait_for_selector(".tour-spot",state="detached")
        page.evaluate("document.querySelectorAll('.gtoast-x').forEach(b=>b.click())")
    page.click(".hero-rgt [data-action=acc-switch]")
    page.click("[data-t=accBgBody]")
    with page.expect_file_chooser() as chooser:
        page.click("[data-action=acc-bgpick]")
    chooser.value.set_files({"name":"portrait.svg","mimeType":"image/svg+xml",
        "buffer":b'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="2400"><rect width="1200" height="1200" fill="red"/></svg>'})
    page.wait_for_selector("#bgCrop")
    assert page.evaluate("ACC.accounts.tour.profile.bgH") == 1600
    for width in [1280,390]:
        page.set_viewport_size({"width":width,"height":844})
        page.wait_for_timeout(350)
        assert page.evaluate("""() => {
          const c=document.querySelector('.hero')._crop;
          return Math.abs(bgCrop.clientHeight-bgCrop.clientWidth*c.H/c.W)<2 &&
            Math.abs(bgCropImg.clientWidth-bgCrop.clientWidth*c.pw/c.W)<2
        }""")
    box = page.locator("#bgCrop").bounding_box()
    page.mouse.move(box["x"]+45,box["y"]+45)
    page.mouse.down()
    page.mouse.move(box["x"]+45,box["y"]+10,steps=5)
    page.mouse.up()
    focus = page.evaluate("ACC.accounts.tour.profile.bgY")
    assert focus > 50
    page.reload()
    page.wait_for_selector(".gstrip")
    assert page.evaluate("ACC.accounts.tour.profile.bgY") == focus
    page.click(".hero-rgt [data-action=acc-switch]")
    page.click("[data-t=accBgBody]")
    page.click("[data-action=acc-bgdel]")
    assert page.evaluate("!ACC.accounts.tour.profile.bg && !document.querySelector('.hero').style.backgroundImage")
    assert not errors, errors
    page.close()
    print("Tour, motion preference and background photo passed")


def check_customization(browser, base):
    page = browser.new_page(viewport={"width":390,"height":844}, has_touch=True, reduced_motion="reduce")
    page.route("https://**/*", lambda route: route.abort())
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(base + "app.html")
    page.wait_for_selector("#accBackdrop:not([hidden])")
    page.evaluate("""() => {
      const data = freshData('sport');
      Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today()), theme:'dark'});
      ACC.accounts.sort = {profile:{name:'Tester'}, data};
      enterAccount('sort', true);
    }""")
    page.keyboard.press("Escape")
    page.click("[data-action=tmgr-open]")
    handles = page.locator(".task-handle")
    ids = page.evaluate("S.tasks.map(t=>t.id)")
    session = page.context.new_cdp_session(page)
    def touch(kind, index=None):
        points = []
        if index is not None:
            box = handles.nth(index).bounding_box()
            points.append({"x":box["x"]+12, "y":box["y"]+20})
        session.send("Input.dispatchTouchEvent", {"type":"touch"+kind,"touchPoints":points})
    touch("Start",0)
    touch("Move",2)
    page.wait_for_selector(".drop-after")
    touch("End")
    page.wait_for_selector(".moving", state="detached")
    ids.insert(2, ids.pop(0))
    assert page.evaluate("S.tasks.map(t=>t.id)") == ids
    touch("Start",3)
    touch("Move",1)
    page.wait_for_selector(".drop-before")
    touch("Cancel")
    page.wait_for_selector(".moving", state="detached")
    assert page.evaluate("S.tasks.map(t=>t.id)") == ids
    handles.nth(2).press("ArrowUp")
    ids.insert(1, ids.pop(2))
    assert page.evaluate("S.tasks.map(t=>t.id)") == ids
    page.keyboard.press("Escape")
    page.click(".hero-rgt [data-action=acc-switch]")
    page.click("[data-t=accNavBody]")
    assert page.locator(".acc-ver").inner_text().endswith(f"v{page.evaluate('window.VER')}")
    assert page.locator(".acc-footer button").bounding_box()["y"] < 800
    page.select_option("[data-slot='1']", "cal")
    page.select_option("[data-slot='2']", "today")
    page.click(".acc-footer button")
    tabs = "#mainNav [data-tab]:visible"
    assert page.locator(tabs).evaluate_all("bs=>bs.map(b=>b.dataset.tab)") == ["stats","cal","today","misc"]
    page.click("#mainNav .more")
    page.click("#moreTabs [data-tab=hero]")
    assert page.locator("#mainNav .more.active").is_visible()
    page.click("#mainNav [data-tab=misc]")
    page.click(".org-create[data-k=note]")
    page.fill("#qaTitle", "A note")
    page.click("[data-action=qa-save]")
    page.click(".org-nav [data-s=notes]")
    page.fill("#noteText", "Saved note")
    page.click(".note-foot [data-action=note-save]")
    page.wait_for_selector("#syncBadge[data-state=saved]")
    page.reload()
    page.wait_for_selector("#mainNav [data-tab=today]")
    assert page.evaluate("S.tasks.map(t=>t.id)") == ids
    assert page.evaluate("S.notes[0].text") == "Saved note"
    assert page.locator(tabs).evaluate_all("bs=>bs.map(b=>b.dataset.tab)") == ["stats","cal","today","misc"]
    assert not errors, errors
    page.close()
    print("Touch reorder, navigation and organizer passed")


def check(browser, base, width):
    context = browser.new_context(viewport={"width": width, "height": 844},
                                  reduced_motion="no-preference" if width == 460 else "reduce",
                                  has_touch=width < 761)
    context.route("https://**/*", lambda route: route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: (print(exc), errors.append(str(exc))))
    page.on("console", lambda m: print(m.text) if m.text.startswith("render:") else None)
    page.set_default_timeout(5500)
    loc = page.locator

    def snap(name):
        if os.getenv("TD_SHOTS"):
            page.screenshot(path=f"{os.environ['TD_SHOTS']}/{name}-{width}.png")

    def dismiss():
        loc(".gtoast-x:visible").evaluate_all("buttons => buttons.forEach(b=>b.click())")
        if loc('[data-action=tour-skip]:visible').count():
            page.click("[data-action=tour-skip]")

    page.goto(base)
    snap("landing")
    page.click("#startGame")
    page.fill("#rgName", "Tester")
    page.click("#rgPwTgl")
    for value in ["short", "sample phrase 123"]:
        page.fill("#rgP1", value)
        page.fill("#rgP2", value)
        page.click("#rgGo")
        if value == "short":
            assert loc("#rgErr").is_visible()
    page.wait_for_url("**/app.html")
    page.fill("#accPw", "wrong")
    page.click("[data-action=acc-login]")
    loc("#accBox .acc-err").wait_for()
    page.fill("#accPw", "sample phrase 123")
    page.click("[data-action=acc-login]")
    loc("[data-action=tour-skip]").wait_for()
    dismiss()
    page.evaluate("G().qdayDay=fmtD(today());save()")
    page.wait_for_timeout(1500)
    dismiss()
    snap("app")
    for kind in ["task", "note", "dream", "temp"]:
        page.click("[data-action=add-menu]")
        page.click(f'[data-action=qa-open][data-k={kind}]')
        if kind == "task":
            page.fill("#fName", "Test task")
            page.click("[data-action=save-task]")
            dismiss()
            continue
        page.fill("#qaText" if kind == "temp" else "#qaTitle", "Test " + kind)
        if kind == "temp":
            page.fill("#qaTime", "")
        page.click("[data-action=qa-save]")
        dismiss()
    page.evaluate("""async () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      ctx.fillRect(0, 0, 100, 100);
      const profile = ACC.accounts[ACC.current].profile;
      profile.bg = profile.photo = G().photo = canvas.toDataURL();
      render();
      const photo = document.querySelector('.gs-photo');
      await photo.decode();
      const strip = document.querySelector('.gstrip');
      const badge = document.querySelector('#rankBadge svg');
      const crop = () => ['.hero','.rank-panel','.gstrip'].map(sel => {
        const style = document.querySelector(sel).style;
        return [style.backgroundPosition, style.backgroundSize];
      });
      const original = crop();
      let repainted = false;
      const observer = new MutationObserver(() => { repainted = true; });
      observer.observe(strip, {attributes:true, attributeFilter:['style']});
      observer.observe(photo, {attributes:true, attributeFilter:['src']});
      window.checkRankPanel = () => {
        if (repainted) throw Error('Photo or crop was reset during interaction');
        if (!photo.isConnected || !strip.isConnected || !badge.isConnected)
          throw Error('Rank panel was rebuilt');
        if (!strip.style.backgroundImage.includes('data:image') ||
            JSON.stringify(crop()) !== JSON.stringify(original))
          throw Error(JSON.stringify([original,crop()]));
      };
    }""")
    page.click("[data-action=toggle]")
    loc("#rateSl").press("End")
    loc("#diffSl").press("Home")
    page.click("#rateOkBtn")
    page.wait_for_timeout(1600)
    dismiss()
    snap("tasks")
    page.evaluate("checkRankPanel()")
    assert page.locator(".row-done [data-action=toggle][aria-pressed=true]").count() == 1
    assert page.evaluate("""() => {
      const db=JSON.parse(localStorage.getItem(LS_KEY)), d=db.accounts[db.current].data;
      const r=d.log[fmtD(today())][d.tasks[0].id];
      return r.done && r.rating===10 && r.diff===1 && d.notes.length && d.temp.length && d.dreams.length;
    }""")
    page.click("[data-action=tmgr-open]")
    snap("manager")
    page.keyboard.press("Escape")
    page.click("[data-action=temp-fail]")
    assert page.evaluate("S.temp[0].fail && !S.temp[0].done")
    page.click("[data-action=temp-done]")
    assert page.evaluate("S.temp[0].done && !S.temp[0].fail && !S.temp[0].failDate")
    tomorrow = page.evaluate("fmtD(addDays(today(), 1))")
    page.fill("#dayPicker", tomorrow)
    assert page.evaluate("S.ui.dayOffset") == 1
    page.click("[data-action=day-now]")
    assert page.evaluate("S.ui.dayOffset") == 0
    page.click("[data-action=task-menu]")
    page.click(".tsheet [data-action=timer-start]")
    page.click("[data-dlg=ok]")
    assert page.evaluate("S.timer.mode==='focus' && S.timer.running")
    for action in ("timer-pause", "timer-pause", "timer-stop"):
        page.click("#gsTimer")
        page.click(f"#modal [data-action={action}]")
    assert page.evaluate("S.timer===null")
    page.click(".hero-rgt [data-action=acc-switch]")
    with page.expect_download() as backup:
        page.click('#modal [data-action=acc-export]')
    assert 'Test task' in backup.value.path().read_text(encoding="utf-8")
    if width == 320:
        restore = browser.new_page(viewport={"width": 320, "height": 844})
        restore.set_default_timeout(5500)
        restore.route("https://**/*", lambda route: route.abort())
        restore.goto(base + "app.html")
        restore.locator("#accBackdrop:not([hidden])").wait_for()
        data = json.loads(backup.value.path().read_text(encoding="utf-8"))
        account = next(iter(data["accounts"].values()))
        account["data"]["notes"][0]["text"] = "x" * 1000000

        def upload():
            restore.set_input_files("#accImportFile", {"name": "backup.json",
                "mimeType": "application/json", "buffer": json.dumps(data).encode()})
            restore.click("#dlgBox [data-dlg=ok]")

        upload()
        restore.locator("[data-action=acc-pick]").wait_for()
        original = restore.evaluate("localStorage.getItem(LS_KEY)")
        assert json.loads(original)["accounts"] == data["accounts"]
        account["data"]["notes"][0]["text"] = "x" * 6000000
        upload()
        restore.get_by_text("Імпорт не виконано", exact=False).wait_for()
        assert restore.evaluate("localStorage.getItem(LS_KEY)") == original
        assert restore.evaluate("JSON.stringify(ACC)") == original
        restore.keyboard.press("Escape")
        restore.click("[data-action=acc-pick]")
        restore.fill("#accPw", "sample phrase 123")
        restore.click("[data-action=acc-login]")
        restore.locator("[data-action=toggle].on").wait_for(state="attached")
        restore.close()
        print("Backup restore and storage limit passed")
    page.keyboard.press("Escape")
    for tab in ["cal", "stats", "misc", "hero", "awards", "quotes", "guide", "today"]:
        button = loc(f"#mainNav [data-tab={tab}]")
        if not button.is_visible():
            page.click("#mainNav .more")
            button = loc(f"#moreTabs [data-tab={tab}]")
        button.click()
        assert page.evaluate("S.ui.tab") == tab
        page.evaluate("checkRankPanel()")
        assert loc("#view").inner_text().strip() and "Помилка рендера" not in loc("#view").inner_text()
        print(width, tab, page.evaluate("""() => [document.body.scrollWidth, view.scrollWidth,view.clientWidth]"""))
        assert page.evaluate("document.body.scrollWidth <= innerWidth && view.scrollWidth <= view.clientWidth + 1")
        snap(tab)
    page.click("#themeBtn")
    assert page.evaluate("document.body.classList.contains('dark')")
    page.click("#themeBtn")
    assert page.evaluate("document.body.classList.contains('sand')")
    if width < 761:
        page.evaluate("window.scrollTo(0,document.body.scrollHeight)")
        nav = loc("#mainNav").bounding_box()
        assert 8 <= 844 - nav["y"] - nav["height"] <= 12 and nav["x"] >= 8
    page.click("#themeBtn")
    assert page.evaluate("!document.body.matches('.dark,.sand')")
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.reload()
    loc("#accBackdrop:not([hidden])").wait_for()
    assert not loc("#view").inner_text()
    assert page.evaluate("!!navigator.serviceWorker.controller")
    assert page.evaluate("caches.match('app.html').then(Boolean)")
    context.set_offline(True)
    page.goto(base + 'app.html?offline=1#today')
    page.click("[data-action=acc-pick]")
    page.fill("#accPw", "sample phrase 123")
    page.click("[data-action=acc-login]")
    loc("[data-action=toggle].on").wait_for(state="attached")
    if width == 390:
        for action, current in [("save", "sample phrase 123"), ("del", "new sample phrase")]:
            dismiss()
            page.click(".hero-rgt [data-action=acc-switch]")
            page.click('[data-t=accPwBody]')
            if action == "save":
                page.fill("#accNewPw", "new sample phrase")
                page.fill("#accRepeatPw", "new sample phrase")
            page.fill("#accCurPw", current)
            page.click(f"[data-action=acc-pw-{action}]")
            loc("#modalBackdrop").wait_for(state="hidden")
        assert page.evaluate("!JSON.parse(localStorage.getItem(LS_KEY)).accounts[ACC.current].profile.pw")
    assert page.evaluate("""() => {
      const ds = fmtD(today()), t = S.tasks[0];
      S.game.quests = {};
      S.game.quest = null;
      const pending = Array.from({length:4}, (_,i)=>({...t,id:'pending'+i,prio:5}));
      S.tasks = [...pending, t];
      if (_scoreCalc(ds).bmap[t.id] !== 1) return false;
      S.tasks = [t];
      const before = _scoreCalc(ds).got;
      S.game.quests[ds] = t.id;
      return _scoreCalc(ds).got===before*2 && before>0;
    }""")
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(root))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel="chrome")
                base = f"http://127.0.0.1:{server.server_port}/"
                check_tour_photo(browser, base)
                check_customization(browser, base)
                check_layout(browser, base)
                check_google(browser, base)
                probe = browser.new_page()
                probe.route("https://**/*", lambda route: route.abort())
                probe.goto(base + "app.html")
                probe.locator("#accBackdrop:not([hidden])").wait_for()
                assert probe.evaluate((root / "tests/sync.js").read_text(encoding="utf-8"))
                print("Sync simulations passed")
                probe.close()
                for w in (460, 320, 390, 1440, 768):
                    check(browser, base, w)
                browser.close()
        finally:
            server.shutdown()
