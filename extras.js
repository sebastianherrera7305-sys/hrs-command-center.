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
 el.append(ol);
 if(!p.doors){const n=mk('p','x-note','Doors at '+xFmt(d0)+'. Change it in Messages → “Doors open at”.');el.append(n);}
});

/* ---------- Live activity feed ---------- */
dash.draw('xfeed',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok'){el.append(mk('div','cc-empty','Loading…'));return;}
 const {g,date,s}=xEvent(d.data);const p=dash.params();const ft=p.xff||'all';const lim=+(p.xfn||25);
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
