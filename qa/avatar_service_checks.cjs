'use strict';
const {ethers}=require('ethers'),{createService,ethersAdapters}=require('../server/profile-service.cjs'),{DatabaseSync}=require('node:sqlite');
const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),A=require('../arcade-avatar.js');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'avatar-api-')),dbPath=path.join(dir,'old.sqlite'),w=ethers.Wallet.createRandom(),other=ethers.Wallet.createRandom(),addr=w.address.toLowerCase(),b=other.address.toLowerCase();
let server,service,origin;
const pre=new DatabaseSync(dbPath);pre.exec("CREATE TABLE events(wallet TEXT NOT NULL,event_key TEXT NOT NULL,type TEXT NOT NULL,game TEXT,at INTEGER NOT NULL,tx TEXT UNIQUE,token TEXT,ticket TEXT,used INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(wallet,event_key));");
pre.prepare("INSERT INTO events(wallet,event_key,type,game,at) VALUES(?,?,'victory','move-to-mint',?)").run(addr,'win:prior-release',Date.now());pre.close();
async function start(port=0){
 server=http.createServer((req,res)=>service.handle(req,res));await new Promise(r=>server.listen(port,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
 service=createService({dbPath,origin,...ethersAdapters(ethers,{getNetwork:async()=>({chainId:84532}),getTransaction:async()=>null,getTransactionReceipt:async()=>null})});
}
async function stop(){await new Promise(r=>server.close(r));service.close();service=null;}
async function api(route,data,cookie,src=origin){const res=await fetch(origin+'/api/arcade/'+route,{method:data===undefined?'GET':'POST',headers:{...(data===undefined?{}:{origin:src,'content-type':'application/json'}),...(cookie?{cookie}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};}
async function login(wallet){const c=(await api('challenge',{wallet:wallet.address})).data;const l=await api('login',{wallet:wallet.address,id:c.id,signature:await wallet.signMessage(c.message)});assert.equal(l.status,200);return l.cookie;}
(async()=>{try{
 await start();const first=await login(w),second=await login(w),third=await login(other);
 const initial=await api('profile?wallet='+addr,undefined,first);assert.equal(initial.data.progression.xp,100);assert.deepEqual(initial.data.avatar,{...A.defaults,revision:0});
 const outfit={character:'white',aura:'classic',charm:'bolt'},payload={wallet:addr,revision:0,loadout:outfit};
 assert.equal((await api('avatar',payload)).status,401);assert.equal((await api('avatar',payload,third)).status,403);
 assert.equal((await api('avatar',payload,first,'https://evil.test')).status,403);
 assert.equal((await api('avatar',{...payload,loadout:{...outfit,character:'rabbit'},progression:{xp:99999,level:100}},first)).status,400);
 assert.equal((await api('avatar',{...payload,loadout:{...outfit,charm:'bogus'}},first)).status,400);
 const results=await Promise.all([api('avatar',payload,first),api('avatar',{...payload,loadout:{...outfit,charm:'star'}},second)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const saved=results.find(r=>r.status===200).data.profile.avatar;assert.equal(saved.revision,1);
 assert.deepEqual((await api('profile?wallet='+addr,undefined,second)).data.avatar,saved);
 assert.deepEqual((await api('profile?wallet='+b,undefined,third)).data.avatar,{...A.defaults,revision:0});
 assert.equal((await api('avatar',payload,first)).status,409);
 console.log('PASS additive migration of previous event ledger, signed session ownership, same-origin, forged unlock rejection, two-device optimistic revision conflict and wallet isolation');
 await stop();await start();const after=await api('profile?wallet='+addr,undefined,first);
 assert.deepEqual(after.data.avatar,saved);assert.equal(after.data.progression.xp,100);
 const revise=await api('avatar',{...payload,revision:1,loadout:{...A.defaults}},first);assert.equal(revise.status,200);assert.deepEqual(revise.data.profile.avatar,{...A.defaults,revision:2});
 assert.equal(revise.data.profile.victories,1);assert.equal(revise.data.profile.mints,0);
 console.log('PASS server restart recovers cosmetics and original progression; returning to starter selection changes no rewards');
 }finally{if(service)await stop();fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
