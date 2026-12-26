// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
import { binList } from '../state';
import { GY, BINX } from './constants';
import { r, poly, disc, solid } from './draw';
import { binObject } from './objects';
import { obj } from './sprites';
import { ext } from '../data/extras';
import { has } from '../config/features';

/* =============== Draußen =============== */
export function outside(s,snow){
  // Wetterstation
  if(has('weather')||has('station')){
  r(74,206,5,GY-206,'#aeb8d0');r(78,206,2,GY-206,'#5e6988');solid(66,GY-8,22,8,'#7c869c',5);r(46,218,60,3,'#aeb8d0');solid(68,192,16,13,'#eef3ff');
  for(let y=198;y<206;y+=3)r(68,y,16,1,'#aeb8d0');
  }
  // Thermometer
  if(has('temp')){
  solid(92,252,15,92,'#f4f7ff');r(97,258,6,82,'#c9d3ea');disc(99.5,348,11,'#f4f7ff');for(let i=0;i<11;i++)r(105,262+i*7,i%2?2:4,1,'#5e6988');
  }
  obj('laterne',30);obj('laterne',1056);
  // Tonnen
  binList().forEach(([n],i)=>{const x=BINX(i);obj(binObject(n),x);if(snow)r(x-2,GY-(binObject(n)==='tonne-single'?26:36)-15,30,4,'#eef4ff')});
  // Wärmepumpe
  if(has('wp'))obj('waermepumpe');
  // Carport
  for(const x of [836,1030]){solid(x,296,7,GY-296,'#a06e4c');for(let y=306;y<GY;y+=17)r(x+2,y,2,8,'#7a4e38')}
  solid(826,286,218,10,'#b9845a',16);for(let x=836;x<1040;x+=14)r(x,288,2,6,'#8a5c40');
  if(snow){r(826,272,222,8,'#eef4ff');r(832,268,208,5,'#ffffff')}
  const car=has('car')&&ext().carHome;
  if(car)obj('auto');
  if(snow&&car){r(934,GY-69,44,3,'#ffffff');r(860,GY-44,24,2,'#eef4ff');r(846,GY-40,14,2,'#eef4ff')}
  if(has('car'))solid(814,338,11,34,'#e4eaf6',5);
  // Briefkasten, Zaun, Strommast
  obj('briefkasten');
  for(let x=1092;x<1210;x+=15){solid(x,GY-27,6,27,'#d9bc94');poly([[x,GY-27],[x+3,GY-33],[x+6,GY-27]],'#eed4ae');if(snow)r(x-1,GY-34,8,3,'#ffffff')}
  r(1092,GY-21,120,3,'#c4a47c');r(1092,GY-9,120,3,'#c4a47c');
  r(1108,132,7,GY-132,'#8a6450');r(1113,132,3,GY-132,'#b98a68');for(let y=150;y<GY;y+=23)r(1109,y,3,9,'#6a4a3c');
  solid(1084,148,56,6,'#8a6450');solid(1090,168,44,5,'#8a6450');for(const x of [1086,1102,1120,1134]){r(x,141,4,7,'#7ad0f0');r(x,141,1,7,'#e0f8ff')}
}
