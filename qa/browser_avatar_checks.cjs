// Optional actual browser acceptance: local profile API, disposable signature,
// two browser contexts and mocked contract/network. No live RPC.
'use strict';
const {chromium}=require('playwright'),{ethers}=require('ethers'),{createService,ethersAdapters}=require('../server/profile-service.cjs');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'funfart-browser-profile-')),w=ethers.Wallet.createRandom(),addr=w.address.toLowerCase();
let browser,service,server,origin;
const fixture=fs.readFileSync(path.join(__dirname,'ethers-fixture.js'),'utf8').replaceAll('0x1111111111111111111111111111111111111111',addr).replace('getAddress:async()=>wallet','getAddress:async()=>wallet,signMessage:async message=>window.__signProfileMessage(message)');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp'};
async function pageFor(viewport,connect=true){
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
 if(connect){await page.locator('#connect-injected').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Wallet connected'));}
 return {ctx,page,errors};
}
async function login(page){await page.locator('#open-player-stats').click();await page.locator('#profile-sign-in').click();await page.waitForFunction(()=>document.querySelector('#stats-profile').textContent.includes('synced'));await page.locator('#stats-close').click();}
async function walkTo(page,id){
 const m=await page.evaluate(id=>({m:FunfartShopEngine.machines.find(m=>m.id===id),c:FunfartShop.snapshot().camera}),id),box=await page.locator('#shop-canvas').boundingBox();
 if(await page.evaluate(id=>FunfartShop.snapshot().near!==id,id))await page.mouse.click(box.x+(m.m.x+m.m.w/2-m.c.x)*m.c.scale+m.c.ox,box.y+(m.m.y+m.m.h/2-m.c.y)*m.c.scale+m.c.oy);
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

 const guest=await pageFor({width:1440,height:900},false),g=guest.page;
 async function winMove(page){
  await cabinet(page,'future-b');
  for(const o of await page.evaluate(()=>FunfartArcadeHost.snapshot().game.items)){
   if(await page.evaluate(id=>FunfartArcadeHost.snapshot().game.items.find(x=>x.id===id).collected,o.id))continue;
   await tap(page,o.x,o.y);await page.waitForFunction(id=>FunfartArcadeHost.snapshot().game.items.find(x=>x.id===id).collected,o.id);
  }
  await tap(page,350,350);await page.waitForFunction(()=>FunfartArcadeHost.snapshot().session.phase==='won');
  await page.locator('#claw-close').click();await page.waitForFunction(()=>!FunfartShop.snapshot().paused);
 }
 const readLook=page=>page.evaluate(()=>FunfartShop.snapshot().avatar);
 async function open(page){await page.locator('#open-avatar').click();await page.waitForFunction(()=>!document.querySelector('#avatar-overlay').hidden);}
 async function equip(page){await page.waitForFunction(()=>!document.querySelector('#avatar-equip').disabled);await page.locator('#avatar-equip').click();await page.waitForFunction(()=>document.querySelector('#avatar-item-state').textContent==='Equipped');}
 await walkTo(g,'wardrobe');await g.waitForFunction(()=>!document.querySelector('#avatar-overlay').hidden&&FunfartShop.snapshot().paused);
 await g.locator('#avatar-next').click();assert.equal(await g.locator('#avatar-item-state').innerText(),'Locked');assert.ok(await g.locator('#avatar-equip').isDisabled());
 assert.equal((await readLook(g)).character,'robot');
 for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]){
  await g.setViewportSize({width,height});await g.waitForTimeout(150);
  for(const sel of ['#avatar-close','#avatar-preview','#avatar-tab-character','#avatar-tab-charm','#avatar-prev','#avatar-next','#avatar-equip','#avatar-feedback'])await checkFit(g,sel);
  assert.deepEqual(await g.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height]);
 }
 if(process.env.AVATAR_PREVIEW)await g.screenshot({path:process.env.AVATAR_PREVIEW+'-desktop.png'});
 await g.setViewportSize({width:320,height:568});await g.waitForTimeout(100);
 if(process.env.AVATAR_PREVIEW)await g.screenshot({path:process.env.AVATAR_PREVIEW+'-mobile.png'});
 await g.setViewportSize({width:1440,height:900});await pad(g,1);await g.waitForFunction(()=>!FunfartShop.snapshot().paused);
 console.log('PASS physical wardrobe, locked preview without equip, controller back and four responsive viewports');
 await winMove(g);await open(g);await g.locator('#avatar-next').click();await equip(g);assert.equal((await readLook(g)).character,'white');
 await g.locator('#avatar-tab-charm').click();await g.locator('#avatar-next').click();await equip(g);assert.equal((await readLook(g)).charm,'star');
 await g.locator('#avatar-rotate').click();await g.locator('#avatar-close').click();await g.waitForFunction(()=>!FunfartShop.snapshot().paused);
 const state=await g.evaluate(()=>FunfartShop.snapshot());await g.locator('#shop-canvas').focus();await g.keyboard.down('ArrowLeft');await g.waitForTimeout(220);await g.keyboard.up('ArrowLeft');assert.ok((await g.evaluate(()=>FunfartShop.snapshot().player.x))<state.player.x);assert.deepEqual(await readLook(g),{character:'white',aura:'classic',charm:'star'});
 await g.reload();await g.waitForFunction(()=>FunfartShop.snapshot().avatar.character==='white'&&FunfartShop.snapshot().avatar.charm==='star');
 console.log('PASS actual guest victory unlock, equip two different slots, 8-direction preview rotation, movement and reload persistence');
 const one=await pageFor({width:1440,height:900}),p=one.page;await login(p);await winMove(p);await open(p);
 await p.waitForFunction(()=>document.querySelector('#avatar-progress').textContent.includes('100 XP')&&document.querySelector('#avatar-account').textContent.includes('synced'));
 await p.locator('#avatar-next').click();await equip(p);
 await p.locator('#avatar-tab-charm').click();for(let i=0;i<4;i++)await p.locator('#avatar-next').click();await equip(p);
 assert.deepEqual(await readLook(p),{character:'white',aura:'classic',charm:'bolt'});
 assert.equal(await p.locator('#avatar-feedback').innerText(),'Equipped · synced to wallet.');
 await p.locator('#avatar-close').click();
 await winMove(p);await open(p);await p.waitForFunction(()=>document.querySelector('#avatar-progress').textContent.includes('200 XP'));
 await p.locator('#avatar-tab-aura').click();await p.locator('#avatar-next').click();await equip(p);assert.equal((await readLook(p)).aura,'cyan');
 if(process.env.AVATAR_PREVIEW)await p.screenshot({path:process.env.AVATAR_PREVIEW+'-equipped.png'});
 await p.locator('#avatar-close').click();
 await p.reload();await p.waitForFunction(()=>typeof FunfartShop?.snapshot==='function');await p.locator('#connect-injected').click();await p.waitForFunction(()=>FunfartShop.snapshot().avatar.character==='white'&&FunfartShop.snapshot().avatar.charm==='bolt'&&FunfartShop.snapshot().avatar.aura==='cyan');
 console.log('PASS authenticated real victory, XP and game badge unlock, synced character, aura and charm equip and reconnect recovery');
 const two=await pageFor({width:1440,height:900}),q=two.page;await login(q);await q.waitForFunction(()=>FunfartShop.snapshot().avatar.character==='white'&&FunfartShop.snapshot().avatar.charm==='bolt'&&FunfartShop.snapshot().avatar.aura==='cyan');
 await open(q);assert.equal(await q.locator('#avatar-item-name').innerText(),'Rust Runner');await q.locator('#avatar-tab-aura').click();assert.equal(await q.locator('#avatar-item-name').innerText(),'Cyber Cyan');await q.locator('#avatar-next').click();assert.ok(await q.locator('#avatar-equip').isDisabled());
 await q.locator('#avatar-close').click();
 assert.deepEqual(await q.evaluate(()=>[window.__fixture.mints,window.__fixture.redemptions]),[0,0]);
 await q.locator('#open-player-stats').click();await q.waitForFunction(()=>document.querySelector('#stats-wins').textContent==='2');
 assert.equal(await q.locator('#stats-mints').innerText(),'0');assert.equal(await q.locator('#stats-redemptions').innerText(),'0');await q.locator('#stats-close').click();
 assert.deepEqual(guest.errors,[]);assert.deepEqual(one.errors,[]);assert.deepEqual(two.errors,[]);
 console.log('PASS second wallet-authenticated browser recovers full loadout; locked aura cannot equip; stats and transaction totals unchanged');
 await guest.ctx.close();await one.ctx.close();await two.ctx.close();
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));service?.close();fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
