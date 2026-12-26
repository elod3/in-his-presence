/* Citește tabelul cu răspunsuri al formularului. Regulile de nume și pachete sunt aceleași ca la „Adaugă din formular” din app.js. */
let P=new Map();const arr=m=>[...m.values()];
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function tsv(t,sep='\t'){const o=[];let r=[],c='',q=false;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h=='"'){if(t[i+1]=='"'){c+='"';i++}else q=false}else c+=h}else if(h=='"'&&!c)q=true;else if(h==sep){r.push(c);c=''}else if(h=='\n'){r.push(c);o.push(r);r=[];c=''}else if(h!='\r')c+=h}r.push(c);if(r.some(x=>x))o.push(r);return o}
const toks=s=>norm(s).replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean),dig=t=>(t||'').replace(/\D/g,'').slice(-9);
const when=t=>{const m=/(\d+)\/(\d+)\/(\d+)\D+(\d+):(\d+):?(\d+)?/.exec(t||'');return m?Date.UTC(+m[3],m[1]-1,+m[2],+m[4],+m[5],+(m[6]||0)):0};
const FF='iosif andrei david daniel alexandru stefan gabriel cristian mihai ionut vlad radu darius denis eduard emanuel samuel robert razvan marius paul petru ioan iustin rares tudor florin adrian sebastian raul patrick luca mihnea toma horia andres matei filip marc irinel abel iacob bogdan flavius ciprian claudiu dorin ovidiu petrica beniamin timotei natanael ruben eric edgar lucian nicolae george alex albert arthur erik patric dan vasile octavian razvan',FE='denisa andreea lidia maria ana elena ioana alexandra gabriela cristina diana roxana miruna bianca larisa teodora sara rebeca estera debora daria iulia raluca carmen beatrice ingrid iris miriam rachel naomi ruth simona alina oana paula claudia timeea adelina ema delia anca eunice ionela valeria andrada raluca adela ramona larisa magdalena mihaela nicoleta alice agnes carla patricia lavinia loredana florina cosmina ligia emanuela rut ester anais iasmina irina tabita sorina';
function firsts(){const m=new Map();for(const n of FF.split(' '))m.set(n,'M');for(const n of FE.split(' '))m.set(n,'F');for(const p of P.values())for(const n of toks(p.p))m.set(n,p.s);return m}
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
const asked=(t,me)=>{const w=toks(t);return arr(P).filter(p=>p.id!=me&&toks(p.f).length&&toks(p.f).every(z=>w.includes(z))&&toks(p.p).some(z=>w.includes(z))).map(p=>p.id)};
const isRow=r=>r.length>8&&r[1]?.trim()&&when(r[0]);
const clean=({due,fin,paid,...d})=>d;
const newId=d=>(norm(d.n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'om')+'-'+(d.tel||d.em?hsh(dig(d.tel)+d.em).slice(0,5):uid().slice(-4));
const PK={A:'Pachet A',B:'Pachet B',C:'Pachet C',D:'Pachet D',N:'Masa de Anul Nou'},full=p=>p.pk!='D',bedP=p=>p.pk=='A'||p.pk=='B';

/* Întoarce scrierile de făcut pentru rândurile mai noi decât `last`. Cine e deja în listă se actualizează, nu se dublează;
   camera, grupa și ce a notat echipa rămân, în afară de cazul în care noul pachet nu le mai include. */
export function intake(csv,people,last){
 const L=tsv(csv.replace(/^\uFEFF/,''),','),H=L[0]||[];
 if(!/^Timestamp/i.test(H[0]||'')||!/Nume/i.test(H[1]||'')||!/PACHETE/i.test(H[8]||''))throw new Error('coloane');
 P=new Map(people.map(p=>[p.id,p]));last??=Math.max(0,...people.map(p=>when(p.ts)));
 const out=[],log=(path,how,before,label)=>out.push(['log/'+uid(),{ts:Date.now()+out.length,by:'formular',path,how,before,label}]);
 const nw=L.slice(1).filter(r=>isRow(r)&&when(r[0])>last).sort((a,b)=>when(a[0])-when(b[0]));
 for(const r of nw){last=when(r[0]);
  const d=clean(person(r,firsts())),o=arr(P).find(p=>same(p,r[1],dig(r[3]),norm(r[2]).trim()));
  if(o&&o.ts==r[0])continue;
  if(o){const c={ts:r[0]};for(const f of['a','tel','em','ch','wr','wg','mz','tr','obs'])if(d[f]!==null&&d[f]!==''&&JSON.stringify(d[f])!=JSON.stringify(o[f]))c[f]=d[f];
   if(d.pk!=o.pk){Object.assign(c,{pk:d.pk,ny:d.ny});if(!bedP(d)&&o.r)c.r='';if(!full(d)&&o.g){c.g='';c.lead=false}}
   if(c.wr)c.wrI=asked(c.wr,o.id);if(c.wg)c.wgI=asked(c.wg,o.id);
   const {id,...rest}=o,pre=Object.fromEntries(Object.keys(c).map(f=>[f,o[f]??null]));
   P.set(id,{...o,...c});out.push(['people/'+id,{...rest,...c}]);log('people/'+id,'update',pre,`${o.n} s-a înscris din nou${c.pk?', acum cu '+PK[c.pk]:''}`)}
  else{const id=newId(d);if(P.has(id))continue;d.wrI=asked(d.wr,id);d.wgI=asked(d.wg,id);
   P.set(id,{...d,id});out.push(['people/'+id,d]);log('people/'+id,'set',null,`${d.n} s-a înscris, ${PK[d.pk]}`)}}
 return{out,last}}
