from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for cards in (['student','wow'],['hsbc'],[]):
  p=b.new_page();p.goto('http://localhost:3000/#SettingsLook');p.wait_for_selector('[data-act=set_theme_dark]');p.click('[data-act=set_theme_dark]');p.evaluate('''cards=>{let s=JSON.parse(localStorage.getItem('pp-v1-local'));s.cards=cards;localStorage.setItem('pp-v1-local',JSON.stringify(s));}''',cards);p.goto('http://localhost:3000/#Ask');p.reload();p.wait_for_selector('#askbox')
  for q in ['grocery','grosry','grosry cshbck?','malikai offers','மளிகெ சலுகை']:
   p.fill('#askbox',q);p.press('#askbox','Enter');p.wait_for_timeout(180);text=p.locator('.thread .terms').last.inner_text();assert text and 'clarify' not in text
   if q=='grosry':
    assert 'I understood that as “grocery”' in text
    assert ('grocery cashback' in text.lower()) if cards==['hsbc'] else 'confirmed grocery' in text
   print(cards,q,text[:95])
 print('Spelling-to-answer checks passed with sample cards, HSBC and an empty wallet.')
