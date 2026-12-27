# Testhaus mit Dachverlängerung auf Stützen, aus der KI-Probe mit der Handskizze abgeleitet
import json,sys
h=json.load(open('beispiele/ki-probe-skizze.json')); h['name']='Testhaus Veranda'; h['plot'][1]-=2; h['plot'][3]+=2
r=h['roofs'][0]; r['pitch']=38; r['porch']={"side":"top","depth":2.8,"height":2.1,"posts":4}
o=h['outside']; o.setdefault('areas',[]).append({"type":"terrace","outline":[[-.18,-2.98],[10.82,-2.98],[10.82,-.18],[-.18,-.18]]})
o.setdefault('items',[]).append({"id":"verandabank","type":"bench","at":[2.7,-.5],"facing":"top"}); json.dump(h,open('beispiele/testhaus-veranda.json','w'),ensure_ascii=False,indent=1)
