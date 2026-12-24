"""Run against the local Perkpath preview."""
import shutil
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which("chromium"),args=["--no-sandbox"])
    for width,height,lang in [(1380,850,"en"),(390,844,"en"),(360,690,"ta")]:
        p=b.new_page(viewport=dict(width=width,height=height))
        p.set_default_timeout(3500)
        errors=[]
        p.on("pageerror",lambda e:errors.append(e))
        p.goto("http://localhost:3000/#SetupDone")
        loc=p.locator
        def launch():
            p.wait_for_url("**/#SetupDone")
            p.click('a[href="#Main"]')
            p.wait_for_url("**/#Main")
        if lang=="ta":
            p.evaluate("location.hash='SetupLanguage'")
            p.click("[data-act=set_l_ta]")
            p.evaluate("location.hash='SetupDone'")
        launch()
        expect(loc(".appTour")).to_be_visible()
        for step in range(1,8):
            expect(loc(".tourTrack .filled")).to_have_count(step)
            p.wait_for_timeout(210)
            if lang=='ta':assert any('\u0b80'<=c<='\u0bff' for c in loc('#tourTitle').inner_text())
            for sel in ['.tourCard','.tourFocus']:
                r=loc(sel).bounding_box()
                assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=width+1 and r['y']+r['height']<=height+1,(step,r)
            if step==2:
                p.click('.tourBack')
                expect(loc('.tourTrack .filled')).to_have_count(1)
                p.click('.tourNext')
            p.click('.tourNext')
        expect(loc('.appTour')).to_have_count(0)
        p.reload()
        p.wait_for_selector('.app')
        p.evaluate("location.hash='SetupDone'")
        launch()
        expect(loc('.appTour')).to_have_count(0)
        assert not errors,errors
        print(width,'seven steps passed',flush=True)
        p.close()
    for action in ['Skip','Escape']:
        p=b.new_page(viewport=dict(width=1280,height=800))
        p.set_default_timeout(4000)
        p.goto("http://localhost:3000/#SettingsLook")
        p.click('[data-act=set_theme_dark]')
        p.evaluate('location.hash="SetupDone"')
        launch()
        expect(p.locator('.appTour')).to_be_visible()
        if action=='Escape':p.keyboard.press('Escape')
        else:p.click('.tourSkip')
        expect(p.locator('.appTour')).to_have_count(0)
        p.evaluate('location.hash="SetupDone"')
        launch()
        expect(p.locator('.appTour')).to_have_count(0)
        print(action,'passed',flush=True)
        p.close()
    b.close()
