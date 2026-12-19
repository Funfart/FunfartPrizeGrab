// Wallet-authenticated casual profile service. No signer, private key, contract
// writes or reward authorization. Server verifies claim receipts independently.
'use strict';
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto');
const Registry=require('../arcade-registry.js'),Progression=require('../arcade-progression.js'),Avatar=require('../arcade-avatar.js');
const CHAIN=84532,CONTRACT='0xd373e3b1574013c29bbe9286c7968039a8bc0ca5';
const wallet=v=>typeof v==='string'&&/^0x[0-9a-f]{40}$/i.test(v)?v.toLowerCase():null;
const hash=v=>typeof v==='string'&&/^0x[0-9a-f]{64}$/i.test(v)?v.toLowerCase():null;
const rnd=()=>crypto.randomBytes(32).toString('hex'),digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const games=new Map(Registry.cabinets().filter(c=>c.enabled).map(c=>[c.gameId,c.title]));
const gameFor=s=>typeof s?.gameId==='string'&&games.has(s.gameId)?s.gameId:null;
const eventTime=(v,now)=>Number.isSafeInteger(v)&&v>=0&&v<=now&&v>now-10*365*86400000?v:now;
function ethersAdapters(ethers,provider){
 const iface=new ethers.utils.Interface(['function mint() payable','function redeem(uint256[] ticketIds,uint256[] amounts,uint256 prizeTokenId)','event PrizeMinted(address indexed recipient,uint256 indexed tokenId,uint256 indexed mintNumber,uint256 pricePaid)']);
 return {
  verifySignature:(message,signature)=>ethers.utils.verifyMessage(message,signature).toLowerCase(),
  async verifyClaim(txHash,owner){
   // The provider is read-only. No key or signer is constructed.
   const [net,tx,r]=await Promise.all([provider.getNetwork(),provider.getTransaction(txHash),provider.getTransactionReceipt(txHash)]);
   if(net.chainId!==CHAIN||!tx||!r||r.status!==1||hash(tx.hash)!==txHash||hash(r.transactionHash)!==txHash||
      wallet(tx.from)!==owner||wallet(r.from)!==owner||wallet(tx.to)!==CONTRACT||wallet(r.to)!==CONTRACT||tx.chainId!==CHAIN)return null;
   let call;try{call=iface.parseTransaction({data:tx.data,value:tx.value});}catch{return null;}
   if(call.name==='mint'){
    for(const log of r.logs||[]){if(wallet(log.address)!==CONTRACT)continue;try{const e=iface.parseLog(log);if(e.name==='PrizeMinted'&&wallet(e.args.recipient)===owner)return {type:'mint',tokenId:e.args.tokenId.toString()};}catch{}}
   }
   if(call.name==='redeem'&&call.args.ticketIds.length===1&&call.args.amounts.length===1&&call.args.ticketIds[0].eq(10)&&call.args.amounts[0].eq(1)&&call.args.prizeTokenId.eq(11))return {type:'redeem',tokenId:'11',ticketId:'10',ticketsUsed:'1'};
   return null;
  }
 };
}
function createService({dbPath,origin,verifySignature,verifyClaim,clock=Date.now}){
 if(!dbPath||typeof verifySignature!=='function'||typeof verifyClaim!=='function')throw Error('Missing profile service configuration');
 const site=new URL(origin);if(site.origin!==origin||!(site.protocol==='https:'||site.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(site.hostname)))throw Error('Use an exact HTTPS public origin (HTTP only on localhost)');
 const db=new DatabaseSync(dbPath);db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS service_meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS challenges(id TEXT PRIMARY KEY,wallet TEXT NOT NULL,message TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,wallet TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS profiles(wallet TEXT PRIMARY KEY,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(wallet TEXT NOT NULL,event_key TEXT NOT NULL,type TEXT NOT NULL,game TEXT,at INTEGER NOT NULL,tx TEXT UNIQUE,token TEXT,ticket TEXT,used INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(wallet,event_key));
 CREATE INDEX IF NOT EXISTS events_wallet_at ON events(wallet,at DESC);
 CREATE INDEX IF NOT EXISTS events_game_type ON events(game,type,wallet);`);
 const get=(sql,...args)=>db.prepare(sql).get(...args),all=(sql,...args)=>db.prepare(sql).all(...args),run=(sql,...args)=>db.prepare(sql).run(...args);
 run('INSERT OR IGNORE INTO service_meta VALUES(?,?)','namespace',CHAIN+':'+CONTRACT);
 if(get('SELECT value FROM service_meta WHERE key=?','namespace').value!==CHAIN+':'+CONTRACT){db.close();throw Error('Profile database belongs to a different deployment');}
 db.exec('CREATE TABLE IF NOT EXISTS avatars(wallet TEXT PRIMARY KEY,character TEXT NOT NULL,aura TEXT NOT NULL,charm TEXT NOT NULL,revision INTEGER NOT NULL)');
 const cookie='funfart_session',secure=site.protocol==='https:'?'; Secure':'';
 const token=req=>{const v=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);return /^[0-9a-f]{64}$/.test(v||'')?v:null;};
 const owner=req=>{const t=token(req);return t?get('SELECT wallet FROM sessions WHERE token=? AND expires>?',digest(t),clock())?.wallet:null;};
 const setCookie=(res,t,age)=>res.setHeader('Set-Cookie',cookie+'='+t+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+secure);
 const json=(res,status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(value));};
 const fail=(status,msg)=>Object.assign(Error(msg),{status});
 async function body(req){let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>65536)throw fail(413,'Request too large');chunks.push(chunk);}try{const b=JSON.parse(Buffer.concat(chunks).toString());if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b;}catch{throw fail(400,'Invalid JSON');}}
 const rates=new Map();
 function limit(req,route){const now=clock(),ip=req.socket.remoteAddress||'unknown',key=ip+':'+route;
  if(rates.size>2000)for(const [k,v] of rates)if(v.until<=now)rates.delete(k);
  if(rates.size>5000)throw fail(429,'Try again later');
  let entry=rates.get(key);if(!entry||entry.until<=now){entry={until:now+60000,n:0};rates.set(key,entry);}
  if(++entry.n>(route==='sync'?90:route==='challenge'?20:route==='login'?20:180))throw fail(429,'Try again later');
 }
 function profile(w){
  const rows=all('SELECT type,game,COUNT(*) AS n,SUM(used) AS spent FROM events WHERE wallet=? GROUP BY type,game',w);
  const byGame=new Map([...games].map(([gameId,title])=>[gameId,{gameId,title,victories:0,mints:0,redemptions:0}]));
  let victories=0,mints=0,redemptions=0,tickets=0;
  for(const r of rows){const prop=r.type==='victory'?'victories':r.type==='mint'?'mints':'redemptions';if(r.type==='victory')victories+=r.n;else if(r.type==='mint')mints+=r.n;else {redemptions+=r.n;tickets+=r.spent;}if(r.game){if(!byGame.has(r.game))byGame.set(r.game,{gameId:r.game,title:r.game,victories:0,mints:0,redemptions:0});byGame.get(r.game)[prop]+=r.n;}}
  const history=all('SELECT * FROM events WHERE wallet=? ORDER BY at DESC,event_key DESC LIMIT 1000',w).map(r=>({key:r.event_key,type:r.type,profile:w,at:r.at,source:r.game?{gameId:r.game,title:games.get(r.game)||r.game}:null,...(r.tx?{txHash:r.tx,tokenId:r.token}:{}),...(r.type==='redeem'?{ticketId:r.ticket,ticketsUsed:String(r.used)}:{})}));
  const snapshot={profile:w,victories,mints,redemptions,ticketsUsed:String(tickets),games:[...byGame.values()],history,totalHistory:victories+mints+redemptions,storageAvailable:true,invalidRecords:false};
  const progression=Progression.derive(snapshot);
  const equipped=get('SELECT character,aura,charm,revision FROM avatars WHERE wallet=?',w);
  return {...snapshot,progression,avatar:{...Avatar.normalize(equipped,progression),revision:equipped?.revision??0}};
 }
 function leaderboard(game){
  if(game!=='all'&&!games.has(game))throw fail(400,'Unknown game');
  const rows=all(`SELECT wallet,SUM(CASE WHEN type='victory' THEN 1 ELSE 0 END) AS victories,SUM(CASE WHEN type='mint' THEN 1 ELSE 0 END) AS mints,SUM(CASE WHEN type='redeem' THEN 1 ELSE 0 END) AS redemptions FROM events WHERE (?='all' OR game=?) GROUP BY wallet HAVING victories>0 ORDER BY victories DESC,wallet ASC LIMIT 50`,game,game);
  return {game,casual:true,rows:rows.map((r,i)=>({...r,wallet:r.wallet,rank:i+1}))};
 }
 async function handle(req,res){
  try{
   const url=new URL(req.url,origin);const route=url.pathname.replace(/^\/api\/arcade\//,'');
   if(!url.pathname.startsWith('/api/arcade/'))throw fail(404,'Not found');
   limit(req,route);
   if(req.method==='POST'&&(req.headers.origin!==origin||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')))throw fail(403,'Same-origin JSON required');
   if(req.method==='POST'&&route==='challenge'){
    const b=await body(req),w=wallet(b.wallet);if(!w)throw fail(400,'Invalid wallet');
    const id=rnd(),expires=clock()+300000;
    const message=[site.host+' requests a Funfart Arcade profile sign-in.',w,'','Sign in to sync your profile and join the public casual leaderboard. No token approval or transaction.','URI: '+origin,'Chain ID: '+CHAIN,'Prize proxy: '+CONTRACT,'Nonce: '+id,'Expiration: '+new Date(expires).toISOString()].join('\n');
    run('DELETE FROM challenges WHERE expires<=?',clock());run('INSERT INTO challenges VALUES(?,?,?,?)',id,w,message,expires);
    return json(res,200,{id,message});
   }
   if(req.method==='POST'&&route==='login'){
    const b=await body(req),w=wallet(b.wallet);
    if(!w||!/^([0-9a-f]{64})$/.test(b.id||'')||typeof b.signature!=='string'||!/^0x[0-9a-f]{128,130}$/i.test(b.signature))throw fail(400,'Invalid login');
    // Consume once, synchronously and atomically even when signature is wrong.
    const c=get('DELETE FROM challenges WHERE id=? RETURNING wallet,message,expires',b.id);
    let recovered=null;if(c&&c.wallet===w&&c.expires>clock())try{recovered=wallet(await verifySignature(c.message,b.signature));}catch{}
    if(recovered!==w)throw fail(401,'Invalid or expired wallet signature');
    const old=token(req);if(old)run('DELETE FROM sessions WHERE token=?',digest(old));run('DELETE FROM sessions WHERE expires<=?',clock());
    const t=rnd();run('INSERT INTO sessions VALUES(?,?,?)',digest(t),w,clock()+7*86400000);run('INSERT OR IGNORE INTO profiles VALUES(?,?)',w,clock());setCookie(res,t,7*86400);
    return json(res,200,{wallet:w});
   }
   if(req.method==='GET'&&route==='leaderboard')return json(res,200,leaderboard(url.searchParams.get('game')||'all'));
   if(req.method==='POST'&&route==='logout'){const t=token(req);if(t)run('DELETE FROM sessions WHERE token=?',digest(t));setCookie(res,'',0);return json(res,200,{ok:true});}
   const w=owner(req);if(!w)throw fail(401,'Sign in to your wallet profile');
   if(req.method==='GET'&&route==='profile'){
    if(wallet(url.searchParams.get('wallet'))!==w)throw fail(403,'Wallet session mismatch');return json(res,200,profile(w));
   }
   if(req.method==='POST'&&route==='avatar'){
    const b=await body(req);if(wallet(b.wallet)!==w)throw fail(403,'Wallet session mismatch');
    const p=profile(w);
    if(!Number.isSafeInteger(b.revision)||b.revision<0||b.revision!==p.avatar.revision)throw fail(409,'Wardrobe changed on another device. Refresh and try again.');
    if(!Avatar.valid(b.loadout,p.progression))throw fail(400,'Unknown or locked cosmetic');
    const l=b.loadout;
    // No await between reading revision and writing: one synchronous SQLite operation.
    const result=run('INSERT INTO avatars(wallet,character,aura,charm,revision) VALUES(?,?,?,?,1) ON CONFLICT(wallet) DO UPDATE SET character=excluded.character,aura=excluded.aura,charm=excluded.charm,revision=avatars.revision+1 WHERE avatars.revision=?',w,l.character,l.aura,l.charm,b.revision);
    if(result.changes!==1)throw fail(409,'Wardrobe changed on another device. Refresh and try again.');
    return json(res,200,{profile:profile(w)});
   }
   if(req.method==='POST'&&route==='sync'){
    const b=await body(req);if(wallet(b.wallet)!==w)throw fail(403,'Wallet session mismatch');
    if(!Array.isArray(b.events)||b.events.length>20)throw fail(400,'Sync at most 20 activity records');
    const results=[];
    for(const e of b.events){
     if(!e||typeof e!=='object'||e.profile!==w||typeof e.key!=='string'){continue;}
     const game=gameFor(e.source),at=eventTime(e.at,clock());
     if(e.type==='victory'&&game&&/^win:[a-zA-Z0-9-]{1,100}$/.test(e.key)){
      run("INSERT OR IGNORE INTO events(wallet,event_key,type,game,at) VALUES(?,?,'victory',?,?)",w,e.key,game,at);results.push({key:e.key,status:'saved'});continue;
     }
     const h=hash(e.txHash);if(!h||e.key!=='tx:'+h||!['mint','redeem'].includes(e.type)){results.push({key:e.key,status:'rejected'});continue;}
     const existing=get('SELECT wallet FROM events WHERE tx=?',h);if(existing){results.push({key:e.key,status:existing.wallet===w?'saved':'rejected'});continue;}
     let claim;try{claim=await verifyClaim(h,w);}catch{results.push({key:e.key,status:'retry'});continue;}
     // The client only supplies the hash and optional game attribution. Receipt
     // interpretation creates the canonical type, token and ticket values.
     if(!claim){results.push({key:e.key,status:'retry'});continue;}
     if(!['mint','redeem'].includes(claim.type)||typeof claim.tokenId!=='string'||!/^\d{1,78}$/.test(claim.tokenId)){results.push({key:e.key,status:'rejected'});continue;}
     run('INSERT OR IGNORE INTO events(wallet,event_key,type,game,at,tx,token,ticket,used) VALUES(?,?,?,?,?,?,?,?,?)',w,e.key,claim.type,game,clock(),h,claim.tokenId,claim.type==='redeem'?'10':null,claim.type==='redeem'?1:0);
     results.push({key:e.key,status:get('SELECT wallet FROM events WHERE tx=?',h)?.wallet===w?'saved':'rejected'});
    }
    return json(res,200,{results,profile:profile(w)});
   }
   throw fail(404,'Not found');
  }catch(e){if(!e.status)console.error('Profile API:',e.message);return json(res,e.status||500,{error:e.status?e.message:'Profile service unavailable'});}
 }
 return {handle,close:()=>db.close(),profile,leaderboard};
}
module.exports={createService,ethersAdapters,CHAIN,CONTRACT};
