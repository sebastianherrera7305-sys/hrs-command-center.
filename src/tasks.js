
const TK_KEY='hrs-tasks-v1';
const TK_COLS=[['todo','To do'],['doing','In progress'],['done','Done']];
const TK_TEAM={mt:['Maintenance','#E8590C'],cl:['Cleaning','#0CA678'],st:['Stand staff','#5B74E0'],bv:['Beverage','#AE3EC9'],ic:['Ice machine','#1098AD'],mg:['Management','#5C6784']};
const TK_PRIO={1:['Low',''],2:['Medium','!'],3:['High','!!'],4:['Urgent','!!!']};
const tkLoad=()=>{try{const s=JSON.parse(localStorage.getItem(TK_KEY)||'null');if(s&&s.tasks)return s;}catch(e){}return {seq:0,tasks:{},auto:{}};};
const tkSave=(s)=>{try{localStorage.setItem(TK_KEY,JSON.stringify(s));}catch(e){}};
const tkKey=(j,ev)=>[ev,j.sn||j.stand,j.job].join('|');
const tkRefresh=()=>dash.setParams({tkr:String((+(dash.params().tkr||0))+1)});
const tkDay=(d)=>{if(!d)return '';const t=new Date(d+'T12:00:00');return t.toLocaleDateString([], {month:'short',day:'numeric'});};
const tkToday=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');};
const tkSeed=(s)=>{let jobs=null;try{const r=typeof wkJobs==='function'?wkJobs():null;jobs=r?(Array.isArray(r)?r:r.J):null;}catch(e){jobs=null;}if(!jobs||!jobs.length)return false;
 const d=L();const sel=d.status==='ok'?CC.sel(d.data):{};const ev=sel.game||'';let added=false;
 jobs.forEach(j=>{const k=tkKey(j,ev);if(s.auto[k])return;s.seq+=1;const id=s.seq;
  s.tasks[id]={id,title:j.job,stand:j.stand||j.sn||'',team:j.team||'st',status:'todo',prio:j.team==='mt'||j.team==='ic'?3:2,due:'',note:j.what||'',src:j.src||'',ev,auto:true,created:Date.now()};s.auto[k]=id;added=true;});
 return added;};
const tkMove=(id,st)=>{const s=tkLoad();if(!s.tasks[id])return;s.tasks[id].status=st;s.tasks[id].doneAt=st==='done'?Date.now():null;tkSave(s);tkRefresh();};
const tkPatch=(id,o)=>{const s=tkLoad();if(!s.tasks[id])return;Object.assign(s.tasks[id],o);tkSave(s);tkRefresh();};
const tkDel=(id)=>{const s=tkLoad();delete s.tasks[id];tkSave(s);dash.setParams({tko:null});tkRefresh();};
const tkNew=(o)=>{const s=tkLoad();s.seq+=1;const id=s.seq;s.tasks[id]=Object.assign({id,title:'',stand:'',team:'st',status:'todo',prio:2,due:'',note:'',src:'Manual',ev:'',auto:false,created:Date.now()},o,{id});tkSave(s);tkRefresh();return id;};
const tkTeamPill=(t)=>{const m=TK_TEAM[t]||['Other','#5C6784'];const p=mk('span','tk-lb',m[0]);p.style.background=m[1];return p;};
const tkDue=(t)=>{if(!t.due)return null;const over=t.status!=='done'&&t.due<tkToday();const e=mk('span','tk-due'+(over?' over':''),'📅 '+tkDay(t.due));e.title=over?'Overdue':'Due date';return e;};
const tkCard=(t)=>{const c=mk('div','tk-card'+(t.status==='done'?' is-done':''));c.tabIndex=0;c.setAttribute('role','button');c.dataset.id=t.id;
 const top=mk('div','tk-top');const idl=mk('span','tk-id');const ck=mk('span','tk-ck'+(t.status==='done'?' on':''),t.status==='done'?'✓':'');idl.append(ck,document.createTextNode('#'+t.id));top.append(idl);const du=tkDue(t);if(du)top.append(du);
 c.append(top,mk('h4',null,t.title||'(no title)'));if(t.stand)c.append(mk('div','tk-proj',t.stand));
 const ft=mk('div','tk-ft');ft.append(tkTeamPill(t.team));const pr=TK_PRIO[t.prio];if(pr&&pr[1])ft.append(mk('span','tk-pr p'+t.prio,pr[1]+' '+pr[0]));if(t.src)ft.append(mk('span','tk-src',t.src));c.append(ft);
 const nav=mk('div','tk-nav');const ix=TK_COLS.findIndex(x=>x[0]===t.status);
 if(ix>0){const b=mk('button','tk-mv','‹ '+TK_COLS[ix-1][1]);b.type='button';b.onclick=(e)=>{e.stopPropagation();tkMove(t.id,TK_COLS[ix-1][0]);};nav.append(b);}
 if(ix<TK_COLS.length-1){const b=mk('button','tk-mv nx',TK_COLS[ix+1][1]+' ›');b.type='button';b.onclick=(e)=>{e.stopPropagation();tkMove(t.id,TK_COLS[ix+1][0]);};nav.append(b);}
 c.append(nav);const open=()=>dash.setParams({tko:String(t.id)});c.onclick=open;c.onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();open();}};
 c.draggable=true;c.ondragstart=(e)=>{e.dataTransfer.setData('text/plain',String(t.id));c.classList.add('drag');};c.ondragend=()=>c.classList.remove('drag');return c;};
const tkForm=(t,isNew,onDone)=>{const f=mk('form','tk-form');const row=(lab,el)=>{const l=mk('label','tk-fl');l.append(mk('span',null,lab),el);return l;};
 const ti=document.createElement('input');ti.value=t.title||'';ti.required=true;ti.placeholder='What needs to be done?';
 const sd=document.createElement('input');sd.value=t.stand||'';sd.placeholder='e.g. 319A';
 const tm=document.createElement('select');Object.entries(TK_TEAM).forEach(([k,v])=>{const o=document.createElement('option');o.value=k;o.textContent=v[0];if(k===t.team)o.selected=true;tm.append(o);});
 const pr=document.createElement('select');Object.entries(TK_PRIO).forEach(([k,v])=>{const o=document.createElement('option');o.value=k;o.textContent=v[0];if(+k===+t.prio)o.selected=true;pr.append(o);});
 const st=document.createElement('select');TK_COLS.forEach(([k,v])=>{const o=document.createElement('option');o.value=k;o.textContent=v;if(k===t.status)o.selected=true;st.append(o);});
 const du=document.createElement('input');du.type='date';du.value=t.due||'';
 const no=document.createElement('textarea');no.rows=3;no.value=t.note||'';no.placeholder='Notes';
 f.append(row('Task',ti));const g=mk('div','tk-fg');g.append(row('Stand',sd),row('Team',tm),row('Priority',pr),row('Status',st),row('Due',du));f.append(g,row('Notes',no));
 const bt=mk('div','tk-fb');const sv=mk('button','tk-btn pr',isNew?'Add task':'Save');sv.type='submit';bt.append(sv);
 const cx=mk('button','tk-btn','Cancel');cx.type='button';cx.onclick=()=>onDone(null);bt.append(cx);
 if(!isNew){const dl=mk('button','tk-btn del','Delete');dl.type='button';dl.onclick=()=>tkDel(t.id);bt.append(dl);}
 f.append(bt);f.onsubmit=(e)=>{e.preventDefault();const v=ti.value.trim();if(!v){ti.focus();return;}onDone({title:v,stand:sd.value.trim(),team:tm.value,prio:+pr.value,status:st.value,due:du.value,note:no.value.trim()});};
 setTimeout(()=>{try{ti.focus();}catch(e){}},30);return f;};
dash.draw('tasks',(el)=>{el.replaceChildren();const d=L();if(d.status!=='ok'){el.append(mk('div','cc-empty','Loading…'));return;}
 const p=dash.params();const s=tkLoad();if(tkSeed(s))tkSave(s);const view=p.tkv||'kanban';const team=p.tkt||'';
 const all=Object.values(s.tasks).sort((a,b)=>(b.prio-a.prio)||(a.id-b.id));const list=all.filter(t=>!team||t.team===team);
 const bar=mk('div','tk-bar');const vs=mk('div','tk-vs');[['kanban','Kanban'],['list','List']].forEach(([k,l])=>{const b=mk('button','tk-v'+(view===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',view===k?'true':'false');b.onclick=()=>dash.setParams({tkv:k==='kanban'?null:k});vs.append(b);});
 const tf=mk('div','tk-tf');const mkc=(k,l)=>{const b=mk('button','cc-tn'+(team===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',team===k?'true':'false');b.onclick=()=>dash.setParams({tkt:k||null});tf.append(b);};
 mkc('','All · '+all.filter(t=>t.status!=='done').length+' open');Object.entries(TK_TEAM).forEach(([k,v])=>{const n=all.filter(t=>t.team===k&&t.status!=='done').length;if(n||team===k)mkc(k,v[0]+' · '+n);});
 const nb=mk('button','tk-btn pr','+ New task');nb.type='button';nb.onclick=()=>dash.setParams({tko:'new',tks:'todo'});bar.append(vs,tf,nb);el.append(bar);
 el.append(mk('p','tk-note','Jobs from the close-outs and the issues reported in the temp logs show up here by themselves. Tasks are saved on this device.'));
 if(p.tko){const isNew=p.tko==='new';const t=isNew?{status:p.tks||'todo',team:team||'st',prio:2}:s.tasks[p.tko];
  if(t){const m=mk('div','tk-modal');const h=mk('div','tk-mh');h.append(mk('h3',null,isNew?'New task':'Task #'+t.id+(t.auto&&t.ev?' · '+t.ev:'')));const x=mk('button','cc-x','✕ Close');x.type='button';x.onclick=()=>dash.setParams({tko:null,tks:null});h.append(x);m.append(h);
   m.append(tkForm(t,isNew,(o)=>{if(!o){dash.setParams({tko:null,tks:null});return;}if(isNew){tkNew(o);dash.setParams({tko:null,tks:null});}else{tkPatch(t.id,o);dash.setParams({tko:null});}}));el.append(m);}}
 if(!all.length){el.append(mk('div','cc-empty','No tasks yet. Use “+ New task”, or pick an event with close-outs or reported issues.'));return;}
 if(view==='list'){const tb=document.createElement('table');tb.className='tk-list';const hr=tb.createTHead().insertRow();['','#','Task','Stand','Team','Due','Status'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th);});const bd=tb.createTBody();
  list.sort((a,b)=>(a.status==='done')-(b.status==='done')||(b.prio-a.prio)||(a.id-b.id)).forEach(t=>{const r=bd.insertRow();r.className=t.status==='done'?'is-done':'';
   const c0=r.insertCell();const cb=document.createElement('input');cb.type='checkbox';cb.checked=t.status==='done';cb.setAttribute('aria-label','Done: '+t.title);cb.onclick=(e)=>e.stopPropagation();cb.onchange=()=>tkMove(t.id,cb.checked?'done':'todo');c0.append(cb);
   r.insertCell().textContent='#'+t.id;const c2=r.insertCell();c2.className='tt';c2.textContent=t.title;const pr=TK_PRIO[t.prio];if(pr&&pr[1])c2.append(mk('span','tk-pr p'+t.prio,pr[1]));
   r.insertCell().textContent=t.stand||'';r.insertCell().append(tkTeamPill(t.team));const c5=r.insertCell();const du=tkDue(t);if(du)c5.append(du);r.insertCell().textContent=(TK_COLS.find(c=>c[0]===t.status)||['',''])[1];
   r.tabIndex=0;r.onclick=()=>dash.setParams({tko:String(t.id)});r.onkeydown=(e)=>{if(e.key==='Enter')dash.setParams({tko:String(t.id)});};});
  const w=mk('div','tk-lw');w.append(tb);el.append(w);return;}
 const board=mk('div','tk-board');TK_COLS.forEach(([k,l])=>{const col=mk('div','tk-col');col.dataset.st=k;const items=list.filter(t=>t.status===k);if(k==='done')items.sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const h=mk('div','tk-ch');h.append(mk('h3',null,l),mk('span','tk-n',String(items.length)));col.append(h);const body=mk('div','tk-cb');items.forEach(t=>body.append(tkCard(t)));col.append(body);
  const ad=mk('button','tk-add','+ Add a task');ad.type='button';ad.onclick=()=>dash.setParams({tko:'new',tks:k});col.append(ad);
  col.ondragover=(e)=>{e.preventDefault();col.classList.add('over');};col.ondragleave=()=>col.classList.remove('over');col.ondrop=(e)=>{e.preventDefault();col.classList.remove('over');const id=e.dataTransfer.getData('text/plain');if(id)tkMove(id,k);};
  board.append(col);});el.append(board);});
