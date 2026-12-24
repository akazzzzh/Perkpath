from playwright.sync_api import sync_playwright,expect
import shutil
from collections import Counter
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 for w in [1440,390]:
  p=b.new_page(viewport=dict(width=w,height=900),has_touch=True,permissions=['geolocation'],geolocation={'latitude':13.042,'longitude':80.234,'accuracy':12})
  p.set_default_timeout(4500)
  p.on('pageerror',lambda e:print('ERROR',e.stack,flush=True))
  p.add_init_script("""window.calls=0;const get=navigator.geolocation.getCurrentPosition.bind(navigator.geolocation); navigator.geolocation.getCurrentPosition=(...args)=>{window.calls++;setTimeout(()=>get(...args),450)}""")
  p.goto('http://localhost:3000/#Nearby')
  p.wait_for_selector('.spot')
  def mix(q):return Counter(p.locator(q).evaluate_all('ns=>ns.map(n=>n.dataset.category)'))
  for q in ['.results .list a','.spot']:
   c=mix(q);print(w,q,c,flush=True)
   assert c['fuel']<=3 and len(c)>=5
  point=p.locator('#map').bounding_box()
  p.mouse.move(point['x']+point['width']/2,point['y']+point['height']/2)
  def state():
   return p.evaluate("[window.scrollY,visualViewport.scale,document.querySelector('.leaflet-tile-container').style.transform,document.querySelector('.leaflet-tile').src]")
  def zoom():return p.locator('#map').get_attribute('data-zoom')
  before=state();first=zoom()
  p.mouse.wheel(0,-140)
  p.wait_for_timeout(650)
  print(before,state(),first,zoom(),flush=True)
  assert first!=zoom() and before[:2]==state()[:2]
  second=zoom()
  p.click('.leaflet-control-zoom-out')
  p.wait_for_timeout(650)
  assert second!=zoom() and before[:2]==state()[:2]
  if w==390:
   client=p.context.new_cdp_session(p)
   x=point['x']+point['width']/2
   y=point['y']+point['height']/2
   oldzoom=zoom()
   for dist in [32,42,55,67,82,100]:
    client.send('Input.dispatchTouchEvent',{'type':'touchStart' if dist==32 else 'touchMove','touchPoints':[{'x':x-dist,'y':y,'id':0},{'x':x+dist,'y':y,'id':1}]})
    p.wait_for_timeout(45)
   client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   p.wait_for_timeout(600)
   print('pinch',oldzoom,zoom(),state()[:2],flush=True)
   assert oldzoom!=zoom() and state()[:2]==before[:2]
  beforePlus=zoom()
  p.click('.leaflet-control-zoom-in')
  p.wait_for_timeout(500)
  assert zoom()!=beforePlus and before[:2]==state()[:2]
  p.click('[data-act=set_nf_fuel]')
  assert mix('.results .list a')['fuel']>3
  p.click('[data-act=set_nf_all]')
  prev=p.locator('.results .list').inner_text()
  p.click('[data-do=gps]')
  expect(p.locator('.gpsStatus')).to_contain_text('Finding')
  expect(p.locator('[data-do=areas]')).to_contain_text('Current Location')
  expect(p.locator('.gpsLabel')).to_have_text('You are here')
  assert p.evaluate("window.calls")>=1
  assert p.locator('.results .list').inner_text()!=prev
  dot=p.locator('.gpsDot').bounding_box();mp=p.locator('#map').bounding_box()
  assert abs(dot['x']+10-mp['x']-mp['width']/2)<3 and abs(dot['y']+10-mp['y']-mp['height']/2)<3
  lastRows=p.locator('.results .list').inner_text()
  p.context.set_geolocation(dict(latitude=13.006,longitude=80.257,accuracy=12))
  expect(p.locator('.results .list')).not_to_have_text(lastRows)
  p.click('[data-do=gps]')
  p.context.clear_permissions()
  p.evaluate('() => {navigator.geolocation.getCurrentPosition=(_ok,err)=>err({code:1})}')
  p.click('[data-do=gps]')
  expect(p.locator('.gpsStatus')).to_contain_text('denied')
  expect(p.locator('[data-do=areas]')).to_contain_text('Velachery')
  p.close()
 b.close()
