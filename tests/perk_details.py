"""Check alignment and terms against the local app on port 3000."""
import shutil
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width,lang in [(1330,"en"),(390,"ta"),(1200,"ta")]:
        p=browser.new_page(viewport=dict(width=1330,height=940))
        p.set_default_timeout(4000)
        errors=[]
        p.on('pageerror',lambda e:(errors.append(e),print(e.stack,flush=True)))
        p.goto("http://localhost:3000/#SettingsTaste")
        if lang=="ta":
            p.click('[data-act=set_lang_ta]')
        if width!=1200:p.click('[data-do=theme]')
        p.set_viewport_size(dict(width=width,height=940))
        p.locator('.suggestions .b').first.wait_for()
        def equal(selector):
            styles=p.locator(selector).evaluate_all('els=>els.map(n=>[getComputedStyle(n).fontSize,getComputedStyle(n).fontWeight,n.getBoundingClientRect().top,n.offsetHeight])')
            print(width,selector,styles,flush=True)
            assert len(styles)==2 and styles[0][:2]==styles[1][:2]
            if width>1080:assert styles[0][2:]==styles[1][2:]
        equal('.suggestions .b')
        assert p.evaluate("document.querySelector('.suggestions .row').getBoundingClientRect().top-document.querySelector('.suggestions h2').getBoundingClientRect().bottom >=12")
        for key in ['travel','books','tiffin','forex','lounge']:
            p.evaluate('k=>location.hash="PerkDetail/"+k',key)
            link=p.locator(f'a[href="#PerkTerms/{key}"]')
            link.wait_for()
            p.evaluate("document.fonts.ready")
            if key!="lounge":
                equal('.benefitGrid > section > h2')
                equal('.benefitGrid > section > .b')
            if key=='travel':p.screenshot(path=f'/tmp/travel{width}.png',full_page=True)
            expect(p.locator(".page")).not_to_contain_text("Example only.")
            link.click()
            p.locator('.benefitTerms').wait_for()
            assert p.locator('.benefitTerms .terms').count()>=2
            assert p.evaluate("document.body.scrollWidth<=innerWidth+1")
            if key=='travel':
                print(p.locator('.benefitTerms').inner_text()[:170],flush=True)
                p.click('.page > a.lk')
                link.wait_for()
        assert not errors
        p.close()
    browser.close()
