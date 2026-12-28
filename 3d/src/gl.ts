/* Kleiner WebGL2-Renderer. Zwei Durchgänge:
   1. die Welt in niedriger Auflösung, Farbe + Kennung (Alpha) + Tiefe
   2. dunkle Umrisse, helle Kanten, Himmel. Der Browser vergrößert das Bild ohne Weichzeichnen. */
import { ATLAS, T, layer, layerCount, paintTiles, type Atlas } from './art';
import { PZ, STRIDE, type Mesh, type V3 } from './mesh';
import { mist, type Space } from './clouds';
import { disc, rnd, setG, sh } from './aus2d/draw';

/** Kantenlänge der Schattenmessung */ const SHADE = 2048;
/** Kantenlänge der Karte mit den Wolkenschatten, Rand in Metern */ const CAST = 256, RIM = 4;
export const P = 20 * Math.SQRT2; // Bildpunkte je Meter
const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol; layout(location=4) in vec3 aMeta;
uniform vec2 uCS, uOff, uRes; uniform vec4 uPlot, uMove; uniform float uTime, uFan;
out vec2 vUv; out vec3 vWorld; flat out vec4 vCol; flat out vec4 vMeta; flat out vec3 vShade; flat out float vUp; out vec3 vN; uniform float uPaint, uBlow; out vec3 vPos; flat out vec3 vNw; flat out float vTall;
void main(){
  vec3 p=aPos; bool bill=aMeta.x>-1.5&&aMeta.x<-.5;
  // fahrendes Auto: am Stellplatz gebaut, hier verschoben und gedreht
  if(!bill) p.xy=vec2(p.x*uMove.z-p.y*uMove.w,p.x*uMove.w+p.y*uMove.z)+uMove.xy;
  vec2 r=vec2(p.x*uCS.x+p.y*uCS.y,-p.x*uCS.y+p.y*uCS.x);
  vec2 s=vec2(r.x*${P.toFixed(5)},r.y*${(P / 2).toFixed(5)}-p.z*${PZ.toFixed(5)});
  float dep=r.y*.8660254+p.z*.5, lay=aMeta.x; vec3 n=bill?vec3(0,0,1):vec3(aN.x*uMove.z-aN.y*uMove.w,aN.x*uMove.w+aN.y*uMove.z,aN.z);
  if(bill){ s=floor(s+.5)+vec2(aN.x,-aN.y); if(aCol.r>2.7&&uBlow>0.){ float up=aN.y/60.; s.x+=floor((sin(uTime*(2.2+uBlow)+aPos.x*1.3+aPos.y)*.6+.5)*uBlow*up*4.+.5); } dep+=aN.y*${(0.5 / PZ).toFixed(6)}+aN.z; }
  vec2 nr=vec2(n.x*uCS.x+n.y*uCS.y,-n.x*uCS.y+n.y*uCS.x);
  if(lay==uFan) lay+=mod(floor(uTime*11.),4.);
  vUv=aUv; vWorld=vec3(bill?p.xy:p.xy+n.xy*.2,p.z); vCol=aCol; vMeta=vec4(lay,aMeta.y,aMeta.z,aCol.w);
  vPos=p; vNw=n; vTall=bill?aCol.r:0.;
  float l=.8+.2*n.z+.17*nr.x; vShade=mix(vec3(.86,.82,.95),vec3(1.03,1.,.95),clamp((l-.62)/.38,0.,1.))*l;
  if(bill) vShade=vec3(1); vUp=bill||aMeta.x<-1.5?0.:n.z;
  vN=vec3(nr,n.z); vec2 q=s+uOff;
  gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,-dep/80.,1.);
  if(!bill&&lay!=uPaint&&nr.y*.8660254+n.z*.5<=1e-3) gl_Position=vec4(2,2,2,1); // Rückseiten weglassen
}`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
in vec2 vUv; in vec3 vWorld; flat in vec4 vCol; flat in vec4 vMeta; flat in vec3 vShade; flat in float vUp; in vec3 vN; in vec3 vPos; flat in vec3 vNw; flat in float vTall; uniform float uMark; uniform vec4 uSun; uniform vec3 uWarm; uniform mat3 uSunM; uniform vec3 uSunO, uSunS; uniform sampler2D uShade; uniform float uFade, uPaint, uGrey, uWet, uTime;
uniform sampler2DArray uTiles, uFloors, uLight; uniform sampler2D uAtlas; uniform vec4 uPlot; uniform float uNight, uGhost, uSnow, uSolar;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.y*4+i.x])+.5)/16.; }
// 1 = Sonne, 0 = Schatten. Gemessen wird je Bildpunkt der Kacheln (20 je Meter), damit die Kanten zum Pixelbild passen.
float sunny(){
  vec3 q; if(vTall>0.) q=vPos+vec3(0,0,vTall*.6)+uSun.xyz*max(2.2,vTall*.4); // Bildtafeln: Punkt vor der eigenen Krone, sonst läge jeder Baum in seinem eigenen Schatten
  else { if(vMeta.x!=uPaint&&dot(vNw,uSun.xyz)<.02) return 0.; q=(floor(vPos*20.+.01)+.5)/20.; q+=vNw*(dot(vPos-q,vNw)+.05)+uSun.xyz*.04; }
  vec3 s=(uSunM*q-uSunO)*uSunS; if(any(lessThan(s,vec3(0.)))||any(greaterThan(s.xy,vec2(1.)))) return 1.;
  return texelFetch(uShade,ivec2(s.xy*vec2(textureSize(uShade,0))),0).r<1.-s.z-.0008?0.:1.;
}
void main(){
  float lay=vMeta.x, e=vMeta.w; vec4 t;
  if(lay<-1.5) t=texture(uFloors,vec3(vUv,-lay-2.)); else if(lay<-.5) t=texelFetch(uAtlas,ivec2(vUv),0); else t=texture(uTiles,vec3(vUv/${T}.,lay));
  if(t.a<.5||bayer(gl_FragCoord.xy)>uFade) discard;
  if(uGhost>.5){ if(((int(gl_FragCoord.x)+int(gl_FragCoord.y))&1)==0) discard; o=vec4(.18,.9,1.,1.); return; }
  vec3 c=vTall>0.?t.rgb:t.rgb*vCol.rgb*1.3333;
  if(uSnow>.5&&vUp>.3){ // Schneedecke mit ausgefransten Lücken, auf den glatten Modulen liegt weniger
    vec2 q=floor(vWorld.xy*20.); float h=.52+.17*sin(q.x*.071+q.y*.043)+.15*sin(q.y*.097-q.x*.031+1.7)+.12*sin(q.x*.163-q.y*.119+4.)+(hash(q)-.5)*.3;
    if(h>(lay==uSolar?.66:.13)) c=vec3(.93,.96,1.)*(hash(floor(q/2.))>.8?1.04:1.);
  }
  if(uWet>.02&&lay<-1.5&&lay>-2.5){ // nasser Boden, in Senken stehen Pfützen
    vec2 q=floor(vWorld.xy*20.); float h=sin(q.x*.083+1.)+sin(q.y*.071+q.x*.029)+sin(q.x*.041-q.y*.057+2.)+(hash(q)-.5)*.18; c*=1.-.2*uWet;
    if(h>2.62-uWet*.5) c=mix(vec3(.42,.56,.72),vec3(.80,.90,1.),step(.93,hash(floor(q/vec2(3.,2.))+floor(uTime*3.))));
  }
  vec3 shd=vShade;
  if(lay==uPaint){ // Lack und Glas: weiche Wölbung in feste Farbstufen, an den Übergängen gerastert
    vec3 n=normalize(vN); float k=dot(n,vec3(.47,.22,.855)), f=clamp(k*.5+.42,0.,.999)*6.+(bayer(gl_FragCoord.xy)-.5)*.3; int i=int(clamp(f,0.,5.));
    float R[6]=float[6](.46,.60,.77,.95,1.14,1.36); shd=mix(vec3(.80,.80,1.08),vec3(1.05,1.02,.93),float(i)/5.)*R[i];
    if(vUv.x>1.5){ float up=n.z, m1=max(c.r,max(c.g,c.b)); c+=(1.-smoothstep(.12,.42,m1))*vec3(.30,.36,.48)*step(.5+bayer(gl_FragCoord.xy)*.12,smoothstep(.55,1.05,k))*.55; } // dunkler Lack spiegelt den Himmel
    float g=dot(n,normalize(vec3(.40,.62,.90))); if(g>.985) c=mix(c,vec3(1.),.42*smoothstep(.40,.60,max(c.r,max(c.g,c.b))));
  }
  // Nachkommateil der Ebene: .2 = Hauswand von außen, dort zählen nur Außenlampen und ihr Licht läuft nach oben aus
  float lv=floor(vMeta.z+.1); vec4 li=vMeta.z<-.5?vec4(0.,1.,0.,1.):texture(uLight,vec3((vWorld.xy-uPlot.xy)/uPlot.zw,lv)); vec2 lm=li.rg;
  bool sky=li.a>.5||vMeta.z-lv>.1; if(vMeta.z-lv>.1) lm=vec2(li.b*(1.-smoothstep(1.3,3.7,vWorld.z))*uNight,1.);
  float d=bayer(gl_FragCoord.xy)-.5, lamp=floor(lm.r*9.+d+.5)/9., day=floor(lm.g*9.+d+.5)/9.;
  vec3 sun=mix(vec3(.62,.66,.86),vec3(1.),clamp((day-.4)/.6,0.,1.));
  vec3 amb=mix(sun*mix(vec3(1.),vec3(.76,.81,.92),uGrey),vec3(.25,.29,.56)*(1.-.2*uGrey),uNight);
  if(sky&&uSun.w>.01&&vWorld.z>-.05) amb*=mix(vec3(1.),mix(vec3(.60,.68,.90),uWarm,sunny()),uSun.w);
  else if(!sky&&uSun.w>.01&&vWorld.z>-.05) amb+=uWarm*vec3(.95,.74,.36)*sunny()*uSun.w; // Sonne durchs Fenster
  vec3 lit=c*shd*amb+c*vec3(1.,.80,.50)*lamp*mix(.10,1.1,uNight)*(.55+.45*vShade.b);
  if(e>.5&&e<1.5) lit=mix(lit,c*1.06,.15+.85*uNight);
  else if(e>1.5&&e<2.5) lit=mix(lit,mix(vec3(1.,.80,.42),vec3(1.,.93,.66),step(.5,fract(vUv.y/16.))),uNight);
  else if(e>2.5) lit=mix(c*1.02,vec3(.10,.12,.27),uNight);
  if(uMark>=2.) lit=mix(max(lit,c*.9),vec3(1.,.97,.8),.55*(uMark-2.)); else if(uMark>=0.) lit=mix(c,vec3(.45,1.,1.),.25+.55*uMark);
  o=vec4(min(lit,vec3(1.)),vMeta.y/255.);
}`;
/* Schattenmessung: dieselben Netze, aus Richtung der Sonne, nur die Tiefe */
const VS4 = `#version 300 es
precision highp float; layout(location=0) in vec3 aPos; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol; layout(location=4) in vec3 aMeta;
uniform mat3 uSunM; uniform vec3 uSunO, uSunS; uniform vec4 uMove; out vec3 w; out vec2 uv; flat out float d, lay;
void main(){ vec3 p=aPos; p.xy=vec2(p.x*uMove.z-p.y*uMove.w,p.x*uMove.w+p.y*uMove.z)+uMove.xy; w=p; uv=aUv; lay=aMeta.x; d=aMeta.x==0.?aCol.a:0.; vec3 s=(uSunM*p-uSunO)*uSunS; gl_Position=aMeta.x>-1.5&&aMeta.x<-.5?vec4(2,2,2,1):vec4(s.xy*2.-1.,1.-s.z*2.,1.); }`;
const FS4 = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec3 w; in vec2 uv; flat in float d, lay; uniform sampler2DArray uFloors; uniform float uGlass;
void main(){ if(lay<-1.5&&texture(uFloors,vec3(uv,-lay-2.)).a<.5) discard; // Decken reichen als Platte über das ganze Grundstück, außerhalb des Hauses durchsichtig
  if(lay==uGlass) discard; // Fensterscheiben lassen die Sonne herein
  if(d>0.&&d<.99&&fract(sin(dot(floor(w*6.),vec3(127.1,311.7,74.7)))*43758.5453)<d) discard; }`;
const VS2 = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS2 = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uCol, uDep, uCloud; uniform vec2 uRes, uShift; uniform float uTime, uNight, uDrift; uniform vec4 uWx; uniform vec2 uMoon; uniform vec4 uMeteor; uniform highp sampler3D uMist; uniform sampler2D uPuffs, uCast; uniform float uVol, uDense; uniform vec4 uEye, uBox; uniform vec3 uHigh; // Wolken, Niederschlag, Nebel, Blitz · Mondphase, Orion · Sternschnuppe
out vec4 o;
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return float(m[i.y*4+i.x])/16.; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 dress(vec3 k, float grey){ vec3 w=mix(k,vec3(dot(k,vec3(.33)))*vec3(.74,.78,.86),grey)*(1.-.28*uWx.y*grey); return mix(w,w*vec3(.30,.32,.52),uNight); }
/* Blickraum: x nach rechts, y nach unten, z zur Kamera, in Metern */
vec3 world(vec3 e){ float ry=.5*e.y+.8660254*e.z; return vec3(e.x*uEye.x-ry*uEye.y,e.x*uEye.y+ry*uEye.x,-.8660254*e.y+.5*e.z); }
vec3 sky(vec2 p){
  float y=p.y/uRes.y, u=clamp(y,0.,.999)*3.; int i=int(u); float f=u-float(i);
  vec3 D[4]=vec3[4](vec3(.141,.388,.784),vec3(.290,.627,.918),vec3(.561,.831,.949),vec3(1.,.914,.8)), N[4]=vec3[4](vec3(.031,.031,.149),vec3(.102,.094,.314),vec3(.227,.165,.416),vec3(.416,.247,.471));
  vec3 c=mix(mix(D[i],D[i+1],f),mix(N[i],N[i+1],f),uNight);
  float grey=clamp((uWx.x-.45)*1.7,0.,1.); c=mix(c,mix(mix(vec3(.45,.52,.62),vec3(.78,.82,.88),y),mix(vec3(.05,.05,.11),vec3(.16,.16,.25),y),uNight)*(1.-.22*uWx.y),grey*.88);
  c=floor(c*28.+bayer(p))/28.;
  if(uNight>.4&&grey<.7){ vec2 s=floor(p); float h=hash(s); if(h>.9975&&y<.75) c+=vec3(.55,.6,.7)*(.4+.6*abs(sin(uTime*.9+h*4000.))); }
  if(uNight>.4&&grey<.8){ // Großer Wagen, im Winter Orion, Mond in seiner echten Phase, Sternschnuppe
    float k=(1.-grey)*uNight; vec2 s=floor(p), a=floor(vec2(uRes.x*.07,uRes.y*.16)), b=floor(vec2(uRes.x*.66,uRes.y*.10));
    vec2 S[14]=vec2[14](vec2(0,0),vec2(16,4),vec2(30,12),vec2(44,22),vec2(46,38),vec2(68,42),vec2(70,24),vec2(0,0),vec2(30,4),vec2(12,26),vec2(18,28),vec2(24,30),vec2(4,56),vec2(34,52));
    for(int j=0;j<14;j++){ if(j>6&&uMoon.y<.5) break; vec2 q=abs(s-(j<7?a:b)-S[j]); if(q.x+q.y<2.) c=mix(c,vec3(1.),k*(q.x+q.y<1.?1.:.6)); }
    vec2 q=s-floor(vec2(uRes.x*.87,uRes.y*.16)); float R=12., w=R*sqrt(max(0.,1.-q.y*q.y/(R*R+.5))), t=cos(uMoon.x*6.28318);
    if(abs(q.y)<=R&&abs(q.x)<=w){ bool lit=uMoon.x<.5?q.x>=w*t:q.x<=-w*t; float cr=min(min(length(q-vec2(-4,-2))-2.5,length(q-vec2(3,3))-3.2),min(length(q-vec2(4,-5))-1.6,length(q-vec2(-2,6))-1.6)); c=mix(c,lit?(cr<0.?vec3(.71,.75,.89):vec3(.91,.93,1.)):(cr<0.?vec3(.17,.21,.38):vec3(.145,.18,.36)),min(1.,k*1.4)); }
    else { float g=(1.-t)*.5; c+=vec3(.16,.17,.22)*g*k*max(0.,1.-length(q)/34.); c=floor(c*40.+bayer(p))/40.; }
    if(uMeteor.w>0.){ vec2 m=s-uMeteor.xy; float l=-m.x; if(l>=0.&&l<uMeteor.z&&abs(m.y+l*.37)<1.) c=mix(c,vec3(.9,.95,1.),k*uMeteor.w*(1.-l/uMeteor.z)); }
  }
  // je mehr Bewölkung, desto mehr Wolkenschichten; Regenwolken sind dunkler
  for(int j=0;j<4;j++){ float f=float(j); if(uVol>.5&&j>1) break; if(uWx.x<(j==0?.03:j==1?.3:j==2?.6:.8)) break;
    vec2 q=vec2(mod(p.x+floor(uDrift*(1.+f*.35))+uShift.x*.25+f*317.,900.),p.y+uShift.y*.12+f*83.-(f>1.?160.:0.));
    ivec2 ci=ivec2(q); if(ci.y>=0&&ci.y<700&&(uWx.x>.2||ci.x<300)){ vec4 k=texelFetch(uCloud,ci,0); if(k.a>.5) c=dress(k.rgb,grey); } }
  if(uVol>.5){ // Wolken über dem Grundstück
    vec4 k=texelFetch(uPuffs,ivec2(gl_FragCoord.xy),0); int l=int(k.r*255.+.5)%5; if(l>0){ vec3 W[4]=vec3[4](vec3(.663,.824,.941),vec3(.886,.937,.988),vec3(.94,.993,1.),vec3(1.)); c=dress(W[l-1],grey); c=mix(c,vec3(.97,.94,1.),uWx.w*floor(k.g*5.+bayer(p))/5.); }
    c=mix(c,mix(vec3(.86,.89,.93),vec3(.20,.21,.32),uNight),floor(uDense*.62*8.+bayer(p))/8.); }
  return c;
}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy), mx=ivec2(uRes)-1; vec4 c=texelFetch(uCol,p,0); float d=texelFetch(uDep,p,0).r;
  int id=int(c.a*255.+.5), obj=id>>3, face=id&7; vec3 r=d>=1.?sky(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)):c.rgb;
  const float M=1./160.; float best=0.; vec3 line=vec3(0);
  ivec2 N[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
  if(obj!=31) for(int i=0;i<4;i++){
    ivec2 q=clamp(p+N[i],ivec2(0),mx); vec4 k=texelFetch(uCol,q,0); int j=int(k.a*255.+.5); if((j>>3)==31) continue;
    float dq=texelFetch(uDep,q,0).r, near=(d-dq)/M;
    if(near>((j>>3)!=obj?.16:.7)&&near>best){ best=near; line=k.rgb*.34; }
    else if(best==0.&&d<1.&&(j>>3)==obj&&obj>0&&face==0&&(j&7)!=0&&i==3&&abs(near)<.3) r=min(r*1.22,vec3(1.));
  }
  if(best>0.) r=line;
  if(uVol>.5){ // räumliches Wetter: aus der Tiefe folgt für jeden Bildpunkt die Stelle in der Welt
    float by=bayer(gl_FragCoord.xy); vec3 e=vec3((gl_FragCoord.x-uEye.z)/${P.toFixed(5)},(uRes.y-gl_FragCoord.y-uEye.w)/${P.toFixed(5)},(.5-d)*160.);
    if(d<1.&&uHigh.z>.02){ vec3 w=world(e); vec2 q=(w.xy-uHigh.xy*w.z-uBox.xy+${RIM}.)/(uBox.zw+${2 * RIM}.); r*=mix(vec3(1.),vec3(.52,.60,.82),floor(texture(uCast,q).r*3.+by)/3.*uHigh.z); }
    if(uDense>.01){ // Bodennebel: vom Bildpunkt zur Kamera, nach oben immer dünner
      const float H=3.7; if(d>=1.) e.z=1.7320508*e.y; float z0=world(e).z, st=(H-z0)/3., sum=0.;
      if(z0<H&&z0>-.3) for(int i=0;i<6;i++){ vec3 w=world(e+vec3(0,0,(float(i)+by)*st)); vec2 o2=max(max(uBox.xy-w.xy,w.xy-uBox.xy-uBox.zw),0.); float in1=1.-smoothstep(0.,2.6,length(o2)); if(in1<=0.) continue;
        float h=clamp(w.z/H,0.,1.), n=texture(uMist,vec3(w.xy*.062+vec2(uTime*.021,uTime*.009),w.z*.16-uTime*.012)).r; sum+=in1*max(0.,n*2.-.27-h*.9)*(1.-h*.6)*st; }
      float k=floor((1.-exp(-sum*uDense*.85))*9.+by)/9.; r=mix(r,mix(mix(vec3(.95,.96,.98),vec3(.84,.88,.94),k),vec3(.25,.27,.42),uNight),min(k,.93)); }
  }
  if(uWx.z>.01){ // Nebel in ziehenden Schwaden, zum Boden der Szene hin dichter
    vec2 s=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)+uShift*vec2(1.,1.); float n=.5+.25*sin(s.x*.013+uTime*.11+sin(s.y*.031)*1.7)+.25*sin(s.y*.043-s.x*.006-uTime*.07);
    float k=floor(clamp(uWx.z*(.38+.34*n),0.,.8)*12.+bayer(gl_FragCoord.xy))/12.; r=mix(r,mix(vec3(.80,.84,.89),vec3(.20,.21,.32),uNight),k); }
  r=mix(r,vec3(.88,.92,1.),uWx.w*(uVol>.5?.16:.45));
  o=vec4(r,1.);
}`;
const VS3 = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec4 aAt; layout(location=1) in vec4 aCol;
uniform vec2 uCS,uOff,uRes; uniform sampler2D uDep; out vec2 v; flat out vec4 c; flat out float R;
void main(){
  vec2 k=vec2(float(gl_VertexID%2),float((gl_VertexID%6)/2)); int m=gl_VertexID%6; k=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1))[m];
  vec2 r=vec2(aAt.x*uCS.x+aAt.y*uCS.y,-aAt.x*uCS.y+aAt.y*uCS.x), s=floor(vec2(r.x*${P.toFixed(5)},r.y*${(P / 2).toFixed(5)}-aAt.z*${PZ.toFixed(5)})+uOff);
  float dep=(-(r.y*.8660254+aAt.z*.5)/80.)*.5+.5; vec2 t=vec2(s.x,uRes.y-s.y); float seen=0.;
  if(t.x>1.&&t.y>1.&&t.x<uRes.x-1.&&t.y<uRes.y-1.) seen=texelFetch(uDep,ivec2(t),0).r<dep-(aAt.w<0.?.0012:.006)?0.:1.; // Radius negativ = Licht in der Wand: schon knapp davor verdeckt
  R=abs(aAt.w); v=k*(R+1.); c=aCol; vec2 q=s+v; gl_Position=seen<.5?vec4(2,2,2,1):vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0,1);
}`;
const FS3 = `#version 300 es
precision highp float; precision highp int; in vec2 v; flat in vec4 c; flat in float R; out vec4 o;
float bayer(vec2 p){ ivec2 i=ivec2(p)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return float(m[i.y*4+i.x])/16.; }
void main(){ float f=1.-length(v)/R; if(f<=0.) discard; f=floor(f*f*7.+bayer(gl_FragCoord.xy))/7.; o=vec4(c.rgb*f*c.a,f*c.a); }`;

/* Wolken über dem Grundstück. Bild: Schicht der Wolke und Schein des Blitzes. Karte: Schatten am Boden. Überall gewinnt der größere Wert. */
const VS5 = `#version 300 es
precision highp float; precision highp int; layout(location=0) in vec4 aAt; layout(location=1) in vec4 aCol; uniform vec4 uTo; uniform float uFlip; out vec2 v; flat out vec4 a, b;
void main(){ int m=gl_VertexID%6; vec2 k=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1))[m]; float R=aAt.z*(uFlip>0.?1.15:1.)+(uFlip>0.?0.:7.); v=k*R; a=aAt; b=aCol; vec2 q=(aAt.xy+v-uTo.xy)/uTo.zw*2.-1.; gl_Position=vec4(q.x,uFlip>0.?q.y:-q.y,0,1); }`;
const FS5 = `#version 300 es
precision highp float; precision highp int; in vec2 v; flat in vec4 a, b; uniform float uFlip; out vec4 o;
bool in1(vec2 c, float x, float y){ vec2 q=(v-c)/vec2(x,y); return dot(q,q)<1.; }
void main(){ float R=a.z; if(uFlip>0.){ o=vec4(1.-smoothstep(.72,1.12,length(v)/R)); return; }
  if(a.y+v.y>b.x) discard; float s=b.z, l=in1(vec2(s*.28,-.4)*R,R*.28,R*.17)?4.:in1(vec2(s*.18,-.24)*R,R*.58,R*.4)?3.:in1(vec2(1.,0.),R*.92,R*.72)?2.:in1(vec2(0.,6.),R,R*.82)?1.:0.; if(l<.5) discard;
  o=vec4((a.w*5.+l)/255.,b.y*max(0.,1.-length((a.xy+v-vec2(b.w,b.x-14.))/vec2(105.,58.))),0.,1.); }`;

export interface Gpu { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; /** liegt im Freien: im Winter Schnee obendrauf */ snow?: boolean; /** Verschiebung x, y und Drehung cos, sin */ move?: [number, number, number, number]; /** 0 = weg, 1 = ganz da */ fade?: number }
export interface Cam { c: number; s: number; ox: number; oy: number; W: number; H: number }

export class Renderer {
  gl: WebGL2RenderingContext;
  private p1: WebGLProgram; private p2: WebGLProgram; private p3: WebGLProgram; private p4: WebGLProgram; private p5: WebGLProgram; private puffs: WebGLTexture; private cast: WebGLTexture; private mist: WebGLTexture; private pfb: WebGLFramebuffer; private cfb: WebGLFramebuffer; private sized = ''; private shade: WebGLTexture; private sfb: WebGLFramebuffer; private sunK = ''; private sunU: { M: number[]; O: V3; S: V3 } | null = null; private u = new Map<string, WebGLUniformLocation | null>();
  private fbo: WebGLFramebuffer; private col: WebGLTexture; private dep: WebGLTexture; private tiles: WebGLTexture; private floors: WebGLTexture; private light: WebGLTexture; private atlas: WebGLTexture; private cloud: WebGLTexture;
  private dyn: Gpu; private halo: Gpu; private empty: WebGLVertexArrayObject; private w = 0; private h = 0; private plot = [0, 0, 1, 1];
  draws = 0; tris = 0; winter = false;
  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    this.p1 = this.prog(VS, FS); this.p2 = this.prog(VS2, FS2); this.p3 = this.prog(VS3, FS3); this.p4 = this.prog(VS4, FS4); this.p5 = this.prog(VS5, FS5);
    const tex = () => gl.createTexture()!;
    this.col = tex(); this.dep = tex(); this.floors = tex(); this.light = tex(); this.atlas = tex(); this.tiles = tex(); this.cloud = tex(); this.fbo = gl.createFramebuffer()!; this.shade = tex(); this.sfb = gl.createFramebuffer()!; this.puffs = tex(); this.cast = tex(); this.mist = tex(); this.pfb = gl.createFramebuffer()!; this.cfb = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, this.shade); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADE, SHADE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); this.param(gl.TEXTURE_2D, gl.NEAREST, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shade, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_3D, this.mist); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 16, 0, gl.RED, gl.UNSIGNED_BYTE, mist()); this.param(gl.TEXTURE_3D, gl.LINEAR, gl.REPEAT); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT);
    this.target(this.cfb, this.cast, CAST, CAST, gl.LINEAR); this.target(this.pfb, this.puffs, 1, 1, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tiles); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, T, T, layerCount, 0, gl.RGBA, gl.UNSIGNED_BYTE, paintTiles()); this.param(gl.TEXTURE_2D_ARRAY, gl.NEAREST, gl.REPEAT);
    gl.bindTexture(gl.TEXTURE_2D, this.cloud); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, clouds()); this.param(gl.TEXTURE_2D, gl.NEAREST, gl.CLAMP_TO_EDGE);
    this.dyn = this.gpu(); this.halo = this.gpu(true); this.empty = gl.createVertexArray()!;
  }
  private param(t: number, f: number, w: number) { const g = this.gl; g.texParameteri(t, g.TEXTURE_MIN_FILTER, f); g.texParameteri(t, g.TEXTURE_MAG_FILTER, f); g.texParameteri(t, g.TEXTURE_WRAP_S, w); g.texParameteri(t, g.TEXTURE_WRAP_T, w); }
  private target(f: WebGLFramebuffer, t: WebGLTexture, w: number, h: number, filter: number) { const g = this.gl; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RG8, w, h, 0, g.RG, g.UNSIGNED_BYTE, null); this.param(g.TEXTURE_2D, filter, g.CLAMP_TO_EDGE); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.bindFramebuffer(g.FRAMEBUFFER, null); }
  /** Wolken und ihre Schatten in eigene kleine Bilder zeichnen */
  private overcast(cam: Cam, s: Space, shadows: boolean) {
    const g = this.gl, key = cam.W + 'x' + cam.H, L = (k: string) => this.loc(this.p5, k); if (key !== this.sized) { this.sized = key; this.target(this.pfb, this.puffs, cam.W, cam.H, g.NEAREST); }
    g.useProgram(this.p5); g.bindVertexArray(this.halo.vao); g.bindBuffer(g.ARRAY_BUFFER, this.halo.buf); g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendEquation(g.MAX); g.blendFunc(g.ONE, g.ONE); g.clearColor(0, 0, 0, 0);
    const pass = (f: WebGLFramebuffer, w: number, h: number, d: number[], flip: number, to: [number, number, number, number]) => { g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT); const n = d.length / 8; if (!n) return; const v = new Float32Array(n * 48); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) for (let j = 0; j < 8; j++) v[(i * 6 + k) * 8 + j] = d[i * 8 + j]; g.uniform1f(L('uFlip'), flip); g.uniform4f(L('uTo'), ...to); g.bufferData(g.ARRAY_BUFFER, v, g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, n * 6); this.draws++; };
    pass(this.pfb, cam.W, cam.H, s.sight, 0, [0, 0, cam.W, cam.H]); if (shadows) pass(this.cfb, CAST, CAST, s.shade, 1, [s.box[0] - RIM, s.box[1] - RIM, s.box[2] + 2 * RIM, s.box[3] + 2 * RIM]);
    g.blendEquation(g.FUNC_ADD); g.disable(g.BLEND); g.bindVertexArray(null); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  private prog(v: string, f: string) {
    const g = this.gl, p = g.createProgram()!;
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h) ?? 'Shader'); g.attachShader(p, h); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p) ?? 'Programm');
    return p;
  }
  private loc(p: WebGLProgram, k: string) { const key = (p === this.p1 ? '1' : p === this.p2 ? '2' : p === this.p4 ? '4' : p === this.p5 ? '5' : '3') + k; if (!this.u.has(key)) this.u.set(key, this.gl.getUniformLocation(p, k)); return this.u.get(key)!; }
  private gpu(halo = false): Gpu {
    const g = this.gl, vao = g.createVertexArray()!, buf = g.createBuffer()!; g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, buf);
    let o = 0; const s = (halo ? 8 : STRIDE) * 4;
    (halo ? [4, 4] : [3, 3, 2, 4, 3]).forEach((n, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, s, o); o += n * 4; });
    g.bindVertexArray(null); return { vao, buf, n: 0 };
  }
  upload(m: Mesh): Gpu { const r = this.gpu(), g = this.gl; g.bindBuffer(g.ARRAY_BUFFER, r.buf); g.bufferData(g.ARRAY_BUFFER, m.data.subarray(0, m.n * STRIDE), g.STATIC_DRAW); r.n = m.n; return r; }
  free(r: Gpu) { this.gl.deleteBuffer(r.buf); this.gl.deleteVertexArray(r.vao); }
  setHouse(plot: number[], f: { W: number; H: number; n: number; data: Uint8Array }, l: { nx: number; ny: number; n: number; data: Uint8Array }) {
    const g = this.gl; this.plot = plot;
    g.bindTexture(g.TEXTURE_2D_ARRAY, this.floors); g.texImage3D(g.TEXTURE_2D_ARRAY, 0, g.RGBA8, f.W, f.H, f.n, 0, g.RGBA, g.UNSIGNED_BYTE, f.data); this.param(g.TEXTURE_2D_ARRAY, g.NEAREST, g.CLAMP_TO_EDGE);
    this.setLight(l);
  }
  setLight(l: { nx: number; ny: number; n: number; data: Uint8Array }) {
    const g = this.gl; g.bindTexture(g.TEXTURE_2D_ARRAY, this.light); g.texImage3D(g.TEXTURE_2D_ARRAY, 0, g.RGBA8, l.nx, l.ny, l.n, 0, g.RGBA, g.UNSIGNED_BYTE, l.data); this.param(g.TEXTURE_2D_ARRAY, g.LINEAR, g.CLAMP_TO_EDGE);
  }
  setAtlas(a: Atlas) { const g = this.gl; g.bindTexture(g.TEXTURE_2D, this.atlas); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, ATLAS, ATLAS, 0, g.RGBA, g.UNSIGNED_BYTE, a.data().data); this.param(g.TEXTURE_2D, g.NEAREST, g.CLAMP_TO_EDGE); a.dirty = false; }
  private size(w: number, h: number) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; const g = this.gl;
    this.canvas.width = w; this.canvas.height = h;
    g.bindTexture(g.TEXTURE_2D, this.col); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); this.param(g.TEXTURE_2D, g.NEAREST, g.CLAMP_TO_EDGE);
    g.bindTexture(g.TEXTURE_2D, this.dep); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, w, h, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null); this.param(g.TEXTURE_2D, g.NEAREST, g.CLAMP_TO_EDGE);
    g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.col, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.dep, 0);
  }
  /** Schatten neu messen, nur wenn sich Sonne, Haus oder Auto bewegt haben. d = Richtung zur Sonne, box = Grundstück und größte Höhe */
  measure(key: string, d: V3, box: [number, number, number, number, number], list: Gpu[]) {
    if (key === this.sunK) return; this.sunK = key; const g = this.gl, l = Math.hypot(d[0], d[1]) || 1, u: V3 = [-d[1] / l, d[0] / l, 0], v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], ax = [u, v, d];
    const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9]; for (let i = 0; i < 8; i++) { const p = [i & 1 ? box[0] + box[2] : box[0], i & 2 ? box[1] + box[3] : box[1], i & 4 ? box[4] : -0.2]; ax.forEach((a, k) => { const q = a[0] * p[0] + a[1] * p[1] + a[2] * p[2]; lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }); }
    this.sunU = { M: [u[0], v[0], d[0], u[1], v[1], d[1], u[2], v[2], d[2]], O: lo, S: lo.map((a, k) => 1 / (hi[k] - a)) as V3 };
    g.bindFramebuffer(g.FRAMEBUFFER, this.sfb); g.viewport(0, 0, SHADE, SHADE); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.BLEND); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(this.p4);
    const L = (k: string) => this.loc(this.p4, k); g.uniformMatrix3fv(L('uSunM'), false, this.sunU.M); g.uniform3f(L('uSunO'), ...this.sunU.O); g.uniform3f(L('uSunS'), ...this.sunU.S); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D_ARRAY, this.floors); g.uniform1i(L('uFloors'), 1); g.uniform1f(L('uGlass'), layer('window'));
    for (const r of list) if (r.n) { g.uniform4f(L('uMove'), ...(r.move ?? [0, 0, 1, 0] as [number, number, number, number])); g.bindVertexArray(r.vao); g.drawArrays(g.TRIANGLES, 0, r.n); } g.bindVertexArray(null); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  private glow(cam: Cam, halos: number[], power: number, tint: boolean) {
    const g = this.gl, n = halos.length / 8; if (!n) return; g.useProgram(this.p3); const H = (k: string) => this.loc(this.p3, k); g.enable(g.BLEND); g.blendFunc(tint ? g.ONE : g.ONE_MINUS_DST_COLOR, tint ? g.ONE_MINUS_SRC_ALPHA : g.ONE);
    const d = new Float32Array(n * 48); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { d.set(halos.slice(i * 8, i * 8 + 8), (i * 6 + k) * 8); d[(i * 6 + k) * 8 + 7] *= power; }
    g.uniform2f(H('uCS'), cam.c, cam.s); g.uniform2f(H('uOff'), cam.ox, cam.oy); g.uniform2f(H('uRes'), cam.W, cam.H); g.uniform1i(H('uDep'), 1);
    g.bindVertexArray(this.halo.vao); g.bindBuffer(g.ARRAY_BUFFER, this.halo.buf); g.bufferData(g.ARRAY_BUFFER, d, g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, d.length / 8); this.draws++;
  }
  render(cam: Cam, list: Gpu[], dyn: Mesh, ghost: Mesh, soft: { mesh: Mesh; fade: number }[], halos: number[], night: number, time: number, flash: number[], air: { cloud: number; wet: number; fall: number; fog: number; bolt: number; drift: number; grey: number; moon: number; orion: boolean; meteor: number[]; /** Richtung zur Sonne und Stärke, Farbe des Sonnenlichts */ sun: [number, number, number, number]; warm: V3; /** wie sehr sich Bäume biegen */ blow: number; /** räumliches Wetter, sonst flach */ space?: Space }, spot?: { net: Gpu; pulse: number; arrow: Mesh }, /** Tonnen vor der Abholung: leuchten auf, aber nicht durch Wände */ due?: { net: Gpu; pulse: number }) {
    const g = this.gl, p = this.p1; this.size(cam.W, cam.H); this.draws = 0; this.tris = 0;
    g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.viewport(0, 0, cam.W, cam.H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthFunc(g.LEQUAL);
    g.useProgram(p);
    const L = (k: string) => this.loc(p, k);
    g.uniform2f(L('uCS'), cam.c, cam.s); g.uniform2f(L('uOff'), cam.ox, cam.oy); g.uniform2f(L('uRes'), cam.W, cam.H); g.uniform4f(L('uPlot'), this.plot[0], this.plot[1], this.plot[2], this.plot[3]); g.uniform1f(L('uTime'), time % 1000); g.uniform1f(L('uNight'), night); g.uniform1f(L('uFan'), layer('fan0')); g.uniform1f(L('uGhost'), 0); g.uniform1f(L('uBlow'), air.blow); g.uniform1f(L('uMark'), -1); g.uniform1f(L('uGrey'), air.grey); g.uniform1f(L('uWet'), air.wet); g.uniform1f(L('uSnow'), 0); g.uniform1f(L('uSolar'), layer('solar')); g.uniform1f(L('uPaint'), layer('paint'));
    ['uTiles', 'uFloors', 'uLight', 'uAtlas'].forEach((k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(i < 3 ? g.TEXTURE_2D_ARRAY : g.TEXTURE_2D, [this.tiles, this.floors, this.light, this.atlas][i]); g.uniform1i(L(k), i); });
    g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.shade); g.uniform1i(L('uShade'), 4); g.uniform4f(L('uSun'), air.sun[0], air.sun[1], air.sun[2], this.sunU ? air.sun[3] : 0); g.uniform3f(L('uWarm'), ...air.warm); if (this.sunU) { g.uniformMatrix3fv(L('uSunM'), false, this.sunU.M); g.uniform3f(L('uSunO'), ...this.sunU.O); g.uniform3f(L('uSunS'), ...this.sunU.S); }
    g.uniform1f(L('uFade'), 1); g.uniform4f(L('uMove'), 0, 0, 1, 0);
    const draw = (r: Gpu) => { if (!r.n) return; g.bindVertexArray(r.vao); g.drawArrays(g.TRIANGLES, 0, r.n); this.draws++; this.tris += r.n / 3; };
    let snow = false; const drift = (on: boolean) => { if (on !== snow) { snow = on; g.uniform1f(L('uSnow'), +on); } };
    for (const r of list) {
      if (r.fade !== undefined && r.fade <= 0.02) continue; drift(!!r.snow && this.winter); if (r.move) g.uniform4f(L('uMove'), ...r.move); if (r.fade !== undefined) g.uniform1f(L('uFade'), r.fade); draw(r);
      if (r.move) g.uniform4f(L('uMove'), 0, 0, 1, 0); if (r.fade !== undefined) g.uniform1f(L('uFade'), 1);
    } drift(false);
    const live = (m: Mesh) => { if (!m.n) return; g.bindBuffer(g.ARRAY_BUFFER, this.dyn.buf); g.bufferData(g.ARRAY_BUFFER, m.data.subarray(0, m.n * STRIDE), g.DYNAMIC_DRAW); this.dyn.n = m.n; draw(this.dyn); };
    live(dyn);
    for (const s of soft) if (s.mesh.n) { g.uniform1f(L('uFade'), s.fade); live(s.mesh); } if (soft.length) g.uniform1f(L('uFade'), 1);
    if (due?.net.n) { g.uniform1f(L('uMark'), 2 + due.pulse); draw(due.net); g.uniform1f(L('uMark'), -1); }
    let spotted: Mesh | null = null;
    if (spot?.net.n) { // gewähltes Ding: pulsiert, und scheint gerastert durch, wo es verdeckt ist
      g.uniform1f(L('uMark'), spot.pulse); g.uniform1f(L('uGhost'), 1); g.depthFunc(g.GREATER); g.depthMask(false); draw(spot.net); g.depthMask(true); g.depthFunc(g.LEQUAL); g.uniform1f(L('uGhost'), 0); draw(spot.net); g.uniform1f(L('uMark'), -1);
      spotted = spot.arrow;
    }
    // Figur scheint gerastert durch, wo sie verdeckt ist
    if (ghost.n) { g.uniform1f(L('uGhost'), 1); g.depthFunc(g.GREATER); g.depthMask(false); live(ghost); g.depthMask(true); g.depthFunc(g.LEQUAL); g.uniform1f(L('uGhost'), 0); live(ghost); }
    if (spotted) { g.depthFunc(g.ALWAYS); live(spotted); g.depthFunc(g.LEQUAL); }
    if (air.space) this.overcast(cam, air.space, air.sun[3] > 0.02);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, cam.W, cam.H); g.disable(g.DEPTH_TEST); g.useProgram(this.p2); g.bindVertexArray(this.empty);
    const Q = (k: string) => this.loc(this.p2, k);
    ['uCol', 'uDep', 'uCloud'].forEach((k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, [this.col, this.dep, this.cloud][i]); g.uniform1i(Q(k), i); });
    g.uniform2f(Q('uRes'), cam.W, cam.H); g.uniform2f(Q('uShift'), Math.round(-cam.ox), Math.round(-cam.oy)); g.uniform1f(Q('uTime'), time % 9000); g.uniform2f(Q('uMoon'), air.moon, +air.orion); g.uniform4f(Q('uMeteor'), air.meteor[0], air.meteor[1], air.meteor[2], air.meteor[3]); g.uniform1f(Q('uNight'), night); g.uniform1f(Q('uDrift'), air.drift % 90000); g.uniform4f(Q('uWx'), air.cloud, air.fall, air.space ? air.space.veil : air.fog, air.bolt);
    const sp = air.space; g.uniform1f(Q('uVol'), sp ? 1 : 0); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.puffs); g.uniform1i(Q('uPuffs'), 3); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, this.cast); g.uniform1i(Q('uCast'), 5); g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_3D, this.mist); g.uniform1i(Q('uMist'), 6);
    if (sp) { g.uniform1f(Q('uDense'), sp.dense); g.uniform4f(Q('uEye'), cam.c, cam.s, cam.ox, cam.oy); g.uniform4f(Q('uBox'), ...sp.box); g.uniform3f(Q('uHigh'), sp.high[0], sp.high[1], sp.sight.length ? air.sun[3] : 0); }
    g.drawArrays(g.TRIANGLES, 0, 3); this.draws++;
    // Lampen hellen nur im Dunkeln auf. Die Warnleuchte färbt auch am Tag, selbst hellen Schnee.
    if (night > 0.05) this.glow(cam, halos, night, false); this.glow(cam, flash, 1, true);
    g.bindVertexArray(null);
  }
}
/** Wolken wie im 2D-Himmel (Form aus src/scene/sky.ts), auf einer Bahn, die sich waagerecht wiederholt */
function clouds() {
  const c = document.createElement('canvas'); c.width = 900; c.height = 700; const x = c.getContext('2d')!; setG(x);
  [[20, 40, 1.1], [330, 10, 0.7], [560, 90, 1.3], [120, 430, 0.9], [470, 540, 1.2], [700, 380, 0.7]].forEach(([ox, oy, s], n) => {
    const puffs = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [ox + (30 + u * 180 + (rnd(i, n) - 0.5) * 20) * s, oy + (66 - Math.sin(u * 3.14) * (16 + rnd(i, n + 1) * 26)) * s, (12 + Math.sin(u * 3.14) * 14 + rnd(i, n + 2) * 9) * s]; });
    const b = '#e2effc';
    for (const [px, py, r] of puffs) disc(px, py + 6, r, '#a9d2f0', r * 0.82);
    for (const [px, py, r] of puffs) disc(px + 1, py, r * 0.92, b, r * 0.72);
    for (const [px, py, r] of puffs) disc(px + r * 0.18, py - r * 0.24, r * 0.58, sh(b, 1.06), r * 0.4);
    for (const [px, py, r] of puffs) disc(px + r * 0.28, py - r * 0.4, r * 0.28, '#ffffff', r * 0.17);
    x.clearRect(ox - 10, oy + 78 * s, 260 * s, 40 * s);
  });
  return c;
}
