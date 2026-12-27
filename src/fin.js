
const FN_KEY='hrs-fin-v1';
const FN_PRODUCTS=[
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
 const bar=mk('div','tk-bar');const vs=mk('div','tk-vs');[['overview','Overview'],['invoices','Invoices'],['stock','Stock'],['products','Products & prices']].forEach(([k,l])=>{const b=mk('button','tk-v'+(view===k?' on':''),l);b.type='button';b.setAttribute('aria-pressed',view===k?'true':'false');b.onclick=()=>dash.setParams({fnv:k==='overview'?null:k});vs.append(b);});
 const sp=mk('div');sp.style.flex='1';const nb=mk('button','tk-btn pr','+ New invoice');nb.type='button';nb.onclick=()=>dash.setParams({fno:'new'});bar.append(vs,sp,nb);el.append(bar);
 el.append(mk('p','tk-note','Bill contractors for the Ecolab products. Prices and invoices are saved on this device.'));
 if(p.fno){const inv=p.fno==='new'?{}:s.invoices.find(v=>v.id===p.fno);if(inv)fnEditor(el,s,inv);}
 const priced=fnAll(s).filter(x=>s.prices[x[0]]&&+s.prices[x[0]].price>0).length;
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
 if(!live.length){el.append(mk('div','cc-empty',priced?'No invoices sent yet. Use “+ New invoice”, then set it to Sent or Paid.':'Start in “Products & prices”: add our cost and the price we charge for each Ecolab product. Then create the first invoice.'));return;}
 fpbRender(el,s,live);});
