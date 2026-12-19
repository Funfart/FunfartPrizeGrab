"""Original pixel-art badge and service-counter assets. Does not modify prior assets."""
from pathlib import Path
from PIL import Image, ImageDraw
import ast
A=Path('assets/arcade'); B=Path('assets/achievements'); B.mkdir(exist_ok=True)
# Reuse the arcade's existing 5x7 pixel type, without rerunning its generator.
tree=ast.parse(Path('tools/generate-arcade-art.py').read_text())
font_node=next(n.value for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='FONT' for t in n.targets))
FONT={ast.literal_eval(k):([0]*7 if ast.literal_eval(k)==' ' else ast.literal_eval(v)) for k,v in zip(font_node.keys,font_node.values)}
def text(d,center,y,s,c):
    x=center-(len(s)*6-1)//2
    for ch in s:
        for j,row in enumerate(FONT[ch]):
            for i in range(5):
                if row&(1<<(4-i)): d.point((x+i,y+j),fill=c)
        x+=6
im=Image.open(A/'cabinet-future.png').convert('RGBA');d=ImageDraw.Draw(im)
d.rectangle((9,9,68,17),fill='#bcacd8');text(d,39,10,'NEXT UP','#271c38')
im.save(A/'cabinet-expansion.png',optimize=True)
im=Image.open(A/'counter.png').convert('RGBA');d=ImageDraw.Draw(im)
d.rectangle((11,21,118,44),fill='#362b42')
text(d,65,23,'REDEEM / RECYCLE','#ffd18f');text(d,65,35,'REWARD EXCHANGE','#f1b0cb')
d.rectangle((8,5,40,13),fill='#423247',outline='#e4b477');text(d,24,5,'DESK','#ffda9e')
for x,c in [(52,'#9edfd6'),(68,'#cdb2f3'),(84,'#f6a8ca'),(100,'#e8c587')]:
    d.rectangle((x,6,x+12,13),fill=c,outline='#211829')
    d.line([(x+2,7),(x+10,7)],fill='#fff5d6')
im.save(A/'counter-service.png',optimize=True)
# Ten distinct original, 48x48 pixel badges, designed for readable small display.
palettes={
 'first':('#81d5cb','#2e7278','star'), 'bronze':('#d49864','#80543b','bolt'),
 'silver':('#c9d9ec','#536d95','diamond'),'gold':('#ffd27e','#aa683c','crown'),
 'legend':('#f0a1d7','#934a8f','flame'),'icon':('#b9f07e','#417b57','crown'),
 'explorer':('#b3a7ff','#62519d','compass'),'rookie':('#91d7d4','#306a75','star'),
 'specialist':('#e8b0f6','#744890','bolt'),'master':('#ffcf71','#a66b31','crown')
}
shapes={
 'star':[(24,12),(28,20),(37,21),(30,27),(32,36),(24,31),(16,36),(18,27),(11,21),(20,20)],
 'bolt':[(27,10),(13,26),(23,26),(20,38),(35,20),(25,20)],
 'diamond':[(24,11),(36,23),(24,37),(12,23)],
 'crown':[(12,16),(19,22),(24,12),(29,22),(36,16),(33,33),(15,33)],
 'flame':[(26,10),(30,19),(36,23),(36,30),(32,36),(24,39),(17,35),(12,29),(13,22),(19,17),(21,25)],
 'compass':[(24,10),(28,20),(38,24),(28,28),(24,38),(20,28),(10,24),(20,20)]
}
for name,(light,shade,shape) in palettes.items():
    im=Image.new('RGBA',(48,48));d=ImageDraw.Draw(im)
    outer=[(16,3),(31,3),(42,12),(45,30),(35,42),(24,46),(12,42),(3,30),(6,12)]
    d.polygon(outer,fill='#181222')
    d.polygon([(17,5),(30,5),(40,13),(43,29),(34,40),(24,43),(13,40),(5,29),(8,13)],fill=light)
    d.polygon([(18,9),(29,9),(37,16),(39,28),(31,37),(24,40),(16,37),(9,28),(11,16)],fill=shade)
    d.polygon([(18,11),(29,11),(35,17),(37,28),(30,35),(24,38),(17,35),(11,28),(13,17)],fill='#292238')
    d.polygon(shapes[shape],fill=light,outline='#100c1b')
    d.line([(17,6),(29,6),(37,11)],fill='#fff1cf',width=2)
    for x,y in [(7,23),(40,23),(23,40)]: d.rectangle((x,y,x+1,y+1),fill='#fff1cf')
    if name in ('master','icon','legend'): d.rectangle((22,5,25,7),fill='#fff5d8')
    im.save(B/(name+'.png'),optimize=True)
