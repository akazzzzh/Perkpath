"""Browser integration using the real Supabase SDK with local HTTP fixtures. No emails are sent."""
import os,shutil,time,subprocess,json,base64
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect
from urllib.request import urlopen

origin='http://localhost:3223'
provider='https://perkpath-test.supabase.co'
server=subprocess.Popen(['node','server.mjs'],env={**os.environ,'PORT':'3223','VITE_SUPABASE_URL':provider,'VITE_SUPABASE_ANON_KEY':'sb_publishable_test'})
def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().strip('=')
user=dict(id='example-id',email='example@example.org',aud='authenticated',role='authenticated',user_metadata=dict(full_name='Akash Kumar'),app_metadata=dict(provider='google'))
session=dict(access_token=b64({'alg':'HS256'})+'.'+b64({'sub':user['id'],'exp':int(time.time())+3600,'role':'authenticated'})+'.c2ln',refresh_token='test-only',expires_in=3600,token_type='bearer',user=user)
calls=[]
def respond(r):
    req=r.request
    url=urlsplit(req.url)
    h={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':req.headers.get('access-control-request-headers','*'),'Access-Control-Allow-Methods':'POST,GET,PUT,OPTIONS'}
    if req.method=='OPTIONS':return r.fulfill(status=204,headers=h)
    data=req.post_data_json if req.post_data else {}
    path=url.path.split('/')[-1]
    calls.append(path)
    if path=='settings':return r.fulfill(json={'external':{'google':True}},headers=h)
    if path=='authorize':
        q=parse_qs(url.query)
        assert q['provider']==['google'] and q['redirect_to']==[origin+'/'] and q.get('code_challenge')
        return r.fulfill(status=302,headers={'location':origin+'/?code=fixture'})
    if path=='user' and req.method=='PUT': user['user_metadata'].update(data.get('data',{}))
    if path=='logout':return r.fulfill(status=204,headers=h)
    return r.fulfill(json=user if path=='user' else session,headers=h)

try:
    for _ in range(60):
        try:urlopen(origin+'/api/session').close();break
        except OSError:time.sleep(.1)
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
        for mode in ['guest','google']:
            user['user_metadata']={'full_name':'Akash Kumar'}
            p=b.new_page(viewport=dict(width=390 if mode=='guest' else 1360,height=860))
            p.set_default_timeout(5500)
            p.route(provider+'/**',respond)
            errors=[]
            p.on('pageerror',lambda e:(print(e.stack,flush=True),errors.append(e)))
            p.goto(origin)
            loc=p.locator
            expect(loc('#google')).to_be_visible()
            expect(loc('.authForm button')).to_have_count(2)
            expect(loc('#email, #otp')).to_have_count(0)
            expect(loc('body')).not_to_contain_text('For awareness only')
            if mode=='guest':p.click('#guest')
            if mode=='google':p.click('#google')
            for n,step in enumerate(['Language','Cards','Place','Taste'],1):
                p.wait_for_url(origin+'/#Setup'+step)
                expect(loc('[aria-label="Step '+str(n)+' of 4"]')).to_be_visible()
                assert p.evaluate('document.body.scrollWidth<=innerWidth+1'),step
                if step=="Place":
                    expect(loc('.setupActions .b.p')).to_have_attribute("aria-disabled","true")
                    p.click('[data-do=areas]')
                    p.fill('dialog input','Adyar')
                    p.locator('dialog .place').first.click()
                    expect(loc('[data-do=areas]')).to_contain_text("Adyar")
                p.locator('a.b.p').last.click()
            p.wait_for_url(origin+'/#SetupDone')
            p.click('a[href="#Main"]')
            p.wait_for_url(origin+'/#Main')
            expect(loc(".appTour")).to_be_visible()
            p.locator('.tourSkip').click()
            p.reload()
            expect(loc('.page')).to_be_visible()
            if mode!='guest':
                expect(loc('.side .signedProfile')).to_contain_text(user['email'])
                expect(loc('.side .signedProfile')).to_contain_text('Akash Kumar')
                p.evaluate('location.hash="SettingsProfile"')
                expect(loc('#em')).to_have_value(user['email'])
                p.click('.side .signOut')
                expect(loc('#google')).to_be_visible()
                p.reload()
                expect(loc('#google')).to_be_visible()
                p.evaluate("localStorage.removeItem('perkpath_user_example-id');localStorage.removeItem('pp-onboarded-example-id')")
                p.click('#google')
                p.wait_for_url(origin+'/#Main')
                expect(loc('.appTour')).to_have_count(0)
                expect(loc('.setupFrame')).to_have_count(0)
                p.evaluate('location.hash="SetupLanguage"')
                expect(loc('.setupFrame')).to_be_visible()
                p.evaluate('location.hash="SetupPlace"')
                expect(loc('[data-do=areas]')).to_contain_text('Adyar')
                expect(loc('.setupActions .b.p')).not_to_have_attribute('aria-disabled','true')
            else:
                p.evaluate('location.hash="SignIn"')
                p.click('#guest')
                p.wait_for_url(origin+'/#Main')
            p.evaluate('location.hash="DeleteAccount"')
            expect(loc('#dl')).to_be_visible()
            p.fill('#dl','DELETE')
            p.get_by_role('button',name='Delete account',exact=True).click()
            expect(loc('#google')).to_be_visible()
            assert not p.evaluate("localStorage.getItem('pp-onboarded-"+('guest' if mode=='guest' else user['id'])+"')")
            if mode=='guest':p.click('#guest')
            else:p.click('#google')
            for step in ['Language','Cards','Place','Taste']:
                p.wait_for_url(origin+'/#Setup'+step)
                if step=='Place':p.click('[data-act=set_loc_none]')
                p.locator('a.b.p').last.click()
            p.wait_for_url(origin+'/#SetupDone')
            p.click('a[href="#Main"]')
            expect(loc('.appTour')).to_be_visible()
            assert not errors,errors
            print('Passed',mode,calls,flush=True)
            p.close()
        assert 'otp' not in calls and 'verify' not in calls and 'token' in calls and calls.count('logout')==2
finally:
    server.terminate();server.wait()
