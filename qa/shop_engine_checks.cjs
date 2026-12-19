'use strict';
const assert=require('node:assert/strict'), E=require('../shop-engine.js');
const log=x=>console.log('PASS',x);
for(const [i,[x,y]] of [[0,[0,1]],[1,[-1,1]],[2,[-1,0]],[3,[-1,-1]],[4,[0,-1]],[5,[1,-1]],[6,[1,0]],[7,[1,1]]])assert.equal(E.direction(x,y),i);
log('eight directional rows match supplied south-first counterclockwise grid');
let s=E.createState();const start=s.player.x;for(let i=0;i<60;i++)E.step(s,1/60,{x:1,y:0});assert(s.player.x>start+180&&s.player.x<start+220);
let d=E.createState();let from={x:d.player.x,y:d.player.y};for(let i=0;i<60;i++)E.step(d,1/60,{x:Math.SQRT1_2,y:-Math.SQRT1_2});assert(Math.abs(E.distance(d.player,from)-205)<2);log('walking and normalized diagonal speed');
for(const m of E.machines){
 const q=E.createState();assert(E.setTarget(q,{x:m.ax,y:m.ay}));
 for(let i=0;i<600&&q.player.path.length;i++){E.step(q,1/60);assert(!E.blocked(q.player.x,q.player.y),m.id)}
 assert.equal(E.near(q)?.id,m.id);assert(E.distance(q.player,{x:m.ax,y:m.ay})<5);assert.equal(E.hit(q,m.x+m.w/2,m.y+50).id,m.id);
}
log('all nine stations reachable with proximity and cabinet hit-testing');
s=E.createState();s.player.x=70;s.player.y=435;const end={x:300,y:680};assert(!E.lineClear(s.player,end));const path=E.pathfind(s.player,end);assert(path.length>1);let a=s.player;for(const b of path){assert(E.lineClear(a,b));a=b}assert(E.setTarget(s,end));for(let i=0;i<900&&s.player.path.length;i++){E.step(s,1/60);assert(!E.blocked(s.player.x,s.player.y))}assert(E.distance(s.player,end)<5);log('pathfinding routes around blocked counter and cabinet');
s=E.createState();s.player.x=175;s.player.y=286;for(let i=0;i<180;i++)E.step(s,1/60,{x:0,y:-1});assert(s.player.y>=264-0.01);assert(!E.blocked(s.player.x,s.player.y));log('manual movement cannot penetrate cabinet');
s=E.createState();let npcs=s.npcs.map(n=>({x:n.x,y:n.y}));for(let i=0;i<1800;i++){E.step(s,1/60);for(const n of s.npcs)assert(!E.blocked(n.x,n.y),n.sprite.id)}assert(s.npcs.every((n,i)=>E.distance(n,npcs[i])>10));log('all six NPCs patrol for 30 simulated seconds without fixture collision');
s=E.createState();E.setTarget(s,{x:175,y:283});s.paused=true;const snapshot=JSON.stringify(s);for(let i=0;i<60;i++)E.step(s,1/60,{x:0,y:-1});assert.equal(JSON.stringify(s),snapshot);assert.equal(E.setTarget(s,{x:900,y:300}),false);s.paused=false;E.step(s,.05);assert.notEqual(JSON.stringify(s),snapshot);log('player, NPC, target and animation clock freeze during modal pause');
for(const [w,h] of [[1440,700],[390,600],[320,380],[844,260]]){
 const p={x:560,y:632},cam=E.cameraFor(p,w,h);const x=(p.x-cam.x)*cam.scale+cam.ox,y=(p.y-cam.y)*cam.scale+cam.oy;assert(x>=0&&x<=w&&y>=0&&y<=h);assert(cam.scale>=.67);if(w<740)assert(cam.scale>=.76);
}
log('desktop/phone/landscape camera keeps avatar in viewport');
