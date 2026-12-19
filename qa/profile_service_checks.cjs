'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const {ethers}=require('ethers'),{createService,ethersAdapters,CHAIN,CONTRACT}=require('../server/profile-service.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'funfart-profile-')),dbPath=path.join(dir,'test.sqlite');
const A=ethers.Wallet.createRandom(),B=ethers.Wallet.createRandom(),a=A.address.toLowerCase(),b=B.address.toLowerCase();
const iface=new ethers.utils.Interface(['function mint() payable','function redeem(uint256[] ticketIds,uint256[] amounts,uint256 prizeTokenId)','event PrizeMinted(address indexed recipient,uint256 indexed tokenId,uint256 indexed mintNumber,uint256 pricePaid)']);
const hashes=[1,2,3,4,5].map(n=>'0x'+n.toString(16).padStart(64,'0')),txs=new Map(),receipts=new Map();
function fixture(h,w,kind,opts={}){
 const data=kind==='mint'?iface.encodeFunctionData('mint'):iface.encodeFunctionData('redeem',[[10],[1],11]);
 const ev=iface.encodeEventLog(iface.getEvent('PrizeMinted'),[w,8,1,1]);
 txs.set(h,{hash:h,from:w,to:CONTRACT,chainId:CHAIN,data,value:0,...opts.tx});
 receipts.set(h,{transactionHash:h,from:w,to:CONTRACT,status:1,logs:kind==='mint'?[{address:CONTRACT,...ev}]:[],...opts.receipt});
}
fixture(hashes[0],a,'mint');fixture(hashes[1],a,'redeem');fixture(hashes[2],b,'mint');fixture(hashes[3],a,'mint',{receipt:{status:0}});fixture(hashes[4],a,'mint',{receipt:{logs:[]}});
const provider={getNetwork:async()=>({chainId:CHAIN}),getTransaction:async h=>txs.get(h),getTransactionReceipt:async h=>receipts.get(h)};
const adapter=ethersAdapters(ethers,provider);
let service,server,origin,now=Date.now();
async function launch(port=0){
 server=http.createServer((req,res)=>service.handle(req,res));await new Promise(r=>server.listen(port,'127.0.0.1',r));
 origin='http://127.0.0.1:'+server.address().port;
 service=createService({dbPath,origin,...adapter,clock:()=>now});
}
async function stop(){await new Promise(r=>server.close(r));service.close();}
async function api(route,body,cookie,otherOrigin=origin){const r=await fetch(origin+'/api/arcade/'+route,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{origin:otherOrigin,'content-type':'application/json'}),...(cookie?{cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],setCookie:r.headers.get('set-cookie')};}
async function challenge(w){const r=await api('challenge',{wallet:w});assert.equal(r.status,200);return r.data;}
async function login(w){const c=await challenge(w.address),r=await api('login',{wallet:w.address,id:c.id,signature:await w.signMessage(c.message)});assert.equal(r.status,200);assert.match(r.setCookie,/HttpOnly; SameSite=Strict/);return r.cookie;}
const source={gameId:'claw',title:'untrusted title'};
const win=(id,w=a,g=source)=>({profile:w,type:'victory',key:'win:'+id,at:now,source:g});
const claim=(h,w=a)=>({profile:w,type:'mint',key:'tx:'+h,txHash:h,at:now,source,tokenId:'9999'});
(async()=>{try{
 await launch();
 assert.equal((await api('challenge',{wallet:a},null,'https://evil.invalid')).status,403);
 assert.equal((await api('profile?wallet='+a)).status,401);
 let c=await challenge(a);let signature=await B.signMessage(c.message);
 assert.equal((await api('login',{wallet:a,id:c.id,signature})).status,401);
 assert.equal((await api('login',{wallet:a,id:c.id,signature:await A.signMessage(c.message)})).status,401);
 c=await challenge(a);now+=301000;assert.equal((await api('login',{wallet:a,id:c.id,signature:await A.signMessage(c.message)})).status,401);
 const cookieA=await login(A),cookieB=await login(B);
 assert.equal((await api('profile?wallet='+b,undefined,cookieA)).status,403);
 assert.equal((await api('sync',{wallet:b,events:[win('stolen',b)]},cookieA)).status,403);
 console.log('PASS real EIP-191 signatures, wrong wallet/expired/replayed challenge denial, same-origin and session isolation');
 let r=await api('sync',{wallet:a,events:[win('one'),win('one'),win('two',a,{gameId:'feed-glutt'}),win('bad',a,{gameId:'unknown'}),claim(hashes[0]),claim(hashes[0]),claim(hashes[1]),claim(hashes[2]),claim(hashes[3]),claim(hashes[4])]},cookieA);
 assert.equal(r.status,200);assert.equal(r.data.profile.victories,2);assert.equal(r.data.profile.mints,1);assert.equal(r.data.profile.redemptions,1);
 assert.equal(r.data.profile.progression.xp,200);assert.equal(r.data.profile.progression.earned,4);
 assert.equal(r.data.profile.ticketsUsed,'1');assert.equal(r.data.profile.history.find(e=>e.type==='mint').tokenId,'8');assert.equal(r.data.profile.history.find(e=>e.type==='redeem').tokenId,'11');assert.equal(r.data.profile.history.find(e=>e.source?.gameId==='claw').source.title,'Claw Grab');
 assert.equal(r.data.results.filter(x=>x.status==='retry').length,3);
 console.log('PASS canonical Ethers ABI receipt interpretation, forged token/type ignored, failed/wrong-wallet/eventless claims excluded; round and tx deduplication');
 const secondDevice=await login(A);r=await api('profile?wallet='+a,undefined,secondDevice);assert.equal(r.data.victories,2);assert.equal(r.data.history.length,4);assert.equal(r.data.progression.xp,200);assert.equal(r.data.progression.earned,4);
 await api('sync',{wallet:b,events:[win('b1',b),claim(hashes[2],b)]},cookieB);
 r=await api('leaderboard?game=all');assert.equal(r.data.rows[0].wallet,a);assert.equal(r.data.rows[0].victories,2);assert.equal(r.data.rows[1].wallet,b);
 r=await api('leaderboard?game=feed-glutt');assert.equal(r.data.rows.length,1);assert.equal(r.data.rows[0].wallet,a);
 console.log('PASS independent device sessions, shared per-wallet stats, actual ranked all-game/per-game casual leaderboard');
 await stop();service=null;await launch();
 r=await api('profile?wallet='+a,undefined,secondDevice);assert.equal(r.data.history.length,4);assert.equal(r.data.mints,1);
 r=await api('sync',{wallet:a,events:[win('one'),claim(hashes[0])]},secondDevice);assert.equal(r.data.profile.history.length,4);assert.equal(r.data.profile.progression.xp,200);assert.equal(r.data.profile.progression.earned,4);
 assert.equal((await api('logout',{},secondDevice)).status,200);assert.equal((await api('profile?wallet='+a,undefined,secondDevice)).status,401);
 assert.equal((await api('profile?wallet='+a,undefined,cookieA)).status,200);
 console.log('PASS SQLite restart persistence, idempotent import after restart, revocable independent sessions');
 // Use the production frontend client from two isolated device environments;
 // only the browser cookie transport is emulated by per-device fetch wrappers.
 const vm=require('node:vm'),code=fs.readFileSync(path.join(__dirname,'../arcade-profile.js'),'utf8'),registry=require('../arcade-registry.js');
 function device(events=[]){
  let cookie='',w=a;const root={};vm.runInNewContext(code,{window:root,AbortSignal,setTimeout,clearTimeout});
  const client=root.FunfartArcadeProfile.create({journal:{snapshot:()=>({history:events})},registry,getAccount:()=>w,getSigner:()=>A,
   request:async(url,options)=>{const headers={...options.headers,...(cookie?{cookie}:{}),...(options.method==='POST'?{origin}:{})};
    const r=await fetch(origin+'/'+url,{...options,headers});if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return r;},onUpdate(){}});
  return {client,events,setWallet(v){w=v;}};
 }
 const eventually=async fn=>{for(let i=0;i<150;i++){if(fn())return;await new Promise(r=>setTimeout(r,20));}throw Error('Client sync timeout');};
 const d1=device([win('client-one',a,{gameId:'feed-glutt'})]);await d1.client.check();assert.equal(d1.client.state().authenticated,false);
 await d1.client.login();await eventually(()=>d1.client.snapshot(a)?.victories===3&&!d1.client.state().busy);
 const d2=device();await d2.client.login();await eventually(()=>d2.client.snapshot(a)?.victories===3&&!d2.client.state().busy);
 d1.events.push(win('client-two'));d1.client.changed();await eventually(()=>d1.client.snapshot(a)?.victories===4&&!d1.client.state().busy);
 await d2.client.check();await eventually(()=>d2.client.snapshot(a)?.victories===4&&!d2.client.state().busy);
 assert.equal(d2.client.snapshot(a).progression.xp,400);assert.equal(d2.client.snapshot(a).progression.level,1);
 await d2.client.leaderboard('all');assert.equal(d2.client.state().board.rows[0].victories,4);
 await d2.client.logout();assert.equal(d2.client.snapshot(a),null);assert.equal(d2.client.state().authenticated,false);
 d1.setWallet(b);await d1.client.check();assert.equal(d1.client.snapshot(a),null);assert.equal(d1.client.state().authenticated,false);
 console.log('PASS actual frontend wallet-sign-in and sync client across two devices, new victory sync, leaderboard, logout and wallet switch');
 const forged=await api('sync',{wallet:a,progression:{xp:999999,level:9999,badges:['fake']},events:[{...win('fifth'),xp:999999,level:9999,badges:['fake']}]},cookieA);
 assert.equal(forged.data.profile.progression.xp,500);assert.equal(forged.data.profile.progression.level,2);assert.equal(forged.data.profile.progression.badges.some(b=>b.id==='fake'),false);
 const repeat=await api('sync',{wallet:a,events:[win('fifth'),win('fifth')]},cookieA);assert.deepEqual(repeat.data.profile.progression,forged.data.profile.progression);
 assert.equal((await api('profile?wallet='+b,undefined,cookieB)).data.progression.xp,100);
 console.log('PASS authenticated progression is derived server-side from deduplicated recorded victories; client XP, level and badge values ignored; wallet isolation and restart recovery');
 }finally{if(service)await stop();fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
