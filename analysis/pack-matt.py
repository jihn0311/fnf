from pathlib import Path
import json
root=Path(__file__).resolve().parents[1];out=root/'assets/extra-mods/matt'
r=Path("C:/Users/kht80/Desktop/fnf matt/Wii Funkin' - VS Matt/mods")
art,songs=json.loads((out/'cache.tmp').read_text(encoding='utf8'))
art['sprites']={}
for sid,s in list(songs.items()):
 stage=s['stage'];p=out/(stage+'.webp');assert p.exists()
 art['sprites']['matt/stage/'+stage]={'src':p.relative_to(root).as_posix()}
 n=sid[5:]
 for k in [6,7,9]:
  p=r/'data'/n/(n+'-'+str(k)+'k.json')
  if not p.exists():continue
  d=json.loads(p.read_text(encoding='utf-8-sig'))['song'];assert d['keyCount']==k
  chart={'nova':[],'echo':[]}
  for sec in d['notes']:
   for x in sec['sectionNotes']:
    t=x[0]/1000
    if x[1]<0 or t<0 or t>=s['duration']:continue
    chart['echo' if bool(sec['mustHitSection'])^(x[1]>=k) else 'nova'].append([t,int(x[1])%k,min(s['duration']-t,max(0,x[2]/1000))])
  for rows in chart.values():rows.sort()
  s['mattOption']=k
  songs[sid+'-'+str(k)+'k']=dict(s,title=s['title']+' · '+str(k)+'K',mattKeys=k,charts={'hard':chart},difficultyLabels={'hard':str(k)+'K'},sourceCharts={'hard':p.name},description='VS Matt · '+str(k)+'K')
dump=lambda x:json.dumps(x,separators=(',',':'))
js=(root/'fnf-mod.js').read_text(encoding='utf8').split('for(const track of Object.values(tracks))')[1].replace('time:t/1000','time:t').replace('Math.max(0,l/1000)','l')
(root/'matt-mod.js').write_text('(()=>{const tracks='+dump(songs)+',art='+dump(art)+';\nfor(const track of Object.values(tracks))'+js,encoding='utf8')
p=root/'mod-assets.json';p.write_text(json.dumps(list(dict.fromkeys(json.loads(p.read_text())+['matt-mod.js','assets/mod-icons/matt.webp']+[f.relative_to(root).as_posix() for f in sorted(out.rglob('*')) if f.suffix in ['.ogg','.webp']])),indent=2)+'\n',encoding='utf8')
print(len(songs))
