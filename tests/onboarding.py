"""Measure the navigation targets on each onboarding screen in the local preview."""
import shutil
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width,height,lang in [(1366,768,'en'),(390,844,'ta'),(360,640,'en')]:
        p=b.new_page(viewport=dict(width=width,height=height))
        errors=[]
        p.on('pageerror',lambda e:errors.append(e))
        p.set_default_timeout(4500)
        p.goto('http://localhost:3000/#SetupLanguage')
        if lang=='ta':p.click('[data-act=set_l_ta]')
        loc=p.locator
        bounds=[]
        def check(step):
            p.wait_for_url('**/#Setup'+step)
            p.wait_for_selector('.setupActions')
            p.evaluate("document.fonts.ready")
            assert p.evaluate("document.body.scrollWidth<=innerWidth+1 && document.documentElement.scrollHeight<=innerHeight+1"),step
            box=[loc('.setupActions .'+i).bounding_box() for i in ['q','p']]
            print(width,step,box,flush=True)
            bounds.append(box)
            assert bounds[0]==box
        check('Language')
        p.click('.setupActions .p')
        check('Cards')
        p.click('.setupActions .p')
        check('Place')
        assert not loc('.optn[aria-pressed=true]').count()
        expect(loc('.setupActions .p')).to_have_attribute('aria-disabled','true')
        p.click('[data-do=areas]')
        assert loc('dialog .place').count()>1000
        p.keyboard.press('Escape')
        expect(loc('.setupActions .p')).to_have_attribute('aria-disabled','true')
        p.click('[data-do=areas]')
        p.fill('dialog input','Adyar')
        loc('dialog .place').first.click()
        expect(loc('[data-do=areas]')).to_have_attribute('aria-pressed','true')
        check('Place')
        p.click('.setupActions .p')
        check('Taste')
        p.click('.setupActions .q')
        check('Place')
        expect(loc('[data-do=areas]')).to_have_attribute('aria-pressed','true')
        p.click('.setupActions .q')
        check('Cards')
        p.click('.setupActions .q')
        check('Language')
        assert not errors,errors
        p.close()
