"""Key-frame GIF from one ordinary trial's verified native mouse interaction.
This is an evidence sequence, not a continuous recording or synthetic motion.
"""
import json,sys
from pathlib import Path
sys.path.insert(0,'/tmp/ch5-evidence-libs')
from PIL import Image
OUT=Path(__file__).resolve().parents[1]/'docs/design/chapter-five/five-step-2026-12-14/evidence'
result=json.loads((OUT/'browser-results.json').read_text())
actions=json.loads((OUT/'browser-actions.json').read_text())
assert result['ordinaryCompleted'] and result['final']['submission']
assert len(result['final']['links'])>=1 and result['realDrag']
downs=[i for i,a in enumerate(actions) if a['args'][:2]==['mouse','down']]
assert downs
start=downs[-1];end=next(i for i in range(start+1,len(actions)) if actions[i]['args'][:2]==['mouse','up'])
drag=actions[start:end+1]
assert sum(a['args'][:2]==['mouse','move'] for a in drag)>=4
paths=[OUT/p for p in ['04-missing-core-evidence.png','05-live-drag.png','06-valid-chain.png']]
images=[Image.open(p).convert('RGB').resize((979,647)).quantize(colors=128) for p in paths]
images[0].save(OUT/'real-drag.gif',save_all=True,append_images=images[1:],duration=[900,1400,1500],loop=0,optimize=True)
(OUT/'drag-actions.json').write_text(json.dumps({'source':'ordinary browser-actions.json','trial':result['key'],'nativeMouseCommands':drag,'coordinates':result['realDrag'],'frames':[p.name for p in paths],'continuousRecording':False,'description':'缺证、真实拖线、连对的原始关键帧序列；未生成中间图像。'},ensure_ascii=False,indent=2))
print('PASS native drag has 4 moves and accepted chain; assembled 3 real key frames, not a continuous recording.')
