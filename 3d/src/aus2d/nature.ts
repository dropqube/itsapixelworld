// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
/* Kopie aus itsapixelworld 0.3.0, src/scene/nature.ts (MIT), unverändert. */
import { rnd, r, disc, line, sh } from './draw.ts';

/* =============== Natur =============== */
export function foliage(cx,cy,rx,ry,cols,seed){
  disc(cx,cy,rx*.85,cols[0],ry*.85);
  cols.forEach((c,l)=>{
    const n=Math.round(rx*ry/(9+l*7));
    for(let i=0;i<n;i++){
      const a=rnd(i,seed+l)*6.283,d=Math.sqrt(rnd(i,seed+l+9));
      const x=cx+Math.cos(a)*d*rx*(1-l*.16)+l*rx*.14,y=cy+Math.sin(a)*d*ry*(1-l*.16)-l*ry*.17;
      r(x-2,y-1,5,2,c);r(x-1,y-2,3,4,c);if(l>1&&i%3===0)r(x,y-2,1,1,sh('#fff2b0',1));
    }
  });
}
export function birch(x,base,h,seed,snow){
  for(let y=0;y<h;y++){const w=y<h*.6?4:2;r(x,base-y,w,1,'#cfd2dc');r(x+w-1,base-y,1,1,'#f4f2ee')}
  for(let i=0;i<h/9;i++)r(x+rnd(i,seed)*2,base-6-i*8,3,1,'#4a4552');
  for(let i=0;i<9;i++){const y=base-h*.4-i*h*.07,dir=i%2?1:-1,len=(10-i)*2.4+6;line(x+2,y,x+2+dir*len,y-len*.7,'#6a5a5c',1);line(x+2+dir*len*.6,y-len*.42,x+2+dir*len*.7,y-len*.95,'#6a5a5c',1);if(snow)line(x+2,y-1,x+2+dir*len*.7,y-len*.5-1,'#eef4ff',1)}
}
