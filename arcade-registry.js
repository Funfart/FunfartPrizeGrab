/* Trusted, local arcade cabinet manifest and game-module loader.
 * Add a cabinet here and a game file under games/. No wallet/contract code. */
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartArcadeRegistry=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const manifest=[
 // Reserved expansion slots: replace one record with your own local game.
 {id:'expansion-1',gameId:'expansion-1',enabled:false,
  title:'Future Arcade Cabinet 1',label:'COMING SOON',color:'#b6a2cc',
  x:83,y:105,w:142,h:144,placeholderArt:'cabinet-expansion.png',
  script:'games/expansion-1.js'
 },
 {id:'expansion-2',gameId:'expansion-2',enabled:false,
  title:'Future Arcade Cabinet 2',label:'COMING SOON',color:'#b6a2cc',
  x:246,y:105,w:142,h:144,placeholderArt:'cabinet-expansion.png',
  script:'games/expansion-2.js'
 },
 {id:'expansion-3',gameId:'expansion-3',enabled:false,
  title:'Future Arcade Cabinet 3',label:'COMING SOON',color:'#b6a2cc',
  x:409,y:105,w:142,h:144,placeholderArt:'cabinet-expansion.png',
  script:'games/expansion-3.js'
 },
 {
  id:'claw',gameId:'claw',enabled:true,
  title:'Claw Grab',label:'CLAW GRAB',sub:'Play the claw game',
  color:'#c49af4',x:572,y:105,w:142,h:144,
  artFile:'cabinet-claw.png',placeholderArt:'cabinet-claw.png',
  script:'claw-ui.js'
 },
 {
  // Reuse the reserved gold cabinet, preserving its room geometry.
  // The previous Combo Challenge module is retained as a developer example.
  id:'future-b',gameId:'move-to-mint',enabled:true,
  title:'Move to Mint',label:'MOVE TO MINT',sub:'Collect three items and unlock reward choices',
  color:'#ffc174',x:735,y:105,w:142,h:144,
  artFile:'cabinet-move-to-mint.png',placeholderArt:'cabinet-future.png',
  script:'games/move-to-mint.js'
 },
 {id:'feed-glutt',gameId:'feed-glutt',enabled:true,title:'Feed Glutt',label:'FEED GLUTT',sub:'Catch food, dodge hooks, reach 400 points',
  color:'#ff9bbd',x:898,y:105,w:142,h:144,artFile:'cabinet-feed-glutt.png',placeholderArt:'cabinet-future.png',script:'games/feed-glutt.js'
 }
];
const slug=/^[a-z0-9][a-z0-9-]{0,50}$/;
const localScript=/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.js$/;
const localArt=/^[a-zA-Z0-9_-]+\.(png|webp|jpg|jpeg)$/i;
const reserved=new Set(['mint','redeem','burn','collection','desk','wardrobe','npc','future']);
function browserLoad(path){
 return new Promise((resolve,reject)=>{
  if(!root.document){reject(Error('Module not registered in this environment'));return;}
  const script=root.document.createElement('script');
  script.src=path;script.async=true;
  let timer;
  const finish=(error)=>{clearTimeout(timer);script.onload=script.onerror=null;if(error){script.remove();reject(error);}else resolve();};
  script.onload=()=>finish();script.onerror=()=>finish(Error('Game module could not load: '+path));
  timer=setTimeout(()=>finish(Error('Game module timed out: '+path)),15000);
  root.document.head.appendChild(script);
 });
}
function createRegistry(entries,loadScript=browserLoad){
 const byId=new Map(),scripts=new Map(),factories=new Map(),loads=new Map();
 for(const raw of entries){
  if(!raw||typeof raw.id!=='string'||!slug.test(raw.id)||reserved.has(raw.id)||byId.has(raw.id))throw Error('Invalid or duplicate cabinet ID: '+raw?.id);
  if(typeof raw.gameId!=='string'||!slug.test(raw.gameId)||typeof raw.script!=='string'||!localScript.test(raw.script))throw Error('Invalid local game module: '+raw.id);
  if(scripts.has(raw.gameId)&&scripts.get(raw.gameId)!==raw.script)throw Error('Conflicting module paths: '+raw.gameId);
  if(typeof raw.enabled!=='boolean'||typeof raw.title!=='string'||!raw.title.trim()||typeof raw.label!=='string'||!raw.label.trim())throw Error('Missing cabinet fields: '+raw.id);
  if(![raw.x,raw.y,raw.w,raw.h].every(Number.isFinite)||raw.w<40||raw.h<50||raw.x<0||raw.y<0||raw.x+raw.w>1120||raw.y+raw.h>760)throw Error('Cabinet outside room: '+raw.id);
  if(!/^#[a-fA-F0-9]{6}$/.test(raw.color)||[raw.artFile,raw.placeholderArt].some(v=>v!=null&&!localArt.test(v)))throw Error('Invalid art configuration: '+raw.id);
  const cabinet=Object.freeze({...raw,action:raw.enabled?'game':'future',sub:raw.enabled?(raw.sub||'Play game'):'Coming soon',artFile:raw.enabled?(raw.artFile||null):(raw.placeholderArt||null)});
  byId.set(raw.id,cabinet);scripts.set(raw.gameId,raw.script);
 }
 function register(gameId,factory){
  if(!scripts.has(gameId)||typeof factory!=='function'||factories.has(gameId))throw Error('Invalid, unknown or duplicate game registration: '+gameId);
  factories.set(gameId,factory);
 }
 function load(id){
  const cabinet=byId.get(id);
  if(!cabinet?.enabled)return Promise.reject(Error('Cabinet is disabled or unknown'));
  const gameId=cabinet.gameId;
  if(factories.has(gameId))return Promise.resolve(factories.get(gameId));
  if(loads.has(gameId))return loads.get(gameId);
  const pending=Promise.resolve().then(()=>loadScript(cabinet.script)).then(()=>{
   const factory=factories.get(gameId);
   if(!factory)throw Error('Game did not register: '+gameId);
   return factory;
  }).finally(()=>loads.delete(gameId));
  loads.set(gameId,pending);return pending;
 }
 return Object.freeze({
  cabinets:()=>Array.from(byId.values()),get:id=>byId.get(id)||null,
  register,getFactory:id=>{const c=byId.get(id);return c?.enabled?factories.get(c.gameId)||null:null;},load
 });
}
const registry=createRegistry(manifest);
return Object.freeze({...registry,createRegistry});
});
