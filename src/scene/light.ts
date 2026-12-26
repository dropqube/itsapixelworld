// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
import { GY, PAD, HX, HW, MID } from './constants';
import { hex, mix, css } from './draw';
import { lg } from './surfaces';
import { W, Ht, OY, cam, light, dusk } from './view';
import { WX } from './weather';

/* =============== Licht =============== */
export function lightmap(){
  const night=1-light,wet=Math.max(WX.rain,WX.storm?.9:0,Math.max(0,WX.cloud-.6));
  let amb=mix(hex('#3a4488'),hex('#fffaf0'),light);
  amb=mix(amb,hex('#ffb088'),dusk*.55);
  amb=mix(amb,mix(hex('#2c3656'),hex('#a8b8d4'),light),Math.min(.75,wet*.8));
  if(WX.snow)amb=mix(amb,hex('#c8d8ff'),.3);
  lg.setTransform(.5,0,0,.5,0,0);lg.globalCompositeOperation='source-over';lg.fillStyle=css(amb);lg.fillRect(0,0,W,Ht);
  lg.globalCompositeOperation='lighter';
  const ox=-cam,oy=OY;
  const lamp=(x,y,rad,col,a)=>{if(a<=.01)return;const q=lg.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rad);const c=hex(col);q.addColorStop(0,css(c,a));q.addColorStop(.45,css(c,a*.45));q.addColorStop(1,css(c,0));lg.fillStyle=q;lg.fillRect(x+ox-rad,y+oy-rad,rad*2,rad*2)};
  const zone=(x,y,w,h,col,a)=>{lg.fillStyle=css(hex(col),a);lg.fillRect(x+ox,y+oy,w,h)};
  const n=Math.max(night,wet*.5);
  zone(HX+14,300,HW-28,92,'#ffb060',n*.34);zone(HX+14,206,208,86,'#c88060',n*.18);zone(HX+232,206,194,86,'#70a0c0',n*.16);zone(HX+6,400,HW-12,84,'#ffc890',n*.28);
  lamp(HX+340,330,150,'#ffc060',.3+n*.6);lamp(HX+197,244,90,'#ffb070',n*.65);lamp(HX+283,346,90,'#60a0ff',n*.5);
  lamp(MID+40,420,150,'#ffd890',.25+n*.55);lamp(MID-10,170,90,'#70e8c0',n*.3);
  for(const x of [31,1057])lamp(x,GY-112,170,'#ffcc70',n*.95);
  lamp(836,362,64,'#d8ecff',n*.45);lamp(940,340,130,'#8090d0',n*.35);lamp(819,350,46,'#50ffc0',n*.6);
  for(const x of [-PAD/2,300,900])lamp(x,GY,60,'#405080',n*.2);
}
