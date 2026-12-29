# Erfundene Testhäuser: tiefe Traufe, Raum unter dem First, Raumspartreppe mit seitlichem Antritt, Veranda. Varianten: First senkrecht, Walmdach
import json,copy
def box(a,b,c,d): return [[a,b],[c,b],[c,d],[a,d]]
W=lambda i,a,b,t=.36: dict(id=i,**{'from':a,'to':b},thickness=t)
O=lambda i,t,w,o,**k: dict(id=i,type=t,wall=w,offset=o,**k)
F=lambda i,t,x,y,f='bottom',**k: dict(id=i,type=t,at=[x,y],facing=f,**k)
def outer(p): return [W(p+'-o',[0,0],[11,0]),W(p+'-r',[11,0],[11,9]),W(p+'-u',[0,9],[11,9]),W(p+'-l',[0,0],[0,9])]
eg=dict(id='eg',name='Erdgeschoss',elevation=0,height=2.5,rooms=[dict(id='wohnen',name='Wohnen',use='living',outline=box(0,0,11,5)),dict(id='diele',name='Diele',use='hall',outline=box(0,5,11,9))],
 walls=outer('eg')+[W('eg-m',[0,5],[11,5],.12)],openings=[O('haustuer','entrance','eg-u',7),O('eg-t','door','eg-m',8.6),O('eg-f1','window','eg-r',1.5,width=1.4),O('eg-f2','window','eg-l',6.2,width=1.2),O('terr','glass_door','eg-o',4,width=2)],
 furniture=[F('sofa','sofa',2,3.9,'top'),F('tisch','dining_table',7.5,1.8)])
og=dict(id='og',name='Obergeschoss',elevation=2.8,height=2.5,rooms=[dict(id='flur',name='Flur',use='hall',outline=box(0,3.6,11,9)),dict(id='schlafen',name='Schlafen',use='bedroom',outline=box(0,0,11,3.6))],
 walls=outer('og')+[W('og-m',[0,3.6],[11,3.6],.12),W('og-tw',[5.05,4.4],[5.05,5.6],.1)],openings=[O('og-t','door','og-m',9),O('og-f1','window','og-r',4,width=1.2),O('og-f2','window','og-l',1.6,width=1.2)],
 furniture=[F('bett','bed',3,1.9,'right'),F('regal','shelf',9.5,8.0,'top',height=1.2)])
dg=dict(id='dg',name='Spitzboden',elevation=5.6,height=2.3,rooms=[dict(id='loft',name='Loft',use='kids',outline=box(0,2.2,5,6.8))],
 walls=[W('dg-l',[0,2.2],[0,6.8]),W('dg-o',[0,2.2],[5,2.2],.1),W('dg-u',[0,6.8],[5,6.8],.1),W('dg-r',[5,2.2],[5,6.8],.12)],openings=[O('dg-f','window','dg-l',1.8,width=1,sill=.7,height=1)],
 furniture=[F('dg-bett','bed',1.3,3.6,'right'),F('dg-sitz','armchair',3.9,3.6,'left')])
h=dict(format='itsapixelworld-house',version=1,name='Testhaus Spitzboden',north=0,plot=[-5,-6,21,20],facade=dict(style='plain',color='#d8d2c4'),levels=[eg,og,dg],
 stairs=[{'id':'tr1','from':'eg','to':'og','path':[[1.4,8.2],[5.0,8.2]],'width':.9},{'id':'tr2','from':'og','to':'dg','type':'space_saving','path':[[4.7,5],[2.9,5]],'width':.7}],
 roofs=[dict(id='dach',type='gable',area=[-.18,-.18,11.36,9.36],ridge='x',pitch=46,eaves=3.4,color='#a8523c',solar=dict(side='bottom',columns=7,rows=3),porch=dict(side='top',depth=2.4,height=2.3,posts=4))],chimneys=[[8.5,4.2]],
 outside=dict(areas=[dict(type='terrace',floor='deck',outline=[[-.18,-2.6],[11.18,-2.6],[11.18,-.18],[-.18,-.18]])],items=[F('tonnen','bins',13,8,'right')]),
 values=[dict(id='v1',kind='temp',label='Loft',at='loft',example=20.8),dict(id='v2',kind='pv',label='PV',at='roof',example=3.4)],figure=dict(level='og',at=[8,6],kind='boy',hair='brown'))
def save(n,x): json.dump(x,open(f'beispiele/{n}.json','w'),ensure_ascii=False,indent=1)
save('testhaus-spitzboden',h)
def swap(x): # an der Diagonale spiegeln: First senkrecht
    x=copy.deepcopy(x); s=lambda p:[p[1],p[0]]; D=dict(top='left',left='top',bottom='right',right='bottom')
    for l in x['levels']:
        for r in l['rooms']: r['outline']=[s(p) for p in r['outline']]
        for w in l['walls']: w['from'],w['to']=s(w['from']),s(w['to'])
        for f in l['furniture']: f['at']=s(f['at']); f['facing']=D[f['facing']]
    for t in x['stairs']: t['path']=[s(p) for p in t['path']]
    for r in x['roofs']: a=r['area']; r['area']=[a[1],a[0],a[3],a[2]]; r['ridge']='y'; r['solar']['side']=D[r['solar']['side']]; r['porch']['side']=D[r['porch']['side']]
    p=x['plot']; x['plot']=[p[1],p[0],p[3],p[2]]; x['chimneys']=[s(p) for p in x['chimneys']]; o=x['outside']
    for a in o['areas']: a['outline']=[s(p) for p in a['outline']]
    for f in o['items']: f['at']=s(f['at']); f['facing']=D[f['facing']]
    x['figure']['at']=s(x['figure']['at']); return x
y=swap(h); y['name']='Testhaus Spitzboden, First senkrecht'; save('testhaus-spitzboden-first-y',y)
for n,b,hp in (('',h,1.3),('-first-y',y,None)): # Krüppelwalm: einmal mit Maß, einmal ohne
    k=copy.deepcopy(b); k['name']='Testhaus Krüppelwalm'+(', First senkrecht' if n else ''); r=k['roofs'][0]; r['type']='half_hip'
    if hp: r['hip']=hp
    k['levels'][2]['openings'][0].update(sill=.15,height=.75) # das Giebelfenster bleibt unter dem kleinen Walm
    save('testhaus-krueppelwalm'+n,k)
z=copy.deepcopy(h); z['name']='Testhaus Spitzboden, Walmdach'; r=z['roofs'][0]; r['type']='hip'; r['solar'].update(columns=4,rows=2); d=z['levels'][2]; mv=lambda p:[p[0]+3,p[1]]
d['rooms'][0]['outline']=[mv(p) for p in d['rooms'][0]['outline']]
for w in d['walls']: w['from'],w['to']=mv(w['from']),mv(w['to'])
for f in d['furniture']: f['at']=mv(f['at'])
d['openings']=[]; z['levels'][1]['openings']=z['levels'][1]['openings'][:1]; # unter der umlaufenden Traufe ist kein Platz für Fenster
d['walls'][0]['thickness']=.12; z['stairs'][1]['path']=[[7.7,5],[5.9,5]]; z['levels'][1]['walls'][-1].update({'from':[8.05,4.4],'to':[8.05,5.6]}); z['chimneys']=[]; save('testhaus-spitzboden-walmdach',z)
