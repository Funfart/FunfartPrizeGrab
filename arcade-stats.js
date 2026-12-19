/* Device-local, observational arcade journal. Never authorizes a reward.
 * One key per event avoids aggregate overwrite when independent tabs write. */
(function(root,factory){
 const api=factory(root,typeof module==='object'&&module.exports?require('./arcade-progression.js'):root.FunfartArcadeProgression);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartArcadeStats=api;
})(typeof window!=='undefined'?window:globalThis,function(root,Progression){
'use strict';
const addr=/^0x[0-9a-f]{40}$/i,hash=/^0x[0-9a-f]{64}$/i,slug=/^[a-z0-9][a-z0-9-]{0,50}$/,uint=/^(0|[1-9][0-9]{0,77})$/,roundId=/^[a-zA-Z0-9-]{1,100}$/;
const clean=(x,n=80)=>typeof x==='string'?x.trim().slice(0,n):'';
const wallet=x=>typeof x==='string'&&addr.test(x)?x.toLowerCase():null;
const profile=x=>x==='guest'?'guest':wallet(x);
const transactionHash=x=>typeof x==='string'&&hash.test(x)?x.toLowerCase():null;
const countString=x=>{try{const s=String(x);return uint.test(s)?s:null;}catch{return null;}};
const unique=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
function create({chainId,contractAddress,storage,now=()=>Date.now(),id=unique}={}){
 const contract=wallet(contractAddress);
 if(!Number.isSafeInteger(chainId)||chainId<=0||!contract)throw Error('Invalid arcade stats namespace');
 const prefix='funfart.arcade.stats.v1:'+chainId+':'+contract+':';
 const pending=new Map(),rounds=new WeakSet();let available=true,invalid=false;
 const fallbackStorage=()=>{try{return root.localStorage;}catch{return null;}};
 if(storage===undefined)storage=fallbackStorage();
 if(!storage)available=false;
 const gameSource=source=>source&&typeof source.gameId==='string'&&slug.test(source.gameId)&&clean(source.title)?{gameId:source.gameId,title:clean(source.title)}:null;
 function validate(e,key){
  if(!e||e.v!==1||e.key!==key||!profile(e.profile)||profile(e.profile)!==e.profile||!Number.isSafeInteger(e.at)||e.at<0||e.at>8640000000000000)return null;
  if(e.type==='victory')return typeof e.roundId==='string'&&roundId.test(e.roundId)&&key==='win:'+e.roundId&&gameSource(e.source)?e:null;
  if(!['mint','redeem'].includes(e.type)||!wallet(e.profile)||transactionHash(e.txHash)!==e.txHash||key!=='tx:'+e.txHash||typeof e.tokenId!=='string'||!uint.test(e.tokenId))return null;
  if(e.source!==null&&!gameSource(e.source))return null;
  if(e.type==='redeem'&&(typeof e.ticketId!=='string'||!uint.test(e.ticketId)||typeof e.ticketsUsed!=='string'||!uint.test(e.ticketsUsed)||e.ticketsUsed==='0'))return null;
  return e;
 }
 function read(key){
  let raw=null;
  try{raw=storage?.getItem(prefix+key);}catch{available=false;}
  if(raw!=null)try{const e=validate(JSON.parse(raw),key);if(e)return e;invalid=true;}catch{invalid=true;}
  return pending.get(key)||null;
 }
 function write(e){
  if(read(e.key))return false;
  try{
   if(!storage)throw Error('Storage unavailable');
   storage.setItem(prefix+e.key,JSON.stringify(e));pending.delete(e.key);
  }catch{available=false;pending.set(e.key,e);}
  return true;
 }
 function beginRound(account,source){
  const game=gameSource(source),owner=profile(account);
  if(!game||!owner)return null;
  const rid=id();
  if(typeof rid!=='string'||!roundId.test(rid))return null;
  const t=Object.freeze({roundId:rid,profile:owner,source:Object.freeze(game)});
  rounds.add(t);return t;
 }
 function victory(t){
  if(!t||!rounds.has(t))return false;
  return write({v:1,key:'win:'+t.roundId,type:'victory',roundId:t.roundId,profile:t.profile,source:t.source,at:now()});
 }
 // Called only by the existing receipt/event handlers. Reject pending and
 // failed receipts; the hash is unique across all wallet profiles and routes.
 function confirmed({type,account,txHash,status,tokenId,source=null,ticketId,ticketsUsed}={}){
  const owner=wallet(account),h=transactionHash(txHash),token=countString(tokenId),g=source===null?null:gameSource(source);
  if(status!==1||!owner||!h||token===null||!['mint','redeem'].includes(type)||(source!==null&&!g))return false;
  const e={v:1,key:'tx:'+h,type,profile:owner,source:g,txHash:h,tokenId:token,at:now()};
  if(type==='redeem'){
   e.ticketId=countString(ticketId);e.ticketsUsed=countString(ticketsUsed);
   if(e.ticketId===null||e.ticketsUsed===null||e.ticketsUsed==='0')return false;
  }
  return write(e);
 }
 function entries(){
  const all=new Map(pending);
  try{
   if(storage)for(let i=0;i<storage.length;i++){
    const k=storage.key(i);if(!k?.startsWith(prefix))continue;
    const key=k.slice(prefix.length),e=read(key);if(e)all.set(key,e);
   }
  }catch{available=false;}
  // Copy records so a caller cannot mutate an in-memory fallback entry.
  return Array.from(all.values(),e=>JSON.parse(JSON.stringify(e)));
 }
 function snapshot(account,cabinets=[]){
  const owner=profile(account);
  const history=entries().filter(e=>e.profile===owner).sort((a,b)=>b.at-a.at||b.key.localeCompare(a.key));
  const games=new Map();
  const ensure=s=>{if(!games.has(s.gameId))games.set(s.gameId,{gameId:s.gameId,title:s.title,victories:0,mints:0,redemptions:0});return games.get(s.gameId);};
  for(const c of cabinets){const g=gameSource(c);if(g&&c.enabled!==false)ensure(g);}
  let victories=0,mints=0,redemptions=0,tickets=0n;
  // Newest title wins for retired games; registry wins for current games.
  for(const e of history){
   const g=e.source?ensure(e.source):null;
   if(e.type==='victory'){victories++;if(g)g.victories++;}
   if(e.type==='mint'){mints++;if(g)g.mints++;}
   if(e.type==='redeem'){redemptions++;tickets+=BigInt(e.ticketsUsed);if(g)g.redemptions++;}
  }
  const snapshot={profile:owner,victories,mints,redemptions,ticketsUsed:tickets.toString(),games:Array.from(games.values()),history,storageAvailable:available,invalidRecords:invalid};
  return {...snapshot,progression:Progression.derive(snapshot)};
 }
 return Object.freeze({beginRound,victory,confirmed,snapshot,prefix});
}
return Object.freeze({create,wallet,transactionHash});
});
