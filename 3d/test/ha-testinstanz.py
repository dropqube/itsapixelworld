# Schreibt cfg/configuration.yaml mit erfundenen Entitäten für ein Test-Home-Assistant (Benutzer test, Passwort test-1234 anlegen)
S={'pv':(4.2,'kW','power','PV'),'grid':(-1800,'W','power','Netz'),'battery':(-900,'W','power','Akku'),'soc':(73,'%','battery','Akkustand'),
'heatpump':(640,'W','power','Waermepumpe'),'dhw':(48.5,'°C','temperature','Warmwasser'),'fan':(38,'W','power','Lueftung'),'car_power':(0,'W','power','Auto Leistung'),'car_soc':(61,'%','battery','Auto Stand'),
'outside':(17.3,'°C','temperature','Aussen'),'wind':(5,'m/s','wind_speed','Wind'),'winddir':(225,'°',None,'Windrichtung'),'rain':(1.2,'mm',None,'Regen'),'living':(21.6,'°C','temperature','Wohnen'),'bed':(18.4,'°C','temperature','Schlafen'),
'flow':(33.5,'°C','temperature','Vorlauf'),'cop':(4.1,'',None,'Arbeitszahl'),'rest':(6.4,'kWh','energy','Prognose Rest'),'morgen':(12.5,'kWh','energy','Prognose morgen')}
y="homeassistant:\n  name: Test\n  time_zone: Europe/Berlin\n  unit_system: metric\nhttp:\n  server_port: 8123\n  server_host: 127.0.0.1\nfrontend:\napi:\nwebsocket_api:\nauth:\nsun:\nperson:\n"
y+="input_number:\n"+"".join(f"  {k}:\n    min: -20000\n    max: 20000\n    step: 0.1\n    initial: {v[0]}\n" for k,v in S.items())
y+="input_text:\n  washer:\n    initial: idle\ninput_boolean:\n  plug:\n    initial: false\n  avail:\n    initial: true\n"
y+="template:\n  - sensor:\n"
for k,(v,u,d,n) in S.items():
    y+=f"      - name: mock_{k}\n        unique_id: mock_{k}\n        unit_of_measurement: '{u}'\n"+(f"        device_class: {d}\n" if d else '')+f"        availability: \"{{{{ is_state('input_boolean.avail','on') }}}}\"\n        state: \"{{{{ states('input_number.{k}') }}}}\"\n"
y+="      - name: mock_washer\n        unique_id: mock_washer\n        state: \"{{ states('input_text.washer') }}\"\n  - binary_sensor:\n      - name: mock_plug\n        unique_id: mock_plug\n        device_class: plug\n        state: \"{{ states('input_boolean.plug') }}\"\n"
# Wetterwarnung wie vom DWD: Stufe über input_number.warnstufe, 0 = keine
y=y.replace("input_text:","  warnstufe:\n    min: 0\n    max: 4\n    initial: 0\ninput_text:",1)
y+="""  - sensor:
      - name: mock_dwd
        unique_id: mock_dwd
        state: "{{ states('input_number.warnstufe') | int }}"
        attributes:
          warning_count: "{{ 2 if states('input_number.warnstufe') | int > 0 else 0 }}"
          warning_1_level: "1"
          warning_1_headline: "Abgelaufene Testwarnung"
          warning_1_end: "{{ (now() - timedelta(hours=1)).isoformat() }}"
          warning_2_level: "{{ states('input_number.warnstufe') | int }}"
          warning_2_headline: "Erfundene Sturmwarnung"
          warning_2_end: "{{ (now() + timedelta(hours=5)).isoformat() }}"
  - weather:
      - name: mock_wetter
        unique_id: mock_wetter
        condition_template: "rainy"
        temperature_template: "17"
        humidity_template: "60"
recorder:
  commit_interval: 1
history:
calendar:
  - platform: mockcal
"""
import os
os.makedirs('cfg/custom_components/mockcal',exist_ok=True)
open('cfg/custom_components/mockcal/__init__.py','w').close()
open('cfg/custom_components/mockcal/manifest.json','w').write('{"domain":"mockcal","name":"Erfundener Muellkalender","version":"1.0.0","documentation":"https://example.invalid","codeowners":[],"iot_class":"calculated"}')
open('cfg/custom_components/mockcal/calendar.py','w').write("""from datetime import timedelta
from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.util import dt
PLAN = [("Gelber Sack (Testbezirk 1)", 1), ("Bioabfall (Testbezirk 1)", 4), ("Restabfall (Testbezirk 1)", 6), ("Kiste Bunt", 8), ("Bioabfall (Testbezirk 1)", 11)]
class Cal(CalendarEntity):
    _attr_name = "mock muell"
    _attr_unique_id = "mock_muell"
    def list(self):
        d = dt.now().date()
        return [CalendarEvent(start=d + timedelta(days=n), end=d + timedelta(days=n + 1), summary=s) for s, n in PLAN]
    @property
    def event(self):
        return self.list()[0]
    async def async_get_events(self, hass, start_date, end_date):
        return self.list()
async def async_setup_platform(hass, config, add, info=None):
    add([Cal()])
""")
open('cfg/configuration.yaml','w').write(y)
