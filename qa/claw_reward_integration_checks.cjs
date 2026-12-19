// Runs the actual production claw UI, dialog bridge, mint/redeem handlers and
// existing offline ethers fixture. DOM, canvas, wallet, network and animation
// scheduling are simulated; no RPC, real signatures or live transactions.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
let active=null;
class Target{
 constructor(id=''){this.id=id;this.events={};this.children=[];this.hidden=false;this.disabled=false;this.dataset={};this.style={};this.textContent='';this.classList=new Set();this.classList.remove=this.classList.delete.bind(this.classList);this.classList.contains=this.classList.has.bind(this.classList);this.attributes={};this.inert=false;this.tabIndex=0;}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
 fire(type,props={}){return Promise.all((this.events[type]||[]).map(fn=>fn({preventDefault(){},target:this,...props})))}
 click(){if(!this.disabled)return this.fire('click');}
 focus(){active=this;} getContext(){return {fillRect(){},fillText(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},arc(){},ellipse(){},stroke(){},fill(){},drawImage(){}}} getBoundingClientRect(){return {left:20,top:10,width:600,height:400};} setPointerCapture(){}
 setAttribute(k,v){this.attributes[k]=v;} appendChild(el){el.parentElement=this;this.children.push(el);} replaceChildren(){this.children=[];} remove(){}
 matches(q){return q.includes('button')&&this.button;}
 getClientRects(){return this.hidden?[]:[{}];}
 closest(){return null;}
 querySelectorAll(){return this.id==='claw-overlay'?['claw-restart','claw-close','claw-canvas','claw-reward-mint','claw-reward-redeem'].map($).filter(e=>!e.disabled):[];}
}
const html=read('index.html'), ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const els=new Map(ids.map(id=>[id,new Target(id)]));
const $=id=>{if(!els.has(id))els.set(id,new Target(id));return els.get(id);};
for(const id of ['machine-overlay','claw-overlay','notice-overlay','stats-overlay','desk-overlay','avatar-overlay'])$(id).hidden=true;
for(const id of ['collection-modal','start-screen'])$(id).classList.add('hidden');
$('world-wallet-hub').parentElement=$('wallet-home');$('world-activity').parentElement=$('activity-home');
for(const id of ['mint-btn','redeem-btn','burn-btn','claw-reward-mint','claw-reward-redeem','claw-drop','claw-restart','claw-close','close-machine','open-player-stats','stats-close','stats-games','stats-history','stats-prev','stats-next'])$(id).button=true;
const root=new Target(),document=new Target();
const records=new Map();root.localStorage={get length(){return records.size;},key:i=>[...records.keys()][i],getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
root.innerHeight=900;root.FunfartClawEngine=require('../claw-engine.js');root.FunfartClawRender={draw(){}};
document.getElementById=$;document.createElement=()=>new Target();Object.defineProperty(document,'activeElement',{get:()=>active});
let now=0,next=0,frames=new Map(),resets=0,focuses=0,pauseCheck,interact,padUI,padGame;
root.FunfartShop={mount:opts=>{pauseCheck=opts.isPaused;interact=opts.onInteract;padUI=opts.onPadUI;padGame=opts.onPadGame;return {reset:()=>resets++,focus:()=>focuses++};}};
const context=vm.createContext({window:root,document,$,Image:class{},performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++next,fn);return next},cancelAnimationFrame:id=>frames.delete(id),console,setTimeout,clearTimeout});
vm.runInContext(read('qa/ethers-fixture.js'),context);
const registryBase=require('../arcade-registry.js');
const enabledDemo=[...registryBase.cabinets(),{...registryBase.get('future-b'),id:'combo-test',gameId:'combo-demo',enabled:true,title:'Combo Challenge',label:'COMBO',artFile:null,sub:'Play the combo challenge',script:'games/combo-demo.js'}];
root.FunfartArcadeRegistry=registryBase.createRegistry(enabledDemo,async file=>vm.runInContext(read(file),context));
vm.runInContext(read('claw-ui.js'),context);
vm.runInContext(read('arcade-game-host.js'),context);
vm.runInContext(read('arcade-progression.js'),context);
vm.runInContext(read('arcade-stats.js'),context);
vm.runInContext(read('arcade-stats-ui.js'),context);
const f=root.__fixture,ethers=root.ethers,contract=new ethers.Contract();
let revealed=null,refreshes=0, selected=null, status='', art='', paused=false, attempts={mint:0,redeem:0}, rejectMint=false, mintBarrier=null, revertMint=false;
const baselineMint=contract.mint.bind(contract),baselineRedeem=contract.redeem.bind(contract),baselineInfo=contract.mintInfo.bind(contract);
contract.mintInfo=async()=>({...await baselineInfo(),isPaused:paused});
contract.mint=async opts=>{
 attempts.mint++;assert.equal(String(opts.value),'1000000000000000');
 if(mintBarrier)await mintBarrier;
 if(rejectMint){const e=Error('rejected');e.code=4001;throw e;}
 if(revertMint)return {hash:'0x'+'c'.repeat(64),wait:async()=>({status:0,logs:[]})};
 return baselineMint(opts);
};
contract.redeem=async(ids,counts,id)=>{attempts.redeem++;return baselineRedeem(ids,counts,id);};
Object.assign(context,{
 ethers,contract,signer:{getAddress:async()=>'0x1111111111111111111111111111111111111111'},isBusy:false,lastMintedTokenId:null,
 CHAIN_ID:84532,lastLoadedWallet:'0x1111111111111111111111111111111111111111',closeCollectionModal(){},
 CONTRACT_ADDRESS:'0xd373e3b1574013C29bBE9286C7968039a8bC0cA5',REDEEM_PRIZE_TOKEN_ID:'11',REDEEM_TICKET_TOKEN_ID:'10',REDEEM_TICKET_AMOUNT:1,REDEEM_TICKET_VALUE_REQUIRED:10,REDEEM_POINTS_REQUIRED:10,REDEEM_PRIZE_METADATA_URI:'ipfs://fixture/11.json',
 EXPLORER_TX:'https://example.invalid/',ARCADE_ART:'idle',ARCADE_PENDING_GIF:'redeem',ARCADE_SELECT_GIF:'mint',
 mintButton:$('mint-btn'),redeemButton:$('redeem-btn'),burnButton:$('burn-btn'),statusEl:$('status'),collectionModal:$('collection-modal'),arcade:$('arcade'),startScreen:$('start-screen'),
 prizeCache:[{tokenId:'1',name:'Fixture Prize 1',description:'test prize',image:[]},{tokenId:'11',name:'Fixture Prize 11',description:'test reward',image:[]}],
 selectAction:tab=>{selected=tab.id;}, hideRewardSlot:()=>revealed=null, showRewardSlot:p=>revealed=p,
 setStageArt:kind=>art=kind, setBusy:value=>{context.isBusy=value;}, setStatus:msg=>status=msg, startSpin(){}, stopSpin(){}, launchConfetti(){}, openCollectionModal(){},
 getReadContract:()=>contract, refreshArcade:async()=>{refreshes++;},
 readMetadata:async()=>({name:'Fixture Prize 11',description:'test reward'}),safeText:(a,b)=>a||b,imageUrlCandidates:()=>[],
 burnPrizeForTicketsFromUI:async()=>{throw Error('unexpected recycle path');}
});
const cut=(start,end)=>{const i=html.indexOf(start),j=html.indexOf(end,i+start.length);assert.ok(i>=0&&j>i);return html.slice(i,j);};
vm.runInContext(cut('  async function updateRedeemEligibility()', '  function renderBurnOptions()'),context);
vm.runInContext(cut('  async function mintRandomPrize()', '  // Presentation only:'),context);
vm.runInContext(cut('  // Game-to-Web3 presentation bridge.', '  startScreen.addEventListener("click"'),context);
vm.runInContext(cut('  mintButton.addEventListener("click"', '  $("burn-prize-select").addEventListener("change"'),context);
const snap=()=>root.FunfartClaw.snapshot();
const wallet='0x1111111111111111111111111111111111111111',other='0x3333333333333333333333333333333333333333';
const stats=(owner=wallet)=>vm.runInContext('statsJournal.snapshot('+JSON.stringify(owner)+',window.FunfartArcadeRegistry.cabinets())',context);
const time=(ms)=>{for(let i=0;i<ms;i+=20){now+=20;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(now));}};
const click=id=>$(id).click(),fire=id=>$(id).fire('click');
const noWrites=()=>{assert.equal(attempts.mint,0);assert.equal(attempts.redeem,0);assert.equal(f.mints,0);assert.equal(f.redemptions,0);assert.equal(f.burns,0);};
const start=()=>{interact({action:'game',id:'claw',title:'Claw Grab'});assert.ok(pauseCheck());assert.equal($('app-shell').inert,true);assert.equal($('claw-overlay').hidden,false);assert.equal($('machine-overlay').hidden,true);assert.equal(snap().phase,'aim');};
function win(){padGame({x:-1,select:false,back:false});time(160);padGame({x:0,select:true,back:false});time(4500);assert.equal(snap().phase,'carry');padGame({x:1,select:false,back:false});time(1200);padGame({x:0,select:true,back:false});time(2000);assert.equal(snap().phase,'win');assert.equal($('claw-reward-choices').hidden,false);assert.equal(active,$('claw-reward-mint'));assert.equal(padGame({x:0,select:true,back:false}),false);}
function review(mode){assert.equal($('claw-overlay').hidden,true);assert.equal($('machine-overlay').hidden,false);assert.equal($('machine-overlay').dataset.action,mode);assert.equal(selected,'action-'+mode);assert.equal($('app-shell').inert,true);assert.ok(pauseCheck());assert.equal(frames.size,0);assert.equal(revealed,null);}
function resumed(){assert.equal($('machine-overlay').hidden,true);assert.equal($('claw-overlay').hidden,true);assert.equal($('app-shell').inert,false);assert.equal(pauseCheck(),false);assert.equal($('world-wallet-hub').parentElement,$('wallet-home'));}
(async()=>{
 start();assert.equal($('claw-reward-choices').hidden,true);await fire('claw-reward-mint');noWrites();
 // Failed grab cannot initiate reward review.
 padGame({x:0,select:true,back:false});time(4500);assert.equal(snap().phase,'aim');await fire('claw-reward-redeem');noWrites();
 await click('claw-restart');win();noWrites();assert.equal(revealed,null);assert.equal(stats().victories,1);assert.equal(stats().mints,0);
 console.log('PASS pre-win and miss cannot unlock either choice; victory itself sends no calls');
 // Actual controller processing of the focused reward button through dialog bridge.
 padUI('select');review('mint');noWrites();
 await fire('claw-reward-redeem');noWrites(); // stale click during review
 // Escape bubbles from document into the claw's window listener after the
 // document handler resumes the winning round; the handled event must not
 // also exit Claw Grab.
 const escape={key:'Escape',defaultPrevented:false,preventDefault(){escape.defaultPrevented=true;}};
 await document.fire('keydown',escape);
 await root.fire('keydown',escape);
 assert.equal(snap().phase,'win');assert.equal($('claw-overlay').hidden,false);assert.ok(pauseCheck());noWrites();
 await click('claw-reward-redeem');review('redeem');noWrites();
 await click('close-machine');assert.equal(snap().phase,'win');assert.ok(pauseCheck());
 assert.equal(stats().victories,1);
 console.log('PASS controller/mouse choices enter the correct existing review; cancel returns to same victory; no charge');
 // Disconnected wallet/disabled button cannot invoke either transaction.
 await click('claw-reward-mint');review('mint');context.contract=null;context.signer=null;$('mint-btn').disabled=true;
 await fire('mint-btn');noWrites();await click('close-machine');assert.equal(snap().phase,'win');
 context.contract=contract;context.signer={getAddress:async()=>'0x1111111111111111111111111111111111111111'};$('mint-btn').disabled=false;
 await click('claw-reward-mint');review('mint');
 let release;mintBarrier=new Promise(r=>release=r);
 const payment=click('mint-btn');await new Promise(r=>setImmediate(r));
 assert.equal(attempts.mint,1);assert.equal($('close-machine').disabled,true);assert.equal(f.mints,0);assert.ok(pauseCheck());
 await fire('mint-btn');await fire('redeem-btn');await fire('close-machine');assert.equal(attempts.mint,1);assert.equal(attempts.redeem,0);assert.equal($('machine-overlay').hidden,false);
 context.lastLoadedWallet=other;context.signer={getAddress:async()=>other};
 release();await payment;mintBarrier=null;
 assert.equal(stats(other).mints,0);assert.equal(stats().mints,1);context.lastLoadedWallet=wallet;context.signer={getAddress:async()=>wallet};assert.equal(f.mints,1);assert.equal(revealed.tokenId,'1');assert.match(status,/Mint confirmed/);assert.equal(f.balances['1'],5);assert.equal($('close-machine').disabled,false);await click('close-machine');resumed();
 assert.equal(stats().mints,1);assert.equal(stats().history.find(e=>e.type==='mint').source.gameId,'claw');
 console.log('PASS disconnected/disabled gating, exact on-chain mint value via fixture, pending duplicate and close guards, captured sender survives wallet switch, event reveal');
 start();win();await click('claw-reward-redeem');review('redeem');assert.equal(f.balances['10'],3);
 await context.refreshArcade();await vm.runInContext('updateRedeemEligibility()',context);assert.equal($('redeem-btn').disabled,false);
 await click('redeem-btn');assert.equal(attempts.redeem,1);assert.equal(f.redemptions,1);assert.equal(f.balances['10'],2);assert.equal(f.balances['11'],2);assert.match(status,/Redemption confirmed/);assert.equal(revealed.name,'Fixture Prize 11');await click('close-machine');resumed();
 assert.equal(stats().redemptions,1);assert.equal(stats().ticketsUsed,'1');
 console.log('PASS actual redemption handler uses #10 × 1 for #11, confirmed refresh and return to arcade');
 start();win();await click('claw-reward-redeem');review('redeem');f.balances['10']=0;
 await vm.runInContext('updateRedeemEligibility()',context);assert.equal($('redeem-btn').disabled,true);await fire('redeem-btn');assert.equal(attempts.redeem,1);
 // Stale enabled UI must also fail the actual pre-submission balance check.
 $('redeem-btn').disabled=false;await click('redeem-btn');assert.equal(attempts.redeem,1);assert.equal(revealed,null);assert.match(status,/need 1/);await click('close-machine');resumed();
 console.log('PASS insufficient ticket never reaches redeem even with stale enabled control');
 start();win();await click('claw-reward-mint');review('mint');paused=true;await click('mint-btn');assert.equal(attempts.mint,1);assert.equal(revealed,null);assert.match(status,/paused/);paused=false;
 rejectMint=true;await click('mint-btn');assert.equal(attempts.mint,2);assert.equal(f.mints,1);assert.equal(revealed,null);assert.match(status,/rejected/);rejectMint=false;
 revertMint=true;await click('mint-btn');assert.equal(attempts.mint,3);assert.equal(f.mints,1);assert.equal(revealed,null);assert.match(status,/failed or was reverted/);revertMint=false;
 assert.equal($('close-machine').disabled,false);await click('close-machine');resumed();
 assert.equal(stats().mints,1);assert.equal(stats().redemptions,1);assert.equal(stats().victories,4);
 console.log('PASS paused contract, wallet rejection and reverted receipt show no NFT reveal; close recovers');
 interact({action:'mint',title:'Prize Grab'});assert.equal(selected,'action-mint');assert.equal($('machine-origin-label').textContent,'Arcade paused');await click('close-machine');resumed();
 interact({action:'redeem',title:'Redeem'});assert.equal(selected,'action-redeem');await click('close-machine');resumed();
 interact({action:'burn',title:'Recycle'});assert.equal(selected,'action-burn');await click('close-machine');resumed();
 assert.ok(refreshes>0);
 // The sample is enabled only in this isolated test registry. The exact
 // production bridge is reused; only the cabinet manifest changes.
 async function winCombo(){
  interact({action:'game',id:'combo-test',title:'Combo Challenge'});
  assert.ok(pauseCheck());await new Promise(r=>setImmediate(r));
  assert.equal(root.FunfartArcadeHost.snapshot().session.gameId,'combo-demo');
  assert.equal($('claw-title').textContent,'Combo Challenge');
  assert.equal($('claw-reward-choices').hidden,true);
  const move=(x,ms)=>{padGame({x,select:false,back:false});time(ms);padGame({x:0,select:true,back:false});};
  move(-1,700);move(1,1440);move(-1,740);
  assert.equal(root.FunfartArcadeHost.snapshot().session.phase,'won');
  assert.equal(root.FunfartArcadeHost.snapshot().game.hits,3);
  assert.equal($('claw-reward-choices').hidden,false);
 }
 const previousMints=f.mints,previousRedeems=f.redemptions;
 await winCombo();assert.equal(f.mints,previousMints);assert.equal(f.redemptions,previousRedeems);
 assert.equal(vm.runInContext('openGameReward({mode:"mint",title:"forged"})',context),false);
 await click('claw-reward-mint');review('mint');assert.match($('machine-overlay-title').textContent,/Combo Challenge/);
 await click('mint-btn');assert.equal(f.mints,previousMints+1);assert.equal(revealed.tokenId,'1');await click('close-machine');resumed();
 await winCombo();f.balances['10']=2;await click('claw-reward-redeem');review('redeem');await vm.runInContext('updateRedeemEligibility()',context);await click('redeem-btn');assert.equal(f.redemptions,previousRedeems+1);assert.equal(f.balances['10'],1);assert.equal(revealed.name,'Fixture Prize 11');await click('close-machine');resumed();
 assert.equal(root.FunfartArcadeHost.snapshot().session,null);
 console.log('PASS opt-in second game loaded from local module and both paid mint / ticket redemption paths reuse the original handlers');
 // New production cabinet: click-to-walk via actual host pointer hook, with
 // letterboxed 600x400 CSS rect around the 400x400 logical canvas.
 async function winMoveToMint(){
  interact({action:'game',id:'future-b',title:'Move to Mint'});await new Promise(r=>setImmediate(r));
  const snapshot=()=>root.FunfartArcadeHost.snapshot();
  assert.equal(snapshot().session.gameId,'move-to-mint');assert.equal($('claw-title').textContent,'Move to Mint');assert.ok(pauseCheck());
  assert.equal($('claw-reward-choices').hidden,true);
  const tap=(x,y)=>$('claw-canvas').fire('pointerdown',{button:0,clientX:120+x,clientY:10+y});
  await tap(-50,200);assert.equal(snapshot().game.path.length,0); // letterbox ignored
  await fire('claw-reward-mint');assert.equal($('machine-overlay').hidden,true);
  for(const item of snapshot().game.items){if(snapshot().game.items.find(p=>p.id===item.id).collected)continue;await tap(item.x,item.y);time(4000);}
  assert.equal(snapshot().game.phase,'ready');assert.equal(snapshot().game.count,3);assert.equal($('claw-reward-choices').hidden,true);
  await tap(350,350);assert.equal(snapshot().session.phase,'won');assert.equal($('claw-reward-choices').hidden,false);
 }
 let oldMints=f.mints,oldRedeems=f.redemptions;
 // No NFT gate or wallet check is needed to enter or win local gameplay.
 context.contract=null;context.signer=null;context.lastLoadedWallet=null;$('mint-btn').disabled=true;
 await winMoveToMint();assert.equal(stats('guest').victories,1);assert.equal(stats().games.find(g=>g.gameId==='move-to-mint').victories,0);assert.equal(f.mints,oldMints);assert.equal(f.redemptions,oldRedeems);
 await click('claw-reward-mint');review('mint');assert.equal($('mint-btn').disabled,true);await fire('mint-btn');assert.equal(f.mints,oldMints);
 await click('close-machine');assert.equal(root.FunfartArcadeHost.snapshot().game.phase,'win');assert.ok(pauseCheck());
 context.contract=contract;context.signer={getAddress:async()=>wallet};context.lastLoadedWallet=wallet;$('mint-btn').disabled=false;
 await click('claw-reward-mint');review('mint');assert.match($('machine-overlay-title').textContent,/Move to Mint/);await click('mint-btn');assert.equal(f.mints,oldMints+1);await click('close-machine');resumed();
 await winMoveToMint();f.balances['10']=2;await click('claw-reward-redeem');review('redeem');await vm.runInContext('updateRedeemEligibility()',context);await click('redeem-btn');assert.equal(f.redemptions,oldRedeems+1);assert.equal(f.balances['10'],1);await click('close-machine');resumed();
 console.log('PASS Move to Mint gate-free gameplay, letterbox/tap, three items and explicit marker, both shared existing transaction handlers and return to room');

 assert.equal(stats().victories,7);assert.equal(stats().mints,3);assert.equal(stats().redemptions,3);assert.equal(stats().ticketsUsed,'3');
 assert.deepEqual(JSON.parse(JSON.stringify(stats().games.map(g=>[g.gameId,g.victories,g.mints,g.redemptions]))),[['claw',4,1,1],['move-to-mint',1,1,1],['feed-glutt',0,0,0],['combo-demo',2,1,1]]);
 assert.equal(stats('guest').history.length,1);assert.equal(stats(other).history.length,0);
 // Direct mint/redeem count toward totals, never a game victory.
 interact({action:'mint',title:'Prize Grab'});await click('mint-btn');await click('close-machine');resumed();
 interact({action:'redeem',title:'Redeem'});f.balances['10']=2;await vm.runInContext('updateRedeemEligibility()',context);await click('redeem-btn');await click('close-machine');resumed();
 assert.equal(stats().mints,4);assert.equal(stats().redemptions,4);assert.equal(stats().victories,7);
 assert.equal(stats().history.filter(e=>!e.source).length,2);
 console.log('PASS stats: one victory per completed round, review/cancel/rejection/revert do not inflate rewards; all games and direct station receipts correctly attributed');
 // Actual player stats UI and shell/controller routing (simulated DOM).
 await click('open-player-stats');assert.equal($('stats-overlay').hidden,false);assert.ok(pauseCheck());assert.equal($('app-shell').inert,true);
 assert.equal($('stats-wins').textContent,'7');assert.equal($('stats-level').textContent,'Lv. 2');assert.equal($('stats-xp').textContent,'700 XP');assert.equal($('stats-mints').textContent,'4');assert.equal($('stats-redemptions').textContent,'4');
 await click('stats-history');assert.equal($('stats-rows').children.length,4);assert.equal($('stats-page').textContent,'1–4 of 15');
 await $('stats-filter').fire('change',{target:{value:'mint'}});assert.equal($('stats-page').textContent,'1–4 of 4');
 await $('stats-scope').fire('change',{target:{value:'guest'}});assert.equal($('stats-wins').textContent,'1');assert.equal($('stats-mints').textContent,'0');
 await $('stats-filter').fire('change',{target:{value:'all'}});assert.equal($('stats-page').textContent,'1–1 of 1');
 padUI('back');assert.equal($('stats-overlay').hidden,true);assert.equal(pauseCheck(),false);
 context.lastLoadedWallet=other;await click('open-player-stats');assert.equal($('stats-wins').textContent,'0');await click('stats-close');resumed();
 context.lastLoadedWallet=wallet;
 // Re-open journal from the exact persisted storage records.
 const reloaded=root.FunfartArcadeStats.create({chainId:84532,contractAddress:context.CONTRACT_ADDRESS,storage:root.localStorage});
 assert.equal(reloaded.snapshot(wallet).history.length,15);
 console.log('PASS stats: profile separation, guest inspection, persistence, paginated filters, overlay freeze and controller back');
 // Successful redemption still appears in the journal if metadata/reveal fails afterwards.
 interact({action:'redeem',title:'Redeem'});f.balances['10']=2;await vm.runInContext('updateRedeemEligibility()',context);
 const readMetadata=context.readMetadata;context.readMetadata=async()=>{throw Error('offline gateway');};
 await click('redeem-btn');assert.equal(stats().redemptions,5);assert.equal(f.redemptions,5);
 context.readMetadata=readMetadata;await click('close-machine');resumed();
 console.log('PASS confirmed redemption tracked before post-transaction metadata failure');
 // Exercise Feed Glutt via the actual host and pointer/action callbacks.
 async function feedWin(){
  for(let seed=3;seed<=25;seed++){
   let n=seed;context.Math=Object.create(Math);context.Math.random=()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/2**32;
   interact({action:'game',id:'feed-glutt',title:'Feed Glutt'});await new Promise(r=>setImmediate(r));
   assert.equal(root.FunfartArcadeHost.snapshot().session.gameId,'feed-glutt');assert.ok(pauseCheck());
   const tap=x=>$('claw-canvas').fire('pointerdown',{button:0,clientX:120+x/2,clientY:10+340});
   await click('claw-drop');
   for(let i=0;i<3000;i++){
    const state=root.FunfartArcadeHost.snapshot().game;if(state.phase!=='play')break;
    if(state.hook?.caught)padGame({select:true,back:false});
    else {const target=state.objects.filter(o=>!o.hook&&o.value>0&&o.y>320&&o.y<720).sort((a,b)=>b.y-a.y)[0];
     if(target&&!state.objects.some(o=>(o.hook||o.value<0)&&o.y>580&&o.y<740&&Math.abs(o.x-target.x)<90))await tap(target.x);}
    time(20);
   }
   const state=root.FunfartArcadeHost.snapshot().game;
   if(state.phase==='win'){assert.equal($('claw-reward-choices').hidden,false);return;}
   assert.equal($('claw-reward-choices').hidden,true);await click('claw-close');resumed();
  }
  throw Error('Seeded Feed Glutt simulation could not win');
 }
 let feedM=f.mints,feedR=f.redemptions;
 await feedWin();assert.equal(f.mints,feedM);await click('claw-reward-mint');review('mint');assert.match($('machine-overlay-title').textContent,/Feed Glutt/);await click('mint-btn');await click('close-machine');resumed();
 await feedWin();assert.equal(f.redemptions,feedR);f.balances['10']=2;await click('claw-reward-redeem');review('redeem');await vm.runInContext('updateRedeemEligibility()',context);await click('redeem-btn');await click('close-machine');resumed();
 assert.equal(f.mints,feedM+1);assert.equal(f.redemptions,feedR+1);
 const feedStats=stats().games.find(g=>g.gameId==='feed-glutt');assert.equal(feedStats.victories,2);assert.equal(feedStats.mints,1);assert.equal(feedStats.redemptions,1);
 console.log('PASS Feed Glutt actual host controls, losses/wins, existing mint/redeem handlers and per-game journal integration');
 const saved=stats().progression.xp,counts=[f.mints,f.redemptions];
 interact({action:'desk',title:'Reward Exchange Desk'});assert.equal($('desk-overlay').hidden,false);assert.equal(pauseCheck(),true);
 await click('desk-redeem');review('redeem');assert.equal($('desk-overlay').hidden,true);
 await click('close-machine');assert.equal($('desk-overlay').hidden,false);assert.equal(pauseCheck(),true);
 await click('desk-recycle');review('burn');await click('close-machine');assert.equal($('desk-overlay').hidden,false);
 padUI('back');resumed();
 assert.deepEqual([f.mints,f.redemptions],counts);assert.equal(stats().progression.xp,saved);
 console.log('PASS desk choice opens original review, cancel returns to desk, controller back resumes without writes or XP');
})().catch(e=>{console.error(e);process.exitCode=1;});
