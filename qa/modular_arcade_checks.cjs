// Registry and shared-host lifecycle tests with no blockchain/network access.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Registry=require('../arcade-registry.js');
const base={id:'test-game',gameId:'test-game',enabled:true,title:'Test Game',label:'TEST',sub:'Play',color:'#aabbcc',x:698,y:105,w:142,h:144,artFile:null,script:'games/test.js'};
const clone=(props={})=>({...base,...props});
const driver=()=>({
 width:800,height:600,controls:'2d',create:()=>({x:0,y:0,won:false}),
 step:(s,dt,input)=>{s.x+=input.x*dt;s.y+=input.y*dt;},action:s=>{if(s.x>.1&&s.y<-.1)s.won=true;return true;},
 isWon:s=>s.won,hud:s=>({status:'Test game',metricLabel:'Test',metricValue:0}),draw(){}
});
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 assert.equal(Registry.get('claw').action,'game');assert.equal(Registry.get('future-b').action,'game');assert.equal(Registry.get('future-b').gameId,'move-to-mint');assert.equal(Registry.getFactory('future-b'),null);
 const disabledRegistry=Registry.createRegistry([clone({enabled:false})]);await assert.rejects(disabledRegistry.load(base.id),/disabled/);await assert.rejects(Registry.load('unknown'),/disabled/);
 assert.throws(()=>Registry.createRegistry([clone(),clone()]),/duplicate/);
 assert.throws(()=>Registry.createRegistry([clone({id:'mint'})]),/Invalid/);
 assert.throws(()=>Registry.createRegistry([clone({script:'https://evil.invalid/abc.js'})]),/Invalid/);
 assert.throws(()=>Registry.createRegistry([clone({script:'../escape.js'})]),/Invalid/);
 assert.throws(()=>Registry.createRegistry([clone({x:1110})]),/outside/);
 let created=0,loads=0,reg;
 reg=Registry.createRegistry([clone()],async file=>{loads++;assert.equal(file,base.script);reg.register(base.gameId,()=>{created++;return driver();});});
 const [a,b]=await Promise.all([reg.load(base.id),reg.load(base.id)]);
 assert.equal(a,b);assert.equal(loads,1);assert.equal(created,0);assert.equal(reg.getFactory(base.id),a);
 assert.throws(()=>reg.register(base.gameId,driver),/duplicate/);assert.throws(()=>reg.register('unknown',driver),/unknown/);
 let fail=true;const retry=Registry.createRegistry([clone()],async()=>{if(fail)throw Error('missing');retry.register(base.gameId,driver);});
 await assert.rejects(retry.load(base.id),/missing/);fail=false;await retry.load(base.id);
 console.log('PASS configured new game and disabled fixture, constrained local module path, duplicate/reserved ID validation, lazy cache and retry');
 // Simulated browser host with delayed module registration, bad factory,
 // error handling, two-dimensional input and single-round review handoff.
 let active=null,now=0,number=0,frames=new Map(),closes=0,calls=[],release,failLoad=true;
 class Element{
  constructor(id){this.id=id;this.events={};this.hidden=false;this.disabled=false;this.textContent='';this.style={};this.dataset={};}
  addEventListener(t,fn){(this.events[t]??=[]).push(fn);}
  fire(t,params={}){for(const fn of this.events[t]||[])fn({preventDefault(){},target:this,...params});}
  focus(){active=this;}getContext(){return{fillRect(){},fillText(){},save(){},restore(){}};}setAttribute(){}setPointerCapture(){}matches(){return false;}
 }
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,new Element(id));return els.get(id);};
 const document=new Element('document'),root=new Element('window');document.getElementById=$;
 const configs=[clone({id:'slow',gameId:'slow',script:'games/slow.js'}),clone({id:'fault',gameId:'fault',script:'games/fault.js'}),clone({id:'bad',gameId:'bad',script:'games/bad.js'}),clone({id:'bad-win',gameId:'bad-win',script:'games/bad-win.js'}),clone({id:'disabled',gameId:'disabled',enabled:false,script:'games/disabled.js'})];
 let registry=Registry.createRegistry(configs,async script=>{
  if(script.endsWith('slow.js')){await new Promise(r=>release=r);registry.register('slow',driver);}
  else if(script.endsWith('fault.js')){if(failLoad)throw Error('asset missing');registry.register('fault',driver);}
  else throw Error('unexpected');
 });
 registry.register('bad',()=>({width:800,height:600,controls:'horizontal'}));
 registry.register('bad-win',()=>({...driver(),create:()=>({won:true})}));
 root.FunfartArcadeRegistry=registry;
 const context={window:root,document,console:{warn(){}},performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++number,fn);return number;},cancelAnimationFrame:id=>frames.delete(id)};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../arcade-game-host.js'),'utf8'),context);
 let allow=false,api;api=root.FunfartArcadeHost.mount({onClose:()=>closes++,onRewardChoice:request=>{assert.equal(api.matchesReview(request),true);calls.push(request);return allow;}});
 const time=ms=>{for(let i=0;i<ms;i+=20){now+=20;const f=[...frames.values()];frames.clear();f.forEach(fn=>fn(now));}};
 assert.equal(api.open('disabled'),false);
 assert.ok(api.open('slow'));assert.equal(api.session().phase,'loading');assert.equal(api.open('fault'),false);
 $('claw-reward-mint').fire('click');assert.equal(calls.length,0);await tick();$('claw-close').fire('click');assert.equal(api.isActive(),false);release();await tick();
 assert.equal(api.isActive(),false);assert.equal($('claw-overlay').hidden,true);assert.equal(frames.size,0);
 console.log('PASS single active session, no choices while loading, late module cannot resurrect a closed cabinet');
 assert.ok(api.open('fault'));await tick();assert.equal(api.session().phase,'error');assert.equal($('claw-reward-choices').hidden,true);
 $('claw-reward-mint').fire('click');assert.equal(calls.length,0);failLoad=false;$('claw-restart').fire('click');await tick();assert.equal(api.session().phase,'playing');
 $('claw-close').fire('click');assert.ok(api.open('bad'));assert.equal(api.session().phase,'error');$('claw-close').fire('click');
 assert.ok(api.open('bad-win'));assert.equal(api.session().phase,'error');$('claw-close').fire('click');
 console.log('PASS missing or malformed module fails closed; retry works; already-won initial state rejected');
 assert.ok(api.open('slow'));assert.equal(api.session().phase,'playing');assert.equal($('arcade-up').hidden,false);
 root.fire('keydown',{key:'w'});time(200);root.fire('keyup',{key:'w'});assert.ok(api.snapshot().y<-.1);
 $('claw-right').fire('pointerdown',{button:0,pointerId:1});time(200);$('claw-right').fire('pointercancel',{pointerId:1});assert.ok(api.snapshot().x>.1);
 api.pad({x:0,y:.5,select:false,back:false});time(40);api.pad({x:0,y:0,select:true,back:false});assert.equal(api.session().phase,'won');
 assert.equal(frames.size,0);assert.equal(active,$('claw-reward-mint'));assert.equal(calls.length,0);
 $('claw-reward-mint').fire('click');assert.equal(api.session().phase,'won');assert.equal(api.matchesReview(calls[0]),false);
 allow=true;$('claw-reward-redeem').fire('click');assert.equal(api.session().phase,'review');assert.equal(api.isActive(),true);assert.equal(api.matchesReview(calls[1]),true);
 $('claw-reward-mint').fire('click');assert.equal(calls.length,2);
 assert.equal(api.finishReview(true),true);assert.equal(api.session().phase,'won');assert.equal(api.matchesReview(calls[1]),false);
 $('claw-reward-mint').fire('click');assert.equal(api.session().phase,'review');api.finishReview(false);assert.equal(api.session(),null);assert.equal(api.matchesReview(calls[2]),false);
 assert.ok(api.open('slow'));assert.equal(api.session().phase,'playing');assert.equal(api.matchesReview(calls[2]),false);assert.equal($('claw-reward-choices').hidden,true);
 api.pad({back:true});assert.equal(api.isActive(),false);assert.equal(frames.size,0);
 console.log('PASS 2D keyboard/touch/controller driver, victory freeze, review rejection/back, one active review, stale reference and replay isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});
