"""Run against the local preview at port 3000."""
from playwright.sync_api import sync_playwright,expect
import re,shutil
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox'])
    for width in [1440,390]:
        p=b.new_page(viewport={'width':width,'height':860})
        errors=[]
        p.on("pageerror",lambda err: (errors.append(err),print(err)))
        p.set_default_timeout(4500)
        p.goto('http://localhost:3000/#Ask')
        if width==390:
            p.evaluate("location.hash='SettingsLook'")
            p.click('[data-act=set_theme_dark]')
            p.evaluate("location.hash='Ask'")
        box=p.locator('#askbox')
        expect(box).to_be_visible()
        assert not p.locator('.page').get_by_text(re.compile('Saved answers|Decode T&C')).count()
        if width==1440:
            for sample in ['Can I get a discount on books?', 'புத்தகங்களுக்கு தள்ளுபடி கிடைக்குமா?', 'Books-ku discount kidaikuma?']:
                expect(box).to_have_attribute('placeholder',sample,timeout=6000)
        for i,(q,answer) in enumerate([
            ('Can I get a discount on books?','reward points'),
            ('புத்தகங்களுக்கு தள்ளுபடி கிடைக்குமா?', 'புள்ளிகள்'),
            ('Indha book-ku discount irukka?', 'vaangina'),
            ('Books-ku discount kidaikuma?', 'vaangina'),
            ('லவுஞ்ச் அனுமதி எத்தனை இருக்கு?', 'அனுமதிகள்'),
            ('How many lounge visits do I have left?', 'lounge visits left'),
            ('Petrol-ku offer iruka?', 'surcharge waiver')]):
            box.fill(q)
            assert p.locator('.composer.typing').count()
            if i%2: box.press('Enter')
            else: p.click('.composer a[aria-label=Ask]')
            terms=p.locator('.thread .terms')
            expect(terms).to_have_count(i+1)
            reply=terms.last.inner_text()
            print(width,q,reply[:68],flush=True)
            assert answer in reply
            assert not errors
            assert p.evaluate('document.body.scrollWidth<=innerWidth+1')
        p.close()
    b.close()
