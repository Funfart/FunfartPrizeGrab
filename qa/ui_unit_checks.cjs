// Offline unit checks for the actual UI-only functions in index.html.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const start = src.indexOf('  // Presentation only:');
const end = src.indexOf('  const collectionModal =',start);
assert(start>=0 && end>start);
function el(id=''){
 const state=new Set(), listeners={};
 return {id, hidden:false, attrs:{}, tabIndex:0, textContent:'', style:{setProperty(k,v){this[k]=v}}, classList:{add(x){state.add(x)},remove(x){state.delete(x)},contains(x){return state.has(x)},toggle(x,force){if(force??!state.has(x))state.add(x);else state.delete(x)}}, getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){listeners[k]=fn},fire(k,event={}){listeners[k]?.(event)},focus(){this.focused=true}};
}
const elements={};const get=id=>elements[id]??=el(id);
const tabs=['mint','redeem','burn'].map((id,i)=>{const e=get('action-'+id);e.attrs['aria-controls']='panel-'+id;get('panel-'+id).hidden=i!==0;return e});
const grids=['prize-grid','wallet-inventory'].map((id,i)=>{
 const grid=get(id);grid.cards=Array.from({length:i?4:8},(_,j)=>el(`${id}-${j}`));grid.querySelectorAll=()=>grid.cards;
 const pager=el();pager.dataset={grid:id};pager.prev=el();pager.next=el();pager.label=el();pager.querySelector=s=>s.includes('prev')?pager.prev:s.includes('next')?pager.next:pager.label;return pager;
});
const stage=get('arcade-stage-art');stage.complete=true;stage.naturalWidth=0;
const listeners={};const window={innerWidth:1440,addEventListener:(k,fn)=>listeners[k]=fn};
class Observer{constructor(fn){this.fn=fn}observe(){}}
const context={document:{querySelectorAll:s=>s==='.action-tab'?tabs:grids},window,MutationObserver:Observer,$:get,arcade:get('arcade'),startScreen:get('start-screen')};
vm.runInNewContext(src.slice(start,end),context);
const [mint,redeem,burn]=tabs;redeem.fire('click');assert.equal(redeem.attrs['aria-selected'],'true');assert.equal(get('panel-redeem').hidden,false);assert.equal(get('panel-mint').hidden,true);burn.fire('click');assert.equal(get('panel-burn').hidden,false);assert.equal(get('panel-redeem').hidden,true);
burn.fire('keydown',{key:'ArrowRight',preventDefault(){}});assert.equal(mint.attrs['aria-selected'],'true');assert.equal(mint.focused,true);mint.fire('keydown',{key:'End',preventDefault(){}});assert.equal(burn.attrs['aria-selected'],'true');assert.equal(burn.tabIndex,0);assert.equal(mint.tabIndex,-1);console.log('PASS: action tab switching, ARIA state, hidden panels, wraparound and End key');
const grid=get('prize-grid'),pager=grids[0];const visible=()=>grid.cards.filter(x=>!x.hidden).length;assert.equal(visible(),3);assert.equal(pager.label.textContent,'1–3 of 8');assert.equal(pager.prev.disabled,true);pager.next.fire('click');assert.equal(pager.label.textContent,'4–6 of 8');pager.next.fire('click');assert.equal(visible(),2);assert.equal(pager.next.disabled,true);pager.prev.fire('click');assert.equal(pager.label.textContent,'4–6 of 8');window.innerWidth=390;listeners.resize();assert.equal(visible(),1);assert.equal(grid.style['--collection-cols'],'1');console.log('PASS: prize pagination, boundary state and viewport-dependent page size');
assert.equal(get('art-window').classList.contains('has-art'),false);stage.naturalWidth=50;stage.fire('load');assert.equal(get('art-window').classList.contains('has-art'),true);stage.naturalWidth=0;stage.fire('error');assert.equal(get('art-window').classList.contains('has-art'),false);get('show-title-screen').fire('click');assert.equal(context.arcade.classList.contains('hidden'),true);assert.equal(context.startScreen.focused,true);console.log('PASS: artwork fallback and optional title screen');
