/* Local original pixel art renderer. Procedural shapes are retained only as a missing-asset fallback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartShopRender=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function round(c,x,y,w,h,r=5){c.beginPath();c.roundRect(x,y,w,h,r);}
function box(c,x,y,w,h,fill,stroke,r=0){if(r)round(c,x,y,w,h,r);else{c.beginPath();c.rect(x,y,w,h)}c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function poly(c,pts,fill,stroke){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function text(c,str,x,y,size=14,col='#f9f5ff',align='center',weight=800){c.font=(weight>=700?'bold':'normal')+' '+size+'px sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);}
function shadow(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle='#0a08178c';c.fill();}
function lamp(c,x,y,color){c.fillStyle=color;c.shadowColor=color;c.shadowBlur=12;c.fillRect(x,y,6,6);c.shadowBlur=0;}
function rug(c,x,y,w,h,color){box(c,x,y,w,h,'#201b31',color,14);c.setLineDash([8,10]);round(c,x+9,y+9,w-18,h-18,9);c.strokeStyle=color+'66';c.lineWidth=2;c.stroke();c.setLineDash([]);}
function cabinet(c,m,t,active){
 const {x,y,w,h,color,label}=m,offline=m.action==='future';
 shadow(c,x+w/2,y+h-2,w*.55,19);
 c.save();c.shadowColor=active?color:'#060610';c.shadowBlur=active?20:0;
 box(c,x+5,y+6,w-10,h-5,offline?'#332b45':'#28233b',active?color:'#141124',8);c.shadowBlur=0;
 poly(c,[[x+5,y+5],[x+19,y-12],[x+w-17,y-12],[x+w-5,y+5]],offline?'#51445c':'#5a436d','#201832');
 box(c,x+11,y+6,w-22,28,color,'#1d1630',4);
 text(c,label,x+w/2,y+20,15,'#22192d','center',1000);
 box(c,x+16,y+41,w-32,61,'#100f21','#4b3d62',5);
 const g=c.createLinearGradient(0,y+43,0,y+101);g.addColorStop(0,offline?'#262337':'#3b2756');g.addColorStop(1,'#100f1d');
 box(c,x+20,y+45,w-40,53,g,null,3);
 for(let yy=y+49;yy<y+98;yy+=5){c.fillStyle='#ffffff08';c.fillRect(x+22,yy,w-44,1);}
 if(offline){text(c,'SOON',x+w/2,y+67,20,'#b4a7c9');text(c,'STANDBY',x+w/2,y+87,10,'#736881');}
 else {text(c,m.action==='mint'?'✦':m.action==='redeem'?'◆':m.action==='game'?'▶':'↻',x+w/2,y+68,36,color,'center',900);text(c,m.action==='mint'?'NFT PRIZE':m.action==='redeem'?'TICKET TRADE':m.action==='game'?'PLAY TO UNLOCK':'PRIZE BURN',x+w/2,y+90,9,'#ded2e9');}
 poly(c,[[x+13,y+103],[x+w-13,y+103],[x+w-8,y+119],[x+8,y+119]],'#685071','#241930');
 c.fillStyle='#1c1329';c.fillRect(x+25,y+107,9,9);c.fillStyle=offline?'#826e8c':color;c.beginPath();c.arc(x+29,y+106,5,0,Math.PI*2);c.fill();c.beginPath();c.arc(x+w-32,y+111,4,0,Math.PI*2);c.fill();
 box(c,x+11,y+122,w-22,h-126,'#1b172a','#4b3b5f',3);box(c,x+w/2-22,y+128,44,5,'#0a0815');lamp(c,x+w-22,y+128,offline?'#746780':color);
 c.strokeStyle=active?color:color+'66';c.lineWidth=active?3:1.5;c.beginPath();c.ellipse(m.ax,m.ay,32,12,0,0,Math.PI*2);c.stroke();
 if(active){c.fillStyle=color+'20';c.fill();}c.restore();
}
function collection(c,m,active){
 const {x,y,w,h,color}=m;
 shadow(c,x+w/2,y+h,w*.54,15);
 box(c,x,y+20,w,h-20,'#49345e','#1d152c',5);box(c,x-5,y,w+10,35,'#97729a','#2e203e',6);box(c,x+7,y+39,w-14,40,'#251e3c','#574263',4);
 text(c,m.action==='desk'?'REDEEM / RECYCLE':'COLLECTION',x+w/2,y+h*.63,Math.min(18,w/13),color,'center',950);text(c,m.action==='desk'?'REWARD EXCHANGE':'PRIZE INVENTORY',x+w/2,y+h*.85,9,'#d0bddc');
 box(c,x+14,y+6,62,20,'#24263f','#6edee9',3);text(c,'NFT',x+45,y+16,12,color);for(let i=0;i<Math.min(3,Math.floor((w-84)/30));i++){box(c,x+w-39-i*30,y+6,25,20,['#8f69da','#cf65ac','#d0b85a'][i],'#2b1b3a',3);text(c,'✦',x+w-26-i*30,y+16,14,'#fff')}
 c.strokeStyle=active?color:color+'66';c.lineWidth=active?3:1.5;c.beginPath();c.ellipse(m.ax,m.ay,32,12,0,0,Math.PI*2);c.stroke();if(active){c.fillStyle=color+'20';c.fill()}
}
function plant(c,x,y){shadow(c,x,y+31,30,10);box(c,x-18,y+8,36,25,'#895c68','#20182e',4);for(const [dx,dy,rot] of [[-13,-5,-.5],[12,-8,.5],[0,-17,0],[-16,7,-1],[16,5,1]]){c.save();c.translate(x+dx,y+dy);c.rotate(rot);c.fillStyle='#558f72';c.beginPath();c.ellipse(0,0,9,19,0,0,Math.PI*2);c.fill();c.fillStyle='#92c47c';c.fillRect(-1,-15,2,25);c.restore()}}
function background(c,E){
 const {W,H}=E;
 c.fillStyle='#141022';c.fillRect(0,0,W,H);
 // Back wall and illuminated marquee.
 box(c,17,15,W-34,109,'#35283f','#181023',8);
 for(let x=28;x<W-20;x+=58){c.fillStyle='#594663';c.fillRect(x,19,2,96)}
 box(c,26,18,W-52,13,'#171121',null,4);box(c,34,23,W-68,3,'#d490f0');
 box(c,324,36,472,57,'#1b152c','#a27abe',7);
 box(c,330,42,460,45,'#2f1f46','#6c4b85',5);
 text(c,'F U N F A R T   A R C A D E',560,58,24,'#fbbbd9','center',1000);
 text(c,'PRIZE GRAB   •   TICKET EXCHANGE   •   COLLECTION',560,80,10,'#a9ecdd');
 for(const off of [0,1]){const x=off?830:75;box(c,x,39,215,47,'#1d1629','#745582',5);text(c,off?'PLAY • COLLECT':'OPEN ARCADE',x+107,53,15,off?'#f0bbf9':'#bbff74');text(c,off?'NEW MACHINES SOON':'TESTNET  /  ERC-1155',x+107,72,10,'#bab0c6')}
 // Perspective-free floor tile grid.
 box(c,26,112,W-52,H-135,'#2b253b','#100d19',4);
 for(let y=113;y<H-24;y+=44)for(let x=27;x<W-26;x+=44){
  c.fillStyle=((Math.round((x-27)/44)+Math.round((y-113)/44))%2)?'#322a44':'#30273e';c.fillRect(x,y,Math.min(43,W-26-x),Math.min(43,H-24-y));
  c.fillStyle='#ffffff05';c.fillRect(x,y,Math.min(42,W-26-x),1);
 }
 box(c,25,113,11,H-136,'#5d456e');box(c,W-36,113,11,H-136,'#5d456e');box(c,26,H-41,W-52,15,'#5d456e');box(c,36,113,W-72,5,'#b897be');
 rug(c,92,272,945,100,'#796297');rug(c,312,404,466,277,'#745b94');
 c.strokeStyle='#aa86c52e';c.lineWidth=3;c.setLineDash([12,12]);c.beginPath();c.moveTo(560,380);c.lineTo(560,690);c.stroke();c.setLineDash([]);
 // Center floor graphic (part of tiles, not a UI label).
 c.save();c.translate(560,540);c.rotate(-.12);c.globalAlpha=.16;text(c,'✦',0,-16,105,'#bd9cec');text(c,'FUNFART',0,53,34,'#bd9cec','center',1000);c.restore();
 // Entrance threshold and safety strip.
 box(c,480,706,160,28,'#251e35','#9c7da4',3);for(let x=486;x<636;x+=16)poly(c,[[x,709],[x+7,709],[x+1,731],[x-6,731]],'#e7b95f');
 text(c,'ENTRANCE',560,695,12,'#ceb3de');
}
function lounge(c){
 // Lounge seating and coffee table placeholders.
 const x=84,y=535;shadow(c,x+87,y+80,91,13);box(c,x,y,174,82,'#4c385a','#21172f',15);box(c,x+8,y+7,158,64,'#805c83','#a27ca1',10);text(c,'LOUNGE',x+87,y+36,18,'#f0b8db');box(c,x+19,y+52,35,10,'#c6ab71',null,3);box(c,x+125,y+51,28,13,'#6bd5c6',null,4);
}
function sofa(c){
 box(c,86,650,174,43,'#684269','#1b152c',11);box(c,94,654,158,17,'#c879a5','#855477',5);for(let i=0;i<3;i++)box(c,96+i*52,675,47,14,'#9d608e','#754575',4);
}
function vending(c){
 // Sidewall refreshment placeholder.
 box(c,36,315,82,92,'#54406f','#1a1228',6);box(c,43,323,68,45,'#252d45','#63dccc',4);text(c,'SODA',77,339,14,'#8fe6db');for(let i=0;i<4;i++)box(c,47+i*15,352,10,12,['#df87b9','#d8ba78','#70dac2','#a98cdf'][i],null,2);box(c,52,377,50,15,'#120e20',null,3);
}
function displayShelf(c){
 box(c,1002,333,82,80,'#5a4268','#21162d',4);box(c,1008,340,70,42,'#231c33','#a580b0',3);for(let i=0;i<3;i++){box(c,1012+i*21,352,15,19,['#a5e082','#d890b8','#e8bf72'][i],'#3d3150',3);text(c,'✦',1019+i*21,360,12,'#fff')};text(c,'DISPLAY',1043,397,10,'#e5c7e8');
}
function charm(c,id,x,y){
 if(!id||id==='none')return;
 c.save();c.translate(x,y);c.scale(2,2);
 c.fillStyle='#21172f';c.fillRect(-7,-7,14,14);c.fillStyle='#5c4977';c.fillRect(-6,-6,12,12);
 const polygon=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();};
 if(id==='star')polygon([[0,-5],[2,-1],[5,-1],[3,1],[4,5],[0,3],[-4,5],[-3,1],[-5,-1],[-2,-1]],'#ffd16d');
 else if(id==='claw'){c.fillStyle='#d2a7fa';c.fillRect(-1,-5,2,5);c.fillRect(-4,0,8,2);c.fillRect(-5,1,2,4);c.fillRect(3,1,2,4);c.fillStyle='#fff0d8';c.fillRect(-3,4,2,1);c.fillRect(1,4,2,1);}
 else if(id==='glutt'){c.fillStyle='#ff91bb';c.fillRect(-4,-2,8,6);c.fillStyle='#f3ba60';c.fillRect(-3,-4,6,3);c.fillStyle='#baff78';c.fillRect(-2,2,4,2);}
 else if(id==='bolt')polygon([[1,-6],[-5,1],[-1,1],[-2,6],[5,-2],[1,-2]],'#81e9ff');
 else if(id==='crown')polygon([[-5,-4],[-2,-1],[0,-5],[2,-1],[5,-4],[4,4],[-4,4]],'#ffd16d');
 c.restore();
}
function sprite(c,a,images,E,player,preview=false){
 const {x,y,sprite}=a,size=sprite.size,im=images[sprite.id];
 shadow(c,x,y-1,size*.26,size*.095);
 if(player){
  const color=a.appearance?.color||'#b7fd72';c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.ellipse(x,y-1,size*.29,size*.12,0,0,Math.PI*2);c.stroke();
  if(a.appearance?.aura&&a.appearance.aura!=='classic'){c.save();c.globalAlpha=.65;c.lineWidth=1.5;c.beginPath();c.ellipse(x,y-1,size*.39,size*.17,0,0,Math.PI*2);c.stroke();c.fillStyle=color;for(const dx of [-.36,.36])c.fillRect(x+size*dx-2,y-4,4,4);c.restore();}
 }
 if(im&&im.width>0){
  const fw=im.width/8,fh=im.height/8,col=E.frameAt(a),row=a.dir;
  // Fractional boundaries accommodate the supplied 1254×1254 sheet too.
  const sx=Math.round(col*fw),sy=Math.round(row*fh),ex=Math.round((col+1)*fw),ey=Math.round((row+1)*fh);
  c.drawImage(im,sx,sy,ex-sx,ey-sy,x-size/2,y-size+3,size,size);
 }else{box(c,x-14,y-43,28,41,player?'#a7ee6c':'#bb8dda','#262035',10);text(c,'?',x,y-23,16,'#201a30')}
 if(player){charm(c,a.appearance?.charm,x+size*.43,y-size*.66);if(!preview){box(c,x-23,y-size-15,46,16,'#b6ff75',null,5);text(c,'YOU',x,y-size-7,10,'#201b24','center',1000);}}
}
const artFiles={
 floor:'room-floor.png',mint:'cabinet-mint.png',redeem:'cabinet-redeem.png',burn:'cabinet-burn.png',claw:'cabinet-claw.png',future:'cabinet-future.png',
 collection:'counter.png',desk:'counter-service.png',wardrobe:'shelf.png',lounge:'lounge.png',sofa:'sofa.png',vending:'vending.png',shelf:'shelf.png',plant:'plant.png'
};
function available(im){return !!im&&(typeof im.naturalWidth==='number'?im.naturalWidth>0:im.width>0);}
function pixel(c,im,x,y,w,h){c.save();c.imageSmoothingEnabled=false;c.drawImage(im,x,y,w,h);c.restore();}
function prop(c,art,id,x,y,w,h,fallback){const im=art[id];if(available(im))pixel(c,im,x,y,w,h);else fallback();}
function machineArt(c,m,art,state,active){
 const k=m.action;
 if(k==='wardrobe'){
  prop(c,art,'wardrobe',998,327,90,88,()=>displayShelf(c));
  box(c,1005,391,76,16,'#302541','#bd9df4',2);text(c,'STYLE',1043,399,11,'#e7cbff');
  c.strokeStyle=active?m.color:m.color+'66';c.lineWidth=active?3:1.5;c.beginPath();c.ellipse(m.ax,m.ay,27,10,0,0,Math.PI*2);c.stroke();if(active){c.fillStyle=m.color+'20';c.fill();}return;
 }
 const im=m.gameId?(m.artFile?art[m.id]:null):art[k];if(!available(im)){if(k==='collection'||k==='desk')collection(c,m,active);else cabinet(c,m,state.time,active);return;}
 shadow(c,m.x+m.w/2,m.y+m.h-2,m.w*.53,14);
 if(k==='collection'||k==='desk')pixel(c,im,m.x-5,m.y-8,m.w+10,m.h+8);
 else pixel(c,im,m.x-7,m.y-14,m.w+14,m.h+16);
 c.strokeStyle=active?m.color:m.color+'66';c.lineWidth=active?3:1.5;c.beginPath();c.ellipse(m.ax,m.ay,32,12,0,0,Math.PI*2);c.stroke();if(active){c.fillStyle=m.color+'20';c.fill();}
}
function draw(c,E,state,images={},camera={x:0,y:0,scale:1,ox:0,oy:0},floor=null){
 c.save();c.translate(camera.ox-camera.x*camera.scale,camera.oy-camera.y*camera.scale);c.scale(camera.scale,camera.scale);c.imageSmoothingEnabled=true;
 const art=images.art||{};
 if(available(art.floor))pixel(c,art.floor,0,0,E.W,E.H);else if(floor)c.drawImage(floor,0,0);else background(c,E);
 const n=E.near(state),active=n?.id;
 if(state.target){const p=state.target;c.strokeStyle='#b7fd72';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,10,0,7);c.stroke();c.fillStyle='#b7fd7255';c.fill();}
 const things=[...E.machines.map(m=>({y:m.y+m.h,draw:()=>machineArt(c,m,art,state,active===m.id)})),
 {y:693,draw:()=>prop(c,art,'sofa',80,643,186,52,()=>sofa(c))},
 {y:407,draw:()=>prop(c,art,'vending',32,308,90,100,()=>vending(c))},
 {y:170,draw:()=>prop(c,art,'plant',17,95,72,80,()=>plant(c,53,139))},
 {y:170,draw:()=>prop(c,art,'plant',1027,95,72,80,()=>plant(c,1063,139))},
 ...state.npcs.map(a=>({y:a.y,draw:()=>sprite(c,a,images,E,false)})),{y:state.player.y,draw:()=>sprite(c,state.player,images,E,true)}];
 things.sort((a,b)=>a.y-b.y).forEach(t=>t.draw());c.restore();
}
return {draw,drawBackground:background,artFiles,drawAvatarPreview:(c,a,images,E)=>sprite(c,a,images,E,true,true)};
});
