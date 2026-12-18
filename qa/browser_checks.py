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
def layout(page):
 return page.evaluate('''() => ({viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],stage:document.querySelector('.machine').getBoundingClientRect().height,activity:document.querySelector('.activity-bar').getBoundingClientRect().bottom,body:document.querySelector('.panel-body').getBoundingClientRect().height,scroll:document.querySelector('.panel-body').scrollHeight})''')
def inframe(page,sel):
 box=page.locator(sel).bounding_box(); w,h=page.viewport_size.values();assert box and box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(sel,box,(w,h))
with sync_playwright() as p:
 options={'headless':True,'args':['--no-sandbox']}
 if os.environ.get('CHROMIUM_EXECUTABLE'): options['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=p.chromium.launch(**options)
 for w,h in [(1440,900),(1366,768),(1280,720),(390,844),(320,568),(844,390)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);page.route('**/*',intercept); errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.goto(url,wait_until='load');page.wait_for_timeout(250)
  assert page.locator('#arcade').is_visible(); assert page.locator('#mint-btn').is_disabled(); assert page.locator('#redeem-btn').is_disabled();assert page.locator('#burn-btn').is_disabled()
  machine=page.locator('.machine').bounding_box()
  for tab,action in [('mint','#mint-btn'),('redeem','#redeem-btn'),('burn','#burn-btn')]:
   page.locator('#action-'+tab).click();assert page.locator('#panel-'+tab).is_visible();inframe(page,action);inframe(page,'#open-collection-modal');inframe(page,'#connect-injected');inframe(page,'#refresh-btn');inframe(page,'#status')
   assert page.locator('.machine').bounding_box()==machine, ('stage moved',w,h,tab)
   l=layout(page);assert l['document']==[w,h],l;assert l['stage']>45,l;assert l['body']>20,l
   if (w,h) in [(1440,900),(390,844)]:page.screenshot(path=str(TEST/f'{w}x{h}-{tab}.png'))
  page.locator('#action-burn').press('ArrowRight');assert page.locator('#action-mint').get_attribute('aria-selected')=='true'
  page.locator('#open-collection-modal').click();assert page.locator('#collection-modal').is_visible();assert page.locator('#app-shell').evaluate('(el)=>el.inert');page.locator('#tab-your-nfts').click();assert page.locator('#panel-your-nfts').is_visible();page.keyboard.press('Escape');assert not page.locator('#collection-modal').is_visible();assert page.locator('#open-collection-modal').evaluate('(el)=>document.activeElement===el')
  page.locator('#show-title-screen').click();assert page.locator('#start-screen').is_visible();page.locator('#start-screen').press('Enter');assert page.locator('#arcade').is_visible()
  page.locator('#refresh-btn').click();assert 'Connect a wallet' in page.locator('#status').inner_text();assert not errors,errors
  record(f'PASS viewport {w}x{h}: no page scroll, all action CTAs in view, fixed stage, title art, keyboard tabs, collection close/focus, disconnected refresh');page.close()
 page=browser.new_page(viewport={'width':1440,'height':900});page.route('**/*',intercept)
 page.add_init_script('window.ethereum={request:async({method})=>method==="eth_chainId"?"0x14a34":["0x1111111111111111111111111111111111111111"],on(){}};')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url,wait_until='load');page.locator('#connect-injected').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Wallet connected")');assert page.locator('#price-value').inner_text()=='0.001 ETH';assert page.locator('#mint-btn').is_enabled()
 page.locator('#open-collection-modal').click();assert page.locator('#prize-grid .prize-card:visible').count()==3;assert page.locator('[data-grid="prize-grid"] .page-label').inner_text()=='1–3 of 8';page.locator('[data-grid="prize-grid"] [data-page="next"]').click();assert page.locator('[data-grid="prize-grid"] .page-label').inner_text()=='4–6 of 8';page.locator('[data-grid="prize-grid"] [data-page="next"]').click();assert page.locator('#prize-grid .prize-card:visible').count()==2;assert page.locator('[data-grid="prize-grid"] [data-page="next"]').is_disabled();page.locator('#tab-your-nfts').click();assert page.locator('#wallet-inventory .prize-card:visible').count()==3;page.screenshot(path=str(TEST/'collection.png'));page.locator('#close-collection-modal').click();record('PASS offline connected inventory: contract stats, 8 prizes, desktop collection pagination and owned tab')
 page.locator('#mint-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Mint confirmed!")');assert page.locator('#result-title').inner_text()=='YOU WON: Fixture Prize 1';assert page.locator('#reward-slot').is_visible();assert page.evaluate('window.__fixture.mints')==1;assert page.locator('#tx-link').is_visible();record('PASS fixture mint: correct price, one invocation, PrizeMinted event reveal and explorer link');page.screenshot(path=str(TEST/'reward.png'))
 page.locator('#action-redeem').click();page.wait_for_function('!document.querySelector("#redeem-btn").disabled');page.locator('#redeem-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Redemption confirmed!")');assert page.evaluate('window.__fixture.redemptions')==1;assert page.locator('#result-title').inner_text()=='REDEEMED: Fixture Prize 11';assert page.locator('#reward-slot').is_visible();record('PASS fixture redeem: token #10 amount 1 for #11, confirmation and reward reveal')
 page.locator('#action-burn').click();page.locator('#burn-prize-select').select_option('1');page.locator('#burn-amount').fill('2');page.wait_for_function('document.querySelector("#burn-total").textContent==="4 tickets"');page.on('dialog',lambda d:d.accept());page.locator('#burn-btn').click();page.wait_for_function('document.querySelector("#status").textContent.includes("Prize burned and ticket reward")');assert page.evaluate('window.__fixture.lastBurn')==['1','2'];assert page.evaluate('window.__fixture.burns')==1;assert page.locator('#burn-tx-link').is_visible();record('PASS fixture burn: selection, quantity, ticket total, confirmation, one invocation and explorer link')
 assert not errors,errors;browser.close()
(TEST/'results.txt').write_text('\n'.join(result)+'\n');srv.shutdown()
