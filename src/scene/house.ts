// @ts-nocheck – Zeichencode aus dem Prototyp, noch ohne Typen
import { D } from '../state';
import { WH, GY, HX, HW, MID, roofY } from './constants';
import { rnd, r, poly, disc, line, sh, solid, books } from './draw';
import { obj } from './sprites';
import { deco } from '../data/extras';
import { has } from '../config/features';
import { appliances } from './living';

/* =============== Haus =============== */
function wallpaper(x,y,w,h,c,kind){
  r(x,y,w,h,c);
  if(kind==='stripe')for(let xx=x+4;xx<x+w;xx+=12){r(xx,y,4,h,sh(c,1.08));r(xx+6,y,1,h,sh(c,.9))}
  if(kind==='dots')for(let yy=y+5,k=0;yy<y+h;yy+=9,k++)for(let xx=x+5+(k%2)*6;xx<x+w-2;xx+=12){r(xx,yy,2,2,sh(c,1.22));r(xx,yy+2,2,1,sh(c,.82))}
  if(kind==='tile')for(let yy=y;yy<y+h;yy+=10)for(let xx=x;xx<x+w;xx+=10){r(xx,yy,9,9,sh(c,.96+rnd(xx,yy)*.12));r(xx+1,yy+1,3,1,sh(c,1.3))}
  if(kind==='brick')for(let yy=y,k=0;yy<y+h;yy+=7,k++)for(let xx=x-(k%2)*8;xx<x+w;xx+=16){const a=Math.max(x,xx),b=Math.min(x+w,xx+15);if(b>a){r(a,yy,b-a,6,sh(c,.82+rnd(xx,yy)*.34));r(a,yy,b-a,1,sh(c,1.25))}}
}
function room(x0,y0,x1,y1,c,kind,floor){
  const d=14,a=x0+d,b=x1-d,t=y0+7,f=y1-12;
  poly([[x0,y0],[x1,y0],[b,t],[a,t]],sh(c,.5));poly([[x0,y0],[a,t],[a,f],[x0,y1]],sh(c,.68));poly([[x1,y0],[b,t],[b,f],[x1,y1]],sh(c,.58));
  wallpaper(a,t,b-a,f-t,c,kind);
  poly([[x0,y1],[a,f],[b,f],[x1,y1]],floor);
  for(let i=1;i<18;i++){const u=i/18;line(a+(b-a)*u,f,x0+(x1-x0)*u,y1-1,sh(floor,.7))}
  // weiche Schatten in den Ecken
  r(a,t,3,f-t,sh(c,.8));r(b-3,t,3,f-t,sh(c,.86));
  r(a,t,b-a,4,sh(c,.62));r(a,f-4,b-a,4,sh(c,.6));r(a,f-4,b-a,1,sh(c,1.3));
}
function plant(x,y,big){solid(x-5,y-8,11,8,'#c86a4a');r(x-4,y-6,9,1,'#e89070');for(let i=0;i<(big?30:13);i++){const a=-3.14*rnd(i,x),len=5+rnd(i,7)*(big?20:9),ex=x+Math.cos(a)*len*.8,ey=y-8+Math.sin(a)*len;line(x,y-8,ex,ey,i%3?'#2f8a58':'#4aa862');r(ex-1,ey-1,3,2,i%3?'#3fa066':'#7ad47a')}}
function frame_(x,y,w,h,kind=0){
  solid(x,y,w,h,'#b98a4a');r(x+2,y+2,w-4,h-4,'#f4ead8');
  const a=x+3,b=y+3,c=w-6,d=h-6;
  if(kind===0){r(a,b,c,d,'#9fd4f0');poly([[a,b+d],[a+c*.4,b+d*.35],[a+c*.75,b+d]],'#4f9a6a');poly([[a+c*.45,b+d],[a+c*.72,b+d*.5],[a+c,b+d]],'#3a7a58');disc(a+c-4,b+4,2,'#ffd86a')}
  else if(kind===1){r(a,b,c,d,'#2a3a6a');r(a,b+d*.6,c,d*.4,'#4a8ac0');disc(a+c*.5,b+d*.6,3,'#ff9a5a');r(a+2,b+d*.75,c-4,1,'#ffd0a0')}
  else{r(a,b,c,d,'#f8e0d0');disc(a+c*.5,b+d*.55,Math.min(c,d)*.3,'#d86a8a');r(a+c*.5,b+d*.55,1,d*.4,'#3a7a58')}
}

function bedroom(){
  // Wandregal mit Büchern und Foto
  r(HX+94,240,30,2,'#8a5a40');r(HX+97,242,1,3,'#6a4030');r(HX+120,242,1,3,'#6a4030');
  books(HX+96,240,3,11);solid(HX+112,232,8,8,'#e8d8b8');disc(HX+116,236,2,'#8a5a6a');
  // Vorhangstange und Vorhänge mit Falten
  r(HX+110,218,76,2,'#c9a46a');disc(HX+110,219,2,'#f2c14e');disc(HX+186,219,2,'#f2c14e');
  solid(HX+128,224,40,36,'#e8e0d8');r(HX+132,228,32,28,'#8fd0f4');r(HX+132,246,32,10,'#c4ecd8');r(HX+147,228,2,28,'#e8e0d8');r(HX+132,241,32,2,'#e8e0d8');r(HX+134,230,3,9,'#ffffff');
  r(HX+125,262,46,4,'#c9b49a');r(HX+125,262,46,1,'#f4e4c8');solid(HX+152,257,7,5,'#c86a4a');disc(HX+155,254,3,'#3fa066');
  for(const [x,k] of [[HX+114,1],[HX+170,-1]]){
    poly([[x,220],[x+14,220],[x+(k>0?9:14),246],[x+(k>0?12:13),263],[x+(k>0?0:2),263],[x+(k>0?0:5),246]],'#e2607a');
    for(let i=0;i<4;i++)line(x+2+i*3,221,x+(k>0?1+i*2:6+i*2),245,i%2?'#b83e62':'#f4889a');
    r(x+(k>0?0:5),245,9,3,'#f2c14e');
  }
  // Teppich mit Hausschuhen
  disc(HX+146,289,30,'#6a5ab0',4);disc(HX+146,289,22,'#9a8ae0',3);disc(HX+146,289,10,'#f2c14e',1);
  for(const x of [HX+132,HX+141]){r(x,285,7,3,'#e8486a');r(x+4,284,3,2,'#ff90a8')}
  obj('bett');
  // Nachttisch mit Lampe und Wecker
  solid(HX+184,258,26,26,'#a87048');r(HX+186,270,22,1,'#6a4030');r(HX+195,264,5,2,'#f2c14e');r(HX+195,276,5,2,'#f2c14e');r(HX+187,284,3,3,'#5a3a30');r(HX+204,284,3,3,'#5a3a30');
  r(HX+196,246,3,12,'#c9a46a');r(HX+192,256,11,2,'#a8844a');poly([[HX+188,248],[HX+192,235],[HX+203,235],[HX+207,248]],'#ffdf9a');r(HX+188,247,20,2,'#e8a85a');
  solid(HX+184,251,8,7,'#d84a5a');r(HX+185,253,6,3,'#141a30');r(HX+186,254,1,1,'#ff8a8a');r(HX+188,254,2,1,'#ff8a8a');
  frame_(HX+50,220,32,24,0);frame_(HX+86,218,18,16,2);
  // Deckenlampe
  r(HX+104,206,1,10,'#3a2c3c');poly([[HX+97,223],[HX+101,216],[HX+108,216],[HX+112,223]],'#f4ead8');r(HX+102,223,5,2,'#ffe6a8');
}

function bathroom(){
  // Bordüre
  for(let x=HX+246;x<HX+412;x+=10){r(x,252,9,4,'#3a8a94');r(x+2,253,5,1,'#e8f8f8');r(x+3,254,3,1,'#9ae0d8')}
  // Milchglasfenster
  solid(HX+362,224,40,36,'#e8e0d8');r(HX+366,228,32,28,'#a8dcf4');for(let y=230;y<256;y+=4)for(let x=HX+367+((y/4)%2)*2;x<HX+397;x+=4)r(x,y,1,1,'#e8f8ff');r(HX+381,228,2,28,'#e8e0d8');r(HX+359,262,46,3,'#c9b49a');
  // Ablage mit Flaschen
  r(HX+316,236,32,2,'#8a9ab0');for(const [x,h,c] of [[318,11,'#e8486a'],[325,8,'#4a8ae0'],[331,13,'#f2b84a'],[339,9,'#8ac05a']]){r(HX+x,236-h,5,h,c);r(HX+x,236-h,1,h,sh(c,1.35));r(HX+x+1,234-h,3,2,'#e4eaf6')}
  // Badematte
  r(HX+318,286,46,4,'#e2607a');for(let x=HX+320;x<HX+362;x+=5)r(x,287,2,2,'#ffa0b4');
  obj('badewanne');
  // Brause
  r(HX+402,226,3,54,'#c4cede');r(HX+403,226,1,54,'#f4f8ff');r(HX+388,226,16,3,'#c4cede');solid(HX+384,228,10,4,'#dfe6f4');r(HX+399,262,7,4,'#c4cede');
  // Waschtisch mit Schubladen, Becken und Hahn
  solid(HX+250,262,30,20,'#c8906a');r(HX+252,272,26,1,'#8a5a40');r(HX+263,267,5,2,'#f2c14e');r(HX+263,276,5,2,'#f2c14e');
  solid(HX+248,258,34,4,'#f2f6fc');r(HX+262,250,2,8,'#c4cede');r(HX+262,250,6,2,'#c4cede');r(HX+270,255,4,3,'#e4eaf6');
  r(HX+252,251,5,7,'#8fd4f4');line(HX+253,251,HX+251,245,'#e8486a');line(HX+255,251,HX+257,245,'#4a8ae0');
  r(HX+273,249,5,9,'#f4a8c0');r(HX+274,246,3,3,'#e4eaf6');
  // Spiegel mit Rahmen und Leuchte
  disc(HX+265,237,12,'#c9a46a',14);disc(HX+265,237,10,'#e8eef8',12);disc(HX+265,237,8,'#b8e4f4',10);line(HX+260,234,HX+266,228,'#ffffff');line(HX+263,239,HX+267,235,'#ffffff');
  r(HX+258,218,15,3,'#f4f8ff');r(HX+260,221,11,1,'#ffe6a8');
  // Handtuchstange
  r(HX+287,235,26,2,'#c4cede');
  r(HX+290,236,9,22,'#f07a8a');r(HX+290,251,9,2,'#ffd0d8');r(HX+290,255,9,1,'#ffd0d8');r(HX+290,236,2,22,'#ff9aa8');
  r(HX+301,236,9,17,'#6ab0e8');r(HX+301,247,9,2,'#d0ecff');r(HX+301,236,2,17,'#8ac8f4');
}

function livingRoom(s){
  const winter=deco()==='xmas',advent=winter;
  // Teppich mit Muster und Fransen
  r(HX+72,372,188,8,'#b8484e');r(HX+76,373,180,1,'#f2c14e');r(HX+76,378,180,1,'#f2c14e');for(let x=HX+80;x<HX+254;x+=10){r(x,375,4,2,'#f4e4c8');r(x+5,374,2,4,'#8a2c42')}
  for(let y=373;y<380;y+=2){r(HX+68,y,4,1,'#f4e4c8');r(HX+260,y,4,1,'#f4e4c8')}
  // Wanduhr (Zeiger kommen aus dem beweglichen Teil)
  disc(HX+87,323,11,'#8a5a40');disc(HX+87,323,9,'#fff6e4');for(let i=0;i<12;i++)r(HX+87+Math.round(Math.sin(i*.5236)*7),323-Math.round(Math.cos(i*.5236)*7),1,1,'#5a3a30');
  obj('regal');
  frame_(HX+112,311,38,25,0);frame_(HX+158,317,22,18,1);
  obj('sofa');
  // Couchtisch mit Tasse und Zeitschrift
  solid(HX+186,362,40,4,'#b97c4e',7);r(HX+190,366,3,13,'#7a4c34');r(HX+220,366,3,13,'#7a4c34');r(HX+190,373,33,2,'#8a5a40');
  r(HX+192,355,7,7,'#f4f1ea');r(HX+192,357,7,2,'#e2607a');r(HX+199,357,2,4,'#f4f1ea');r(HX+215,360,12,2,'#4a8ae0');r(HX+217,359,8,1,'#f4f7ff');
  if(advent){ // Adventskranz
    disc(HX+207,360,8,'#1f6a48',2);disc(HX+207,359,6,'#2b8a58',1);
    for(let i=0;i<4;i++){r(HX+201+i*4,353+(i%2),2,7-(i%2),'#e2484e')}
    r(HX+204,360,1,1,'#ffd24a');r(HX+211,360,1,1,'#ffd24a');
  }else{solid(HX+204,355,6,7,'#6ab0e8');for(const [dx,c] of [[-2,'#ff6a8a'],[2,'#ffd23f'],[5,'#ffffff']]){line(HX+207,355,HX+205+dx,347,'#3fa066');disc(HX+205+dx,346,2,c)}}
  // Thermostat
  solid(HX+192,318,13,17,'#f4f1ea');r(HX+195,321,7,5,'#ff8a5b');r(HX+197,329,3,3,'#8b97b8');
  // TV-Möbel mit Schubladen, Konsole und Lautsprechern
  solid(HX+246,366,78,13,'#9a6a48',6);r(HX+272,367,1,11,'#6a4030');r(HX+298,367,1,11,'#6a4030');for(const x of [HX+256,HX+282,HX+308])r(x,371,8,2,'#e8c48a');r(HX+250,379,4,2,'#5a3a30');r(HX+316,379,4,2,'#5a3a30');
  solid(HX+246,352,8,13,'#2c3048');disc(HX+250,360,2,'#8b97b8');r(HX+249,354,2,2,'#8b97b8');
  solid(HX+317,352,8,13,'#2c3048');disc(HX+321,360,2,'#8b97b8');r(HX+320,354,2,2,'#8b97b8');
  solid(HX+256,330,58,34,'#1c2238');r(HX+282,364,8,2,'#1c2238');r(HX+270,365,30,2,'#3a425c');
  // Regalbrett über dem Fernseher
  r(HX+262,320,46,2,'#8a5a40');books(HX+264,320,4,23);solid(HX+288,313,6,7,'#c86a4a');disc(HX+291,310,3,'#3fa066');r(HX+298,314,4,6,'#f4e4c8');r(HX+299,312,2,2,'#ffd24a');
  // Stehlampe
  r(HX+338,328,3,50,'#4a3a40');r(HX+339,328,1,50,'#8a7a80');r(HX+330,378,19,3,'#4a3a40');poly([[HX+328,330],[HX+333,316],[HX+347,316],[HX+352,330]],'#ffdf9a');for(let x=HX+334;x<HX+348;x+=4)line(x,317,x-2,328,'#f0c070');r(HX+328,329,24,2,'#e8a85a');
  // Garderobe mit Jacke und Schal
  r(HX+366,322,26,3,'#8a5a40');for(const x of [HX+369,HX+378,HX+387])r(x,325,2,3,'#c9a46a');
  poly([[HX+366,328],[HX+374,328],[HX+377,350],[HX+363,350]],'#e2863a');r(HX+369,330,2,18,'#c8702a');r(HX+376,327,4,18,'#e8486a');r(HX+376,343,4,2,'#ffd0d8');disc(HX+388,329,4,'#2fc4c8',3);
  plant(HX+374,380,true);plant(HX+244,366);plant(HX+28,318);
  // Haustür mit Kassetten, Fensterchen und Matte
  solid(HX+392,336,26,44,'#e8e0d8');r(HX+396,340,18,16,'#6a7a9a');r(HX+404,340,2,16,'#e8e0d8');r(HX+397,341,3,6,'#b8d8f0');for(const y of [359,369]){r(HX+396,y,18,8,'#d4ccc4');r(HX+397,y+1,16,1,'#fff8f0')}disc(HX+398,366,1.5,'#f2c14e');r(HX+392,381,26,3,'#8a6a4a');
  if(winter){
    // Tannengirlande an der Decke
    for(let x=HX+30;x<HX+HW-30;x+=3){const y=309+Math.abs(Math.sin((x-HX)*.045))*7;r(x,y,4,3,x%2?'#1f6a48':'#2b8a58');if((x-HX)%36<3){r(x,y+1,4,4,'#e2484e');r(x+1,y+1,1,1,'#ff9a9a')}}
    obj('weihnachtsbaum');
  }
}

function attic(){
  // Lüftungskanal
  if(has('vent')){
  r(HX+122,184,200,7,'#b4c0d4');r(HX+122,184,200,1,'#e4eaf6');for(let x=HX+126;x<HX+320;x+=9)r(x,184,1,7,'#7c88a0');
  }
  // Kartons mit Klebeband
  solid(HX+66,188,28,10,'#c8905a');r(HX+78,188,4,10,'#e8c48a');solid(HX+72,178,18,10,'#a87048');r(HX+79,178,3,10,'#e8c48a');
  // Koffer
  solid(HX+128,182,24,16,'#8a4a4a');r(HX+133,182,2,16,'#c9a46a');r(HX+145,182,2,16,'#c9a46a');r(HX+136,179,8,3,'#4a2a30');
  // Schaukelpferd
  const x=HX+158;line(x,196,x+6,198,'#c4895a',2);r(x+5,197,18,2,'#c4895a');line(x+23,198,x+29,194,'#c4895a',2);
  r(x+8,188,3,9,'#d9a466');r(x+20,188,3,9,'#d9a466');r(x+7,183,18,7,'#e8c48a');poly([[x+21,185],[x+24,174],[x+30,174],[x+31,180],[x+26,181],[x+25,186]],'#e8c48a');r(x+27,176,1,1,'#2a2030');line(x+22,176,x+20,184,'#6a4030',2);r(x+11,181,9,3,'#d84a5a');
  // Truhe mit Kiste
  solid(HX+316,184,34,14,'#8a6ab0');r(HX+320,190,26,1,'#c4a4e0');r(HX+331,188,4,4,'#f2c14e');
  // Schlitten
  r(HX+354,190,26,2,'#c4895a');r(HX+354,187,26,2,'#d9a466');line(HX+356,192,HX+356,197,'#a06e4c');line(HX+374,192,HX+374,197,'#a06e4c');r(HX+352,196,30,2,'#e2484e');line(HX+382,196,HX+385,192,'#e2484e',2);
  // Spinnweben
  for(let i=0;i<4;i++)line(MID-3,116,MID-3-12+i*2,124+i*3,'#ffffff30');for(let k=1;k<4;k++)line(MID-3-k*3,116+k*2,MID-3-k,116+k*5,'#ffffff30');
  // Lüftungsgerät
  if(has('vent')){
  solid(MID-34,154,62,38,'#e4eaf6',10);r(MID-28,160,32,26,'#1a2238');r(MID+10,160,14,4,'#2be3a7');for(let y=170;y<186;y+=4)r(MID+10,y,14,2,'#98a4c0');
  }
}

function cellar(){
  // Kupferleitungen unter der Decke
  if(has('tank')){
  r(HX+234,409,144,2,'#d9824a');r(HX+234,409,144,1,'#f4a86a');for(let x=HX+250;x<HX+370;x+=30)r(x,407,2,5,'#98a4c0');
  }
  // Batteriespeicher
  if(has('batt')){
  solid(HX+28,420,70,58,'#2c3454',9);for(const y of [424,474])r(HX+32,y,62,2,'#4c587e');r(HX+94,430,2,38,'#4c587e');
  }
  // Wechselrichter
  if(has('pv')||has('batt')){
  solid(HX+168,416,52,40,'#dfe5f2',8);r(HX+174,422,40,14,'#141a30');for(let x=HX+176;x<HX+214;x+=5)r(x,444,3,6,'#98a4c0');r(HX+171,419,10,2,'#e8486a');
  }
  // Werkzeugwand
  r(HX+227,420,30,28,'#8a6a4a');for(let y=423;y<447;y+=4)for(let x=HX+230;x<HX+255;x+=4)r(x,y,1,1,'#5a4030');
  r(HX+232,424,2,16,'#c4895a');r(HX+229,423,8,4,'#aeb8d0');
  poly([[HX+240,424],[HX+244,424],[HX+248,442],[HX+240,442]],'#c4cede');r(HX+240,424,3,5,'#e2484e');for(let y=430;y<442;y+=3)r(HX+247,y,2,1,'#5e6988');
  r(HX+252,428,2,15,'#aeb8d0');disc(HX+253,427,3,'#aeb8d0');r(HX+252,424,2,3,'#8a6a4a');
  // Wäscheleine mit Socken
  line(HX+258,412,HX+346,414,'#f4f1ea');for(const [x,c] of [[266,'#e8486a'],[278,'#f4f1ea'],[308,'#4a8ae0'],[320,'#4a8ae0'],[334,'#f2b84a']]){r(HX+x,413,5,8,c);r(HX+x+2,419,5,3,c);r(HX+x,414,5,1,sh(c,.7))}
  // Warmwasserspeicher mit Rohren
  if(has('tank')){
  solid(HX+350,410,44,68,'#d4dbea',9);disc(HX+372,410,22,'#e8edf8',6);
  r(HX+394,426,22,4,'#d9824a');r(HX+414,426,4,54,'#d9824a');r(HX+394,466,14,4,'#4a92d4');r(HX+406,466,4,14,'#4a92d4');disc(HX+416,448,5,'#e2484e');disc(HX+416,448,2,'#8a2a34');
  }
  obj('waschmaschine');
  appliances();
  // Kellerlampe und Spinnennetz
  r(MID+40,408,1,8,'#1a1e30');disc(MID+40,418,3,'#ffe6a8');
  for(let i=0;i<7;i++)line(HX+22,408,HX+22+Math.cos(i*.26)*22,408+Math.sin(i*.26)*22,'#ffffff30');
}

/** Leiter vom Wohnzimmer ins Obergeschoss, mit Luke in der Decke */
function ladder(){
  r(HX+205,292,20,8,'#2a1c2c');r(HX+205,292,20,1,'#c9a46a');r(HX+204,292,1,8,'#a8886e');r(HX+225,292,1,8,'#a8886e');
  for(let y=270;y<388;y+=8){r(HX+210,y,10,2,'#d9a466');r(HX+210,y+2,10,1,'#6a4030')}
  for(const x of [HX+207,HX+220]){r(x-1,262,5,130,'#4a2c28');r(x,263,3,128,'#b97c4e');r(x+2,263,1,128,'#e8b87a');r(x-1,391,5,1,'#3a2420')}
}

export function house(s,snow){
  // Fundament und Keller
  wallpaper(HX-12,GY,HW+24,WH-GY,'#6d6778','brick');
  room(HX+6,GY+8,HX+HW-6,WH-6,'#565a78','brick','#4a3f4e');
  // Außenwände
  for(const x of [HX,HX+HW-14]){wallpaper(x,200,14,GY-200,'#e8d3b6','brick');r(x,200,2,GY-200,'#8a6a66');r(x+12,200,2,GY-200,'#fff0d4')}
  // Erdgeschoss und Obergeschoss
  room(HX+14,300,HX+HW-14,GY,'#e3a271','stripe','#9a6644');
  room(HX+14,206,HX+222,294,'#8a8fd0','dots','#8a5f4a');room(HX+232,206,HX+HW-14,294,'#6fc0bd','tile','#a9b9c4');
  for(const y of [292,198]){solid(HX,y,HW,8,'#d9c2a4');for(let x=HX+8;x<HX+HW;x+=28)r(x,y+2,2,4,'#a8886e')}
  solid(HX+222,206,10,86,'#d9c2a4');
  // Dach
  poly([[HX-24,200],[MID,96],[HX+HW+24,200]],'#4a2f44');
  poly([[HX+16,198],[MID,110],[HX+HW-16,198]],'#8a5a60');
  for(let y=118;y<198;y+=9){const half=(y-110)*(HW/2-16)/88;r(MID-half,y,half*2,1,'#6e434e');for(let x=MID-half+rnd(y,1)*20;x<MID+half;x+=26)r(x,y,1,9,'#6e434e')}
  for(const k of [-1,1]){line(MID,116,MID+k*150,198,'#b9825a',4);line(MID+k*76,157,MID+k*76,198,'#9a6a4a',4)}
  r(MID-3,112,6,86,'#9a6a4a');
  // Dachziegel
  const tile=snow?['#eef4ff','#cddaf6','#ffffff']:['#c4505a','#96364e','#ee7a68'];
  for(let x=HX-28;x<HX+HW+28;x+=8){
    const y=roofY(x+4)-13;
    for(let k=0;k<3;k++){const yy=y+k*5+(k%2);r(x,yy,8,6,tile[(x/8+k|0)%2]);r(x+1,yy+5,6,2,tile[1]);r(x+1,yy,5,1,tile[2])}
    r(x,y+16,8,3,'#5a2b40');
  }
  disc(MID,96,6,'#e0c08a');r(MID-1,78,2,14,'#8b97b8');r(MID-6,80,13,2,'#8b97b8');

  bedroom();
  bathroom();
  livingRoom(s);
  // Treppe
  for(let i=0;i<9;i++)r(HX+292+i*3,380-i*9,3,i?3:1,'#00000022');
  ladder();
  attic();
  cellar();
}
