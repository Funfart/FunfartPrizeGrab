/* Feed GLUTT! port from the supplied game: original sprites and 400-point
 * catch/stack/hunger/hook mechanics, adapted to the common arcade driver. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartArcadeRegistry.register('feed-glutt',()=>api.driver(root.Image));})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const W=800,H=800,WIN=400,SPAWN=.35,SPEED=600,BASE=680,MIN=137.5,MAX=662.5;
const TYPES=[{key:'object1',value:10},{key:'object2',value:10},{key:'object3',value:20},{key:'object4',value:20},{key:'object5',value:20},{key:'object6',value:0,hook:true},{key:'object7',value:-50},{key:'objectWild',value:10,wild:true}];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const random=(r,a,b)=>a+r()*(b-a);
function create(rng=Math.random){return {phase:'start',time:0,score:0,hunger:100,stamina:100,tension:0,difficulty:1,x:400,y:BASE,objects:[],stack:[],wild:null,hook:null,cooldown:0,spawn:0, hungerClock:0,fx:0,nextId:0,victoryArt:rng()<.5?'victory1':'victory2',rng};}
function start(s){if(s.phase!=='start')return false;s.phase='play';return true;}
function spawn(s,forced){
 let t=forced||TYPES[Math.min(7,Math.floor(s.rng()*8))];if(t.hook&&(s.hook||s.cooldown>0))t=TYPES[0];
 const v={...t,id:++s.nextId,x:random(s.rng,32,768),y:-32,v:random(s.rng,120,220)};s.objects.push(v);if(v.hook)s.hook=v;return v;
}
function remove(s,o){s.objects=s.objects.filter(v=>v!==o);if(s.hook===o)s.hook=null;}
function removeStack(s,i,n){const deleted=s.stack.splice(i,n);if(s.wild&&deleted.some(o=>o.id===s.wild.id))s.wild=null;}
function matches(s){for(let i=0;i<s.stack.length;){let j=i+1;while(j<s.stack.length&&s.stack[j].key===s.stack[i].key)j++;if(j-i>=3){if(s.stack[i].wild)removeStack(s,0,s.stack.length);else removeStack(s,i,j-i);return;}i=j;}}
function collect(s,o){
 if(s.phase!=='play'||o.hook||!s.objects.includes(o))return false;
 s.score+=o.value;s.hunger=clamp(s.hunger+o.value,0,100);s.stamina=clamp(s.stamina+Math.max(5,o.value),0,100);
 if(s.stack.length>=25){s.phase='lose';s.reason='Stack overflow';remove(s,o);return true;}
 s.stack.push({id:o.id,key:o.key,wild:!!o.wild});if(o.wild&&!s.wild)s.wild={id:o.id,remaining:15,next:random(s.rng,3,5)};
 matches(s);remove(s,o);s.fx=.25;
 if(s.hunger<=0){s.phase='lose';s.reason='Glutt ran out of hunger';}
 else if(s.score>=WIN)s.phase='win';
 return true;
}
function wildStep(s,dt){if(!s.wild)return;const w=s.wild;w.remaining-=dt;w.next-=dt;let i=s.stack.findIndex(o=>o.id===w.id);if(i<0){s.wild=null;return;}
 if(w.remaining<=0){removeStack(s,i,1);return;}
 if(w.next<=0){const candidates=[i-1,i+1].filter(k=>k>=0&&k<s.stack.length&&!s.stack[k].wild);if(candidates.length)removeStack(s,candidates[Math.floor(s.rng()*candidates.length)],1);w.next=random(s.rng,3,5);}
}
function escape(s){if(!s.hook?.caught||s.stamina<=0||s.tension<100*s.difficulty)return false;remove(s,s.hook);s.y=BASE;s.tension=0;s.cooldown=3;s.difficulty+=.25;s.fx=.25;return true;}
function move(s,x){const last=s.x;s.x=clamp(x,MIN,MAX);if(s.hook?.caught){s.tension+=Math.abs(last-s.x)*.5;s.hook.x=s.x;escape(s);}}
function pointer(s,x){if(s.phase==='start')return start(s);if(s.phase!=='play'||!Number.isFinite(x))return false;move(s,x);return true;}
function action(s){if(s.phase==='start')return start(s);if(s.phase==='play'&&s.hook?.caught){s.tension+=24;return escape(s)||true;}return false;}
function step(s,dt,input={}){
 if(s.phase!=='play')return;dt=clamp(Number.isFinite(dt)?dt:0,0,.05);s.time+=dt;s.fx=Math.max(0,s.fx-dt);s.cooldown=Math.max(0,s.cooldown-dt);
 if(Number.isFinite(input.x)&&Math.abs(input.x)>.04)move(s,s.x+clamp(input.x,-1,1)*SPEED*dt);
 s.spawn+=dt;while(s.spawn>=SPAWN){s.spawn-=SPAWN;spawn(s);}
 s.hungerClock+=dt;while(s.hungerClock>=1){s.hungerClock-=1;s.hunger=Math.max(0,s.hunger-5);}
 if(s.hunger<=0){s.phase='lose';s.reason='Glutt ran out of hunger';return;}
 wildStep(s,dt);
 for(const o of [...s.objects]){
  if(s.phase!=='play')break;o.y+=o.v*dt;
  if(o.hook){
   if(!o.caught&&Math.abs(o.x-s.x)<80&&Math.abs(o.y-s.y)<88){o.caught=true;o.v=-220;o.x=s.x;s.tension=0;}
   if(o.caught){o.x=s.x;s.y=o.y+60;s.tension=Math.max(0,s.tension-24*dt);s.stamina=Math.max(0,s.stamina-4.8*s.difficulty*dt);if(escape(s))continue;if(o.y<=0){s.phase='lose';s.reason='The hook carried Glutt away';}}
   else if(o.y>H+32)remove(s,o);
  }else if(Math.abs(o.x-s.x)<68&&Math.abs(o.y-s.y-5)<45){collect(s,o);}
  else if(o.y>H+32)remove(s,o);
 }
}
const FILES={start:'backgrounds/start_menu_bg.png',background:'backgrounds/default_bg.png',player:'player/default_player.png',effect:'player/collision_effect.png',rope:'objects/rope_segment.png',spark:'particles/spark.png',victory1:'Feed_Glutt/victory1.png',victory2:'Feed_Glutt/victory2.png',objectWild:'objects/default_object.png'};
for(let i=1;i<=7;i++)FILES['object'+i]='objects/default_object'+i+'.png';
function draw(ctx,s,images={}){
 const pic=(k,x,y,w,h)=>{const im=images[k];if(im&&(im.naturalWidth||im.width)>0){ctx.drawImage(im,x,y,w,h);return true;}return false;};
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const label=(text,x,y,size=25,c='#fff',align='center')=>{ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(text,x,y);};
 rect(0,0,W,H,'#33233e');
 if(s.phase==='start'){pic('start',0,0,W,H);rect(55,170,690,160,'#171124dd');label('FEED GLUTT!',400,220,60,'#fff0bd');label('Catch food · Avoid hooks · Reach 400',400,286,27);rect(270,570,260,65,'#70385d');label('TAP TO START',400,603,30);return;}
 pic('background',0,0,W,H);
 if(s.phase==='win'){rect(0,0,W,H,'#271329');pic(s.victoryArt,140,90,520,520);rect(70,640,660,105,'#25182e');label('YOU FED GLUTT!',400,674,42,'#caff98');label('Reward choices unlocked',400,717,24);return;}
 if(s.hook){ctx.strokeStyle='#d1b5a7';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(s.hook.x,0);ctx.lineTo(s.hook.x,s.hook.y);ctx.stroke();}
 const pulse=s.fx>0?1+.035*Math.sin(s.fx*28):1,sz=275*pulse;
 if(!pic('player',s.x-sz/2,s.y-sz/2,sz,sz)){rect(s.x-55,s.y-55,110,110,'#ff88b4');}
 if(s.fx>0){ctx.globalAlpha=Math.min(.4,s.fx);pic('effect',s.x-100,s.y-100,200,200);ctx.globalAlpha=1;}
 for(const o of s.objects){if(!pic(o.key,o.x-28,o.y-28,56,56)){rect(o.x-22,o.y-22,44,44,o.hook?'#f49baf':o.value<0?'#a56bff':'#ffe25b');}}
 for(let i=0;i<s.stack.length;i++){let o=s.stack[i];const wiggle=o.wild?Math.sin(s.time*6)*2:0;pic(o.key,752+wiggle,744-i*30,32,32);}
 rect(8,8,258,119,'#211529de');label('SCORE '+s.score+' / 400',20,27,25,'#fff1c4','left');label('Hunger '+Math.floor(s.hunger)+'%',20,58,22,'#aaff93','left');
 rect(20,78,220,10,'#281d35');rect(20,78,s.stamina*2.2,10,'#75def2');label('Stamina',20,103,16,'#ddedff','left');
 if(s.hook?.caught){rect(280,16,240,70,'#301b2ce6');label('WIGGLE TO ESCAPE!',400,35,19,'#ffb8ce');rect(300,55,200,12,'#171124');rect(300,55,200*clamp(s.tension/(100*s.difficulty),0,1),12,'#ff82bd');}
 if(s.phase==='lose'){rect(75,270,650,190,'#201528ef');label('GAME OVER',400,320,58,'#ffb1ca');label(s.reason||'Try again',400,382,28);label('Select Restart for a new round',400,426,21);}
}
function driver(ImageType){const images={};if(ImageType)for(const [k,path] of Object.entries(FILES)){const im=new ImageType();im.src='assets/feed-glutt/'+path;images[k]=im;}
 return {width:W,height:H,controls:'horizontal',canvasLabel:'Feed Glutt. Move left and right to catch falling food. Avoid bad items and hooks. Reach 400 points.',help:'Drag or arrows / A D · stick · struggle with Space or A when hooked',create,step,action,pointer,pointerMove:pointer,isWon:s=>s.phase==='win',hud:s=>({status:s.phase==='start'?'Start to feed Glutt.':s.phase==='lose'?s.reason:s.hook?.caught?'Caught! Wiggle or press STRUGGLE repeatedly.':'Catch food and match stacks; avoid the hook and bad items.',metricLabel:'Score',metricValue:s.score+'/400',actionLabel:s.phase==='start'?'START':'STRUGGLE',canAct:s.phase==='start'||s.phase==='play'&&!!s.hook?.caught,canMove:s.phase==='play'}),draw:(ctx,s)=>draw(ctx,s,images)};}
return {create,start,spawn,collect,step,pointer,action,draw,driver,TYPES,WIN};
});
