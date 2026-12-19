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
 # If already standing at this machine, select its visible prompt directly.
 # Clicking the cabinet itself can hit the prompt and open it before the
 # test's second click; that is correct UI behavior, not a failed approach.
 page.wait_for_function("!FunfartShop.snapshot().paused")
 if snap(page)['near']!=id:
  page.mouse.click(x,y)
  page.wait_for_function("(id)=>FunfartShop.snapshot().near===id",arg=id,timeout=12000)
 page.locator('#proximity-bubble').click()
def inframe(page,sel):
 b=page.locator(sel).bounding_box();w,h=page.viewport_size.values();assert b and b['x']>=-1 and b['y']>=-1 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1,(sel,b,(w,h))
def closed(page):
 page.locator('#close-machine').click()
 page.wait_for_function("!FunfartShop.snapshot().paused")
def win_claw(page):
 move_to(page,'claw');assert page.locator('#claw-overlay').is_visible();page.wait_for_function("FunfartShop.snapshot().paused")
 before=snap(page);inframe(page,'#claw-canvas');inframe(page,'#claw-drop')
 assert not page.locator('#claw-reward-choices').is_visible()
 page.locator('#claw-canvas').focus();page.keyboard.down('ArrowLeft')
 page.wait_for_function("FunfartClaw.snapshot().x<=355");page.keyboard.up('ArrowLeft')
 page.keyboard.press('Space');page.wait_for_function("FunfartClaw.snapshot().phase==='carry'",timeout=8000)
 page.keyboard.down('ArrowRight');page.wait_for_function("FunfartClaw.snapshot().x>=705");page.keyboard.up('ArrowRight')
 page.keyboard.press('Space');page.wait_for_function("FunfartClaw.snapshot().phase==='win'",timeout=5000)
 assert before['time']==snap(page)['time'] and before['npcs']==snap(page)['npcs']
 assert page.locator('#claw-reward-choices').is_visible()
 inframe(page,'#claw-reward-mint');inframe(page,'#claw-reward-redeem')
 return before
def tap_game(page,x,y):
 box=page.locator('#claw-canvas').bounding_box()
 scale=min(box['width']/400,box['height']/400)
 page.mouse.click(box['x']+(box['width']-400*scale)/2+x*scale,box['y']+(box['height']-400*scale)/2+y*scale)
def win_move_to_mint(page):
 move_to(page,'future-b')
 page.wait_for_function("FunfartArcadeHost.snapshot().session?.phase==='playing'")
 assert page.locator('#claw-title').inner_text()=='Move to Mint'
 before=snap(page);assert before['paused']
 assert not page.locator('#claw-reward-choices').is_visible()
 inframe(page,'#claw-canvas')
 for item in page.evaluate("FunfartArcadeHost.snapshot().game.items"):
  if page.evaluate("(id)=>FunfartArcadeHost.snapshot().game.items.find(p=>p.id===id).collected",item['id']):continue
  tap_game(page,item['x'],item['y'])
  page.wait_for_function("(id)=>FunfartArcadeHost.snapshot().game.items.find(p=>p.id===id).collected",arg=item['id'])
 assert page.evaluate("FunfartArcadeHost.snapshot().game.phase")=='ready'
 assert not page.locator('#claw-reward-choices').is_visible()
 tap_game(page,350,350)
 page.wait_for_function("FunfartArcadeHost.snapshot().session.phase==='won'")
 assert page.locator('#claw-reward-choices').is_visible()
 assert before['time']==snap(page)['time'] and before['npcs']==snap(page)['npcs']
 return before
with sync_playwright() as p:
 options={'headless':True,'args':['--no-sandbox']}
 if os.environ.get('CHROMIUM_EXECUTABLE'): options['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=p.chromium.launch(**options)
 if not os.environ.get('ARCADE_COMBO_ONLY'):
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
   # Collection is now an in-world interaction, not a toolbar shortcut.
   page.locator('#shop-canvas').focus()
   page.keyboard.down('ArrowDown');page.wait_for_function("FunfartShop.snapshot().player.y>=618");page.keyboard.up('ArrowDown')
   page.keyboard.down('ArrowLeft');page.wait_for_function("FunfartShop.snapshot().near==='collection'");page.keyboard.up('ArrowLeft')
   page.keyboard.press('e');assert page.locator('#collection-modal').is_visible();page.wait_for_function("FunfartShop.snapshot().paused")
   before=snap(page);page.wait_for_timeout(250);after=snap(page);assert before['time']==after['time'] and before['npcs']==after['npcs']
   page.keyboard.press('Escape');assert not page.locator('#collection-modal').is_visible();page.wait_for_function("!FunfartShop.snapshot().paused")
   assert not errors,errors;record(f'PASS {w}×{h}: room layout, keyboard movement, modal freeze and resume');page.close()
  page=browser.new_page(viewport={'width':1440,'height':900});page.route('**/*',intercept)
  page.add_init_script('window.ethereum={request:async({method})=>method==="eth_chainId"?"0x14a34":["0x1111111111111111111111111111111111111111"],on(){}};')
  page.add_init_script("""window.__pad={connected:true,index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.__pad]});""")
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url,wait_until='load');page.wait_for_function("typeof FunfartShop.snapshot==='function'")
  before=snap(page);page.evaluate("window.__pad.axes=[1,0]");page.wait_for_timeout(350);page.evaluate("window.__pad.axes=[0,0]");assert snap(page)['player']['x']>before['player']['x']+20;record('PASS standard gamepad stick movement')
  page.locator('#connect-injected').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Wallet connected")');assert page.locator('#mint-btn').is_enabled()
  for cabinet in ['expansion-1','expansion-2','expansion-3']:
   move_to(page,cabinet);assert page.locator('#notice-overlay').is_visible();assert 'Coming soon' in page.locator('#notice-body').inner_text();page.locator('#notice-close').click()
  assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[0,0];record('PASS three disabled expansion cabinets inspect without reward action')
  move_to(page,'mint');assert page.locator('#panel-mint').is_visible();assert page.evaluate('window.__fixture.mints')==0
  before=snap(page);page.keyboard.down('w');page.wait_for_timeout(250);page.keyboard.up('w');assert before['time']==snap(page)['time'];assert before['player']==snap(page)['player']
  page.evaluate("window.__fixture.delayMs=600");page.locator('#mint-btn').click();page.wait_for_function('document.querySelector("#close-machine").disabled');page.keyboard.press('Escape');assert page.locator('#machine-overlay').is_visible()
  page.wait_for_function('document.querySelector("#status").textContent.includes("Mint confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled');assert page.locator('#result-title').inner_text()=='YOU WON: Fixture Prize 1';assert page.evaluate('window.__fixture.mints')==1;assert page.locator('#tx-link').is_visible();closed(page);record('PASS proximity only, explicit mint, pending-close guard, event reward and resume')
  move_to(page,'desk');assert page.locator('#desk-overlay').is_visible();assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[1,0];page.locator('#desk-redeem').click();assert page.locator('#panel-redeem').is_visible();page.locator('#close-machine').click();assert page.locator('#desk-overlay').is_visible();page.locator('#desk-redeem').click();assert page.locator('#panel-redeem').is_visible();page.wait_for_function('!document.querySelector("#redeem-btn").disabled');page.locator('#redeem-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Redemption confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled');assert page.evaluate('window.__fixture.redemptions')==1;closed(page);record('PASS redemption overlay and transaction fixture')
  move_to(page,'desk');assert page.locator('#desk-overlay').is_visible();page.locator('#desk-recycle').click();assert page.locator('#panel-burn').is_visible();page.locator('#burn-prize-select').select_option('1');page.locator('#burn-amount').fill('2');page.wait_for_function('document.querySelector("#burn-total").textContent==="4 tickets"');page.on('dialog',lambda d:d.accept());page.locator('#burn-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Prize burned and ticket reward")');page.wait_for_function('!document.querySelector("#close-machine").disabled');assert page.evaluate('window.__fixture.lastBurn')==['1','2'];closed(page);record('PASS recycle overlay and transaction fixture')
  before=win_claw(page);assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[1,1]
  # Victory chooser must remain visible without page scrolling at phone sizes.
  for width,height in [(320,568),(390,844),(844,390),(1440,900)]:
   page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(200)
   inframe(page,'#claw-reward-mint');inframe(page,'#claw-reward-redeem')
   assert page.evaluate("({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight})")=={'w':width,'h':height}
  record('PASS victory reward choices fit phone portrait, landscape and desktop')
  # A victory is not a mint. Select a review, then change mind before a transaction.
  page.locator('#claw-reward-mint').click();assert page.locator('#panel-mint').is_visible();assert not page.locator('#claw-overlay').is_visible()
  assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[1,1];assert before['time']==snap(page)['time']
  page.keyboard.press('Escape');assert page.locator('#claw-reward-choices').is_visible();assert page.evaluate("FunfartClaw.snapshot().phase")=='win'
  page.locator('#claw-reward-redeem').click();assert page.locator('#panel-redeem').is_visible();assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[1,1]
  page.locator('#close-machine').click();assert page.locator('#claw-reward-choices').is_visible()
  # Controller A on focused reward choice enters review only.
  page.evaluate("window.__pad.buttons[0].pressed=true");page.wait_for_function("!document.querySelector('#machine-overlay').hidden");page.evaluate("window.__pad.buttons[0].pressed=false")
  assert page.locator('#panel-mint').is_visible();assert page.evaluate('window.__fixture.mints')==1
  page.locator('#mint-btn').click();page.wait_for_function('document.querySelector("#close-machine").disabled');page.keyboard.press('Escape');assert page.locator('#machine-overlay').is_visible()
  page.wait_for_function('document.querySelector("#status").textContent.includes("Mint confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled')
  assert page.evaluate('window.__fixture.mints')==2;assert page.locator('#result-title').inner_text()=='YOU WON: Fixture Prize 1';assert before['time']==snap(page)['time'];closed(page)
  record('PASS Claw Grab win, options, reversible review, controller select, paid mint, freeze and resume')
  before=win_claw(page);tickets=page.evaluate('window.__fixture.balances["10"]');page.locator('#claw-reward-redeem').click()
  assert page.evaluate('window.__fixture.redemptions')==1;assert page.locator('#panel-redeem').is_visible()
  page.wait_for_function('!document.querySelector("#redeem-btn").disabled');page.locator('#redeem-btn').click()
  page.wait_for_function('document.querySelector("#status").textContent.includes("Redemption confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled')
  assert page.evaluate('window.__fixture.redemptions')==2;assert page.evaluate('window.__fixture.balances["10"]')==tickets-1;assert before['time']==snap(page)['time'];closed(page)
  record('PASS Claw Grab win, explicit redemption and updated ticket balance')
  before=win_claw(page);page.locator('#claw-restart').click();assert page.evaluate("FunfartClaw.snapshot().phase")=='aim';assert not page.locator('#claw-reward-choices').is_visible()
  page.locator('#claw-close').click();page.wait_for_function("!FunfartShop.snapshot().paused")
  record('PASS winning round can reset or exit without additional transactions')
  before=win_move_to_mint(page);assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[2,2]
  for width,height in [(320,568),(390,844),(844,390),(1440,900)]:
   page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(200)
   inframe(page,'#claw-reward-mint');inframe(page,'#claw-reward-redeem')
   assert page.evaluate("({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight})")=={'w':width,'h':height}
  page.locator('#claw-reward-mint').click();assert 'Move to Mint' in page.locator('#machine-overlay-title').inner_text()
  assert page.evaluate('window.__fixture.mints')==2
  page.locator('#mint-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Mint confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled')
  assert page.evaluate('window.__fixture.mints')==3;assert before['time']==snap(page)['time'];closed(page)
  before=win_move_to_mint(page);tickets=page.evaluate('window.__fixture.balances["10"]')
  page.locator('#claw-reward-redeem').click();assert page.evaluate('window.__fixture.redemptions')==2
  page.wait_for_function('!document.querySelector("#redeem-btn").disabled');page.locator('#redeem-btn').click()
  page.wait_for_function('document.querySelector("#status").textContent.includes("Redemption confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled')
  assert page.evaluate('window.__fixture.redemptions')==3;assert page.evaluate('window.__fixture.balances["10"]')==tickets-1;assert before['time']==snap(page)['time'];closed(page)
  record('PASS Move to Mint tap-to-walk, three collectibles, finish marker, responsive chooser and explicit mint/redemption')
  move_to(page,'collection');assert page.locator('#collection-modal').is_visible();assert page.locator('#prize-grid .prize-card:visible').count()==3;page.locator('[data-grid="prize-grid"] [data-page="next"]').click();assert page.locator('[data-grid="prize-grid"] .page-label').inner_text()=='4–6 of 8';page.locator('#close-collection-modal').click();record('PASS physical collection counter and pagination')
  # Player journal: five wins (three Claw and two Move to Mint), three
  # fixture mints/redemptions (one direct and two game-sourced for each).
  page.locator('#open-player-stats').click();assert page.locator('#stats-overlay').is_visible()
  page.wait_for_function("FunfartShop.snapshot().paused");before=snap(page)
  assert page.locator('#stats-wins').inner_text()=='5'
  assert page.locator('#stats-mints').inner_text()=='3'
  assert page.locator('#stats-redemptions').inner_text()=='3'
  assert 'Claw Grab' in page.locator('#stats-rows').inner_text() and 'Move to Mint' in page.locator('#stats-rows').inner_text()
  assert page.locator('#stats-level').inner_text()=='Lv. 2'
  assert page.locator('#stats-xp').inner_text()=='500 XP'
  page.locator('#stats-badges').click();page.locator('#badge-filter').select_option('earned')
  assert 'First Victory' in page.locator('#stats-rows').inner_text()
  assert 'Arcade Regular' in page.locator('#stats-rows').inner_text()
  assert 'Collected' in page.locator('#stats-rows').inner_text()
  page.locator('#stats-history').click();page.locator('#stats-filter').select_option('mint')
  assert page.locator('#stats-page').inner_text()=='1–3 of 3'
  assert page.locator('#stats-rows a').count()==3
  for width,height in [(320,568),(390,844),(844,390),(1440,900)]:
   page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(150)
   for sel in ['#stats-close','#stats-rows','#stats-filter','#stats-prev','#stats-next']:inframe(page,sel)
   assert page.evaluate("({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight})")=={'w':width,'h':height}
  assert before['time']==snap(page)['time'] and before['npcs']==snap(page)['npcs']
  page.locator('#stats-scope').select_option('guest');assert page.locator('#stats-wins').inner_text()=='0' and page.locator('#stats-xp').inner_text()=='0 XP'
  page.locator('#stats-scope').select_option('current');assert page.locator('#stats-wins').inner_text()=='5'
  page.keyboard.press('Escape');page.wait_for_function("!FunfartShop.snapshot().paused")
  record('PASS player journal statistics, filters, responsive pagination, profile scope and pause/resume')
  page.reload(wait_until='load');page.wait_for_function("typeof FunfartShop.snapshot==='function'")
  page.locator('#connect-injected').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Wallet connected")')
  page.locator('#open-player-stats').click();assert page.locator('#stats-wins').inner_text()=='5' and page.locator('#stats-mints').inner_text()=='3' and page.locator('#stats-level').inner_text()=='Lv. 2'
  page.locator('#stats-close').click();record('PASS journal persists through browser reload and wallet reconnect')
  assert not errors,errors;page.close()
  # Independent no-wallet browser test: play and win without a token gate.
  page=browser.new_page(viewport={'width':1440,'height':900});page.route('**/*',intercept)
  page.goto(url,wait_until='load');page.wait_for_function("typeof FunfartShop.snapshot==='function'")
  assert page.locator('#mint-btn').is_disabled()
  win_move_to_mint(page);page.locator('#claw-reward-mint').click();assert page.locator('#mint-btn').is_disabled()
  page.keyboard.press('Escape');assert page.locator('#claw-reward-choices').is_visible()
  page.locator('#claw-close').click();page.wait_for_function("!FunfartShop.snapshot().paused")
  page.locator('#open-player-stats').click();assert page.locator('#stats-wins').inner_text()=='1'
  assert page.locator('#stats-mints').inner_text()=='0' and page.locator('#stats-redemptions').inner_text()=='0'
  page.locator('#stats-close').click()
  page.close();record('PASS Move to Mint playable without wallet; guest victory recorded; transaction still requires wallet connection')
 # Swap in the retained developer sample only in this independent fixture.
 # Do not edit the user's manifest or deployment.
 page=browser.new_page(viewport={'width':1440,'height':900})
 def intercept_demo(route):
  if route.request.url==url+'arcade-registry.js':
   registry=(APP/'arcade-registry.js').read_text()
   enabled=registry.replace("id:'future-b',gameId:'move-to-mint',enabled:true","id:'future-b',gameId:'combo-demo',enabled:true",1).replace("title:'Move to Mint',label:'MOVE TO MINT',sub:'Collect three items and unlock reward choices'","title:'Combo Challenge',label:'COMBO',sub:'Play the combo challenge'",1).replace("artFile:'cabinet-move-to-mint.png'","artFile:null",1).replace("script:'games/move-to-mint.js'","script:'games/combo-demo.js'",1)
   assert registry!=enabled
   return route.fulfill(content_type='application/javascript',body=enabled)
  return intercept(route)
 page.route('**/*',intercept_demo)
 page.add_init_script('window.ethereum={request:async({method})=>method==="eth_chainId"?"0x14a34":["0x1111111111111111111111111111111111111111"],on(){}};')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url,wait_until='load');page.wait_for_function("typeof FunfartShop.snapshot==='function'")
 assert page.evaluate("FunfartShopEngine.machines.find(m=>m.id==='future-b').action")=='game'
 page.locator('#connect-injected').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Wallet connected")')
 def combo_win():
  move_to(page,'future-b')
  page.wait_for_function("FunfartArcadeHost.snapshot().session?.phase==='playing'")
  assert page.locator('#claw-title').inner_text()=='Combo Challenge'
  assert not page.locator('#claw-reward-choices').is_visible()
  page.locator('#claw-canvas').focus()
  for key,expr in [('ArrowLeft','<=195'),('ArrowRight','>=615'),('ArrowLeft','<=405')]:
   page.keyboard.down(key);page.wait_for_function('FunfartArcadeHost.snapshot().game.x'+expr);page.keyboard.up(key);page.keyboard.press('Space')
  page.wait_for_function("FunfartArcadeHost.snapshot().session.phase==='won'")
  assert page.locator('#claw-reward-choices').is_visible()
 combo_win();assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[0,0]
 page.locator('#claw-reward-mint').click();assert 'Combo Challenge' in page.locator('#machine-overlay-title').inner_text();assert page.evaluate('window.__fixture.mints')==0
 page.locator('#mint-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Mint confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled');closed(page)
 combo_win();assert page.evaluate('window.__fixture.redemptions')==0
 page.locator('#claw-reward-redeem').click();page.wait_for_function('!document.querySelector("#redeem-btn").disabled')
 page.locator('#redeem-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Redemption confirmed!")');page.wait_for_function('!document.querySelector("#close-machine").disabled');closed(page)
 assert page.evaluate('[window.__fixture.mints,window.__fixture.redemptions]')==[1,1]
 assert not errors,errors;record('PASS opt-in Combo game module loads via registry; shares both unchanged transaction reviews');browser.close()
(TEST/'avatar-browser-regression-results.txt').write_text('\n'.join(result)+'\n');srv.shutdown()
