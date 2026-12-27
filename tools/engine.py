import csv,re,json,sys
from datetime import datetime,timedelta
sup_csv,walk_csv,out=sys.argv[1],sys.argv[2],sys.argv[3]
EV={'2026-11-25':'Pre-event test (form setup)','2026-11-28':'Miami Hurricanes vs Boston College','2026-11-29':'Dolphins vs Jets','2026-12-03':'Usher & Chris Brown – Night 1','2026-12-05':'Usher & Chris Brown – Night 2','2026-12-13':'Dolphins vs Bears','2026-12-19':'CFP First Round: Miami vs Texas Tech','2026-12-27':'Dolphins vs Chargers','2027-01-03':'Dolphins vs Bills'}
def parse(s):
    m=re.match(r'(\d+)/(\d+)(?:/(\d+))?\s+(\d+):(\d+)(?::\d+)?\s*([ap])',s.strip(),re.I)
    if not m: return None
    mo,d=int(m[1]),int(m[2]);y=int(m[3]) if m[3] else (2026 if mo>=6 else 2027)
    if y<100: y+=2000
    return datetime(y,mo,d,int(m[4])%12+(12 if m[6].lower()=='p' else 0),int(m[5]))
def num(v):
    m=re.search(r'-?\d+(\.\d+)?',v or '');return float(m.group()) if m else None
def fl(s):
    m=re.search(r'\b([1-4])\d\d',s or '');return {'1':'100','2':'200','3':'300','4':'400'}[m.group(1)] if m else 'Other'
def sno(s):
    t=(s or '').strip();m=re.search(r'\b([1-4]\d\d)\s([A-Za-z])$',t)
    if m: return (m.group(1)+m.group(2)).upper()
    m=re.search(r'\b[1-4]\d\d[A-Za-z]?\b',t);return m.group().upper() if m else ''
rows=[]
def add(dt,stand,form,by,item,rd,iss):
    ev=(dt-timedelta(hours=4)).date().isoformat();bad=[z for z in rd if z[2]];h=dt.hour;f=lambda v:'%g'%v
    rows.append({'id':dt.strftime('%Y-%m-%dT%H:%M')+'|'+stand.strip()+'|'+form[0],'event_date':ev,'game':EV.get(ev,ev),'date':dt.date().isoformat(),'time':f"{(h%12) or 12}:{dt.minute:02d} {'AM' if h<12 else 'PM'}",'hour':f'{h:02d}','ts':dt.strftime('%Y-%m-%dT%H:%M'),
     'floor':fl(stand),'stand_no':sno(stand),'stand':stand.strip(),'form':form,'logged_by':(by or '').strip(),'item':(item or '').strip(),'readings':'; '.join(f'{a} {f(b)}°F' for a,b,c in rd),'readings_count':len(rd),'out_of_range':len(bad),'out_detail':'; '.join(f'{a} {f(b)}°F' for a,b,c in bad),'issues':iss})
SL=['Poultry','Ground Meat','Pork & Beef','Seafood','Shellfish','Hot Dogs/Sausage']
for x in list(csv.reader(open(sup_csv,encoding='utf-8-sig')))[1:]:
    x+=['']*12;dt=parse(x[0])
    if not dt: continue
    rd=[(l,num(x[5+i]),num(x[5+i])<135) for i,l in enumerate(SL) if num(x[5+i]) is not None]
    add(dt,x[1],'Supervisor HACCP',x[2],x[4],rd,' | '.join(s.strip() for s in [x[3],x[11]] if s.strip()))
WL=[('RIC 1','>',41),('RIC 2','>',41),('RIC 3','>',41),('RIF 1','>',0),('RIF 2','>',0),('RIF 3','>',0),('PC 1','>',41),('PC 2','>',41),('UCC','>',41),('DW','',0),('Chicken','<',135),('Beef','<',135),('Pork','<',135),('Cold Holding Food Temp','>',41),('Hand Sink','<',100),('3-Compartment Sink','<',110)]
for x in list(csv.reader(open(walk_csv,encoding='utf-8-sig')))[1:]:
    x+=['']*21;dt=parse(x[0])
    if not dt: continue
    rd=[]
    for i,(l,op,lim) in enumerate(WL):
        v=num(x[2+i])
        if v is not None: rd.append((l,v,(v>lim) if op=='>' else (v<lim) if op=='<' else False))
    add(dt,x[1],'H&S Team Walk',x[20],'Equipment check',rd,' | '.join(s.strip() for s in [x[18],x[19]] if s.strip()))
rows.sort(key=lambda z:z['ts'])
json.dump(rows,open(out,'w'),ensure_ascii=False)
print(len(rows),'rows, newest',rows[-1]['ts'] if rows else '-')
