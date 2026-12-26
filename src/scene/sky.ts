// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
import { D, H } from '../state';
import { GY } from './constants';
import { g, setG, rnd, r, disc, line, hex, mix, css } from './draw';
import { mk, main, gv, sk, sg_ } from './surfaces';
import { W, Ht, OY, cam, T, light, dusk } from './view';
import { WX } from './weather';
import { drawMoon, moonPhase, nightSky } from './night';

/* =============== Himmel =============== */
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let clouds=[];
export function paintSky(){
  const h=((H%24)+24)%24;
  const grey=Math.min(1,Math.max(0,WX.cloud-.45)*1.7),dk=WX.storm||WX.rain>.7?.72:1;
  const stop=(night,day,eve,ov,ovn)=>mix(mix(mix(hex(night),hex(day),light),hex(eve),dusk),mix(hex(ovn),hex(ov),light),grey).map(v=>v*dk);
  const cols=[stop('#080826','#2463c8','#2e2a72','#4a5a78','#0e1120'),stop('#1a1850','#4aa0ea','#8a4a9a','#6c7e98','#191f31'),stop('#3a2a6a','#8fd4f2','#f26a78','#8fa0b4','#252d44'),stop('#6a3f78','#ffe9cc','#ffc25e','#b4bfc9','#333a52')];
  const hz=OY+GY,img=sg_.createImageData(W,Ht),d=img.data;
  for(let y=0;y<Ht;y++){
    const u=Math.min(.999,y/hz)*3,i=Math.min(2,u|0),c=mix(cols[i],cols[i+1],Math.min(1,u-i));
    for(let x=0;x<W;x++){const o=(y*W+x)*4,n=(BAYER[(y&3)*4+(x&3)]/16-.5)*9;for(let k=0;k<3;k++)d[o+k]=Math.round((c[k]+n)/9)*9;d[o+3]=255}
  }
  sg_.putImageData(img,0,0);
  // Wolkenformen in passender Farbe
  let base=mix(hex('#3a4272'),hex('#eef6ff'),light);
  base=mix(base,mix(hex('#262c42'),hex('#8492a8'),light),Math.min(1,Math.max(WX.rain,WX.snow*.5,WX.cloud-.55)*1.3));
  if(WX.storm)base=base.map(v=>v*.62);
  base=mix(base,hex('#ff9a8a'),dusk*.55);
  const shadow=mix(base,cols[1],.45),hi=mix(base,dusk>.3?hex('#ffe0a0'):hex('#ffffff'),.55*Math.max(light,.25));
  clouds=[0,1,2,3,4].map(n=>{
    const e=mk(240,100);setG(e.getContext('2d'));
    const puffs=Array.from({length:13},(_,i)=>{const u=i/12;return [30+u*180+(rnd(i,n)-.5)*20,66-Math.sin(u*3.14)*(16+rnd(i,n+1)*26),12+Math.sin(u*3.14)*14+rnd(i,n+2)*9]});
    for(const [x,y,rr] of puffs)disc(x,y+6,rr,css(shadow),rr*.82);
    for(const [x,y,rr] of puffs)disc(x+1,y,rr*.92,css(base),rr*.72);
    for(const [x,y,rr] of puffs)disc(x+rr*.18,y-rr*.24,rr*.58,css(mix(base,hi,.55)),rr*.4);
    for(const [x,y,rr] of puffs)disc(x+rr*.28,y-rr*.4,rr*.28,css(hi),rr*.17);
    g.clearRect(0,78,240,22);r(34,74,172,4,css(shadow));setG(main);return e;
  });
}
export function sky(){
  const h=((H%24)+24)%24,f=(h-D.rise)/(D.set-D.rise),up=f>0&&f<1,grey=Math.min(1,Math.max(0,WX.cloud-.45)*1.7);
  g.drawImage(sk,0,0);
  if(light<.7&&grey<.7)for(let i=0;i<260;i++){const a=(1-light)*(1-grey)*(.25+.75*Math.abs(Math.sin(T*.9+i)));const x=rnd(i,1)*W,y=rnd(i,2)*(OY+GY)*.7;g.globalAlpha=a;r(x,y,1,1,['#ffffff','#bcd4ff','#ffe6c0'][i%3]);if(i%29===0){r(x-2,y,5,1,'#ffffff');r(x,y-2,1,5,'#ffffff')}}
  g.globalAlpha=1;
  nightSky(grey);
  const t=up?f:((h-D.set+24)%24)/(24-(D.set-D.rise)),sx=W*(.1+.8*t),sy=OY+250-(up?200:228)*Math.sin(Math.PI*t);
  const col=up?mix(hex('#ffb35a'),hex('#fff6c8'),Math.min(1,Math.sin(Math.PI*f)*1.6)):hex('#dfe6ff');
  // der Hof um den Mond richtet sich nach seiner Phase
  const lit=up?1:(1-Math.cos(moonPhase()*Math.PI*2))/2;
  const halo=g.createRadialGradient(sx,sy,6,sx,sy,up?170:80);halo.addColorStop(0,css(col,.55*(1-grey*.8)*(.25+.75*lit)));halo.addColorStop(1,css(col,0));
  g.fillStyle=halo;g.fillRect(sx-180,sy-180,360,360);
  if(up){
    g.globalAlpha=1-grey*.85;disc(sx,sy,19,css(col));disc(sx+4,sy-4,11,'#ffffff');
    gv.globalAlpha=(1-grey*.85)*.8;gv.fillStyle=css(col);gv.beginPath();gv.arc(sx,sy,30,0,7);gv.fill();gv.globalAlpha=1;
  } else drawMoon(sx,sy,1-grey*.85);
  g.globalAlpha=1;
  const n=Math.round(WX.cloud*20)+(WX.cloud>.03?1:0);
  for(let i=0;i<n;i++){
    const depth=i%3,s=[.6,.95,1.45][depth],speed=(3+WX.wind*40)*[.45,.75,1.2][depth],span=W+420;
    const x=(((rnd(i,7)*span+T*speed-cam*.06*(depth+1))%span)+span)%span-300;
    g.globalAlpha=[.6,.82,.95][depth];g.drawImage(clouds[i%5],Math.round(x),Math.round(rnd(i,8)*(OY+150)-20+depth*10),240*s|0,100*s|0);
  }
  g.globalAlpha=1;
  if(light>.5&&!WX.rain&&!WX.snow)for(let i=0;i<7;i++){const x=((i*19+T*26+rnd(Math.floor(T/40),i)*40)%(W+400))-100,y=OY+80+rnd(i,9)*50+Math.sin(T*1.3+i)*5,w=Math.sin(T*9+i*2)*3;line(x-5,y-w,x,y,'#2a3050');line(x,y,x+5,y-w,'#2a3050')}
  return {sx,sy,up,grey};
}
