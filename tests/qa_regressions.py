"""Targeted QA regression checks against localhost:3000."""
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def go(route):
  p.goto('http://localhost:3000/#'+route);p.wait_for_timeout(350)
 go('AskFood')
 assert p.locator('.thread .terms').count()==1
 p.get_by_text('Save answer',exact=True).click();go('Saved');assert 'Where should I eat' in p.locator('body').inner_text()
 p.evaluate('''let s=JSON.parse(localStorage.getItem('pp-v1-local'));s.cards=[];s.demo=false;localStorage.setItem('pp-v1-local',JSON.stringify(s))''')
 p.reload();go('AskFood')
 text=p.locator('.thread').inner_text();assert 'IDFC' not in text and 'SBI' not in text,text
 links=p.locator('.askplaces a').evaluate_all('(els)=>els.map(x=>x.hash)')
 for link in links:go(link[1:]);assert 'moved or ended' not in p.locator('body').inner_text()
 go('SetupPlace');p.click('[data-act=set_loc_none]');assert not p.get_by_text('How far will you go?',exact=True).is_visible()
 go('Nearby');assert 'within' not in p.locator('.page').inner_text();assert 'Choose a location' in p.locator('.page').inner_text()
 saved=p.evaluate("JSON.parse(localStorage.getItem('pp-v1-local')).cfg");assert 'area' not in saved and saved['loc']=='none'
 go('SetupLanguage');p.click('[data-act=set_l_ta]');assert p.title()=='Perkpath · மொழி அமைப்பு';p.click('[data-act=set_l_en]')
 go('Main');p.locator('a[href="#Search"]').first.click();p.wait_for_timeout(250);p.keyboard.press('Escape');p.wait_for_timeout(250);assert p.evaluate('document.activeElement.hash')=='#Search'
 p.set_viewport_size({'width':390,'height':844});go('CardDetail/wow');assert 'SBI Student Plus' not in p.locator('body').inner_text()
 go('CardRemove/wow');expect(p.locator('.modal')).to_have_attribute('aria-label','Remove IDFC FIRST WOW?')
 go('Ask');p.fill('#askbox','hi');p.press('#askbox','Enter');p.get_by_text('Something’s wrong',exact=True).last.click();p.wait_for_timeout(350);assert 'Answer Feedback' in p.locator('.modal').inner_text();assert 'Bad Tamil' in p.locator('.modal').inner_text()
 assert not errors,errors
 print('QA regression checks passed')
