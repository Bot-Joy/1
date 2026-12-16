import importlib.util,sys,time
from pathlib import Path
p=Path(__file__).with_name('ch5-real-v10-ui.py');spec=importlib.util.spec_from_file_location('v10',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.Browser(sys.argv[1],'native-drag');b.viewport(1500,863);b.key('3 线索串联');b.wait_step(3);b.key('道路设施');b.snap()
start=b.point('[data-chest="04"]');target=b.dom('(()=>{let r=d.querySelector("#board").getBoundingClientRect(),f=parent.document.querySelector("#jianwangStage").getBoundingClientRect();return {x:r.x+r.width*.5+f.x,y:r.y+45+f.y}})()')
b.mouse('move',start);b.mouse('down',start)
for t in [.2,.4,.7,1]:b.mouse('move',{'x':start['x']+(target['x']-start['x'])*t,'y':start['y']+(target['y']-start['y'])*t})
b.mouse('up',target);b.snap();assert any(c['key']=='04' for c in b.state()['caseBoards']['collision']['cards'])
old=next(c for c in b.state()['caseBoards']['collision']['cards'] if c['key']=='04');start=b.point('[data-card="04"] .card-handle span');target={'x':start['x']-120,'y':start['y']+30};b.mouse('move',start);b.mouse('down',start)
for t in [.3,.6,1]:b.mouse('move',{'x':start['x']+(target['x']-start['x'])*t,'y':start['y']+(target['y']-start['y'])*t})
b.mouse('up',target);b.snap();new=next(c for c in b.state()['caseBoards']['collision']['cards'] if c['key']=='04');assert old['x']!=new['x'] or old['y']!=new['y']
# Trusted anchor drag links an image card to a real table card.
b.drag('[data-card="chart:12"] .line-anchor','[data-card="05"] .card-handle span');assert len(b.state()['links'])>0
b.capture_geometry('24-multicard-drag-wires');b.save_result({'draggedOntoBoard':True,'moved':True,'anchorDrag':True,'cards':b.state()['caseBoards']['collision']['cards'],'links':b.state()['links']});print('NATIVE DRAG PASS',flush=True)
