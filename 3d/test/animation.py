# Setzt die Einzelbilder aus animation.mjs zu einem GIF zusammen (braucht ffmpeg): python3 test/animation.py <Ordner> <Ziel.gif>
import sys,glob,random,subprocess,tempfile
from PIL import Image,ImageEnhance
src,out=sys.argv[1:3]; W,H,B=860,530,20; k0=0; tmp=tempfile.TemporaryDirectory(); T=tmp.name
S={n:[Image.open(f).convert('RGB') for f in sorted(glob.glob(f'{src}/{n}-*.png'))] for n in ('sommer','innen','gewitter','nebel','winter')}
random.seed(3); cells=[(x,y) for y in range(0,H,B) for x in range(0,W,B)]; random.shuffle(cells); L=list(S)
def put(m):
    global k0; m.save(f'{T}/{k0:04d}.png',compress_level=1); k0+=1
for i,n in enumerate(L):
    fr,nxt=S[n],S[L[(i+1)%len(L)]][0]; [put(f) for f in fr]
    for k in (1,2,3): # Übergang: Kästchen für Kästchen
        f=fr[-1].copy(); [f.paste(nxt.crop((x,y,x+B,y+B)),(x,y)) for x,y in cells[:len(cells)*k//4]]; put(f)
# Farbtafel: alle Szenen gleich stark, dazu kleine kräftige Flächen (Auto, Rutsche, Blumen) mehrfach, sonst werden sie grau
p=Image.new('RGB',(W,H*7))
for i,n in enumerate(L): p.paste(S[n][len(S[n])//2],(0,H*i))
car=S['sommer'][0].crop((480,400,640,480)).resize((W,H),0); sl=S['sommer'][0].crop((40,150,220,290)).resize((W,H),0); p.paste(car,(0,H*5)); p.paste(sl,(0,H*6)); p.save(T+'/tafel.png')
subprocess.run(['ffmpeg','-v','error','-y','-i',T+'/tafel.png','-vf','palettegen=max_colors=256:reserve_transparent=1',T+'/farben.png'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-framerate','10','-i',T+'/%04d.png','-i',T+'/farben.png','-lavfi','paletteuse=dither=none:diff_mode=rectangle','-loop','0',out],check=True); print(k0,'Bilder')
