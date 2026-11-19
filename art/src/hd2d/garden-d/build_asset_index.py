from pathlib import Path
import json
ROOT=Path(__file__).resolve().parent
m=json.loads((ROOT/'manifest.json').read_text())
lines=['# Garden-D Asset Index','', 'Machine-readable handoff for Phase B. Every row reports the manifest state; none are self-approved by this handoff.','', '| ID | File | Cell | Pivot | FPS | Loop | Family / level | Status |','|---|---|---|---|---:|---|---|---|']
for a in m['assets']:
 cell=a.get('cell_px') or a.get('px') or a.get('size_px')
 pivot=a.get('pivot','—')
 fps=a.get('fps','—'); loop=a.get('loop','—')
 anim=a.get('anim')
 if anim:
  p=ROOT/anim
  if p.exists():
   try:
    d=json.loads(p.read_text())
    if not cell: cell=d.get('frame_size')
    if 'rows' in d:
     fps='/'.join(str(x.get('fps','—')) for x in d['rows']);loop='/'.join('loop' if x.get('loop') else 'once' for x in d['rows'])
    elif 'animations' in d:
     fps='/'.join(f"{k}:{v.get('fps','—')}" for k,v in d['animations'].items());loop='/'.join(f"{k}:{'loop' if v.get('loop') else 'once'}" for k,v in d['animations'].items())
    elif 'fps' in d:fps=d['fps'];loop=d.get('loop',loop)
   except Exception: pass
 family=a.get('family') or a.get('category','—')
 level=a.get('level')
 if a['id']=='icons':
  family='seed/crop H,F,D,R,N,T; tools; pot; mutation 1–3; bug badge'
 if level is not None:family=f'{family} / level {level}'
 lines.append(f"| `{a['id']}` | `{a['file']}` | `{cell}` | `{pivot}` | {fps} | {loop} | {family} | `{a.get('status','—')}` |")
(ROOT/'ASSET-INDEX.md').write_text('\n'.join(lines)+'\n')
print(f'indexed {len(m["assets"])} assets')
