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
const latin=u=>{let r='';for(let i=0;i<u.length;i+=32768)r+=String.fromCharCode(...u.subarray(i,i+32768));return r},byte=t=>Uint8Array.from(t,c=>c.charCodeAt(0));
// allegati di una email (.eml), anche annidata come nella PEC
function allegati(m,out=[]){const i=m.search(/\r?\n\r?\n/);if(i<0)return out;const h=m.slice(0,i).replace(/\r?\n[ \t]+/g,' '),corpo=m.slice(i).replace(/^\r?\n\r?\n/,''),riga=n=>(h.match(new RegExp('^'+n+':(.*)$','im'))||[,''])[1];
 const tipo=riga('Content-Type'),enc=riga('Content-Transfer-Encoding').trim().toLowerCase(),b=tipo.match(/boundary="?([^";]+)/i);
 if(b){for(const p of corpo.split('--'+b[1]).slice(1))if(!p.startsWith('--'))allegati(p.replace(/^\r?\n/,'').replace(/\r?\n$/,''),out);return out}
 const d=enc=='base64'?atob(corpo.replace(/\s/g,'')):enc=='quoted-printable'?corpo.replace(/=\r?\n/g,'').replace(/=([0-9A-F]{2})/gi,(_,x)=>String.fromCharCode(parseInt(x,16))):corpo;
 if(/message\/rfc822/i.test(tipo))return allegati(d,out);
 const n=((riga('Content-Disposition')+';'+tipo).match(/(?:file)?name="?([^";]+)/i)||[])[1];if(n&&/\.(xml|p7m|zip)$/i.test(n.trim()))out.push([n.trim(),byte(d)]);return out}
async function importa(nomeFile,u){const n=nomeFile.toLowerCase();if(n.endsWith('.zip')){let t=0;for(const z of Object.values((await JSZip.loadAsync(u)).files))if(!z.dir)t+=await importa(z.name,await z.async('uint8array'));return t}
 if(/metadato|_mt_\d+\.xml$/.test(n))return 0;if(n.endsWith('.eml')){let t=0;for(const a of allegati(latin(u)))t+=await importa(a[0],a[1]);return t}if(n.endsWith('.p7m'))return fattura(p7m(u));return n.endsWith('.xml')?fattura(u):0}
$('#ff').onchange=async e=>{let t=0,ko=[];for(const f of e.target.files)try{t+=await importa(f.name,new Uint8Array(await f.arrayBuffer()))}catch{ko.push(f.name)}save();conta();alert(t+' fatture importate'+(ko.length?'. Non lette: '+ko.join(', '):''));e.target.value=''};
const emessa=f=>S.piva&&f.piva==S.piva,segno=f=>f.tipo=='TD04'?-1:1,catf=f=>S.catf[f.piva]||'Altro';
// cerca in banca un addebito di pari importo tra 5 giorni prima e 90 dopo la fattura
function pagata(f){const d=Date.parse(f.data);return Object.values(S.files).flatMap(x=>x.mov).find(m=>Math.abs(m.v+(emessa(f)?-1:1)*f.tot*segno(f))<.005&&(Date.parse(m.data)-d)/864e5>-5&&(Date.parse(m.data)-d)/864e5<90)}
let vf=[];
function conta(){const all=Object.entries(S.fatture).sort((a,b)=>b[1].data.localeCompare(a[1].data));
 for(const [id,l,v] of [['#cm','Tutti i mesi',all.map(x=>x[1].data.slice(0,7))],['#ct','Tutte le categorie',all.map(x=>catf(x[1]))]]){const e=$(id),o=e.value;e.innerHTML=`<option value="">${l}</option>`+[...new Set(v)].map(c=>`<option>${esc(c)}</option>`).join('');e.value=o}
 vf=all.filter(([,f])=>f.data.startsWith($('#cm').value)&&(!$('#ct').value||catf(f)==$('#ct').value)&&(f.forn+f.num+f.tot+f.righe.join()).toLowerCase().includes($('#cq').value.toLowerCase()));
 const iva={};vf.forEach(([,f])=>f.iva.forEach(r=>{const k=(emessa(f)?'Vendite ':'Acquisti ')+(r.nat||r.al+'%');iva[k]??=[0,0];iva[k][0]+=r.imp*segno(f);iva[k][1]+=r.iva*segno(f)}));
 $('#lista').innerHTML=`<section><h2>Riepilogo IVA (imponibile, imposta)</h2>${tab(Object.entries(iva).map(([k,v])=>`<tr><td>${k}</td>${cel(v[0])}${cel(v[1])}</tr>`))}</section><br><section><h2>Fatture (${vf.length})</h2><label><input type="checkbox" id="tutte"> Seleziona tutte</label>${tab(vf.map(([id,f])=>`<tr><td><input type="checkbox" data-s="${id}" ${sel.has(id)?'checked':''}></td><td>${f.data.replace(/-/g,'/')}</td><td data-v="${id}">${esc(emessa(f)?f.cli:f.forn)}<br><small>n. ${esc(f.num)} ${f.scad?'· scad. '+f.scad:''}</small></td><td><button data-c="${id}">${esc(catf(f))}</button></td><td class="n">${eur(f.tot*segno(f))}</td><td>${pagata(f)?'<span class="g">importo trovato in banca</span>':''}</td></tr>`))}</section>`}
$('#cbar').oninput=e=>{if(e.target.id!='ff')conta()};
$('#piva').onclick=()=>{const p=prompt('La tua partita IVA (distingue le fatture emesse)',S.piva||'');if(p!==null){S.piva=p.trim();save();conta()}};
$('#cats').onclick=()=>{const c=prompt('Categorie separate da virgola',S.cats);if(c){S.cats=c;save()}};
const sel=new Set();
$('#lista').onchange=e=>{const d=e.target.dataset.s;if(e.target.id=='tutte')for(const b of document.querySelectorAll('#lista [data-s]')){b.checked=e.target.checked;b.checked?sel.add(b.dataset.s):sel.delete(b.dataset.s)}else if(d)e.target.checked?sel.add(d):sel.delete(d)};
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
 // schermata di accesso
 const d=document.createElement('dialog');d.id='acc';d.innerHTML=`<form><img src="icon-192.png" alt="" width="72"><h2>Girasole-Manager</h2><button type="button" id="gg">Accedi con Google</button><p>oppure</p><input name="email" type="email" autocomplete="username" placeholder="Email" required><input name="password" type="password" autocomplete="current-password" placeholder="Password" required><button>Accedi</button><p id="err" role="alert"></p><button type="button" id="rec">Password dimenticata?</button><button type="button" id="no">Continua senza accedere</button></form>`;document.body.append(d);
 const st=document.createElement('style');st.textContent='#acc{width:min(320px,86vw);border:0;border-radius:18px;box-shadow:0 12px 40px #0008;text-align:center}#acc::backdrop{background:#0b2f4fcc}#acc form{display:flex;flex-direction:column;align-items:stretch;gap:10px}#acc img{align-self:center}#acc h2,#acc p{margin:0}#acc button[type=submit],#acc form>button:not([type]){background:#2196d8;color:#fff;font-weight:700}#err{color:#e0533f}';document.head.append(st);
 const f=d.querySelector('form'),mostra=x=>f.querySelector('#err').textContent=x;
 const prova=p=>{mostra('Attendi…');p.then(()=>{d.close();f.reset();mostra('')}).catch(e=>mostra({'auth/invalid-credential':'Email o password non corretti.','auth/wrong-password':'Password non corretta.','auth/user-not-found':'Utente non trovato.','auth/popup-blocked':'Il browser ha bloccato la finestra di Google: consenti i popup e riprova.','auth/popup-closed-by-user':'Finestra di Google chiusa prima di terminare.','auth/unauthorized-domain':'Questo indirizzo non è tra i domini autorizzati in Firebase.','auth/network-request-failed':'Connessione assente.'}[e.code]||e.message))};
 f.onsubmit=e=>{e.preventDefault();prova(au.signInWithEmailAndPassword(f.email.value.trim(),f.password.value))};
 f.querySelector('#gg').onclick=()=>prova(au.signInWithPopup(new firebase.auth.GoogleAuthProvider()));
 f.querySelector('#rec').onclick=()=>{const m=f.email.value.trim();if(!m)return mostra('Scrivi prima la tua email.');au.sendPasswordResetEmail(m).then(()=>mostra('Se l’indirizzo è registrato, riceverai un’email.')).catch(e=>mostra(e.message))};
 f.querySelector('#no').onclick=()=>d.close();
 $('#login').onclick=()=>{if(uid)return au.signOut().then(()=>location.reload());mostra('');d.showModal()};
 const via=au.onAuthStateChanged(u=>{via();if(!u)d.showModal()});
})();
// esportazione PDF
const soldi=v=>v.toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2}),giorno=d=>d.replace(/-/g,'/');
function foglio(pdf,head,body){pdf.autoTable({head:[head],body,startY:(pdf.lastAutoTable?.finalY||20)+6,styles:{fontSize:8},headStyles:{fillColor:[11,79,138]}})}
$('#bpdf').onclick=()=>{if(!vis.length)return alert('Nessun movimento da esportare');const pdf=new jspdf.jsPDF(),t=f=>soldi(somma(vis.filter(f)));pdf.text('Girasole-Manager - Banca',14,16);
 foglio(pdf,['Entrate','Uscite','Netto','Movimenti'],[[t(m=>m.v>0),t(m=>m.v<0),t(()=>1),vis.length]]);
 foglio(pdf,['Categoria','Importo'],gruppi(vis,cat).map(([k,v])=>[k,soldi(somma(v))]));
 foglio(pdf,['Data','Descrizione','Categoria','Importo EUR'],vis.map(m=>[giorno(m.data),m.d,cat(m),soldi(m.v)]));pdf.save('banca.pdf')};
$('#fpdf').onclick=()=>{const L=vf.filter(([id])=>!sel.size||sel.has(id));if(!L.length)return alert('Nessuna fattura da esportare');const pdf=new jspdf.jsPDF();
 L.forEach(([,f],i)=>{if(i)pdf.addPage();pdf.lastAutoTable=null;pdf.setFontSize(12);pdf.text([f.forn,'P.IVA '+f.piva,'Cliente: '+f.cli,f.tipo+' n. '+f.num+' del '+giorno(f.data)],14,14);
  pdf.lastAutoTable={finalY:30};foglio(pdf,['Descrizione','Quantità','Importo'],f.righe.map(r=>[r[0],r[1],soldi(r[2])]));
  foglio(pdf,['IVA','Imponibile','Imposta'],f.iva.map(r=>[r.nat||r.al+'%',soldi(r.imp),soldi(r.iva)]));
  foglio(pdf,['Totale documento EUR','Scadenza'],[[soldi(f.tot),f.scad?giorno(f.scad):'']])});
 pdf.save(L.length==1?'fattura.pdf':'fatture_'+L.length+'.pdf')};
// frecce di ordinamento sulle colonne
const COL={'Confronto mensile':['Mese','Entrate','Uscite','Netto'],'Categorie':['Categoria','Importo'],'Principali controparti':['Controparte','Importo'],'Addebiti ricorrenti':['Addebito','Importo medio'],'Movimenti':['Data','Descrizione','Importo'],'Riepilogo IVA':['Aliquota','Imponibile','Imposta'],'Fatture':['','Data','Soggetto','Categoria','Totale','Banca']};
const chiave=td=>{const t=td?.textContent.trim()||'';if(/€$/.test(t))return +t.replace(/[^\d,-]/g,'').replace(',','.');return t.replace(/^(\d\d)\/(\d\d)\/(\d{4})/,'$3/$2/$1')};
function riordina(tb,k){const o=U.sort?.[k];if(!o)return;const h=tb.tHead.rows[0].cells[o.c];h.dataset.d=o.d;const b=tb.tBodies[0];[...b.rows].sort((a,c)=>{const x=chiave(a.cells[o.c]),y=chiave(c.cells[o.c]);return o.d*(typeof x=='number'&&typeof y=='number'?x-y:String(x).localeCompare(String(y),'it',{numeric:true}))}).forEach(r=>b.append(r))}
function frecce(){for(const sec of document.querySelectorAll('main section,#lista section')){const nome=Object.keys(COL).find(n=>sec.querySelector('h2').textContent.includes(n));
  if(nome)sec.querySelectorAll('table').forEach((tb,i)=>{if(tb.tHead)return;const k=nome+i,tr=tb.createTHead().insertRow();COL[nome].forEach((t,c)=>{const th=document.createElement('th');th.textContent=t;if(t)th.onclick=()=>{U.sort??={};U.sort[k]={c,d:U.sort[k]?.c==c?-U.sort[k].d:1};save();tb.tHead.querySelectorAll('th').forEach(x=>delete x.dataset.d);riordina(tb,k)};else th.className='no';tr.append(th)});riordina(tb,k)});
  const p=[...sec.querySelectorAll(':scope>p.g,:scope>p.r')];if(p.length>1&&!sec.querySelector('.est')){const b=document.createElement('button'),su=U.file==1;b.className='est';b.textContent='Estratti '+(su?'▲':'▼');b.title='Ordina gli estratti per data';b.onclick=()=>{U.file=su?-1:1;save();disegna()};p[0].before(b);if(su)b.after(...p.reverse())}}
 for(const b of document.querySelectorAll('[data-a]')){const [i,t]={su:['◀','Sposta il riquadro prima'],giu:['▶','Sposta il riquadro dopo'],w:['⤢','Allarga o restringi il riquadro']}[b.dataset.a];b.textContent=i;b.title=t}}
const disegna0=disegna,conta0=conta;disegna=()=>{disegna0();frecce()};conta=()=>{conta0();frecce()};
