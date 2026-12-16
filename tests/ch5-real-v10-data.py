"""Compare every generated raw cell to every source BIFF sheet; verify deterministic regeneration."""
import hashlib,json,os,subprocess,sys
from pathlib import Path
import xlrd
ROOT=Path(__file__).resolve().parents[1];BASE=ROOT/'platform-v2/ch5-jianwang';OUT=ROOT/'docs/design/chapter-five/real-data-v10-2026-12-15'
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/Users/pm/Desktop/项目作业1-6/项目456要求/项目作业5：道路交通事故数据深度分析实验—揭示道路交通事故规律与发生机理/项目作业5表格数据资料')
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
generated=[BASE/'real-data.js',BASE/'table13-full.js',BASE/'assets/xls/manifest.json'];before=[digest(p) for p in generated]
subprocess.run([sys.executable,str(BASE/'parse-xls.py')],check=True);assert before==[digest(p) for p in generated]
raw=json.loads((BASE/'real-data.js').read_text().removeprefix('window.JW5Real=').strip().removesuffix(';'));full=json.loads((BASE/'table13-full.js').read_text().removeprefix('window.JW5Full13=').strip().removesuffix(';'))
results=[]
for t in raw['tables']:
 f=source/t['filename'];copied=BASE/'assets/xls'/t['filename'];assert f.read_bytes()==copied.read_bytes()
 sh=xlrd.open_workbook(str(f),formatting_info=True).sheet_by_index(0);actual=[sh.row_values(i) for i in range(sh.nrows)];r=full if t['id']=='13' else t
 assert r['raw']==actual;assert r['headers']==actual[:r['totalExcelRow']-1];assert r['mergedCells']==[list(x) for x in sh.merged_cells]
 assert t['total']==[int(actual[t['totalExcelRow']-1][c]) for c in t['columns']]
 for row in r['rows']:
  assert list(row['values'].values())==[int(actual[row['excelRow']-1][c]) for c in t['columns']]
 results.append(dict(id=t['id'],filename=t['filename'],excelRows=sh.nrows,detailRows=len(r['rows']),total=t['total'],sha256=digest(f),exactCells=True))
(OUT/'data-validation.json').write_text(json.dumps(dict(deterministic=True,tables=results),ensure_ascii=False,indent=2))
print('PASS all 21 files byte-equal, every raw cell/header/merged range and detail value exact; deterministic regeneration.')
