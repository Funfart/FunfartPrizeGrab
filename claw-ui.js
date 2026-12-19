/* Claw Grab game adapter for the shared arcade host. No wallet/contract code. */
(function(root){
'use strict';
const E=root.FunfartClawEngine,R=root.FunfartClawRender;
root.FunfartArcadeRegistry.register('claw',()=>{
 const imgs={};
 for(const [id,path] of Object.entries({bot:'toy-bot.png',rabbit:'toy-rabbit.png',heart:'toy-heart.png',open:'claw-open.png',closed:'claw-closed.png'})){
  const img=new Image();img.src='assets/arcade/'+path;imgs[id]=img;
 }
 return {
  width:E.W,height:E.H,controls:'horizontal',
  canvasLabel:'Claw machine. Move left or right, press Space or E to drop and release a toy into the right-hand chute.',
  help:'Free play · NFT options unlock after a win. Arrows / A D · Space / E · controller A / B.',
  create:E.create,
  step:(state,dt,input)=>E.step(state,dt,input.x),
  action:E.action,
  isWon:state=>state.phase==='win'&&state.won===true,
  hud:state=>({status:E.guidance(state),metricLabel:'Drops',metricValue:state.attempts,
   canMove:state.phase==='aim'||state.phase==='carry',canAct:state.phase==='aim'||state.phase==='carry',
   actionLabel:state.phase==='carry'?'RELEASE':'DROP'}),
  draw:(ctx,state)=>R.draw(ctx,E,state,imgs)
 };
});
})(window);
