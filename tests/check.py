"""Exercise real UI actions in isolated browser profiles. No network credentials needed."""
import os
import shutil
import subprocess
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect

port = 3218
origin = f'http://127.0.0.1:{port}'
server = subprocess.Popen(['node', 'server.mjs'], env={**os.environ,'PORT':str(port)})
try:
    for attempt in range(60):
        try:
            urlopen(origin+'/api/session').close()
            break
        except OSError:
            time.sleep(.1)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for width in (1440,390):
            print(f'Testing {width}px',flush=True)
            p=browser.new_page(viewport={'width':width, 'height':890},geolocation={'latitude':13.042,'longitude':80.234},permissions=['geolocation'])
            errors=[]
            def error(e):
                errors.append(e)
                print(e.stack,flush=True)
            p.on('pageerror',error)
            p.set_default_timeout(4000)
            loc = p.locator
            def route(r):
                p.evaluate('r=>location.hash=r',r)
                p.wait_for_timeout(150)
                assert not errors
                assert p.evaluate('document.body.scrollWidth<=innerWidth+1'), r
            def hit(sel):
                loc(sel).first.click()
                p.wait_for_timeout(140)
                assert not errors
            p.goto(origin+"/#Main")
            expect(loc('.page header')).to_contain_text('Velachery')
            if width>600:
                hit('[data-do=theme]')
            else:
                route('SettingsLook')
                hit('[data-act=set_theme_dark]')
                route('Main')
            expect(loc('.app')).to_have_attribute('data-theme','dark')
            loc('#askbox').fill('Any movie offers?')
            loc('#askbox').press('Enter')
            expect(loc('.thread')).to_contain_text('movie')
            hit('[data-save=a]')
            route('Saved')
            expect(loc('.gal')).to_contain_text('movie')
            route('Ask')
            hit('.thread a[href^="#PerkDetail/"]')
            route('Menu' if width<600 else 'Wallet')
            assert not loc('.activity, .actTotal').count()
            route('Nearby')
            hit('.results .list a')
            route('Menu' if width<600 else 'Wallet')
            assert not loc('.activity, .actTotal, [data-use]').count()
            assert p.evaluate("""!Object.values(localStorage).some(v=>v.includes('"activity":'))""")
            assert p.title().startswith('Perkpath · ')
            route('Main')
            route('Offer/1599')
            expect(loc('.offerHead h1')).to_contain_text('Adyar Ananda Bhavan')
            assert not loc('.offerFlow a[href^="#PerkDetail/"]').count()
            for amount, due in [(300,'₹270'),(500,'₹450'),(1200,'₹1,080'),(800,'₹720')]:
                hit(f'[data-bill="{amount}"]')
                expect(loc('#payAmount')).to_have_text(due)
            loc('#bill').fill('965.50')
            expect(loc('#savedAmount')).to_have_text('₹96.55')
            hit('.offerTerms summary')
            expect(loc('.termsBody a')).to_be_visible()
            hit('[data-save=o]')
            expect(loc('#bill')).to_have_value('965.50')
            expect(loc('.termsBody a')).to_be_visible()
            hit('#markUsed')
            expect(loc('#markUsed')).to_be_disabled()
            p.reload()
            expect(loc('#markUsed')).to_be_disabled()
            hit('.offerBack')
            expect(p).to_have_url(origin+'/#Main')
            if width < 600: route('Menu')
            hit('.page a[href="#Activity"]' if width<600 else '.side a[href="#Activity"]')
            expect(loc('.metrics')).to_contain_text('₹96.55')
            expect(loc('#redemptions article')).to_have_count(1)
            route('Offer/780')
            hit('[data-bill="500"]')
            expect(loc('#payAmount')).to_have_text('₹500')
            expect(loc('#markUsed')).to_be_disabled()
            expect(loc('.offerFlow')).to_be_visible()
            expect(loc('body')).not_to_contain_text('Log this offer')
            route('Nearby')
            hit('[data-do=gps]')
            expect(loc('.page')).to_contain_text('Current Location')
            hit('[data-do=areas]')
            loc('dialog input').fill('Adyar')
            hit('dialog .pick button')
            expect(loc('.page header')).to_contain_text('Adyar')
            hit('a[href="#NearbyFilters"]')
            hit('[data-act=set_rad_e]')
            hit('.modal .b.p')
            expect(loc('.page')).to_contain_text('Across Chennai')
            hit('.results .list a')
            hit('.results a[href^="#Offer/"]')
            hit('[data-save=o]')
            route('Wallet')
            hit('.page a[href="#AddCard"]')
            loc('#bank').fill('HSBC Live')
            hit('.modal [data-cid=hsbc]')
            hit('.modal .b.p')
            expect(loc('h1')).to_contain_text('HSBC')
            def check_decoder_removed():
                assert not loc('[data-do=decode], #termsFile, #parsed').count()
                content=loc('.page').inner_text().lower()
                for prompt in ['decode terms','decode benefit terms','add benefit terms','import terms','add a benefit guide']:
                    assert prompt not in content
            check_decoder_removed()
            route('Wallet')
            check_decoder_removed()
            route('Perks')
            check_decoder_removed()
            expect(loc('.page a[href="#AddCard"]').first).to_be_visible()
            hit('.gal a[href^="#PerkDetail/"]')
            check_decoder_removed()
            hit('[data-save=p]')
            route('Saved')
            expect(loc('.gal a[href^="#PerkDetail/"]').first).to_be_visible()
            route('Wallet')
            assert not loc('.page .grid2').count()
            assert not loc('a[href^="#Cover"]').count()
            route('Cover')
            expect(p).to_have_url(origin+'/#Wallet')
            route('AddCardMissing')
            loc('#customName').fill('Test bank card')
            hit('[data-do=new]')
            hit('.modal .b.p')
            expect(loc('h1')).to_contain_text('Test bank card')
            route('Main')
            assert not loc('.page .grid2, .side a.col, [data-do=personal]').count()
            route('Wallet')
            hit('[data-do=personal]:visible')
            hit('[data-do=confirmAction]')
            expect(loc('.app')).to_be_visible()
            route('SetupCards')
            hit('[data-cid=wow]')
            route('Wallet')
            expect(loc('.page')).to_contain_text('IDFC FIRST WOW')
            assert not errors
            p.close()
        browser.close()
        print('All checks passed.')
finally:
    server.terminate()
    server.wait()
