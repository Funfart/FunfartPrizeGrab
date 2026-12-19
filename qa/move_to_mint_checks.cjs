const assert=require('node:assert/strict'),M=require('../games/move-to-mint.js');
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function walkTo(s,p){assert.equal(M.pointer(s,p.x,p.y),true);for(let i=0;i<800&&s.path.length;i++){M.step(s,.02);assert(!M.blocked(s.x,s.y));}}
for(let k=0;k<60;k++){
 const s=M.create(rng(k));assert.equal(s.items.length,3);assert.equal(s.count,0);assert(!s.won);assert.equal(M.action(s),false);
 for(const p of s.items){assert(!M.blocked(p.x,p.y));assert(s.items.filter(q=>q.x===p.x&&q.y===p.y).length===1);}
 for(const p of s.items){if(!p.collected)walkTo(s,p);assert(p.collected);}
 assert.equal(s.count,3);assert.equal(s.phase,'ready');assert(!s.won);
 const again=s.items[0];walkTo(s,again);assert.equal(s.count,3);
 assert(M.pointer(s,M.EXIT.x,M.EXIT.y));assert.equal(s.phase,'win');assert(s.won);
 const frozen=JSON.stringify(s);M.step(s,.05,{x:1,y:1});assert.equal(JSON.stringify(s),frozen);assert.equal(M.action(s),false);assert.equal(M.pointer(s,100,100),false);
}
console.log('PASS 60 seeded rounds: exactly three unique reachable tokens, no duplicate pickup, explicit finish, frozen victory');
let s=M.create(rng(10));M.pointer(s,M.EXIT.x,M.EXIT.y);assert(!s.won);assert.equal(s.phase,'collect');assert(M.blocked(70,195));walkTo(s,{x:70,y:195});assert(!M.blocked(s.x,s.y));assert(!s.won);
console.log('PASS early finish marker cannot win, tap on solid prop resolves to safe position');
s=M.create(rng(7));M.pointer(s,360,360);assert(s.path.length);M.step(s,.05,{x:-1,y:0});assert.equal(s.path.length,0);assert.equal(s.direction,'left');
for(let i=0;i<30;i++)M.step(s,.05,{x:-1,y:0});assert(!M.blocked(s.x,s.y));
s=M.create(rng(7));for(const [input,dir] of [[{x:1,y:0},'right'],[{x:-1,y:0},'left'],[{x:0,y:-1},'up'],[{x:0,y:1},'down']]){M.step(s,.02,input);assert.equal(s.direction,dir);}M.step(s,.02);assert.equal(s.direction,'idle');
assert.equal(M.frame(0,5,8),1);assert.equal(M.frame(.21,5,8),2);assert.equal(M.frame(1.6,5,8),1);
console.log('PASS keyboard/controller/manual override and directional, idle and NPC frame timing');
s=M.create(rng(14));for(const p of s.items)if(!p.collected)walkTo(s,p);
assert.equal(s.phase,'ready');walkTo(s,{x:350,y:315});assert.equal(s.phase,'ready');assert(M.action(s));assert(s.won);
const reset=M.create(rng(14));assert.equal(reset.phase,'collect');assert(!reset.won);assert.equal(reset.count,0);
console.log('PASS approach final marker and action for standard gamepad/keyboard; replay resets all progress');
