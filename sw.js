// Pinecone Squad — cache only this version's single-file game under our scope.
// Never intercept the ranking service, other projects, or arbitrary resources.
const revision='6a6abba1ebd1518a62040a6c399cef25b35c2f3e1bb9463cc38972f1e4eed920';
const tag='pinecone-squad:'+new URL(self.registration.scope).pathname+':';
const name=tag+revision;
const index=new URL('index.html',self.registration.scope);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const r=await fetch(index.href+'?asset='+revision.slice(0,12),{cache:'reload',credentials:'omit'});
 if(!r.ok||!r.headers.get('content-type')?.includes('text/html'))throw Error('No valid game response');
 const sum=await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer());
 const sha=Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');
 if(sha!==revision)throw Error('Waiting for matching Pages build');
 const cache=await caches.open(name);await cache.put(index.href,r);
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(tag)&&key!==name)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||req.mode!=='navigate')return;
 const target=new URL(req.url);
 if(target.origin!==index.origin||![index.pathname,new URL(self.registration.scope).pathname].includes(target.pathname))return;
 e.respondWith((async()=>{
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
   try{
     const r=await fetch(req,{signal:abort.signal,cache:'no-store'});
     if(r.ok||r.status<500&&r.status!==429&&r.status!==408)return r
   }catch{}finally{clearTimeout(timer)}
   const cached=await (await caches.open(name)).match(index.href);
   return cached||Response.error()
 })())
});
