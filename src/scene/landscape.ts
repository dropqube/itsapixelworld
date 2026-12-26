// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
import { season } from '../state';
import { WW, WH, GY, PAD, LW } from './constants';
import { g, setG, rnd, r, poly, disc, solid, conifer } from './draw';
import { mk, main } from './surfaces';
import { WX } from './weather';
import { foliage, birch } from './nature';
import { house } from './house';
import { outside } from './outside';

/* =============== Ebenen (einmal gezeichnet) =============== */
export const L={};
function layer(name,draw){const e=L[name]||(L[name]=mk(LW,WH));setG(e.getContext('2d'));g.clearRect(0,0,LW,WH);g.save();g.translate(PAD,0);draw();g.restore();setG(main)}
function ridge(base,amp,freq,seed,cols,snow){
  for(let x=-PAD;x<WW+PAD;x+=2){
    const h=amp*(.55*Math.abs(Math.sin(x*freq+seed))+.28*Math.sin(x*freq*2.7+seed)+.12*Math.sin(x*freq*7.3))+rnd(x,seed)*3,y=base-h;
    r(x,y,2,WH-y,cols[0]);r(x,y,2,3+rnd(x,3)*3,cols[1]);
    const facet=Math.sin(x*freq*9+Math.sin(x*freq*3)*2);
    if(facet>.45)r(x,y+6,2,10+facet*22,cols[1]);if(facet<-.55)r(x,y+9,2,14-facet*14,cols[2]);
    if(snow||h>amp*.62)r(x,y,2,snow?6:Math.max(0,(h-amp*.62)*.7),'#e4ecff');
  }
}
export function bake(){
  const s=season(),snow=WX.snow>0;
  layer('far',()=>ridge(300,118,.0062,1,['#6a6fb4','#8288c8','#575c9c'],snow));
  layer('hills',()=>{
    ridge(345,66,.0094,4,['#4a6390','#5f7aa6','#3c5180'],snow);
    for(let i=0;i<260;i++){const x=-PAD+rnd(i,5)*LW,y=348+rnd(i,6)*40-Math.abs(Math.sin(x*.0094+4))*28;conifer(x,y,16+rnd(i,7)*22,['#2f4a6e','#3a5a80','#4d7496'],snow)}
  });
  layer('village',()=>{
    r(-PAD,372,LW,WH-372,'#3d6272');
    for(let i=0;i<22;i++){
      const x=-PAD+40+i*102+rnd(i,3)*46,y=344+rnd(i,4)*18,w=30+rnd(i,5)*24,c=['#d9b99b','#b9c2d8','#e0a78a','#c9d0b4','#d6a0a8'][i%5];
      solid(x,y,w,392-y,c);
      poly([[x-5,y],[x+w/2,y-20-rnd(i,6)*9],[x+w+5,y]],snow?'#e6eeff':['#96485a','#5a4a78','#8a5340'][i%3]);
      poly([[x+w/2,y-20-rnd(i,6)*9],[x+w+5,y],[x+w/2+2,y]],snow?'#ffffff':['#b25a6a','#6f5c92','#a5664c'][i%3]);
      for(let k=0;k<2;k++){r(x+6+k*(w-19),y+8,7,9,'#2c3658');r(x+6+k*(w-19),y+12,7,1,'#9fb0d8')}
      r(x+w/2-4,y+22,8,WH,'#6a4638');
      if(i%4===1){solid(x+w+12,y-30,14,62,'#c9c3cf');poly([[x+w+9,y-30],[x+w+19,y-56],[x+w+29,y-30]],'#56608a');disc(x+w+19,y-20,3,'#2c3658')}
    }
  });
  layer('trees',()=>{
    for(let i=0;i<44;i++){
      const x=-PAD+rnd(i,9)*LW,h=44+rnd(i,10)*66,base=386+rnd(i,11)*8;
      if(x>330&&x<860&&i%3)continue;
      if(i%3===0)conifer(x,base,h,['#1f4a48','#2c6458','#48886a'],snow);
      else if(s==='winter')birch(x,base,h*.85,i,snow);
      else{r(x-2,base-h*.5,5,h*.5,'#553a32');r(x+1,base-h*.5,2,h*.5,'#7a5442');
        const pal=s==='autumn'?['#7a3238','#b4503a','#e2863a','#f6b94c']:s==='spring'?['#2f6a50','#4f9a5c','#e98fb0','#ffd0e0']:['#1f5a4a','#2f7f54','#57a94e','#a6d460'];
        foliage(x,base-h*.68,h*.3,h*.27,pal,i)}
    }
  });
  layer('ground',()=>ground(s,snow));
  layer('house',()=>{house(s,snow);outside(s,snow)});
  layer('front',()=>{
    for(let i=0;i<46;i++){
      const x=-PAD+rnd(i,21)*LW,y=WH-6+rnd(i,22)*10;
      if(x>340&&x<850)continue;
      foliage(x,y,14+rnd(i,23)*24,10+rnd(i,24)*12,snow?['#2a3a58','#44587c','#c9d8f4','#ffffff']:s==='autumn'?['#3a1e2a','#6a3030','#a85432','#d98a3a']:['#10282c','#1a4238','#2c6444','#4c8c4e'],i+40);
    }
  });
}
function ground(s,snow){
  const grass=snow?['#eef4ff','#c3d3f0','#9fb4dc']:s==='autumn'?['#a5a24a','#6f7a3c','#4a5634']:s==='winter'?['#6f9a68','#4a7458','#33574a']:['#8fd465','#4fa25a','#2f7250'];
  const strata=[[392,'#5a3b3a'],[410,'#4d3038'],[436,'#3e2736'],[462,'#2f1f31']];
  for(const [y,c] of strata)for(let x=-PAD;x<WW+PAD;x+=4)r(x,y+Math.sin(x*.03+y)*3,4,WH,c);
  for(let i=0;i<900;i++){const x=-PAD+rnd(i,31)*LW,y=404+rnd(i,32)*84,w=2+rnd(i,33)*(i%23?4:11);disc(x,y,w/2,i%3?'#6d4a48':'#241726',w/3);if(i%3)r(x-w/4,y-w/3,w/3,1,'#96706a')}
  for(let i=0;i<60;i++){let x=-PAD+rnd(i,34)*LW,y=398;for(let k=0;k<14+rnd(i,35)*20;k++){x+=rnd(k,i)*3-1.5;y+=1.4;r(x,y,k<8?2:1,2,'#7a5640')}}
  // Fossil (Wurm, Mäuse und Maulwurf leben in underground.ts)
  for(let a=0;a<14;a+=.25)r(236+Math.cos(a)*a*1.1,456+Math.sin(a)*a*.8,2,2,'#b9a58e');
  r(-PAD,GY,LW,6,grass[1]);r(-PAD,GY,LW,2,grass[0]);r(-PAD,GY+6,LW,4,grass[2]);
  for(let x=-PAD;x<WW+PAD;x+=3){r(x,GY+9,2,1+rnd(x,36)*5,grass[2])}
  // Gehweg
  for(let x=20;x<362;x+=18){solid(x,GY-1,16,4,snow?'#dbe4f6':'#8e8a9c')}
  for(let x=832;x<1046;x+=26){solid(x,GY-1,24,4,snow?'#dbe4f6':'#77748a')}
}
