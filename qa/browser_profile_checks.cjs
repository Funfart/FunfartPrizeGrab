// Optional actual browser acceptance: local profile API, disposable signature,
// two browser contexts and mocked contract/network. No live RPC.
'use strict';
const {chromium}=require('playwright'),{ethers}=require('ethers'),{createService,ethersAdapters}=require('../server/profile-service.cjs');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'funfart-browser-profile-')),w=ethers.Wallet.createRandom(),addr=w.address.toLowerCase();
let browser,service,server,origin;
const fixture=fs.readFileSync(path.join(__dirname,'ethers-fixture.js'),'utf8').replaceAll('0x1111111111111111111111111111111111111111',addr).replace('getAddress:async()=>wallet','getAddress:async()=>wallet,signMessage:async message=>window.__signProfileMessage(message)');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp'};
async function pageFor(viewport){
 const ctx=await browser.newContext({viewport});const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__signProfileMessage',message=>w.signMessage(message));
 await page.addInitScript(address=>{window.ethereum={request:async({method})=>method==='eth_chainId'?'0x14a34':[address],on(){}};
  window.__pad={connected:true,index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.__pad]});
 },addr);
 await page.route('**/*',async r=>{
  const url=r.request().url();if(url.startsWith(origin+'/'))return r.continue();
  if(url.includes('ethers.umd.min.js'))return r.fulfill({contentType:'application/javascript',body:fixture});
  if(url.includes('verified-fetch'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:'export async function createVerifiedFetch(){return async function(uri){return new Response(JSON.stringify({name:"Fixture NFT",description:"Fixture"}),{headers:{"content-type":"application/json"}})}}'});
  if(url.includes('/helia?'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:'export async function createHeliaLight(){return {}}'});
  if(url.includes('/@helia/http?'))return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:'export async function withHTTP(){return {}}'});
  return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
 });
 await page.goto(origin+'/');await page.waitForFunction(()=>typeof FunfartShop?.snapshot==='function');
 await page.locator('#connect-injected').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Wallet connected'));
 return {ctx,page,errors};
}
async function login(page){await page.locator('#open-player-stats').click();await page.locator('#profile-sign-in').click();await page.waitForFunction(()=>document.querySelector('#stats-profile').textContent.includes('synced'));await page.locator('#stats-close').click();}
async function walkTo(page,id){
 const m=await page.evaluate(id=>({m:FunfartShopEngine.machines.find(m=>m.id===id),c:FunfartShop.snapshot().camera}),id),box=await page.locator('#shop-canvas').boundingBox();
 await page.mouse.click(box.x+(m.m.x+m.m.w/2-m.c.x)*m.c.scale+m.c.ox,box.y+(m.m.y+m.m.h/2-m.c.y)*m.c.scale+m.c.oy);
 await page.waitForFunction(id=>FunfartShop.snapshot().near===id,id,{timeout:15000});await page.locator('#proximity-bubble').click();
}
async function cabinet(page,id){await walkTo(page,id);await page.waitForFunction(()=>FunfartArcadeHost.snapshot().session?.phase==='playing');}
async function pad(page,i){await page.evaluate(i=>window.__pad.buttons[i].pressed=true,i);await page.waitForTimeout(120);await page.evaluate(i=>window.__pad.buttons[i].pressed=false,i);await page.waitForTimeout(300);}
async function tap(page,x,y,logical=400){const b=await page.locator('#claw-canvas').boundingBox(),s=Math.min(b.width/logical,b.height/logical);await page.mouse.click(b.x+(b.width-logical*s)/2+x*s,b.y+(b.height-logical*s)/2+y*s);}
async function checkFit(page,sel){const b=await page.locator(sel).boundingBox(),{width,height}=page.viewportSize();assert.ok(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify({sel,b,width,height}));}
(async()=>{try{
 server=http.createServer((req,res)=>{
  if(req.url.startsWith('/api/arcade/'))return service.handle(req,res);
  const u=new URL(req.url,origin);let file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(!file.startsWith(root+path.sep)||!mime[path.extname(file)]||!fs.existsSync(file)){res.writeHead(404);return res.end();}
  res.writeHead(200,{'content-type':mime[path.extname(file)]});fs.createReadStream(file).pipe(res);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
 service=createService({dbPath:path.join(dir,'profiles.sqlite'),origin,...ethersAdapters(ethers,{getNetwork:async()=>({chainId:84532}),getTransaction:async()=>null,getTransactionReceipt:async()=>null})});
 browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 const one=await pageFor({width:1440,height:900}),p=one.page;
 await login(p);
 await walkTo(p,'desk');await p.waitForFunction(()=>!document.querySelector('#desk-overlay').hidden&&FunfartShop.snapshot().paused);
 const before=await p.evaluate(()=>FunfartShop.snapshot().time);
 for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]){await p.setViewportSize({width,height});await p.waitForTimeout(100);for(const sel of ['#desk-close','#desk-redeem','#desk-recycle'])await checkFit(p,sel);}
 await pad(p,13);assert.equal(await p.evaluate(()=>document.activeElement.id),'desk-redeem');
 await pad(p,0);await p.waitForFunction(()=>!document.querySelector('#machine-overlay').hidden&&document.querySelector('#machine-overlay').dataset.action==='redeem');
 await pad(p,1);await p.waitForFunction(()=>!document.querySelector('#desk-overlay').hidden);
 assert.equal(await p.evaluate(()=>FunfartShop.snapshot().time),before);
 await pad(p,1);await p.waitForFunction(()=>!FunfartShop.snapshot().paused);
 assert.deepEqual(await p.evaluate(()=>[window.__fixture.mints,window.__fixture.redemptions]),[0,0]);
 console.log('PASS desk fits four viewports; controller choose/back and cancel preserve frozen room and do not submit transactions');
 await cabinet(p,'feed-glutt');await p.locator('#claw-drop').click();await p.waitForFunction(()=>FunfartArcadeHost.snapshot().game.objects.length>0);
 const x=await p.evaluate(()=>FunfartArcadeHost.snapshot().game.x);await p.locator('#claw-canvas').focus();await p.keyboard.down('ArrowLeft');await p.waitForTimeout(200);await p.keyboard.up('ArrowLeft');assert.ok(await p.evaluate(()=>FunfartArcadeHost.snapshot().game.x)<x);
 await tap(p,650,500,800);assert.ok(await p.evaluate(()=>FunfartArcadeHost.snapshot().game.x)>550);await p.locator('#claw-close').click();
 await p.waitForFunction(()=>!FunfartShop.snapshot().paused);console.log('PASS actual Feed Glutt cabinet, start, falling objects, keyboard and tap input');
 await cabinet(p,'future-b');
 for(const o of await p.evaluate(()=>FunfartArcadeHost.snapshot().game.items)){
  if(await p.evaluate(id=>FunfartArcadeHost.snapshot().game.items.find(x=>x.id===id).collected,o.id))continue;
  await tap(p,o.x,o.y);await p.waitForFunction(id=>FunfartArcadeHost.snapshot().game.items.find(x=>x.id===id).collected,o.id);
 }
 await tap(p,350,350);await p.waitForFunction(()=>FunfartArcadeHost.snapshot().session.phase==='won');
 await p.locator('#claw-close').click();await p.waitForFunction(()=>!FunfartShop.snapshot().paused);
 await p.locator('#open-player-stats').click();await p.waitForFunction(()=>document.querySelector('#stats-wins').textContent==='1'&&document.querySelector('#stats-profile').textContent.includes('synced'));
 assert.equal(await p.locator('#stats-mints').innerText(),'0');assert.equal(await p.locator('#stats-xp').innerText(),'100 XP');await p.locator('#stats-badges').click();await p.locator('#badge-filter').selectOption('earned');assert.ok((await p.locator('#stats-rows').innerText()).includes('Move to Mint · Rookie'));await p.locator('#stats-leaderboard').click();await p.waitForFunction(()=>document.querySelector('#stats-rows').textContent.includes('1 wins'));
 console.log('PASS actual browser victory automatically synced and reflected in casual ranks');
 const two=await pageFor({width:1440,height:900}),q=two.page;await login(q);await q.locator('#open-player-stats').click();
 await q.waitForFunction(()=>document.querySelector('#stats-wins').textContent==='1'&&document.querySelector('#stats-profile').textContent.includes('synced'));
 assert.equal(await q.locator('#stats-xp').innerText(),'100 XP');await q.locator('#stats-badges').click();await q.locator('#badge-filter').selectOption('earned');assert.ok((await q.locator('#stats-rows').innerText()).includes('Move to Mint · Rookie'));
 for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]){await q.setViewportSize({width,height});await q.waitForTimeout(150);for(const sel of ['#stats-level','#stats-xp-bar','#stats-badge-count','#stats-badges','#badge-filter','#stats-rows','#stats-next'])await checkFit(q,sel);assert.deepEqual(await q.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height]);}
 console.log('PASS same wallet sees 100 XP and collected badges in second context; badge view fits four viewport sizes');
 await q.locator('#stats-leaderboard').click();await q.waitForFunction(()=>document.querySelector('#stats-rows').textContent.includes('1 wins'));await q.locator('#leaderboard-game').selectOption('move-to-mint');
 await q.waitForFunction(()=>document.querySelector('#stats-rows').textContent.includes('1 wins'));
 for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]){await q.setViewportSize({width,height});await q.waitForTimeout(150);for(const sel of ['#stats-close','#stats-leaderboard','#leaderboard-game','#stats-rows','#stats-next'])await checkFit(q,sel);assert.deepEqual(await q.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height]);}
 console.log('PASS second browser context reads same wallet profile; responsive rank filter and pagination fit 4 viewports');
 assert.deepEqual(one.errors,[]);assert.deepEqual(two.errors,[]);
 await one.ctx.close();await two.ctx.close();
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));service?.close();fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
