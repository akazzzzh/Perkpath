"""Exercise the live Today carousel on localhost:3000."""
import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width in (1440,390):
        p=b.new_page(viewport={'width':width,'height':900})
        p.set_default_timeout(3500)
        p.goto('http://localhost:3000/#Main')
        for theme in ['light','dark']:
            if theme=='dark':
                p.evaluate('location.hash="SettingsLook"')
                p.click('[data-act=set_theme_dark]')
                p.evaluate('location.hash="Main"')
            hero=p.locator('.hero:visible')
            seen=set()
            for i in range(5):
                title=hero.locator('h2').inner_text()
                print(width,theme,title,flush=True)
                assert title not in seen
                seen.add(title)
                detail,nearby=hero.locator('a').evaluate_all('els=>els.map(el=>el.hash)')
                assert detail.replace('#Offer/', '#NearbyOffer/')==nearby
                hero.get_by_text('Not for me',exact=True).click()
            href=hero.locator('a').first.get_attribute('href')
            p.reload()
            assert hero.locator('a').first.get_attribute('href')==href
            hero.locator('a').first.click()
            p.wait_for_url('**/'+href)
            p.locator('.offerHead h1').wait_for()
        p.close()
    b.close()
