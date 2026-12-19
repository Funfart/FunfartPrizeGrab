/* Optional same-origin wallet profile. Local game and journal are always usable. */
(function(root){
'use strict';
function create({journal,registry,getAccount,getSigner,onUpdate,request=root.fetch?.bind(root)}){
 let active=null,remote=null,authenticated=false,message='Sign in to sync across devices.',busy=false,version=0,acked=new Set(),queued=false,task=null,board=null,boardStatus='',boardVersion=0;
 const wallet=()=>{const w=getAccount();return typeof w==='string'&&/^0x[0-9a-f]{40}$/i.test(w)?w.toLowerCase():null;};
 const update=()=>{try{onUpdate?.();}catch{}};
 async function api(path,body,timeout=15000){
  if(!request)throw Error('Profile service unavailable');
  const res=await request('api/arcade/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(timeout):undefined});
  let data;try{data=await res.json();}catch{throw Error('Profile service not configured on this host');}
  if(!res.ok)throw Object.assign(Error(data.error||'Profile request failed'),{status:res.status});return data;
 }
 function resetAccount(){const next=wallet();if(next!==active){active=next;version++;remote=null;authenticated=false;acked=new Set();message=next?'Sign in to sync across devices.':'Connect wallet to enable profile sync.';update();}return active;}
 function current(w,v){return wallet()===w&&active===w&&version===v;}
 async function check(){const w=resetAccount(),v=version;if(!w||busy)return;busy=true;update();
  try{const p=await api('profile?wallet='+encodeURIComponent(w));if(!current(w,v))return;remote=p;authenticated=true;message='Wallet profile connected.';update();changed();}
  catch(e){if(!current(w,v))return;authenticated=false;remote=null;message=e.status===401||e.status===403?'Sign in to sync across devices.':'Profile service unavailable · device history only.';update();}
  finally{busy=false;update();if(current(w,v)&&authenticated)changed();else if(!current(w,v)&&wallet())check();}
 }
 async function login(){
  const w=resetAccount(),v=version;if(!w||busy)return;const signer=getSigner();if(!signer){message='Connect your wallet first.';update();return;}
  busy=true;message='Approve the profile sign-in message in your wallet.';update();
  try{const c=await api('challenge',{wallet:w});if(!current(w,v))return;
   const signature=await signer.signMessage(c.message);if(!current(w,v))return;
   await api('login',{wallet:w,id:c.id,signature});if(!current(w,v))return;
   authenticated=true;acked=new Set();message='Signed in · syncing activity.';
  }catch(e){if(current(w,v)){authenticated=false;remote=null;message='Profile sign-in not completed. Device history remains available.';}}
  finally{busy=false;update();if(current(w,v)&&authenticated)changed();}
 }
 async function sync(){
  const w=resetAccount(),v=version;if(!w||!authenticated||busy)return;
  busy=true;queued=false;update();
  try{
   const events=journal.snapshot(w,registry.cabinets()).history.filter(e=>!acked.has(e.key));
   let retry=0,rejected=0;
   for(let i=0;i<events.length;i+=8){
    if(!current(w,v))return;
    const data=await api('sync',{wallet:w,events:events.slice(i,i+8)},45000);
    if(!current(w,v))return;remote=data.profile;
    for(const r of data.results){if(r.status==='saved')acked.add(r.key);else if(r.status==='rejected'){acked.add(r.key);rejected++;}else retry++;}
   }
   if(!remote){const p=await api('profile?wallet='+encodeURIComponent(w));if(!current(w,v))return;remote=p;}
   message=retry?'Some claims await receipt verification. Reopen Stats to retry.':rejected?'Some invalid records were not synced.':'Synced wallet profile · casual victories.';
  }catch(e){if(current(w,v)){if(e.status===401||e.status===403){authenticated=false;remote=null;message='Sign in again to sync.';}else {remote=null;message='Sync unavailable · device history retained.';}}}
  finally{busy=false;update();if(queued&&authenticated)changed();}
 }
 function changed(){
  resetAccount();if(!authenticated)return;queued=true;if(busy||task)return;
  task=setTimeout(()=>{task=null;sync();},150);
 }
 async function saveAvatar(loadout){
  const w=resetAccount(),v=version;
  if(!w||!authenticated||!remote||busy)return {ok:false,message:'Wait for profile sync, then try again.'};
  if(!Number.isSafeInteger(remote.avatar?.revision))return {ok:false,message:'Update the profile server to enable wardrobe sync.'};
  busy=true;update();
  try{
   const data=await api('avatar',{wallet:w,revision:remote.avatar.revision,loadout});
   if(!current(w,v))return {ok:false,message:'Wallet changed.'};
   remote=data.profile;return {ok:true,message:'Equipped · synced to wallet.'};
  }catch(e){
   if(!current(w,v))return {ok:false,message:'Wallet changed.'};
   if(e.status===409){try{const p=await api('profile?wallet='+encodeURIComponent(w));if(current(w,v))remote=p;}catch{}}
   if(e.status===401||e.status===403){authenticated=false;remote=null;message='Sign in again to sync.';}
   return {ok:false,message:e.status===409?'Wardrobe changed on another device. Review and equip again.':e.status===400?'Cosmetic not unlocked in the synced profile.':'Unable to save to wallet. Try again.'};
  }finally{busy=false;update();if(queued&&authenticated)changed();else if(!current(w,v)&&wallet())check();}
 }
 async function logout(){
  if(busy)return;version++;authenticated=false;remote=null;acked=new Set();busy=true;update();
  try{await api('logout',{});message='Signed out · device history retained.';}
  catch{message='Sign-out could not reach server; retry when online.';}
  finally{busy=false;update();}
 }
 async function leaderboard(game='all'){
  const v=++boardVersion;board=null;boardStatus='Loading casual leaderboard…';update();
  try{const data=await api('leaderboard?game='+encodeURIComponent(game));if(v!==boardVersion)return;board=data;boardStatus='Casual rankings · client-reported wins.';}
  catch{if(v!==boardVersion)return;boardStatus='Shared leaderboard unavailable on this host.';}
  update();
 }
 return {check,login,logout,changed,leaderboard,saveAvatar,snapshot(owner){return owner!=='guest'&&authenticated&&owner.toLowerCase()===active&&wallet()===active?remote:null;},
  state(){return {authenticated:authenticated&&wallet()===active,busy,message,board,boardStatus};}};
}
root.FunfartArcadeProfile={create};
})(window);
