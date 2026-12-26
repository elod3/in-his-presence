/* In His Presence, aplicația echipei. Datele vin live din live.js: people, rooms, groups, program, team, tasks, log. */
{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const de=n=>n+(n%100>0&&n%100<20||n===0?' ':' de ');                       // 5 persoane, 23 de persoane
const nr=(n,u,m)=>n==1?'1 '+u:de(n)+m;
const ro=(v,z=1)=>v==null||!isFinite(v)?'–':v.toLocaleString('ro-RO',{minimumFractionDigits:z,maximumFractionDigits:z});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const AR='<svg class="ar" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 6.500l6 6 6-6"/></svg>',CK='<i><svg viewBox="0 0 24 24"><path d="M4 12.500l5.500 5.500L20 6.500"/></svg></i>',XX='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

/* ---------- date fixe ---------- */
const PK={A:['Pachet A','Cazare, masă și taxă, 16–22 de ani'],B:['Pachet B','Cazare, masă și taxă, 23–26 de ani'],C:['Pachet C','Toată perioada, prânzul de sâmbătă, masa de Anul Nou'],D:['Pachet D','Doar Sabatul, de vineri seara până sâmbătă seara'],N:['Masa de Anul Nou','Fără alt pachet']};
const PS={A:'cazare și masă, 16–22 de ani',B:'cazare și masă, 23–26 de ani',C:'toată perioada, fără cazare',D:'doar Sabatul',N:'doar cina de revelion'};
const PL={A:'A',B:'B',C:'C',D:'D',N:'AN'};
const DM={C1F:'C1 fete',C2F:'C2 fete',C1B:'C1 băieți',C2B:'C2 băieți'};
const cap=r=>'4589'.includes(r.slice(-1))?2:3;
const RM=Object.keys(DM).flatMap(d=>[1,2,3,4,5,6,7,8,9].map(n=>d+'-'+n));
const rn=r=>r?DM[r.slice(0,3)]+', camera '+r.slice(4):'fără cameră', rs=r=>r.replace('-',' ');
const ZI=[['2026-12-30','Mi','Miercuri','30 dec'],['2026-12-31','Jo','Joi','31 dec'],['2027-01-01','Vi','Vineri','1 ian'],['2027-01-02','Sâ','Sâmbătă','2 ian'],['2027-01-03','Du','Duminică','3 ian']];
const KD={s:'Moment spiritual',a:'Activitate',m:'Masă',p:'Pauză'};
const DP={program:'Program',muzica:'Muzică',promovare:'Promovare',logistica:'Logistică',inscrieri:'Înscrieri',av:'Audio-video',decor:'Decor',food:'Food service',grupe:'Grupe mici',traducere:'Traducere',activitati:'Activități și Anul Nou'};
const ST={coord:'Responsabil',echipa:'Echipă',voluntar:'Voluntar',neclar:'De clarificat'};
const MAXG=9;

/* ---------- stare ---------- */
let db=null,ro_=false,loaded=false,sel=null,cur=null,undoF=null,fsave=null,picked=null,hi=0;
const P=new Map(),R=new Map(),G=new Map(),PR=new Map(),T=new Map(),K=new Map(),FL=new Map();let LG=[],FS={};
let S={tab:'acasa',day:0,pk:'',f:[],fo:false,q:'',so:'p',dorm:'C1F',tg:'F',tq:'',seg:'dep',tf:'rest',open:[]};
try{Object.assign(S,JSON.parse(localStorage.ihp||'{}'),{q:'',tq:''})}catch{}
const keep=()=>{try{localStorage.ihp=JSON.stringify(S)}catch{}};
const arr=m=>[...m.values()],isO=k=>S.open.includes(k);
const people=()=>arr(P).sort((a,b)=>a.n.localeCompare(b.n,'ro'));
const full=p=>p.pk!='D',bedP=p=>p.pk=='A'||p.pk=='B',mentor=p=>full(p)&&(p.a>26||!!p.ad),minor=p=>p.a!=null&&p.a<18;
const avg=l=>{const v=l.map(p=>p.a).filter(a=>a!=null);return v.length?v.reduce((s,a)=>s+a,0)/v.length:null};
const inR=r=>people().filter(p=>p.r==r),inG=g=>people().filter(p=>p.g==g).sort((a,b)=>(b.lead?1:0)-(a.lead?1:0));
const holds=r=>R.get(r)?.hold||[],free=r=>Math.max(0,cap(r)-inR(r).length-holds(r).length);
const tm=p=>arr(T).filter(t=>t.pid==p.id);

/* ---------- salvare ---------- */
const Q={};
const docOf=path=>{const [c,i]=path.split('/');return({people:P,rooms:R,groups:G,program:PR,team:T,tasks:K})[c].get(i)};
const plain=o=>{if(!o)return null;const {id,...r}=o;return JSON.parse(JSON.stringify(r))};
async function wr(path,data,how){const r=db.doc(path);
 for(let i=0;;i++)try{return await(how=='delete'?r.delete():r[how](data))}catch(e){if(e?.code!='unavailable'||i)throw e;await new Promise(f=>setTimeout(f,500+Math.random()*700))}}
function save(path,data,label,how='update',quiet){
 if(!db||ro_){toast(ro_?'Linkul ăsta e doar pentru citit.':'Nu sunt conectat, nu s-a salvat.');return Promise.resolve(false)}
 const c=docOf(path),before=how=='update'?Object.fromEntries(Object.keys(data).map(k=>[k,c?.[k]===undefined?null:JSON.parse(JSON.stringify(c[k]))])):plain(c);
 const run=async()=>{try{await wr(path,data,how);if(label)wr('log/'+uid(),{ts:Date.now(),path,how,before,label},'set').catch(()=>{});return true}
  catch(e){toast('Nu s-a salvat. Încearcă din nou.');draw();return false}};
 const q=Q[path]=(Q[path]||Promise.resolve()).then(run);
 const back=()=>how=='update'?save(path,before,label&&'Anulat: '+label,'update',1):before?save(path,before,label&&'Anulat: '+label,'set',1):save(path,null,label&&'Anulat: '+label,'delete',1);
 if(!quiet&&label)toast(label,back);
 return q;
}
const undoLog=e=>e.how=='update'?save(e.path,e.before,'Anulat: '+e.label,'update',1):e.before?save(e.path,e.before,'Anulat: '+e.label,'set',1):save(e.path,null,'Anulat: '+e.label,'delete',1);
let tt;function toast(t,f){undoF=f||null;$('toast').firstElementChild.textContent=t;$('toast').lastElementChild.hidden=!f;$('toast').classList.add('s');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('s'),f?6000:4200);
 const d=[...document.querySelectorAll('dialog[open]')].pop();(d||document.body).append($('toast'))}
async function copy(t,ok){try{await navigator.clipboard.writeText(t);toast(ok)}catch{toast('Browserul nu a lăsat copierea.')}}

/* ---------- desenare: schimb doar ce e diferit ---------- */
const kid=e=>e.nodeType==1&&(e.id||e.dataset.key)||'';
function morph(el,html){const t=document.createElement('template');t.innerHTML=html;kids(el,t.content)}
function kids(a,b){let x=a.firstChild;
 for(const n of [...b.childNodes]){const k=kid(n);
  if(k&&(!x||kid(x)!=k)){const f=[...a.childNodes].find(c=>kid(c)==k);if(!f){a.insertBefore(n,x);continue}a.insertBefore(f,x);x=f}
  if(!x){a.append(n);continue}
  const nx=x.nextSibling;
  if(x.nodeType!=n.nodeType||x.nodeName!=n.nodeName||(!k&&kid(x))){a.insertBefore(n,x);continue}
  if(x.nodeType!=1){if(x.data!=n.data)x.data=n.data}
  else if(!x.isEqualNode(n)){
   for(const t of [...x.attributes])if(!n.hasAttribute(t.name))x.removeAttribute(t.name);
   for(const t of n.attributes)if(x.getAttribute(t.name)!=t.value)x.setAttribute(t.name,t.value);
   const act=x==document.activeElement;
   if(x.nodeName=='INPUT'){if(!act&&x.value!=(n.getAttribute('value')||''))x.value=n.getAttribute('value')||''}
   else if(x.nodeName=='TEXTAREA'){if(!act&&x.value!=n.defaultValue)x.value=x.defaultValue=n.defaultValue}
   else{kids(x,n);if(x.nodeName=='SELECT'&&!act){const o=n.querySelector('option[selected]');if(o)x.value=o.value}}}
  x=nx}
 while(x){const nx=x.nextSibling;x.remove();x=nx}}
const fold=(k,head,body,c='')=>`<section class="x ${c} ${isO(k)?'on':''}" data-key="x-${esc(k)}"><button class="xh" data-a="x" data-v="${esc(k)}" aria-expanded="${isO(k)}">${head}${AR}</button><div class="xb"><div><div class="in">${body}</div></div></div></section>`;
const tick=(a,v,on,l,c='')=>`<button class="ck ${c}" role="checkbox" aria-checked="${!!on}" aria-label="${esc(l)}" data-a="${a}" data-v="${esc(v)}">${CK}</button>`;
const names=l=>`<div class="nl">${l.map(p=>`<button data-a="p" data-v="${esc(p.id)}"><span>${esc(p.n)}</span><span class="s">${p.a??''}</span></button>`).join('')}</div>`;
const pills=l=>l.length?`<div class="pp">${l.map(i=>P.get(i)).filter(Boolean).map(p=>`<button data-a="p" data-v="${esc(p.id)}">${esc(p.n)}</button>`).join('')}</div>`:'';

/* ---------- timp ---------- */
const at=(d,h)=>{const [y,m,z]=d.split('-').map(Number),[a,b]=h.split(':').map(Number);return new Date(y,m-1,z,a,b)};
const hh=h=>{const [a,b]=h.split(':');return a>=24?String(a-24).padStart(2,'0')+':'+b:h};
const prog=()=>arr(PR).sort((a,b)=>at(a.d,a.s)-at(b.d,b.s));
const dayN=d=>ZI.findIndex(z=>z[0]==d);
function nowPr(){const n=new Date(),L=prog();return{n,now:L.find(x=>at(x.d,x.s)<=n&&n<at(x.d,x.e)),next:L.find(x=>at(x.d,x.s)>n),last:L[L.length-1]}}
function hero(){
 const {n,now,next}=nowPr();if(!PR.size)return;
 const l=x=>`${ZI[dayN(x.d)]?.[2]||x.d}, ${hh(x.s)}`;
 let h;
 if(now)h=`<span class="big"><i class="live"></i>${esc(now.t)}</span><p>Acum, până la ${hh(now.e)}${now.loc?'. '+esc(now.loc):''}</p>${next?`<div class="nx"><span>${l(next)}</span><b>${esc(next.t)}</b></div>`:''}`;
 else if(next){const a=new Date(n.getFullYear(),n.getMonth(),n.getDate()),z=Math.round((at(next.d,'0:0')-a)/864e5);
  h=`<span class="big">${z>1?`Mai sunt ${z} zile`:z==1?'Începe mâine':'Urmează la '+hh(next.s)}</span><p>${z>0?'până la deschiderea înregistrării':'Acum nu e nimic în program'}</p><div class="nx"><span>${l(next)}</span><b>${esc(next.t)}</b></div>`;
  if(z>0&&next.d!=ZI[0][0])h=h.replace('până la deschiderea înregistrării','până la următorul moment')}
 else h='<span class="big">Congresul s-a încheiat</span><p>Mulțumim, echipă.</p>';
 morph($('now'),h);
}

/* ---------- acasă ---------- */
function meals(){const all=arr(P),ab=all.filter(bedP).length,c=all.filter(p=>p.pk=='C').length,ny=all.filter(p=>!bedP(p)&&p.ny).length,d0=all.filter(p=>p.pk=='D').length;
 return[['Miercuri','cina',ab],['Joi','mic dejun, prânz',ab],['Joi','cina de revelion',ab+ny],['Vineri','mic dejun, prânz, cină',ab],['Sâmbătă','mic dejun, cină',ab],['Sâmbătă','prânz',ab+c,d0?`plus ${d0} veniți doar de Sabat, dacă primesc prânz`:''],['Duminică','mic dejun',ab]]}
function acasa(){
 const all=people();if(ro_)return `<div class="fig"><button data-a="tab" data-v="oameni"><b class="big">${all.length}</b><span>înscriși</span></button><button data-a="only" data-v="full"><b class="big">${all.filter(full).length}</b><span>vin la tot congresul</span></button><button data-a="tab" data-v="camere"><b class="big">${all.filter(p=>p.r).length}</b><span>au cameră</span></button><button data-a="tab" data-v="grupe"><b class="big">${all.filter(p=>G.has(p.g)).length}</b><span>au grupă</span></button></div><div class="hd"><div><h1>Bine ai venit în echipă</h1><p>Aici găsești programul, oamenii, camerele, grupele și ce are de făcut fiecare departament. Lista e confidențială, așa că rămâne între noi.</p></div><button class="b o" data-a="tab" data-v="program">Vezi programul</button></div>`;
 const cg=all.filter(full),lam=arr(K).filter(k=>k.d=='lamurit').sort((a,b)=>a.ok-b.ok||a.o-b.o),rest=lam.filter(k=>!k.ok),vis=isO('lam')?lam:rest.slice(0,5),here=all.filter(p=>p.here).length;
 const mx=Math.max(1,...Object.keys(PK).map(k=>all.filter(p=>p.pk==k).length));
 const ag={};all.forEach(p=>{if(p.a!=null){(ag[p.a]??=[0,0])[full(p)?0:1]++}});const ks=Object.keys(ag).map(Number),a0=Math.min(...ks),a1=Math.max(...ks),am=Math.max(1,...Object.values(ag).map(v=>v[0]+v[1]));
 const rg=ks.length?Array.from({length:a1-a0+1},(_,i)=>a0+i):[];
 const yng=cg.filter(p=>p.a>=15&&p.a<=26);
 return `<div class="fig">
 <button data-a="tab" data-v="oameni"><b class="big">${all.length}</b><span>înscriși${here?', '+here+(here==1?' sosit':' sosiți'):''}</span></button>
 <button data-a="only" data-v="full"><b class="big">${cg.length}</b><span>vin la tot congresul</span></button>
 <button data-a="tab" data-v="camere"><b class="big">${all.filter(p=>p.r).length}</b><span>au pat în cămin</span></button>
 <button data-a="x" data-v="ages"><b class="big">${ro(avg(all))}</b><span>ani, vârsta medie</span></button></div>
 <div class="sy" data-key="sy"><p>${FS.bad>4?'<span class="or">Nu mai ajung la tabelul formularului. Până revine, adaugă-i din Oameni, cu „Adaugă din formular”.</span>':'Înscrierile din formular intră singure, în cel mult două minute.'}</p>${[['nor','fără cameră'],['nog','fără grupă']].map(([k,t])=>{const n=all.filter(FI[k][1]).length;return n?`<button class="b" data-a="only" data-v="${k}">${nr(n,'om','oameni')} ${t}</button>`:''}).join('')}<button class="b" data-a="csum">Copiază rezumatul</button><button class="b" data-a="cgift">Copiază lista de cadouri</button></div>
 <div class="two"><div data-key="pk"><h2>Pachete</h2>${Object.keys(PK).map(k=>{const l=all.filter(p=>p.pk==k);return fold('pk'+k,`<span class="pk"><span class="l ${k}">${PL[k]}</span><strong>${PK[k][0]} <span class="s">${PS[k]}</span></strong><em>${l.length}</em><span class="bar"><i style="width:${l.length/mx*100}%"></i></span></span>`,`<p class="s">${PK[k][1]}. Vârsta medie ${ro(avg(l))}.</p>${names(l)}<button class="t" data-a="cpk" data-v="${k}">Copiază lista</button>`)}).join('')}</div>
 <div data-key="lam"><h2>De lămurit înainte de miercuri</h2>${vis.map(k=>`<div class="lam ${k.ok?'z':''}" data-key="l-${esc(k.id)}">${tick('tok',k.id,k.ok,'Rezolvat: '+k.t)}${fold('l'+k.id,`<span>${esc(k.t)}</span>`,`<p class="m">${esc(k.x)}</p>${pills(k.pids||[])}`)}</div>`).join('')||'<p class="m">Totul e lămurit.</p>'}
 ${lam.length>5?`<button class="t" data-a="x" data-v="lam">${isO('lam')?'Arată mai puține':`Vezi toate, ${rest.length} deschise`}</button>`:''}</div></div>
 <div style="margin-top:44px">${fold('ages',`<h2>Vârste</h2>`,`<div class="two"><div><div class="ages">${rg.map(a=>{const v=ag[a]||[0,0];return `<div title="${a} ani: ${v[0]+v[1]}">${v[0]?`<i style="height:${v[0]/am*100}%"></i>`:''}${v[1]?`<i class="d" style="height:${v[1]/am*100}%"></i>`:''}</div>`}).join('')}</div><div class="agx">${rg.map(a=>`<span>${a%5==0?`<b>${a}</b>`:''}</span>`).join('')}</div><div class="key"><span><i></i>tot congresul</span><span><i></i>doar la Sabat</span></div></div>
 <div class="rows"><div><span>Toți înscrișii</span><b>${ro(avg(all))} ani</b></div><div><span>Cei de la tot congresul</span><b>${ro(avg(cg))} ani</b></div><div><span>Doar tinerii de 15–26, din congres</span><b>${ro(avg(yng))} ani</b></div><div><span>Doar la Sabat</span><b>${ro(avg(all.filter(p=>!full(p))))} ani</b></div><div><span>Minori, din toți</span><b>${all.filter(minor).length}</b></div><div><span>Fete, băieți</span><b>${all.filter(p=>p.s=='F').length}, ${all.filter(p=>p.s=='M').length}</b></div></div></div>`)}
 ${fold('meals','<h2>Câți mănâncă la fiecare masă</h2>',`<div class="rows">${meals().map(m=>`<div><span>${m[0]}, ${m[1]}${m[3]?`<span class="s" style="display:block">${m[3]}</span>`:''}</span><b>${m[2]}</b></div>`).join('')}</div><p class="s" style="padding:10px 0">Calculat din pachete. Echipa care nu s-a înscris în formular nu e numărată.</p>${all.some(p=>p.food)?'<h3>Meniu special</h3><div class="rows">'+all.filter(p=>p.food).map(p=>`<div><button data-a="p" data-v="${esc(p.id)}">${esc(p.n)}</button><span class="m">${esc(p.food)}</span></div>`).join('')+'</div>':''}`)}
 ${fold('log','<h2>Modificări recente</h2>',LG.length?`<div class="rows">${LG.map(e=>`<div data-key="g${esc(e.id)}"><span>${esc(e.label)}<span class="s" style="display:block">${esc(new Date(e.ts).toLocaleString('ro-RO',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span></span>${/^Anulat/.test(e.label)?'':`<button class="t" data-a="ul" data-v="${esc(e.id)}">Anulează</button>`}</div>`).join('')}</div>`:'<p class="m" style="padding-bottom:16px">Aici apare ce s-a schimbat și când.</p>')}</div>`;
}

/* ---------- program ---------- */
function program(){
 const z=ZI[S.day]||ZI[0],{now}=nowPr(),L=prog().filter(x=>x.d==z[0]),wk=S.day<0;
 return `<div class="hd"><div><h1>Program</h1></div><div class="ac"><button class="b" data-a="day" data-v="${wk?0:-1}" >${wk?"Pe zile":"Toate zilele"}</button>${ro_?'':'<button class="b" data-a="pnew">Adaugă un moment</button>'}</div></div>
 ${wk?'':`<div class="day">${ZI.map((d,i)=>`<button data-a="day" data-v="${i}" aria-pressed="${i==S.day}">${matchMedia('(min-width:700px)').matches?d[2]:d[1]}<span>${d[3]}</span></button>`).join('')}</div>`}
 ${wk?`<div class="wk">${ZI.map((d,i)=>`<div data-key="w${i}"><h2>${d[2]}<span>${d[3]}</span></h2>${prog().filter(x=>x.d==d[0]).map(x=>`<button class="${x.k}" data-a="go" data-k="gop" data-v="${esc(x.id)}"><span>${hh(x.s)}–${hh(x.e)}</span><b>${esc(x.t)}</b></button>`).join('')}</div>`).join('')}</div>`:L.map(x=>{return fold('r'+x.id,`<span class="h">${hh(x.s)}<span> – ${hh(x.e)}</span></span><span class="n">${x==now?'<i class="live"></i>':''}${esc(x.t)}</span><span class="r">${esc(x.resp||'')}</span>`,`${x.loc?`<p>${esc(x.loc)}</p>`:''}${x.note?`<p class="or">${esc(x.note)}</p>`:''}<p class="m">${x.resp?'Responsabil: '+esc(x.resp):'Fără responsabil încă.'}</p>
 ${x.run?.length?`<div class="run">${x.run.map(r=>`<div><span>${esc(hh(r.s))}</span><span>${esc(r.t)}</span><span class="${r.r?'m':'no'}">${esc(r.r||'fără responsabil')}</span><span>${esc(r.m)} min</span></div>`).join('')}</div>`:''}${ro_?'':`<button class="t" data-a="pe" data-v="${esc(x.id)}">Modifică</button>`}`,'pr '+x.k+(x==now?' now':''))}).join('')||'<p class="empty">Nu e nimic trecut în ziua asta.</p>'}`;
}

/* ---------- oameni ---------- */
const FI={full:['Tot congresul',full],F:['Fete',p=>p.s=='F'],M:['Băieți',p=>p.s=='M'],minor:['Minori',minor],mentor:['Peste 26, mentori',mentor],team:['Echipă și voluntari',p=>tm(p).length>0],muz:['Muzică',p=>!!p.mz],food:['Meniu special',p=>!!p.food],tr:['Traducere',p=>p.tr===true],nou:['Prima dată la RiseUp',p=>p.nou===true],gift:['Primesc cadou',p=>'ABC'.includes(p.pk)],nor:['Fără cameră',p=>bedP(p)&&!p.r],nog:['Fără grupă',p=>full(p)&&!G.has(p.g)],obs:['Au scris ceva',p=>!!(p.obs||p.note)],abs:['Nesosiți',p=>!p.here]};
const hay=p=>norm([p.n,p.f,p.p,p.tel?.replace(/\s/g,''),p.tel,p.ch,p.obs,p.note,p.mz,p.r&&rs(p.r)].join(' '));
const hit=(h,q)=>norm(q).split(/\s+/).filter(Boolean).every(w=>h.includes(w));
function flt(){const l=people().filter(p=>(!S.pk||p.pk==S.pk)&&S.f.every(f=>FI[f]?.[1](p))&&(!S.q||hit(hay(p),S.q)));
 const o={p:null,a:(a,b)=>(a.a??999)-(b.a??999),r:(a,b)=>(a.r||'zz').localeCompare(b.r||'zz'),t:(a,b)=>new Date(b.ts)-new Date(a.ts)}[S.so];return o?l.sort(o):l}
function oameni(){
 const all=arr(P),l=flt(),h=all.filter(p=>p.here).length;
 return `<div class="hd"><div><h1>Oameni</h1><p>${ro_?'Apasă pe un nume ca să vezi camera și grupa.':h?`${h==1?'A sosit':'Au sosit'} ${h} din ${all.length}.`:'Bifa din dreapta înseamnă că omul a sosit.'}</p></div><div class="ac"><button class="b" data-a="imp">Adaugă din formular</button><button class="b" data-a="np">Persoană nouă</button></div></div>
 <input id="q" type="search" placeholder="${ro_?'Caută un nume':'Nume, telefon, biserică, cameră'}" autocomplete="off" aria-label="Caută oameni" value="${esc(S.q)}">
 <div class="chips roll" style="margin-top:12px"><button class="c" data-a="pk" data-v="" aria-pressed="${!S.pk}">Toți <b>${all.length}</b></button>${Object.keys(PK).map(k=>`<button class="c" data-a="pk" data-v="${k}" aria-pressed="${S.pk==k}">${PK[k][0]} <b>${all.filter(p=>p.pk==k).length}</b></button>`).join('')}</div>
 <div class="tl"><button class="t" data-a="fo" aria-expanded="${S.fo}">${S.fo?'Ascunde filtrele':'Filtre'}${S.f.length?' ('+S.f.length+')':''}</button><select id="so" aria-label="Ordine">${[['p','După prenume'],['a','După vârstă'],['r','După cameră'],['t','Ultimii înscriși']].map(o=>`<option value="${o[0]}" ${S.so==o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>
 ${S.fo?`<div class="chips" style="margin-bottom:12px">${Object.keys(FI).filter(k=>!ro_||/^(full|F|M|team|nor|nog)$/.test(k)).map(k=>`<button class="c" data-a="f" data-v="${k}" aria-pressed="${S.f.includes(k)}">${FI[k][0]} <b>${all.filter(FI[k][1]).length}</b></button>`).join('')}</div>`:''}
 <div class="tl"><span class="m">${nr(l.length,'persoană','persoane')}${ro_?'':`, media ${ro(avg(l))} ani`}</span><span>${S.f.length||S.pk||S.q?'<button class="t" data-a="clr" style="margin-right:18px">Arată-i pe toți</button>':''}<button class="t" data-a="cl">Copiază lista</button></span></div>
 <div id="pl">${l.map(p=>`<div class="pe" data-key="p-${esc(p.id)}"><span class="l ${p.pk}">${PL[p.pk]}</span><button class="o" data-a="p" data-v="${esc(p.id)}"><b>${esc(p.n)}</b><span class="s">${ro_?PK[p.pk][0]:p.a!=null?nr(p.a,'an','ani'):'fără vârstă'}${mentor(p)?' · mentor':''}${tm(p).length?' · echipă':''}${p.ch?' · '+esc(p.ch):''}</span></button><span class="rm">${esc(rs(p.r||''))}</span>${tick('here',p.id,p.here,'A sosit: '+p.n,'rd')}</div>`).join('')||'<p class="empty">Nimeni nu se potrivește. Scoate un filtru sau caută altfel.</p>'}</div>`;
}

/* ---------- preferințe ---------- */
const WC=new Map();
/* cine e cerut: ce a scris omul în formular, potrivit cu lista de acum, deci prinde și pe cei înscriși mai târziu */
function wants(p,w){const t=p[w]||'',k=p.id+w+P.size+t;let r=WC.get(k);if(!r){const one=toks(t);r=[...new Set([...(p[w+'I']||[]),...(t?asked(t,p.id):[])])];
  if(!r.length&&one.length==1){const m=arr(P).filter(x=>x.id!=p.id&&toks(x.p).includes(one[0]));if(m.length==1)r=[m[0].id]}
  if(WC.size>900)WC.clear();WC.set(k,r)}return r.map(i=>P.get(i)).filter(Boolean)}
const want=(p,f,w)=>{const m=wants(p,w);return{m,ok:!!p[f]&&m.some(x=>x[f]==p[f])}};
const fresh=p=>FL.get(p.id)>Date.now()-1400?'fl':'';
const GP='<i class="gr" aria-hidden="true"><svg viewBox="0 0 10 16"><path d="M2 3h.01M8 3h.01M2 8h.01M8 8h.01M2 13h.01M8 13h.01"/></svg></i>';
const pref=(p,w)=>{const m=wants(p,w);return m.length?'vrea cu '+m.map(x=>x.n).join(', '):p[w]?'a scris: '+p[w]:''};
const KN={r:{w:'wr',in:p=>bedP(p),no:p=>bedP(p)&&!p.r},g:{w:'wg',in:full,no:p=>full(p)&&!G.has(p.g)}};
const kd=()=>S.tab=='grupe'?'g':'r';
const item=(p,k,x='')=>{const w=pref(p,KN[k].w),q=want(p,k,KN[k].w);return `<button class="it ${sel==p.id?'sel':''} ${fresh(p)}" data-key="b-${esc(p.id)}" data-a="bed" data-v="${esc(p.id)}">${ro_?'':GP}<span>${esc(p.n)}${w&&!ro_?`<small class="${q.ok?'te':''}">${esc(w)}${q.ok?' ✓':''}</small>`:''}</span>${x!==''?`<em>${x}</em>`:''}</button>`};
/* prietenii stau unii lângă alții în lista de așezat */
function near(l,w){const id=new Map(l.map((p,i)=>[p.id,i])),up=l.map((_,i)=>i),f=i=>up[i]==i?i:(up[i]=f(up[i]));l.forEach((p,i)=>wants(p,w).forEach(q=>{const j=id.get(q.id);if(j!=null)up[f(Math.max(f(i),f(j)))]=Math.min(f(i),f(j))}));
 const n={};l.forEach((_,i)=>n[f(i)]=(n[f(i)]||0)+1);return l.map((p,i)=>[p,f(i)]).sort((a,b)=>(n[b[1]]>1)-(n[a[1]]>1)||a[1]-b[1]).map(x=>x[0])}
/* cine din camera sau grupa asta se potrivește cu omul ridicat */
function mates(l,k){const s=P.get(sel);if(!s)return'';const w=KN[k].w,a=wants(s,w),m=l.filter(p=>p.id!=s.id&&(a.includes(p)||wants(p,w).includes(s)));return m.length?'Aici e '+m.map(p=>p.p.split(' ')[0]).join(', '):''}
function tray(k){const w=KN[k].w,all=people().filter(KN[k].no),tg=k=='r'?S.tg:'',l=near(all.filter(p=>(!tg||p.s==tg)&&(!S.tq||hit(norm(p.n+' '+(p[w]||'')+' '+(p.ch||'')),S.tq))),w);
 return `<aside class="tray" data-key="tray" data-drop="-"><div class="th"><h3>De așezat, ${l.length}</h3>${k=='r'?`<div class="tc">${[['F','Fete'],['M','Băieți'],['','Toți']].map(o=>`<button data-a="tg" data-v="${o[0]}" aria-pressed="${tg==o[0]}">${o[1]}</button>`).join('')}</div>`:''}<input id="tq" type="search" placeholder="Caută" autocomplete="off" aria-label="Caută în lista de așezat" value="${esc(S.tq||'')}"></div><div class="tl2">${l.map(p=>item(p,k,p.a??'')).join('')||`<p class="s">${all.length?'Nimeni aici. Schimbă filtrul de sus.':'Toți sunt așezați.'}</p>`}</div></aside>`}
function prefs(k){const w=KN[k].w,l=people().filter(p=>KN[k].in(p)&&p[w]),st=p=>{const q=want(p,k,w);return!q.m.length?2:q.ok?1:0},o=l.map(p=>[p,st(p)]).sort((a,b)=>a[1]-b[1]),n=i=>o.filter(x=>x[1]==i).length;
 return fold('pf'+k,`<h2>Cine cu cine vrea să fie, ${n(1)} din ${n(0)+n(1)} împreună</h2>`,`<p class="s">Luat din formular. „Împreună” înseamnă că stă cu cel puțin unul dintre cei ceruți.</p><div class="rows">${o.map(([p,s])=>`<div data-key="w-${esc(p.id)}"><button data-a="p" data-v="${esc(p.id)}">${esc(p.n)}<span class="s" style="display:block">a scris „${esc(p[w])}”${wants(p,w).length?'<br>'+wants(p,w).map(x=>`${esc(x.n)}: ${k=='r'?(bedP(x)?esc(rn(x.r)):'fără cazare'):esc(G.get(x.g)?.n||'fără grupă')}`).join('<br>'):''}</span></button><span class="${['or','te','s'][s]}">${['încă nu','împreună','negăsit în listă'][s]}</span></div>`).join('')}</div>`)}

/* ---------- camere ---------- */
function camere(){
 const all=people();
 return `<div class="hd"><div><h1>Camere</h1>${ro_?'<p>Cine în ce cameră stă.</p>':'<p>Trage omul în cameră. Sau atinge-l o dată, apoi atinge camera. Unde e cineva cerut de el, camera se luminează.</p>'}</div><div class="ac"><button class="b" data-a="foi" data-v="r">PDF sau JPG</button><button class="b" data-a="crm">Copiază lista</button></div></div>
 <div class="dorm">${Object.keys(DM).map(d=>{const r=RM.filter(x=>x.startsWith(d)),n=all.filter(p=>p.r?.startsWith(d)).length,t=r.reduce((s,x)=>s+cap(x),0);return `<button data-a="dorm" data-v="${d}" aria-pressed="${S.dorm==d}">${DM[d]}<small>${n} din ${t} paturi</small><span class="bar"><i style="width:${n/t*100}%"></i></span></button>`}).join('')}</div>
 <div class="bo ${ro_?'':'ed'}">${ro_?'':tray('r')}<div class="gd">${RM.filter(r=>r.startsWith(S.dorm)).map(r=>{const l=inR(r),h=holds(r),d=R.get(r)||{},f=free(r),o=l.length>cap(r),m=mates(l,'r');
  return `<article class="cd ${m?'mt':''} ${sel&&!f&&P.get(sel)?.r!=r?'fu':''}" data-key="c-${r}" data-drop="${r}"><header><b class="big">${r.slice(4)}</b><span class="${o?'warn':m?'or':''}">${m?esc(m):o?`${l.length} oameni la ${cap(r)} paturi`:d.blk?'rezervată':f?`${f} ${f==1?'liber':'libere'} din ${cap(r)}`:'plină'}</span></header>${d.note&&!ro_?`<p class="s">${esc(d.note)}</p>`:''}
  ${l.map(p=>item(p,'r',p.a??'')).join('')}${h.map((n,i)=>`<button class="bed k" data-a="hold" data-v="${r}|${i}"><span>${esc(n)}<small>loc ținut</small></span></button>`).join('')}${Array.from({length:f},()=>`<button class="bed f" data-a="free" data-v="${r}"><span>pat liber</span></button>`).join('')}</article>`}).join('')}</div></div>
 ${ro_?'':`<div style="margin-top:34px">${prefs('r')}</div>`}`;
}

/* ---------- grupe ---------- */
function grupe(){
 const gs=arr(G).sort((a,b)=>a.o-b.o),sm=matchMedia('(max-width:600px)').matches;
 return `<div class="hd"><div><h1>Grupe mici</h1>${ro_?'<p>Cine în ce grupă e.</p>':`<p>Trage omul în grupă. Sau atinge-l o dată, apoi atinge grupa. Încap cel mult ${MAXG}, cu tot cu mentor.</p>`}</div><div class="ac"><button class="b" data-a="gnew">Grupă nouă</button><button class="b" data-a="foi" data-v="g">PDF sau JPG</button><button class="b" data-a="cgr">Copiază tot</button></div></div>
 <div class="bo ${ro_?'':'ed'}">${ro_?'':tray('g')}<div class="gd">${gs.map(g=>{const l=inG(g.id),y=l.filter(p=>!p.lead),n=l.length,m=mates(l,'g'),op=!sm||isO('gr'+g.id),lead=l.some(p=>p.lead),cl=`class="cd ${m?'mt':''} ${sel&&n>=MAXG&&P.get(sel)?.g!=g.id?'fu':''}" data-key="g-${esc(g.id)}" data-drop="${esc(g.id)}"`,hd=`<h3>${esc(g.n)}</h3><span class="${n>MAXG?'warn':m?'or':''}">${m?esc(m):n+' din '+MAXG}</span>`;
  if(!op)return `<article ${cl}><button class="gx" data-a="x" data-v="gr${esc(g.id)}" aria-expanded="false"><header>${hd}${AR}</header><span class="s">${l.map(p=>(p.lead?'Mentor ':'')+esc(p.p.split(' ')[0])).join(', ')||'nimeni încă'}</span></button></article>`;
  return `<article ${cl}><header ${sm?`data-a="x" data-v="gr${esc(g.id)}"`:''}>${hd}</header>${y.length?`<p class="s">${avg(y)!=null?`media ${ro(avg(y))} ani, `:''}${y.filter(p=>p.s=='F').length} fete, ${y.filter(p=>p.s=='M').length} băieți${g.loc?'<br>'+esc(g.loc):''}</p>`:g.loc?`<p class="s">${esc(g.loc)}</p>`:''}
  ${lead?'':`<button class="bed f" data-lead="${esc(g.id)}" data-a="lead" data-v="${esc(g.id)}"><span>${ro_?'fără mentor încă':'pune aici mentorul'}</span></button>`}${l.map(p=>item(p,'g',p.lead?'mentor':p.a??'')).join('')}${n<MAXG&&!ro_?`<button class="bed f" data-a="gadd" data-v="${esc(g.id)}"><span>loc liber</span></button>`:''}<div class="tl" style="margin:4px 0 0"><button class="t" data-a="ge" data-v="${esc(g.id)}">Modifică</button><button class="t" data-a="cg1" data-v="${esc(g.id)}">Copiază</button></div></article>`}).join('')}</div></div>
 ${ro_?'':`<div style="margin-top:34px">${prefs('g')}</div>`}`;
}

/* ---------- echipă ---------- */
const tkH=k=>`<div class="tk ${k.ok?'z':''}" data-key="k-${esc(k.id)}">${tick('tok',k.id,k.ok,k.t)}<button class="o" data-a="te" data-v="${esc(k.id)}">${esc(k.t)}${k.who||k.due||k.sub?`<small>${[k.sub&&esc(k.sub),k.who&&esc(k.who),k.due&&`<span class="${!k.ok&&new Date(k.due+'T23:59')<new Date()?'late':''}">până ${esc(new Date(k.due+'T12:00').toLocaleDateString('ro-RO',{day:'numeric',month:'long'}))}</span>`].filter(Boolean).join(' · ')}</small>`:''}</button></div>`;
const tel=t=>t.tel||P.get(t.pid)?.tel||'';
const mbH=(t,d)=>`<div class="mb" data-key="m-${esc(t.id)}"><button class="o" data-a="me" data-v="${esc(t.id)}"><b>${esc(t.n)}</b><span class="s" style="display:block">${[d?t.roles.filter(r=>r.d==d).map(r=>esc(r.r)).join(', '):[...(t.roles||[]).map(r=>esc(DP[r.d]+': '+r.r)),t.what&&esc(t.what)].filter(Boolean).join(' · ')||'fără sarcină încă',t.q&&`<span class="or">${esc(t.q)}</span>`].filter(Boolean).join(' · ')}</span></button>${t.pid&&P.has(t.pid)?`<button class="t" data-a="p" data-v="${esc(t.pid)}">Fișa</button>`:`<span class="s">${tel(t)?esc(tel(t)):ro_?'':'nu e în formular'}</span>`}</div>`;
function echipa(){
 const tk=arr(K).filter(k=>k.d!='lamurit').sort((a,b)=>a.ok-b.ok||a.o-b.o),ts=arr(T).sort((a,b)=>a.n.localeCompare(b.n,'ro')),left=tk.filter(k=>!k.ok).length;
 const sg=[['dep','Departamente'],['vol','Voluntari'],['fac','De făcut, '+left]];let b='';
 if(S.seg=='dep')b=Object.keys(DP).map(d=>{const m=ts.filter(t=>t.roles?.some(r=>r.d==d)),k=tk.filter(x=>x.d==d),o=k.filter(x=>!x.ok).length;m.sort((x,y)=>/^(coord|mentor|respons|organ)/i.test(y.roles.find(r=>r.d==d).r)-/^(coord|mentor|respons|organ)/i.test(x.roles.find(r=>r.d==d).r));
  return fold('d'+d,`<span><h3>${DP[d]}</h3><span class="s">${esc(m.map(t=>t.n).join(', '))||'nimeni încă'}</span></span>${o?`<span class="s">${nr(o,'sarcină','sarcini')}</span>`:''}`,`${d=='inscrieri'?'<p class="or s">Nu are coordonator în document.</p>':''}${m.map(t=>mbH(t,d)).join('')}${k.length?'<h4>De făcut</h4>'+k.map(tkH).join(''):''}<button class="t" data-a="tn" data-v="${d}">Adaugă o sarcină</button>`,'dp')}).join('');
 if(S.seg=='vol')b=['echipa','voluntar','neclar','coord'].map(s=>{const m=ts.filter(t=>t.st==s);return m.length?`<h2 style="margin:26px 0 8px">${{echipa:'Echipă',voluntar:'Voluntari',neclar:'De clarificat',coord:'Alți responsabili din document'}[s]}, ${m.length}</h2>${m.map(t=>mbH(t)).join('')}`:''}).join('')+'<button class="b" style="margin-top:20px" data-a="mn">Adaugă un om</button>';
 if(S.seg=='fac'){const l=tk.filter(k=>S.tf=='all'||!k.ok&&(S.tf!='nob'||!k.who));b=`<div class="chips" style="margin:4px 0 8px">${[['rest','Rămase'],['nob','Fără responsabil'],['all','Toate']].map(o=>`<button class="c" data-a="tf" data-v="${o[0]}" aria-pressed="${S.tf==o[0]}">${o[1]}</button>`).join('')}</div>${Object.keys(DP).map(d=>{const k=l.filter(x=>x.d==d);return k.length?`<h3 style="margin:24px 0 6px">${DP[d]}</h3>${k.map(tkH).join('')}`:''}).join('')||'<p class="empty">Nimic aici.</p>'}<button class="b" style="margin-top:20px" data-a="tn" data-v="program">Adaugă o sarcină</button>`}
 return `<div class="hd"><div><h1>Echipă</h1></div><div class="chips">${sg.map(s=>`<button class="c" data-a="seg" data-v="${s[0]}" aria-pressed="${S.seg==s[0]}">${s[1]}</button>`).join('')}</div></div>${b}`;
}

/* ---------- fișa persoanei ---------- */
const wa=t=>{let d=t.replace(/[^\d+]/g,'');return d[0]=='+'?d.slice(1):d[0]=='0'?'4'+d:d};
function sheet(){
 const p=P.get(cur);if(!p){$('sh').open&&$('sh').close();return}
 const qr=want(p,'r','wrI'),qg=want(p,'g','wgI'),t=tm(p);
 const li=(q,f)=>q.m.map(x=>`<span class="${x[f]&&x[f]==p[f]?'te':'or'}">${esc(x.n)}, ${x[f]&&x[f]==p[f]?'împreună':f=='r'?esc(rn(x.r)):esc(G.get(x.g)?.n||'fără grupă')}</span>`).join('<br>');
 const kv=[['Pachet',PK[p.pk]?.[0]],['Biserica',p.ch],['Email',p.em],['În echipă',t.map(x=>x.n+(x.roles?.length?', '+x.roles.map(r=>DP[r.d]+': '+r.r).join('; '):', '+ST[x.st].toLowerCase())).join(' / ')],['A scris',p.obs],['Muzică',p.mz=='da'?'cântă, instrumentul nu e trecut':p.mz],['Meniu',p.food],['Traducere',p.tr===true?'are nevoie':''],['La RiseUp',p.nou===true?'prima dată':p.nou===false?'a mai fost':''],['Anul Nou',p.pk=='C'?(p.ny?'vine la cina de revelion':'cina de revelion, de confirmat'):'']].filter(k=>k[1]);
 if(ro_)return morph($('shb'),`<div class="dh"><h2>${esc(p.n)}</h2><button class="cl" data-a="close" aria-label="Închide">${XX}</button></div><dl class="kv">${[['Pachet',PK[p.pk][0]],['Camera',bedP(p)?rn(p.r):'fără cazare'],['Grupa',full(p)?G.get(p.g)?.n||'fără grupă':'doar de Sabat'],['În echipă',t.map(x=>x.roles?.length?x.roles.map(r=>DP[r.d]+': '+r.r).join('; '):ST[x.st]).join(' / ')]].filter(x=>x[1]).map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>`);
 morph($('shb'),`<div class="dh"><div><h2>${esc(p.n)}</h2><p class="m">${[p.a!=null&&nr(p.a,'an','ani'),mentor(p)&&'mentor',minor(p)&&'minor'].filter(Boolean).join(', ')}</p></div><button class="cl" data-a="close" aria-label="Închide">${XX}</button></div>
 ${p.tel?`<p style="font-size:20px;margin-bottom:10px">${esc(p.tel)}</p><div class="ac"><a class="b" href="tel:${esc(p.tel.replace(/\s/g,''))}">Sună</a><a class="b" href="https://wa.me/${esc(wa(p.tel))}" target="_blank" rel="noopener">WhatsApp</a><button class="b" data-a="ctel">Copiază</button></div>`:''}
 <div style="margin-top:16px"><div class="sw"><span>A sosit</span>${tick('here',p.id,p.here,'A sosit')}</div><div class="sw"><span>A primit kitul și brățara</span>${tick('kit',p.id,p.kit,'A primit kitul')}</div></div>
 <div class="fs" style="padding:14px 0;border-top:1px solid var(--line)"><label class="fd f2">Camera<select id="s-r">${`<option value="" ${p.r?'':'selected'}>Fără cameră</option>`+Object.keys(DM).map(d=>`<optgroup label="${DM[d]}">${RM.filter(r=>r.startsWith(d)).map(r=>{const f=free(r);return `<option value="${r}" ${p.r==r?'selected':''} ${f||p.r==r?'':'disabled'}>${DM[d]}, camera ${r.slice(4)}${p.r==r?'':f?`, ${f} ${f==1?'loc':'locuri'}`:', plină'}</option>`}).join('')}</optgroup>`).join('')}</select></label>
 <label class="fd ${p.g?'':'f2'}">Grupa mică<select id="s-g"><option value="" ${p.g?'':'selected'}>Fără grupă</option>${arr(G).sort((a,b)=>a.o-b.o).map(g=>{const n=inG(g.id).length;return `<option value="${esc(g.id)}" ${p.g==g.id?'selected':''} ${n<MAXG||p.g==g.id?'':'disabled'}>${esc(g.n)}${p.g==g.id?'':`, ${n} din ${MAXG}`}</option>`}).join('')}</select></label>${p.g?`<div class="sw" style="border:0;align-self:end;min-height:46px"><span>Mentor</span>${tick('ld',p.id,p.lead,'E mentorul grupei')}</div>`:''}</div>
 ${p.wr||p.wg?`<dl class="kv">${p.wr?`<dt>Cameră cu</dt><dd>„${esc(p.wr)}”${qr.m.length?`<br>${li(qr,'r')}`:''}</dd>`:''}${p.wg?`<dt>Grupă cu</dt><dd>„${esc(p.wg)}”${qg.m.length?`<br>${li(qg,'g')}`:''}</dd>`:''}</dl>`:''}
 <dl class="kv">${kv.map(k=>`<dt>${k[0]}</dt><dd>${esc(k[1])}</dd>`).join('')}</dl>
 <label class="fd" style="border-top:1px solid var(--line);padding-top:14px">Notițele echipei<textarea id="s-n" data-pid="${esc(p.id)}">${esc(p.note)}</textarea></label>
 <button class="t" style="margin-top:8px" data-a="ed" data-v="${esc(p.id)}">Modifică datele</button>`);
}
const openP=id=>{cur=id;sheet();for(const d of ['sr','pick'])if($(d).open)$(d).close();if(!$('sh').open){$('sh').showModal();$('sh').scrollTop=0}};

/* ---------- mutări ---------- */
function setR(id,r,note){const p=P.get(id);if(!p||p.r==r)return;
 const bad=r&&(r[2]=='F')!=(p.s=='F')&&!(r.startsWith('C2B')&&inR(r).some(x=>x.s!=p.s));
 save('people/'+id,{r},`${p.n}: ${rn(r)}${bad?'. Atenție, căminul e la '+(r[2]=='F'?'fete':'băieți'):''}`)}
function toR(id,r){if(!free(r)){toast('Camera e plină. Alege un pat liber sau schimbă doi oameni între ei.');return false}setR(id,r);return true}
function setG(id,g,lead=false){const p=P.get(id);if(!p||p.g==g&&!!p.lead==lead)return;
 if(g&&p.g!=g&&inG(g).length>=MAXG){toast(`${G.get(g).n} are deja ${MAXG} oameni.`);return}
 if(lead)inG(g).filter(x=>x.lead&&x.id!=id).forEach(x=>save('people/'+x.id,{lead:false},'','update',1));
 save('people/'+id,{g,lead},`${p.n}: ${g?G.get(g).n+(lead?', mentor':''):'fără grupă'}`)}
function swap(a,b){const x=P.get(a),y=P.get(b),k=S.tab=='grupe'?'g':'r';if(!x||!y)return;
 if(x[k]==y[k])return toast('Sunt deja împreună.');
 if(k=='r'&&!x.r&&free(y.r))return toR(a,y.r); if(k=='g'&&!x.g&&inG(y.g).length<MAXG)return setG(a,y.g);
 const pa={[k]:y[k]||''},pb={[k]:x[k]||''};if(k=='g'){pa.lead=!!y.lead;pb.lead=!!x.lead}
 save('people/'+a,pa,`${x.n} în locul lui ${y.n}`,'update',1);save('people/'+b,pb,`${y.n} în locul lui ${x.n}`,'update',1);
 const ra=Object.fromEntries(Object.keys(pa).map(q=>[q,x[q]])),rb=Object.fromEntries(Object.keys(pb).map(q=>[q,y[q]]));
 toast(`${x.n} și ${y.n} au schimbat locurile`,()=>{save('people/'+a,ra,'Anulat: schimb','update',1);save('people/'+b,rb,'Anulat: schimb','update',1)})}
const bar=()=>{const p=P.get(sel);if(p)$('toast').classList.remove('s');$('mv').classList.toggle('s',!!p);if(!p)return;const w=pref(p,KN[kd()].w);$('mv').firstElementChild.innerHTML=`<b>${esc(p.n)}</b>${w?`<small>${esc(w)}</small>`:'<small>nu a cerut pe nimeni</small>'}`};
const pickUp=id=>{sel=sel==id?null:id;bar();draw()};
const drop=()=>{sel=null;$('mv').classList.remove('s')};

/* ---------- ferestre: formular, alegere, căutare ---------- */
function form(title,fields,vals,onSave,onDel,delT='Șterge'){
 fsave={fields,onSave,onDel};
 $('fmb').innerHTML=`<div class="dh"><h2>${esc(title)}</h2><button class="cl" data-a="close" aria-label="Închide">${XX}</button></div><form class="fs" id="ff">${fields.map(f=>{const v=vals[f.k]??'',i='f-'+f.k,w=f.half?'':'f2';
 return `<label class="fd ${w}">${esc(f.l)}${f.t=='textarea'?`<textarea id="${i}" rows="${f.rows||3}">${esc(v)}</textarea>`:f.t=='select'?`<select id="${i}">${f.o.map(o=>`<option value="${esc(o[0])}" ${String(o[0])==String(v)?'selected':''}>${esc(o[1])}</option>`).join('')}</select>`:`<input id="${i}" type="${f.t||'text'}" value="${esc(v)}" ${f.req?'required':''} autocomplete="off">`}${f.h?`<span class="s">${esc(f.h)}</span>`:''}</label>`}).join('')}<div class="f2 ac" style="margin-top:6px"><button class="b o">Salvează</button>${onDel?`<button type="button" class="b" data-a="fdel">${esc(delT)}</button>`:''}</div></form>`;
 $('fm').showModal();
}
function pick(title,first,onP,extra){picked={first,onP,extra};
 $('pickb').innerHTML=`<div class="dh"><h2>${esc(title)}</h2><button class="cl" data-a="close" aria-label="Închide">${XX}</button></div><input id="pq" type="search" placeholder="Caută un nume" autocomplete="off" aria-label="Caută un nume"><div class="res" id="pres"></div>`;pickL();$('pick').showModal();$('pq').focus()}
function pickL(){const q=$('pq').value,l=(q?people().filter(p=>hit(hay(p),q)):picked.first).slice(0,40);
 $('pres').innerHTML=(q&&picked.extra?`<button data-a="px"><span>${esc(picked.extra.l)} „${esc(q)}”</span></button>`:'')+(l.length?l.map(p=>`<button data-a="pp" data-v="${esc(p.id)}"><span>${esc(p.n)}<small>${p.a??'fără vârstă'}${p.a!=null?' ani':''}, ${esc(rs(p.r)||'fără cameră')}${p.g?', '+esc(G.get(p.g)?.n||''):''}</small></span></button>`).join(''):`<p class="m" style="padding:14px 8px">${q?'Nu găsesc pe nimeni cu numele ăsta.':'Scrie un nume în căsuță.'}</p>`)}
function results(q){
 if(!norm(q).trim())return[];const o=[];const add=(h,l)=>l.length&&o.push([h,l]);
 add('Oameni',people().filter(p=>hit(hay(p),q)).sort((a,b)=>(norm(b.n).startsWith(norm(q))?1:0)-(norm(a.n).startsWith(norm(q))?1:0)).slice(0,8).map(p=>[p.n,[PK[p.pk][0],p.r&&rn(p.r),G.get(p.g)?.n].filter(Boolean).join(' · '),'p',p.id]));
 add('Camere',RM.filter(r=>hit(norm(rs(r)+' '+rn(r)+' '+r[0]+r[1]+' '+r[2]+r[4]),q)).slice(0,6).map(r=>[rn(r),inR(r).map(p=>p.n).join(', ')||'liberă','gor',r]));
 add('Grupe',arr(G).filter(g=>hit(norm(g.n+' '+g.loc),q)).map(g=>[g.n,inG(g.id).map(p=>p.p).join(', '),'gog',g.id]).slice(0,4));
 add('Program',prog().filter(x=>hit(norm([x.t,x.resp,x.loc,ZI[dayN(x.d)]?.[2],...(x.run||[]).flatMap(r=>[r.t,r.r])].join(' ')),q)).slice(0,8).map(x=>{const r=(x.run||[]).find(r=>hit(norm(r.t+' '+r.r),q));return[x.t+(r?': '+r.t:''),`${ZI[dayN(x.d)]?.[2]}, ${hh(r?r.s:x.s)}${(r?r.r:x.resp)?' · '+(r?r.r:x.resp):''}`,'gop',x.id]}));
 {add('Echipă',arr(T).filter(t=>hit(norm([t.n,t.what,...(t.roles||[]).flatMap(r=>[DP[r.d],r.r])].join(' ')),q)).slice(0,6).map(t=>[t.n,(t.roles||[]).map(r=>DP[r.d]+': '+r.r).join(' · ')||ST[t.st],'me',t.id]));
 add('Sarcini',arr(K).filter(k=>hit(norm([k.t,k.x,k.who,k.sub].join(' ')),q)).slice(0,6).map(k=>[k.t,k.d=='lamurit'?'De lămurit':DP[k.d]+(k.who?' · '+k.who:''),k.d=='lamurit'?'gol':'te',k.id]))}
 return o}
function search(){const q=$('sq').value,l=results(q);hi=0;$('sres').innerHTML=l.map(([h,r])=>`<h3>${h}</h3>${r.map(x=>`<button data-a="go" data-k="${x[2]}" data-v="${esc(x[3])}"><span>${esc(x[0])}<small>${esc(x[1])}</small></span></button>`).join('')}`).join('')||`<p class="m" style="padding:16px 2px 0">${q?'Nu am găsit nimic.':'Încearcă „Oana”, „c2b 7”, „artificii” sau „The Four”.'}</p>`;mark()}
const mark=()=>[...$('sres').querySelectorAll('button')].forEach((b,i)=>{b.classList.toggle('hi',i==hi);if(i==hi)b.scrollIntoView({block:'nearest'})});

/* rânduri copiate din Google Sheets */
function tsv(t,sep='\t'){const o=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h=='"'){if(t[i+1]=='"'){c+='"';i++}else q=false}else c+=h}else if(h=='"'&&!c)q=true;else if(h==sep){r.push(c);c=''}else if(h=='\n'){r.push(c);o.push(r);r=[];c=''}else if(h!='\r')c+=h}r.push(c);if(r.some(x=>x))o.push(r);return o}
const toks=s=>norm(s).replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean),dig=t=>(t||'').replace(/\D/g,'').slice(-9);
const when=t=>{const m=/(\d+)\/(\d+)\/(\d+)\D+(\d+):(\d+):?(\d+)?/.exec(t||'');return m?Date.UTC(+m[3],m[1]-1,+m[2],+m[4],+m[5],+(m[6]||0)):0};
const FF='iosif andrei david daniel alexandru stefan gabriel cristian mihai ionut vlad radu darius denis eduard emanuel samuel robert razvan marius paul petru ioan iustin rares tudor florin adrian sebastian raul patrick luca mihnea toma horia andres matei filip marc irinel abel iacob bogdan flavius ciprian claudiu dorin ovidiu petrica beniamin timotei natanael ruben eric edgar lucian nicolae george alex albert arthur erik patric dan vasile octavian razvan',FE='denisa andreea lidia maria ana elena ioana alexandra gabriela cristina diana roxana miruna bianca larisa teodora sara rebeca estera debora daria iulia raluca carmen beatrice ingrid iris miriam rachel naomi ruth simona alina oana paula claudia timeea adelina ema delia anca eunice ionela valeria andrada raluca adela ramona larisa magdalena mihaela nicoleta alice agnes carla patricia lavinia loredana florina cosmina ligia emanuela rut ester anais iasmina irina tabita sorina';
function firsts(){const m=new Map();for(const n of FF.split(' '))m.set(n,'M');for(const n of FE.split(' '))m.set(n,'F');for(const p of P.values())for(const n of toks(p.p))m.set(n,p.s);return m}
/* unul și același om: același nume, iar la nume scris mai scurt și același telefon sau email */
function same(p,n,tel,em){const a=toks(p.n),b=toks(n),sub=(x,y)=>x.length&&x.every(z=>y.includes(z));if(sub(a,b)&&sub(b,a))return true;return(sub(a,b)||sub(b,a))&&(Math.min(a.length,b.length)>1||!!tel&&dig(p.tel)==tel||!!em&&norm(p.em)==em)}
const hsh=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)+s.length};
const telF=t=>{let d=(t||'').replace(/[^\d+]/g,'');if(d.startsWith('+40'))d='0'+d.slice(3);if(/^7\d{8}$/.test(d))d='0'+d;return/^0\d{9}$/.test(d)?d.replace(/(\d{4})(\d{3})(\d{3})/,'$1 $2 $3'):(t||'').trim()};
function person(r,F){const w=r[1].trim().split(/\s+/),x=r[8]||'',kn=z=>toks(z).some(t=>F.has(t));
 const pk=/^Pachet A/.test(x)?'A':/^Pachet B/.test(x)?'B':/85 RON|GRATUIT/i.test(x)?'D':/^Pachet C/.test(x)?'C':/^Pachet D/.test(x)?'D':/Anul Nou/.test(x)?'N':'';
 const rev=w.length>1&&kn(w[0])&&!kn(w[w.length-1]),up=z=>z.replace(/(^|[\s-])(\p{Ll})/gu,(m,b,c)=>b+c.toUpperCase());
 const p=up(w.length<2?w[0]:rev?w.slice(0,-1).join(' '):w.slice(1).join(' ')),f=up(w.length<2?'':rev?w[w.length-1]:w[0]);
 const g=toks(p).map(t=>F.get(t)).find(Boolean),a=parseInt((r[4]||'').trim()),fin=(r[10]||'').trim(),nt=[];
 if(!g)nt.push('De verificat: fată sau băiat.');if(!pk)nt.push('Pachetul nu se înțelege din formular: '+x);
 return{n:(p+' '+f).trim(),p,f,s:g||(/a$/i.test(toks(p)[0]||'')?'F':'M'),a:isFinite(a)?a:null,tel:telF(r[3]),em:(r[2]||'').trim(),ch:(r[6]||'').trim(),pk:pk||'D',due:{A:540,B:600,C:160,N:60,D:/85 RON/.test(x)?85:0}[pk]||0,nou:r[5]=='Da'?true:r[5]=='Nu'?false:null,wr:(r[7]||'').trim(),wg:(r[9]||'').trim(),fin:/^(nu|-|)$/i.test(fin)?'':fin,mz:(r[18]||'').trim().replace(/^[-$]$/,'')||(r[11]=='Da'?'da':''),tr:r[16]=='Da'?true:r[16]=='Nu'?false:null,ny:/^[ABN]$/.test(pk)||/masa de Anul Nou/i.test(x)||r[15]=='Da'?true:pk=='C'?null:false,obs:(r[14]||'').trim(),src:(r[12]||'').trim(),ts:r[0],food:'',r:'',g:'',lead:false,here:false,kit:false,paid:0,note:nt.join(' '),wrI:[],wgI:[]}}
/* cine a cerut pe cine, după nume */
const asked=(t,me)=>{const w=toks(t);return arr(P).filter(p=>p.id!=me&&toks(p.f).length&&toks(p.f).every(z=>w.includes(z))&&toks(p.p).some(z=>w.includes(z))).map(p=>p.id)};
const isRow=r=>r.length>8&&r[1]?.trim()&&when(r[0]);
function parse(t){const F=firsts();return tsv(t).filter(isRow).map(r=>{const d=clean(person(r,F));return{dup:arr(P).some(p=>same(p,r[1],dig(r[3]),norm(r[2]).trim())),d}})}
const clean=({due,fin,paid,...d})=>d;
const newId=d=>(norm(d.n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'om')+'-'+(d.tel||d.em?hsh(dig(d.tel)+d.em).slice(0,5):uid().slice(-4));

let imp=[];
function impL(){imp=parse($('it').value);const n=imp.filter(x=>!x.dup);$('ir').innerHTML=$('it').value?`<p style="margin:12px 0 6px">${nr(n.length,'om nou','oameni noi')}, ${imp.length-n.length} deja în listă.</p>${n.map(x=>{const i=imp.indexOf(x);return `<div class="sw"><span>${esc(x.d.n)}<span class="s" style="display:block">${x.d.a??'?'} ani, ${PK[x.d.pk][0]}</span></span><select data-i="${i}" style="width:auto" aria-label="Fată sau băiat"><option value="F" ${x.d.s=='F'?'selected':''}>fată</option><option value="M" ${x.d.s=='M'?'selected':''}>băiat</option></select></div>`}).join('')}${n.length?'<button class="b o" data-a="impok" style="margin-top:14px">Adaugă-i în listă</button>':''}`:''}

/* ---------- formulare pe tipuri ---------- */
const yes=[['','Nu știm'],['1','Da'],['0','Nu']],b2=v=>v===true?'1':v===false?'0':'',b3=v=>v===''?null:v=='1';
function editP(p){const nw=!p;p=p||{pk:'A',s:'F'};
 form(nw?'Persoană nouă':'Datele persoanei',[{k:'p',l:'Prenume',half:1,req:1},{k:'f',l:'Nume',half:1},{k:'a',l:'Vârsta',t:'number',half:1},{k:'s',l:'Fată sau băiat',t:'select',o:[['F','Fată'],['M','Băiat']],half:1},{k:'tel',l:'Telefon',t:'tel',half:1},{k:'em',l:'Email',half:1},{k:'pk',l:'Pachet',t:'select',o:Object.keys(PK).map(k=>[k,PK[k][0]]),half:1},{k:'ch',l:'Biserica, orașul',half:1},{k:'mz',l:'Instrument sau voce',half:1},{k:'food',l:'Meniu special',half:1},{k:'tr',l:'Are nevoie de traducere',t:'select',o:yes,half:1},{k:'ny',l:'Vine la cina de revelion',t:'select',o:yes,half:1},{k:'wr',l:'Vrea în cameră cu'},{k:'wg',l:'Vrea în grupă cu'},{k:'obs',l:'A scris în formular',t:'textarea'}],{...p,tr:b2(p.tr),ny:b2(p.ny)},
 v=>{const d={...v,n:(v.p+' '+v.f).trim(),a:v.a===''?null:+v.a,tr:b3(v.tr),ny:b3(v.ny)};
  if(nw){const id=(norm(d.n).replace(/[^a-z0-9]+/g,'-')||'om')+'-'+uid().slice(-4);save('people/'+id,{nou:null,src:'',ts:new Date().toLocaleString('en-US',{hour12:false}).replace(',',''),r:'',g:'',lead:false,here:false,kit:false,note:'',wrI:[],wgI:[],...d},`${d.n} e în listă`,'set')}
  else save('people/'+p.id,d,`${d.n}: date modificate`)},
 nw?null:()=>{$('sh').close();save('people/'+p.id,null,`${p.n} a fost ${p.s=='F'?'scoasă':'scos'} din listă`,'delete')},'Scoate din listă')}
const runT=r=>(r||[]).map(x=>[x.s,x.m,x.t,x.r].join(' | ')).join('\n'),tRun=t=>t.split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(l=>l[0]).map(l=>({s:l[0],m:+l[1]||0,t:l[2]||'',r:l[3]||''}));
function editPr(x){const nw=!x;x=x||{d:ZI[Math.max(0,S.day)][0],s:'10:00',e:'11:00',k:'a',t:'',run:[]};
 form(nw?'Moment nou':'Modifică momentul',[{k:'t',l:'Ce e în program',req:1},{k:'d',l:'Ziua',t:'select',o:ZI.map(z=>[z[0],z[2]]),half:1},{k:'k',l:'Fel',t:'select',o:Object.entries(KD),half:1},{k:'s',l:'De la',half:1,req:1},{k:'e',l:'Până la',half:1,req:1,h:'După miezul nopții scrie 24:15'},{k:'resp',l:'Responsabil',half:1},{k:'loc',l:'Locul',half:1},{k:'note',l:'Notiță'},{k:'run',l:'Desfășurător, câte un rând pe moment',t:'textarea',rows:7,h:'Ora | minute | ce se întâmplă | cine'}],{...x,run:runT(x.run)},
 v=>{const ok=h=>/^\d{1,2}:\d\d$/.test(h);if(!ok(v.s)||!ok(v.e)){toast('Scrie orele ca 9:30.');return false}const d={...v,s:v.s.padStart(5,'0'),e:v.e.padStart(5,'0'),run:tRun(v.run)};save('program/'+(nw?'x'+uid():x.id),d,`Program: ${d.t}`,nw?'set':'update')},nw?null:()=>save('program/'+x.id,null,`Scos din program: ${x.t}`,'delete'),'Scoate din program')}
function editK(k,d){const nw=!k;k=k||{d,t:'',who:'',due:''};
 form(nw?'Sarcină nouă':'Sarcina',[{k:'t',l:'Ce e de făcut',t:'textarea'},{k:'who',l:'Cine se ocupă',half:1},{k:'due',l:'Termen',t:'date',half:1},{k:'d',l:'Departament',t:'select',o:Object.entries(DP)}],k,v=>{if(!v.t.trim())return false;save('tasks/'+(nw?'t'+uid():k.id),nw?{sub:'',ok:false,o:Date.now(),x:'',pids:[],...v}:v,`Sarcină: ${v.t.slice(0,60)}`,nw?'set':'update')},nw?null:()=>save('tasks/'+k.id,null,`Sarcină ștearsă: ${k.t.slice(0,60)}`,'delete'))}
function editM(m){const nw=!m;m=m||{n:'',st:'voluntar',roles:[],pid:'',tel:'',what:'',q:''};const rl=[...(m.roles||[]),{d:'',r:''}].slice(0,4),dv=[['','fără'],...Object.entries(DP)];
 form(nw?'Om nou în echipă':m.n,[{k:'n',l:'Nume',half:1,req:1},{k:'st',l:'Statut',t:'select',o:Object.entries(ST),half:1},{k:'pid',l:'Înscrierea din formular',t:'select',o:[['','Nu e înscris'],...people().map(p=>[p.id,p.n])]},{k:'tel',l:'Telefon, dacă nu e înscris',t:'tel',half:1},{k:'what',l:'Ce face în congres',half:1},...rl.flatMap((r,i)=>[{k:'d'+i,l:'Departament',t:'select',o:dv,half:1},{k:'r'+i,l:'Rol',half:1}]),{k:'q',l:'De clarificat'}],{...m,...Object.fromEntries(rl.flatMap((r,i)=>[['d'+i,r.d],['r'+i,r.r]]))},
 v=>{const d={n:v.n,st:v.st,pid:v.pid,tel:v.tel,what:v.what,q:v.q,roles:rl.map((_,i)=>({d:v['d'+i],r:v['r'+i]||'Voluntar'})).filter(r=>r.d)};save('team/'+(nw?'m'+uid():m.id),d,`Echipă: ${d.n}`,nw?'set':'update')},nw?null:()=>save('team/'+m.id,null,`Scos din echipă: ${m.n}`,'delete'),'Scoate din echipă')}

/* ---------- liste de copiat ---------- */
const gT=g=>{const l=inG(g.id);return[g.n+(g.loc?', '+g.loc:''),...l.map(p=>(p.lead?'Mentor: ':'- ')+p.n)].join('\n')};
const rT=()=>Object.keys(DM).map(d=>DM[d]+'\n'+RM.filter(r=>r.startsWith(d)&&(inR(r).length||holds(r).length)).map(r=>`Camera ${r.slice(4)}: ${[...inR(r).map(p=>p.n),...holds(r).map(h=>h+' (loc ținut)')].join(', ')}`).join('\n')).join('\n\n');

const gift=p=>'ABC'.includes(p.pk);
const giftT=()=>{const l=people().filter(gift),b=(t,s)=>{const x=l.filter(p=>p.s==s);return `${t}, ${x.length}\n`+x.map((p,i)=>`${i+1}. ${p.n}`).join('\n')};return `Cadouri, ${nr(l.length,'om','oameni')}\n\n${b('Fete','F')}\n\n${b('Băieți','M')}`};
function sumT(){const a=arr(P),c=a.filter(full),b=a.filter(bedP),x=a.filter(p=>!bedP(p)&&p.ny===true).length,u=a.filter(p=>p.pk=='C'&&p.ny==null).length;
 return `In His Presence, 30 decembrie – 3 ianuarie, Liceul Integritas\n\nSuntem ${a.length} înscriși până acum.\n${c.length} vin la tot congresul și ${a.length-c.length} doar de Sabat.\n${b.length} dorm în cămin, ${b.filter(p=>p.s=='F').length} fete și ${b.filter(p=>p.s=='M').length} băieți.\nVârsta medie e ${ro(avg(a))} ani, iar la cei din tot congresul ${ro(avg(c))}.\nLa cina de revelion mâncăm ${b.length+x}: ${b.length} cu masa în pachet și ${x} în plus.${u?` Încă ${u} au de confirmat.`:''}\n${a.filter(p=>p.nou===true).length} vin prima dată la RiseUp.\n\nEchipa care nu s-a înscris în formular nu e numărată aici.`}

/* ---------- foi de printat: PDF alb pentru imprimantă, JPG închis pentru telefon ---------- */
let foi=null;
const LOGO=()=>new Path2D(document.querySelector('#logo path').getAttribute('d'));
function fit(c,t,w){if(c.measureText(t).width<=w)return t;while(t.length>2&&c.measureText(t+'…').width>w)t=t.slice(0,-1);return t.trimEnd()+'…'}
const dorms=v=>v=='tot'?Object.keys(DM):[v];
/* o secțiune are titlu și cartonașe; un cartonaș are titlu, câte locuri sunt ocupate și rânduri */
function sect(k,v){if(k=='r')return dorms(v).map(d=>({t:DM[d],s:`${people().filter(p=>p.r?.startsWith(d)).length} oameni`,cards:RM.filter(r=>r.startsWith(d)).map(r=>{const l=inR(r),h=holds(r);return{t:'Camera '+r.slice(4),s:`${l.length} din ${cap(r)}`,rows:[...l.map(p=>[p.n,1]),...h.map(n=>[n+', loc ținut',0]),...Array.from({length:free(r)},()=>['',0])]}})}));
 const g=arr(G).sort((a,b)=>a.o-b.o).filter(g=>v=='tot'||g.id==v);
 return[{t:v=='tot'?'Grupe mici':g[0]?.n||'',s:v=='tot'?`${people().filter(p=>G.has(p.g)).length} oameni`:g[0]?.loc||'',cards:g.map(g=>{const l=inG(g.id);return{t:v=='tot'?g.n:'Cine e în grupă',s:nr(l.length,'om','oameni'),rows:[...(v=='tot'&&g.loc?[[g.loc,0]]:[]),...(l.some(p=>p.lead)?[]:[['Mentor:',0]]),...l.map(p=>[(p.lead?'Mentor: ':'')+p.n,p.lead?2:1])]}})}]}
/* desenează pe foi A4 (pdf) sau pe o singură imagine lungă (jpg) */
function paint(k,v,pdf){const W=1654,H=2339,M=96,GX=pdf&&k=='r'?70:36,GY=pdf&&k=='g'?26:34,one=k=='g'&&v!='tot',big=pdf&&k=='r',cols=one?1:big?2:3,z=one?1.7:big?1.6:1,cw=(W-2*M-(cols-1)*GX)/cols,rh=(pdf&&k=='g'&&!one?41:48)*z,hh=(pdf&&!one?58:64)*z,ink=pdf?'#0a0f18':'#fff',mu=pdf?'#5b6875':'#a7b3be',ln=pdf?'#c9d1d8':'#8fb7c040',or=pdf?'#d9560a':'#ff751f';
 const S=sect(k,v),ch=c=>hh+Math.max(1,c.rows.length)*rh+16*z,pages=[];let pg=null,y=0;
 const neu=()=>{pg={ops:[],h:H};pages.push(pg);y=M};
 const head=s=>{const a=y;pg.ops.push(c=>{c.fillStyle=ink;c.font='600 62px Poppins';c.textBaseline='alphabetic';c.textAlign='left';c.fillText(fit(c,s.t,W-2*M-330),M,a+66);c.font='400 27px Poppins';c.fillStyle=mu;c.fillText(fit(c,['In His Presence',s.s].filter(Boolean).join('  ·  '),W-2*M-330),M,a+112);c.save();c.translate(W-M-222,a+8);c.fillStyle=ink;c.fill(LOGO(),'evenodd');c.restore();c.fillStyle=or;c.fillRect(M,a+140,90,7)});y+=182};
 S.forEach((s,i)=>{if(!pg||pdf)neu();else y+=50;head(s);
  for(let j=0;j<s.cards.length;j+=cols){const r=s.cards.slice(j,j+cols),h=Math.max(...r.map(ch));if(pdf&&y+h>H-M){neu();head(s)}const a=y;
   r.forEach((c0,q)=>{const x=M+q*(cw+GX);pg.ops.push(c=>{if(!pdf){c.fillStyle='#0f1d2c';c.beginPath();c.roundRect(x-16,a-6,cw+32,h,16);c.fill()}
     c.textBaseline='alphabetic';c.fillStyle=mu;c.font=`400 ${23*z}px Poppins`;c.textAlign='right';const sw=c.measureText(c0.s).width;c.fillText(fit(c,c0.s,cw*.6),x+cw,a+44*z);c.textAlign='left';c.fillStyle=ink;c.font=`600 ${33*z}px Poppins`;c.fillText(fit(c,c0.t,cw-Math.min(sw,cw*.6)-14),x,a+44*z);
     c.fillStyle=ink;c.fillRect(x,a+hh-4,cw,2);
     (c0.rows.length?c0.rows:[['',0]]).forEach(([t,b],n)=>{const b0=a+hh+(n+1)*rh;c.font=`${b?500:400} ${26*z}px Poppins`;c.fillStyle=b==2?or:b?ink:mu;for(let s=26*z;c.measureText(t).width>cw&&s>19*z;)c.font=`${b?500:400} ${s-=z}px Poppins`;c.fillText(fit(c,t,cw),x,b0-(rh*.29));c.fillStyle=ln;c.fillRect(x,b0,cw,1.5)})})});y+=h+GY}});
 if(!pdf)pg.h=y+M-GY;const day=new Date().toLocaleString('ro-RO',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
 return pages.map((p,i)=>{const e=document.createElement('canvas'),q=Math.min(1,16000/p.h);e.width=Math.round(W*q);e.height=Math.round(p.h*q);const c=e.getContext('2d');c.scale(q,q);if(pdf)c.fillStyle='#fff';else{const g=c.createLinearGradient(0,0,0,p.h);g.addColorStop(0,'#04070d');g.addColorStop(1,'#0c1e2d');c.fillStyle=g}c.fillRect(0,0,W,p.h);p.ops.forEach(f=>f(c));c.fillStyle=mu;c.font='400 21px Poppins';c.textAlign='left';c.fillText(`Lista de la ${day}.${pdf?'':' Doar pentru echipă.'}`,M,p.h-44);if(pages.length>1){c.textAlign='right';c.fillText(`${i+1} din ${pages.length}`,W-M,p.h-44)}return e})}
const jpg=(c,q)=>new Promise((f,r)=>c.toBlob(b=>b?f(b):r(new Error('gol')),'image/jpeg',q));
/* PDF simplu: fiecare foaie A4 e o imagine clară */
async function toPdf(L){const E=new TextEncoder(),out=[],off=[];let n=0;const put=x=>{const b=typeof x=='string'?E.encode(x):x;out.push(b);n+=b.length},ob=(i,...x)=>{off[i]=n;put(i+' 0 obj\n');x.forEach(put);put('\nendobj\n')};
 put('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>');ob(2,`<</Type/Pages/Count ${L.length}/Kids[${L.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
 for(let i=0;i<L.length;i++){const a=3+i*3,b=new Uint8Array(await(await jpg(L[i],.93)).arrayBuffer()),s='q 595.28 0 0 841.89 0 0 cm /I Do Q';
  ob(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${a+2} 0 R>>>>/Contents ${a+1} 0 R>>`);ob(a+1,`<</Length ${s.length}>>stream\n${s}\nendstream`);ob(a+2,`<</Type/XObject/Subtype/Image/Width ${L[i].width}/Height ${L[i].height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`,b,'\nendstream')}
 const x=n,t=3+L.length*3;put(`xref\n0 ${t}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer<</Size ${t}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(out,{type:'application/pdf'})}
const foiO=k=>k=='r'?[['tot','Toate căminele'],...Object.entries(DM)]:[['tot','Toate grupele'],...arr(G).sort((a,b)=>a.o-b.o).map(g=>[g.id,g.n])];
function openF(k){const v=k=='r'?S.dorm:'tot';foi={k,v};fsave=null;
 $('fmb').innerHTML=`<div class="dh"><h2>${k=='r'?'Lista camerelor':'Lista grupelor'}</h2><button class="cl" data-a="close" aria-label="Închide">${XX}</button></div><label class="fd">Ce descarci<select id="fv">${foiO(k).map(o=>`<option value="${esc(o[0])}" ${o[0]==v?'selected':''}>${esc(o[1])}</option>`).join('')}</select></label><div class="ac" id="fb" style="margin:14px 0"></div><div id="fp" class="fpv" aria-live="polite"><p class="s">Pregătesc lista.</p></div>`;$('fm').showModal();makeF()}
async function makeF(){const f=foi;f.v=$('fv').value;f.pdf=f.jpg=null;$('fb').innerHTML='<button class="b o" disabled>PDF pentru printat</button><button class="b" disabled>JPG pentru telefon</button>';
 try{await Promise.all([400,500,600].map(w=>document.fonts.load(w+' 30px Poppins','Camera ăâîșț őá')))}catch{}
 try{const v=f.v,j=await jpg(paint(f.k,v,false)[0],.92),p=await toPdf(paint(f.k,v,true));if(foi!=f||f.v!=v||!$('fp'))return;f.jpg=j;f.pdf=p;if(f.u)URL.revokeObjectURL(f.u);f.u=URL.createObjectURL(j);
  $('fp').innerHTML=`<p class="s">Așa arată JPG-ul. PDF-ul are aceleași nume, pe fond alb, ca să nu consume cerneală.</p><img alt="Previzualizarea listei">`;$('fp').querySelector('img').src=f.u;
  $('fb').innerHTML='<button class="b o" data-a="fsv" data-v="pdf">PDF pentru printat</button><button class="b" data-a="fsv" data-v="jpg">JPG pentru telefon</button>';
 }catch{if($('fp'))$('fp').innerHTML='<p class="or">Lista nu a putut fi pregătită. Închide fereastra și încearcă din nou.</p>'}}
function saveF(x){const f=foi,b=f?.[x];if(!b)return;const n=(f.k=='r'?'Camere ':'Grupe mici ')+(foiO(f.k).find(o=>o[0]==f.v)?.[1]||''),a=document.createElement('a');
 a.href=URL.createObjectURL(b);a.download=norm(n).replace(/[^a-z0-9]+/g,' ').trim().replace(/^./,c=>c.toUpperCase())+'.'+x;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 toast(x=='pdf'?'PDF-ul e descărcat. Deschide-l și printează-l.':'Imaginea e descărcată.')}

/* ---------- acțiuni ---------- */
const V={acasa,program,oameni,camere,grupe,echipa};
function draw(){
 if(!loaded)return;document.body.classList.toggle('ro',ro_);document.body.classList.toggle('bdp',!ro_&&/camere|grupe/.test(S.tab));$('hero').hidden=S.tab!='acasa';$('foot').hidden=S.tab!='acasa';hero();
 document.querySelectorAll('#nav button').forEach(b=>{const on=b.dataset.v==S.tab;on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');});
 morph($('main'),V[S.tab]());if($('sh').open)sheet();
}
function go(t,anim=true){const ch=S.tab!=t;S.tab=t;drop();keep();draw();if(TAB.get()!=t)TAB.set(t);if(ch&&anim){scrollTo(0,0);const m=$('main');m.classList.remove('in');m.offsetWidth;m.classList.add('in')}}
const see=k=>requestAnimationFrame(()=>document.querySelector(`[data-key="${CSS.escape(k)}"]`)?.scrollIntoView({block:'center',behavior:'smooth'}));
const openX=k=>{if(!isO(k))S.open.push(k)};
const A={
 foi:v=>openF(v),fsv:v=>saveF(v),csum:()=>copy(sumT(),'Am copiat rezumatul'),cgift:()=>copy(giftT(),'Am copiat numele pentru cadouri'),
 tab:v=>go(v),x(v){S.open=isO(v)?S.open.filter(k=>k!=v):[...S.open,v];keep();draw();if(v=='ages'&&isO(v)&&event?.target.closest('.fig'))see('x-ages')},
 day(v){S.day=+v;keep();draw()},pk(v){S.pk=S.pk==v?'':v;keep();draw()},f(v){S.f=S.f.includes(v)?S.f.filter(k=>k!=v):[...S.f,v];keep();draw()},fo(){S.fo=!S.fo;keep();draw()},clr(){S.f=[];S.pk='';S.q='';keep();draw()},
 only(v){Object.assign(S,{f:[v],pk:'',q:'',fo:true});go('oameni')},
 dorm(v){S.dorm=v;S.tg=v[2]=='F'?'F':'M';keep();draw()},seg(v){S.seg=v;keep();draw()},tf(v){S.tf=v;keep();draw()},
 mvx(){drop();draw()},
 p:openP,close(v,b){b.closest('dialog').close()},find(){$('sq').value='';search();$('sr').showModal();$('sq').focus()},
 undo(){$('toast').classList.remove('s');undoF?.()},ul(v){const e=LG.find(x=>x.id==v);if(e)undoLog(e).then(ok=>ok&&toast('Am pus la loc cum era.'))},
 here(v){const p=P.get(v);save('people/'+v,{here:!p.here},`${p.n} ${p.here?'nu a sosit încă':'a sosit'}`)},kit(v){const p=P.get(v);save('people/'+v,{kit:!p.kit},`${p.n}: kitul ${p.kit?'nu e dat':'e dat'}`)},
 ld(v){const p=P.get(v);setG(v,p.g,!p.lead)},
 ctel(){const p=P.get(cur);copy(p.tel,'Am copiat numărul')},ed:v=>editP(P.get(v)),np:()=>editP(),
 bed(v){if(ro_||!/camere|grupe/.test(S.tab))return openP(v);pickUp(v)},tg(v){S.tg=v;keep();draw()},mvp(){const s=sel;drop();draw();openP(s)},
 free(v){const g=v[2];pick(rn(v),people().filter(p=>bedP(p)&&!p.r).concat(people().filter(p=>p.r&&p.s==(g=='F'?'F':'M'))),id=>toR(id,v),{l:'Ține locul pentru',f:n=>save('rooms/'+v,{hold:[...holds(v),n],blk:!!R.get(v)?.blk,note:R.get(v)?.note||''},`Loc ținut pentru ${n}, ${rn(v)}`,'set')})},
 hold(v){const [r,i]=v.split('|'),h=holds(r),rest=h.filter((_,j)=>j!=i),d={blk:!!R.get(r)?.blk,note:R.get(r)?.note||''};
  form('Loc ținut',[{k:'n',l:'Pentru cine'}],{n:h[i]},x=>save('rooms/'+r,{...d,hold:x.n.trim()?h.map((y,j)=>j==i?x.n.trim():y):rest},`${rn(r)}: loc ținut pentru ${x.n}`,'set'),()=>save('rooms/'+r,{...d,hold:rest},`${rn(r)}: locul e liber din nou`,'set'),'Eliberează locul')},
 lead(v){pick('Mentor pentru '+G.get(v).n,people().filter(p=>mentor(p)&&!p.lead).concat(people().filter(p=>full(p)&&!p.lead&&tm(p).length)),id=>setG(id,v,true))},
 gadd(v){pick(G.get(v).n,people().filter(p=>full(p)&&!G.has(p.g)),id=>setG(id,v))},
 gnew(){const o=Math.max(0,...arr(G).map(g=>g.o))+1;save('groups/g'+uid(),{n:'Grupa '+o,o,loc:'',note:''},`Grupa ${o} e gata de umplut`,'set')},
 ge(v){const g=G.get(v);form(g.n,[{k:'n',l:'Numele grupei',req:1},{k:'loc',l:'Unde se întâlnește'},{k:'note',l:'Notiță',t:'textarea'}],g,x=>save('groups/'+v,x,`${x.n}: detalii modificate`),()=>{inG(v).forEach(p=>save('people/'+p.id,{g:'',lead:false},'','update',1));save('groups/'+v,null,`${g.n} a fost desființată`,'delete')},'Desființează grupa')},
 cg1:v=>copy(gT(G.get(v)),'Am copiat grupa'),cgr:()=>copy(arr(G).sort((a,b)=>a.o-b.o).map(gT).join('\n\n'),'Am copiat toate grupele'),crm:()=>copy(rT(),'Am copiat repartizarea pe camere'),
 cpk:v=>copy(PK[v][0]+'\n'+people().filter(p=>p.pk==v).map(p=>p.n).join('\n'),'Am copiat lista'),cl(){const l=flt();copy(l.map(p=>[p.n,p.a??'',p.tel,PK[p.pk][0],p.r&&rs(p.r)].join('\t')).join('\n'),`Am copiat ${nr(l.length,'persoană','persoane')}`)},
 pe:v=>editPr(PR.get(v)),pnew:()=>editPr(),te:v=>K.get(v)?.d=='lamurit'?0:editK(K.get(v)),tn:v=>editK(null,v),me:v=>editM(T.get(v)),mn:()=>editM(),
 tok(v){const k=K.get(v);save('tasks/'+v,{ok:!k.ok},`${k.ok?'Redeschis':'Gata'}: ${k.t.slice(0,60)}`)},
 fdel(){const f=fsave;$('fm').close();f.onDel()},pp(v){const f=picked.onP;$('pick').close();f(v)},px(){const e=picked.extra,q=$('pq').value.trim();$('pick').close();e.f(q)},
 go(v,b){const k=b.dataset.k;if(k=='p')return openP(v);if($('sr').open)$('sr').close();if(k=='me'||k=='te')return A[k](v);
  if(k=='gor'){S.dorm=v.slice(0,3);go('camere');see('c-'+v)}if(k=='gog'){openX('gr'+v);go('grupe');draw();see('g-'+v)}
  if(k=='gop'){S.day=Math.max(0,dayN(PR.get(v).d));openX('r'+v);go('program');draw();see('x-r'+v)}if(k=='gol'){openX('lam');openX('l'+v);go('acasa');draw();see('l-'+v)}},
 imp(){fsave=null;$('fmb').innerHTML=`<div class="dh"><h2>Adaugă din formular</h2><button class="cl" data-a="close" aria-label="Închide">${XX}</button></div><label class="fd">Deschide tabelul cu răspunsuri, selectează rândurile noi întregi, copiază-le și lipește-le aici. Cei care sunt deja în listă nu se dublează.<textarea id="it" rows="5"></textarea></label><div id="ir"></div>`;$('fm').showModal();$('it').focus()},
 impok(){const l=imp.filter(x=>!x.dup);$('fm').close();l.forEach(x=>save('people/'+newId(x.d),x.d,`${x.d.n} e în listă`,'set',1));S.so='t';S.f=[];S.pk='';S.q='';keep();toast(`Am adăugat ${nr(l.length,'persoană','persoane')}. Mai au nevoie de cameră și grupă.`)}
};
const RO=/^(tab|x|day|pk|f|fo|clr|only|dorm|seg|tf|mvx|p|bed|close|find|go|undo)$/;
document.addEventListener('click',e=>{if(Date.now()-ate<350)return;const b=e.target.closest('[data-a]');
 if(sel&&!ro_&&!document.querySelector('dialog[open]')){const z=e.target.closest('[data-drop]'),it=e.target.closest('.it');if(z&&!(it&&it.dataset.v==sel)&&!(z.dataset.drop=='-'&&(it||b||e.target.closest('input')))){const s=sel;drop();dropOn(s,z,e.target);return draw()}}
 if(b&&ro_&&!RO.test(b.dataset.a))return;if(b)return A[b.dataset.a]?.(b.dataset.v,b);if(e.target.nodeName=='DIALOG'){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
document.addEventListener('input',e=>{const i=e.target.id;if(i=='q'){S.q=e.target.value;draw()}if(i=='tq'){S.tq=e.target.value;draw()}if(i=='sq')search();if(i=='pq')pickL();if(i=='it')impL()});
document.addEventListener('change',e=>{const t=e.target,i=t.id;if(i=='so'){S.so=t.value;keep();draw()}
 if(i=='fv')makeF();
 if(i=='s-r')t.value?toR(cur,t.value):setR(cur,'');if(i=='s-g')setG(cur,t.value);
 if(i=='s-n'){const p=P.get(t.dataset.pid);if(p&&t.value!=(p.note||''))save('people/'+p.id,{note:t.value},`${p.n}: notiță`)}if(t.dataset.i&&imp[t.dataset.i])imp[t.dataset.i].d.s=t.value});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id!='ff'||!fsave)return;const f=fsave,v=Object.fromEntries(f.fields.map(x=>[x.k,$('f-'+x.k).value.trim()]));if(f.onSave(v)!==false)$('fm').close()});
document.addEventListener('keydown',e=>{const inp=/INPUT|TEXTAREA|SELECT/.test(e.target.nodeName);
 if($('sr').open&&e.target.id=='sq'){const n=$('sres').querySelectorAll('button').length;if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();hi=(hi+(e.key=='ArrowDown'?1:n-1))%Math.max(1,n);mark()}if(e.key=='Enter')$('sres').querySelectorAll('button')[hi]?.click();return}
 if(e.key=='Escape'&&sel&&!document.querySelector('dialog[open]')){drop();draw()}
 if(loaded&&!inp&&!document.querySelector('dialog[open]')&&(e.key=='/'||(e.key=='k'&&(e.metaKey||e.ctrlKey)))){e.preventDefault();A.find()}});
/* notițele se salvează și când închizi fișa */
$('sh').addEventListener('close',()=>{document.activeElement?.blur?.();document.body.append($('toast'))});for(const d of['fm','pick','sr'])$(d).addEventListener('close',()=>document.body.append($('toast')));
/* ---------- tras cu degetul sau cu mouse-ul ---------- */
let D=null,ate=0,hov=null;
function dropOn(id,z,el){const k=kd(),v=z.dataset.drop,p=P.get(id);if(!p)return;
 const o=el?.closest?.('.it')?.dataset.v;
 if(v=='-')return k=='r'?setR(id,''):setG(id,'');
 if(k=='r'){if(p.r==v)return;if(!free(v)&&o&&o!=id)return swap(id,o);return toR(id,v)}
 const ld=el?.closest?.('[data-lead]');if(ld)return setG(id,v,true);if(p.g==v)return;
 if(inG(v).length>=MAXG&&o&&o!=id)return swap(id,o);setG(id,v)}
const small=()=>matchMedia('(max-width:899px)').matches;
document.addEventListener('pointerdown',e=>{if(ro_||e.button||D)return;const b=e.target.closest?.('.bo .it');if(!b)return;
 const m=e.pointerType=='mouse',strip=small()&&!!b.closest('.tray');if(!m&&!strip&&!e.target.closest('.gr'))return;
 D={id:b.dataset.v,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,pid:e.pointerId,on:false,strip:strip&&!m}});
function move(){if(!D?.on)return;const g=$('gh');g.style.transform=`translate(${D.cx+10}px,${D.cy-54}px)`;
 const el=document.elementFromPoint(D.cx,D.cy),z=el?.closest?.('[data-drop]'),t=el?.closest?.('[data-a=dorm]');
 document.querySelectorAll('.ov').forEach(x=>x!=z&&x.classList.remove('ov'));z?.classList.add('ov');D.z=z;D.el=el;
 if(t&&t.dataset.v!=S.dorm){if(hov?.v!=t.dataset.v){clearTimeout(hov?.t);hov={v:t.dataset.v,t:setTimeout(()=>{if(D?.on){S.dorm=t.dataset.v;draw()}},450)}}}else{clearTimeout(hov?.t);hov=null}}
function roll(){if(!D?.on)return;const tr=small()?$('main').querySelector('.tray')?.getBoundingClientRect().top??innerHeight:innerHeight,y=D.cy,up=130-y,dn=y-(tr-60);if(up>0)scrollBy(0,-Math.min(14,up/6));else if(dn>0&&y<tr)scrollBy(0,Math.min(14,dn/5));if(up>0||dn>0)move();requestAnimationFrame(roll)}
document.addEventListener('pointermove',e=>{if(!D||e.pointerId!=D.pid)return;D.cx=e.clientX;D.cy=e.clientY;
 if(!D.on){const dx=Math.abs(D.cx-D.x),dy=Math.abs(D.cy-D.y);if(Math.hypot(dx,dy)<6||D.strip&&dx>dy)return;
  D.on=true;sel=D.id;$('gh').textContent=P.get(D.id)?.n||'';$('gh').hidden=false;document.body.classList.add('drg');bar();draw();requestAnimationFrame(roll)}
 move()});
function endD(e,ok){if(!D||e.pointerId!=D.pid)return;const d=D;D=null;clearTimeout(hov?.t);hov=null;if(!d.on)return;ate=Date.now();$('gh').hidden=true;document.body.classList.remove('drg');document.querySelectorAll('.ov').forEach(x=>x.classList.remove('ov'));drop();if(ok&&d.z?.isConnected)dropOn(d.id,d.z,d.el);draw()}
document.addEventListener('pointerup',e=>endD(e,true));document.addEventListener('pointercancel',e=>endD(e,false));
document.addEventListener('dragstart',e=>e.preventDefault());

addEventListener('hashchange',()=>{const h=TAB.get();if(V[h]&&h!=S.tab)go(h)});
setInterval(()=>{if(loaded&&!document.hidden){hero();if(S.tab=='program')draw()}},30000);

/* ---------- pornire ---------- */
(async()=>{
 const h=TAB.get();if(V[h])S.tab=h;$('hero').hidden=S.tab!='acasa';
 const t=dayN(new Date().getFullYear()+'-'+String(new Date().getMonth()+1).padStart(2,'0')+'-'+String(new Date().getDate()).padStart(2,'0'));if(t>=0)S.day=t;
 const fail=m=>{morph($('main'),`<p class="empty">${m}</p>`);if($('now').querySelector('p'))$('now').querySelector('p').textContent=''};
 const slow=setTimeout(()=>fail('Încă nu ajung la date. Verifică internetul; pagina se umple singură când revine.'),10000);
 const okk=await LIVE.ready;clearTimeout(slow);
 if(!okk)return fail('Pagina se deschide doar cu linkul întreg primit de la echipă. Cere-l din nou pe grup.');
 db=LIVE.db;ro_=LIVE.ro;
 const need=ro_?['program','pub']:['people','rooms','groups','program','team','tasks'],M={people:P,rooms:R,groups:G,program:PR,team:T,tasks:K,pub:new Map()},got={};
 const late=setTimeout(()=>loaded?toast('Conexiune lentă. Datele pot fi vechi.'):fail('Încă nu ajung la date. Verifică internetul; pagina se umple singură când revine.'),10000);
 addEventListener('resize',()=>loaded&&later());let raf=0;const later=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})};
 for(const c of need)db.collection(c).limit(1000).onSnapshot(s=>{const m=M[c];
   s.docChanges().forEach(x=>{const i=x.doc.id;if(x.type=='removed')return m.delete(i);const o=m.get(i),d={...x.doc.data(),id:i};if(loaded&&c=='people'&&o&&(o.r!=d.r||o.g!=d.g)){FL.set(i,Date.now());setTimeout(later,1500)}m.set(i,d)});
   if(c=='pub'){const d=m.get('tot');if(d&&loaded)for(const x of d.people){const o=P.get(x.id);if(o&&(o.r!=x.r||o.g!=x.g)){FL.set(x.id,Date.now());setTimeout(later,1500)}}if(d)for(const[k,z]of[['people',P],['rooms',R],['groups',G],['team',T],['tasks',K]]){z.clear();for(const x of d[k])z.set(x.id,x)}}
   if(!s.metadata.fromCache)got[c]=1;
   if(need.every(k=>got[k])){clearTimeout(late);if(!loaded){loaded=true;S.open=S.open.slice(-40);draw()}}
   if(loaded)later()},()=>{clearTimeout(late);loaded?toast('Legătura s-a întrerupt. Reîncarcă pagina.'):fail('Nu pot citi datele acum. Reîncarcă pagina.')});
 if(!ro_)db.collection('form').onSnapshot(s=>{FS=s.docs[0]?.data()||{};later()});
 if(!ro_)db.collection('log').orderBy('ts','desc').limit(40).onSnapshot(s=>{LG=s.docs.map(d=>({...d.data(),id:d.id}));later()});
})();
}
