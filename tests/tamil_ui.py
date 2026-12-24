"""Run against the local preview with isolated desktop and phone profiles."""
import shutil
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for width in (1280,390):
        print('Tamil UI',width,flush=True)
        p=browser.new_page(viewport={'width':1280,'height':900})
        errors=[]
        p.on('pageerror',lambda e: errors.append(e))
        p.set_default_timeout(5500)
        loc=p.locator
        def route(r):
            p.evaluate('r=>location.hash=r',r)
            p.wait_for_timeout(350)
            assert not errors, errors
            assert p.evaluate('document.body.scrollWidth<=innerWidth+1'),r
        p.goto('http://localhost:3000/#Nearby')
        loc('.results a[href^="#NearbyOffer/"]').first.click()
        expect(loc('.results')).to_contain_text('Zaitoon')
        loc('[data-act=set_lang_ta]').first.click()
        expect(loc('html')).to_have_attribute('lang','ta')
        if width==390:
            loc('[data-do=theme]').click()
            p.set_viewport_size({'width':width,'height':860})
        route('Menu' if width==390 else 'Main')
        assert not loc('.activity, [data-use]').count()
        expect(loc('body')).to_contain_text('செயல்பாடுகள்')
        route('Main')
        for label in ['உங்களைச் சுற்றியுள்ள இடங்களை ஆராயுங்கள்','₹400-க்குள் எங்கே சாப்பிடலாம்?', 'சினிமா டிக்கெட் சலுகைகள் உள்ளதா?', 'எத்தனை லவுஞ்ச் (Lounge) அனுமதிகள் உள்ளன?', 'புத்தகங்கள் வாங்க எந்த அட்டை சிறந்தது?']:
            expect(loc('.page')).to_contain_text(label)
        route('Nearby')
        loc('[data-do=areas]').click()
        loc('dialog input').fill('தாம்பரம்')
        loc('dialog .pick button').first.click()
        expect(loc('.page header')).to_contain_text('தாம்பரம்')
        for name in ('அடையார் ஆனந்த பவன்','சரவணா ஸ்டோர்','ஐ டீ'):
            expect(loc('.results')).to_contain_text(name)
        assert not loc('.results .list h3').evaluate_all('nodes=>nodes.some(n=>/[a-z]/i.test(n.textContent))')
        expect(loc('.spot[title]').first).to_be_attached()
        assert not loc('.spot[title]').evaluate_all('nodes=>nodes.some(n=>/[a-z]/i.test(n.title))')
        route('Search')
        loc('.modal input').first.fill('அடையார் ஆனந்த பவன்')
        result=loc('.modal a[href^="#NearbyOffer/"]').first
        expect(result).to_contain_text('அடையார் ஆனந்த பவன்')
        result.click()
        expect(loc('.results')).to_contain_text('அடையார் ஆனந்த பவன்')
        loc('.results a[href^="#Offer/"]').first.click()
        expect(loc('.offerHead h1')).to_contain_text('அடையார் ஆனந்த பவனில் 10% தள்ளுபடி')
        expect(loc('#payAmount')).to_have_text('₹720')
        expect(loc('#markUsed')).to_have_text('பயன்படுத்தியதாகப் பதிவு செய்')
        loc('.offerTerms summary').click()
        expect(loc('.termsBody')).to_contain_text('விலக்குகள்')
        loc('[data-save=o]').first.click()
        route('Saved')
        expect(loc('.gal')).to_contain_text('அடையார் ஆனந்த பவன்')
        route('Main')
        expect(loc('.page header')).to_contain_text('தாம்பரம்')
        for page in ['Perks','Wallet','AddCard','CardDetail/student','Offer/780','Saved','Help','SettingsProfile','SettingsPrivacy','SettingsLanguage']:
            route(page)
            assert not any(x in loc('body').inner_text() for x in ['Activity','Sample offer','Settings','Search perks','Total saved','Sample wallet','Add a card','Use GPS','Compare cards','Save changes']),page
        p.reload()
        expect(loc('html')).to_have_attribute('lang','ta')
        loc('[data-act=set_al_en]').first.click()
        expect(loc('html')).to_have_attribute('lang','en')
        route('Saved')
        expect(loc('.gal')).to_contain_text('Adyar Ananda Bhavan')
        route('Wallet')
        expect(loc('.page')).to_contain_text('Compare cards')
        p.close()
