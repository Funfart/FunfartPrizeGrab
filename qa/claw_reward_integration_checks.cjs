// Runs the actual production claw UI, dialog bridge, mint/redeem handlers and
// existing offline ethers fixture. DOM, canvas, wallet, network and animation
// scheduling are simulated; no RPC, real signatures or live transactions.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
let active=null;
class Target{
 constructor(id=''){this.id=id;this.events={};this.hidden=false;this.disabled=false;this.dataset={};this.style={};this.textContent='';this.classList=new Set();this.classList.remove=this.classList.delete.bind(this.classList);this.classList.contains=this.classList.has.bind(this.classList);this.attributes={};this.inert=false;this.tabIndex=0;}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
 fire(type,props={}){return Promise.all((this.events[type]||[]).map(fn=>fn({preventDefault(){},target:this,...props})))}
 click(){if(!this.disabled)return this.fire('click');}
 focus(){active=this;} getContext(){return {fillRect(){},fillText(){},save(){},restore(){}}} setPointerCapture(){}
 setAttribute(k,v){this.attributes[k]=v;} appendChild(el){el.parentElement=this;} remove(){}
 matches(q){return q.includes('button')&&this.button;}
 getClientRects(){return this.hidden?[]:[{}];}
 closest(){return null;}
 querySelectorAll(){return this.id==='claw-overlay'?['claw-restart','claw-close','claw-canvas','claw-reward-mint','claw-reward-redeem'].map($).filter(e=>!e.disabled):[];}
}
const html=read('index.html'), ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const els=new Map(ids.map(id=>[id,new Target(id)]));
const $=id=>{if(!els.has(id))els.set(id,new Target(id));return els.get(id);};
for(const id of ['machine-overlay','claw-overlay','notice-overlay'])$(id).hidden=true;
for(const id of ['collection-modal','start-screen'])$(id).classList.add('hidden');
$('world-wallet-hub').parentElement=$('wallet-home');$('world-activity').parentElement=$('activity-home');
for(const id of ['mint-btn','redeem-btn','burn-btn','claw-reward-mint','claw-reward-redeem','claw-drop','claw-restart','claw-close','close-machine'])$(id).button=true;
const root=new Target(),document=new Target();root.FunfartClawEngine=require('../claw-engine.js');root.FunfartClawRender={draw(){}};
document.getElementById=$;document.createElement=()=>new Target();Object.defineProperty(document,'activeElement',{get:()=>active});
let now=0,next=0,frames=new Map(),resets=0,focuses=0,pauseCheck,interact,padUI,padGame;
root.FunfartShop={mount:opts=>{pauseCheck=opts.isPaused;interact=opts.onInteract;padUI=opts.onPadUI;padGame=opts.onPadGame;return {reset:()=>resets++,focus:()=>focuses++};}};
const context=vm.createContext({window:root,document,$,Image:class{},performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++next,fn);return next},cancelAnimationFrame:id=>frames.delete(id),console,setTimeout,clearTimeout});
vm.runInContext(read('qa/ethers-fixture.js'),context);
const registryBase=require('../arcade-registry.js');
const enabledDemo=registryBase.cabinets().map(c=>c.id==='future-b'?{...c,enabled:true,artFile:null,sub:'Play the combo challenge'}:c);
root.FunfartArcadeRegistry=registryBase.createRegistry(enabledDemo,async file=>vm.runInContext(read(file),context));
vm.runInContext(read('claw-ui.js'),context);
vm.runInContext(read('arcade-game-host.js'),context);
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
 await click('claw-restart');win();noWrites();assert.equal(revealed,null);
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
 release();await payment;mintBarrier=null;assert.equal(f.mints,1);assert.equal(revealed.tokenId,'1');assert.match(status,/Mint confirmed/);assert.equal(f.balances['1'],5);assert.equal($('close-machine').disabled,false);await click('close-machine');resumed();
 console.log('PASS disconnected/disabled gating, exact on-chain mint value via fixture, pending duplicate and close guards, event reveal');
 start();win();await click('claw-reward-redeem');review('redeem');assert.equal(f.balances['10'],3);
 await context.refreshArcade();await vm.runInContext('updateRedeemEligibility()',context);assert.equal($('redeem-btn').disabled,false);
 await click('redeem-btn');assert.equal(attempts.redeem,1);assert.equal(f.redemptions,1);assert.equal(f.balances['10'],2);assert.equal(f.balances['11'],2);assert.match(status,/Redemption confirmed/);assert.equal(revealed.name,'Fixture Prize 11');await click('close-machine');resumed();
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
 console.log('PASS paused contract, wallet rejection and reverted receipt show no NFT reveal; close recovers');
 interact({action:'mint',title:'Prize Grab'});assert.equal(selected,'action-mint');assert.equal($('machine-origin-label').textContent,'Arcade paused');await click('close-machine');resumed();
 interact({action:'redeem',title:'Redeem'});assert.equal(selected,'action-redeem');await click('close-machine');resumed();
 interact({action:'burn',title:'Recycle'});assert.equal(selected,'action-burn');await click('close-machine');resumed();
 assert.ok(refreshes>0);
 // The sample is enabled only in this isolated test registry. The exact
 // production bridge is reused; only the cabinet manifest changes.
 async function winCombo(){
  interact({action:'game',id:'future-b',title:'Combo Challenge'});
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
 console.log('PASS existing stand-alone mint, redeem and recycle stations remain accessible');
})().catch(e=>{console.error(e);process.exitCode=1;});
