// @ts-nocheck – Zeichencode 1:1 aus dem Prototyp, noch ohne Typen
import { D, H, wxOverride, at } from '../state';

export let WX = { cond: "cloudy", cloud: .5, rain: 0, snow: 0, fog: 0, storm: false, wind: 0, kmh: 0, temp: 0 };
/* =============== Wetter =============== */
export function weather(){
  const p=at(H),cond=wxOverride!=='auto'?wxOverride:D.wx(H),t=p.tout;
  const base={sunny:[.08,0,0,0],'clear-night':[.05,0,0,0],partlycloudy:[.4,0,0,0],cloudy:[.85,0,0,0],fog:[.6,0,0,1],rainy:[.85,.45,0,0],pouring:[1,1,0,.25],
    lightning:[.95,.2,0,0],'lightning-rainy':[1,.85,0,0],snowy:[.85,0,.8,.15],'snowy-rainy':[.9,.3,.4,.15],hail:[.95,.6,0,0],windy:[.45,0,0,0],'windy-variant':[.7,0,0,0],exceptional:[1,.8,0,.2]}[cond]||[.5,0,0,0];
  let [cloud,rain,snow,fog]=base;
  if(wxOverride==='auto'&&Math.abs(H-D.now)<1&&D.rain>0)rain=Math.max(rain,Math.min(1,.25+D.rain/8));
  if(rain&&wxOverride==='auto'&&t!==null&&t<=.5){snow=Math.max(snow,rain);rain=0}
  const kmh=cond.startsWith('windy')?55:wxOverride!=='auto'?(cond==='lightning-rainy'?35:10):D.wind;
  WX={cond,cloud,rain,snow,fog,storm:cond.startsWith('lightning'),wind:Math.min(1,kmh/55),kmh,temp:wxOverride==='snowy'?Math.min(t,-1):t};
}
