"""Original Funfart Arcade pixel-art asset source. Run from project root with Pillow."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import random
O=Path("assets/arcade"); O.mkdir(parents=True,exist_ok=True)
R=random.Random(2781)
INK="#160f24"; DARK="#231b31"; STEEL="#53435d"; LIT="#9c829f"
def new(w,h): return Image.new("RGBA",(w,h),(0,0,0,0))
def rect(d,b,c,outline=None): d.rectangle(b,fill=c,outline=outline)
def line(d,pts,c,width=1): d.line(pts,fill=c,width=width)
def poly(d,pts,c,outline=None):d.polygon(pts,fill=c,outline=outline)
# Original 5×7 pixel type. Each row is a 5-bit mask.
FONT={
"A":[14,17,17,31,17,17,17],"B":[30,17,17,30,17,17,30],"C":[14,17,16,16,16,17,14],"D":[30,17,17,17,17,17,30],
"E":[31,16,16,30,16,16,31],"F":[31,16,16,30,16,16,16],"G":[14,17,16,23,17,17,15],"H":[17,17,17,31,17,17,17],
"I":[14,4,4,4,4,4,14],"J":[7,2,2,2,18,18,12],"K":[17,18,20,24,20,18,17],"L":[16,16,16,16,16,16,31],
"M":[17,27,21,21,17,17,17],"N":[17,25,25,21,19,19,17],"O":[14,17,17,17,17,17,14],"P":[30,17,17,30,16,16,16],
"Q":[14,17,17,17,21,18,13],"R":[30,17,17,30,20,18,17],"S":[15,16,16,14,1,1,30],"T":[31,4,4,4,4,4,4],
"U":[17,17,17,17,17,17,14],"V":[17,17,17,17,17,10,4],"W":[17,17,17,21,21,27,17],"X":[17,17,10,4,10,17,17],
"Y":[17,17,10,4,4,4,4],"Z":[31,1,2,4,8,16,31],"0":[14,17,19,21,25,17,14],"1":[4,12,4,4,4,4,14],
"2":[14,17,1,2,4,8,31],"3":[30,1,1,14,1,1,30],"4":[2,6,10,18,31,2,2],"5":[31,16,16,30,1,1,30],
"6":[14,16,16,30,17,17,14],"7":[31,1,2,4,8,8,8],"8":[14,17,17,14,17,17,14],"9":[14,17,17,15,1,1,14],
"/":[1,1,2,4,8,16,16],"-":[0,0,0,31,0,0,0],".":[0,0,0,0,0,12,12]," ":[0]*7
}
def label(d,xy,s,c,scale=1):
 x,y=xy
 for ch in s.upper():
  for row,v in enumerate(FONT.get(ch,FONT[" "])):
   for col in range(5):
    if v&(1<<(4-col)):rect(d,(x+col*scale,y+row*scale,x+(col+1)*scale-1,y+(row+1)*scale-1),c)
  x+=6*scale
def centered(d,x,y,s,c,scale=1):
 width=(len(s)*6-1)*scale;label(d,(int(x-width/2),y),s,c,scale)
def bolt(d,x,y):
 rect(d,(x,y,x+2,y+2),INK);rect(d,(x,y,x+1,y),LIT);rect(d,(x+1,y+1,x+1,y+1),STEEL)
def sprite(name,im):im.save(O/(name+".png"),optimize=True)
# Room tile map: collision positions remain precisely the same as the previous build.
im=new(560,380);d=ImageDraw.Draw(im);rect(d,(0,0,559,379),"#100d19")
# metal back wall, block panels and conduits
rect(d,(8,7,551,64),INK);rect(d,(11,9,548,61),"#342639")
for x in range(13,548,36):
 rect(d,(x,12,x+33,58),"#3e3047","#251c30")
 line(d,[(x+1,13),(x+32,13)],"#66506b")
 line(d,[(x+32,14),(x+32,57)],"#201726")
 for y in (16,54):bolt(d,x+3,y)
 for _ in range(12):
  xx=R.randint(x+6,x+29); yy=R.randint(16,54);rect(d,(xx,yy,xx+1,yy),R.choice(["#46364a","#302536","#4a384c"]))
rect(d,(12,8,547,10),"#17101e");rect(d,(14,9,545,9),"#c46ebf")
rect(d,(13,58,546,63),"#17111f");line(d,[(14,58),(545,58)],"#9b668b",1)
# industrial floor squared tiles
rect(d,(12,61,547,369),"#261b2b")
for y in range(62,369,22):
 for x in range(13,547,22):
  x2=min(x+20,546);y2=min(y+20,368)
  colors=("#443444","#3a2e3e","#3e3041","#493747")
  base=R.choice(colors)
  rect(d,(x,y,x2,y2),base)
  line(d,[(x,y),(x2,y)],"#594255");line(d,[(x,y),(x,y2)],"#50404e")
  line(d,[(x,y2),(x2,y2)],"#2a202f")
  for _ in range(6):
   xx=R.randint(x,min(x+18,x2));yy=R.randint(y,min(y+18,y2));rect(d,(xx,yy,min(xx+R.randint(0,2),x2),yy),R.choice(["#563e50","#302535","#4e394b"]))
  if R.random()<.16:bolt(d,x+3,y+3)
# strips and arcade runner inset
def runner(x,y,w,h):
 rect(d,(x-2,y-2,x+w+2,y+h+2),"#241928");rect(d,(x,y,x+w,y+h),"#35254a");rect(d,(x+1,y+1,x+w-1,y+h-1),"#41305a","#705475")
 for yy in range(y+4,y+h-2,9):
  for xx in range(x+4,x+w-2,12):
   if ((xx-x)//12+(yy-y)//9)%2==0:
    rect(d,(xx,yy,min(xx+1,x+w-2),yy),"#52416a");rect(d,(xx+1,yy+1,xx+1,yy+1),"#493761")
 for xx in range(x+4,x+w-3,10):
  rect(d,(xx,y+2,xx+4,y+2),"#a65eaa");rect(d,(xx,y+h-2,xx+4,y+h-2),"#a65eaa")
runner(46,136,471,49);runner(157,202,232,138)
# center decorative circuit/star medallion (below avatar)
cx,cy=280,265
poly(d,[(cx,cy-27),(cx+8,cy-8),(cx+27,cy),(cx+8,cy+8),(cx,cy+27),(cx-8,cy+8),(cx-27,cy),(cx-8,cy-8)],"#62426e","#9b6299")
poly(d,[(cx,cy-15),(cx+4,cy-4),(cx+15,cy),(cx+4,cy+4),(cx,cy+15),(cx-4,cy+4),(cx-15,cy),(cx-4,cy-4)],"#ae72ad")
centered(d,280,296,"FUNFART","#9b76a8")
# upper/lower rails: no change to physical boundaries
rect(d,(12,63,17,359),"#251b2b");rect(d,(13,63,14,359),"#8d5c87")
rect(d,(543,63,547,359),"#251b2b");rect(d,(545,63,546,359),"#8d5c87")
rect(d,(12,359,547,369),"#493448","#1e1526");line(d,[(15,360),(544,360)],"#b383a7")
for x in range(18,544,17): bolt(d,x,362)
# entrance
rect(d,(239,353,321,368),"#1f1a2a","#8d728f")
for x in range(243,321,8):poly(d,[(x,355),(min(x+4,318),355),(max(x-1,240),365),(max(x-5,240),365)],"#d9ac54")
centered(d,280,343,"ENTRANCE","#dad1dd")
# Main signs with bevel, marquee lamps and screen text.
def sign(x,y,w,h,bg,c,top,sub):
 rect(d,(x-2,y-2,x+w+2,y+h+2),INK);rect(d,(x,y,x+w,y+h),bg,c)
 line(d,[(x+2,y+2),(x+w-2,y+2)],"#a792a2")
 for i in range(3,w-1,7):rect(d,(x+i,y+h-2,x+i+2,y+h-2),c)
 centered(d,x+w/2,y+4,top,c,2 if len(top)<18 and w>200 else 1)
 centered(d,x+w/2,y+h-10,sub,"#e0bfdc")
sign(163,14,234,32,"#271b38","#f3b2d2","FUNFART ARCADE","PLAY  /  COLLECT  /  EXPLORE")
sign(38,18,108,25,"#202c2e","#b6ee70","OPEN ARCADE","BASE SEPOLIA")
sign(414,18,108,25,"#2e2339","#e4b6f5","CLAW GRAB","FREE PLAY")
sprite("room-floor",im)
# Cabinet art. Native image dimensions 78 × 86 map to x-7, y-16; feet at y+h.
def plush(d,x,y,c,kind=0):
 # 12x13 soft toy, two eyes, body, ear/antennae.
 if kind==0:
  rect(d,(x+2,y,x+9,y+2),c,INK);rect(d,(x,y+3,x+11,y+10),c,INK);rect(d,(x+2,y+4,x+9,y+7),"#33243f");rect(d,(x+3,y+5,x+4,y+6),"#d7fb9f");rect(d,(x+7,y+5,x+8,y+6),"#d7fb9f");rect(d,(x+2,y+11,x+9,y+12),c,INK)
 elif kind==1:
  rect(d,(x+1,y,x+3,y+5),c,INK);rect(d,(x+8,y,x+10,y+5),c,INK);rect(d,(x,y+4,x+11,y+10),c,INK);rect(d,(x+3,y+6,x+3,y+7),INK);rect(d,(x+8,y+6,x+8,y+7),INK);poly(d,[(x+4,y+8),(x+7,y+8),(x+5,y+9)],"#f4c9d9")
 else:
  poly(d,[(x,y+3),(x+2,y+1),(x+5,y+2),(x+7,y+1),(x+11,y+3),(x+11,y+6),(x+5,y+12),(x,y+6)],c,INK);rect(d,(x+2,y+3,x+3,y+4),"#ffeecf")
def machine(file,title,top,shade,kind):
 im=new(78,86);d=ImageDraw.Draw(im)
 # shadow + strong pixel bevel panel edges
 rect(d,(8,81,69,84),"#18121e");rect(d,(5,10,72,79),INK)
 poly(d,[(5,10),(12,2),(65,2),(72,10)],shade,INK)
 rect(d,(8,11,69,77),shade);rect(d,(10,12,67,76),"#382b42")
 rect(d,(8,11,10,76),top);rect(d,(67,11,69,76),shade)
 rect(d,(8,7,69,19),top,INK);line(d,[(9,8),(68,8)],"#f6e5bc")
 centered(d,39,9,title,"#201629")
 rect(d,(13,22,64,53),INK);rect(d,(15,24,62,51),"#1c182b")
 if kind=="claw":
  rect(d,(16,24,61,51),"#35384a")
  line(d,[(16,25),(61,25)],"#729eab");rect(d,(34,26,43,27),"#b9b5bb")
  line(d,[(38,27),(38,34)],"#d1c3bb");line(d,[(34,34),(38,37),(42,34)],"#e9ded1",2);line(d,[(34,34),(33,38),(36,40)],"#a7a4b3");line(d,[(42,34),(43,38),(40,40)],"#a7a4b3")
  for i,(x,y,col) in enumerate([(18,38,"#d589be"),(31,39,"#9edb73"),(46,39,"#e9b76d")]):plush(d,x,y,col,i)
  line(d,[(16,24),(16,51),(61,51)],"#9bc4ca")
  line(d,[(18,26),(26,26),(18,34)],"#c2d1cc")
 elif kind=="mint":
  # gashapon prize wheel screen
  rect(d,(17,25,60,50),"#244139");rect(d,(18,26,59,31),"#416255")
  for i,col in enumerate(["#dc88ae","#b7e66f","#e6be73"]):
   x=22+i*13;poly(d,[(x,33),(x+7,33),(x+10,37),(x+10,42),(x+7,46),(x,46),(x-3,42),(x-3,37)],col,INK)
   line(d,[(x,35),(x+5,35)],"#fff0c8")
  centered(d,39,24,"NFT PRIZE","#d7f5ac")
 elif kind=="redeem":
  rect(d,(19,27,58,48),"#1a414a")
  for i in range(2):
   x=23+i*15;rect(d,(x,33,x+13,41),"#82dbd9","#213541");rect(d,(x+3,36,x+10,38),"#3f8993")
  centered(d,39,25,"10 POINTS","#aef9eb")
 elif kind=="recycle":
  rect(d,(16,25,61,50),"#4f2944")
  poly(d,[(27,37),(34,29),(41,29),(45,33),(39,36),(38,32),(34,32),(30,39)],top)
  poly(d,[(50,39),(43,47),(36,47),(32,43),(38,40),(39,44),(43,44),(47,37)],top)
  line(d,[(18,49),(59,49)],"#be84aa")
 else:
  rect(d,(16,25,61,50),"#33243f")
  for x in range(17,62,4):rect(d,(x,26,x,49),"#3e2e4d")
  centered(d,39,31,"COMING","#d2aecf");centered(d,39,41,"SOON","#d2aecf")
 # control deck, joystick, button & metal vents
 poly(d,[(12,55),(65,55),(69,63),(8,63)],"#846475",INK)
 rect(d,(17,57,23,61),INK);rect(d,(19,51,21,57),"#b9a0a6");rect(d,(17,49,23,53),top,INK)
 rect(d,(50,57,55,60),"#e5b26d",INK);rect(d,(59,57,63,60),top,INK)
 rect(d,(13,65,64,74),"#2d2334","#171120")
 for xx in range(16,50,4):line(d,[(xx,67),(xx,72)],"#70566e")
 rect(d,(51,66,62,71),INK);rect(d,(53,67,60,68),top)
 for p in [(8,22),(66,22),(8,73),(66,73)]:bolt(d,*p)
 rect(d,(10,78,21,81),INK);rect(d,(57,78,68,81),INK)
 # wear and scratch marks
 for _ in range(17):
  x=R.choice([11,12,65,66]);y=R.randint(23,73);rect(d,(x,y,x,y),R.choice(["#d7aa99","#5b475a","#22172a"]))
 sprite(file,im)
machine("cabinet-mint","PRIZE GRAB","#b9ed73","#5a7951","mint")
machine("cabinet-redeem","REDEEM","#7fdfde","#426d7a","redeem")
machine("cabinet-burn","RECYCLE","#f2a1c8","#864e77","recycle")
machine("cabinet-claw","CLAW GRAB","#d0a2f4","#705092","claw")
machine("cabinet-future","COMBO","#edb762","#816344","future")
# collection counter native 130x54
im=new(130,54);d=ImageDraw.Draw(im);rect(d,(4,12,125,50),INK);rect(d,(6,16,123,48),"#59425e");rect(d,(10,20,119,45),"#31253f","#8e6f8d")
rect(d,(0,3,129,17),INK);rect(d,(2,4,127,15),"#aa7e98");line(d,[(3,5),(126,5)],"#e7bfbe")
for i,col in enumerate(["#aa85e4","#e38fb5","#96cb90","#d4ac6e"]):
 x=52+i*16;rect(d,(x,6,x+12,13),col,INK);rect(d,(x+2,7,x+10,7),"#f4dfcb")
rect(d,(8,5,40,13),"#1a222f","#81c9be");centered(d,24,4,"NFT","#abeee3")
centered(d,65,23,"COLLECTION","#9de7dd",1);centered(d,65,35,"PRIZE INVENTORY","#bba7c1")
for x in (6,121):bolt(d,x,46)
sprite("counter",im)
# lounge / upholstered seat and table.
im=new(93,46);d=ImageDraw.Draw(im);rect(d,(4,7,88,44),INK);rect(d,(6,8,86,42),"#603c65","#c58eb5");rect(d,(10,11,82,38),"#845c85","#442e53")
for x in range(14,80,10):line(d,[(x,13),(x,36)],"#755278")
rect(d,(13,13,35,24),"#cb97b2",INK);rect(d,(58,18,79,30),"#8fc5b4",INK);centered(d,46,27,"LOUNGE","#f4d4e3");sprite("lounge",im)
im=new(93,26);d=ImageDraw.Draw(im);rect(d,(3,3,89,23),INK);rect(d,(5,4,87,13),"#9d688e","#dfa2bd");rect(d,(5,14,87,21),"#6c456b")
for x in (8,34,60):rect(d,(x,13,x+23,21),"#b57da4",INK);line(d,[(x+1,14),(x+22,14)],"#dba9be")
sprite("sofa",im)
im=new(45,50);d=ImageDraw.Draw(im);rect(d,(1,1,43,48),INK);rect(d,(3,3,41,46),"#605177","#9f82aa");rect(d,(6,5,38,16),"#33535a","#78cbbd");centered(d,22,6,"SODA","#a8f2d6")
rect(d,(6,17,32,34),"#25263b","#9bb4a9")
for i,col in enumerate(["#d78ba5","#e2bc74","#91d6be","#b8a3e9"]):
 x=8+i*6;rect(d,(x,21,x+4,31),col,INK);rect(d,(x+1,20,x+3,21),"#e4d8cb")
rect(d,(34,18,38,25),INK);rect(d,(35,19,37,20),"#83dbab");rect(d,(12,38,31,42),INK);sprite("vending",im)
im=new(45,44);d=ImageDraw.Draw(im);rect(d,(1,1,43,42),INK);rect(d,(3,3,41,40),"#7e577b","#ab86a3");rect(d,(5,6,39,29),"#29233e","#c39bbd")
for i,col in enumerate(["#addc76","#e6a1bf","#efc677"]):
 x=6+i*11;plush(d,x,11,col,i)
rect(d,(5,31,39,38),"#392d4b");centered(d,22,30,"DISPLAY","#f0c4e5");sprite("shelf",im)
im=new(36,40);d=ImageDraw.Draw(im);rect(d,(10,25,25,38),INK);poly(d,[(8,24),(27,24),(24,37),(12,37)],"#a66e68",INK)
for x,y,pts in [(7,6,[(17,30),(3,13),(2,6),(10,6),(16,18)]),(24,6,[(18,30),(34,15),(33,6),(25,8),(18,18)]),(17,0,[(18,28),(13,16),(13,2),(18,0),(23,5),(22,16)])]:
 poly(d,pts,"#5b9b72",INK);line(d,[(18,25),(x,y+7)],"#a5c77e")
sprite("plant",im)
# game plush and custom claw sprite, same art style as cabinet
for i,(name,c) in enumerate([("bot","#b5ef7f"),("rabbit","#f3a4cf"),("heart","#f2b971")]):
 im=new(16,17);d=ImageDraw.Draw(im);plush(d,2,2,c,i);sprite("toy-"+name,im)
im=new(28,25);d=ImageDraw.Draw(im);rect(d,(11,0,16,6),"#c5adb1",INK);rect(d,(5,6,22,13),"#ac9aa6",INK);rect(d,(7,7,20,9),"#f2ded3")
poly(d,[(5,11),(0,15),(0,21),(6,24),(9,20),(5,19),(5,15),(10,12)],"#b2a6ba",INK);poly(d,[(22,11),(27,15),(27,21),(21,24),(18,20),(22,19),(22,15),(17,12)],"#b2a6ba",INK);sprite("claw-open",im)
im=new(28,25);d=ImageDraw.Draw(im);rect(d,(11,0,16,6),"#c5adb1",INK);rect(d,(5,6,22,13),"#ac9aa6",INK);rect(d,(7,7,20,9),"#f2ded3")
poly(d,[(5,11),(2,15),(4,21),(11,24),(13,20),(8,19),(7,15),(10,12)],"#b2a6ba",INK);poly(d,[(22,11),(25,15),(23,21),(16,24),(14,20),(19,19),(20,15),(17,12)],"#b2a6ba",INK);sprite("claw-closed",im)
print("Generated",len(list(O.glob('*.png'))),"original arcade pixel-art assets")
