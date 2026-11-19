from pathlib import Path
from PIL import Image,ImageDraw
D=Path(__file__).resolve().parent
bg=(30,30,35);sheet=Image.new('RGB',(1536,1050),bg);draw=ImageDraw.Draw(sheet)
def panel(path,box,label):
 draw.text((box[0],box[1]),label,fill=(240,230,210));im=Image.open(path).convert('RGBA');im.thumbnail((box[2],box[3]),Image.Resampling.NEAREST);sheet.paste(im.convert('RGB'),(box[0],box[1]+26))
panel(D/'seeds/review-4x-dark.png',(20,20,400,600),'Seeds · approved G2')
panel(D/'fx-seat/review-4x-dark.png',(450,20,500,600),'FX seat · approved final')
panel(D/'fx-big/review-4x-dark.png',(970,20,540,330),'FX big atlas · 4× dark')
panel(D/'fx-big/test-pot-crops-4x.png',(970,400,540,620),'FX big on Tho Dao + 3 plants')
sheet.save(D/'contact-sheet.png')
