const C='voce-in-onda-v4';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
const FONTS='https://fonts.googleapis.com/css2?family=Archivo:wght@500;800&family=Inter:wght@400;600&display=swap';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(async c=>{await c.addAll(CORE);try{const r=await fetch(FONTS,{mode:'no-cors'});await c.put(FONTS,r)}catch(err){}}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='voce-in-onda-state').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const put=(r,res)=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // caratteri: prima dalla cache, poi dalla rete
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>put(r,res))));return}
  if(u.origin!==location.origin)return;
  // pagina e file dell'app: rete se risponde entro 4 secondi, altrimenti la copia salvata
  const fromCache=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined));
  e.respondWith(new Promise(res=>{let done=false;
    const t=setTimeout(()=>fromCache().then(m=>{if(m&&!done){done=true;res(m)}}),4000);
    fetch(r).then(x=>{put(r,x);if(!done){done=true;clearTimeout(t);res(x)}}).catch(()=>fromCache().then(m=>{if(!done){done=true;clearTimeout(t);res(m||Response.error())}}));
  }));
});

// promemoria della sera: il testo cambia se oggi l'allenamento è già fatto
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(err){}
  e.waitUntil((async()=>{
    let st=null;try{const c=await caches.open('voce-in-onda-state');const r=await c.match('./__state');if(r)st=await r.json()}catch(err){}
    const today=new Date().toDateString(),done=st&&st.day===today&&st.done>0,sk=st?st.streak||0:0;
    const body=done?(sk>1?`Allenamento di oggi fatto: serie di ${sk} giorni. A domani!`:'Allenamento di oggi fatto. A domani!'):(sk>0?`Non perdere la serie di ${sk} ${sk>1?'giorni':'giorno'}: bastano 10 minuti.`:(d.body||'10 minuti per la tua voce? Tocca e parti con Allenati adesso.'));
    await self.registration.showNotification(d.title||'Voce in onda',{body,icon:'icon-192.png',badge:'icon-192.png',tag:'promemoria',data:{url:'./#corso'}});
  })());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c){c.navigate&&c.navigate('./#corso').catch(()=>{});return c.focus()}}return self.clients.openWindow('./#corso')}));
});
