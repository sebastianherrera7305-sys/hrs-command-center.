import csv,re,json,sys
from datetime import datetime,timedelta
CL=['Fryers: floor dry, no grease','Fryers: lids on, outside wiped','Fryers: baskets clean and hung','Fryers: no food or debris','Floors: swept and mopped, under equipment too','Floors: mats lifted and cleaned','Floors: drains clear, covers on','Floors: no mold on walls or ceiling','Coolers: door closed, 41°F / 0°F','Coolers: gaskets clean, not torn','Coolers: no spills, ice or water','Coolers: food covered, labeled, dated','Ovens: oven, racks, conveyor clean','Ovens: hood vents degreased','Ovens: outside and handles wiped','Sinks: 3-comp sink empty, trays upside down','Sinks: handsink clear, soap and towels','Sinks: mop hung to dry','Sinks: no leaks or standing water','Storage: everything 6" off the floor','Storage: cardboard thrown out','Storage: chemicals away from food','Bar: soda guns and holders, no sugar','Bar: beer dispensers capped','Bar: ice bins, under shelves clean']
SF=['All units closed, in temp','Equipment off','No slip hazards','No pests','Sensors online, no alerts','Food license posted']
rows=[]
for x in list(csv.reader(open(sys.argv[1],encoding='utf-8-sig')))[1:]:
    x+=['']*215;m=re.match(r'(\d+)/(\d+)/(\d+)\s+(\d+):(\d+)',x[0])
    if not m: continue
    dt=datetime(int(m[3]),int(m[2]),int(m[1]),int(m[4]),int(m[5]));st=(x[79] or x[3] or x[4]).strip()
    c=[x[184+i].strip() for i in range(25)];s=[x[209+i].strip() for i in range(6)]
    p=c.count('Pass');f=c.count('Fail');sn=re.search(r'\b([1-4]\d\d)\s?([A-Za-z])$',st.strip()) or re.search(r'\b[1-4]\d\d[A-Za-z]?\b',st);h=dt.hour
    fails=[CL[i] for i in range(25) if c[i]=='Fail']+['Safety: '+SF[i] for i in range(6) if s[i]=='No']
    notes=' | '.join(v.strip() for v in [x[15],x[23],x[31],x[38],x[45],x[52],x[60],x[69]] if v.strip())
    rows.append({'id':dt.strftime('%Y-%m-%dT%H:%M')+'|'+st,'event_date':(dt-timedelta(hours=4)).date().isoformat(),'date':dt.date().isoformat(),'time':f"{(h%12) or 12}:{dt.minute:02d} {'AM' if h<12 else 'PM'}",'ts':dt.strftime('%Y-%m-%dT%H:%M'),
      'stand':st,'stand_no':re.sub(r'\s','',sn.group()).upper() if sn else '','floor':({'1':'100','2':'200','3':'300','4':'400'}[sn.group()[0]] if sn else 'Other'),'supervisor':x[5].strip(),
      'pass':p,'fail':f,'na':c.count('N/A'),'pct':round(p/(p+f)*100) if p+f else 0,'safety_no':s.count('No'),'fails':'; '.join(fails),
      'standard':'Yes' if x[73].startswith('Yes') else 'No','zones_failed':x[74].strip(),'broken':x[71].strip() if x[70].startswith('Yes') else '','weekday':'Yes' if x[75].startswith('Yes') else 'No','notes':notes})
json.dump(rows,open(sys.argv[2],'w'),ensure_ascii=False);print(len(rows))
for r in rows: print(r['event_date'],r['stand'],r['pct'],r['fails'],'|',r['broken'][:30])
