/* Compact paginated stats overlay; no contract reads or writes. */
(function(root){
'use strict';
function mount({journal,registry,getAccount,explorer,profileClient}){
 const $=id=>document.getElementById(id),overlay=$('stats-overlay');
 let view='games',filter='all',badgeFilter='all',scope='current',page=0,rankGame='all';
 const set=(id,text)=>{$(id).textContent=String(text);};
 const make=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
 const profile=()=>scope==='guest'?'guest':getAccount()||'guest';
 const perPage=()=>root.innerHeight<=465?1:root.innerHeight<=660?2:4;
 const titleFor=e=>e.source?.title||(e.type==='mint'?'Prize Grab':'Redeem station');
 function render(){
  if(!journal)return;
  const account=getAccount(),owner=profile(),local=journal.snapshot(owner,registry.cabinets()),shared=profileClient?.snapshot(owner),snap=shared||local,profileState=profileClient?.state();
  const progression=snap.progression||root.FunfartArcadeProgression.derive(snap);
  // Keep the small room-level indicator current even when the panel is closed.
  const activeOwner=getAccount()||'guest';
  const activeSnapshot=owner===activeOwner?snap:(profileClient?.snapshot(activeOwner)||journal.snapshot(activeOwner,registry.cabinets()));
  const active=activeSnapshot.progression||root.FunfartArcadeProgression.derive(activeSnapshot);
  set('player-level-label','Lv. '+(active?.level||1));
  if(overlay.hidden)return;
  set('stats-level','Lv. '+progression.level);
  set('stats-xp',progression.xp.toLocaleString()+' XP');
  set('stats-xp-next',progression.xpToNext+' XP to next');
  $('stats-xp-bar').max=progression.nextLevelXP;$('stats-xp-bar').value=progression.levelXP;
  set('stats-badge-count',progression.earned+' badges');
  $('stats-badges').setAttribute('aria-pressed',String(view==='badges'));
  $('badge-filter').hidden=view!=='badges';$('badge-filter').value=badgeFilter;
  $('stats-scope').disabled=!account;$('stats-scope').value=scope;
  set('stats-profile',owner==='guest'?'Guest · this device':owner.slice(0,6)+'…'+owner.slice(-4)+(shared?' · synced':' · this device'));
  $('stats-profile').title=owner;
  set('stats-wins',snap.victories);set('stats-mints',snap.mints);set('stats-redemptions',snap.redemptions);
  set('stats-tickets',view==='badges'?'100 XP per victory · 500 XP per level · Off-chain badges':snap.ticketsUsed+' $BESTY Bucks spent in recorded redemptions');
  $('stats-games').setAttribute('aria-pressed',String(view==='games'));
  $('stats-history').setAttribute('aria-pressed',String(view==='history'));
  if(profileClient){
   $('profile-sign-in').hidden=!account||scope==='guest';
   $('profile-sign-in').textContent=profileState.authenticated?'Sign out':'Sync profile';
   $('profile-sign-in').disabled=profileState.busy;
   $('stats-leaderboard').setAttribute('aria-pressed',String(view==='ranks'));
   $('leaderboard-game').hidden=view!=='ranks';
   $('leaderboard-game').value=rankGame;
  }else $('stats-leaderboard').hidden=true;
  $('stats-filter').hidden=view!=='history';
  $('stats-filter').value=filter;
  const items=view==='ranks'?(profileState?.board?.game===rankGame?profileState.board.rows:[]):view==='games'?snap.games:view==='badges'?progression.badges.filter(b=>badgeFilter==='all'||b.earned===(badgeFilter==='earned')).sort((a,b)=>Number(b.earned)-Number(a.earned)):snap.history.filter(e=>filter==='all'||e.type===filter);
  const size=perPage(),pages=Math.max(1,Math.ceil(items.length/size));page=Math.min(page,pages-1);
  const body=$('stats-rows');body.replaceChildren();
  if(!items.length)body.appendChild(make('p',view==='ranks'?(profileState?.boardStatus||'No ranked victories yet.'):view==='games'?'No arcade games registered.':view==='badges'?'No badges in this view.':'No recorded activity yet.','stats-empty'));
  for(const item of items.slice(page*size,(page+1)*size)){
   const row=make('div','','stats-row'),info=make('div','','stats-info');
   if(view==='ranks'){
    const short=item.wallet.slice(0,6)+'…'+item.wallet.slice(-4);
    info.appendChild(make('strong','#'+item.rank+' · '+short+(account?.toLowerCase()===item.wallet?' (you)':'')));
    info.appendChild(make('small',item.mints+' verified mints · '+item.redemptions+' verified redemptions'));
    row.appendChild(info);row.appendChild(make('b',item.victories+' wins','stats-win-badge'));
   }else if(view==='badges'){
    row.className+=' achievement-row'+(item.earned?' earned':' locked');
    const image=document.createElement('img');image.className='achievement-art';image.alt='';image.src='assets/achievements/'+item.art+'.png';row.appendChild(image);
    info.appendChild(make('strong',item.title));
    info.appendChild(make('small',item.description+' · '+item.progress+'/'+item.target));
    row.appendChild(info);row.appendChild(make('b',item.earned?'Collected':'Locked','achievement-state'));
   }else if(view==='games'){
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
  set('stats-storage',!snap.storageAvailable?'Storage unavailable — new entries may be lost on reload.':snap.invalidRecords?'Some unreadable local entries were skipped.':view==='ranks'?(profileState?.boardStatus||'Casual leaderboard'):scope==='guest'||!account?'Guest records on this device.':(shared?.totalHistory>shared?.history.length?'Showing latest 1,000 records · totals include all.':profileState?.message)||'Local records since this update; not lifetime on-chain totals.');
 }
 const selectView=v=>{view=v;page=0;render();};
 $('stats-games').addEventListener('click',()=>selectView('games'));
 $('stats-badges').addEventListener('click',()=>selectView('badges'));
 $('badge-filter').addEventListener('change',e=>{badgeFilter=e.target.value;page=0;render();});
 $('stats-history').addEventListener('click',()=>selectView('history'));
 if(profileClient){
  $('profile-sign-in').addEventListener('click',()=>profileClient.state().authenticated?profileClient.logout():profileClient.login());
  $('stats-leaderboard').addEventListener('click',()=>{selectView('ranks');profileClient.leaderboard(rankGame);});
  for(const c of registry.cabinets().filter(c=>c.enabled)){const select=$('leaderboard-game');if([...select.options].some(o=>o.value===c.gameId))continue;const o=make('option',c.title);o.value=c.gameId;select.appendChild(o);}
  $('leaderboard-game').addEventListener('change',e=>{rankGame=e.target.value;page=0;profileClient.leaderboard(rankGame);});
 }
 $('stats-filter').addEventListener('change',e=>{filter=e.target.value;page=0;render();});
 $('stats-scope').addEventListener('change',e=>{scope=e.target.value==='guest'?'guest':'current';page=0;render();});
 $('stats-prev').addEventListener('click',()=>{page=Math.max(0,page-1);render();});
 $('stats-next').addEventListener('click',()=>{page++;render();});
 root.addEventListener('resize',render);
 root.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(journal.prefix))render();});
 render();
 return {open(){view='games';filter='all';badgeFilter='all';scope='current';page=0;overlay.hidden=false;render();profileClient?.check();},refresh(){if(!getAccount())scope='current';render();}};
}
root.FunfartArcadeStatsUI={mount};
})(window);
