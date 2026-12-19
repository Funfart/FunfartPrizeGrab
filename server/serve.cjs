'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {ethers}=require('ethers'),{createService,ethersAdapters,CHAIN}=require('./profile-service.cjs');
const base=path.resolve(__dirname,'..'),port=Number(process.env.PORT||8787),origin=process.env.ARCADE_ORIGIN||'http://localhost:'+port;
const dbPath=path.resolve(process.env.ARCADE_DB||path.join(base,'runtime-private','profiles.sqlite'));
fs.mkdirSync(path.dirname(dbPath),{recursive:true});
const provider=new ethers.providers.JsonRpcProvider(process.env.ARCADE_RPC_URL||'https://sepolia.base.org',CHAIN);
const service=createService({dbPath,origin,...ethersAdapters(ethers,provider)});
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg'};
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/arcade/'))return service.handle(req,res);
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
 let p;try{p=decodeURIComponent(new URL(req.url,origin).pathname);if(p==='/')p='/index.html';}catch{res.writeHead(400);return res.end();}
 // Only known frontend files and game/art paths; never expose database, server,
 // environment vars, QA files or node_modules on the public static root.
 if(!(p==='/index.html'||/^\/[a-z0-9-]+\.(js|css)$/.test(p)||/^\/games\/[a-z0-9-]+\.js$/.test(p)||/^\/assets\/[a-zA-Z0-9_ ./+#-]+\.(png|webp|jpg|jpeg)$/.test(p))||p.includes('..')||p.includes('\\')){res.writeHead(404);return res.end();}
 const file=path.resolve(base,'.'+p),mime=types[path.extname(file)];
 fs.stat(file,(err,st)=>{if(err||!st.isFile()||!mime||!file.startsWith(base+path.sep)){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':mime,'Content-Length':st.size,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
  if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 });
});
server.requestTimeout=30000;server.headersTimeout=15000;
server.listen(port,process.env.ARCADE_BIND||'127.0.0.1',()=>console.log('Funfart Arcade:',origin,'| profile DB:',dbPath));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>{service.close();process.exit(0);}));
