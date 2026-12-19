/* Browser input, camera and contextual interaction adapter. No Web3 operations here. */
(function(root){
'use strict';
const E=root.FunfartShopEngine, R=root.FunfartShopRender;
function mount(opts){
 const $=id=>document.getElementById(id),canvas=$('shop-canvas'),stage=$('shop-stage'),ctx=canvas.getContext('2d');
 const prompt=$('proximity-bubble'),promptName=$('proximity-name'),promptText=$('proximity-action'),act=$('shop-interact'),hint=$('shop-hint'),joy=$('shop-joystick'),knob=$('joystick-knob');
 const s=E.createState(),images={},keys=new Set();let pointerId=null,touch={x:0,y:0},camera={x:0,y:0,scale:1,ox:0,oy:0},cw=1,ch=1,dpr=1,prev=performance.now(),lastNear=null,gamepadButtons=[],navAt=0,wasPaused=false,gamepadArmed=false,lastPadIndex=null;
 for(const sp of E.sprites){const im=new Image();im.src='assets/sprites/'+sp.file;images[sp.id]=im;im.addEventListener('error',()=>{hint.textContent='One sprite failed to load. Other characters remain playable.'});}
 images.art={};const artFiles={...R.artFiles};for(const m of E.machines)if(m.artFile)artFiles[m.id]=m.artFile;for(const [id,file] of Object.entries(artFiles)){const im=new Image();im.src="assets/arcade/"+file;images.art[id]=im;im.addEventListener("error",()=>{hint.textContent="One arcade art asset could not load. Fallback art remains playable."});}
 const paused=()=>document.hidden||opts.isPaused();
 const reset=()=>{keys.clear();touch={x:0,y:0};if(pointerId!==null){try{joy.releasePointerCapture(pointerId)}catch{}}pointerId=null;knob.style.transform='translate(-50%, -50%)';s.player.path=[];s.target=null;s.player.moving=false;};
 function syncPause(){
  const next=paused();if(next&&!wasPaused)reset();s.paused=next;wasPaused=next;
  if(next){prompt.hidden=true;act.disabled=true}
 }
 function layout(){
  const b=stage.getBoundingClientRect();if(b.width<1||b.height<1)return;
  cw=b.width;ch=b.height;dpr=Math.min(2,root.devicePixelRatio||1);
  canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);
 }
 const floor=document.createElement('canvas');floor.width=E.W;floor.height=E.H;R.drawBackground(floor.getContext('2d'),E);
 const fitCamera=()=>E.cameraFor(s.player,cw,ch);
 const screen=(p)=>({x:(p.x-camera.x)*camera.scale+camera.ox,y:(p.y-camera.y)*camera.scale+camera.oy});
 function interact(){
  if(paused())return false;
  const n=E.near(s);if(!n)return false;
  // Interacting is a separate explicit action from walking. Never initiate a mint here.
  reset();opts.onInteract(n);syncPause();return true;
 }
 function updatePrompt(){
  const n=s.paused?null:E.near(s);lastNear=n;
  prompt.hidden=!n;act.disabled=!n;
  if(!n)return;
  promptName.textContent=n.title;promptText.textContent=(n.action==='npc'?'Talk':n.action==='desk'?'Exchange':n.action==='wardrobe'?'Customize':n.action==='collection'?'Browse':n.action==='mint'?'Mint review':n.action==='future'?'Inspect':'Play')+' · E / A';
  act.textContent=n.action==='npc'?'Talk':'Interact';
  const at=screen({x:n.ax,y:n.ay});
  const w=Math.min(190,cw-20);
  prompt.style.left=E.clamp(at.x,w/2+5,cw-w/2-5)+'px';
  prompt.style.top=E.clamp(at.y-45,65,Math.max(65,ch-100))+'px';
 }
 function editable(t){return t?.matches?.('input,textarea,select,button,a,[contenteditable="true"]');}
 const dirs={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
 root.addEventListener('keydown',e=>{
  if(paused()||e.ctrlKey||e.altKey||e.metaKey||editable(e.target))return;
  const k=e.key.toLowerCase();if(dirs[k]){e.preventDefault();keys.add(k);}
  if((k==='e'||k===' '||k==='enter')&&!e.repeat){e.preventDefault();interact();}
 });
 root.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 root.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 canvas.addEventListener('pointerdown',e=>{
  if(paused()||e.button!==0)return;syncPause();e.preventDefault();canvas.focus({preventScroll:true});
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left-camera.ox)/camera.scale+camera.x,y=(e.clientY-b.top-camera.oy)/camera.scale+camera.y,n=E.hit(s,x,y);
  if(n)E.setTarget(s,{x:n.ax,y:n.ay});else E.setTarget(s,{x,y});
 });
 prompt.addEventListener('click',interact);act.addEventListener('click',interact);
 function joystick(e){
  const b=joy.getBoundingClientRect(),dx=e.clientX-(b.left+b.width/2),dy=e.clientY-(b.top+b.height/2),radius=Math.max(18,b.width*.32),mag=Math.hypot(dx,dy),n=Math.max(radius,mag);
  touch={x:dx/n,y:dy/n};knob.style.transform='translate(calc(-50% + '+touch.x*radius+'px), calc(-50% + '+touch.y*radius+'px))';
 }
 joy.addEventListener('pointerdown',e=>{if(paused()||pointerId!==null)return;e.preventDefault();pointerId=e.pointerId;joy.setPointerCapture(pointerId);joystick(e)});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===pointerId)joystick(e)});
 function release(e){if(e.pointerId!==pointerId)return;pointerId=null;touch={x:0,y:0};knob.style.transform='translate(-50%, -50%)';}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(name,release);
 function controller(){
  const pads=navigator.getGamepads?navigator.getGamepads():[],pad=Array.from(pads||[]).find(p=>p&&p.connected);
  if(!pad){opts.onPadGame?.({x:0,y:0,select:false,back:false});gamepadButtons=[];gamepadArmed=false;lastPadIndex=null;return{x:0,y:0}}
  if(lastPadIndex!==pad.index){lastPadIndex=pad.index;gamepadArmed=false;gamepadButtons=[]}
  const b=pad.buttons.map(b=>b.pressed),pressed=i=>!!b[i]&&!gamepadButtons[i],rawx=pad.axes[0]||0,rawy=pad.axes[1]||0,dead=v=>Math.abs(v)>.24?v:0;
  const dx=dead(rawx)+(b[15]?1:0)-(b[14]?1:0),dy=dead(rawy)+(b[13]?1:0)-(b[12]?1:0);
  // Require an initial neutral state on connection; held A never activates a new dialog.
  if(!gamepadArmed&&!b[0]&&!b[1]&&Math.abs(dx)+Math.abs(dy)<.1)gamepadArmed=true;
  if(gamepadArmed){
   if(paused()){
    if(opts.onPadGame?.({x:dx,y:dy,select:pressed(0),back:pressed(1)})){gamepadButtons=b;return {x:0,y:0};}
    const now=performance.now();
    if((Math.abs(dx)>.45||Math.abs(dy)>.45)&&now>navAt){opts.onPadUI?.(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));navAt=now+250}
    if(pressed(0))opts.onPadUI?.('select');
    if(pressed(1))opts.onPadUI?.('back');
   }else if(pressed(0))interact();
  }
  gamepadButtons=b;return {x:dx,y:dy};
 }
 function loop(now){
  const dt=Math.min(.05,(now-prev)/1000);prev=now;syncPause();
  const pad=controller();syncPause();
  let x=0,y=0;for(const k of keys){x+=dirs[k][0];y+=dirs[k][1];}
  if(!x&&!y){x=touch.x||pad.x;y=touch.y||pad.y}
  const mag=Math.hypot(x,y);if(mag>1){x/=mag;y/=mag}
  E.step(s,dt,{x,y});
  camera=fitCamera();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#100d1d';ctx.fillRect(0,0,cw,ch);
  R.draw(ctx,E,s,images,camera,floor);updatePrompt();requestAnimationFrame(loop);
 }
 new ResizeObserver(layout).observe(stage);layout();requestAnimationFrame(loop);
 function appearance(loadout){
  const A=root.FunfartArcadeAvatar;
  return {sprite:E.sprites.find(sp=>sp.id===loadout?.character)||E.sprites[0],appearance:{aura:A?.item('aura',loadout?.aura)?.id||'classic',color:A?.item('aura',loadout?.aura)?.color||'#b7fd72',charm:A?.item('charm',loadout?.charm)?.id||'none'}};
 }
 function setAvatar(loadout){Object.assign(s.player,appearance(loadout));}
 function previewAvatar(target,loadout,dir=0){
  const c=target.getContext('2d'),look=appearance(loadout);
  c.clearRect(0,0,target.width,target.height);c.imageSmoothingEnabled=false;
  const size=Math.min((target.height-14)/1.17,target.width*.75);
  R.drawAvatarPreview(c,{x:target.width/2,y:target.height-size*.17-6,sprite:{...look.sprite,size},appearance:look.appearance,dir,moving:false,anim:0},images,E);
 }
 const api={setAvatar,previewAvatar,reset,focus:()=>canvas.focus({preventScroll:true}),getState:()=>({player:{x:s.player.x,y:s.player.y,dir:s.player.dir,moving:s.player.moving},avatar:{character:s.player.sprite.id,aura:s.player.appearance?.aura||'classic',charm:s.player.appearance?.charm||'none'},npcs:s.npcs.map(n=>({id:n.sprite.id,x:n.x,y:n.y,dir:n.dir,moving:n.moving})),paused:paused(),near:E.near(s)?.id||null,time:s.time,camera:{...camera}}),syncPause};
 root.FunfartShop.snapshot=api.getState;return api;
}
root.FunfartShop={mount};
})(window);
