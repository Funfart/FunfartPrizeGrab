/* Pixel-art cabinet interior. Reuses original local cabinet toy and claw assets. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartClawRender=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function text(c,str,x,y,size,color,align='center'){c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);}
function pixel(c,im,x,y,w,h){if(im&&(im.naturalWidth||im.width)){c.imageSmoothingEnabled=false;c.drawImage(im,x,y,w,h);return true;}return false;}
function toy(c,p,images){if(!pixel(c,images[p.kind],p.x-30,p.y-44,60,62)){rect(c,p.x-22,p.y-35,44,44,'#d9a4d5');rect(c,p.x-12,p.y-20,5,5,'#252035');rect(c,p.x+7,p.y-20,5,5,'#252035');}}
function draw(c,E,s,images={}){
 const {W,H,CHUTE}=E;
 rect(c,0,0,W,H,'#171322');
 rect(c,10,10,W-20,H-20,'#3e2d4d');rect(c,16,16,W-32,H-32,'#6b4e74');
 rect(c,24,22,W-48,H-44,'#211c31');rect(c,29,28,W-58,H-56,'#372941');
 // Cabinet glass and industrial side supports.
 rect(c,42,43,716,504,'#1c2635');rect(c,46,48,708,496,'#243347');
 for(let x=50;x<750;x+=40){rect(c,x,50,2,457,'#2c3d50');}
 for(let y=52;y<510;y+=38){rect(c,48,y,704,1,'#334257');}
 for(let i=0;i<55;i++){const x=50+(i*131)%700,y=54+(i*73)%450;rect(c,x,y,3,2,'#40505f');}
 rect(c,50,48,700,12,'#48576b');rect(c,50,49,700,3,'#a5b3bd');
 rect(c,46,60,7,478,'#52677a');rect(c,747,60,7,478,'#52677a');rect(c,54,66,4,311,'#3f5264');rect(c,742,66,3,311,'#3f5264');
 // Rail along cabinet ceiling.
 rect(c,48,57,704,11,'#151321');rect(c,52,59,696,4,'#a5a1aa');
 // Floor ledge & chute.
 rect(c,46,543,708,23,'#2c2338');rect(c,48,541,704,5,'#c89dc2');
 for(let x=48;x<757;x+=25){rect(c,x,551,12,4,'#715477');}
 rect(c,CHUTE.left,CHUTE.catchY-8,CHUTE.right-CHUTE.left,49,'#151924');
 rect(c,CHUTE.left+6,CHUTE.catchY,CHUTE.right-CHUTE.left-12,33,'#15101d');
 rect(c,CHUTE.left,CHUTE.catchY-8,CHUTE.right-CHUTE.left,5,'#b9ec75');
 for(let x=CHUTE.left+5;x<CHUTE.right-4;x+=15){rect(c,x,CHUTE.catchY-16,7,5,'#d3b66b');}
 rect(c,CHUTE.left-4,CHUTE.catchY-8,5,48,'#86768f');rect(c,CHUTE.right,CHUTE.catchY-8,5,48,'#86768f');
 text(c,'PRIZE CHUTE',(CHUTE.left+CHUTE.right)/2,568,13,'#d9f7a5');
 // Cable and moving claw, anchored at the exact simulated position.
 rect(c,s.x-3,62,6,Math.max(4,s.y-62),'#d8cdd4');rect(c,s.x-1,62,2,Math.max(4,s.y-62),'#f4e6e7');
 for(const p of s.prizes){if(p.status==='floor'||p.status==='falling')toy(c,p,images);}
 if(s.held!==null){const p=s.prizes.find(p=>p.id===s.held);if(p)toy(c,p,images);}
 if(!pixel(c,s.held!==null?images.closed:images.open,s.x-39,s.y-25,78,70)){
  rect(c,s.x-20,s.y-10,40,21,'#dabdc8');rect(c,s.x-25,s.y+9,8,26,'#b1a0b8');rect(c,s.x+17,s.y+9,8,26,'#b1a0b8');
 }
 // Glass reflection and cabinet hardware.
 rect(c,62,82,4,110,'#526679');rect(c,68,82,5,23,'#6d7d8d');
 for(const x of [22,773])for(const y of [37,550]){rect(c,x,y,7,7,'#211827');rect(c,x+1,y+1,4,2,'#b49aa6');}
 if(s.won){
  rect(c,135,195,530,182,'#181224');rect(c,141,201,518,170,'#6f557d');rect(c,147,207,506,158,'#261d38');
  text(c,'YOU WIN!',400,250,48,'#ceff92');text(c,'REWARD OPTIONS UNLOCKED',400,305,23,'#f5c0de');text(c,'WALLET REVIEW REQUIRED',400,341,16,'#c1b2d1');
 }
}
return {draw};
});
