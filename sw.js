const C='manager-9.1';
self.addEventListener('fetch',e=>{if(e.request.method!='GET'||e.request.url.includes('googleapis.com'))return;e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)))});
