const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const engine=require('../claw-engine.js');
class Target{
 constructor(){this.events={};this.hidden=false;this.disabled=false;this.textContent='';this.focused=false;this.dataset={};this.style={};}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
 fire(type,props={}){for(const fn of this.events[type]||[])fn({preventDefault(){},target:this,...props})}
 focus(){this.focused=true} getContext(){return {fillRect(){},fillText(){},save(){},restore(){}}} setPointerCapture(){} setAttribute(){}
 matches(q){return q==='button'&&this.button;}
}
const ids=['claw-overlay','claw-canvas','claw-left','claw-right','claw-drop','claw-restart','claw-close','claw-status','claw-attempts','claw-play-controls','claw-reward-choices','claw-reward-mint','claw-reward-redeem','claw-bottom-note','claw-title','arcade-metric-label','arcade-up','arcade-down'];
const el=Object.fromEntries(ids.map(id=>[id,new Target()]));
for(const id of [...ids.slice(2,7),'claw-reward-mint','claw-reward-redeem'])el[id].button=true;
let now=0,next=0,frames=new Map(),closes=0;
const document=new Target();document.hidden=false;document.getElementById=id=>el[id];
const root=new Target();root.FunfartArcadeRegistry=require('../arcade-registry.js');root.FunfartClawEngine=engine;root.FunfartClawRender={draw(){}};
const context={window:root,document,console,Image:class{},performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++next,fn);return next},cancelAnimationFrame:id=>frames.delete(id)};
vm.runInNewContext(fs.readFileSync(new URL('file://'+__dirname+'/../claw-ui.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(new URL('file://'+__dirname+'/../arcade-game-host.js'),'utf8'),context);
let selected=[];const api=root.FunfartArcadeHost.mount({onClose:()=>closes++,onRewardChoice:ticket=>{assert.ok(api.matchesReview(ticket));selected.push(ticket.mode);return true;}});const snap=api.snapshot;
const time=(ms)=>{for(let i=0;i<ms;i+=20){now+=20;const f=[...frames.values()];frames.clear();f.forEach(fn=>fn(now));}};
const key=(type,key)=>root.fire(type,{key,target:el['claw-canvas']});
api.open('claw');assert.equal(frames.size,1);assert.equal(el['claw-overlay'].hidden,false);assert.equal(el['claw-canvas'].focused,true);
api.open('claw');assert.equal(frames.size,1);
assert.equal(el['claw-reward-choices'].hidden,true);el['claw-reward-mint'].fire('click');assert.deepEqual(selected,[]);
key('keydown','ArrowLeft');time(160);key('keyup','ArrowLeft');assert.ok(Math.abs(snap().x-352)<1);
key('keydown',' ');time(4500);assert.equal(snap().phase,'carry');
console.log('PASS mounted overlay: one animation loop, keyboard aim and drop');
el['claw-right'].fire('pointerdown',{pointerId:1,button:0});time(1200);el['claw-right'].fire('pointercancel',{pointerId:1});assert.equal(snap().x,712);
const x=snap().x;time(200);assert.equal(snap().x,x);
el['claw-drop'].fire('click');time(2000);assert.equal(snap().phase,'win');
assert.equal(el['claw-reward-choices'].hidden,false);assert.equal(el['claw-play-controls'].hidden,true);assert.deepEqual(selected,[]);
el['claw-reward-mint'].fire('click');assert.deepEqual(selected,['mint']);assert.equal(frames.size,0);
el['claw-reward-redeem'].fire('click');assert.deepEqual(selected,['mint']);
assert.equal(api.finishReview(true),true);assert.equal(snap().phase,'win');assert.equal(frames.size,0);
console.log('PASS touch/pointer hold, cancellation, release, local victory, explicit choice and back');
el['claw-restart'].fire('click');assert.equal(snap().phase,'aim');assert.equal(snap().attempts,0);
api.pad({x:-1,select:false,back:false});time(160);api.pad({x:0,select:true,back:false});time(4500);assert.equal(snap().phase,'carry');
api.pad({x:1,select:false,back:false});time(1200);api.pad({x:0,select:true,back:false});time(2000);assert.equal(snap().phase,'win');
assert.equal(api.pad({x:0,select:true,back:false}),false);assert.equal(snap().phase,'win');
el['claw-reward-redeem'].fire('click');assert.deepEqual(selected,['mint','redeem']);assert.equal(api.finishReview(true),true);
console.log('PASS controller movement, A drop/release, win delegates to dialog menu, restart');
api.pad({x:0,select:false,back:true});assert.equal(closes,1);assert.equal(frames.size,0);assert.equal(el['claw-overlay'].hidden,true);
api.open('claw');key('keydown','ArrowLeft');time(100);root.fire('blur');const stopped=snap().x;time(200);assert.equal(snap().x,stopped);key('keydown','Escape');assert.equal(closes,2);assert.equal(frames.size,0);
console.log('PASS exit, clean re-entry, blur input reset, Escape lifecycle');
