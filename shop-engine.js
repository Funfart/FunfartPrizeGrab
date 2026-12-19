/* Funfart Arcade: deterministic room simulation; no wallet or network code. */
(function(root,factory){ if(typeof module==='object'&&module.exports)module.exports=factory(require('./arcade-registry.js'));else root.FunfartShopEngine=factory(root.FunfartArcadeRegistry); })(typeof globalThis!=='undefined'?globalThis:this,function(Registry){
'use strict';
const W=1120,H=760,R=15,STEP=20;
const bounds={left:36,right:1084,top:112,bottom:719};
const machines=[
 ...Registry.cabinets(),
 {id:'mint',label:'PRIZE GRAB',title:'Prize Grab',sub:'Random NFT mint',color:'#a8fa58',x:36,y:414,w:128,h:140,action:'mint',side:'right'},
 {id:'collection',label:'COLLECTION',title:'Collection Counter',sub:'Browse prizes & your NFTs',color:'#6edee9',x:100,y:571,w:174,h:70,action:'collection',side:'right'},
 {id:'desk',label:'REDEEM / RECYCLE',title:'Reward Exchange Desk',sub:'Redeem tickets or recycle NFTs',color:'#ffc174',x:788,y:558,w:250,h:100,action:'desk',side:'above'},
 {id:'wardrobe',label:'STYLE',title:'Avatar Wardrobe',sub:'Customize your avatar',color:'#c4a2ff',x:1002,y:333,w:82,h:80,action:'wardrobe',ax:968,ay:390}
].map(m=>({...m,ax:m.ax??(m.side==='right'?m.x+m.w+34:m.x+m.w/2),ay:m.ay??(m.side==='above'?m.y-34:m.side==='right'?m.y+m.h*.78:m.y+m.h+34),range:73}));
const obstacles=[...machines.filter(m=>m.action!=='wardrobe').map(m=>({x:m.x+4,y:m.y+Math.min(46,m.h*.45),w:m.w-8,h:m.h-Math.min(46,m.h*.45)})),
 {x:86,y:650,w:174,h:43,id:'sofa'},
 {x:36,y:315,w:82,h:92,id:'vending'}, {x:1002,y:333,w:82,h:80,id:'shelf'},
 {x:32,y:117,w:43,h:50,id:'plant'}, {x:1040,y:117,w:44,h:50,id:'plant'}];
const sprites=[
 {id:'robot',name:'Player',file:'IMG_2743-5.webp',size:94},
 {id:'white',name:'Rust Runner',file:'IMG_2743-8.webp',size:87},
 {id:'goggle',name:'Goggle Adventurer',file:'goggle_adventurer_npc_sheet.webp',size:89},
 {id:'belle',name:'Rustbelle',file:'npc_rustbelle.webp',size:87},
 {id:'maven',name:'Rustbite Maven',file:'npc_rustbite_maven.webp',size:87},
 {id:'vexa',name:'Vexa Grit',file:'npc_vexa_grit.webp',size:87},
 {id:'rabbit',name:'Punk Rabbit',file:'npc_punk_rabbit.webp',size:90}
];
const patrols=[
 [[180,350],[380,315],[412,445],[190,442]],
 [[470,325],[645,326],[712,437],[520,452]],
 [[820,330],[962,455],[834,500],[685,440]],
 [[320,515],[420,663],[620,676],[558,533]],
 [[630,532],[748,507],[724,656],[570,655]],
 [[288,441],[317,322],[533,295],[440,476]]
];
const dialogue=['The grabber is looking lively today.','I’m waiting for the next machine to unlock.','Tickets and recycling are at the reward exchange desk.','I’m here for the prizes!','Check the collection counter before you leave.','Those new cabinets look promising.'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function blocked(x,y,r=R){
 if(x-r<bounds.left||x+r>bounds.right||y-r<bounds.top||y+r>bounds.bottom)return true;
 return obstacles.some(o=>x+r>o.x&&x-r<o.x+o.w&&y+r>o.y&&y-r<o.y+o.h);
}
function lineClear(a,b,r=R){
 const d=distance(a,b),n=Math.max(1,Math.ceil(d/8));
 for(let i=0;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,r))return false;
 return true;
}
const cols=Math.floor(W/STEP)+1, rows=Math.floor(H/STEP)+1;
const cell=(x,y)=>({x:x*STEP,y:y*STEP});
function nearestCell(p){
 let best=null,bd=Infinity;
 const cx=Math.round(p.x/STEP),cy=Math.round(p.y/STEP);
 for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=cols||y>=rows)continue;
  const q=cell(x,y),d=distance(p,q);
  if(d<bd&&!blocked(q.x,q.y)){best={x,y};bd=d;}
 }
 return best;
}
function pathfind(start,end){
 let target={x:clamp(end.x,bounds.left+R,bounds.right-R),y:clamp(end.y,bounds.top+R,bounds.bottom-R)};
 if(!blocked(target.x,target.y)&&lineClear(start,target))return [target];
 const a=nearestCell(start),b=nearestCell(target);if(!a||!b)return [];
 const key=(x,y)=>y*cols+x,ak=key(a.x,a.y),bk=key(b.x,b.y);
 if(blocked(target.x,target.y))target=cell(b.x,b.y);
 const open=[{x:a.x,y:a.y,g:0,f:0,k:ak}],prev=new Map(),cost=new Map([[ak,0]]);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
 let found=false;
 while(open.length){
  open.sort((u,v)=>v.f-u.f); const cur=open.pop();
  if(cur.g!==cost.get(cur.k))continue;
  if(cur.k===bk){found=true;break;}
  const from=cell(cur.x,cur.y);
  for(const [dx,dy] of dirs){
   const x=cur.x+dx,y=cur.y+dy;if(x<0||y<0||x>=cols||y>=rows)continue;
   const to=cell(x,y);if(!lineClear(from,to))continue;
   const k=key(x,y),g=cur.g+Math.hypot(dx,dy);
   if(g>=(cost.get(k)??Infinity))continue;
   cost.set(k,g);prev.set(k,cur.k);open.push({x,y,k,g,f:g+Math.hypot(x-b.x,y-b.y)});
  }
 }
 if(!found)return [];
 const reversed=[];for(let k=bk;;k=prev.get(k)){reversed.push(cell(k%cols,Math.floor(k/cols)));if(k===ak)break;}
 const raw=reversed.reverse();if(lineClear(raw[raw.length-1],target))raw.push(target);
 const smooth=[];let from=start,i=0;
 while(i<raw.length){let j=raw.length-1;while(j>i&&!lineClear(from,raw[j]))j--;if(!lineClear(from,raw[j]))return [];smooth.push(raw[j]);from=raw[j];i=j+1;}
 return smooth;
}
function direction(dx,dy,old=0){
 if(Math.hypot(dx,dy)<.001)return old;
 return (Math.round(Math.atan2(-dx,dy)/(Math.PI/4))+8)%8;
}
function frameAt(a){return a.moving?Math.floor(a.anim*10)%8:0}
function actor(sprite,x,y,speed){return {sprite,x,y,speed,dir:0,anim:0,moving:false,path:[],wait:0,patrolIndex:0}}
function createState(){
 const player=actor(sprites[0],560,632,205);
 const npcs=patrols.map((points,i)=>({...actor(sprites[i+1],points[0][0],points[0][1],68+i*3),points,wait:i*.35,dialogue:dialogue[i]}));
 return {player,npcs,paused:false,time:0,target:null};
}
function walk(a,dx,dy,dt){
 const len=Math.hypot(dx,dy);if(!len){a.moving=false;return false}
 const vx=dx/len*a.speed*dt,vy=dy/len*a.speed*dt,ox=a.x,oy=a.y;
 const nx=a.x+vx,ny=a.y+vy;
 if(!blocked(nx,a.y))a.x=nx;if(!blocked(a.x,ny))a.y=ny;
 const mx=a.x-ox,my=a.y-oy;a.moving=Math.hypot(mx,my)>.025;
 if(a.moving){a.dir=direction(mx,my,a.dir);a.anim+=dt;}else a.dir=direction(dx,dy,a.dir);
 return a.moving;
}
function follow(a,dt){
 while(a.path.length&&distance(a,a.path[0])<3)a.path.shift();
 if(!a.path.length){a.moving=false;return false}
 const p=a.path[0],d=distance(a,p),used=Math.min(dt,d/a.speed);
 const moved=walk(a,p.x-a.x,p.y-a.y,used);if(!moved)a.path=[];
 return moved;
}
function setTarget(s,p){
 if(s.paused)return false;
 s.player.path=pathfind(s.player,p);s.target=s.player.path.length?s.player.path[s.player.path.length-1]:null;return !!s.target;
}
function step(s,dt,input={x:0,y:0}){
 if(s.paused)return;dt=clamp(dt,0,.05);s.time+=dt;
 const p=s.player,mag=Math.hypot(input.x,input.y);
 if(mag>.12){p.path=[];s.target=null;walk(p,input.x,input.y,dt*Math.min(1,mag));}
 else {follow(p,dt);if(!p.path.length)s.target=null;}
 for(const n of s.npcs){
  // Let customers yield to the player instead of blocking controls.
  if(distance(n,p)<32){n.moving=false;continue;}
  if(n.wait>0){n.wait-=dt;n.moving=false;continue;}
  if(!n.path.length){n.patrolIndex=(n.patrolIndex+1)%n.points.length;const [x,y]=n.points[n.patrolIndex];n.path=pathfind(n,{x,y});}
  if(!follow(n,dt)||!n.path.length){n.wait=.65+(n.patrolIndex%3)*.4;}
 }
}
function near(s){
 const p=s.player;let found=null,dmin=Infinity;
 for(const m of machines){
  const d=distance(p,{x:m.ax,y:m.ay});
  if(d<=m.range&&d<dmin&&lineClear(p,{x:m.ax,y:m.ay},8)){found=m;dmin=d;}
 }
 if(found)return found;
 for(const n of s.npcs){
  const d=distance(p,n);
  if(d<=48&&d<dmin&&lineClear(p,n,6)){found={id:'npc-'+n.sprite.id,action:'npc',title:n.sprite.name,sub:n.dialogue,ax:n.x,ay:n.y,range:48};dmin=d;}
 }
 return found;
}
function cameraFor(p,cw,ch){
 const fit=Math.min(cw/W,ch/H),scale=Math.max(fit,cw<770?.76:.67);
 const vw=cw/scale,vh=ch/scale;
 return {scale,x:vw>=W?0:clamp(p.x-vw/2,0,W-vw),y:vh>=H?0:clamp(p.y-vh*.53,0,H-vh),ox:Math.max(0,(cw-W*scale)/2),oy:Math.max(0,(ch-H*scale)/2)};
}
function hit(s,x,y){
 const m=[...machines].reverse().find(m=>x>=m.x&&x<=m.x+m.w&&y>=m.y-13&&y<=m.y+m.h+12);
 if(m)return m;
 const n=[...s.npcs].sort((a,b)=>b.y-a.y).find(n=>Math.abs(x-n.x)<34&&y>=n.y-80&&y<=n.y+8);
 if(n)return {id:'npc-'+n.sprite.id,action:'npc',title:n.sprite.name,ax:n.x,ay:n.y};
 return null;
}
return {W,H,R,bounds,machines,obstacles,sprites,clamp,distance,blocked,lineClear,pathfind,direction,frameAt,createState,walk,follow,setTarget,step,near,hit,cameraFor};
});
