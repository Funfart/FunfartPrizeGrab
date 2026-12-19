'use strict';
const assert=require('node:assert/strict'),E=require('../claw-engine');
const log=x=>console.log('PASS',x),tick=(s,n,dir=0)=>{for(let i=0;i<n;i++)E.step(s,1/60,dir);};
function until(s,phase,n=1000){for(let i=0;i<n&&s.phase!==phase;i++)E.step(s,1/60);assert.equal(s.phase,phase);}
function aim(s,x){for(let i=0;i<500&&Math.abs(s.x-x)>2.6;i++)E.step(s,1/60,Math.sign(x-s.x));assert(Math.abs(s.x-x)<=2.6);}
let s=E.create();assert.deepEqual(s.prizes.map(p=>p.x),[200,350,500]);tick(s,500,-1);assert.equal(s.x,E.MIN_X);tick(s,500,1);assert.equal(s.x,E.MAX_X);log('source-inspired three-toy layout and movement clamps');
s=E.create();aim(s,350);assert(E.action(s));assert.equal(s.attempts,1);assert(!E.action(s));const x=s.x;tick(s,30,1);assert.equal(s.x,x);until(s,'carry');assert.equal(s.held,1);assert.equal(s.prizes[1].status,'held');assert.equal(s.prizes[1].x,s.x);log('drop, lock motion during descent, detect grip, retract with one toy');
aim(s,716);assert(E.action(s));assert.equal(s.phase,'fall');assert(!E.action(s));until(s,'win');assert(s.won);assert.equal(s.prizes[1].status,'won');const state=JSON.stringify(s);tick(s,300,1);assert.equal(JSON.stringify(s),state);assert(!E.action(s));log('carry to visible chute, release, win once and freeze final result');
s=E.create();aim(s,100);assert(E.action(s));until(s,'aim');assert.equal(s.held,null);assert.equal(s.attempts,1);assert(!s.won);log('miss retracts without winning or soft-lock');
s=E.create();aim(s,200);E.action(s);until(s,'carry');aim(s,570);E.action(s);until(s,'aim');assert.equal(s.prizes[0].status,'floor');assert(!s.won);assert(Math.abs(s.prizes[0].x-570)<3);E.action(s);until(s,'carry');assert.equal(s.held,0);aim(s,710);E.action(s);until(s,'win');assert(s.won);log('failed delivery returns toy to play and allows retry');
const r=E.create();assert.equal(r.attempts,0);assert.equal(r.phase,'aim');assert.equal(r.held,null);assert(!r.won);log('fresh game resets all local state');
