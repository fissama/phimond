from pathlib import Path
import runpy
from PIL import Image,ImageDraw
D=Path(__file__).resolve().parents[1]
# Rebuild the prior depth/pest contact sheet using its existing non-destructive builder.
runpy.run_path(str(D/'tools/build_contact_sheet.py'))
base=Image.open(D/'contact-sheet.png').convert('RGB')
out=Image.new('RGB',(1536,2630),(30,30,35));out.paste(base,(0,0));draw=ImageDraw.Draw(out)
draw.text((20,2120),'UI ICON ATLAS · 20 cells / 48px',(240,230,210));icons=Image.open(D/'icons-review-4x-dark.png').convert('RGB');icons.thumbnail((384,480),Image.Resampling.NEAREST);out.paste(icons,(20,2148))
draw.text((430,2148),'20 distinct icons · 40 palette colors · 4×5 grid',(235,222,200));out.save(D/'contact-sheet.png')
