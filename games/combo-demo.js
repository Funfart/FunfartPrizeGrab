/* Optional starter game: align a marker with three targets, then press HIT.
 * To enable, set future-b.enabled to true in arcade-registry.js.
 * All reward choices and wallet reviews are supplied by the shared host. */
(function(root){
'use strict';
const W=800,H=600,targets=[190,620,400];
function create(){return {x:400,hits:0,attempts:0,phase:'aim',message:'Move the marker over the lit target and HIT.'};}
function step(s,dt,{x}){if(s.phase==='aim')s.x=Math.max(55,Math.min(745,s.x+x*300*dt));}
function action(s){
 if(s.phase!=='aim')return false;
 s.attempts++;
 if(Math.abs(s.x-targets[s.hits])<=36){s.hits++;s.message=s.hits===targets.length?'Combo complete!':'Nice hit! Aim at the next target.';if(s.hits===targets.length)s.phase='win';}
 else s.message='Miss! Align the marker with the lit target.';
 return true;
}
function draw(ctx,s){
 ctx.fillStyle='#171322';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#725071';ctx.fillRect(22,22,W-44,H-44);ctx.fillStyle='#262035';ctx.fillRect(30,30,W-60,H-60);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 30px sans-serif';ctx.fillStyle='#ffe4b8';ctx.fillText('COMBO CHALLENGE',400,90);
 for(let i=0;i<3;i++){ctx.fillStyle=i<s.hits?'#a7f38c':'#59465f';ctx.fillRect(310+i*64,132,52,14);}
 ctx.fillStyle='#131221';ctx.fillRect(55,249,690,102);ctx.fillStyle='#4e3a62';ctx.fillRect(55,298,690,4);
 if(s.phase==='aim'){
  const target=targets[s.hits];ctx.fillStyle='#edb762';ctx.fillRect(target-36,262,72,76);ctx.fillStyle='#fff1af';ctx.fillRect(target-25,272,50,56);
  ctx.fillStyle='#7fdfde';ctx.fillRect(s.x-6,238,12,124);ctx.fillStyle='#e0ffff';ctx.fillRect(s.x-12,234,24,12);
  ctx.font='bold 22px sans-serif';ctx.fillStyle='#f6ddec';ctx.fillText('LINE UP • HIT',400,411);
 }else{
  ctx.fillStyle='#241a34';ctx.fillRect(130,215,540,170);ctx.font='bold 45px sans-serif';ctx.fillStyle='#c6ff92';ctx.fillText('COMBO COMPLETE!',400,264);
  ctx.font='bold 23px sans-serif';ctx.fillStyle='#f4c6e0';ctx.fillText('REWARD OPTIONS UNLOCKED',400,324);
 }
}
root.FunfartArcadeRegistry.register('combo-demo',()=>({
 width:W,height:H,controls:'horizontal',
 canvasLabel:'Move your marker left or right, then press Hit on the golden target.',
 create,step,action,draw,
 isWon:s=>s.phase==='win'&&s.hits===targets.length,
 hud:s=>({status:s.message,metricLabel:'Hits',metricValue:s.hits+'/'+targets.length,actionLabel:'HIT',canMove:s.phase==='aim',canAct:s.phase==='aim'})
}));
})(window);
