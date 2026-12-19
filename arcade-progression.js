/* Shared, deterministic, off-chain progression. The existing deduplicated
 * victory journal is the ledger. Never an NFT, ticket, discount or eligibility rule. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FunfartArcadeProgression=api;
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const XP_PER_WIN=100, XP_PER_LEVEL=500;
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const milestones=[
 [1,'First Victory','first'],[5,'Arcade Regular','bronze'],[10,'Prize Hunter','silver'],
 [25,'Arcade Ace','gold'],[50,'Neon Legend','legend'],[100,'Arcade Icon','icon']
];
const gameTiers=[[1,'Rookie','rookie'],[10,'Specialist','specialist'],[25,'Master','master']];
function derive(snapshot={}){
 const wins=count(snapshot.victories),xp=wins*XP_PER_WIN;
 const level=Math.floor(wins/(XP_PER_LEVEL/XP_PER_WIN))+1;
 const levelXP=(wins%(XP_PER_LEVEL/XP_PER_WIN))*XP_PER_WIN;
 const badges=[];
 function badge(id,title,description,art,progress,target){
  badges.push({id,title,description,art,progress:Math.min(count(progress),target),target,earned:progress>=target});
 }
 for(const [target,title,art] of milestones)badge('wins-'+target,title,'Win '+target+' arcade '+(target===1?'round':'rounds'),art,wins,target);
 // Fixed diversity milestones never change when a new game is introduced.
 const games=new Map();
 for(const g of Array.isArray(snapshot.games)?snapshot.games:[]){
  if(!g||typeof g.gameId!=='string'||!g.gameId)continue;
  if(!games.has(g.gameId)||games.get(g.gameId).victories<count(g.victories))games.set(g.gameId,{title:String(g.title||g.gameId),victories:count(g.victories)});
 }
 const distinct=[...games.values()].filter(g=>g.victories>0).length;
 for(const [target,title] of [[2,'Game Explorer'],[3,'Arcade Explorer'],[5,'World Tour']])badge('variety-'+target,title,'Win in '+target+' different games','explorer',distinct,target);
 for(const [id,g] of games){
  for(const [target,tier,art] of gameTiers)badge('game:'+id+':'+target,g.title+' · '+tier,'Win '+target+' '+(target===1?'round':'rounds')+' in '+g.title,art,g.victories,target);
 }
 return {version:1,xp,level,levelXP,nextLevelXP:XP_PER_LEVEL,xpToNext:XP_PER_LEVEL-levelXP,
   earned:badges.filter(b=>b.earned).length,badges};
}
return Object.freeze({XP_PER_WIN,XP_PER_LEVEL,derive});
});
