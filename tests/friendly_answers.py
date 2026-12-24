from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 p=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']).new_page();p.goto('http://localhost:3000/#Ask');p.wait_for_selector('#askbox')
 for q in ['may i know about disocunts on movie tickets','discounts on books','petrl offers','forex benefits','zaiton offers','சினிமா டிக்கெட் சலுகை','movie ticket offer irukka']:
  p.fill('#askbox',q);p.press('#askbox','Enter');p.wait_for_timeout(220);text=p.locator('.thread .terms').last.inner_text();print(q,text[:140]);assert 'clarify' not in text
  if 'movie tickets' in q:assert 'two ₹400 tickets' in text and '₹400 before booking fees' in text
  if q=='discounts on books':assert 'points' in text and 'pay ₹800' in text
  assert p.locator('.quickReplies button').count()>0
 print('Friendly answers across movies, books, fuel, forex, merchants, Tamil and Tanglish passed')
