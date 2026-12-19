"""Create only the new cabinet; keep every pre-existing arcade asset intact."""
from pathlib import Path
from PIL import Image, ImageDraw
base=Path('assets/arcade')
im=Image.open(base/'cabinet-future.png').convert('RGBA')
d=ImageDraw.Draw(im)
# Retain the original gold cabinet chassis and control deck.
d.rectangle((9,9,68,18),fill='#edb762')
font={'M':[17,27,21,21,17,17,17],'O':[14,17,17,17,17,17,14],
'V':[17,17,17,17,17,10,4],'E':[31,16,16,30,16,16,31],
'2':[14,17,1,2,4,8,31],'I':[14,4,4,4,4,4,14],
'N':[17,25,25,21,19,19,17],'T':[31,4,4,4,4,4,4]}
def bitmap(text,x,y,color):
 for ch in text:
  for row,v in enumerate(font[ch]):
   for col in range(5):
    if v&(1<<(4-col)):d.point((x+col,y+row),fill=color)
  x+=6
bitmap('MOVE2MINT',12,10,'#211820')
d.rectangle((16,25,61,50),fill='#356775')
d.rectangle((17,26,60,49),outline='#a0d3cf')
for x,y in [(21,31),(47,29),(45,42)]:
 d.rectangle((x,y,x+6,y+6),fill='#4f3930')
 d.rectangle((x+1,y+1,x+5,y+5),fill='#ffcc00')
 d.line((x+2,y+2,x+4,y+2),fill='#fff2bd')
sprite=Image.open('assets/move-to-mint/idle1+.png').convert('RGBA')
sprite=sprite.crop(sprite.getbbox())
sprite.thumbnail((12,20),Image.Resampling.NEAREST)
im.alpha_composite(sprite,(31,29))
im.save(base/'cabinet-move-to-mint.png',optimize=True)
