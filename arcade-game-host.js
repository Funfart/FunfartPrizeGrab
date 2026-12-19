/* Shared local arcade game runtime and reward-choice UI.
 * The host never receives contract, wallet or signer objects. It only hands a
 * currently active victory's explicit choice to the application's review UI. */
(function(root){
'use strict';
const Registry=root.FunfartArcadeRegistry;
const routes=['mint','redeem'];
function mount(opts={}){
 const $=id=>document.getElementById(id);
 const overlay=$('claw-overlay'),canvas=$('claw-canvas'),ctx=canvas.getContext('2d'),
 title=$('claw-title'),left=$('claw-left'),right=$('claw-right'),up=$('arcade-up'),down=$('arcade-down'),primary=$('claw-drop'),
 restart=$('claw-restart'),close=$('claw-close'),status=$('claw-status'),metric=$('claw-attempts'),metricLabel=$('arcade-metric-label'),
 playControls=$('claw-play-controls'),choices=$('claw-reward-choices'),mint=$('claw-reward-mint'),redeem=$('claw-reward-redeem'),note=$('claw-bottom-note');
 let round=null,serial=0,roundSerial=0,raf=0,prev=0,pad={x:0,y:0},loadVersion=0;
 const keyDirs={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'up',w:'up',arrowdown:'down',s:'down'};
 const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]},keys=new Set(),pointers=new Map();
 const setText=(el,value)=>{value=String(value??'');if(el.textContent!==value)el.textContent=value;};
 function clear(){keys.clear();pointers.clear();pad={x:0,y:0};}
 function cancelFrame(){if(raf)cancelAnimationFrame(raf);raf=0;}
 function hide(){cancelFrame();clear();overlay.hidden=true;choices.hidden=true;mint.disabled=redeem.disabled=true;}
 const playing=()=>round?.phase==='playing';
 const visible=()=>!!round&&round.phase!=='review';
 function setChoices(on){choices.hidden=!on;mint.disabled=redeem.disabled=!on;playControls.hidden=on;}
 function safeMessage(message){
  ctx.fillStyle='#171322';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#f3dfef';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 25px sans-serif';ctx.fillText(message,canvas.width/2,canvas.height/2);
 }
 function reportFailure(error){
  if(!round)return;
  cancelFrame();clear();round.phase='error';round.state=null;round.review=null;
  console.warn('Arcade game unavailable:',error);
  overlay.hidden=false;setChoices(false);playControls.hidden=true;
  setText(status,'Game unavailable. Retry or exit to the arcade.');
  setText(metric,'—');setText(metricLabel,'Round: ');setText(restart,'Retry');restart.disabled=false;
  setText(note,'No reward unlocked. No transaction was requested.');safeMessage('MACHINE UNAVAILABLE');
  restart.focus();
 }
 function validateDriver(d){
  if(!d||!['horizontal','2d'].includes(d.controls)||!Number.isInteger(d.width)||!Number.isInteger(d.height)||d.width<160||d.height<120||d.width>2048||d.height>2048)throw Error('Invalid game dimensions or controls');
  for(const method of ['create','step','action','isWon','hud','draw'])if(typeof d[method]!=='function')throw Error('Missing game method: '+method);
  return d;
 }
 function configure(d){
  canvas.width=d.width;canvas.height=d.height;
  canvas.style.aspectRatio=d.width+' / '+d.height;
  canvas.setAttribute('aria-label',d.canvasLabel||round.cabinet.title+' game. Use directions and action to play.');
  const vertical=d.controls==='2d';up.hidden=down.hidden=!vertical;
  playControls.dataset.controls=vertical?'2d':'horizontal';
 }
 function drawFrame(){ctx.save();try{round.driver.draw(ctx,round.state);}finally{ctx.restore();}}
 function renderPlaying(){
  const hud=round.driver.hud(round.state)||{};
  setChoices(false);playControls.hidden=false;
  const move=hud.canMove!==false;
  left.disabled=right.disabled=up.disabled=down.disabled=!move;
  primary.disabled=hud.canAct===false;setText(primary,hud.actionLabel||'ACTION');
  setText(status,hud.status||'Play the game.');setText(metricLabel,(hud.metricLabel||'Score')+': ');setText(metric,hud.metricValue??0);
  setText(restart,'Restart');restart.disabled=false;
  setText(note,round.driver.help||'Free play · NFT options unlock after a win. Directions / action · controller A / B.');
  drawFrame();
 }
 // Optional observers cannot block gameplay or reward selection.
 function notify(name,event){try{return opts[name]?.(event);}catch(e){console.warn('Arcade stats observer failed:',e);}}
 function showWin(){
  cancelFrame();clear();round.phase='won';round.review=null;
  if(!round.victoryReported){round.victoryReported=true;round.progression=notify('onVictory',round.lifecycle);}
  overlay.hidden=false;setChoices(true);restart.disabled=false;setText(restart,'Play again');
  left.disabled=right.disabled=up.disabled=down.disabled=primary.disabled=true;
  const hud=round.driver.hud(round.state)||{};setText(metric,hud.metricValue??0);
  setText(status,round.progression?.xp?'Victory! +'+round.progression.xp+' XP · Choose a reward option.':'You won! Choose a reward option; no NFT has been claimed yet.');
  setText(note,'No NFT awarded yet. Review the selected transaction before confirming.');
  drawFrame();mint.focus();
 }
 function renderOrWin(){
  if(round.driver.isWon(round.state)===true){showWin();return;}
  renderPlaying();
 }
 function vector(){
  const pressed=new Set([...keys].map(k=>keyDirs[k]));for(const value of pointers.values())pressed.add(value);
  let x=Number(pressed.has('right'))-Number(pressed.has('left')),y=Number(pressed.has('down'))-Number(pressed.has('up'));
  if(round.driver.controls==='horizontal')y=0;
  if(!x&&!y){x=pad.x;y=round.driver.controls==='2d'?pad.y:0;}
  const n=Math.hypot(x,y);return n>1?{x:x/n,y:y/n}:{x,y};
 }
 function frame(now){
  raf=0;if(!playing())return;
  const dt=Math.min(.05,Math.max(0,(now-prev)/1000));prev=now;
  try{if(!document.hidden){round.driver.step(round.state,dt,vector());renderOrWin();}}
  catch(error){reportFailure(error);}
  if(playing())raf=requestAnimationFrame(frame);
 }
 function freshRound(){
  cancelFrame();clear();
  try{
   round.state=round.driver.create();round.phase='playing';round.review=null;
   configure(round.driver);overlay.hidden=false;
   // A newly created state is not allowed to start as a victory.
   if(round.driver.isWon(round.state)===true)throw Error('Game cannot start already won');
   round.lifecycle=Object.freeze({roundId:++roundSerial,sessionId:round.id,cabinetId:round.cabinet.id,gameId:round.cabinet.gameId,title:round.cabinet.title});
   round.victoryReported=false;
   notify('onRoundStart',round.lifecycle);
   renderPlaying();canvas.focus();prev=performance.now();raf=requestAnimationFrame(frame);
  }catch(error){reportFailure(error);}
 }
 function loadGame(){
  const thisRound=round,version=++loadVersion;
  cancelFrame();clear();round.phase='loading';round.driver=null;round.state=null;round.review=null;
  setChoices(false);playControls.hidden=true;setText(status,'Loading '+round.cabinet.title+'…');
  setText(metricLabel,'Round: ');setText(metric,'—');restart.disabled=true;setText(restart,'Restart');
  setText(note,'Free play · NFT options unlock after a win.');close.focus();
  canvas.width=800;canvas.height=600;canvas.style.aspectRatio='4 / 3';safeMessage('LOADING GAME…');
  const ready=factory=>{
   if(round!==thisRound||version!==loadVersion)return;
   try{round.driver=validateDriver(factory());freshRound();}catch(error){reportFailure(error);}
  };
  const failed=error=>{if(round===thisRound&&version===loadVersion)reportFailure(error);};
  const registered=Registry.getFactory(round.cabinet.id);
  if(registered)ready(registered);else Registry.load(round.cabinet.id).then(ready,failed);
 }
 function open(id){
  if(round)return false;
  const cabinet=Registry.get(id);if(!cabinet?.enabled)return false;
  round={id:++serial,cabinet,phase:'loading',driver:null,state:null,review:null};setText(title,cabinet.title);
  overlay.hidden=false;loadGame();return true;
 }
 function reset(){
  if(!visible()||round.phase==='loading')return;
  if(round.phase==='error'){loadGame();return;}
  freshRound();
 }
 function exit(){
  if(!visible())return;
  ++loadVersion;hide();round=null;opts.onClose?.();
 }
 function choose(mode){
  if(round?.phase!=='won'||!routes.includes(mode))return false;
  try{if(round.driver.isWon(round.state)!==true)return false;}catch(error){reportFailure(error);return false;}
  const ticket=Object.freeze({sessionId:round.id,cabinetId:round.cabinet.id,title:round.cabinet.title,mode});
  round.review=ticket;round.phase='review';hide();
  try{
   if(opts.onRewardChoice?.(ticket)===true)return true;
  }catch(error){console.warn('Could not open arcade reward review',error);}
  if(round?.review===ticket)showWin();
  return false;
 }
 function matchesReview(ticket){return round?.phase==='review'&&round.review===ticket;}
 function finishReview(back){
  if(round?.phase!=='review')return false;
  if(back){try{showWin();return true;}catch(error){reportFailure(error);return true;}}
  hide();round=null;return false;
 }
 function action(){
  if(!playing()||primary.disabled)return;
  try{if(round.driver.action(round.state))clear();renderOrWin();}catch(error){reportFailure(error);}
 }
 function stepOnce(dir){
  if(!playing())return;
  try{const [x,y]=dirs[dir];round.driver.step(round.state,.05,{x,y});renderOrWin();}catch(error){reportFailure(error);}
 }
 function pointerButton(button,dir){
  button.addEventListener('pointerdown',e=>{
   if(!playing()||button.disabled||button.hidden||e.button!==0)return;
   e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,dir);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>pointers.delete(e.pointerId));
  button.addEventListener('click',e=>{if(e.detail===0&&playing()&&!button.disabled&&!button.hidden)stepOnce(dir);});
 }
 // Optional click/tap-to-move hook for exploration games. Other drivers
 // continue to use the same buttons/keyboard/controller without changes.
 canvas.addEventListener('pointerdown',e=>{
  if(!playing()||e.button!==0||typeof round.driver.pointer!=='function')return;
  const b=canvas.getBoundingClientRect(),scale=Math.min(b.width/canvas.width,b.height/canvas.height);
  if(!Number.isFinite(scale)||scale<=0)return;
  const x=(e.clientX-b.left-(b.width-canvas.width*scale)/2)/scale,
        y=(e.clientY-b.top-(b.height-canvas.height*scale)/2)/scale;
  if(x<0||y<0||x>canvas.width||y>canvas.height)return;
  e.preventDefault();canvas.focus({preventScroll:true});clear();
  try{if(typeof round.driver.pointerMove==='function')canvas.setPointerCapture?.(e.pointerId);round.driver.pointer(round.state,x,y);renderOrWin();}catch(error){reportFailure(error);}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!playing()||!(e.buttons&1)||typeof round.driver.pointerMove!=='function')return;
  const b=canvas.getBoundingClientRect(),scale=Math.min(b.width/canvas.width,b.height/canvas.height);
  if(!(scale>0))return;
  const x=(e.clientX-b.left-(b.width-canvas.width*scale)/2)/scale,y=(e.clientY-b.top-(b.height-canvas.height*scale)/2)/scale;
  try{round.driver.pointerMove(round.state,x,y);renderOrWin();}catch(error){reportFailure(error);}
 });
 pointerButton(left,'left');pointerButton(right,'right');pointerButton(up,'up');pointerButton(down,'down');
 primary.addEventListener('click',action);restart.addEventListener('click',reset);close.addEventListener('click',exit);
 mint.addEventListener('click',()=>choose('mint'));redeem.addEventListener('click',()=>choose('redeem'));
 root.addEventListener('keydown',e=>{
  if(!visible()||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(k==='escape'){e.preventDefault();exit();return;}
  if(round.phase==='won'){
   if(k==='arrowleft'||k==='a'||k==='arrowright'||k==='d'){e.preventDefault();(k==='arrowleft'||k==='a'?mint:redeem).focus();}
   else if(e.repeat&&(k===' '||k==='enter'||k==='e'))e.preventDefault();
   else if(k==='e'&&(e.target===mint||e.target===redeem)){e.preventDefault();choose(e.target===mint?'mint':'redeem');}
   return;
  }
  if(!playing())return;
  if(keyDirs[k]){e.preventDefault();keys.add(k);}
  else if(k===' '||k==='e'||k==='enter'){
   if(e.target?.matches?.('button'))return;e.preventDefault();if(!e.repeat)action();
  }
 });
 root.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 root.addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{clear();prev=performance.now();});
 function onPad({x=0,y=0,select,back}){
  if(!visible())return false;if(back){exit();return true;}
  if(!playing()){pad={x:0,y:0};return false;}
  const dead=v=>Math.abs(v)>.24?Math.max(-1,Math.min(1,v)):0;
  pad={x:dead(x),y:dead(y)};if(select)action();return true;
 }
 const snapshot=()=>round?.state?JSON.parse(JSON.stringify(round.state)):null;
 const api={open,isActive:()=>!!round,isOpen:visible,matchesReview,finishReview,pad:onPad,snapshot,
  session:()=>round?{id:round.id,cabinetId:round.cabinet.id,gameId:round.cabinet.gameId,phase:round.phase}:null};
 root.FunfartArcadeHost.snapshot=()=>({session:api.session(),game:snapshot()});
 // Keep the prior read-only claw QA/debug entry point, even in the shared host.
 root.FunfartClaw={snapshot:()=>round?.cabinet.gameId==='claw'?snapshot():null};
 return Object.freeze(api);
}
root.FunfartArcadeHost={mount};
})(window);
