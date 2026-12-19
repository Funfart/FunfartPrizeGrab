/* One compact wardrobe dialog. No direct provider access or transaction code. */
(function(root){
'use strict';
function mount({journal,registry,profileClient,getAccount,getShop,chainId,contractAddress}){
 const A=root.FunfartArcadeAvatar,store=A.createStore({chainId,contractAddress}),$=id=>document.getElementById(id),overlay=$('avatar-overlay');
 let tab='character',index=0,direction=0,owner=null,active={...A.defaults},saving=false,notice='';
 const account=()=>getAccount()?.toLowerCase()||'guest';
 const put=(id,value)=>{$(id).textContent=value;};
 function snapshot(w){
  const local=journal.snapshot(w,registry.cabinets()),remote=profileClient?.snapshot(w);
  const progression=(remote||local).progression;
  return {remote,progression,loadout:remote?A.normalize(remote.avatar,progression):store.load(w,progression)};
 }
 const selectedIndex=()=>Math.max(0,A.catalog[tab].findIndex(item=>item.id===active[tab]));
 function refresh(){
  const w=account(),changed=w!==owner,{remote,progression,loadout}=snapshot(w);
  active=loadout;owner=w;
  getShop()?.setAvatar(active);
  if(changed){tab='character';index=selectedIndex();direction=0;notice='';}
  if(overlay.hidden)return;
  const list=A.catalog[tab];index=Math.min(index,list.length-1);
  const entry=list[index],allowed=A.unlocked(entry,progression),equipped=entry.id===active[tab],profileState=profileClient?.state();
  const unlockedCount=A.slots.reduce((n,s)=>n+A.catalog[s].filter(i=>A.unlocked(i,progression)).length,0);
  put('avatar-account',w==='guest'?'Guest · this device':w.slice(0,6)+'…'+w.slice(-4)+(remote?' · synced wallet':' · device only'));
  put('avatar-progress','Lv. '+progression.level+' · '+progression.xp.toLocaleString()+' XP');
  put('avatar-count',unlockedCount+' / '+A.slots.reduce((n,s)=>n+A.catalog[s].length,0)+' unlocked');
  for(const s of A.slots)$('avatar-tab-'+s).setAttribute('aria-pressed',String(s===tab));
  put('avatar-item-name',entry.name);put('avatar-item-description',entry.description);
  put('avatar-requirement',A.requirement(entry));put('avatar-item-state',equipped?'Equipped':allowed?'Unlocked':'Locked');
  $('avatar-item-state').dataset.status=equipped?'equipped':allowed?'unlocked':'locked';
  put('avatar-page',(index+1)+' / '+list.length);
  put('avatar-equipped',A.slots.map(s=>A.item(s,active[s]).name).join(' · '));
  $('avatar-prev').disabled=index===0;$('avatar-next').disabled=index===list.length-1;
  $('avatar-equip').disabled=!allowed||equipped||saving||Boolean(profileState?.busy);
  put('avatar-equip',saving?'Saving…':equipped?'Equipped':allowed?'Equip':'Locked');
  put('avatar-feedback',notice||(profileState?.busy?'Profile sync in progress…':remote?'Changes save to your wallet profile.':!store.available()?'Storage unavailable · session only.':'Changes save on this device. Sign in via Stats for wallet sync.'));
  getShop()?.previewAvatar($('avatar-preview'),{...active,[tab]:entry.id},direction);
 }
 async function equip(){
  if(saving)return;
  const w=account(),{remote,progression,loadout}=snapshot(w),entry=A.catalog[tab][index];
  if(!A.unlocked(entry,progression)||entry.id===loadout[tab]||profileClient?.state()?.busy)return;
  const next={...loadout,[tab]:entry.id};notice='';
  if(remote){
   saving=true;refresh();
   let result;
   try{result=await profileClient.saveAvatar(next);}catch{result={ok:false,message:'Unable to save. Try again.'};}
   saving=false;
   if(account()===w)notice=result.message;
  }else{
   if(store.save(w,next,progression))notice=store.available()?'Equipped · saved on this device.':'Equipped · session only.';
   else notice='The selection could not be saved.';
  }
  refresh();
 }
 for(const s of A.slots)$('avatar-tab-'+s).addEventListener('click',()=>{tab=s;index=selectedIndex();notice='';refresh();});
 $('avatar-prev').addEventListener('click',()=>{index=Math.max(0,index-1);notice='';refresh();});
 $('avatar-next').addEventListener('click',()=>{index=Math.min(A.catalog[tab].length-1,index+1);notice='';refresh();});
 $('avatar-rotate').addEventListener('click',()=>{direction=(direction+1)%8;refresh();});
 $('avatar-equip').addEventListener('click',equip);
 root.addEventListener('storage',e=>{if(!e.key||e.key.startsWith(store.prefix)||e.key.startsWith(journal.prefix))refresh();});
 return {refresh,open(){refresh();tab='character';index=selectedIndex();direction=0;notice='';overlay.hidden=false;refresh();profileClient?.check();setTimeout(()=>{if(!overlay.hidden)refresh();},350);}};
}
root.FunfartArcadeAvatarUI={mount};
})(window);
