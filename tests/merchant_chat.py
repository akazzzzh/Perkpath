from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);p=b.new_page();p.set_default_timeout(5000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:3000/#Ask');p.wait_for_selector('#askbox')
 for q,expected in [('offers in zaitoon','₹680'),('any deals at A2B?','₹720'),('zaiton offers','₹680'),('ஜைட்டுன் சலுகை இருக்கா','₹680'),('zaiton la offer irka','₹680')]:
  p.fill('#askbox',q);p.press('#askbox','Enter');p.wait_for_timeout(250)
  text=p.locator('.thread .terms').last.inner_text();print(q,text[:140]);assert expected in text
  assert p.locator('.askplaces a').count()==0
 assert 'kidaikkum' in text
 p.locator('.quickReplies button').first.click();p.wait_for_timeout(150);p.fill('#askbox','₹800');p.press('#askbox','Enter');p.wait_for_timeout(150);assert '₹680' in p.locator('.thread .terms').last.inner_text()
 p.fill('#askbox','offers in zaitoon');p.press('#askbox','Enter');p.wait_for_timeout(150);p.locator('.quickReplies button').nth(1).click();p.wait_for_timeout(150);assert p.locator('.askplaces').last.locator('a').count()
 p.evaluate("let s=JSON.parse(localStorage.getItem('pp-v1-local')||'{}');s.cards=[];s.demo=false;localStorage.setItem('pp-v1-local',JSON.stringify(s))")
 p.reload();p.wait_for_selector('#askbox');p.fill('#askbox','zaitoon offers');p.press('#askbox','Enter');p.wait_for_timeout(200);text=p.locator('.thread .terms').last.inner_text();assert '15%' not in text and 'confirmed offer' in text
 assert not errors,errors
 print('Merchant conversation, math, languages, typos, follow-ups and empty wallet checks passed')
