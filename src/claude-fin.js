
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
const tkHist=(t,txt)=>{t.hist=t.hist||[];t.hist.push({at:Date.now(),txt});};
const tkMove=(id,st)=>{const s=tkLoad();if(!s.tasks[id])return;tkHist(s.tasks[id],'Moved to '+((TK_COLS.find(c=>c[0]===st)||['',st])[1]));const _prev=s.tasks[id].status;s.tasks[id].status=st;s.tasks[id].doneAt=st==='done'?Date.now():null;tkSave(s);tkRefresh();if(window.xToast&&_prev!==st)xToast('Task #'+id+' moved to '+((TK_COLS.find(c=>c[0]===st)||['',st])[1]),'ok',()=>{const s2=tkLoad();if(s2.tasks[id]){s2.tasks[id].status=_prev;s2.tasks[id].doneAt=null;tkSave(s2);tkRefresh();}});};
const tkPatch=(id,o)=>{const s=tkLoad();if(!s.tasks[id])return;if(!o.__q)tkHist(s.tasks[id],'Edited');delete o.__q;Object.assign(s.tasks[id],o);tkSave(s);tkRefresh();};
const tkDel=(id)=>{const s=tkLoad();delete s.tasks[id];tkSave(s);dash.setParams({tko:null});tkRefresh();};
const tkNew=(o)=>{const s=tkLoad();s.seq+=1;const id=s.seq;s.tasks[id]=Object.assign({id,title:'',stand:'',team:'st',status:'todo',prio:2,due:'',note:'',src:'Manual',ev:'',auto:false,created:Date.now()},o,{id});tkSave(s);tkRefresh();return id;};
const tkTeamPill=(t)=>{const m=TK_TEAM[t]||['Other','#5C6784'];const p=mk('span','tk-lb',m[0]);p.style.background=m[1];return p;};
const tkDue=(t)=>{if(!t.due)return null;const over=t.status!=='done'&&t.due<tkToday();const e=mk('span','tk-due'+(over?' over':''),'📅 '+tkDay(t.due));e.title=over?'Overdue':'Due date';return e;};
const TK_JUNK=/^(no issues?|no issue|none|n\/?a|na|good|ok|okay|fine|everything (is )?(good|fine|ok|working)|all good|working( fine| good| very good)?|it.?s working.*|temperature taken.*)$/i;
const tkSrc=(t)=>{try{const d=L();if(d.status!=='ok')return [];const rep=String(t.note0||t.note||'').replace(/^(Reported|Out of range):\s*/i,'').trim().toLowerCase();const st=String(t.stand||'').trim().toLowerCase();
  return d.data.filter(x=>String(x.stand||'').trim().toLowerCase()===st&&(!t.ev||x.game===t.ev)&&(String(x.issues||'').toLowerCase().includes(rep)||String(x.out_detail||'').toLowerCase().includes(rep)));}catch(e){return [];}};
const tkWho=(rows)=>{const n=[...new Set(rows.map(x=>String(x.logged_by||'').replace(/\s+/g,' ').trim()).filter(Boolean))];return n.length?n.join(' and '):'the supervisor';};
const tkWhen=(rows)=>{const ts=[...new Set(rows.map(x=>x.time).filter(Boolean))];return ts.length?' at '+ts.join(', '):'';};
const tkDetail=(t)=>{const n=String(t.note0||t.note||'');const st=t.stand||'this stand';const rows=tkSrc(t);const who=tkWho(rows),when=tkWhen(rows);const ev=t.ev?' ('+t.ev+')':'';
 const full=[...new Set(rows.map(x=>String(x.issues||'').replace(/(reach-?in cooler|prep cooler|walk-?in cooler|walk-?in freezer)/gi,'').replace(/^[\s,|/.-]+|[\s,|/.-]+$/g,'').replace(/\s*[,|]\s*[,|]\s*/g,', ').trim()).filter(Boolean))].join(' / ');const temps=[...new Set(rows.map(x=>String(x.readings||'').trim()).filter(Boolean))].join(' / ');
 if(/^Out of range:/i.test(n)){const what=n.replace(/^Out of range:\s*/i,'');const m=what.match(/^(.*?)\s+(\d+(?:\.\d+)?)°F/);const food=m?m[1]:what,deg=m?+m[2]:null;
  return {title:food+' at '+(deg!=null?deg+'°F':'low temp')+' · '+st,why:who+' logged '+what+when+ev+'. '+(deg!=null?'That is '+(135-deg)+'°F below the 135°F hot holding minimum.':'Below the 135°F hot holding minimum.')+(temps&&temps!==what?' Other temps in that log: '+temps+'.':''),
   steps:['Go to '+st+' and take the temperature of the '+food.toLowerCase()+' now.','Ask '+who+' how long it sat below 135°F. Less than 2 hours: reheat to 165°F. More than 2 hours or not sure: throw it out.','Check the warmer at '+st+'. If it is not holding heat, open a work order.','Have '+who+' log the new temperature in the HACCP form.']};}
 const rep=n.replace(/^Reported:\s*/i,'').trim();const m=String(t.title||'').match(/^(?:Work order: check the|Check the) (.+?)(?: \(| at |$)/i);
 if(m&&/cooler|freezer|fridge|reach|walk|prep/i.test(m[1])){const eq=m[1];const fz=/freezer/i.test(eq);const lim=fz?'0°F or below':'41°F or below';const cnt=rows.length>1?' ('+rows.length+' times)':'';
  return {title:eq.charAt(0).toUpperCase()+eq.slice(1)+' · '+st,why:who+' marked the '+eq+' as an issue'+when+ev+cnt+'.'+(full?' Their note: “'+full+'”.':' They did not write what is wrong.'),
   steps:['Ask '+who+' what is wrong with the '+eq+' at '+st+'.','Check its thermometer: it must read '+lim+'.','If it is not holding temperature: move the food to a working unit and send a work order to maintenance for '+st+'.','If it is fine: write down the reading here and mark it done.']};}
 return {title:'“'+rep+'” · '+st,why:who+' wrote “'+(full||rep)+'”'+when+ev+'. It does not say which equipment or what is wrong.',steps:['Ask '+who+' what they meant by “'+rep+'”.','If it is broken equipment at '+st+': create a work order.','If it is nothing: mark it done.']};};
const tkFix=(s)=>{let ch=false;Object.values(s.tasks).forEach(t=>{if(!t.auto||t.v===3)return;if(t.v===2&&!t.note0){const ti=String(t.title||'');let m;if(/^Hot holding below/i.test(ti)&&(m=String(t.note||'').match(/logged (.*?)\. Hot/)))t.note0='Out of range: '+m[1];else if((m=ti.match(/^Check the (.+?) at /)))t.note0='Reported: '+m[1];else if((m=ti.match(/^Ask the supervisor what “(.+?)” means/)))t.note0='Reported: '+m[1];}const rep=String(t.note||'').replace(/^Reported:\s*/i,'').trim();
  if(/^Reported:/i.test(t.note||'')&&(!rep||TK_JUNK.test(rep))){delete s.tasks[t.id];ch=true;return;}
  const d=tkDetail(t);if(/^Out of range:/i.test(t.note||''))t.prio=3;t.title=d.title;t.why=d.why;t.steps=d.steps;t.note0=t.note0||t.note;t.note=d.why+'\n\nWhat to do:\n'+d.steps.map((x,i)=>(i+1)+'. '+x).join('\n');t.v=3;ch=true;});return ch;};
const TK_FL={'100':['Floor 100','f1'],'200':['Floor 200','f2'],'300':['Floor 300','f3']};
const tkFloor=(t)=>{const m=String(t.stand||'').match(/\b([123])\d\d[A-Za-z]?\b/);return m?m[1]+'00':'';};
const tkFloorPill=(f)=>{const v=TK_FL[f];return v?mk('span','tk-fp '+v[1],v[0]):mk('span','tk-fp f0','No floor');};
const tkCard=(t)=>{const _f=tkFloor(t);const c=mk('div','tk-card '+((TK_FL[_f]||['','f0'])[1])+(t.status==='done'?' is-done':''));c.tabIndex=0;c.setAttribute('role','button');c.dataset.id=t.id;
 const top=mk('div','tk-top');const idl=mk('span','tk-id');const ck=mk('span','tk-ck'+(t.status==='done'?' on':''),t.status==='done'?'✓':'');idl.append(ck,document.createTextNode('#'+t.id));top.append(idl);const du=tkDue(t);if(du)top.append(du);
 c.append(top,mk('h4',null,t.title||'(no title)'));if(t.stand)c.append(mk('div','tk-proj',t.stand));if(t.why)c.append(mk('div','tk-why',t.why));else if(t.note&&!t.auto)c.append(mk('div','tk-why',String(t.note).split('\n')[0]));if(t.steps&&t.steps.length){const ol=document.createElement('ol');ol.className='tk-steps';t.steps.forEach(x=>{const li=document.createElement('li');li.textContent=x;ol.append(li);});c.append(ol);}
 const ft=mk('div','tk-ft');ft.append(tkFloorPill(_f),tkTeamPill(t.team));const pr=TK_PRIO[t.prio];if(pr&&pr[1])ft.append(mk('span','tk-pr p'+t.prio,pr[1]+' '+pr[0]));if(t.src)ft.append(mk('span','tk-src',t.src));c.append(ft);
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
 const p=dash.params();const s=tkLoad();const _a=tkSeed(s),_b=tkFix(s);if(_a||_b)tkSave(s);const view=p.tkv||'kanban';const team=p.tkt||'';
 const all=Object.values(s.tasks).sort((a,b)=>(b.prio-a.prio)||(a.id-b.id));const fsel=p.floor||'';const list=all.filter(t=>(!team||t.team===team)&&(!fsel||tkFloor(t)===fsel));
 const bar=mk('div','tk-bar');const vs=mk('div','tk-vs');[['kanban','Kanban'],['list','List']].forEach(([k,l])=>{const b=mk('button','tk-v'+(view===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',view===k?'true':'false');b.onclick=()=>dash.setParams({tkv:k==='kanban'?null:k});vs.append(b);});
 const tf=mk('div','tk-tf');const mkc=(k,l)=>{const b=mk('button','cc-tn'+(team===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',team===k?'true':'false');b.onclick=()=>dash.setParams({tkt:k||null});tf.append(b);};
 mkc('','All · '+all.filter(t=>t.status!=='done').length+' open');Object.entries(TK_TEAM).forEach(([k,v])=>{const n=all.filter(t=>t.team===k&&t.status!=='done').length;if(n||team===k)mkc(k,v[0]+' · '+n);});
 const nb=mk('button','tk-btn pr','+ New task');nb.type='button';nb.onclick=()=>dash.setParams({tko:'new',tks:'todo'});bar.append(vs,tf,nb);el.append(bar);
 {const fr=mk('div','tk-tf tk-flr');const mkf=(k,l,cls)=>{const n=all.filter(t=>t.status!=='done'&&(!team||t.team===team)&&(!k||tkFloor(t)===k)).length;const b=mk('button','cc-tn tk-fb '+cls+(fsel===k?' on':''),l+' · '+n);b.type='button';b.setAttribute('aria-pressed',fsel===k?'true':'false');b.onclick=()=>dash.setParams({floor:k||null});fr.append(b);};mkf('','All floors','f0');mkf('100','Floor 100','f1');mkf('200','Floor 200','f2');mkf('300','Floor 300','f3');el.append(fr);}
 el.append(mk('p','tk-note','Jobs from the close-outs and the issues reported in the temp logs show up here by themselves. Tasks are saved on this device.'));
 if(p.tko){const isNew=p.tko==='new';const t=isNew?{status:p.tks||'todo',team:team||'st',prio:2}:s.tasks[p.tko];const close=()=>dash.setParams({tko:null,tks:null,tke:null});
  if(t){const ov=mk('div','tk-ov');ov.onclick=close;const m=mk('aside','tk-drawer');m.setAttribute('role','dialog');m.setAttribute('aria-label',isNew?'New task':'Task '+t.id);
   const h=mk('div','tk-mh');h.append(mk('h3',null,isNew?'New task':'#'+t.id+(t.ev?' · '+t.ev:'')));const x=mk('button','cc-x','✕ Close');x.type='button';x.onclick=close;h.append(x);m.append(h);
   if(isNew||p.tke){m.append(tkForm(t,isNew,(o)=>{if(!o){if(isNew)close();else dash.setParams({tke:null});return;}if(isNew){tkNew(o);close();}else{tkPatch(t.id,o);dash.setParams({tke:null});}}));}
   else{m.append(mk('h2','tk-dt',t.title||'(no title)'));const pl=mk('div','tk-ft');pl.append(tkFloorPill(tkFloor(t)),tkTeamPill(t.team));const pr=TK_PRIO[t.prio];if(pr&&pr[1])pl.append(mk('span','tk-pr p'+t.prio,pr[1]+' '+pr[0]));if(t.stand)pl.append(mk('span','tk-src',t.stand));m.append(pl);
    const sw=mk('div','tk-sw');TK_COLS.forEach(([k,l])=>{const b=mk('button','cc-tn'+(t.status===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',t.status===k?'true':'false');b.onclick=()=>{if(t.status!==k)tkMove(t.id,k);};sw.append(b);});m.append(sw);
    if(t.why){m.append(mk('h4','tk-dh','Why'),mk('p','tk-dp',t.why));}else if(t.note){m.append(mk('h4','tk-dh','Notes'),mk('p','tk-dp',t.note));}
    if(t.steps&&t.steps.length){const sd=t.sdone||[];const nd=t.steps.filter((_,i)=>sd[i]).length;m.append(mk('h4','tk-dh','What to do · '+nd+' of '+t.steps.length));const ul=mk('ul','tk-chk');
     t.steps.forEach((x,i)=>{const li=mk('li',sd[i]?'on':null);const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!sd[i];cb.id='tks-'+t.id+'-'+i;cb.onchange=()=>{const a=(t.sdone||[]).slice();a[i]=cb.checked;const s2=tkLoad();tkHist(s2.tasks[t.id],(cb.checked?'Checked: ':'Unchecked: ')+x);s2.tasks[t.id].sdone=a;tkSave(s2);tkRefresh();};const lb=document.createElement('label');lb.htmlFor=cb.id;lb.textContent=x;li.append(cb,lb);ul.append(li);});m.append(ul);}
    m.append(mk('h4','tk-dh','Comments'));const cm=mk('ul','tk-cm');(t.comments||[]).forEach(c=>{const li=mk('li');li.append(mk('p',null,c.txt),mk('small',null,new Date(c.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})));cm.append(li);});if(!(t.comments||[]).length)cm.append(mk('li','tk-none','No comments yet.'));m.append(cm);
    const cf=mk('form','tk-cf');const ci=document.createElement('input');ci.placeholder='Add a comment (what you found, who you talked to)…';ci.setAttribute('aria-label','Add a comment');const cb=mk('button','tk-btn pr','Add');cb.type='submit';cf.append(ci,cb);cf.onsubmit=(e)=>{e.preventDefault();const v=ci.value.trim();if(!v)return;const s2=tkLoad();const tt=s2.tasks[t.id];tt.comments=tt.comments||[];tt.comments.push({at:Date.now(),txt:v});tkHist(tt,'Comment added');tkSave(s2);tkRefresh();};m.append(cf);
    m.append(mk('h4','tk-dh','History'));const hl=mk('ul','tk-hl');const hs=[{at:t.created,txt:t.auto?'Created from the '+(t.src||'temp log').toLowerCase():'Created'}].concat(t.hist||[]).filter(z=>z.at);hs.slice().reverse().forEach(z=>{const li=mk('li');li.append(mk('span',null,z.txt),mk('small',null,new Date(z.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})));hl.append(li);});m.append(hl);
    const ac=mk('div','tk-acts');const eb=mk('button','tk-btn','✏️ Edit');eb.type='button';eb.onclick=()=>dash.setParams({tke:'1'});ac.append(eb);m.append(ac);}
   el.append(ov,m);}}
 if(!all.length){el.append(mk('div','cc-empty','No tasks yet. Use “+ New task”, or pick an event with close-outs or reported issues.'));return;}
 if(view==='list'){const tb=document.createElement('table');tb.className='tk-list';const hr=tb.createTHead().insertRow();['','#','Task','Stand','Floor','Team','Due','Status'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th);});const bd=tb.createTBody();
  list.sort((a,b)=>(a.status==='done')-(b.status==='done')||(b.prio-a.prio)||(a.id-b.id)).forEach(t=>{const r=bd.insertRow();r.className=t.status==='done'?'is-done':'';
   const c0=r.insertCell();const cb=document.createElement('input');cb.type='checkbox';cb.checked=t.status==='done';cb.setAttribute('aria-label','Done: '+t.title);cb.onclick=(e)=>e.stopPropagation();cb.onchange=()=>tkMove(t.id,cb.checked?'done':'todo');c0.append(cb);
   r.insertCell().textContent='#'+t.id;const c2=r.insertCell();c2.className='tt';c2.textContent=t.title;if(t.why){const w=mk('div','tk-why',t.why);c2.append(w);}const pr=TK_PRIO[t.prio];if(pr&&pr[1])c2.append(mk('span','tk-pr p'+t.prio,pr[1]));
   r.insertCell().textContent=t.stand||'';r.insertCell().append(tkFloorPill(tkFloor(t)));r.insertCell().append(tkTeamPill(t.team));const c5=r.insertCell();const du=tkDue(t);if(du)c5.append(du);r.insertCell().textContent=(TK_COLS.find(c=>c[0]===t.status)||['',''])[1];
   r.tabIndex=0;r.onclick=()=>dash.setParams({tko:String(t.id)});r.onkeydown=(e)=>{if(e.key==='Enter')dash.setParams({tko:String(t.id)});};});
  const w=mk('div','tk-lw');w.append(tb);el.append(w);return;}
 const board=mk('div','tk-board');TK_COLS.forEach(([k,l])=>{const col=mk('div','tk-col');col.dataset.st=k;const items=list.filter(t=>t.status===k);if(k==='done')items.sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const h=mk('div','tk-ch');h.append(mk('h3',null,l),mk('span','tk-n',String(items.length)));col.append(h);const body=mk('div','tk-cb');items.forEach(t=>body.append(tkCard(t)));col.append(body);
  const ad=mk('button','tk-add','+ Add a task');ad.type='button';ad.onclick=()=>dash.setParams({tko:'new',tks:k});col.append(ad);
  col.ondragover=(e)=>{e.preventDefault();col.classList.add('over');};col.ondragleave=()=>col.classList.remove('over');col.ondrop=(e)=>{e.preventDefault();col.classList.remove('over');const id=e.dataTransfer.getData('text/plain');if(id)tkMove(id,k);};
  board.append(col);});el.append(board);});



const FN_KEY='hrs-fin-v1';
const FN_PRODUCTS=[
 ['handsoap','Hand soap (hand washing)','Hand sink · Wash','','',''],
 ['papertowel','Paper towel rolls','Hand sink · Dry','','',''],
 ['smartpower','Smartpower Manual Detergent','3-comp sink · Wash','2/3 lb · 3/case','5289055','6101907'],
 ['pantastic','Pantastic™ pot & pan detergent','3-comp sink · Wash','1 gal · 4/case','5365077','6112963'],
 ['sscs25','Sink & Surface Cleaner Sanitizer','3-comp sink · Sanitize','1/2.5 gal','7134649','6102046'],
 ['sscs4','Sink & Surface Cleaner Sanitizer','3-comp sink · Sanitize','4/1 gal','7134652','6102047'],
 ['strips','Test Strips (100 strips)','3-comp sink · Sanitize','—','','20318-01-11'],
 ['bucket3','Visual Compliance Bucket 3 Qt','3-comp sink · Sanitize','—','','60501-11-11'],
 ['bucket6','Visual Compliance Bucket 6 Qt','3-comp sink · Sanitize','—','','60501-12-11'],
 ['vcstrips','Visual Compliance Indicator Strips (200)','3-comp sink · Sanitize','—','','30319-01-11'],
 ['washnwalk',"Sanitizing Wash 'n Walk",'Mop sink · Floors','1/2.5 gal','3325884','6100731'],
 ['neutral','High Performance Neutral Cleaner','Mop sink · Floors','1/2.5 gal','1360715','6100035'],
 ['alkaline','No Rinse Alkaline Floor Cleaner','Mop sink · Floors','1/2.5 gal','7115226','6102106'],
 ['pathways','Pathways™ Drain Treatment','Mop sink · Drains','1/2.5 gal','3378296','6129810']];
const FN_CONTRACTORS=['Amazonica / Yaya','Benihana','Cheeseburger Baby','Chef Creole','Crisppis','Fuku','Granny Beez','Italian Vice','La Carreta','La Milanation','Mr Chory','Novecento','Puffles','Seed','Shawarma','Sushi Maki','Sweet Spot','Tacotomia','Talkin Tacos','Wynwood'];
const FN_ST=[['draft','Draft'],['sent','Sent'],['paid','Paid'],['overdue','Overdue']];
const fnLoad=()=>{let s=null;try{s=JSON.parse(localStorage.getItem(FN_KEY)||'null');}catch(e){}s=s||{};s.prices=s.prices||{};s.contractors=s.contractors||FN_CONTRACTORS.slice();s.invoices=s.invoices||[];s.seq=s.seq||1000;s.custom=s.custom||[];s.stock=s.stock||{};return s;};
const fnOut=(s,pid)=>s.invoices.filter(v=>v.status!=='draft').reduce((a,v)=>a+(v.lines||[]).filter(l=>l.pid===pid).reduce((x,l)=>x+(+l.qty||0),0),0);
const fnIn=(s,pid)=>(s.stock[pid]||[]).reduce((a,e)=>a+(+e.qty||0),0);
const fnAll=(s)=>FN_PRODUCTS.concat((s||fnLoad()).custom||[]);
const fnSave=(s)=>{try{localStorage.setItem(FN_KEY,JSON.stringify(s));}catch(e){}};
const fnR=()=>dash.setParams({fnr:String((+(dash.params().fnr||0))+1)});
const fnUSD=(n)=>(n<0?'-':'')+'$'+Math.abs(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fnP=(id)=>fnAll().find(p=>p[0]===id);
const fnTotals=(inv,s)=>{const sub=(inv.lines||[]).reduce((a,l)=>a+(+l.qty||0)*(+l.price||0),0);const disc=Math.min(sub,+inv.discount||0);const tax=(sub-disc)*(+inv.tax||0)/100;
 const cost=(inv.lines||[]).reduce((a,l)=>{const c=s&&s.prices[l.pid]?+s.prices[l.pid].cost||0:0;return a+(+l.qty||0)*c;},0);return {sub,disc,tax,total:sub-disc+tax,cost};};
const fnToday=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');};
const fnInput=(type,val,ph,lab)=>{const i=document.createElement('input');i.type=type;if(val!==undefined&&val!==null)i.value=val;if(ph)i.placeholder=ph;if(lab)i.setAttribute('aria-label',lab);if(type==='number'){i.step='0.01';i.min='0';i.inputMode='decimal';}return i;};
const fnField=(lab,el)=>{const l=mk('label','tk-fl');l.append(mk('span',null,lab),el);return l;};
const fnStatusPill=(st)=>mk('span','fn-st '+st,(FN_ST.find(x=>x[0]===st)||['',''])[1]);
function fnEditor(el,s,inv){const isNew=!inv.id;const box=mk('div','tk-modal fn-ed');const h=mk('div','tk-mh');h.append(mk('h3',null,isNew?'New invoice':'Invoice '+inv.no));const x=mk('button','cc-x','✕ Close');x.type='button';x.onclick=()=>dash.setParams({fno:null});h.append(x);box.append(h);
 const top=mk('div','tk-fg');const cs=document.createElement('select');cs.setAttribute('aria-label','Contractor');s.contractors.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=c;if(c===inv.contractor)o.selected=true;cs.append(o);});
 const sd=fnInput('text',inv.stand||'','e.g. 341','Stand');const dt=fnInput('date',inv.date||fnToday(),'','Date');const du=fnInput('date',inv.due||'','','Due');
 const st=document.createElement('select');st.setAttribute('aria-label','Status');FN_ST.forEach(([k,v])=>{const o=document.createElement('option');o.value=k;o.textContent=v;if(k===(inv.status||'draft'))o.selected=true;st.append(o);});
 top.append(fnField('Contractor',cs),fnField('Stand',sd),fnField('Date',dt),fnField('Due',du),fnField('Status',st));box.append(top);
 const lines=(inv.lines||[]).map(l=>Object.assign({},l));if(!lines.length)lines.push({pid:fnAll(s)[0][0],qty:1,price:(s.prices[fnAll(s)[0][0]]||{}).price||''});
 const tb=document.createElement('table');tb.className='fn-lines';const hr=tb.createTHead().insertRow();['Product','Qty','Unit price','Amount',''].forEach(t=>{const th=document.createElement('th');th.textContent=t;hr.append(th);});const bd=tb.createTBody();
 const tot=mk('div','fn-tot');const disc=fnInput('number',inv.discount||'','0.00','Discount');const tax=fnInput('number',inv.tax||'','0','Tax percent');const note=document.createElement('textarea');note.rows=2;note.value=inv.note||'';note.placeholder='Notes for the contractor';
 const calc=()=>{const t=fnTotals({lines,discount:disc.value,tax:tax.value},s);tot.replaceChildren();[['Subtotal',t.sub],['Discount',-t.disc],['Tax',t.tax]].forEach(([k,v])=>{const r=mk('div');r.append(mk('span',null,k),mk('b',null,fnUSD(v)));tot.append(r);});const r=mk('div','big');r.append(mk('span',null,'Total due'),mk('b',null,fnUSD(t.total)));tot.append(r);};
 const draw=()=>{bd.replaceChildren();lines.forEach((l,i)=>{const r=bd.insertRow();const ps=document.createElement('select');ps.setAttribute('aria-label','Product');fnAll(s).forEach(p=>{const o=document.createElement('option');o.value=p[0];o.textContent=p[1]+(p[3]&&p[3]!=='—'?' · '+p[3]:'');if(p[0]===l.pid)o.selected=true;ps.append(o);});
   ps.onchange=()=>{l.pid=ps.value;const pr=(s.prices[l.pid]||{}).price;if(pr)l.price=pr;draw();};const q=fnInput('number',l.qty,'1','Quantity');q.step='1';q.oninput=()=>{l.qty=q.value;am.textContent=fnUSD((+l.qty||0)*(+l.price||0));calc();};
   const pr=fnInput('number',l.price,'0.00','Unit price');pr.oninput=()=>{l.price=pr.value;am.textContent=fnUSD((+l.qty||0)*(+l.price||0));calc();};const am=mk('span','fn-am',fnUSD((+l.qty||0)*(+l.price||0)));
   const rm=mk('button','tk-mv','✕');rm.type='button';rm.setAttribute('aria-label','Remove line');rm.onclick=()=>{lines.splice(i,1);draw();};
   r.insertCell().append(ps);r.insertCell().append(q);r.insertCell().append(pr);r.insertCell().append(am);r.insertCell().append(rm);});calc();};
 disc.oninput=calc;tax.oninput=calc;draw();const lw=mk('div','tk-lw');lw.append(tb);box.append(lw);
 const add=mk('button','tk-add','+ Add product');add.type='button';add.onclick=()=>{const p=fnAll(s)[0][0];lines.push({pid:p,qty:1,price:(s.prices[p]||{}).price||''});draw();};box.append(add);
 const bot=mk('div','fn-bot');const lf=mk('div','fn-bl');lf.append(fnField('Discount ($)',disc),fnField('Tax (%)',tax),fnField('Notes',note));bot.append(lf,tot);box.append(bot);
 const fb=mk('div','tk-fb');const sv=mk('button','tk-btn pr',isNew?'Save invoice':'Save');sv.type='button';
 sv.onclick=()=>{const S=fnLoad();const o={contractor:cs.value,stand:sd.value.trim(),date:dt.value||fnToday(),due:du.value,status:st.value,lines:lines.filter(l=>+l.qty>0),discount:+disc.value||0,tax:+tax.value||0,note:note.value.trim()};
  if(isNew){S.seq+=1;o.id=String(Date.now());o.no='HRS-'+S.seq;S.invoices.push(o);}else{const k=S.invoices.findIndex(v=>v.id===inv.id);if(k>=0)S.invoices[k]=Object.assign(S.invoices[k],o);}
  lines.forEach(l=>{if(+l.price>0){S.prices[l.pid]=S.prices[l.pid]||{};if(!S.prices[l.pid].price)S.prices[l.pid].price=+l.price;}});fnSave(S);dash.setParams({fno:null});fnR();};
 fb.append(sv);if(!isNew){const pv=mk('button','tk-btn','🖨 Print / PDF');pv.type='button';pv.onclick=()=>fnPrint(inv.id);fb.append(pv);const dl=mk('button','tk-btn del','Delete');dl.type='button';dl.onclick=()=>{const S=fnLoad();S.invoices=S.invoices.filter(v=>v.id!==inv.id);fnSave(S);dash.setParams({fno:null});fnR();};fb.append(dl);}
 box.append(fb);el.append(box);}
function fnPrint(id){const s=fnLoad();const inv=s.invoices.find(v=>v.id===id);if(!inv)return;const t=fnTotals(inv,s);const w=window.open('','_blank');if(!w)return;
 const esc=(v)=>String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const rows=inv.lines.map(l=>{const p=fnP(l.pid)||['',l.pid,'','','',''];return '<tr><td>'+esc(p[1])+'<small>'+esc([p[3],p[5]&&'Code '+p[5]].filter(x=>x&&x!=='—').join(' · '))+'</small></td><td>'+esc(l.qty)+'</td><td>'+fnUSD(l.price)+'</td><td>'+fnUSD((+l.qty||0)*(+l.price||0))+'</td></tr>';}).join('');
 w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc(inv.no)+'</title><style>body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#16204A;margin:40px;max-width:760px}h1{font-family:Georgia,serif;font-weight:400;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #EC174F;padding-bottom:14px}.due{font-size:30px;font-weight:700}.cols{display:flex;gap:40px;margin:20px 0}.cols b{display:block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#5E6A88;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin-top:10px}th{text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;background:#1B2A66;color:#fff;padding:8px}td{padding:8px;border-bottom:1px solid #E1E6F2}td small{display:block;color:#5E6A88;font-size:11px}.tot{margin-left:auto;width:280px;margin-top:14px}.tot div{display:flex;justify-content:space-between;padding:4px 0}.tot .big{border-top:2px solid #16204A;font-weight:700;font-size:18px;margin-top:6px;padding-top:8px}.note{margin-top:24px;color:#5E6A88}@media print{body{margin:16mm}}</style></head><body>'
  +'<div class="top"><div><img src="assets/logo.png" onerror="this.remove()" style="height:44px"><h1>Invoice '+esc(inv.no)+'</h1><div>Safety &amp; Sanitation · Hard Rock Stadium</div></div><div style="text-align:right"><div>Amount due</div><div class="due">'+fnUSD(t.total)+'</div><div>'+esc(inv.due?'Due '+inv.due:'')+'</div></div></div>'
  +'<div class="cols"><div><b>From</b>Sodexo Live! · Safety &amp; Sanitation<br>Hard Rock Stadium</div><div><b>Billed to</b>'+esc(inv.contractor)+(inv.stand?'<br>Stand '+esc(inv.stand):'')+'</div><div><b>Date</b>'+esc(inv.date)+'</div></div>'
  +'<table><thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>'+rows+'</tbody></table>'
  +'<div class="tot"><div><span>Subtotal</span><span>'+fnUSD(t.sub)+'</span></div>'+(t.disc?'<div><span>Discount</span><span>-'+fnUSD(t.disc)+'</span></div>':'')+(t.tax?'<div><span>Tax ('+esc(inv.tax)+'%)</span><span>'+fnUSD(t.tax)+'</span></div>':'')+'<div class="big"><span>Total due</span><span>'+fnUSD(t.total)+'</span></div></div>'
  +(inv.note?'<p class="note">'+esc(inv.note)+'</p>':'')+'<script>setTimeout(function(){window.print()},400)<\/script></body></html>');w.document.close();}
dash.draw('fin',(el)=>{el.replaceChildren();const s=fnLoad();const p=dash.params();const view=p.fnv||'overview';
 const bar=mk('div','tk-bar');const vs=mk('div','tk-vs');[['overview','Overview'],['invoices','Invoices'],['stock','Stock'],['proj','Projection'],['products','Products & prices']].forEach(([k,l])=>{const b=mk('button','tk-v'+(view===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',view===k?'true':'false');b.onclick=()=>dash.setParams({fnv:k==='overview'?null:k});vs.append(b);});
 const sp=mk('div');sp.style.flex='1';const nb=mk('button','tk-btn pr','+ New invoice');nb.type='button';nb.onclick=()=>dash.setParams({fno:'new'});bar.append(vs,sp,nb);el.append(bar);
 el.append(mk('p','tk-note','Bill contractors for the Ecolab products. Prices and invoices are saved on this device.'));
 if(p.fno){const inv=p.fno==='new'?{}:s.invoices.find(v=>v.id===p.fno);if(inv)fnEditor(el,s,inv);}
 const priced=fnAll(s).filter(x=>s.prices[x[0]]&&+s.prices[x[0]].price>0).length;
 if(view==='proj'){s.proj=s.proj||{stands:30,events:1,per:{}};const pj=s.proj;pj.per=pj.per||{};
  el.append(mk('p','tk-note','If every stand bought these products: set how many units one stand uses per event. Everything starts at 0.'));
  const ctl=mk('div','tk-bar');const num=(lab,key)=>{const l=mk('label','tk-fl');l.append(mk('span',null,lab));const i=document.createElement('input');i.type='number';i.min='0';i.value=pj[key];i.setAttribute('aria-label',lab);i.onchange=()=>{pj[key]=Math.max(0,+i.value||0);fnSave(s);fnR();};l.append(i);return l;};
  ctl.append(num('Stands','stands'),num('Events in the season','events'));el.append(ctl);
  const tb=document.createElement('table');tb.className='tk-list fn-pt';const hr=tb.createTHead().insertRow();['Product','Units per stand / event','Price','Units · all stands','Sales per event','Sales per season'].forEach(h=>{const th=document.createElement('th');th.textContent=h;hr.append(th);});
  const bd=tb.createTBody();let tu=0,te=0;
  fnAll(s).forEach(x=>{const q=+pj.per[x[0]]||0;const pr=+((s.prices[x[0]]||{}).price)||0;const units=q*pj.stands;const ev=units*pr;tu+=units;te+=ev;
   const r=bd.insertRow();const c0=r.insertCell();c0.append(mk('div',null,x[1]),mk('div','tk-note',x[2]));
   const c1=r.insertCell();const i=document.createElement('input');i.type='number';i.min='0';i.step='any';i.value=q;i.style.width='80px';i.setAttribute('aria-label','Units per stand for '+x[1]);i.onchange=()=>{pj.per[x[0]]=Math.max(0,+i.value||0);fnSave(s);fnR();};c1.append(i);
   r.insertCell().textContent=pr?fnUSD(pr):'—';r.insertCell().textContent=units.toLocaleString('en-US');r.insertCell().textContent=fnUSD(ev);r.insertCell().textContent=fnUSD(ev*pj.events);});
  const f=tb.createTFoot().insertRow();['Total','','',tu.toLocaleString('en-US'),fnUSD(te),fnUSD(te*pj.events)].forEach((v,k)=>{const c=f.insertCell();c.textContent=v;c.style.fontWeight='700';});
  const w=mk('div','fn-tw');w.style.overflowX='auto';w.append(tb);el.append(w);
  if(!priced)el.append(mk('p','tk-note','Prices are empty, so sales show $0. Add them in “Products & prices”.'));return;}
 if(view==='products'){const tb=document.createElement('table');tb.className='tk-list fn-pt';const hr=tb.createTHead().insertRow();['Product','Use','Size','Sysco #','Code','Our cost','Charge','Margin'].forEach(t=>{const th=document.createElement('th');th.textContent=t;hr.append(th);});const bd=tb.createTBody();
  fnAll(s).forEach(pp=>{const r=bd.insertRow();r.style.cursor='default';const v=s.prices[pp[0]]||{};r.insertCell().textContent=pp[1];r.insertCell().textContent=pp[2];r.insertCell().textContent=pp[3];r.insertCell().textContent=pp[4]||'—';r.insertCell().textContent=pp[5];
   const mg=mk('span','fn-mg');const upd=()=>{const c=+(s.prices[pp[0]]||{}).cost||0,q=+(s.prices[pp[0]]||{}).price||0;mg.textContent=c&&q?fnUSD(q-c)+' · '+Math.round((q-c)/q*100)+'%':'—';mg.className='fn-mg'+(c&&q&&q<c?' neg':'');};
   const mkI=(k)=>{const i=fnInput('number',v[k]||'','0.00',(k==='cost'?'Our cost of ':'Charge price of ')+pp[1]);i.onchange=()=>{const S=fnLoad();S.prices[pp[0]]=S.prices[pp[0]]||{};S.prices[pp[0]][k]=+i.value||0;fnSave(S);s.prices=S.prices;upd();};return i;};
   r.insertCell().append(mkI('cost'));r.insertCell().append(mkI('price'));r.insertCell().append(mg);upd();});
  const w=mk('div','tk-lw');w.append(tb);el.append(w);
  const np=mk('div','fn-cons');np.append(mk('h3',null,'Add a product'));const pr=mk('div','fn-addp');const nn=fnInput('text','','Product name','Product name'),nu=fnInput('text','','Use (e.g. Mop sink)','Use'),nz=fnInput('text','','Size','Size'),ns=fnInput('text','','Sysco #','Sysco number'),nc=fnInput('text','','Code','Product code');
  const nb2=mk('button','tk-btn pr','Add product');nb2.type='button';nb2.onclick=()=>{const v=nn.value.trim();if(!v){nn.focus();return;}const S=fnLoad();S.custom.push(['c'+Date.now(),v,nu.value.trim()||'Other',nz.value.trim()||'—',ns.value.trim(),nc.value.trim()||'—']);fnSave(S);fnR();};
  pr.append(nn,nu,nz,ns,nc,nb2);np.append(pr);
  if(s.custom.length){const cl=mk('div','fn-chips');s.custom.forEach(c=>{const ch=mk('span','cc-chip',c[1]+' ');const x=mk('button','fn-x','✕');x.type='button';x.setAttribute('aria-label','Remove '+c[1]);x.onclick=()=>{const S=fnLoad();S.custom=S.custom.filter(z=>z[0]!==c[0]);fnSave(S);fnR();};ch.append(x);cl.append(ch);});np.append(mk('small','fn-lg','Products you added:'),cl);}
  el.append(np);
  const cb=mk('div','fn-cons');cb.append(mk('h3',null,'Contractors'));const ul=mk('div','fn-chips');s.contractors.forEach(c=>{const ch=mk('span','cc-chip',c+' ');const x=mk('button','fn-x','✕');x.type='button';x.setAttribute('aria-label','Remove '+c);x.onclick=()=>{const S=fnLoad();S.contractors=S.contractors.filter(z=>z!==c);fnSave(S);fnR();};ch.append(x);ul.append(ch);});
  const ai=fnInput('text','','Add contractor','New contractor');const ab=mk('button','tk-btn','Add');ab.type='button';ab.onclick=()=>{const v=ai.value.trim();if(!v)return;const S=fnLoad();if(!S.contractors.includes(v))S.contractors.push(v);fnSave(S);fnR();};
  const row=mk('div','fn-add');row.append(ai,ab);cb.append(ul,row);el.append(cb);return;}
 if(view==='stock'){const tb=document.createElement('table');tb.className='tk-list fn-pt';const hr=tb.createTHead().insertRow();['Product','Size','Received','Sold','On hand','Value','Receive'].forEach(t=>{const th=document.createElement('th');th.textContent=t;hr.append(th);});const bd=tb.createTBody();let val=0;
  fnAll(s).forEach(pp=>{const r=bd.insertRow();r.style.cursor='default';const inn=fnIn(s,pp[0]),out=fnOut(s,pp[0]),oh=inn-out,c=+(s.prices[pp[0]]||{}).cost||0;val+=Math.max(oh,0)*c;
   r.insertCell().textContent=pp[1];r.insertCell().textContent=pp[3];r.insertCell().textContent=inn;r.insertCell().textContent=out;const oc=r.insertCell();oc.append(mk('b',oh<0||(oh<=0&&inn)?'fn-low':(oh<=2&&inn?'fn-warn':null),String(oh)));r.insertCell().textContent=c?fnUSD(Math.max(oh,0)*c):'—';
   const ri=fnInput('number','','0','Units received of '+pp[1]);ri.step='1';const rb=mk('button','tk-mv nx','+ Add');rb.type='button';rb.onclick=()=>{const q=Math.round(+ri.value||0);if(!q){ri.focus();return;}const S=fnLoad();(S.stock[pp[0]]=S.stock[pp[0]]||[]).push({qty:q,date:fnToday()});fnSave(S);fnR();};
   const w2=mk('div','fn-add');w2.append(ri,rb);r.insertCell().append(w2);});
  const k=mk('div','fn-kpi');const tile=(l,v,sub)=>{const c=mk('div','cc-sk');c.append(mk('h3',null,l),mk('b',null,v),mk('small',null,sub));k.append(c);};
  const all=fnAll(s);tile('Units on hand',String(all.reduce((a,pp)=>a+Math.max(fnIn(s,pp[0])-fnOut(s,pp[0]),0),0)),'across '+all.length+' products');tile('Stock value',val?fnUSD(val):'—',val?'at our cost':'Add our cost in Products & prices');
  tile('Low stock',String(all.filter(pp=>{const i=fnIn(s,pp[0]);return i&&i-fnOut(s,pp[0])<=2;}).length),'2 units or less');tile('Units sold',String(all.reduce((a,pp)=>a+fnOut(s,pp[0]),0)),'on sent and paid invoices');
  el.append(k);const w=mk('div','tk-lw');w.append(tb);el.append(w);el.append(mk('p','tk-note','“Received” is what you log with + Add. “Sold” comes from the invoices that are Sent or Paid.'));return;}
 const inv=s.invoices.slice().sort((a,b)=>a.date<b.date?1:-1);
 if(view==='invoices'){const tab=p.fnt||'all';const tabs=mk('div','tk-tf');[['all','All']].concat(FN_ST).forEach(([k,l])=>{const n=k==='all'?inv.length:inv.filter(v=>v.status===k).length;const b=mk('button','cc-tn'+(tab===k?' on':''),l+' · '+n);b.type='button';b.setAttribute('aria-pressed',tab===k?'true':'false');b.onclick=()=>dash.setParams({fnt:k==='all'?null:k});tabs.append(b);});el.append(tabs);
  const q=(p.fnq||'').toLowerCase();const list=inv.filter(v=>(tab==='all'||v.status===tab)&&(!q||(v.contractor+' '+v.no+' '+(v.stand||'')).toLowerCase().includes(q)));
  if(!list.length){el.append(mk('div','cc-empty',inv.length?'No invoices match.':'No invoices yet. Use “+ New invoice”.'));return;}
  const tb=document.createElement('table');tb.className='tk-list';const hr=tb.createTHead().insertRow();['Invoice','Contractor','Stand','Date','Due','Total','Status'].forEach(t=>{const th=document.createElement('th');th.textContent=t;hr.append(th);});const bd=tb.createTBody();
  list.forEach(v=>{const r=bd.insertRow();r.tabIndex=0;r.insertCell().textContent=v.no;r.insertCell().textContent=v.contractor;r.insertCell().textContent=v.stand||'';r.insertCell().textContent=v.date;r.insertCell().textContent=v.due||'';r.insertCell().textContent=fnUSD(fnTotals(v,s).total);r.insertCell().append(fnStatusPill(v.status));
   r.onclick=()=>dash.setParams({fno:v.id});r.onkeydown=(e)=>{if(e.key==='Enter')dash.setParams({fno:v.id});};});const w=mk('div','tk-lw');w.append(tb);el.append(w);return;}
 const live=inv.map(v=>Object.assign({},v,{t:fnTotals(v,s)})).filter(v=>v.status!=='draft');
 if(!live.length){const n=mk('div','cc-note',priced?'No invoices sent yet. Numbers start at $0 until the first invoice is Sent or Paid.':'Everything shows $0 for now. Add our cost and price in “Products & prices”, then create the first invoice.');n.style.cssText='margin:0 0 10px;font-size:13px;opacity:.75';el.append(n);}
 fpbRender(el,s,live);});


/* Finance overview adapted from "Finance Bento" by Vasnev.art (https://21st.dev/@romanvasnev/components/finance-bento), MIT License.
   Ported from React to plain DOM/SVG and changed to show Ecolab product sales to contractors. */
const FPB_CSS=`.fpb{font-family:var(--font-anthropic-sans,ui-sans-serif,system-ui,-apple-system,sans-serif);-webkit-font-smoothing:antialiased;color:#fff;width:100%;--acc:#E8FF1F;--t2:rgba(255,255,255,.62);--t3:rgba(255,255,255,.42);--ease:cubic-bezier(.32,.72,0,1);--c1:#FFFFFF;--c2:#A9B2FF;--c3:#FFB37A}
.fpb *{box-sizing:border-box}
.fpb .top{display:flex;align-items:center;gap:14px;margin-bottom:14px;flex-wrap:wrap}
.fpb .top h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;flex:1;color:var(--tx,#16204A)}
.fpb .top h1 span{font-weight:500;color:var(--mu,#5E6A88);font-size:14px;margin-left:10px}
.fpb .seg{display:flex;padding:3px;gap:2px;border-radius:14px;background:var(--p1,#fff);border:1px solid var(--ln,#D5DCEE)}
.fpb .seg button{border:0;height:30px;min-width:44px;padding:0 12px;border-radius:11px;background:transparent;color:var(--mu,#5E6A88);font:600 12.5px inherit;font-family:inherit;cursor:pointer}
.fpb .seg button[aria-pressed="true"]{background:#273B8F;color:#fff}
.fpb .seg button:focus-visible{outline:2px solid #EC174F;outline-offset:2px}
.fpb .grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}
.fpb .h1{height:376px}.fpb .h2{height:168px}.fpb .h3{height:330px}
.fpb .nw{grid-column:span 8}.fpb .alloc{grid-column:span 4}.fpb .kpi{grid-column:span 3}.fpb .flow{grid-column:span 5}.fpb .crypto{grid-column:span 4}.fpb .stocks{grid-column:span 3}
@container (max-width:1100px){.fpb .nw{grid-column:span 12}.fpb .alloc{grid-column:span 6;grid-row:span 2;height:auto}.fpb .kpi{grid-column:span 6}.fpb .flow{grid-column:span 12}.fpb .crypto,.fpb .stocks{grid-column:span 6}}
@container (max-width:700px){.fpb .nw{height:400px}.fpb .alloc{grid-column:span 12;grid-row:auto;height:376px}.fpb .kpi{grid-column:span 6}.fpb .crypto,.fpb .stocks{grid-column:span 12}.fpb .grid{gap:12px}.fpb .nw .hrow{flex-wrap:wrap}.fpb .nw .legend{flex:1 0 100%;margin-top:6px}}
@container (max-width:480px){.fpb .kpi{grid-column:span 12}}
.fpb .card{position:relative;border-radius:24px;overflow:hidden;opacity:0;transform:translateY(14px) scale(.985);transition:opacity .7s ease,transform .9s var(--ease)}
.fpb .in .card{opacity:1;transform:none}
.fpb .card .rim{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),inset 0 0 0 1px rgba(255,255,255,.06);pointer-events:none;z-index:9}
.fpb .g{position:absolute;inset:0}.fpb .core{position:absolute;left:10%;right:10%;top:16%;bottom:-6%;border-radius:90px;filter:blur(60px)}
.fpb .glass{background:#1B2A66;border:1px solid rgba(255,255,255,.12)}
.fpb .in-c{position:absolute;inset:0;padding:20px 22px;z-index:2}
.fpb .ttl{font-size:17px;font-weight:600;letter-spacing:-.02em}
.fpb .cap{font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--t2)}
.fpb .big{font-size:38px;font-weight:300;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.fpb .delta{font:600 12.5px ui-monospace,Menlo,monospace;color:var(--acc)}
.fpb .muted{font-size:12.5px;color:var(--t3);font-weight:500}
.fpb .chip{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:11px;background:rgba(0,0,0,.6);color:#fff;font:600 11px ui-monospace,Menlo,monospace}
.fpb .legend{display:flex;gap:14px;font-size:12px;font-weight:500;color:var(--t2);flex-wrap:wrap}.fpb .legend span{display:inline-flex;align-items:center;gap:6px}.fpb .legend i{width:8px;height:8px;border-radius:50%}
.fpb .row{display:flex;align-items:center;gap:12px}.fpb .mono{font-family:ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums}
.fpb .dots circle{transition:opacity .26s,transform .26s;transform-box:fill-box;transform-origin:center}
.fpb .tip{position:fixed;z-index:60;pointer-events:none;background:rgba(14,14,16,.94);color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:9px 11px;font-size:12px;box-shadow:0 12px 30px -10px rgba(0,0,0,.6);opacity:0;transform:translateY(4px);transition:opacity .15s,transform .15s;white-space:nowrap;min-width:150px}
.fpb .tip.on{opacity:1;transform:none}.fpb .tip .t{color:var(--t2);margin-bottom:5px;font-weight:500}.fpb .tip .r{display:flex;justify-content:space-between;gap:14px;align-items:center;line-height:19px}.fpb .tip .r span{display:inline-flex;align-items:center;gap:6px;color:var(--t2)}.fpb .tip i{width:7px;height:7px;border-radius:50%}.fpb .tip b{font:500 12px ui-monospace,Menlo,monospace}
@media (prefers-reduced-motion: reduce){.fpb .card{transition:none}}`;
function fpbMount(root,M){let alive=true;const frames=new Set();const RAF=(cb)=>{if(!alive)return 0;const id=requestAnimationFrame((t)=>{frames.delete(id);if(alive)cb(t);});frames.add(id);return id;};
 const q=(s)=>root.querySelector(s);const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ACC='#E8FF1F',T2='rgba(255,255,255,.62)',T3='rgba(255,255,255,.42)',HAIR='rgba(255,255,255,.14)';const COL=['#FFFFFF','#A9B2FF','#FFB37A'];
 const ease=t=>1-Math.pow(1-t,3);const NS='http://www.w3.org/2000/svg';const el=(t,a={},p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p&&p.appendChild(e);return e};
 const esc=(v)=>String(v??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const S={period:M.months.length>=12?'1Y':(M.months.length>=6?'6M':'3M')};
 const money=(v,{dec=0,compact=false}={})=>{if(compact&&Math.abs(v)>=1000)return '$'+(v/1000).toFixed(Math.abs(v)>=10000?0:1)+'K';return (v<0?'−':'')+'$'+Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});};
 const CAT=M.cats;
 root.innerHTML=`<div class="top"><h1>Department sales<span>${esc(M.asof)}</span></h1><div class="seg" id="fpbper" role="group" aria-label="Period"></div></div>
  <div class="grid" id="fpbgrid"><section class="card h1 nw" aria-label="Sales"></section><section class="card h1 alloc" aria-label="Sales mix"></section>
  <section class="card h2 kpi ret" aria-label="Gross margin"></section><section class="card glass h2 kpi cash" aria-label="To collect"></section><section class="card glass h2 kpi pay" aria-label="Unpaid invoices"></section><section class="card glass h2 kpi goals" aria-label="Progress"></section>
  <section class="card h3 flow" aria-label="Sales vs cost"></section><section class="card h3 crypto" aria-label="Top contractors"></section><section class="card h3 stocks" aria-label="Weekly sales"></section></div><div class="tip"></div>`;
 const series=()=>{const n=S.period==='3M'?3:S.period==='6M'?6:12;return M.months.slice(-Math.max(2,n));};
 const total=p=>p.v[0]+p.v[1]+p.v[2];
 const bg=({top,base,bottom,core})=>`<div class="g" style="background:linear-gradient(180deg,${top} 0%,${base} 36%,${base} 74%,${bottom} 100%)"></div><div class="core" style="background:${core}"></div>`;
 const GR={blue:{top:'#b9a6ff',base:'#2e43ff',bottom:'#6d7dff',core:'#05082a'},graph:{top:'#9a9aa8',base:'#3a3a44',bottom:'#55555f',core:'#060608'},pink:{top:'#ffb3d6',base:'#ff2a85',bottom:'#ff6aa8',core:'#3a031c'},copper:{top:'#f6bf96',base:'#c2683a',bottom:'#dc8a5c',core:'#1d0b05'},green:{top:'#a6e8c8',base:'#36956f',bottom:'#58b58c',core:'#061d15'},lime:{top:'#f4ffb8',base:'#a3c400',bottom:'#c9e03a',core:'#121700'}};
 const smoothPath=(P,move=true)=>{let d=(move?'M':'L')+`${P[0][0]},${P[0][1]}`;for(let i=0;i<P.length-1;i++){const p0=P[i-1]||P[i],p1=P[i],p2=P[i+1],p3=P[i+2]||p2,k=.17;d+=`C${p1[0]+(p2[0]-p0[0])*k},${p1[1]+(p2[1]-p0[1])*k} ${p2[0]-(p3[0]-p1[0])*k},${p2[1]-(p3[1]-p1[1])*k} ${p2[0]},${p2[1]}`}return d};
 const P2=(r,a)=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)];
 const F={'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11111','00010','00100','00010','00001','10001','01110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','11110','00001','00001','10001','01110'],'6':['00110','01000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00010','01100'],'$':['00100','01111','10100','01110','00101','11110','00100'],',':['0','0','0','0','0','1','1'],' ':['00','00','00','00','00','00','00']};
 function DotNumber(host,pitch){const cols=48,svg=el('svg',{class:'dots','aria-hidden':'true'},host),cells=[];for(let c=0;c<cols;c++)for(let r=0;r<7;r++){const ci=el('circle',{cx:c*pitch+pitch/2,cy:r*pitch+pitch/2,r:pitch*.36,fill:'#fff',opacity:0},svg);ci.style.transitionDelay=(c*7)+'ms';cells.push([c,r,ci])}
  const set=t=>{const on=new Set();let x=0;for(const ch of t){const g=F[ch]||F[' '];const w=g[0].length;for(let r=0;r<7;r++)for(let k=0;k<w;k++)if(g[r][k]==='1')on.add((x+k)*8+r);x+=w+1}const used=Math.max(1,x-1);for(const [c,r,ci] of cells){const v=on.has(c*8+r);ci.setAttribute('opacity',v?1:(c<used?.08:0));ci.style.transform=v?'none':'scale(.55)'}svg.setAttribute('width',used*pitch);svg.setAttribute('height',7*pitch);svg.setAttribute('viewBox',`0 0 ${used*pitch} ${7*pitch}`)};
  let raf=0,cur=0;return {count(to,dur=900){cancelAnimationFrame(raf);const from=cur,t0=performance.now();let last='';const f=now=>{const t=reduce?1:Math.min(1,(now-t0)/dur);cur=from+(to-from)*ease(t);const s='$'+Math.round(cur).toLocaleString('en-US');if(s!==last){set(s);last=s}if(t<1)raf=RAF(f)};raf=RAF(f)}};}
 function tween(node,to,fmt,dur=900){const from=+node.dataset.v||0,t0=performance.now();node.dataset.v=to;(function f(now){const t=reduce?1:Math.min(1,(now-t0)/dur);node.textContent=fmt(from+(to-from)*ease(t));if(t<1)RAF(f)})(t0)}
 const tip=q('.tip');function showTip(x,y,title,rows){tip.innerHTML=`<div class="t">${esc(title)}</div>`+rows.map(([k,v,c])=>`<div class="r"><span>${c?`<i style="background:${c}"></i>`:''}${esc(k)}</span><b>${esc(v)}</b></div>`).join('');tip.classList.add('on');const r=tip.getBoundingClientRect();let L=x+16,T=y-r.height-14;if(L+r.width>innerWidth-8)L=x-r.width-16;if(T<8)T=y+16;tip.style.left=L+'px';tip.style.top=T+'px'}
 const hideTip=()=>tip.classList.remove('on');
 /* Sales stream by product group */
 const nw=q('.nw');nw.innerHTML=`${bg(GR.blue)}<div class="in-c"><div class="row hrow" style="justify-content:space-between"><div class="ttl">Sales</div><div class="legend">${CAT.map((c,i)=>`<span><i style="background:${COL[i]}"></i>${esc(c)}</span>`).join('')}</div></div>
  <div class="row" style="margin-top:16px;align-items:flex-end;gap:16px;flex-wrap:wrap"><div class="nwn"></div><div style="padding-bottom:6px"><div class="delta nwd"></div><div class="muted nwc" style="margin-top:3px"></div></div></div>
  <svg class="nws" style="position:absolute;left:0;right:0;bottom:0;display:block" aria-hidden="true"></svg></div><div class="rim"></div>`;
 const nwNum=DotNumber(nw.querySelector('.nwn'),innerWidth<520?5.4:7);let nwGrow=0,nwRaf=0,D=null;
 function drawNW(){const svg=nw.querySelector('.nws'),W=nw.clientWidth||600,Hh=210,top=26,bot=26,mid=top+(Hh-top-bot)/2;svg.setAttribute('width',W);svg.setAttribute('height',Hh);svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  const n=D.length,tots=D.map(total),mx=Math.max(1,...tots),half=(Hh-top-bot)/2;const X=i=>-20+i/(n-1)*(W+40);const g=ease(nwGrow);
  const lay=D.map(p=>{const k=(total(p)/mx*.9+.1)*half*2/Math.max(total(p),1)*g/2,a=p.v[0]*k,b=p.v[1]*k,c=p.v[2]*k;const z=total(p)?0:3*g;return {a:a+z,ab:a+b+z,abc:a+b+c+z}});
  const band=k=>{const T=D.map((p,i)=>[X(i),mid-lay[i][k]]),B=D.map((p,i)=>[X(i),mid+lay[i][k]]).reverse();return smoothPath(T)+smoothPath(B,false)+'Z'};
  const marks=[...new Set([0,Math.round((n-1)*.5),n-1])];
  svg.innerHTML=`<defs><linearGradient id="fpbf" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".2" stop-color="#fff" stop-opacity="1"/></linearGradient><mask id="fpbm"><rect width="${W}" height="${Hh}" fill="url(#fpbf)"/></mask></defs>
   <g mask="url(#fpbm)"><path d="${band('abc')}" fill="${COL[2]}" opacity=".95"/><path d="${band('ab')}" fill="${COL[1]}"/><path d="${band('a')}" fill="${COL[0]}" opacity=".95"/></g>
   ${marks.map((i,k)=>{const x=Math.min(W-36,Math.max(36,X(i)));return `<g style="opacity:${g>.6?1:0};transition:opacity .4s ${k*.08}s"><line x1="${x}" x2="${x}" y1="${top-4}" y2="${Hh-bot+4}" stroke="rgba(0,0,0,.55)" stroke-width="1.5"/><rect x="${x-34}" y="${top-14}" width="68" height="22" rx="11" fill="#000"/><text x="${x}" y="${top+1}" text-anchor="middle" font-size="11" font-weight="600" fill="#fff" font-family="ui-monospace,Menlo,monospace">${money(total(D[i]),{compact:true})}</text><rect x="${x-30}" y="${Hh-bot-8}" width="60" height="22" rx="11" fill="#000"/><text x="${x}" y="${Hh-bot+7}" text-anchor="middle" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.75)" font-family="ui-monospace,Menlo,monospace">${esc(D[i].l)}</text></g>`}).join('')}
   <line class="hl" y1="${top}" y2="${Hh-bot}" stroke="#fff" stroke-width="1.5" opacity="0"/><rect width="${W}" height="${Hh}" fill="transparent" class="hit"/>`;
  const hit=svg.querySelector('.hit'),hl=svg.querySelector('.hl');hit.onpointermove=e=>{const r=svg.getBoundingClientRect(),z=r.width/W,x=(e.clientX-r.left)/z;const i=Math.max(0,Math.min(n-1,Math.round((x+20)/(W+40)*(n-1))));const p=D[i];hl.setAttribute('x1',X(i));hl.setAttribute('x2',X(i));hl.setAttribute('opacity',1);showTip(r.left+X(i)*z,r.top+(mid-lay[i].abc)*z,p.l,CAT.map((c,j)=>[c,money(p.v[j]),COL[j]]).concat([['Total',money(total(p))]]))};hit.onpointerleave=()=>{hl.setAttribute('opacity',0);hideTip()};}
 function updateNW(){D=series();const a=total(D[D.length-2]),b=total(D[D.length-1]),sum=D.reduce((x,p)=>x+total(p),0);nwNum.count(sum);
  nw.querySelector('.nwd').textContent=a?((b>=a?'↑ ':'↓ ')+Math.abs((b-a)/a*100).toFixed(0)+'% vs last month'):(b?'First sales this month':'');
  nw.querySelector('.nwc').textContent='Billed '+({'3M':'in the last 3 months','6M':'in the last 6 months','1Y':'in the last 12 months'})[S.period];
  cancelAnimationFrame(nwRaf);const t0=performance.now();nwGrow=0;const f=now=>{nwGrow=reduce?1:Math.min(1,(now-t0)/1100);drawNW();if(nwGrow<1)nwRaf=RAF(f)};nwRaf=RAF(f);}
 /* Sales mix gauge */
 const al=q('.alloc');al.innerHTML=`${bg(GR.graph)}<div class="in-c"><div class="row" style="justify-content:space-between"><div class="ttl">Sales mix</div><span class="chip" style="background:rgba(255,255,255,.12)">By product group</span></div>
  <svg class="alg" width="300" height="168" viewBox="-150 -150 300 168" style="position:absolute;left:50%;margin-left:-150px;top:70px" aria-hidden="true"></svg><div class="all" style="position:absolute;left:22px;right:22px;bottom:18px"></div></div><div class="rim"></div>`;
 function updateAlloc(){const t0=!D.reduce((x,p)=>x+total(p),0),t=D.reduce((x,p)=>x+total(p),0)||1,v=[0,1,2].map(j=>D.reduce((x,p)=>x+p.v[j],0)),fr=v.map(x=>x/t);const n=56,svg=al.querySelector('.alg');let s='';
  for(let i=0;i<=n;i++){const f=i/n,a=180+f*180,ci=f<=fr[0]?0:f<=fr[0]+fr[1]?1:2;const [x1,y1]=P2(136,a),[x2,y2]=P2(i%7===0?112:118,a);s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${t0?'rgba(255,255,255,.22)':COL[ci]}" stroke-width="3.2" stroke-linecap="round"/>`}
  const top=fr.indexOf(Math.max(...fr));s+=`<text y="-22" text-anchor="middle" font-weight="300" font-size="52" fill="#fff" letter-spacing="-2">${Math.round(fr[top]*100)}<tspan font-size="17" dy="-24" fill="${T2}">%</tspan></text><text y="0" text-anchor="middle" font-size="12" font-weight="500" fill="${T3}">${esc(CAT[top])}</text>`;
  svg.innerHTML=`<style>@keyframes fpbtk{to{opacity:1}}</style>`+s;
  al.querySelector('.all').innerHTML=CAT.map((k,i)=>`<div class="row" style="height:30px;${i?'border-top:1px solid rgba(255,255,255,.1)':''}"><i style="width:8px;height:8px;border-radius:50%;background:${COL[i]}"></i><span style="flex:1;font-size:13px;font-weight:600">${esc(k)}</span><span class="mono muted" style="width:44px;text-align:right">${Math.round(fr[i]*100)}%</span><span class="mono" style="width:76px;text-align:right;font-size:13px">${money(v[i])}</span></div>`).join('');}
 /* KPI tiles */
 const ret=q('.ret');ret.innerHTML=`${bg(GR.lime)}<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap" style="color:rgba(0,0,0,.6)">Gross margin</div><span class="chip rtc">$0</span></div>
  <div style="position:absolute;left:22px;bottom:32px;display:flex;align-items:center;gap:8px"><svg width="30" height="36" viewBox="0 0 34 40" aria-hidden="true"><path d="M17 37V5M5 17L17 5l12 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="big rtv" style="font-size:48px">—</span></div>
  <div class="rtp" style="position:absolute;left:24px;bottom:12px;font-size:11.5px;color:rgba(0,0,0,.6);font-weight:600"></div></div><div class="rim"></div>`;
 function updateRet(){const s=D.reduce((x,p)=>x+total(p),0),c=D.reduce((x,p)=>x+p.cost,0);const v=ret.querySelector('.rtv');
  if(c>0&&s>0){tween(v,(s-c)/s*100,x=>x.toFixed(0)+'%');ret.querySelector('.rtc').textContent='+'+money(s-c,{compact:true});ret.querySelector('.rtp').textContent='Sales minus our Ecolab cost';}
  else{v.textContent='—';ret.querySelector('.rtc').textContent='No cost yet';ret.querySelector('.rtp').textContent='Add our cost in Products & prices';}}
 const cash=q('.cash');cash.innerHTML=`<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">To collect</div><span class="muted">Collected</span></div>
  <div class="row" style="margin-top:14px;align-items:baseline;justify-content:space-between"><span class="big csv" style="font-size:36px">0</span><span class="mono" style="font-size:20px;font-weight:500"><span class="crw">0</span><span class="muted" style="font-size:12px">%</span></span></div>
  <svg class="cst" width="100%" height="22" style="position:absolute;left:22px;bottom:20px;width:calc(100% - 44px)" aria-hidden="true"></svg></div>`;
 function updateCash(){const f=M.billed?M.paid/M.billed:0;tween(cash.querySelector('.csv'),M.open,x=>money(x));tween(cash.querySelector('.crw'),f*100,x=>x.toFixed(0));
  const svg=cash.querySelector('.cst'),W=svg.getBoundingClientRect().width||220,n=36;let s='';for(let i=0;i<n;i++){const x=1+i*(W-2)/(n-1),on=i/(n-1)<=f&&f>0;s+=`<line x1="${x}" x2="${x}" y1="${i%6===0?2:8}" y2="20" stroke="${on?ACC:'rgba(255,255,255,.28)'}" stroke-width="1.6" stroke-linecap="round"/>`}svg.innerHTML=s;}
 const pay=q('.pay');function updatePay(){const P=M.unpaid.slice(0,3);pay.innerHTML=`<div class="in-c" style="padding-bottom:12px"><div class="row" style="justify-content:space-between"><div class="cap">Unpaid invoices</div><span class="mono muted">${money(M.unpaid.reduce((a,p)=>a+p.amount,0))}</span></div>
  <div style="margin-top:10px">${P.length?P.map((p,i)=>`<div class="row" style="height:34px;${i?'border-top:1px solid rgba(255,255,255,.08)':''}"><i style="width:24px;height:24px;border-radius:8px;background:${p.over?'#EC174F':'rgba(255,255,255,.12)'};display:grid;place-items:center;font:600 11px inherit;font-style:normal">${esc(p.name.charAt(0))}</i><span style="flex:1;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</span><span class="muted mono" style="font-size:11.5px">${esc(p.date)}</span><span class="mono" style="width:70px;text-align:right;font-size:13px">${money(p.amount)}</span></div>`).join(''):'<div class="muted" style="margin-top:14px">Nothing pending. All paid.</div>'}</div></div>`;}
 const goals=q('.goals');function updateGoals(){const GO=[['Collected',M.billed?M.paid/M.billed:0,money(M.billed,{compact:true})+' billed'],['This month vs best',M.best?M.thisMonth/M.best:0,money(M.best,{compact:true})+' best month']];
  goals.innerHTML=`<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Progress</div><span class="muted">${M.count} invoices</span></div>${GO.map(([n,f,t],k)=>`<div style="margin-top:${k?14:16}px"><div class="row" style="justify-content:space-between;font-size:13px;font-weight:600"><span>${esc(n)}</span><span class="mono" style="font-weight:500">${Math.round(Math.min(f,1)*100)}%<span class="muted"> · ${esc(t)}</span></span></div><svg width="100%" height="12" style="margin-top:8px;display:block" class="gl" data-f="${Math.min(f,1)}" aria-hidden="true"></svg></div>`).join('')}</div>`;
  RAF(()=>goals.querySelectorAll('.gl').forEach((svg)=>{const W=svg.getBoundingClientRect().width||200,n=40,f=+svg.dataset.f;let s='';for(let i=0;i<n;i++){const x=1+i*(W-2)/(n-1),on=f>0&&i/(n-1)<=f;s+=`<line x1="${x}" x2="${x}" y1="${i%8===0?0:4}" y2="12" stroke="${on?ACC:'rgba(255,255,255,.28)'}" stroke-width="1.6" stroke-linecap="round"/>`}svg.innerHTML=s}));}
 /* Sales vs cost, mirrored waves */
 const flow=q('.flow');flow.innerHTML=`${bg(GR.pink)}<div class="in-c"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="ttl">Sales vs cost</div><div class="muted flnet" style="margin-top:4px"></div></div>
  <div class="legend" style="flex-direction:column;gap:4px;align-items:flex-end"><span><i style="background:#fff"></i>Sales</span><span><i style="background:#FFD0E6"></i>Our cost</span></div></div><svg class="fls" style="position:absolute;left:0;bottom:12px" aria-hidden="true"></svg></div><div class="rim"></div>`;
 let flowRaf=0;function updateFlow(instant){const L6=M.months.slice(-6),MLAB=L6.map(p=>p.l),INC=L6.map(total),SPN=L6.map(p=>p.cost);const net=INC.reduce((a,b)=>a+b,0)-SPN.reduce((a,b)=>a+b,0);
  flow.querySelector('.flnet').innerHTML=SPN.some(x=>x>0)?`Profit <span class="mono" style="color:${ACC}">${money(net)}</span> in 6 months`:'Add our cost to see profit';
  const svg=flow.querySelector('.fls'),W=flow.clientWidth||500,Hh=236,L=54,R=W-30,mid=Hh/2,lab=16,amp=mid-lab-8,max=Math.max(1,...INC,...SPN)*1.1;svg.setAttribute('width',W);svg.setAttribute('height',Hh);svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`);
  const X=i=>L+i/(MLAB.length-1)*(R-L);cancelAnimationFrame(flowRaf);const t0=instant?-1e6:performance.now();
  const frame=now=>{const g=ease(reduce?1:Math.min(1,(now-t0)/1200));const path=(arr,dir)=>smoothPath(arr.map((v,i)=>[X(i),mid+dir*(lab+v/max*amp*g)]));let s='';
   [0,.5,1].forEach(f=>{const v=max*f,yT=mid-lab-f*amp,yB=mid+lab+f*amp;s+=`<line x1="${L}" x2="${R}" y1="${yT}" y2="${yT}" stroke="${HAIR}"/><line x1="${L}" x2="${R}" y1="${yB}" y2="${yB}" stroke="${HAIR}"/><text x="${L-10}" y="${yT+3.5}" text-anchor="end" font-size="10" fill="${T3}" font-family="ui-monospace,Menlo,monospace">${f?money(v,{compact:true}):'0'}</text><text x="${L-10}" y="${yB+3.5}" text-anchor="end" font-size="10" fill="${T3}" font-family="ui-monospace,Menlo,monospace">${f?money(v,{compact:true}):'0'}</text>`});
   MLAB.forEach((m,i)=>s+=`<text x="${X(i)}" y="${mid+4}" text-anchor="middle" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.8)" font-family="ui-monospace,Menlo,monospace">${esc(m)}</text>`);
   s+=`<path d="${path(INC,-1)}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="${path(SPN,1)}" fill="none" stroke="#FFD0E6" stroke-width="2.4" stroke-linecap="round"/>`;
   s+=`<line class="hl" y1="10" y2="${Hh-10}" stroke="#fff" stroke-opacity=".5" opacity="0"/><rect class="hit" x="${L-10}" width="${R-L+20}" height="${Hh}" fill="transparent"/>`;svg.innerHTML=s;
   const hit=svg.querySelector('.hit'),hl=svg.querySelector('.hl');hit.onpointermove=e=>{const r=svg.getBoundingClientRect(),z=r.width/W,x=(e.clientX-r.left)/z,i=Math.max(0,Math.min(MLAB.length-1,Math.round((x-L)/(R-L)*(MLAB.length-1))));hl.setAttribute('x1',X(i));hl.setAttribute('x2',X(i));hl.setAttribute('opacity',1);
    showTip(r.left+X(i)*z,r.top+(mid-lab-INC[i]/max*amp)*z,MLAB[i],[['Sales',money(INC[i]),'#fff'],['Our cost',money(SPN[i]),'#FFD0E6'],['Profit',SPN[i]?money(INC[i]-SPN[i]):'—']])};hit.onpointerleave=()=>{hl.setAttribute('opacity',0);hideTip()};
   if(g<1)flowRaf=RAF(frame)};flowRaf=RAF(frame);}
 /* Top contractors with sparklines */
 const cr=q('.crypto');cr.innerHTML=`${bg(GR.copper)}<div class="in-c"><div class="row" style="justify-content:space-between"><div class="ttl">Top contractors</div><span class="muted">6 months</span></div>
  <div class="row" style="margin-top:14px;align-items:flex-end;justify-content:space-between"><span class="big crv">0</span><span style="padding-bottom:4px" class="muted crd"></span></div><div class="crb" style="margin-top:16px"></div><div class="crl" style="position:absolute;left:22px;right:22px;bottom:12px"></div></div><div class="rim"></div>`;
 function spark(d,id){const W=90,H=30,lo=Math.min(...d),hi=Math.max(...d),pad=(hi-lo)*.15||1,Y=v=>H-3-(v-lo+pad)/(hi-lo+2*pad)*(H-6);const P=d.map((v,i)=>[2+i/(d.length-1)*(W-6),Y(v)]),e=P[P.length-1],up=d[d.length-1]>=d[0];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="${smoothPath(P)}L${e[0]},${H}L${P[0][0]},${H}Z" fill="url(#${id})"/><path d="${smoothPath(P)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="3" fill="${up?ACC:'#fff'}" stroke="rgba(0,0,0,.35)"/></svg>`;}
 function updateCrypto(){const T=M.top.slice(0,3),sum=M.top.reduce((a,c)=>a+c.total,0)||1;tween(cr.querySelector('.crv'),M.top.reduce((a,c)=>a+c.total,0),x=>money(x));cr.querySelector('.crd').textContent=M.top.length+' contractors billed';
  cr.querySelector('.crb').innerHTML=T.length?`<div style="display:flex;gap:3px;height:6px">${T.map((c,i)=>`<div class="crs" style="flex:0 0 calc(${c.total/sum*100}% - 2px);border-radius:3px;background:rgba(255,255,255,${[.95,.6,.32][i]});transform-origin:left;transform:scaleX(0);transition:transform .8s var(--ease) ${.1+i*.1}s"></div>`).join('')}</div>`:'';
  RAF(()=>RAF(()=>cr.querySelectorAll('.crs').forEach(b=>b.style.transform='scaleX(1)')));
  cr.querySelector('.crl').innerHTML=T.map((c,i)=>`<div class="row" style="height:50px;${i?'border-top:1px solid rgba(255,255,255,.1)':''}"><div style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div><div class="mono muted" style="font-size:11px">${Math.round(c.total/sum*100)}% of sales</div></div>${spark(c.spark,'fpbs'+i)}<div style="width:80px;text-align:right"><div class="mono" style="font-size:13px">${money(c.total)}</div><div class="mono" style="font-size:11px;color:${c.open?'#fff':ACC}">${c.open?money(c.open)+' due':'paid'}</div></div></div>`).join('');}
 /* Weekly sales capsules */
 const st=q('.stocks');st.innerHTML=`${bg(GR.green)}<div class="in-c"><div class="ttl">Weekly sales</div><div style="margin-top:14px"><span class="big stv" style="font-size:32px">0</span></div><div class="row" style="margin-top:6px;gap:8px"><span class="delta std"></span><span class="muted">this week</span></div><svg class="sts" style="position:absolute;left:16px;bottom:12px" aria-hidden="true"></svg></div><div class="rim"></div>`;
 function updateStocks(instant){const WK=M.weeks.map(w=>w.l),WV=M.weeks.map(w=>w.v);if(!instant)tween(st.querySelector('.stv'),WV[WV.length-1],x=>money(x));const a=WV[WV.length-2],b=WV[WV.length-1];st.querySelector('.std').textContent=a?((b>=a?'↑ ':'↓ ')+Math.abs((b-a)/a*100).toFixed(0)+'%'):'';
  const svg=st.querySelector('.sts'),W=Math.max(160,st.clientWidth-32),Hh=150,pb=18,bw=22,max=Math.max(1,...WV)*1.1,gap=(W-40-bw*WV.length)/(WV.length-1);svg.setAttribute('width',W);svg.setAttribute('height',Hh);const Y=x=>(Hh-pb)*(1-x/max);let s='';
  WV.forEach((x,i)=>{const X=40+i*(bw+gap),today=i===WV.length-1;s+=`<rect x="${X}" y="${Y(max)}" width="${bw}" height="${Hh-pb-Y(max)}" rx="${bw/2}" fill="rgba(0,0,0,.28)"/><rect class="sb" x="${X}" y="${Hh-pb}" width="${bw}" height="0" rx="${bw/2}" fill="${today?ACC:'#fff'}" data-y="${Y(x)}" data-h="${Hh-pb-Y(x)}" style="transition:y .8s var(--ease) ${i*70}ms,height .8s var(--ease) ${i*70}ms"/><text x="${X+bw/2}" y="${Hh-3}" text-anchor="middle" font-size="10" fill="${today?'#fff':T3}" font-family="ui-monospace,Menlo,monospace">${esc(WK[i])}</text><rect class="hit" x="${X-4}" y="0" width="${bw+8}" height="${Hh}" fill="transparent" data-i="${i}"/>`});
  s+=`<text x="0" y="${Y(max/1.1)+3.5}" font-size="9.5" fill="${T3}" font-family="ui-monospace,Menlo,monospace">${money(max/1.1,{compact:true})}</text>`;svg.innerHTML=s;
  RAF(()=>RAF(()=>svg.querySelectorAll('.sb').forEach(b=>{b.setAttribute('y',b.dataset.y);b.setAttribute('height',b.dataset.h)})));
  svg.querySelectorAll('.hit').forEach(h=>{h.onpointermove=e=>{const i=+h.dataset.i;showTip(e.clientX,e.clientY,'Week of '+M.weeks[i].from,[['Sales',money(WV[i]),'#fff']])};h.onpointerleave=hideTip});}
 const per=q('#fpbper');const opts=['3M','6M','1Y'];per.innerHTML=opts.map(k=>`<button type="button" aria-pressed="${S.period===k}">${k}</button>`).join('');
 per.querySelectorAll('button').forEach(b=>b.onclick=()=>{S.period=b.textContent;per.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));updateNW();updateAlloc();updateRet();});
 const updateAll=()=>{updateNW();updateAlloc();updateRet();updateCash();updatePay();updateGoals();updateFlow();updateCrypto();updateStocks();};
 let rz;const ro=new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!D||!alive)return;cancelAnimationFrame(nwRaf);nwGrow=1;drawNW();updateFlow(true);updateStocks(true);updateCash();updateGoals();},120)});[nw,flow,st,cash].forEach(n=>ro.observe(n));
 RAF(()=>{q('#fpbgrid').classList.add('in');root.querySelectorAll('.card').forEach((c,i)=>c.style.transitionDelay=(i*60)+'ms');updateAll();});
 return ()=>{alive=false;frames.forEach(f=>cancelAnimationFrame(f));ro.disconnect();clearTimeout(rz);};}
function fpbModel(s,live){const cat=(pid)=>{const p=fnP(pid);const u=p?p[2]:'';return /mop|floor|drain/i.test(u)?2:/sanitize/i.test(u)?1:0;};
 const mk=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const months=[];for(let i=11;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push({k:mk(d),l:d.toLocaleDateString('en-US',{month:'short'}),v:[0,0,0],cost:0});}
 const byK=Object.fromEntries(months.map(m=>[m.k,m]));const con=new Map();
 live.forEach(v=>{const m=byK[v.date.slice(0,7)];const f=v.t.sub?v.t.total/v.t.sub:1;(v.lines||[]).forEach(l=>{const amt=(+l.qty||0)*(+l.price||0)*f;if(m)m.v[cat(l.pid)]+=amt;});if(m)m.cost+=v.t.cost;
  const c=con.get(v.contractor)||{name:v.contractor,total:0,open:0,byM:{}};c.total+=v.t.total;if(v.status==='sent'||v.status==='overdue')c.open+=v.t.total;c.byM[v.date.slice(0,7)]=(c.byM[v.date.slice(0,7)]||0)+v.t.total;con.set(v.contractor,c);});
 const top=[...con.values()].sort((a,b)=>b.total-a.total).map(c=>Object.assign(c,{spark:months.slice(-7).map(m=>c.byM[m.k]||0)}));
 const weeks=[];for(let i=4;i>=0;i--){const e=new Date();e.setHours(0,0,0,0);e.setDate(e.getDate()-e.getDay()-7*i);const to=new Date(e);to.setDate(to.getDate()+7);const ks=e.toISOString().slice(0,10),ke=to.toISOString().slice(0,10);
  weeks.push({l:i?'-'+i+'w':'Now',from:e.toLocaleDateString('en-US',{month:'short',day:'numeric'}),v:live.filter(v=>v.date>=ks&&v.date<ke).reduce((a,v)=>a+v.t.total,0)});}
 const billed=live.reduce((a,v)=>a+v.t.total,0),paid=live.filter(v=>v.status==='paid').reduce((a,v)=>a+v.t.total,0);const td=fnToday();
 const unpaid=live.filter(v=>v.status==='sent'||v.status==='overdue').sort((a,b)=>(a.due||a.date)<(b.due||b.date)?-1:1).map(v=>({name:v.contractor,date:v.due?new Date(v.due+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'',amount:v.t.total,over:v.status==='overdue'||(v.due&&v.due<td)}));
 const mt=months.map(total3=>total3.v[0]+total3.v[1]+total3.v[2]);
 return {cats:['3-comp wash','3-comp sanitize','Mop sink & floors'],months,top,weeks,billed,paid,open:billed-paid,unpaid,count:live.length,thisMonth:mt[mt.length-1],best:Math.max(0,...mt),asof:'Updated '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})};}
function fpbRender(el,s,live){if(!document.getElementById('fpb-css')){const st=document.createElement('style');st.id='fpb-css';st.textContent=FPB_CSS;document.head.append(st);}
 const M=fpbModel(s,live);const key=JSON.stringify([M.months,M.top,M.weeks,M.billed,M.paid,M.unpaid]);
 if(window.__fpb&&window.__fpb.key===key){el.append(window.__fpb.host);return;}
 if(window.__fpb&&window.__fpb.stop)window.__fpb.stop();const host=document.createElement('div');host.className='fpb';el.append(host);const stop=fpbMount(host,M);window.__fpb={key,host,stop};}
