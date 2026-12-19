/*
 * Claw Grab gameplay port from supplied setPlayWinApp/docs/public/prizeGrab/index.html.
 * Local-only simulation: no signer, blockchain, payment, or inventory access.
 * Geometry corrects the source's offscreen prize chute and falling prize stop.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartClawEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const W=800,H=600,TOP=76,FLOOR=526,LOW=FLOOR-38,MIN_X=55,MAX_X=745,
 CHUTE={left:662,right:770,catchY:510},SPEED=300,DROP_SPEED=240,RAISE_SPEED=180,FALL_SPEED=300;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const create=()=>({x:400,y:TOP,phase:'aim',held:null,falling:null,attempts:0,time:0,won:false,prizes:[200,350,500].map((x,i)=>({id:i,x,y:FLOOR,kind:['bot','rabbit','heart'][i],status:'floor'}))});
function action(s){
 if(s.won)return false;
 if(s.phase==='aim'){s.phase='lower';s.attempts++;return true;}
 if(s.phase==='carry'&&s.held!==null){
  const toy=s.prizes.find(p=>p.id===s.held);if(!toy)return false;
  toy.status='falling';s.falling=toy.id;s.held=null;s.phase='fall';return true;
 }
 return false;
}
function step(s,dt,direction=0){
 if(s.won)return;dt=clamp(Number.isFinite(dt)?dt:0,0,.05);s.time+=dt;
 if(s.phase==='aim'||s.phase==='carry')s.x=clamp(s.x+clamp(direction,-1,1)*SPEED*dt,MIN_X,MAX_X);
 if(s.phase==='lower'){
  s.y=Math.min(LOW,s.y+DROP_SPEED*dt);
  if(s.y>=LOW){
   const p=s.prizes.filter(p=>p.status==='floor'&&Math.abs(p.x-s.x)<=28).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
   if(p){p.status='held';s.held=p.id;}s.phase='raise';
  }
 }else if(s.phase==='raise'){
  s.y=Math.max(TOP,s.y-RAISE_SPEED*dt);
  if(s.y<=TOP)s.phase=s.held===null?'aim':'carry';
 }else if(s.phase==='fall'){
  const p=s.prizes.find(p=>p.id===s.falling);
  if(p){
   p.y=Math.min(FLOOR,p.y+FALL_SPEED*dt);
   if(p.y>=CHUTE.catchY&&p.x>=CHUTE.left+13&&p.x<=CHUTE.right-13){p.status='won';s.falling=null;s.won=true;s.phase='win';}
   else if(p.y>=FLOOR){p.status='floor';s.falling=null;s.phase='aim';}
  }else{s.falling=null;s.phase='aim';}
 }
 if(s.held!==null){const p=s.prizes.find(p=>p.id===s.held);if(p){p.x=s.x;p.y=s.y+38;}}
}
function guidance(s){
 switch(s.phase){
  case 'aim':return 'Move above a toy, then DROP.';
  case 'lower':return 'Claw descending…';
  case 'raise':return s.held===null?'Missed! Claw returning.':'Caught! Claw returning.';
  case 'carry':return 'Carry the toy to the right-hand prize chute, then RELEASE.';
  case 'fall':return 'Prize falling…';
  case 'win':return 'You won! Choose a reward option; no NFT has been claimed yet.';
  default:return '';
 }
}
return {W,H,TOP,FLOOR,LOW,MIN_X,MAX_X,CHUTE,create,action,step,guidance};
});
