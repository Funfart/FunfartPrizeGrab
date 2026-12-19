/* Shared cosmetic catalogue. Unlocks derive from progression; no token, contract,
 * balance, collision, speed, game or prize entitlement is ever changed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartArcadeAvatar=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const slots=['character','aura','charm'];
const catalog={
 character:[
  {id:'robot',name:'Arcade Bot',description:'Your original arcade explorer.',gate:null},
  {id:'white',name:'Rust Runner',description:'White-haired street runner.',gate:{xp:100}},
  {id:'goggle',name:'Goggle Adventurer',description:'The arcade adventurer.',gate:{level:2}},
  {id:'belle',name:'Rustbelle',description:'A fearless junk-punk explorer.',gate:{badge:'wins-5',title:'Arcade Regular'}},
  {id:'maven',name:'Rustbite Maven',description:'A veteran prize hunter.',gate:{xp:1000}},
  {id:'vexa',name:'Vexa Grit',description:'A neon street legend.',gate:{level:4}},
  {id:'rabbit',name:'Punk Rabbit',description:'A reward for mastering different games.',gate:{badge:'variety-3',title:'Arcade Explorer'}}
 ],
 aura:[
  {id:'classic',name:'Classic Green',description:'The original player ring.',color:'#b7fd72',gate:null},
  {id:'cyan',name:'Cyber Cyan',description:'An electric blue floor aura.',color:'#70e8ff',gate:{xp:200}},
  {id:'magenta',name:'Neon Magenta',description:'A bright pink plasma ring.',color:'#ff79ce',gate:{level:3}},
  {id:'violet',name:'Explorer Violet',description:'A violet double ring.',color:'#c4a2ff',gate:{badge:'variety-2',title:'Game Explorer'}},
  {id:'gold',name:'Champion Gold',description:'A golden victory aura.',color:'#ffd16d',gate:{badge:'wins-25',title:'Arcade Ace'}}
 ],
 charm:[
  {id:'none',name:'No Charm',description:'A clean avatar without an accessory.',gate:null},
  {id:'star',name:'Victory Star',description:'A floating pixel star.',color:'#ffd16d',gate:{badge:'wins-1',title:'First Victory'}},
  {id:'claw',name:'Claw Grab Charm',description:'A miniature claw collectible.',color:'#d2a7fa',gate:{badge:'game:claw:1',title:'Claw Grab · Rookie'}},
  {id:'glutt',name:'Glutt Charm',description:'A colourful pixel snack.',color:'#ff9bbd',gate:{badge:'game:feed-glutt:1',title:'Feed Glutt · Rookie'}},
  {id:'bolt',name:'Mint Runner Bolt',description:'A floating energy bolt.',color:'#81e9ff',gate:{badge:'game:move-to-mint:1',title:'Move to Mint · Rookie'}},
  {id:'crown',name:'Arcade Ace Crown',description:'A golden floating crown.',color:'#ffd16d',gate:{badge:'wins-25',title:'Arcade Ace'}}
 ]
};
for(const slot of slots){for(const item of catalog[slot]){if(item.gate)Object.freeze(item.gate);Object.freeze(item);}Object.freeze(catalog[slot]);}Object.freeze(catalog);Object.freeze(slots);
const defaults=Object.freeze({character:'robot',aura:'classic',charm:'none'});
const item=(slot,id)=>slots.includes(slot)?catalog[slot].find(x=>x.id===id):undefined;
function unlocked(entry,p){
 if(!entry)return false;
 const g=entry.gate;if(!g)return true;
 if(g.xp!==undefined)return Number.isSafeInteger(p?.xp)&&p.xp>=g.xp;
 if(g.level!==undefined)return Number.isSafeInteger(p?.level)&&p.level>=g.level;
 return Array.isArray(p?.badges)&&p.badges.some(b=>b.id===g.badge&&b.earned===true);
}
function requirement(entry){
 const g=entry?.gate;if(!g)return 'Starter item';
 return g.xp!==undefined?g.xp.toLocaleString()+' XP':g.level!==undefined?'Reach Level '+g.level:'Earn '+g.title;
}
function normalize(value,p){
 return Object.fromEntries(slots.map(s=>[s,unlocked(item(s,value?.[s]),p)?value[s]:defaults[s]]));
}
function valid(value,p){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===slots.length&&slots.every(s=>unlocked(item(s,value[s]),p));}
function createStore({chainId,contractAddress,storage}={}){
 const prefix='funfart.arcade.avatar.v1:'+chainId+':'+String(contractAddress).toLowerCase()+':';
 if(storage===undefined)try{storage=window.localStorage;}catch{}
 const memory=new Map();let available=!!storage;
 const key=owner=>owner==='guest'?prefix+'guest':typeof owner==='string'&&/^0x[0-9a-f]{40}$/i.test(owner)?prefix+owner.toLowerCase():null;
 function load(owner,p){
  const k=key(owner);if(!k)return {...defaults};
  let data=memory.get(k);
  try{if(storage&&!memory.has(k)){const raw=storage.getItem(k);if(raw)data=JSON.parse(raw);}}catch{available=false;}
  return normalize(data,p);
 }
 function save(owner,value,p){
  const k=key(owner);if(!k||!valid(value,p))return false;
  const clean=normalize(value,p);memory.set(k,clean);
  try{if(!storage)throw Error('Storage unavailable');storage.setItem(k,JSON.stringify(clean));memory.delete(k);}catch{available=false;}
  return true;
 }
 return {load,save,available:()=>available,prefix};
}
return Object.freeze({slots,catalog,defaults,item,unlocked,requirement,normalize,valid,createStore});
});
