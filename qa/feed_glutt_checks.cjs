const assert=require('node:assert/strict'),G=require('../games/feed-glutt.js');
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
let s=G.create(rng(1));assert.equal(s.phase,'start');G.step(s,.05);assert.equal(s.time,0);G.action(s);assert.equal(s.phase,'play');
for(let i=0;i<18;i++)G.step(s,.02);assert.equal(s.objects.length,1);assert.equal(s.hunger,100);
G.pointer(s,-100);assert.equal(s.x,137.5);G.pointer(s,900);assert.equal(s.x,662.5);
console.log('PASS start scene, original spawn cadence, keyboard/tap bounds');
s=G.create(rng(1));G.start(s);
for(let i=0;i<3;i++){const o=G.spawn(s,G.TYPES[0]);assert.ok(G.collect(s,o));assert.equal(G.collect(s,o),false);}
assert.equal(s.score,30);assert.equal(s.stack.length,0);G.collect(s,G.spawn(s,G.TYPES[6]));assert.equal(s.score,-20);assert.equal(s.hunger,50);
console.log('PASS food points and hunger, harmful object, repeated collection prevention, triple stack match');
s=G.create(rng(2));G.start(s);for(let i=0;i<3;i++)G.collect(s,G.spawn(s,G.TYPES[7]));assert.equal(s.stack.length,0);
let hook=G.spawn(s,G.TYPES[5]);hook.x=s.x;hook.y=s.y;G.step(s,.01);assert.equal(hook.caught,true);for(let i=0;i<5;i++)G.action(s);
assert.equal(s.hook,null);assert.equal(s.cooldown,3);assert.equal(s.difficulty,1.25);assert.equal(s.y,680);
assert.equal(G.spawn(s,G.TYPES[5]).hook,undefined);
console.log('PASS wild triple clears, hook collision, repeated struggle, escape cooldown and difficulty');
s=G.create(rng(3));G.start(s);s.hunger=5;s.hungerClock=.99;G.step(s,.02);assert.equal(s.phase,'lose');
const frozen=JSON.stringify(s);G.step(s,.05);assert.equal(JSON.stringify(s),frozen);
s=G.create(rng(4));G.start(s);let h=G.spawn(s,G.TYPES[5]);h.x=s.x;h.y=1;h.caught=true;h.v=-220;G.step(s,.02);assert.equal(s.phase,'lose');
console.log('PASS hunger and hook losses cannot unlock victory');
let won=0,losses=0;
for(let seed=1;seed<=20;seed++){
 s=G.create(rng(seed));G.start(s);
 for(let i=0;i<4000&&s.phase==='play';i++){
  if(s.hook?.caught)G.action(s);
  else {const t=s.objects.filter(o=>!o.hook&&o.value>0&&o.y>320&&o.y<720).sort((a,b)=>b.y-a.y)[0];
   if(t&&!s.objects.some(o=>(o.hook||o.value<0)&&o.y>580&&o.y<740&&Math.abs(o.x-t.x)<90))G.pointer(s,t.x);}
  G.step(s,.02);
 }
 assert.ok(['win','lose'].includes(s.phase));
 if(s.phase==='win'){won++;assert.ok(s.score>=400);const frozen=JSON.stringify(s);G.step(s,.05);assert.equal(JSON.stringify(s),frozen);}else losses++;
}
assert.ok(won>0&&losses>0);console.log('PASS 20 deterministic complete rounds: '+won+' wins and '+losses+' losses; 400-point victory freezes');
