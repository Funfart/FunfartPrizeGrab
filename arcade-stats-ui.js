/* Compact paginated stats overlay; no contract reads or writes. */
(function(root){
'use strict';
function mount({journal,registry,getAccount,explorer}){
 const $=id=>document.getElementById(id),overlay=$('stats-overlay');
 let view='games',filter='all',scope='current',page=0;
 const set=(id,text)=>{$(id).textContent=String(text);};
 const make=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
 const profile=()=>scope==='guest'?'guest':getAccount()||'guest';
 const perPage=()=>root.innerHeight<=465?1:root.innerHeight<=660?2:4;
 const titleFor=e=>e.source?.title||(e.type==='mint'?'Prize Grab':'Redeem station');
 function render(){
  if(overlay.hidden||!journal)return;
  const account=getAccount(),owner=profile(),snap=journal.snapshot(owner,registry.cabinets());
  $('stats-scope').disabled=!account;$('stats-scope').value=scope;
  set('stats-profile',owner==='guest'?'Guest · this device':owner.slice(0,6)+'…'+owner.slice(-4)+' · this device');
  $('stats-profile').title=owner;
  set('stats-wins',snap.victories);set('stats-mints',snap.mints);set('stats-redemptions',snap.redemptions);
  set('stats-tickets',snap.ticketsUsed+' $BESTY Bucks spent in recorded redemptions');
  $('stats-games').setAttribute('aria-pressed',String(view==='games'));
  $('stats-history').setAttribute('aria-pressed',String(view==='history'));
  $('stats-filter').hidden=view!=='history';
  $('stats-filter').value=filter;
  const items=view==='games'?snap.games:snap.history.filter(e=>filter==='all'||e.type===filter);
  const size=perPage(),pages=Math.max(1,Math.ceil(items.length/size));page=Math.min(page,pages-1);
  const body=$('stats-rows');body.replaceChildren();
  if(!items.length)body.appendChild(make('p',view==='games'?'No arcade games registered.':'No recorded activity yet.','stats-empty'));
  for(const item of items.slice(page*size,(page+1)*size)){
   const row=make('div','','stats-row'),info=make('div','','stats-info');
   if(view==='games'){
    info.appendChild(make('strong',item.title));
    info.appendChild(make('small',item.mints+' minted · '+item.redemptions+' redeemed'));
    row.appendChild(info);row.appendChild(make('b',item.victories+' '+(item.victories===1?'win':'wins'),'stats-win-badge'));
   }else{
    const kind=item.type==='victory'?'Victory':item.type==='mint'?'Prize minted':'Prize redeemed';
    info.appendChild(make('strong',kind+' · '+titleFor(item)));
    const date=new Date(item.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    const detail=item.type==='victory'?date:'NFT #'+item.tokenId+' · '+(item.type==='redeem'?item.ticketsUsed+' $BESTY · ':'')+date;
    info.appendChild(make('small',detail));row.appendChild(info);
    if(item.txHash){const link=make('a','Tx ↗','stats-tx');link.href=explorer+item.txHash;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','View confirmed '+kind.toLowerCase()+' transaction '+item.txHash);row.appendChild(link);}
    else row.appendChild(make('b','WIN','stats-win-badge'));
   }
   body.appendChild(row);
  }
  set('stats-page',items.length?(page*size+1)+'–'+Math.min(items.length,(page+1)*size)+' of '+items.length:'0 records');
  $('stats-prev').disabled=page===0;$('stats-next').disabled=page>=pages-1;
  set('stats-storage',!snap.storageAvailable?'Storage unavailable — new entries may be lost on reload.':snap.invalidRecords?'Some unreadable local entries were skipped.':'Local records since this update; not lifetime on-chain totals.');
 }
 const selectView=v=>{view=v;page=0;render();};
 $('stats-games').addEventListener('click',()=>selectView('games'));
 $('stats-history').addEventListener('click',()=>selectView('history'));
 $('stats-filter').addEventListener('change',e=>{filter=e.target.value;page=0;render();});
 $('stats-scope').addEventListener('change',e=>{scope=e.target.value==='guest'?'guest':'current';page=0;render();});
 $('stats-prev').addEventListener('click',()=>{page=Math.max(0,page-1);render();});
 $('stats-next').addEventListener('click',()=>{page++;render();});
 root.addEventListener('resize',render);
 root.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(journal.prefix))render();});
 return {open(){view='games';filter='all';scope='current';page=0;overlay.hidden=false;render();},refresh(){if(!getAccount())scope='current';render();}};
}
root.FunfartArcadeStatsUI={mount};
})(window);
