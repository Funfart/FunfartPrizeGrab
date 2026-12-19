from pathlib import Path
from playwright.sync_api import sync_playwright
import threading, http.server, functools, json, os
APP=Path(__file__).resolve().parent.parent; TEST=Path(__file__).parent
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(APP)))
threading.Thread(target=srv.serve_forever,daemon=True).start(); url=f'http://127.0.0.1:{srv.server_port}/'
MOCK=(TEST/'ethers-fixture.js').read_text()
result=[]
def record(t):result.append(t);print(t,flush=True)
def intercept(route):
 u=route.request.url
 if u.startswith(url):return route.continue_()
 headers={'access-control-allow-origin':'*'}
 if 'ethers.umd.min.js' in u:return route.fulfill(content_type='application/javascript',body=MOCK)
 if 'verified-fetch' in u:
  body='''export async function createVerifiedFetch(){return async function(uri){if(uri.endsWith('.json')){const id=uri.match(/(\\d+)\\.json$/)?.[1]||'11';return new Response(JSON.stringify({name:'Fixture Prize '+id,description:'An offline test collectible, not real blockchain metadata.',image:'ipfs://fixture/art.png'}),{headers:{'content-type':'application/json'}});}return new Response('fixture image unavailable',{status:404});}}'''
  return route.fulfill(content_type='application/javascript',headers=headers,body=body)
 if '/helia?' in u:return route.fulfill(content_type='application/javascript',headers=headers,body='export async function createHeliaLight(){return {}}')
 if '/@helia/http?' in u:return route.fulfill(content_type='application/javascript',headers=headers,body='export async function withHTTP(){return {}}')
 return route.fulfill(status=404,headers=headers,body='offline test: external access blocked')
def snap(page):
 return page.evaluate("FunfartShop.snapshot()")
def move_to(page,id):
 # Desktop full-room test: click the cabinet using the current actual camera.
 data=page.evaluate("(id)=>({machine:FunfartShopEngine.machines.find(m=>m.id===id),camera:FunfartShop.snapshot().camera})",id)
 m,c=data['machine'],data['camera']
 box=page.locator('#shop-canvas').bounding_box()
 x=box['x']+(m['x']+m['w']/2-c['x'])*c['scale']+c['ox']
 y=box['y']+(m['y']+m['h']/2-c['y'])*c['scale']+c['oy']
 page.mouse.click(x,y)
 page.wait_for_function("(id)=>FunfartShop.snapshot().near===id",arg=id,timeout=12000)
 page.locator('#proximity-bubble').click()
def inframe(page,sel):
 b=page.locator(sel).bounding_box();w,h=page.viewport_size.values();assert b and b['x']>=-1 and b['y']>=-1 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1,(sel,b,(w,h))
def closed(page):
 page.locator('#close-machine').click()
 page.wait_for_function("!FunfartShop.snapshot().paused")
with sync_playwright() as p:
 options={'headless':True,'args':['--no-sandbox']}
 if os.environ.get('CHROMIUM_EXECUTABLE'): options['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=p.chromium.launch(**options)
 for w,h in [(1440,900),(1366,768),(1280,720),(390,844),(320,568),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w<741);page.route('**/*',intercept)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url,wait_until='load');page.wait_for_function("typeof FunfartShop.snapshot==='function'")
  inframe(page,'#shop-stage');inframe(page,'#status');assert not page.locator('#machine-overlay').is_visible();assert page.locator('#mint-btn').is_disabled()
  assert page.evaluate("({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight})")=={'w':w,'h':h}
  page.locator('#shop-canvas').focus();before=snap(page);page.keyboard.down('ArrowUp');page.wait_for_timeout(450);page.keyboard.up('ArrowUp');after=snap(page);assert after['player']['y']<before['player']['y']-25
  if w<741:
   inframe(page,'#shop-joystick');inframe(page,'#shop-interact')
   j=page.locator('#shop-joystick').bounding_box();before=snap(page)
   page.mouse.move(j['x']+j['width']*.78,j['y']+j['height']*.5);page.mouse.down();page.wait_for_timeout(400);page.mouse.up()
   assert snap(page)['player']['x']>before['player']['x']+15
  page.locator('#open-collection-modal').click();assert page.locator('#collection-modal').is_visible();page.wait_for_function("FunfartShop.snapshot().paused")
  before=snap(page);page.wait_for_timeout(250);after=snap(page);assert before['time']==after['time'] and before['npcs']==after['npcs']
  page.keyboard.press('Escape');assert not page.locator('#collection-modal').is_visible();page.wait_for_function("!FunfartShop.snapshot().paused")
  assert not errors,errors;record(f'PASS {w}×{h}: room layout, keyboard movement, modal freeze and resume');page.close()
 page=browser.new_page(viewport={'width':1440,'height':900});page.route('**/*',intercept)
 page.add_init_script('window.ethereum={request:async({method})=>method==="eth_chainId"?"0x14a34":["0x1111111111111111111111111111111111111111"],on(){}};')
 page.add_init_script("""window.__pad={connected:true,index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.__pad]});""")
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url,wait_until='load');page.wait_for_function("typeof FunfartShop.snapshot==='function'")
 before=snap(page);page.evaluate("window.__pad.axes=[1,0]");page.wait_for_timeout(350);page.evaluate("window.__pad.axes=[0,0]");assert snap(page)['player']['x']>before['player']['x']+20;record('PASS standard gamepad stick movement')
 page.locator('#connect-injected').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Wallet connected")');assert page.locator('#mint-btn').is_enabled()
 move_to(page,'mint');assert page.locator('#panel-mint').is_visible();assert page.evaluate('window.__fixture.mints')==0
 before=snap(page);page.keyboard.down('w');page.wait_for_timeout(250);page.keyboard.up('w');assert before['time']==snap(page)['time'];assert before['player']==snap(page)['player']
 page.evaluate("window.__fixture.delayMs=600");page.locator('#mint-btn').click();page.wait_for_function('document.querySelector("#close-machine").disabled');page.keyboard.press('Escape');assert page.locator('#machine-overlay').is_visible()
 page.wait_for_function('document.querySelector("#status").textContent.includes("Mint confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled');assert page.locator('#result-title').inner_text()=='YOU WON: Fixture Prize 1';assert page.evaluate('window.__fixture.mints')==1;assert page.locator('#tx-link').is_visible();closed(page);record('PASS proximity only, explicit mint, pending-close guard, event reward and resume')
 move_to(page,'redeem');assert page.locator('#panel-redeem').is_visible();page.wait_for_function('!document.querySelector("#redeem-btn").disabled');page.locator('#redeem-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Redemption confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled');assert page.evaluate('window.__fixture.redemptions')==1;closed(page);record('PASS redemption overlay and transaction fixture')
 move_to(page,'burn');assert page.locator('#panel-burn').is_visible();page.locator('#burn-prize-select').select_option('1');page.locator('#burn-amount').fill('2');page.wait_for_function('document.querySelector("#burn-total").textContent==="4 tickets"');page.on('dialog',lambda d:d.accept());page.locator('#burn-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Prize burned and ticket reward")');page.wait_for_function('!document.querySelector("#close-machine").disabled');assert page.evaluate('window.__fixture.lastBurn')==['1','2'];closed(page);record('PASS recycle overlay and transaction fixture')
 move_to(page,'future-a');assert page.locator('#notice-overlay').is_visible();assert 'Coming soon' in page.locator('#notice-body').inner_text();page.locator('#notice-close').click();assert page.evaluate('window.__fixture.mints')==1;record('PASS future machine cannot mint')
 move_to(page,'collection');assert page.locator('#collection-modal').is_visible();assert page.locator('#prize-grid .prize-card:visible').count()==3;page.locator('[data-grid="prize-grid"] [data-page="next"]').click();assert page.locator('[data-grid="prize-grid"] .page-label').inner_text()=='4–6 of 8';page.locator('#close-collection-modal').click();record('PASS physical collection counter and pagination')
 assert not errors,errors;browser.close()
(TEST/'results.txt').write_text('\n'.join(result)+'\n');srv.shutdown()
