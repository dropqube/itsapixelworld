# erfundene, krakelige Handskizze mit wenigen Maßen
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import random,sys,math
import re
EN={'Wohnen': 'Living', 'ca. 5 x 4 m': 'approx. 5 x 4 m', 'Küche': 'Kitchen', 'Schlafen': 'Bedroom', 'Flur': 'Hall', 'Bad': 'Bath', 'T': 'D', 'H': 'E', 'F': 'W', 'unser Bungalow, nur EG': 'our bungalow, ground floor only', 'Satteldach, rotes Dach, weiß verputzt': 'gable roof, red, white render'}
L=lambda s:(EN.get(s) or re.sub(r'(\d),(\d)',r'\1.\2',s)) if len(sys.argv)>2 and sys.argv[2]=='en' else s  # python3 skizze.py ziel.png en
random.seed(5); im=Image.new('RGB',(1300,1000),(246,243,232)); d=ImageDraw.Draw(im); ink=(40,50,110)
def line(a,b,w=4):
    n=max(6,int(math.dist(a,b)/22)); p=[]
    for i in range(n+1):
        t=i/n; p.append((a[0]+(b[0]-a[0])*t+random.uniform(-2.5,2.5),a[1]+(b[1]-a[1])*t+random.uniform(-2.5,2.5)))
    d.line(p,fill=ink,width=w,joint='curve')
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
def t(x,y,s,z=26,r=None):
    q=Image.new('RGBA',(420,60),(0,0,0,0)); ImageDraw.Draw(q).text((210,30),L(s),font=f(z),fill=ink,anchor='mm'); q=q.rotate(random.uniform(-4,4) if r is None else r,expand=True,resample=Image.BICUBIC); im.paste(q,(int(x-q.width/2),int(y-q.height/2)),q)
for a,b in [((190,170),(1085,160)),((1085,160),(1098,800)),((1098,800),(180,812)),((180,812),(190,170))]: line(a,b,6)
line((640,165),(632,520)); line((186,520),(640,512)); line((640,470),(1092,462)); line((640,512),(645,808)); line((860,465),(866,805))
t(410,320,'Wohnen'); t(410,370,'ca. 5 x 4 m',20); t(400,660,'Küche'); t(860,300,'Schlafen'); t(750,640,'Flur'); t(985,640,'Bad')
for x,y,s in [(640,498,'T'),(640,620,'T'),(745,466,'T'),(863,700,'T'),(755,806,'H'),(400,166,'F'),(186,330,'F'),(182,660,'F'),(400,811,'F'),(1090,300,'F'),(1097,640,'F'),(860,163,'F')]:
    d.ellipse([x-19,y-19,x+19,y+19],fill=(246,243,232),outline=ink,width=3); t(x,y,s,22,0)
line((190,95),(1085,90),3); t(640,62,'11 m'); line((110,170),(105,810),3); t(68,490,'8 m',26,90)
t(640,890,'unser Bungalow, nur EG',24); t(640,935,'Satteldach, rotes Dach, weiß verputzt',22)
im.rotate(1.6,fillcolor=(200,196,186)).filter(ImageFilter.GaussianBlur(.7)).save(sys.argv[1])
