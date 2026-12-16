"""Deterministic BIFF ingestion. pip install xlrd==2.0.2; python parse-xls.py [source]."""
import hashlib, json, pathlib, shutil, sys
import xlrd
BASE = pathlib.Path(__file__).resolve().parent
SOURCE = pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else BASE/'assets/xls'
DEST = BASE/'assets/xls'
DEST.mkdir(parents=True, exist_ok=True)
keys = ['accidents','deaths','injuries','loss']
tables=[]
clean=lambda v: ' '.join(v.split()) if isinstance(v,str) else int(v) if isinstance(v,float) and v.is_integer() else v
for f in sorted(SOURCE.glob('*.xls'),key=lambda p:int(p.name.split('-')[0])):
    if f.resolve()!= (DEST/f.name).resolve(): shutil.copyfile(f,DEST/f.name)
    book=xlrd.open_workbook(str(f),formatting_info=True); sh=book.sheet_by_index(0)
    raw=[sh.row_values(i) for i in range(sh.nrows)]
    n=int(f.name.split('-')[0]); cols=[i for i,v in enumerate(raw[4]) if clean(v) in ['次数','死亡人数','受伤人数','直接财产损失(元)']]
    assert len(cols)==4, f.name
    total_index=next(i for i,r in enumerate(raw) if ''.join(str(x) for x in r[:cols[0]]).replace('\u3000','').replace('\xa0','').replace(' ','')=='合计')
    total=[clean(raw[total_index][c]) for c in cols]; rows=[]; hierarchy=['']*cols[0]
    for i,r in enumerate(raw[total_index+1:],total_index+1):
        if not all(isinstance(r[c],(int,float)) for c in cols):continue
        parts=[clean(x) for x in r[:cols[0]]]
        for j,p in enumerate(parts):
            if p: hierarchy[j]=p; hierarchy[j+1:]=['']*(len(hierarchy)-j-1)
        label=next((p for p in reversed(parts) if p),'')
        subtotal='小计' in label.replace(' ','')
        name=' / '.join(x for x in hierarchy if x) if len(parts)>1 else label
        row=dict(id=len(rows),name=name,label=label,excelRow=i+1,hierarchy=list(hierarchy),subtotal=subtotal,values=dict(zip(keys,[clean(r[c]) for c in cols])),percentages=dict(zip(keys,[clean(r[c+1]) for c in cols])) if n!=13 else {})
        if n==13:row.update(delta=dict(zip(keys,[clean(r[c+1]) for c in cols])),rates=dict(zip(keys,[round(r[c+2]*100,2) for c in cols])),base=dict(zip(keys,[clean(r[c]-r[c+1]) for c in cols])))
        rows.append(row)
    coverage='快报' if '快报' in raw[0][0] else '全项'; scope='子集' if n in [6,16,17,19] else '总量'
    subset={6:'仅国省道路',16:'仅涉及机动车，排除1起非机动车三轮车',19:'仅涉及机动车，排除1起非机动车三轮车',17:'仅持证有驾龄驾驶人，排除36起无证驾驶与1起非机动车'}
    category='时序分布' if n<=3 else '道路设施' if n<=11 else '形态原因' if n<=15 else '人车伤亡'
    tables.append(dict(id=f'{n:02}',title=f.stem.split('-',1)[1].replace('四项指数','').strip(),filename=f.name,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),raw=raw,mergedCells=sh.merged_cells,headers=raw[:total_index],totalExcelRow=total_index+1,columns=cols,rows=rows,total=total,coverage=coverage,scope=scope,category=category,year=2025,period='2025年1月至2025年12月',release=clean(raw[0][0]),population=coverage+' · '+('全区总量' if scope=='总量' else subset[n]),range=subset.get(n,'全区道路交通事故总量')+'；四指标合计：'+' / '.join(map(str,total)),footnote='同一统计期的不同边际报表不能直接配对个案。'))
assert len(tables)==21
full=tables[12]
(BASE/'table13-full.js').write_text('window.JW5Full13='+json.dumps(full,ensure_ascii=False,separators=(',',':'))+';\n')
rates=[round(full['raw'][full['totalExcelRow']-1][c+2]*100,2) for c in full['columns']]
bases=[clean(full['raw'][full['totalExcelRow']-1][c]-full['raw'][full['totalExcelRow']-1][c+1]) for c in full['columns']]
yoy=[dict(metric=k,current=full['total'][i],rate=rates[i],base=bases[i]) for i,k in enumerate(keys)]
# No absolute changes, old bases, or original raw cells are shipped with the sealed view.
tables[12]={k:v for k,v in full.items() if k not in ['raw','headers','mergedCells','rows']}
tables[12]['rows']=[{k:v for k,v in r.items() if k not in ['delta','base']} for r in full['rows']]
payload=json.dumps(dict(tables=tables,yoy=[{k:v for k,v in y.items() if k!='base'} for y in yoy]),ensure_ascii=False,separators=(',',':'))
(BASE/'real-data.js').write_text('window.JW5Real='+payload+';\n')
(BASE/'assets/xls/manifest.json').write_text(json.dumps([dict(id=t['id'],filename=t['filename'],sha256=t['sha256'],total=t['total'],rows=len(t['rows']),totalExcelRow=t['totalExcelRow']) for t in tables],ensure_ascii=False,indent=2)+'\n')
print('Parsed 21 original workbooks; exact cells and hierarchy retained.')
