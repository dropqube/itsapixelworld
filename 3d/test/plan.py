# zeichnet einen erfundenen, vermaßten Grundriss (cm) für die Erprobung des KI-Prompts
from PIL import Image,ImageDraw,ImageFont
import sys
import re
EN={'Terrassentür 201/213': 'Patio door 201/213', 'Haustür 101/213': 'Front door 101/213', '27⁵ ab Trennwand': '27⁵ from partition', '88⁵/201, 15 ab Wand': '88⁵/201, 15 from wall', '16 Stg 17⁵/26, Laufbreite 100': '16 risers 17⁵/26, width 100', 'Podest': 'Landing', 'Wohnen': 'Living', 'Kochen / Essen': 'Kitchen / dining', 'HWR': 'Utility', 'Diele': 'Hall', 'Schlafen': 'Bedroom', 'Kind': 'Child', 'Bad': 'Bath', 'Flur': 'Hallway', 'Küchenzeile 260×60': 'Kitchen units 260×60', 'Wanne 180×80': 'Bathtub 180×80', 'ERDGESCHOSS  M 1:100 (Maße in cm)': 'GROUND FLOOR  1:100 (dimensions in cm)', 'OBERGESCHOSS  M 1:100 (Maße in cm)': 'UPPER FLOOR  1:100 (dimensions in cm)', 'Erfundener Übungsplan: Einfamilienhaus, tragende Innenwand 24, leichte Trennwände 11⁵, Außenwände 36⁵': 'Made-up practice plan: detached house, load-bearing inner wall 24, light partitions 11⁵, outer walls 36⁵', 'RH 2,50': 'height 2.50'}
L=lambda s:(EN.get(s) or re.sub(r'(\d),(\d)',r'\1.\2',s)) if len(sys.argv)>2 and sys.argv[2]=='en' else s  # python3 plan.py ziel.png en
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
S=1.0; W,H=2500,1240; im=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(im); K='black'
def plan(ox,oy,title,og):
    X=lambda x:ox+x*S; Y=lambda y:oy+y*S
    def r(x0,y0,x1,y1,fill=K): d.rectangle([X(x0),Y(y0),X(x1),Y(y1)],fill=fill)
    B,T=898,761.5; e=36.5
    r(0,0,B,T); r(e,e,e+476,e+401,'white'); r(e,e+412.5,e+476,T-e,'white'); r(e+500,e,B-e,e+251,'white'); r(e+500,e+262.5,B-e,T-e,'white')
    def win(x0,y0,x1,y1,door=False):
        r(x0,y0,x1,y1,'white'); v=y1-y0>x1-x0
        if v: [d.line([X(a),Y(y0),X(a),Y(y1)],fill=K,width=2) for a in (x0,(x0+x1)/2,x1)]
        else: [d.line([X(x0),Y(a),X(x1),Y(a)],fill=K,width=2) for a in (y0,(y0+y1)/2,y1)]
    def t(x,y,s,sz=17,rot=0,a='mm'):
        s=L(s)
        if rot:
            q=Image.new('RGBA',(200,30),(0,0,0,0)); ImageDraw.Draw(q).text((100,15),s,font=f(sz),fill=K,anchor='mm'); q=q.rotate(90,expand=True); im.paste(q,(int(X(x)-15),int(Y(y)-100)),q)
        else: d.text((X(x),Y(y)),s,font=f(sz),fill=K,anchor=a)
    def chain(horiz,at,start,parts):
        p=start
        for i,v in enumerate([0]+parts):
            p+=v
            if horiz: d.line([X(p)-6,Y(at)+6,X(p)+6,Y(at)-6],fill=K,width=2)
            else: d.line([X(at)-6,Y(p)+6,X(at)+6,Y(p)-6],fill=K,width=2)
            if v:
                s=(f'{v:g}'.replace('.5','⁵') if v%1 else f'{v:g}')
                if horiz: t(p-v/2,at-13-(14 if v<40 and i%2 else 0),s,15)
                else: t(at-13,p-v/2,s,15,1)
        if horiz: d.line([X(start),Y(at),X(p),Y(at)],fill=K)
        else: d.line([X(at),Y(start),X(at),Y(p)],fill=K)
    def door(x0,y0,x1,y1,hx,hy,ex,ey,rad,a0,a1):
        r(x0,y0,x1,y1,'white'); d.line([X(hx),Y(hy),X(ex),Y(ey)],fill=K,width=3); d.arc([X(hx-rad),Y(hy-rad),X(hx+rad),Y(hy+rad)],a0,a1,fill=K)
    # Fenster
    if not og: win(e+120,0,e+321,e); win(e+612,0,e+713,e); chain(True,-35,0,[36.5,120,201,155,24,112,101,112,36.5]); t(e+220,-70,'Terrassentür 201/213',14)
    else: win(e+170,0,e+308,e); win(e+612,0,e+713,e); chain(True,-35,0,[36.5,170,138,168,24,112,101,112,36.5])
    win(e+150,T-e,e+326,T)
    if not og: r(e+560,T-e,e+661,T,'white'); d.line([X(e+560),Y(T-e),X(e+560),Y(T-e-101)],fill=K,width=3); d.arc([X(e+459),Y(T-e-101),X(e+661),Y(T-e+101)],270,360,fill=K); chain(True,T+45,0,[36.5,150,176,150,24,60,101,164,36.5]); t(e+610,T+75,'Haustür 101/213',14)
    else: win(e+560,T-e,e+661,T); chain(True,T+45,0,[36.5,150,176,150,24,60,101,164,36.5])
    chain(True,T+110,0,[898])
    win(0,e+130,e,e+268); win(0,e+412.5+75,e,e+412.5+201); chain(False,-40,0,[36.5,130,138,133,11.5,75,126,75,36.5]); chain(False,-85,0,[761.5])
    chain(False,B+45,0,[36.5,251,11.5,426,36.5])
    # Innentüren 88,5
    door(e+476,e+285,e+500,e+373.5,e+476,e+285,e+476-88,e+285,88.5,90,180)
    t(e+425,e+395,'88⁵/201',13); t(e+405,e+275,'27⁵ ab Trennwand',12)
    door(e+476,e+440,e+500,e+528.5,e+476,e+528.5,e+476-88,e+528.5,88.5,180,270); t(e+425,e+545,'88⁵/201',13); t(e+405,e+430,'27⁵ ab Trennwand',12)
    door(e+515,e+251,e+603.5,e+262.5,e+515,e+251,e+515,e+251-88,88.5,270,360); t(e+660,e+240,'88⁵/201, 15 ab Wand',12)
    # Treppe: zwei Läufe je 100, Auge 5, Podest 100, 2 x 7 Auftritte 26
    x1=e+825; x0=x1-205; y0=e+262.5; yb=y0+100+7*26
    d.rectangle([X(x0),Y(y0),X(x1),Y(yb)],outline=K,width=2); d.line([X(x0+100),Y(y0+100),X(x0+100),Y(yb)],fill=K,width=2); d.line([X(x0+105),Y(y0+100),X(x0+105),Y(yb)],fill=K,width=2)
    for i in range(0,7): d.line([X(x0),Y(y0+100+26*i),X(x0+100),Y(y0+100+26*i)],fill=K); d.line([X(x0+105),Y(y0+100+26*i),X(x1),Y(y0+100+26*i)],fill=K)
    p=[(x0+50,yb),(x0+50,y0+50),(x0+155,y0+50),(x0+155,yb-6)]; d.line([(X(a),Y(b)) for a,b in p],fill=K,width=2); a,b=p[-1]; d.polygon([(X(a-8),Y(b-14)),(X(a+8),Y(b-14)),(X(a),Y(b))],fill=K); d.ellipse([X(x0+45),Y(yb-5),X(x0+55),Y(yb+5)],fill=K)
    t(x0+102,yb+16,'16 Stg 17⁵/26, Laufbreite 100',12); t(x0+102,y0+75,'Podest',12)
    def room(x,y,n,a,m,z='RH 2,50'): t(x,y,n,20); t(x,y+25,a,16); t(x,y+47,m,14); t(x,y+66,z,13)
    if not og: room(e+240,e+150,'Wohnen','19,09 m²','476 × 401'); room(e+250,e+520,'Kochen / Essen','13,14 m²','476 × 276'); room(e+680,e+90,'HWR','8,16 m²','325 × 251'); room(e+575,e+590,'Diele','13,85 m²','325 × 426')
    else: room(e+240,e+150,'Schlafen','19,09 m²','476 × 401'); room(e+250,e+520,'Kind','13,14 m²','476 × 276'); room(e+680,e+90,'Bad','8,16 m²','325 × 251'); room(e+575,e+590,'Flur','13,85 m²','325 × 426')
    if not og:
        d.rectangle([X(e+40),Y(e+150),X(e+135),Y(e+370)],outline=K,width=2); t(e+87,e+260,'Sofa',13); d.rectangle([X(e+160),Y(T-e-62),X(e+420),Y(T-e-2)],outline=K,width=2); t(e+290,T-e-32,'Küchenzeile 260×60',13)
    else:
        d.rectangle([X(e+5),Y(e+10),X(e+215),Y(e+110)],outline=K) if 0 else None; d.rectangle([X(e+20),Y(e+290),X(e+230),Y(e+398)],outline=K) if 0 else None
        d.rectangle([X(e+155),Y(e+225),X(e+335),Y(e+398)],outline=K) if 0 else None; d.rectangle([X(e+640),Y(e+168),X(e+820),Y(e+248)],outline=K,width=2); t(e+730,e+208,'Wanne 180×80',13)
    t(B/2,T+165,title,26)
plan(210,130,'ERDGESCHOSS  M 1:100 (Maße in cm)',False); plan(1420,130,'OBERGESCHOSS  M 1:100 (Maße in cm)',True)
d.text((W/2,H-60),L('Erfundener Übungsplan: Einfamilienhaus, tragende Innenwand 24, leichte Trennwände 11⁵, Außenwände 36⁵'),font=f(20),fill=K,anchor='mm')
im.save(sys.argv[1])
