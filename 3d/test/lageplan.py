# erfundener Lageplan zum Übungsplan, Norden oben, Haus gegenüber dem Grundriss um 90° gedreht
from PIL import Image,ImageDraw,ImageFont
import sys
import re
EN={'Terrasse\n4,00 × 3,00': 'Terrace\n4.00 × 3.00', 'Weg 1,40': 'Path 1.40', 'Carport\n5,40 × 3,20': 'Carport\n5.40 × 3.20', 'Wohnhaus\nII': 'House\n2 storeys', 'Eingang': 'Entrance', 'Garten-\nhaus': 'Garden\nshed', 'Mülltonnen': 'Bins', 'Laubbaum\nca. 6 m': 'Deciduous\ntree, 6 m', 'Hecke': 'Hedge', 'S\nt\nr\na\nß\ne': 'S\nt\nr\ne\ne\nt', 'LAGEPLAN (Maße in m), erfundenes Übungsgrundstück': 'SITE PLAN (dimensions in m), made-up practice plot'}
L=lambda s:(EN.get(s) or re.sub(r'(\d),(\d)',r'\1.\2',s)) if len(sys.argv)>2 and sys.argv[2]=='en' else s  # python3 lageplan.py ziel.png en
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s); S=45; ox,oy=190,120
im=Image.new('RGB',(1500,1180),'white'); d=ImageDraw.Draw(im); X=lambda e:ox+e*S; Y=lambda s:oy+s*S
R=lambda a,b,c,e,**k:d.rectangle([X(a),Y(b),X(c),Y(e)],**{'outline':'black','width':2,**k})
T=lambda e,s,t,z=15:d.text((X(e),Y(s)),L(t),font=f(z),fill='black',anchor='mm',align='center')
R(0,0,24,20,width=4); R(14.615,5.4,17.615,9.4,fill='#ddd'); T(16.1,7.4,'Terrasse\n4,00 × 3,00')
R(0,9.4,7,10.8,fill='#eee'); T(3.4,10.1,'Weg 1,40'); R(0,13.5,6.4,16.7,fill='#eee'); R(1,13.5,6.4,16.7,width=3); T(3.7,15.1,'Carport\n5,40 × 3,20')
R(7,4,14.615,12.98,fill='#f3c9b0',width=4); T(10.8,8.5,'Wohnhaus\nII',20); d.polygon([(X(6.9),Y(9.9)),(X(6.9),Y(10.5)),(X(7.5),Y(10.2))],fill='black'); T(8.6,10.2,'Eingang',13)
R(20,16,22.4,18); T(21.2,17,'Garten-\nhaus',13); R(0.4,11.4,1.1,13.2); T(2.3,12.3,'Mülltonnen',12)
d.ellipse([X(18.6),Y(2.6),X(21.4),Y(5.4)],outline='black',width=2); T(20,4,'Laubbaum\nca. 6 m',12); R(23,0.5,23.5,19.5,fill='#cdc'); T(22.1,10,'Hecke',13)
def dim(a,b,at,t,h=True):
    p=[(X(a),Y(at)),(X(b),Y(at))] if h else [(X(at),Y(a)),(X(at),Y(b))]; d.line(p,fill='black')
    for q in p: d.line([q[0]-6,q[1]+6,q[0]+6,q[1]-6],fill='black',width=2)
    (T((a+b)/2,at-.3,t,14) if h else T(at-.6,(a+b)/2,t,14))
dim(0,7,3.2,'7,00'); dim(0,4,10.8,'4,00',False); dim(0,24,21,'24,00'); dim(0,20,-.7,'20,00',False); dim(7,14.615,13.6,'7,615'); dim(4,12.98,18.6,'8,98',False)
d.text((60,oy+450),L('S\nt\nr\na\nß\ne'),font=f(24),fill='black'); d.line([1400,260,1400,130],fill='black',width=4); d.polygon([(1385,150),(1415,150),(1400,110)],fill='black'); d.text((1400,85),'N',font=f(28),fill='black',anchor='mm')
d.text((750,1130),L('LAGEPLAN (Maße in m), erfundenes Übungsgrundstück'),font=f(20),fill='black',anchor='mm'); im.save(sys.argv[1])
