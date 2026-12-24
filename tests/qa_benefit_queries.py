from playwright.sync_api import sync_playwright,expect
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def go(r):p.goto('http://localhost:3000/#'+r);p.wait_for_timeout(350)
 go('SettingsLook');p.click('[data-act=set_theme_dark]');p.evaluate("let s=JSON.parse(localStorage.getItem('pp-v1-local'));s.cards=['hsbc','signature'];s.demo=true;localStorage.setItem('pp-v1-local',JSON.stringify(s))");p.reload();go('Ask')
 for q in ['Cashback offers?','grosry cshbck?','money back offers']:
  p.fill('#askbox',q);p.press('#askbox','Enter');p.wait_for_timeout(400);text=p.locator('.thread .terms').last.inner_text();print(q,text[:130]);assert 'cashback' in text.lower()
 go('AskTamil');print('Tamil',p.locator('.thread').inner_text()[-300:]);assert p.locator('a[href="#PerkDetail/lounge"]').count()
 go('PerkDetail/lounge');p.get_by_text('Mark one used',exact=True).click();assert '1 visit left' in p.locator('.page').inner_text();assert '1 free visit left' in p.locator('.page').inner_text()
 go('NearbyFilters');expect(p.locator('[data-act=t_on]')).to_have_attribute('aria-label','Card matches only')
 assert not errors,errors
 print('Extra checks passed')
