"""Run with the app listening on port 3000."""
import shutil
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width in (1440,390):
        page=browser.new_page(viewport={'width':width,'height':860})
        page.set_default_timeout(4500)
        response=page.goto('http://localhost:3000/')
        assert response.headers['permissions-policy']=='microphone=()'
        assert not page.evaluate("document.featurePolicy.allowsFeature('microphone')")
        for theme in ['light','dark']:
            if theme=='dark':
                page.evaluate("location.hash='SettingsLook'")
                page.locator('[data-act=set_theme_dark]').click()
            for route in ['Main','AskVoice']:
                page.evaluate('r=>location.hash=r',route)
                if route=='AskVoice':
                    page.wait_for_url('**/#Ask')
                expect(page.locator('.app')).to_have_attribute('data-theme',theme)
                box=page.locator('#askbox')
                box.focus()
                page.keyboard.press('Tab')
                page.keyboard.press('Shift+Tab')
                expect(box).to_be_focused()
                assert box.evaluate("""e=>{let s=getComputedStyle(e);return [s.borderStyle,s.outlineStyle,s.boxShadow,s.backgroundColor,getComputedStyle(e.closest('.composer')).borderStyle]}""")==['none','none','none','rgba(0, 0, 0, 0)','solid']
                assert page.locator('[href*="AskVoice"],[aria-label*="voice" i]').count()==0
            box.fill('Can I get a discount on books?')
            box.press('Enter')
            expect(page.locator('.thread')).to_contain_text('discount on books')
            assert page.locator('[href*="AskVoice"]').count()==0
            print(width,theme,'passed')
        page.close()
    browser.close()
