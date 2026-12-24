"""Run against localhost:3000 with a fresh sample wallet."""
from playwright.sync_api import sync_playwright,expect
import shutil
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width in (1440,390):
        p=b.new_page(viewport={'width':width,'height':880})
        p.set_default_timeout(5000)
        errors=[]
        p.on('pageerror',lambda e: (errors.append(e),print(e,flush=True)))
        p.goto('http://localhost:3000/#Ask')
        if width==390:
            p.evaluate('location.hash="SettingsLook"')
            p.click('[data-act=set_theme_dark]')
            p.evaluate('location.hash="Ask"')
        def ask(q,click=False):
            answers=p.locator('.thread .terms')
            count=answers.count()
            if click:p.locator('.quickReplies').get_by_text(q,exact=True).click()
            else:
                p.fill('#askbox',q)
                p.press('#askbox','Enter')
            expect(answers).to_have_count(count+1)
            reply=answers.last.inner_text()
            print(width,q,reply[:100],flush=True)
            assert not errors
            assert p.evaluate('document.body.scrollWidth<=innerWidth+1')
            return reply
        assert 'Hi!' in ask('hi')
        assert 'again' in ask('hi')
        assert "well" in ask("how are you?")
        assert "shopping" not in ask("nothing")
        assert not p.locator(".quickReplies").count()
        ask("other offers")
        assert 'movie' in ask('Movie tickets',True).lower() or p.locator('.askplaces').count()
        first=p.locator('.askplaces').last.inner_text()
        ask('Show more places',True)
        assert first!=p.locator('.askplaces').last.inner_text()
        ask('Change area',True)
        assert 'Adyar' in ask('Adyar',True)
        ask('offers in Zaitoon')
        ask('Calculate my bill',True)
        assert '₹680' in ask('₹800',True)
        assert 'SBI' in ask('Which card should I use?',True)
        assert 'welcome' in ask('thanks')
        ask('My cards')
        ask('IDFC FIRST WOW',True)
        ask('Forex charges',True)
        ask('வணக்கம்')
        ask('புத்தகச் சலுகைகள்')
        ask('vanakkam')
        ask('Books-ku discount?')
        p.click('[data-do=clearChat]')
        expect(p.locator('.thread')).to_have_count(0)
        p.close()
    b.close()
