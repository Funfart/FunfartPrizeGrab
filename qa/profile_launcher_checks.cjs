const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
(async()=>{
 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'funfart-launcher-')),origin='http://127.0.0.1:'+port;
 const p=spawn(process.execPath,[path.resolve(__dirname,'../server/serve.cjs')],{env:{...process.env,PORT:String(port),ARCADE_ORIGIN:origin,ARCADE_BIND:'127.0.0.1',ARCADE_DB:path.join(dir,'test.sqlite'),ARCADE_RPC_URL:'http://127.0.0.1:9'},stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((resolve,reject)=>{let timeout=setTimeout(()=>reject(Error('Launcher did not start')),5000);p.stdout.once('data',()=>{clearTimeout(timeout);resolve();});p.once('exit',code=>{clearTimeout(timeout);reject(Error('Launcher exited '+code));});});
  const index=await fetch(origin+'/');assert.equal(index.status,200);assert.match(await index.text(),/stats-leaderboard/);
  for(const f of ['arcade-profile.js','arcade-avatar.js','arcade-avatar-ui.js','avatar.css','arcade-progression.js','assets/achievements/first.png','assets/arcade/counter-service.png','assets/arcade/cabinet-expansion.png','games/feed-glutt.js','assets/feed-glutt/player/default_player.png','assets/move-to-mint/idle1+.png'])assert.equal((await fetch(origin+'/'+f)).status,200,f);
  for(const f of ['server/profile-service.cjs','runtime-private/profiles.sqlite','node_modules/ethers/package.json','qa/ethers-fixture.js'])assert.equal((await fetch(origin+'/'+f)).status,404,f);
  console.log('PASS production launcher serves frontend and game artwork; prevents static access to server files, runtime, dependencies and QA');
 }finally{p.kill();await new Promise(r=>p.once('exit',r));fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
