/* HRS Command Center extras: event checklist, live activity, season heatmap */
(function(){
const X_ROUNDS=(doors)=>{const [h,m]=String(doors||'11:00').split(':').map(Number);const d0=h*60+(m||0);return {d0};};
const xMin=(t)=>{const m=String(t||'').match(/(\d+):(\d+)\s*(AM|PM)/i);if(!m)return null;let h=+m[1]%12;if(/pm/i.test(m[3]))h+=12;return h*60+ +m[2];};
const xNowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes();};
const xFmt=(mins)=>{let h=Math.floor(mins/60),m=mins%60;const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+ap;};
const xBump=(k)=>dash.setParams({[k]:String((+(dash.params()[k]||0))+1)});
const xLS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const xNm=(n)=>String(n||'').trim().replace(/\s+/g,' ').split(' ').map(w=>w?w[0].toUpperCase()+w.slice(1).toLowerCase():w).join(' ');
const xInit=(n)=>{const p=String(n||'?').trim().split(/\s+/);return ((p[0]||'?')[0]+((p[1]||'')[0]||'')).toUpperCase();};
const xEvent=(rows)=>{const s=CC.sel(rows);const g=s.game;const date=g?CC.dateOf(g,rows):null;return {g,date,s};};

/* ---------- Event checklist (stepper) ---------- */
dash.draw('xflow',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok'){el.append(mk('div','cc-empty','Loading…'));return;}
 const {g,date}=xEvent(d.data);if(!g){el.append(mk('div','cc-empty','Pick one event to see its checklist.'));return;}
 const p=dash.params();const doors=p.doors||xLS.get('hrs-doors-'+date,null)||'11:00';const {d0}=X_ROUNDS(doors);
 const rows=d.data.filter(r=>r.game===g);const stands=(f)=>new Set(rows.filter(r=>{const m=xMin(r.time);return m!=null&&f(m);}).map(r=>r.stand_no).filter(Boolean)).size;
 const all=new Set(rows.map(r=>r.stand_no).filter(Boolean)).size;
 let co=0;try{const c=CO();if(c.status==='ok')co=new Set(c.data.filter(r=>r.event_date===date).map(r=>r.stand_no||r.stand)).size;}catch(e){}
 const key='hrs-flow-'+date;const tick=xLS.get(key,{});const isToday=date===CC.today();const now=isToday?xNowMin():24*60;
 const steps=[
  {id:'pre',t:'Before doors',when:'Before '+xFmt(d0),v:stands(m=>m<d0)+' stands logged',auto:stands(m=>m<d0)>0,at:0},
  {id:'r0',t:'Doors open · send first reminder',when:xFmt(d0),v:stands(m=>m>=d0&&m<d0+120)+' stands in round 1',man:true,at:d0},
  {id:'r1',t:'1 hour after doors · second reminder',when:xFmt(d0+60),v:'Check who has not logged',man:true,at:d0+60},
  {id:'r2',t:'2 hours after doors · round 2',when:xFmt(d0+120),v:stands(m=>m>=d0+120&&m<d0+240)+' stands in round 2',man:true,at:d0+120},
  {id:'r3',t:'4 hours after doors · round 3',when:xFmt(d0+240),v:stands(m=>m>=d0+240)+' stands in round 3',man:true,at:d0+240},
  {id:'co',t:'Closing · close-outs',when:'End of event',v:co+' of '+all+' stands sent a close-out',auto:all>0&&co>=all,man:true,at:d0+300},
  {id:'rep',t:'Send the end-of-event report',when:'After closing',v:'Report to Luis and Daniel',man:true,at:d0+330}];
 const done=s=>!!tick[s.id]||(!s.man&&s.auto)||(s.auto&&s.id==='co');
 const nDone=steps.filter(done).length;
 const top=mk('div','x-ft');top.append(mk('b',null,nDone+' of '+steps.length+' done'),mk('span',null,g+' · doors '+xFmt(d0)));el.append(top);
 const bar=mk('div','x-pb');const fi=mk('i');fi.style.width=Math.round(nDone/steps.length*100)+'%';bar.append(fi);el.append(bar);
 const ol=mk('ol','x-steps');let cur=false;
 steps.forEach((s,i)=>{const dn=done(s);let st=dn?'done':'next';if(!isToday){st=dn?'done':'skip';}else if(!dn&&!cur&&now>=s.at){st='now';cur=true;}else if(!dn&&now<s.at)st='next';else if(!dn)st='late';
  const li=mk('li','x-st '+st);const dot=mk('button','x-dot',dn?'✓':String(i+1));dot.type='button';dot.setAttribute('aria-label',(dn?'Undo: ':'Mark done: ')+s.t);
  if(s.man){dot.onclick=()=>{const t=xLS.get(key,{});if(t[s.id])delete t[s.id];else t[s.id]=Date.now();xLS.set(key,t);xBump('xfr');};}else dot.disabled=true;
  const b=mk('div','x-sb');const h=mk('div','x-sh');h.append(mk('b',null,s.t),mk('small',null,s.when));b.append(h,mk('div','x-sv',s.v));
  if(st==='late')b.append(mk('div','x-late','Past due'));if(st==='skip'&&s.man)b.append(mk('div','x-late x-sk','Not marked'));li.append(dot,b);ol.append(li);});
 const small=window.matchMedia&&matchMedia('(max-width:760px)').matches;
 if(small&&!p.xfa){const lis=[...ol.children];let keep=lis.findIndex(li=>/\b(now|late)\b/.test(li.className));if(keep<0)keep=lis.findIndex(li=>!/\bdone\b/.test(li.className));if(keep<0)keep=lis.length-1;lis.forEach((li,i)=>{if(i<keep||i>keep+1)li.remove();});}
 el.append(ol);
 if(small){const tg=mk('button','tk-add',p.xfa?'Show less':'Show all '+steps.length+' steps');tg.type='button';tg.onclick=()=>dash.setParams({xfa:p.xfa?null:'1'});el.append(tg);}
 if(!p.doors){const n=mk('p','x-note','Doors at '+xFmt(d0)+'. Change it in Messages → “Doors open at”.');el.append(n);}
});

/* ---------- Live activity feed ---------- */
dash.draw('xfeed',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok'){el.append(mk('div','cc-empty','Loading…'));return;}
 const {g,date,s}=xEvent(d.data);const p=dash.params();const ft=p.xff||'all';const lim=+(p.xfn||((window.matchMedia&&matchMedia('(max-width:760px)').matches)?8:25));
 let items=d.data.filter(r=>(!g||r.game===g)&&(!s.floor||r.floor===s.floor)).map(r=>({ts:r.ts,time:r.time,who:xNm(r.logged_by)||'Supervisor',stand:r.stand_no||r.stand,floor:r.floor,kind:+r.out_of_range?'oor':'temp',txt:+r.out_of_range?(r.out_detail||'Out of range'):(r.readings||r.item||''),iss:String(r.issues||'').trim()}));
 try{const c=CO();if(c.status==='ok')c.data.filter(r=>(!date||r.event_date===date)&&(!s.floor||r.floor===s.floor)).forEach(r=>items.push({ts:r.ts,time:r.time,who:xNm(r.supervisor)||'Supervisor',stand:r.stand_no||r.stand,floor:r.floor,kind:'close',txt:(r.pct!=null?r.pct+'% of the checklist':'')+(r.standard==='Yes'?' · closed to standard':r.standard==='No'?' · not to standard':'')}));}catch(e){}
 const cnt={all:items.length,temp:items.filter(i=>i.kind==='temp').length,oor:items.filter(i=>i.kind==='oor').length,close:items.filter(i=>i.kind==='close').length};
 const chips=mk('div','x-chips');[['all','All'],['temp','Temps'],['oor','Out of range'],['close','Close-outs']].forEach(([k,l])=>{const b=mk('button','cc-tn'+(ft===k?' on':''),l+' · '+cnt[k]);b.type='button';b.setAttribute('aria-pressed',ft===k?'true':'false');b.onclick=()=>dash.setParams({xff:k==='all'?null:k,xfn:null});chips.append(b);});el.append(chips);
 if(ft!=='all')items=items.filter(i=>i.kind===ft);items.sort((a,b)=>a.ts<b.ts?1:-1);
 if(!items.length){el.append(mk('div','cc-empty','Nothing here yet for this event.'));return;}
 const sk='hrs-feed-seen-'+(g||'all');const seen=xLS.get(sk,'');const nNew=items.filter(i=>seen&&i.ts>seen).length;
 if(nNew){const nb=mk('button','x-newb',nNew+' new since you last looked · mark as seen');nb.type='button';nb.onclick=()=>{xLS.set(sk,items[0].ts);xBump('xfr');};el.append(nb);}else if(!seen&&items[0])xLS.set(sk,items[0].ts);
 const ul=mk('ul','x-feed');let lastH=null;let shownDiv=false;
 items.slice(0,lim).forEach(i=>{const h=String(i.ts||'').slice(0,13);if(h!==lastH){lastH=h;const m=String(i.time||'').match(/(\d+):\d+\s*(AM|PM)/i);ul.append(mk('li','x-hr',m?m[1]+' '+m[2].toUpperCase():''));}
  if(seen&&!shownDiv&&i.ts<=seen&&nNew){shownDiv=true;ul.append(mk('li','x-div','Seen before'));}
  const li=mk('li','x-it '+i.kind+(seen&&i.ts>seen?' new':''));const av=mk('span','x-av',xInit(i.who));av.style.background=(CC.FC[i.floor]||'#7C86A6');
  const b=mk('div','x-ib');const l1=mk('div','x-l1');l1.append(mk('b',null,i.who),document.createTextNode(i.kind==='close'?' sent a close-out for ':i.kind==='oor'?' logged out of range at ':' logged temps at '),mk('b',null,String(i.stand||'')));
  const l2=mk('div','x-l2',(i.kind==='oor'?'⚠️ ':i.kind==='close'?'✓ ':'')+i.txt);b.append(l1,l2);if(i.iss&&!/^(no issues?|n\/?a|none|good|everything is good)$/i.test(i.iss))b.append(mk('div','x-q','“'+i.iss+'”'));
  li.append(av,b,mk('small','x-tm',i.time||''));li.tabIndex=0;li.onclick=()=>{if(window.ccStand)ccStand(i.stand);};li.onkeydown=(e)=>{if(e.key==='Enter'&&window.ccStand)ccStand(i.stand);};ul.append(li);});
 el.append(ul);
 if(items.length>lim){const m=mk('button','tk-add','Show more ('+(items.length-lim)+')');m.type='button';m.onclick=()=>dash.setParams({xfn:String(lim+25)});el.append(m);}
});

/* ---------- Season heatmap ---------- */
dash.draw('xheat',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok'){el.append(mk('div','cc-empty','Loading…'));return;}
 const rows=d.data.filter(r=>r.event_date&&r.event_date!=='2026-11-25');if(!rows.length){el.append(mk('div','cc-empty','No events yet.'));return;}
 const allSt=new Set(rows.map(r=>r.stand_no).filter(Boolean)).size||1;const ev=new Map();
 rows.forEach(r=>{let e=ev.get(r.event_date);if(!e){e={date:r.event_date,game:r.game,st:new Set(),logs:0,oor:0};ev.set(r.event_date,e);}if(r.stand_no)e.st.add(r.stand_no);e.logs++;if(+r.out_of_range)e.oor++;});
 const dates=[...ev.keys()].sort();const first=new Date(dates[0]+'T12:00:00');const today=new Date(CC.today()+'T12:00:00');const last=today>new Date(dates[dates.length-1]+'T12:00:00')?today:new Date(dates[dates.length-1]+'T12:00:00');
 const start=new Date(first.getFullYear(),first.getMonth(),1,12);const end=new Date(last.getFullYear(),last.getMonth()+1,0,12);
 const p=dash.params();const pick=p.xhd||'';const lvl=v=>v<=0?0:v<0.4?1:v<0.55?2:v<0.7?3:4;
 const wrap=mk('div','x-hm');const months=mk('div','x-hmm');
 for(let m=new Date(start);m<=end;m=new Date(m.getFullYear(),m.getMonth()+1,1,12)){const box=mk('div','x-mo');box.append(mk('div','x-mt',m.toLocaleDateString('en-US',{month:'long',year:'numeric'})));
  const grid=mk('div','x-grid');['S','M','T','W','T','F','S'].forEach(w=>grid.append(mk('span','x-wd',w)));
  for(let i=0;i<m.getDay();i++)grid.append(mk('span','x-c x-blank'));
  const dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  for(let dd=1;dd<=dim;dd++){const ds=m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0')+'-'+String(dd).padStart(2,'0');const e=ev.get(ds);const v=e?e.st.size/allSt:0;
   const c=mk(e?'button':'span','x-c l'+(e?lvl(v):0)+(ds===CC.today()?' today':'')+(pick===ds?' pick':''),String(dd));
   if(e){c.type='button';const lab=CC.day(ds)+' · '+e.game+' · '+e.st.size+' stands ('+Math.round(v*100)+'%) · '+e.logs+' logs'+(e.oor?' · '+e.oor+' out of range':'');c.title=lab;c.setAttribute('aria-label',lab);c.onclick=()=>dash.setParams({xhd:pick===ds?null:ds});}
   grid.append(c);}
  box.append(grid);months.append(box);}
 wrap.append(months);
 const lg=mk('div','x-lg');lg.append(mk('span',null,'Less'));[1,2,3,4].forEach(k=>lg.append(mk('i','x-c l'+k)));lg.append(mk('span',null,'More stands logged'));wrap.append(lg);
 const e=ev.get(pick);const rd=mk('div','x-rd');
 if(e){const v=Math.round(e.st.size/allSt*100);rd.append(mk('b',null,e.game),mk('span',null,CC.day(e.date)+' · '+e.st.size+' of '+allSt+' stands ('+v+'%) · '+e.logs+' temp logs · '+e.oor+' out of range'));const go=mk('button','tk-btn pr','Open this event');go.type='button';go.onclick=()=>dash.setParams({game:e.game,xhd:null});rd.append(go);}
 else{const tot=[...ev.values()];const best=tot.slice().sort((a,b)=>b.st.size-a.st.size)[0];rd.append(mk('b',null,tot.length+' events'),mk('span',null,'Best: '+CC.short(best.game)+' with '+best.st.size+' stands. Tap a day to see it.'));}
 wrap.append(rd);el.append(wrap);
});
})();

/* ---------- UI kit: KPI cards, bottom nav, ⌘K search, toasts ---------- */
(function(){
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const bump=(k)=>dash.setParams({[k]:String((+(dash.params()[k]||0))+1)});
const nm=(n)=>String(n||'').trim().replace(/\s+/g,' ').split(' ').map(w=>w?w[0].toUpperCase()+w.slice(1).toLowerCase():w).join(' ');
const curTab=()=>{const s=[...document.querySelectorAll('section.cc-tab')].find(x=>!x.hidden);return s?s.id:'live';};
const tabs=()=>[...document.querySelectorAll('.cc-nav .cc-tb')].filter(b=>getComputedStyle(b).display!=='none').map(b=>[b.dataset.tab,b.textContent.replace('●','').trim()]);
const go=(id)=>{if(window.ccTab)ccTab(id);dash.setParams({xnm:null,xk:null});bump('xnv');try{window.scrollTo({top:0,behavior:'smooth'});}catch(e){}};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.cc-nav .cc-tb'))setTimeout(()=>bump('xnv'),60);});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&String(e.key).toLowerCase()==='k'){e.preventDefault();dash.setParams({xk:dash.params().xk?null:'1'});}else if(e.key==='Escape'&&dash.params().xk){dash.setParams({xk:null});}});

/* toasts */
window.__xt=window.__xt||[];
window.xToast=(msg,kind,undo)=>{const id=Date.now()+Math.random();window.__xt.push({id,msg,kind:kind||'ok',undo});if(window.__xt.length>4)window.__xt.shift();bump('xtr');setTimeout(()=>{window.__xt=window.__xt.filter(t=>t.id!==id);bump('xtr');},4200);};
if(window.ccCopy&&!window.ccCopy.__x){const o=window.ccCopy;window.ccCopy=async(b,t)=>{await o(b,t);if(b.classList.contains('done'))xToast('Message copied · paste it in WhatsApp','ok');};window.ccCopy.__x=1;}
dash.draw('xtoast',(el)=>{el.replaceChildren();(window.__xt||[]).forEach(t=>{const d=mk('div','x-toast '+t.kind);d.setAttribute('role','status');d.append(mk('span','x-ti',t.kind==='bad'?'⚠️':t.kind==='info'?'ℹ️':'✓'),mk('span','x-tm2',t.msg));if(t.undo){const u=mk('button','x-tu','Undo');u.type='button';u.onclick=()=>{t.undo();window.__xt=window.__xt.filter(z=>z.id!==t.id);bump('xtr');};d.append(u);}const c=mk('button','x-tc','✕');c.type='button';c.setAttribute('aria-label','Dismiss');c.onclick=()=>{window.__xt=window.__xt.filter(z=>z.id!==t.id);bump('xtr');};d.append(c);el.append(d);});});
dash.onData(()=>{try{const d=L();if(d.status!=='ok')return;const s=CC.sel(d.data);if(!s.game||CC.dateOf(s.game,d.data)!==CC.today())return;const bad=d.data.filter(r=>r.game===s.game&&+r.out_of_range);const key='hrs-oor-seen-'+s.game;const seen=LS.get(key,null);const ids=bad.map(r=>r.id||r.ts+r.stand);if(seen===null){LS.set(key,ids);return;}const nw=bad.filter(r=>!seen.includes(r.id||r.ts+r.stand));if(nw.length){LS.set(key,ids);nw.slice(0,3).forEach(r=>xToast('Out of range at '+(r.stand_no||r.stand)+': '+(r.out_detail||'')+' · '+nm(r.logged_by),'bad'));}}catch(e){}});

/* trend lines inside the KPI cards */
dash.draw('xspark',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok')return;const k=el.dataset.k;const s=CC.sel(d.data);
 const games=CC.games(d.data).filter(g=>g[1]!=='2026-11-25');let g=s.game||(games.length?games[games.length-1][0]:'');const gi=games.findIndex(x=>x[0]===g);if(gi<1)return;
 const allSt=new Set(d.data.filter(x=>!s.floor||x.floor===s.floor).map(x=>x.stand_no).filter(Boolean)).size||1;
 const val=(gm)=>{const r=d.data.filter(x=>x.game===gm&&(!s.floor||x.floor===s.floor));const st=new Set(r.map(x=>x.stand_no).filter(Boolean)).size;return k==='logs'||k==='sup'?r.length:k==='cov'?st/allSt:k==='stands'?st:k==='out'?r.filter(x=>+x.out_of_range).length:0;};
 const v=games.slice(Math.max(0,gi-7),gi+1).map(x=>val(x[0]));if(v.length<2)return;
 const W=110,H=28,mx=Math.max(...v),mn=Math.min(...v),rg=(mx-mn)||1;const pts=v.map((y,i)=>[+(i*(W/(v.length-1))).toFixed(1),+(H-3-((y-mn)/rg)*(H-6)).toFixed(1)]);
 const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','-3 -3 '+(W+6)+' '+(H+6));svg.setAttribute('class','x-sp');svg.setAttribute('aria-hidden','true');
 const p=document.createElementNS(ns,'polyline');p.setAttribute('points',pts.map(q=>q.join(',')).join(' '));p.setAttribute('pathLength','100');svg.append(p);const lp=pts[pts.length-1];const c=document.createElementNS(ns,'circle');c.setAttribute('cx',lp[0]);c.setAttribute('cy',lp[1]);c.setAttribute('r','3');svg.append(c);el.append(svg);
 el.title='Last '+v.length+' events';});

/* animated KPI cards */
dash.draw('xkpi',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok'){el.append(mk('div','cc-empty','Loading…'));return;}
 const s=CC.sel(d.data);const games=CC.games(d.data).filter(g=>g[1]!=='2026-11-25');let g=s.game||(games.length?games[games.length-1][0]:'');const gi=games.findIndex(x=>x[0]===g);const prev=gi>0?games[gi-1]:null;
 const stat=(gm)=>{const r=d.data.filter(x=>x.game===gm&&(!s.floor||x.floor===s.floor));const date=CC.dateOf(gm,d.data);let co=0;try{const c=CO();if(c.status==='ok')co=new Set(c.data.filter(x=>x.event_date===date&&(!s.floor||x.floor===s.floor)).map(x=>x.stand_no||x.stand)).size;}catch(e){}return {st:new Set(r.map(x=>x.stand_no).filter(Boolean)).size,logs:r.length,oor:r.filter(x=>+x.out_of_range).length,co};};
 const a=stat(g),b=prev?stat(prev[0]):null;const series=k=>games.slice(Math.max(0,gi-7),gi+1).map(x=>stat(x[0])[k]);
 const row=mk('div','x-kpis');
 [['st','Stands logged',false],['logs','Temp logs',false],['oor','Out of range',true],['co','Close-outs',false]].forEach(([k,l,lowGood])=>{const c=mk('div','x-kc');c.dataset.k=k;c.append(mk('div','x-kl',l));const n=mk('div','x-kn');n.style.setProperty('--x-to',a[k]);n.setAttribute('aria-label',String(a[k]));n.dataset.v=a[k];c.append(n);
  if(b){const df=a[k]-b[k];const good=lowGood?df<=0:df>=0;c.append(mk('div','x-kd '+(df===0?'eq':good?'up':'dn'),(df>0?'▲ ':df<0?'▼ ':'= ')+Math.abs(df)+' vs '+CC.day(prev[1])));}else c.append(mk('div','x-kd eq','First event'));
  const v=series(k);if(v.length>1){const W=120,H=30,mx=Math.max(1,...v);const pts=v.map((y,i)=>[+(i*(W/(v.length-1))).toFixed(1),+(H-2-(y/mx)*(H-4)).toFixed(1)]);const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','-3 -3 126 36');svg.setAttribute('class','x-ksp');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(ns,'polyline');p.setAttribute('points',pts.map(q=>q.join(',')).join(' '));p.setAttribute('pathLength','100');svg.append(p);const lp=pts[pts.length-1];const dt=document.createElementNS(ns,'circle');dt.setAttribute('cx',lp[0]);dt.setAttribute('cy',lp[1]);dt.setAttribute('r','2.8');svg.append(dt);c.append(svg);}
  row.append(c);});
 el.append(row);});

/* bottom nav (phone) */
const SV=(d)=>{const ns='http://www.w3.org/2000/svg';const v=document.createElementNS(ns,'svg');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('class','x-svg');v.setAttribute('aria-hidden','true');d.split('|').forEach(p=>{const e=document.createElementNS(ns,'path');e.setAttribute('d',p);v.append(e);});return v;};
const ICON={live:'M3 12h4l2-6 4 12 2-6h6','tasks-tab':'M9 11l3 3 8-8|M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',messages:'M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z','fin-tab':'M12 2v20|M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z|M21 21l-4.3-4.3',more:'M4 6h16|M4 12h16|M4 18h16'};
dash.draw('xbnav',(el)=>{el.replaceChildren();const cur=curTab();const p=dash.params();const main=[['live','Live'],['tasks-tab','Tasks'],['messages','Messages'],['fin-tab','Finance']];
 let open=0,oor=0;try{const ts=LS.get('hrs-tasks-v1',{tasks:{}});open=Object.values(ts.tasks||{}).filter(t=>t.status!=='done').length;}catch(e){}try{const d=L();if(d.status==='ok'){const s=CC.sel(d.data);oor=d.data.filter(r=>r.game===s.game&&+r.out_of_range).length;}}catch(e){}
 const bar=mk('nav','x-bn');bar.setAttribute('aria-label','Main');
 main.forEach(([id,l])=>{const b=mk('button','x-bi'+(cur===id?' on':''));b.type='button';b.setAttribute('aria-current',cur===id?'page':'false');const ic=mk('span','x-bic');ic.append(SV(ICON[id]));b.append(ic,mk('span','x-bil',l));const n=id==='tasks-tab'?open:id==='live'?oor:0;if(n)b.append(mk('span','x-bb'+(id==='live'?' bad':''),String(n)));b.onclick=()=>go(id);bar.append(b);});
 const sb=mk('button','x-bi');sb.type='button';const si=mk('span','x-bic');si.append(SV(ICON.search));sb.append(si,mk('span','x-bil','Search'));sb.onclick=()=>dash.setParams({xk:'1',xnm:null});bar.append(sb);
 const isMain=main.some(m=>m[0]===cur);const mb=mk('button','x-bi'+(!isMain?' on':''));mb.type='button';const mi=mk('span','x-bic');mi.append(SV(ICON.more));mb.append(mi,mk('span','x-bil','More'));mb.onclick=()=>dash.setParams({xnm:p.xnm?null:'1'});bar.append(mb);
 if(p.xnm){const ov=mk('div','x-sheet-ov');ov.onclick=()=>dash.setParams({xnm:null});const sh=mk('div','x-sheet');sh.append(mk('div','x-grab'),mk('h3',null,'All sections'));const gl=mk('div','x-sgrid');tabs().filter(t=>!main.some(m=>m[0]===t[0])).forEach(([id,l])=>{const b=mk('button','x-sbtn'+(cur===id?' on':''),l);b.type='button';b.onclick=()=>go(id);gl.append(b);});sh.append(gl);const tb=document.querySelector('.cc-thm');if(tb){const isLt=!!document.querySelector('.cc.lt');const t=mk('button','x-sbtn x-wide',isLt?'🌙 Switch to blue':'☀️ Switch to light');t.type='button';t.onclick=()=>{tb.click();dash.setParams({xnm:null});};sh.append(t);}el.append(ov,sh);}
 el.append(bar);
});

/* ⌘K search */
dash.draw('xcmd',(el)=>{el.replaceChildren();const p=dash.params();
 const fab=mk('button','x-kfab');fab.type='button';fab.setAttribute('aria-label','Search everything');fab.append(mk('span',null,'🔍'),mk('span','x-kft','Search'),mk('kbd',null,/Mac/.test(navigator.platform)?'⌘K':'Ctrl K'));fab.onclick=()=>dash.setParams({xk:'1'});el.append(fab);
 if(!p.xk)return;const d=L();const rows=d.status==='ok'?d.data:[];
 const items=[];tabs().forEach(([id,l])=>items.push({g:'Go to',t:l,k:l,run:()=>go(id)}));
 const st=new Map();rows.forEach(r=>{const sn=r.stand_no;if(sn&&!st.has(sn))st.set(sn,r.stand);});[...st].sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).forEach(([sn,name])=>items.push({g:'Stands',t:sn+(name&&name!==sn?' · '+name:''),k:sn+' '+name,run:()=>{dash.setParams({xk:null});if(window.ccTab)ccTab('live');setTimeout(()=>window.ccStand&&ccStand(sn),60);}}));
 const sp=new Map();rows.forEach(r=>{const n=CC.nm(r.logged_by);if(n)sp.set(n,(sp.get(n)||0)+1);});[...sp].sort((a,b)=>b[1]-a[1]).forEach(([n,c])=>items.push({g:'Supervisors',t:nm(n),sub:c+' logs',k:n,run:()=>{dash.setParams({sup:n,xk:null});if(window.ccTab)ccTab('live');}}));
 try{const ts=LS.get('hrs-tasks-v1',{tasks:{}});Object.values(ts.tasks||{}).filter(t=>t.status!=='done').forEach(t=>items.push({g:'Tasks',t:t.title||'(no title)',sub:t.stand||'',k:(t.title||'')+' '+(t.stand||'')+' '+(t.why||''),run:()=>{if(window.ccTab)ccTab('tasks-tab');dash.setParams({tko:String(t.id),xk:null});}}));}catch(e){}
 items.push({g:'Actions',t:'Switch light / blue theme',k:'theme dark light blue color',run:()=>{dash.setParams({xk:null});const b=document.querySelector('.cc-thm');if(b)b.click();}});
 items.push({g:'Actions',t:'New task',k:'new task add todo',run:()=>{if(window.ccTab)ccTab('tasks-tab');dash.setParams({tko:'new',tks:'todo',xk:null});}});
 const ov=mk('div','x-kov');ov.onclick=()=>dash.setParams({xk:null});const box=mk('div','x-kbox');box.setAttribute('role','dialog');box.setAttribute('aria-label','Search');
 const inp=document.createElement('input');inp.className='x-kin';inp.placeholder='Search stands, supervisors, tasks, sections…';inp.setAttribute('aria-label','Search');inp.autocomplete='off';
 const list=mk('ul','x-kl2');let sel=0;const lis=[];let lastG=null;
 items.forEach((it,i)=>{if(it.g!==lastG){lastG=it.g;const h=mk('li','x-kg',it.g);h.dataset.g=it.g;list.append(h);}const li=mk('li','x-kit');li.dataset.k=(it.k+' '+it.t).toLowerCase();li.dataset.g=it.g;li.append(mk('span','x-kt',it.t));if(it.sub)li.append(mk('small',null,it.sub));li.onclick=()=>it.run();li.onmouseenter=()=>{sel=lis.filter(x=>x.style.display!=='none').indexOf(li);paint();};list.append(li);lis.push(li);li.__run=it.run;});
 const vis=()=>lis.filter(x=>x.style.display!=='none');const paint=()=>{const v=vis();v.forEach((x,i)=>x.classList.toggle('on',i===sel));const o=v[sel];if(o&&o.scrollIntoView)o.scrollIntoView({block:'nearest'});};
 const filt=()=>{const q=inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let n=0;const gs={};lis.forEach(li=>{const ok=!q.length||q.every(w=>li.dataset.k.includes(w));const show=ok&&(q.length||li.dataset.g==='Go to'||li.dataset.g==='Actions'||li.dataset.g==='Tasks'||(n<40));li.style.display=show?'':'none';if(show){n++;gs[li.dataset.g]=1;}});list.querySelectorAll('.x-kg').forEach(h=>h.style.display=gs[h.dataset.g]?'':'none');empty.style.display=n?'none':'';sel=0;paint();};
 const empty=mk('div','x-kempty','Nothing found.');empty.style.display='none';
 inp.oninput=filt;inp.onkeydown=(e)=>{const v=vis();if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(v.length-1,sel+1);paint();}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);paint();}else if(e.key==='Enter'){e.preventDefault();const o=v[sel];if(o)o.__run();}};
 const foot=mk('div','x-kfoot','↑↓ to move · Enter to open · Esc to close');
 box.append(inp,list,empty,foot);el.append(ov,box);filt();setTimeout(()=>{try{inp.focus();}catch(e){}},30);
});
})();
