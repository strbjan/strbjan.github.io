"""Synthetic browser regressions for Vienna date rollover. No real diary or auth traffic."""
import argparse
from pathlib import Path
from datetime import datetime
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from threading import Thread
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--root',type=Path,required=True);p.add_argument('--chromium',required=True);p.add_argument('--baseline',action='store_true');a=p.parse_args()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(a.root)));origin=f'http://127.0.0.1:{srv.server_port}';Thread(target=srv.serve_forever,daemon=True).start()
fixture={'calorie_goal':2400,'protein_goal':160,'water_goal':2000,'carb_goal':250,'fat_goal':80,'height_cm':180.5,'weight_kg':80.2}
def stamp(s):return datetime.fromisoformat(s.replace('Z','+00:00'))
def entry(day):return {'id':day,'logged_on':day,'logged_at':'10:00:00','meal_slot':'breakfast','label':'Fixture '+day,'portion_text':'1 synthetic serving','calories':int(day[-2:])*100,'protein_g':10,'carbs_g':12,'fat_g':4,'water_ml':0,'source':'estimate'}
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-background-networking'])
  for width in (390,1365):
   for scenario in ('one-night','two-nights','midnight-throttle','history-then-today','modal','in-flight','water-in-flight'):
    ctx=browser.new_context(viewport={'width':width,'height':844 if width==390 else 900},is_mobile=width==390,has_touch=width==390,timezone_id='America/Los_Angeles')
    page=ctx.new_page();start='2027-01-01T22:59:50Z' if scenario=='midnight-throttle' else '2027-01-02T08:00:00Z' if scenario=='history-then-today' else '2027-01-01T08:00:00Z'
    page.clock.set_fixed_time(stamp(start));days=[];writes=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
     url=r.request.url
     if url.startswith(origin+'/'):return r.continue_()
     if not url.startswith('https://wewyqtqqlaecbqsndqvj.supabase.co/'):return r.abort()
     h={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS','access-control-allow-headers':'apikey,authorization,content-type,prefer'}
     if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=h)
     if '/auth/v1/token' in url:return r.fulfill(status=200,headers=h,json={'access_token':'fixture-token','refresh_token':'fixture-refresh-token','expires_in':3600})
     if '/nutrition_settings' in url:return r.fulfill(status=200,headers=h,json=[fixture])
     if '/nutrition_entries' in url:
      if r.request.method=='POST':
       writes.append(r.request.post_data_json)
       if scenario=='water-in-flight':page.clock.set_fixed_time(stamp('2027-01-03T08:00:00Z'));page.evaluate("window.dispatchEvent(new Event('focus'))")
       return r.fulfill(status=204,headers=h)
      d=parse_qs(urlparse(url).query)['logged_on'][-1][4:];days.append(d)
      if scenario=='in-flight' and len(days)==2:page.clock.set_fixed_time(stamp('2027-01-03T08:00:00Z'));page.evaluate("window.dispatchEvent(new Event('focus'))")
      return r.fulfill(status=200,headers=h,json=[entry(d)])
     return r.abort()
    ctx.route('**/*',route);page.goto(origin);page.locator('#email').fill('fixture@example.invalid');page.locator('#password').fill('fixture-password');page.locator('#loginButton').click()
    def settled(d):
     page.wait_for_function("d=>document.querySelector('#datePicker').value===d&&!document.querySelector('#refresh').disabled&&document.querySelector('#entries').textContent.includes('Fixture '+d)",arg=d,timeout=5000)
    initial='2027-01-02' if scenario=='history-then-today' else '2027-01-01';settled(initial)
    def focus():page.evaluate("window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'))")
    if scenario=='history-then-today':
     page.locator('#prev').click();settled('2027-01-01');page.clock.set_fixed_time(stamp('2027-01-03T08:00:00Z'));focus();settled('2027-01-01');page.locator('#today').click();settled('2027-01-03');page.clock.set_fixed_time(stamp('2027-01-05T08:00:00Z'));focus();want='2027-01-03' if a.baseline else '2027-01-05'
    elif scenario=='modal':
     page.locator('#settings').click();page.clock.set_fixed_time(stamp('2027-01-03T08:00:00Z'));focus();assert len(days)==1;page.locator('#closeGoal').click();want='2027-01-01' if a.baseline else '2027-01-03'
    elif scenario=='in-flight':
     page.locator('#refresh').click();want='2027-01-01' if a.baseline else '2027-01-03'
    elif scenario=='water-in-flight':
     page.locator('[data-water]').first.click();want='2027-01-01' if a.baseline else '2027-01-03'
    else:
     end={'one-night':'2027-01-02T08:00:00Z','two-nights':'2027-01-03T08:00:00Z','midnight-throttle':'2027-01-01T23:00:05Z'}[scenario];page.clock.set_fixed_time(stamp(end));focus();want='2027-01-02' if scenario=='one-night' or (scenario=='midnight-throttle' and not a.baseline) else '2027-01-01' if a.baseline else '2027-01-03'
    settled(want);page.wait_for_timeout(150)
    assert page.locator('#datePicker').input_value()==want
    if not a.baseline and scenario!='history-then-today':assert days.count(want)==1,(scenario,days)
    if scenario=='history-then-today' and not a.baseline:assert days.count('2027-01-05')==1,days
    if scenario=='water-in-flight':assert len(writes)==1 and writes[0]['logged_on']=='2027-01-01',writes
    assert not errors,errors
    print(width,scenario,'selected',want,'queries',days,flush=True);ctx.close()
  browser.close()
finally:srv.shutdown();srv.server_close()
