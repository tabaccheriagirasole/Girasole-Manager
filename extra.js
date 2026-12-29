function idb(v){return new Promise((ok,no)=>{const o=indexedDB.open('girasole',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=no;o.onsuccess=()=>{const t=o.result.transaction('k','readwrite'),s=t.objectStore('k'),r=v===undefined?s.get('S'):s.put(v,'S');t.oncomplete=()=>ok(r.result);t.onerror=no}})}
const tema=t=>{document.documentElement.dataset.t=t;localStorage.tema=t};tema(localStorage.tema||'c');
$('#tema').onclick=()=>tema(localStorage.tema=='s'?'c':'s');
$('#vb').onclick=()=>document.body.classList.remove('c');$('#vc').onclick=()=>document.body.classList.add('c');
const CATF='Tabacchi,Lotterie e giochi,Ricariche e servizi,Merci,Utenze,Affitto e condominio,Consulenze,Altro';
// P7M: estrae l'XML dalla busta firmata (DER/BER, anche a blocchi o in base64)
function p7m(u){if(u[0]!=48)u=Uint8Array.from(atob(new TextDecoder().decode(u).replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0));
 let best=[];const join=a=>{const r=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let p=0;for(const x of a){r.set(x,p);p+=x.length}return r};
 function nodo(p){const tag=u[p++];if((tag&31)==31)while(u[p++]&128);let l=u[p++],ind=l==128;if(l>128){let n=l&127;l=0;while(n--)l=l*256+u[p++]}
  let dati=[];if(tag&32){const fine=p+l;while(p<u.length&&(ind?u[p]||u[p+1]:p<fine)){const n=nodo(p);p=n.p;if(n.tag==4||n.tag==36)dati.push(n.d)}if(ind)p+=2}else{dati=[u.subarray(p,p+l)];p+=l}
  const d=tag==4||tag==36?join(dati):null;if(d&&d.length>best.length&&new TextDecoder().decode(d).includes('FatturaElettronica'))best=d;return{tag,p,d}}
 nodo(0);return best}
const tg=(n,t)=>[...n.getElementsByTagName(t)],uno=(n,t)=>n&&tg(n,t)[0],val=(n,t)=>uno(n,t)?.textContent.trim()||'';
const nome=n=>val(n,'Denominazione')||(val(n,'Nome')+' '+val(n,'Cognome')).trim();
function fattura(u){const enc=(new TextDecoder().decode(u.subarray(0,120)).match(/encoding="([^"]+)"/)||[,'utf-8'])[1];
 const x=new TextDecoder(enc).decode(u).replace(/<(\w+:)?Allegati>[\s\S]*?<\/(\w+:)?Allegati>/g,''),d=new DOMParser().parseFromString(x,'text/xml');
 const da=uno(d,'CedentePrestatore'),a=uno(d,'CessionarioCommittente');let n=0;
 for(const b of tg(d,'FatturaElettronicaBody')){const g=uno(b,'DatiGeneraliDocumento'),iva=tg(b,'DatiRiepilogo').map(r=>({al:val(r,'AliquotaIVA'),nat:val(r,'Natura'),imp:+val(r,'ImponibileImporto'),iva:+val(r,'Imposta')}));
  const f={forn:nome(da),piva:val(uno(da,'IdFiscaleIVA'),'IdCodice'),cli:nome(a),num:val(g,'Numero'),data:val(g,'Data'),tipo:val(g,'TipoDocumento'),iva,
   tot:+val(g,'ImportoTotaleDocumento')||iva.reduce((t,r)=>t+r.imp+r.iva,0),scad:val(b,'DataScadenzaPagamento'),
   righe:tg(b,'DettaglioLinee').map(r=>[val(r,'Descrizione'),val(r,'Quantita'),+val(r,'PrezzoTotale')]),xml:x.length<700000?x:''};
  if(f.num&&f.data){S.fatture[(f.piva+'_'+f.num+'_'+f.data).replace(/\W/g,'-')]=f;n++}}return n}
async function importa(nomeFile,u){const n=nomeFile.toLowerCase();if(n.endsWith('.zip')){let t=0;for(const z of Object.values((await JSZip.loadAsync(u)).files))if(!z.dir)t+=await importa(z.name,await z.async('uint8array'));return t}
 if(/metadato/.test(n))return 0;if(n.endsWith('.p7m'))return fattura(p7m(u));return n.endsWith('.xml')?fattura(u):0}
$('#ff').onchange=async e=>{let t=0,ko=[];for(const f of e.target.files)try{t+=await importa(f.name,new Uint8Array(await f.arrayBuffer()))}catch{ko.push(f.name)}save();conta();alert(t+' fatture importate'+(ko.length?'. Non lette: '+ko.join(', '):''));e.target.value=''};
const emessa=f=>S.piva&&f.piva==S.piva,segno=f=>f.tipo=='TD04'?-1:1,catf=f=>S.catf[f.piva]||'Altro';
// cerca in banca un addebito di pari importo tra 5 giorni prima e 90 dopo la fattura
function pagata(f){const d=Date.parse(f.data);return Object.values(S.files).flatMap(x=>x.mov).find(m=>Math.abs(m.v+(emessa(f)?-1:1)*f.tot*segno(f))<.005&&(Date.parse(m.data)-d)/864e5>-5&&(Date.parse(m.data)-d)/864e5<90)}
let vf=[];
function conta(){const all=Object.entries(S.fatture).sort((a,b)=>b[1].data.localeCompare(a[1].data));
 for(const [id,l,v] of [['#cm','Tutti i mesi',all.map(x=>x[1].data.slice(0,7))],['#ct','Tutte le categorie',all.map(x=>catf(x[1]))]]){const e=$(id),o=e.value;e.innerHTML=`<option value="">${l}</option>`+[...new Set(v)].map(c=>`<option>${esc(c)}</option>`).join('');e.value=o}
 vf=all.filter(([,f])=>f.data.startsWith($('#cm').value)&&(!$('#ct').value||catf(f)==$('#ct').value)&&(f.forn+f.num+f.tot+f.righe.join()).toLowerCase().includes($('#cq').value.toLowerCase()));
 const iva={};vf.forEach(([,f])=>f.iva.forEach(r=>{const k=(emessa(f)?'Vendite ':'Acquisti ')+(r.nat||r.al+'%');iva[k]??=[0,0];iva[k][0]+=r.imp*segno(f);iva[k][1]+=r.iva*segno(f)}));
 $('#lista').innerHTML=`<section><h2>Riepilogo IVA (imponibile, imposta)</h2>${tab(Object.entries(iva).map(([k,v])=>`<tr><td>${k}</td>${cel(v[0])}${cel(v[1])}</tr>`))}</section><br><section><h2>Fatture (${vf.length})</h2>${tab(vf.map(([id,f])=>`<tr><td>${f.data.split('-').reverse().join('/')}</td><td data-v="${id}">${esc(emessa(f)?f.cli:f.forn)}<br><small>n. ${esc(f.num)} ${f.scad?'· scad. '+f.scad:''}</small></td><td><button data-c="${id}">${esc(catf(f))}</button></td><td class="n">${eur(f.tot*segno(f))}</td><td>${pagata(f)?'<span class="g">importo trovato in banca</span>':''}</td></tr>`))}</section>`}
$('#cbar').oninput=e=>{if(e.target.id!='ff')conta()};
$('#piva').onclick=()=>{const p=prompt('La tua partita IVA (distingue le fatture emesse)',S.piva||'');if(p!==null){S.piva=p.trim();save();conta()}};
$('#cats').onclick=()=>{const c=prompt('Categorie separate da virgola',S.cats);if(c){S.cats=c;save()}};
$('#lista').onclick=e=>{const c=e.target.dataset.c,v=e.target.closest('[data-v]')?.dataset.v;
 if(c){const f=S.fatture[c],l=S.cats.split(','),n=prompt('Categoria per '+f.forn+':\n'+l.map((x,i)=>i+1+' '+x).join('\n'));if(l[n-1]){S.catf[f.piva]=l[n-1];save();conta()}}
 if(v){const f=S.fatture[v];$('#dlg').innerHTML=`<form method="dialog"><button>Chiudi</button> <button type="button" id="st2">Stampa / PDF</button> <button type="button" id="ox">Scarica XML</button></form><h3>${esc(f.forn)} → ${esc(f.cli)}</h3><p>${f.tipo} n. ${esc(f.num)} del ${f.data}</p>${tab(f.righe.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[1]}</td>${cel(r[2])}</tr>`))}<h3>Totale ${eur(f.tot)}</h3>`;$('#dlg').showModal();
  $('#st2').onclick=()=>{const w=open('');w.document.write('<style>td{border-bottom:1px solid #ccc;padding:4px}button{display:none}</style>'+$('#dlg').innerHTML);w.print()};
  $('#ox').onclick=()=>scarica(v+'.xml',f.xml,'text/xml')}};
function scarica(n,t,m){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()}
$('#ccsv').onclick=()=>scarica('fatture.csv','\ufeffData;Numero;Fornitore;Categoria;Totale\n'+vf.map(([,f])=>[f.data,f.num,'"'+f.forn.replace(/"/g,'""')+'"',catf(f),String(f.tot*segno(f)).replace('.',',')].join(';')).join('\n'),'text/csv');
// sincronizzazione: un documento per estratto conto e per fattura
let db,uid,pronti=0;const K=['files','fatture','meta'],meta=()=>({r:{regole:S.regole,catf:S.catf,cats:S.cats,piva:S.piva||''}}),parte=k=>k=='meta'?meta():S[k];
const col=k=>db.collection(`artifacts/girasole-manager/users/${uid}/${k}`),errore=e=>$('#st').textContent='Sincronizzazione: '+e.message;
window.cloud=()=>{if(!uid||pronti<3)return;for(const k of K){const L=parte(k);for(const [id,o] of Object.entries(L)){const j=JSON.stringify(o);if(S.sy[k+'/'+id]!==j){S.sy[k+'/'+id]=j;col(k).doc(id).set({j}).catch(errore)}}
 if(k!='meta')for(const s of Object.keys(S.sy))if(s.startsWith(k+'/')&&!(s.slice(k.length+1) in L)){delete S.sy[s];col(k).doc(s.slice(k.length+1)).delete().catch(errore)}}idb(S)};
function ascolta(k){let primo=true;col(k).onSnapshot({includeMetadataChanges:true},q=>{if(primo&&q.metadata.fromCache)return;const via=id=>{delete S.sy[k+'/'+id];if(k!='meta')delete S[k][id]};
 if(primo){const ids=q.docs.map(d=>d.id);for(const s of Object.keys(S.sy))if(s.startsWith(k+'/')&&!ids.includes(s.slice(k.length+1)))via(s.slice(k.length+1))}
 q.docChanges().forEach(c=>{const id=c.doc.id;if(c.type=='removed')return via(id);const j=c.doc.data().j;if(k=='meta')Object.assign(S,JSON.parse(j));else S[k][id]=JSON.parse(j);S.sy[k+'/'+id]=j});
 if(primo){primo=false;pronti++}idb(S);window.cloud();disegna();conta()},errore)}
(async()=>{Object.assign(S,await idb()||load('ec',{}));S.fatture??={};S.catf??={};S.cats??=CATF;S.sy??={};idb(S);disegna();conta();
 const c=window.firebaseConfig;if(!c?.apiKey){$('#login').onclick=()=>alert('Compila firebase-config.js con apiKey e appId');return}
 for(const m of ['app','auth','firestore'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=`https://www.gstatic.com/firebasejs/10.12.2/firebase-${m}-compat.js`;s.onload=ok;s.onerror=no;document.head.append(s)});
 firebase.initializeApp(c);db=firebase.firestore();const au=firebase.auth();
 au.onAuthStateChanged(u=>{if(u){if(S.uid&&S.uid!=u.uid)S.sy={};S.uid=uid=u.uid;pronti=0;K.forEach(ascolta)}else uid=null;$('#login').textContent=u?'Esci':'Accedi'});
 $('#login').onclick=()=>{if(uid)return au.signOut().then(()=>location.reload());const m=prompt('Email (lascia vuoto per accedere con Google)');if(m===null)return;
  (m?au.signInWithEmailAndPassword(m,prompt('Password')):au.signInWithPopup(new firebase.auth.GoogleAuthProvider())).catch(errore)}})();
