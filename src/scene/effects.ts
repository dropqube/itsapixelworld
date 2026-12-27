// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
import { carLights, carParked } from './car';
import { D, H, at, home, season } from '../state';
import { WW, GY, HX, HW, MID, roofY } from './constants';
import { g, rnd, r, poly, disc, line, hex, mix, css } from './draw';
import { main, gv, wc } from './surfaces';
import { W, Ht, OY, cam, T, light, dusk, still } from './view';
import { WX } from './weather';
import { deco, ext } from '../data/extras';
import { has } from '../config/features';
import { lights, movingThings } from './living';

/* =============== Bild =============== */
let spinW=0,spinV=0,flash=0;
const CABLE_NEEDS={pv:'pv',batt:'batt',home:'house',wp:'wp',car:'car',grid:'grid'};
const CABLE={
  pv:[[[470,142],[388,180],[388,412],[552,412],[552,418]],'#ffc233'],
  batt:[[[540,442],[478,442]],'#2be3a7'],
  home:[[[566,418],[566,306],[710,306],[710,318]],'#eaf5ff'],
  wp:[[[548,456],[548,478],[481,478],[481,400],[380,400],[380,366],[358,366]],'#b18cff'],
  car:[[[592,430],[700,430],[700,402],[806,402],[806,356],[816,356],[824,368],[838,366]],'#ff5fa8'],
  grid:[[[1100,150],[990,212],[900,226],[806,206],[806,396],[580,396],[580,418]],'#4da3ff']
};
const phase={};
export function glow(x,y,w,h,col,a=1,spread=3){g.globalAlpha=a;r(x-cam,y+OY,w,h,col);g.globalAlpha=1;gv.globalAlpha=a*.9;gv.fillStyle=col;gv.fillRect(x-cam-spread,y+OY-spread,w+spread*2,h+spread*2);gv.globalAlpha=1}
export function cables(dt,flows){
  for(const [k,[pts,col]] of Object.entries(CABLE)){
    if(!has(CABLE_NEEDS[k]))continue;
    const v=flows[k]||0,on=Math.abs(v)>30;
    const lens=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1])),Ln=lens.reduce((a,b)=>a+b,0);
    const point=d=>{let j=0;while(d>lens[j]&&j<lens.length-1)d-=lens[j++];const t=Math.min(1,d/lens[j]);return [pts[j][0]+(pts[j+1][0]-pts[j][0])*t,pts[j][1]+(pts[j+1][1]-pts[j][1])*t]};
    for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];g.globalAlpha=on?.7:.45;line(a[0]-cam,a[1]+OY,b[0]-cam,b[1]+OY,on?col:'#20263c',k==='grid'?1:2)}
    g.globalAlpha=1;
    if(!on)continue;
    phase[k]=(((phase[k]||0)+dt*Math.sign(v)*(34+Math.min(1,Math.abs(v)/6000)*140)/Ln)%1+1)%1;
    const n=Math.min(12,2+Math.floor(Math.abs(v)/800));
    for(let i=0;i<n;i++){
      const d=((phase[k]+i/n)%1)*Ln;
      for(let t=4;t>0;t--){const [x,y]=point((d-Math.sign(v)*t*4+Ln)%Ln);g.globalAlpha=.55-t*.11;r(x-cam,y+OY,2,2,col)}
      g.globalAlpha=1;const [x,y]=point(d);r(x-cam-1,y+OY-1,4,4,col);r(x-cam,y+OY,2,2,'#ffffff');gv.fillStyle=col;gv.fillRect(x-cam-6,y+OY-6,13,13);
    }
  }
}
export function dynamic(s){ // bewegliche Teile, werden mit beleuchtet
  const p=at(H);
  const spin=T*(1+WX.kmh/4);
  if(has('weather')||has('station')){
  for(let i=0;i<3;i++){const a=spin+i*2.094,x=60+Math.cos(a)*16,y=214+Math.sin(a)*5;line(60,219,x,y,'#dfe6f5');disc(x,y,3,'#f4f7ff')}
  const va=(D.wdir||0)*Math.PI/180,vx=Math.sin(va)*16;line(94-vx,213,94+vx,213,'#ff7a6b',2);disc(94+vx,214,3,'#ff7a6b');r(93,214,2,6,'#aeb8d0');
  }
  if(has('temp')){
  const th=Math.max(0,Math.min(1,((WX.temp??0)+15)/55)),tc=WX.temp<=0?'#4da3ff':'#ff5a4f';disc(99.5,348,8,tc);r(98,342-80*th,4,80*th+4,tc);r(98,342-80*th,1,80*th,'#ffffff88');
  }
  spinV+=still?0:.016*D.vent.speed/9;spinW+=(p.wp||0)>80&&!still?.18:0;
  for(const [x,y,rad,a,c,need] of [[MID-12,173,12,spinV,'#2be3a7','vent'],[328,GY-38,14,spinW,'#aeb9d6','wp']]){if(!has(need))continue;for(let i=0;i<5;i++){const an=a+i*1.257;for(let q=2;q<rad;q++)r(x+Math.cos(an+q*.08)*q,y+Math.sin(an+q*.08)*q,q>rad*.5?3:2,2,c)}disc(x,y,3,'#e4eaf6')}
  // Wanduhr im Wohnzimmer
  for(const [len,a,w] of [[4,(H%12)/12*6.283,'#2a2030'],[7,(H%1)*6.283,'#d84a5a']])line(HX+87,323,HX+87+Math.sin(a)*len,323-Math.cos(a)*len,w);
  r(HX+87,323,1,1,'#2a2030');
  movingThings();
  // Ladebalken Auto
  if(has('car')&&p.carSoc!==null&&carParked())for(let i=0;i<5;i++){const on=i<Math.round(p.carSoc/20);r(918+i*11,366,8,3,on?'#ffd1e6':'#7c2450')}
  // Batterie
  const full=Math.round(p.soc/10);if(has('batt'))for(let i=0;i<10;i++){const y=470-i*5;r(HX+34,y,58,3,i<full?'#2be3a7':'#3a4266')}
  // Warmwasser-Schichtung
  const temp=p.dhw??50,hot=Math.max(1,Math.min(6,Math.round((temp-30)/4)));
  if(has('tank'))for(let i=0;i<6;i++){const c=6-i<=hot?['#ff6a4a','#f66458','#e25e78','#c4669c','#9a70b8','#6c7cd0'][i]:['#5a7ac0','#4e82c8','#448ad0','#3a92d8','#3294de','#2a96e4'][i];r(HX+356,418+i*9,32,9,c);r(HX+358,418+i*9,3,9,'#ffffff55')}
}
export function emissive(dt,sun){
  const p=at(H),night=1-light,h=home(p),wet=Math.max(WX.rain,0);
  const n=Math.max(night,wet*.5);
  if(n>.25)for(const x of [HX+128,HX+362]){g.globalAlpha=Math.min(.85,n);r(x-cam+4,228+OY,32,28,'#ffd98a');r(x-cam+19,228+OY,2,28,'#b98a6a');r(x-cam+4,241+OY,32,2,'#b98a6a');g.globalAlpha=1;glow(x+10,234,20,16,'#ffc060',n*.35,6)}
  if(n>.25){for(const x of [28,1054])glow(x,GY-117,7,9,'#fff0b8',1,7);glow(HX+331,319,18,9,'#fff0b8',n,6);glow(HX+192,240,10,6,'#ffe2a0',n,5);if(has('car')&&carParked()){glow(840,358,5,2,'#eef8ff',n,4);glow(1025,349,6,2,'#ff4a5a',n*.9,3)}}
  glow(MID+37,415,7,7,'#fff0b8',.9,6);
  // Fernseher
  const tv=Math.floor(T*1.3)%3;g.globalAlpha=.9;r(HX+260-cam,334+OY,50,26,['#2c5a9a','#3a7ab0','#4a4a9a'][tv]);r(HX+260-cam,350+OY,50,10,['#3f8a5a','#5a6ab0','#8a5a8a'][tv]);disc(HX+272-cam+Math.sin(T)*6,344+OY,4,'#ffd86a');g.globalAlpha=1;
  // Dampf aus der Tasse, Adventskerzen
  for(let i=0;i<5;i++){const u=(i/5+T*.5)%1;g.globalAlpha=.45*(1-u);r(HX+195+Math.sin(u*6+i)*2-cam,353-u*14+OY,1,2,'#ffffff')}
  g.globalAlpha=1;
  if(deco()==='xmas')for(let i=0;i<4;i++)glow(HX+201+i*4,350+(i%2)-(Math.sin(T*9+i*2)>.3?1:0),2,3,'#ffcf5a',1,3);
  // LEDs
  if(has('pv')||has('batt')){glow(HX+178,426,Math.max(3,Math.min(32,p.pv/340)),4,p.pv>50?'#ffc233':'#4da3ff',1,3);for(let i=0;i<3;i++)glow(HX+178+i*8,438,3,2,'#2be3a7',Math.sin(T*3+i*2)>0?1:.25,1);}
  const full=Math.round(p.soc/10);for(let i=0;i<full;i++)glow(HX+34,470-i*5,58,3,'#2be3a7',.55,1);
  if(p.chg>50&&full<10&&Math.sin(T*6)>0)glow(HX+34,470-full*5,58,3,'#9affe0',1,3);
  if(has('car'))glow(818,344,4,4,p.car>50?'#ff5fa8':'#2be3a7',1,3);
  if(has('car')&&p.car>50&&p.carSoc!==null&&carParked())glow(918+(Math.floor(T*5)%5)*11,366,8,3,'#ffffff',.9,3);
  if(has('vent'))glow(MID+12,161,12,3,'#2be3a7',1,2);
  // PV-Module
  const k=Math.min(1,p.pv/10000);
  if(has('pv'))for(const [a,dir] of [[HX+18,1],[MID+28,1]])for(let i=0;i<4;i++){
    const x0=a+i*45*dir-cam,x1=x0+40,y0=roofY(x0+cam)-14+OY,y1=roofY(x1+cam)-14+OY;
    const c=mix(mix(hex('#111a3c'),hex('#2a4a8a'),light),hex('#3a9aff'),k);
    poly([[x0-1,y0],[x1+1,y1],[x1+12,y1-11],[x0+10,y0-11]],'#c8d4f0');
    poly([[x0+2,y0-2],[x1-1,y1-2],[x1+9,y1-9],[x0+11,y0-9]],css(c));
    for(let q=1;q<4;q++){const u=q/4;line(x0+2+(x1-x0-3)*u,y0-2+(y1-y0)*u,x0+11+(x1-x0-2)*u,y0-9+(y1-y0)*u,css(mix(c,hex('#bcd8ff'),.45)))}
    line(x0+6,y0-5.5,x1+4,y1-5.5,css(mix(c,hex('#bcd8ff'),.45)));
    if(k>.02){const sw=(T*.45)%2.2-i*.12-(a>MID?.5:0);if(sw>0&&sw<.16)line(x0+6+sw*200,y0-3+(y1-y0)*sw*5,x0+14+sw*200,y0-10+(y1-y0)*sw*5,'#ffffff',2);gv.globalAlpha=k*.35;gv.fillStyle='#4d9dff';gv.fillRect(x0+6,Math.min(y0,y1)-8,34,8);gv.globalAlpha=1}
  }
  // Lichterkette im Winter
  if(deco()==='xmas')for(let x=HX-24,i=0;x<=HX+HW+24;x+=17,i++){const c=['#ff5a5a','#ffd24a','#4affa0','#5ab4ff','#ff7ad0'][i%5];glow(x,roofY(x)+9+(i%2)*2,3,3,c,.55+.45*Math.max(0,Math.sin(T*2.4+i*1.9)),2)}
  lights();carLights(glow);
  // Luft, Dampf, Wärme
  for(let i=0;i<14&&D.vent.speed>0;i++){const u=(i/14+T*D.vent.speed/320)%1;g.globalAlpha=.55*(1-u);r(MID-36-u*84-cam,188+Math.sin(u*9+i)*3+OY,4,2,'#9ff5e0');r(MID+40+u*84-cam,188+Math.cos(u*9+i)*3+OY,4,2,'#9ff5e0')}
  if((p.wp||0)>80){for(let i=0;i<10;i++){const u=(i/10+T*.4)%1;g.globalAlpha=.4*(1-u);disc(304-u*34-cam,GY-46-u*30+OY,2+u*4,'#cfe4ff')}g.globalAlpha=1;glow(350,GY-62,4,4,'#b18cff',1,3)}
  if((p.dhw||0)>44)for(let i=0;i<14;i++){const u=(i/14+T*.22)%1;g.globalAlpha=.3*(1-u);disc(HX+340+Math.sin(u*7+i)*9+(i%3)*9-cam,258-u*40+OY,2+u*3,'#ffffff')}
  g.globalAlpha=1;
  cables(dt,{pv:p.pv,batt:p.chg-p.dis,home:Math.max(0,h-(p.wp||0)-(p.car||0)),wp:(p.wp||0)>80?p.wp:0,car:p.car||0,grid:p.imp-p.exp});
  // Sommernacht: Glühwürmchen, Sommertag: Schmetterlinge
  const s=season();
  if(s==='summer'&&!wet){
    if(night>.4)for(let i=0;i<34;i++){const x=rnd(i,111)*WW+Math.sin(T*.6+i)*18,y=GY-12-rnd(i,112)*70+Math.cos(T*.8+i*2)*10;if(x<360||x>830)glow(x,y,2,2,'#d8ff70',Math.max(0,Math.sin(T*1.7+i*2.3)),3)}
    else if(night<.2)for(let i=0;i<6;i++){const x=[60,190,260,880,1120,1180][i]+Math.sin(T*.5+i*3)*30,y=GY-30-Math.abs(Math.sin(T*.9+i))*26,w=Math.abs(Math.sin(T*12+i))*4+1,c=['#ffb03a','#ff7ab0','#8ad0ff'][i%3];r(x-cam-w,y+OY,w,4,c);r(x-cam+1,y+OY,w,4,c);r(x-cam,y+OY,1,5,'#2a2030')}
  }
  if(s==='autumn')for(let i=0;i<36;i++){const x=((rnd(i,121)*WW+T*(12+WX.wind*120)+Math.sin(T+i)*20)%WW),y=(rnd(i,122)*300+T*(20+i%7*3))%300+90;r(x-cam,y+OY,3+Math.abs(Math.sin(T*3+i))*2,2,['#e2863a','#c4483a','#f2b84a'][i%3])}
  // Sonnenstrahlen
  if(sun.up&&sun.grey<.3&&light>.4){g.globalCompositeOperation='lighter';for(let i=0;i<5;i++){const x=sun.sx+(i-2)*120+Math.sin(T*.25+i)*20;g.globalAlpha=(.028+.018*Math.sin(T*.6+i*2))*(1+dusk);poly([[sun.sx-6,sun.sy],[sun.sx+6,sun.sy],[x+(x-sun.sx)*.8+34,OY+GY],[x+(x-sun.sx)*.8-26,OY+GY]],dusk>.3?'#ffb060':'#fff2c0')}g.globalCompositeOperation='source-over';g.globalAlpha=1}
}
const covered=(x,y)=>(x>HX-24&&x<HX+HW+24&&y>roofY(x)-14)||(x>826&&x<1050&&y>280);
export function precipitation(dt){
  const span=W+300,fall=GY+OY,slant=WX.wind*4+.7;
  if(WX.rain){
    for(let layerN=0;layerN<3;layerN++){
      g.globalAlpha=[.28,.45,.75][layerN];g.fillStyle=['#8ab0e0','#a8ccf4','#d4e8ff'][layerN];const len=[4,6,10][layerN],sp=[260,360,500][layerN];
      for(let i=0;i<Math.round(WX.rain*[420,300,140][layerN]);i++){
        const y=(rnd(i,31+layerN)*fall+T*(sp+rnd(i,32)*60))%fall,x=(((rnd(i,33+layerN)*span-y*slant*.3-cam)%span)+span)%span-150;
        if(covered(x+cam,y-OY))continue;
        g.fillRect(x|0,y|0,1,len/2);g.fillRect((x-slant*.6)|0,(y+len/2)|0,1,len/2);
      }
    }
    for(let i=0;i<Math.round(WX.rain*120);i++){
      const u=(T*3+rnd(i,35))%1,cyc=Math.floor(T*3+rnd(i,35));
      const x=rnd(i,cyc%89+36)*WW,onRoof=x>HX-24&&x<HX+HW+24,carp=x>826&&x<1050;
      const y=onRoof?roofY(x)-15:carp?279:GY;
      g.globalAlpha=1-u;r(x-cam-u*5,y+OY-u*5+u*u*6,1,1,'#dff0ff');r(x-cam+u*5,y+OY-u*5+u*u*6,1,1,'#dff0ff');
    }
  }
  if(WX.snow){g.fillStyle='#ffffff';
    for(let i=0;i<Math.round(WX.snow*700);i++){
      const depth=i%3,y=(rnd(i,41)*fall+T*(14+depth*14+rnd(i,42)*12))%fall,x=(((rnd(i,43)*span+Math.sin(T*.9+i)*(8+depth*5)+T*WX.wind*90-cam)%span)+span)%span-150;
      if(covered(x+cam,y-OY))continue;g.globalAlpha=[.45,.7,1][depth];const s=depth+1;g.fillRect(x|0,y|0,s,s);if(depth===2&&i%5===0){g.fillRect((x-1)|0,(y+1)|0,5,1);g.fillRect((x+1)|0,(y-1)|0,1,5)}
    }
  }
  if(WX.cond.startsWith('windy'))for(let i=0;i<22;i++){const x=((rnd(i,51)*span+T*(220+i*11))%span)-150,y=OY+120+rnd(i,52)*250+Math.sin(T*5+i)*9;g.globalAlpha=.4;g.fillStyle='#fff';g.fillRect(x,y,24,1);g.fillRect(x+24,y-1,6,1);g.fillStyle='#d9a441';g.globalAlpha=.9;g.fillRect(x+60,y+14,4,3)}
  g.globalAlpha=1;
  const mist=Math.max(WX.fog,WX.rain*.25,(1-Math.abs(((H%24)+24)%24-D.rise-.5))*.5);
  if(mist>0)for(let i=0;i<14;i++){
    const y=OY+GY-20-(i%5)*22+Math.sin(T*.3+i)*5,x=((i*173+T*(8+i%4*4))%(W+500))-300;
    const q=g.createRadialGradient(0,0,0,0,0,150);q.addColorStop(0,`rgba(206,220,244,${mist*.2})`);q.addColorStop(1,'rgba(206,220,244,0)');
    g.save();g.translate(x,y);g.scale(1.5,.22);g.fillStyle=q;g.fillRect(-150,-150,300,300);g.restore();
  }
  if(WX.storm&&!still){
    if(Math.random()<dt*.35)flash=.3;
    if(flash>0){flash-=dt;g.globalCompositeOperation='lighter';g.globalAlpha=Math.max(0,flash*1.2);g.fillStyle='#8a9ae0';g.fillRect(0,0,W,Ht);g.globalCompositeOperation='source-over';g.globalAlpha=1;
      let x=W*(.15+.7*rnd(Math.floor(T),60)),y=0,i=0;while(y<OY+260){const nx=x+(rnd(i,Math.floor(T))-.5)*30,ny=y+18;line(x,y,nx,ny,'#ffffff',2);if(i%4===2)line(x,y,x+26,y+30,'#c8d4ff');gv.fillStyle='#bcd0ff';gv.fillRect(x-4,y,10,18);x=nx;y=ny;i++}}
  }
}
export function reflections(){
  if(!WX.rain)return;
  for(const [x,w] of [[24,54],[190,40],[372-90,26],[842,66],[1000,30],[1110,70]]){
    const sx=Math.round(x-cam),sy=GY+OY;if(sx+w<0||sx>W)continue;
    main.fillStyle='#182248';main.globalAlpha=.75;main.fillRect(sx,sy+1,w,7);main.globalAlpha=1;
    for(let k=0;k<7;k++){const wob=Math.round(Math.sin(T*3+k+x)*1.2);main.globalAlpha=.55-k*.05;main.drawImage(wc,sx,sy-3-k*5,w,1,sx+wob,sy+1+k,w,1)}
    main.globalAlpha=.8;main.fillStyle='#cfe6ff';main.fillRect(sx+6+Math.sin(T*2+x)*4,sy+1,w*.3,1);main.globalAlpha=1;
  }
}
