"""Open a walkthrough with an existing guest profile and an already-seen tour."""
from playwright.sync_api import sync_playwright,expect
import shutil
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which("chromium"),args=["--no-sandbox"])
    for width in (1360,390):
        p=b.new_page(viewport={'width':width,'height':850})
        p.set_default_timeout(4500)
        loc=p.locator
        origin='http://localhost:3000/'
        p.goto(origin+'#SetupDone')
        p.click('a[href="#Main"]')
        p.click('.tourSkip')
        p.evaluate('localStorage.setItem("pp-guest","1")')
        p.goto(origin+'?preview=onboarding')
        expect(loc('#guest')).to_be_visible()
        p.click('#guest')
        for step in ['Language','Cards','Place','Taste']:
            p.wait_for_url(origin+'#Setup'+step)
            if step=='Place':
                p.click('[data-do=areas]')
                p.fill('dialog input','Adyar')
                loc('.place').first.click()
            p.click('.setupActions .p')
        p.wait_for_url(origin+'#SetupDone')
        p.click('a[href="#Main"]')
        for i in range(1,8):
            expect(loc('.tourTrack .filled')).to_have_count(i)
            p.click('.tourNext')
        expect(loc('.appTour')).to_have_count(0)
        p.reload()
        expect(loc('.page')).to_be_visible()
        expect(loc('.appTour')).to_have_count(0)
        print(width,'passed',flush=True)
        p.close()
    b.close()
