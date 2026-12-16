"""Orca Chromium QA helper. Uses real keyboard/input commands; eval is read-only.
Usage: python3 tests/ch5-ui.py PAGE snapshot|button LABEL|fill LABEL VALUE|select LABEL VALUE|shot NAME|audit
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

PAGE = sys.argv[1]
ORCA = os.environ.get('ORCA_CLI_COMMAND', 'orca')
ROOT = Path(__file__).resolve().parents[1]

def call(*args, raw=False):
    p = subprocess.run([ORCA, *args, '--page', PAGE] + ([] if raw else ['--json']), text=True, capture_output=True)
    if p.returncode:
        raise RuntimeError(p.stdout + p.stderr)
    if raw:
        return p.stdout
    result = json.loads(p.stdout)
    if not result.get('ok'):
        raise RuntimeError(result)
    return result['result']

def ref(label, kind):
    text = call('snapshot', '--interactive', raw=True)
    lines = [line for line in text.splitlines() if kind in line and ('"' + label + '"' in line or '"' + label in line)]
    if len(lines) != 1:
        raise RuntimeError(f'Expected one {kind} {label}, got {lines}\n{text}')
    if '[disabled' in lines[0]:
        raise RuntimeError('Control is disabled: ' + lines[0])
    return '@' + re.search(r'ref=(e\d+)', lines[0]).group(1)

def button(label):
    target = ref(label, 'button')
    call('focus', '--element', target)
    return call('keypress', '--key', 'Enter')

def eval_read(expression):
    return call('eval', '--expression', expression)['result']

def audit():
    return json.loads(eval_read('''JSON.stringify((()=>{const f=document.querySelector('#jianwangStage'),d=f?.contentDocument,w=f?.contentWindow;const b=d?.querySelector('.action-row .primary, .submit-form>.primary, [data-action=seal]');const r=b?.getBoundingClientRect();return {width:innerWidth,height:innerHeight,stageWidth:w?.innerWidth,stageHeight:w?.innerHeight,hostOverflow:document.documentElement.scrollWidth>innerWidth+1,stageOverflow:d?.documentElement.scrollWidth>w?.innerWidth+1,stageScrollHeight:d?.documentElement.scrollHeight,step:DaoanCh5.getState().step,primary:r?{top:r.top,bottom:r.bottom,inside:r.bottom<=w.innerHeight}:null,noAi:state.noAiActive,referenceLoaded:!!d&&w.performance.getEntriesByType('resource').some(r=>r.name.endsWith('reference.json')),broken:[...document.images,...d?.images||[]].filter(i=>i.getClientRects().length&&(!i.complete||!i.naturalWidth)).map(i=>i.src)}})())'''))

if __name__ == '__main__':
    action = sys.argv[2]
    if action == 'snapshot':
        print(call('snapshot', '--interactive', raw=True))
    elif action == 'button':
        r = button(sys.argv[3]); print(json.dumps({'action': action, 'label': sys.argv[3], 'effect': r.get('effects', {}).get('url', 'performed')}, ensure_ascii=False))
    elif action == 'fill':
        call('fill', '--element', ref(sys.argv[3], 'textbox'), '--value', sys.argv[4]); print('Filled ' + sys.argv[3])
    elif action == 'select':
        call('select', '--element', ref(sys.argv[3], 'combobox'), '--value', sys.argv[4]); print('Selected ' + sys.argv[3] + ' = ' + sys.argv[4])
    elif action == 'shot':
        result = call('screenshot'); path = ROOT / 'docs/design/evidence/ch5' / (sys.argv[3] + '.png'); shutil.copyfile(result['path'], path); print(path)
    elif action == 'audit':
        print(json.dumps(audit(), ensure_ascii=False))
