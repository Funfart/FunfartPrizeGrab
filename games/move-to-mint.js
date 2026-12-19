/* MoveToMint port from the supplied MoveToMint-main/game.js.
 * Preserves original character/room PNGs, 3 randomly placed collectibles,
 * auto-pickup and final golden marker. No Phaser/CDN, NFT gate, wallet or
 * transaction code: the shared arcade host owns reward choice and review. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.FunfartArcadeRegistry.register('move-to-mint',()=>api.makeDriver(root.Image));
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const W=400,H=400,SPEED=240,R=10,COUNT=3,GRID=10,EPS=1e-7;
const START={x:200,y:220},EXIT={x:350,y:350};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const boxes=[
 // Footprint collision volumes, adapted from the source's visible props.
 {id:'laptop',x:51,y:21,w:82,h:52},
 {id:'tenk',x:42,y:75,w:40,h:48},
 {id:'goldy',x:205,y:31,w:96,h:45},
 {id:'bed',x:36,y:179,w:114,h:41},
 {id:'whimp',x:76,y:170,w:29,h:23},
 {id:'plant',x:46,y:302,w:29,h:45}
];
function blocked(x,y){
 if(x<48||x>386||y<48||y>386)return true;
 return boxes.some(b=>x+R>b.x+EPS&&x-R<b.x+b.w-EPS&&y+R>b.y+EPS&&y-R<b.y+b.h-EPS);
}
function clearLine(a,b){
 // Exact swept segment vs expanded body boxes: no corner clipping from
 // sampling a short collision between frames. Room bounds are convex.
 if(blocked(a.x,a.y)||blocked(b.x,b.y))return false;
 for(const box of boxes){
  let enter=0,leave=1,hit=true;
  for(const axis of ['x','y']){
   const lo=box[axis]-R+EPS,hi=box[axis]+box[axis==='x'?'w':'h']+R-EPS;
   const delta=b[axis]-a[axis];
   if(Math.abs(delta)<EPS){if(a[axis]<=lo||a[axis]>=hi){hit=false;break;}continue;}
   const t1=(lo-a[axis])/delta,t2=(hi-a[axis])/delta;
   enter=Math.max(enter,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
   if(enter>leave){hit=false;break;}
  }
  if(hit&&leave>enter+EPS)return false;
 }
 return true;
}
const nodes=[];
for(let y=50;y<=380;y+=GRID)for(let x=50;x<=380;x+=GRID)if(!blocked(x,y))nodes.push({x,y});
const key=p=>p.x+','+p.y;
const nodeMap=new Map(nodes.map(p=>[key(p),p]));
function nearest(p,accept=()=>true){
 let best=null,dist=Infinity;
 for(const n of nodes){const d=distance(n,p);if(d<dist&&accept(n)){dist=d;best=n;}}
 return best;
}
const dirs=[[-GRID,0],[GRID,0],[0,-GRID],[0,GRID],[-GRID,-GRID],[-GRID,GRID],[GRID,-GRID],[GRID,GRID]];
function pathfind(start,dest){
 const target={x:clamp(dest.x,48,386),y:clamp(dest.y,48,386)};
 if(clearLine(start,target))return [target];
 const from=nearest(start,n=>clearLine(start,n));if(!from)return [];
 const q=[from],prev=new Map([[key(from),null]]);let best=from,dd=distance(from,target);
 for(let k=0;k<q.length;k++){
  const p=q[k],d=distance(p,target);if(d<dd){best=p;dd=d;}
  if(d<1)break;
  for(const [dx,dy] of dirs){
   const n=nodeMap.get(key({x:p.x+dx,y:p.y+dy}));
   if(n&&!prev.has(key(n))&&clearLine(p,n)){prev.set(key(n),p);q.push(n);}
  }
 }
 const raw=[];for(let p=best;p;p=prev.get(key(p)))raw.push(p);
 raw.reverse();if(!blocked(target.x,target.y)&&clearLine(best,target))raw.push(target);
 // Smooth across open floor without crossing any solid object.
 const path=[];let current=start;
 for(let i=0;i<raw.length;){
  let j=raw.length-1;while(j>i&&!clearLine(current,raw[j]))j--;
  const n=raw[j];if(distance(current,n)>.25)path.push({x:n.x,y:n.y});
  current=n;i=j+1;
 }
 return path;
}
// Prevalidated finite candidates: guaranteed reachable, outside prop art and
// away from the initial avatar / final marker. Random selection never softlocks.
const propArt=[
 {x:50,y:0,w:85,h:75},{x:36,y:50,w:50,h:72},{x:202,y:0,w:100,h:80},
 {x:32,y:150,w:120,h:70},{x:25,y:250,w:59,h:96}
];
const candidates=nodes.filter(p=>p.x>=65&&p.x<=350&&p.y>=70&&p.y<=350&&p.x%20===0&&p.y%20===0&&
 distance(p,START)>=55&&distance(p,EXIT)>=48&&!propArt.some(b=>p.x+10>b.x&&p.x-10<b.x+b.w&&p.y+10>b.y&&p.y-10<b.y+b.h)&&
 (()=>{const path=pathfind(START,p);return path.length&&distance(path[path.length-1],p)<1;})());
function spawn(rng=Math.random){
 const pool=[...candidates],out=[];
 while(out.length<COUNT&&pool.length){
  const i=clamp(Math.floor((Number(rng())||0)*pool.length),0,pool.length-1);
  const p=pool.splice(i,1)[0];if(out.every(v=>distance(v,p)>=48))out.push(p);
 }
 if(out.length!==COUNT){out.length=0;for(const p of [{x:180,y:100},{x:320,y:180},{x:180,y:340}])out.push(p);}
 return out.map((p,i)=>({id:i,x:p.x,y:p.y,collected:false}));
}
function create(rng=Math.random){
 return {x:START.x,y:START.y,items:spawn(rng),count:0,phase:'collect',won:false,time:0,
  direction:'idle',animTime:0,path:[],target:null};
}
function setDirection(s,dir,dt){if(s.direction!==dir){s.direction=dir;s.animTime=0;}else s.animTime+=dt;}
function collect(s){
 for(const item of s.items){
  if(!item.collected&&distance(s,item)<=19){item.collected=true;s.count++;}
 }
 if(s.count===COUNT&&s.phase==='collect'){s.phase='ready';}
}
function finish(s){
 if(s.phase!=='ready'||s.count!==COUNT)return false;
 s.phase='win';s.won=true;s.path=[];s.target=null;s.direction='idle';return true;
}
function action(s){return s.phase==='ready'&&distance(s,EXIT)<=35?finish(s):false;}
function pointer(s,x,y){
 if(s.won||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>W||y<0||y>H)return false;
 // The uploaded game explicitly activates a clickable victory object at
 // (350,350) once all three items have been collected.
 if(s.phase==='ready'&&distance({x,y},EXIT)<=23)return finish(s);
 s.path=pathfind(s,{x,y});s.target=s.path.length?{...s.path[s.path.length-1]}:null;
 return true;
}
function step(s,dt,input={}){
 if(s.won)return;dt=clamp(Number.isFinite(dt)?dt:0,0,.05);s.time+=dt;
 let dx=Number.isFinite(input.x)?input.x:0,dy=Number.isFinite(input.y)?input.y:0;
 const start={x:s.x,y:s.y},mag=Math.hypot(dx,dy);
 if(mag>.05){
  s.path=[];s.target=null;
  if(mag>1){dx/=mag;dy/=mag;}
  const nx=s.x+dx*SPEED*dt,ny=s.y+dy*SPEED*dt;
  if(clearLine(s,{x:nx,y:ny})){s.x=nx;s.y=ny;}
  else{if(clearLine(s,{x:nx,y:s.y}))s.x=nx;if(clearLine(s,{x:s.x,y:ny}))s.y=ny;}
 }else if(s.path.length){
  let budget=SPEED*dt;
  while(budget>0&&s.path.length){
   const p=s.path[0],d=distance(s,p);if(d<.01){s.path.shift();continue;}
   const take=Math.min(budget,d),n={x:s.x+(p.x-s.x)*take/d,y:s.y+(p.y-s.y)*take/d};
   if(!clearLine(s,n)){s.path=[];break;}
   s.x=n.x;s.y=n.y;budget-=take;
   if(take>=d-.001)s.path.shift();
  }
  if(!s.path.length)s.target=null;
 }
 dx=s.x-start.x;dy=s.y-start.y;
 const moving=Math.hypot(dx,dy)>.05;
 setDirection(s,moving?(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')):'idle',dt);
 collect(s);
}
const ASSETS={
 background:'Background_Grey+.png',bed:'BG_Bed.png',laptop:'LaptopDesk.png',plant:'plant.png',rug:'rug2.png'
};
for(const name of ['idle','up','down','left','right'])for(let i=1;i<=2;i++)ASSETS[name+i]=name+i+'+.png';
for(let i=1;i<=4;i++)ASSETS['tenk'+i]='10k'+i+'.png';
for(let i=1;i<=8;i++)ASSETS['goldy'+i]='goldy'+i+'.png';
for(let i=1;i<=2;i++)ASSETS['whimp'+i]='whimp'+i+'.png';
const frame=(clock,fps,count)=>1+Math.floor(clock*fps)%count;
function draw(ctx,s,images={}){
 ctx.imageSmoothingEnabled=false;
 function pic(id,x,y,w,h,color='#52546a'){
  const im=images[id];if(im&&(im.naturalWidth||im.width)>0){ctx.drawImage(im,x,y,w,h);return true;}
  if(color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}return false;
 }
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
 function label(text,x,y,size,col,align='center'){ctx.font='bold '+size+'px sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(text,x,y);}
 rect(0,0,W,H,'#6199bc');pic('background',0,0,W,H);
 pic('rug',154,157.5,142,85,'#39976a');
 const things=[
  {y:73,draw:()=>pic('laptop',50,0,85,75,'#34394c')},
  {y:122,draw:()=>pic('tenk'+frame(s.time,5,4),36,50,50,72,'#f3e1c9')},
  {y:77,draw:()=>pic('goldy'+frame(s.time,5,8),100,-120,300,300,null)},
  {y:220,draw:()=>pic('bed',32,160,120,60,'#5483ac')},
  {y:221,draw:()=>pic('whimp'+frame(s.time,5,2),64,150,48,48,null)},
  {y:346,draw:()=>pic('plant',25,250,59,96,'#448d57')}
 ];
 for(const p of s.items)if(!p.collected)things.push({y:p.y,draw:()=>{
  rect(p.x-9,p.y-9,18,18,'#493432');rect(p.x-8,p.y-8,16,16,'#ffcc00');rect(p.x-6,p.y-6,12,3,'#fff2a6');
 }});
 if(s.phase==='ready'){
  things.push({y:EXIT.y,draw:()=>{const pulse=1+Math.floor(s.time*3)%2;
   rect(EXIT.x-15-pulse,EXIT.y-15-pulse,30+2*pulse,30+2*pulse,'#5f543b');
   rect(EXIT.x-11,EXIT.y-11,22,22,'#ffcc00');rect(EXIT.x-7,EXIT.y-7,14,14,'#fff3b0');label('!',EXIT.x,EXIT.y+1,15,'#60402c');
   label('FINISH',EXIT.x,EXIT.y+22,10,'#263849');
  }});
 }
 if(s.target&&!s.won){ctx.strokeStyle='#d9f5ed';ctx.lineWidth=1;ctx.beginPath();ctx.arc(s.target.x,s.target.y,6,0,Math.PI*2);ctx.stroke();}
 things.push({y:s.y,draw:()=>{
  ctx.fillStyle='#203d5a55';ctx.beginPath();ctx.ellipse(s.x,s.y,17,5,0,0,Math.PI*2);ctx.fill();
  if(!pic(s.direction+frame(s.animTime,s.direction==='idle'?2:6,2),s.x-48,s.y-88,96,96,null)){
   rect(s.x-10,s.y-27,20,24,'#eb5aab');rect(s.x-8,s.y-33,16,8,'#ffcf52');
  }
 }});
 things.sort((a,b)=>a.y-b.y).forEach(t=>t.draw());
 // Original green collected-icon HUD; top left over the border rather than props.
 rect(8,6,83,24,'#273e4b');
 for(let i=0;i<COUNT;i++){rect(14+i*23,11,15,15,i<s.count?'#46ef68':'#45646a');if(i<s.count)rect(17+i*23,13,8,2,'#c2ffd4');}
 if(s.won){
  rect(43,151,314,104,'#183241');rect(46,154,308,98,'#254b57');rect(49,157,302,92,'#203341');
  label('ALL ITEMS COLLECTED!',200,182,20,'#c6ff92');label('REWARD OPTIONS UNLOCKED',200,211,14,'#fff0bc');label('NO NFT CLAIMED YET',200,231,11,'#a9dccc');
 }
}
function makeDriver(ImageType){
 const images={};if(ImageType)for(const [id,file] of Object.entries(ASSETS)){const im=new ImageType();im.src='assets/move-to-mint/'+file;images[id]=im;}
 return {
  width:W,height:H,controls:'2d',
  canvasLabel:'Move to Mint room. Tap the floor or use directional controls to collect three gold squares. Then tap the golden finish marker or approach it and select Finish.',
  help:'Tap room to walk · WASD/arrows · stick/D-pad · E or A to finish at marker. NFT options unlock after victory.',
  create:()=>create(),step,action,pointer,isWon:s=>s.phase==='win'&&s.won===true&&s.count===COUNT,
  hud:s=>({status:s.phase==='ready'?'All collected! Tap the gold finish marker or walk to it and select FINISH.':'Collect all three golden squares. Tap the floor or move with directions.',
   metricLabel:'Collected',metricValue:s.count+'/'+COUNT,actionLabel:'FINISH',canMove:!s.won,canAct:s.phase==='ready'&&distance(s,EXIT)<=35}),
  draw:(ctx,s)=>draw(ctx,s,images)
 };
}
return {W,H,START,EXIT,COUNT,boxes,ASSETS,blocked,clearLine,pathfind,create,step,action,pointer,makeDriver,draw,frame};
});
