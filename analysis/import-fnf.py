from pathlib import Path
import json,xml.etree.ElementTree as ET, tempfile,shutil
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[1]
h=root/'analysis/import-extra-mods.py';ns={'__file__':str(h)}
exec(h.read_text(encoding='utf-8-sig').split('for pack,folder in')[0],ns)
r=next(Path('C:/Users/kht80/Desktop/fnf').glob('fnf * c/assets/data/songs/bopeebo/bopeebo-metadata.json')).parents[3]
test=r.parents[1]/'FNFTest/assets';out=root/'assets/extra-mods/fnf';out.mkdir(exist_ok=True,parents=True)
art=ns['ART'];songs={};read=ns['read']
order='tutorial bopeebo fresh dadbattle spookeez south monster pico philly-nice blammed satin-panties high milf cocoa eggnog winter-horrorland senpai roses thorns ugh guns stress darnell lit-up 2hot blazin'.split()
for suffix in ('','-erect','-pico'):
 for i,n in enumerate(order):
  f=r/'data/songs'/n/(n+'-chart'+suffix+'.json')
  if not f.exists():continue
  a=r/'songs'/n;meta=read(f.with_name(n+'-metadata'+suffix+'.json'));data=read(f);pd=meta['playData'];c=pd['characters'];sid='fnf-'+n+suffix
  inst=a/('Inst'+suffix+'.ogg');length=ns['duration'](inst);bpm=meta['timeChanges'][0]['bpm']
  def copy(p):return ns['copy'](p,'fnf/'+n)
  stems=[]
  for role in ['player','opponent']:
   for v in c.get(role+'Vocals',[]):
    names=[v,v.split('-')[0]]
    p=next(a/('Voices-'+k+suffix+'.ogg') for k in names if (a/('Voices-'+k+suffix+'.ogg')).exists())
    stems.append(copy(p))
  assert len(set(stems))==len(stems),sid
  charts={}
  for diff,notes in data['notes'].items():
   if not notes:continue
   key={'erect':'normal','nightmare':'hard'}.get(diff,diff)
   chart={'echo':[],'nova':[]}
   for note in sorted(notes,key=lambda x:x['t']):
    t=note['t']/1000;d=note['d']
    if 0<=t<length and 0<=d<8:chart['echo' if d<4 else 'nova'].append([note['t'],d%4,min(note.get('l',0),length*1000-note['t'])])
   charts[key]=chart
  assert charts,sid
  stage=pd['stage'].replace('Erect','')
  def actor(v):
   if v.startswith('pico'):v='pico' if v!='pico-blazin' else v
   if v.startswith('darnell'):v='darnell'
   return 'fnf:'+v.replace('-dark','').replace('-bloody','')
  enemy=actor(c['opponent']);player=actor(c['player']);gf='garcello:gf' if i not in (0,21,22,23,24,25) and suffix!='-pico' else None
  art['scenes'][sid]=dict(opponent=enemy,player=player,spectator=gf,characters=list(filter(None,[enemy,player,gf])),spriteKeys=['fnf/'+stage])
  art['backgrounds'][sid]=[]
  group={'-erect':'Erect','-pico':'Pico Remix'}.get(suffix,'Tutorial' if not i else 'Week '+str((i+2)//3) if i<=21 else 'Weekend 1')
  songs[sid]=dict(title=group+' · '+meta['songName'],pack='fnf',sceneKey=sid,stage=stage,bpm=bpm,duration=length,beats=length*bpm/60,defaultDifficulty='hard' if 'hard' in charts else next(iter(charts)),genre=group,description=meta['artist']+' · '+('Normal = Erect / Hard = Nightmare' if suffix=='-erect' else group),charts=charts,sections=[dict(start=0,end=length,mode='duet')],events={k:[] for k in charts},originalSpeed=data['scrollSpeed'].get('hard',next(iter(data['scrollSpeed'].values()))),audioSrc=copy(inst),voiceSources=stems,sky=['#171b28','#302735'])
print(len(songs),flush=True)
for name in sorted({v[4:] for s in art['scenes'].values() for v in s['characters'] if v.startswith('fnf:')}):
 if name=='gf':
  continue
 if name in ['darnell','pico-blazin']:
  who=name.split('-')[0];base=r/'weekend1/images'/('fight'+who.title());anims=[dict(anim=k,name=v+' '+who) for k,v in zip(['idle','singLEFT','singDOWN','singUP','singRIGHT'],['fight idle','dodge','punch low','punch high','block'])]
 else:
  doc=ET.parse(test/'data/characters'/(name+'.xml')).getroot();base=test/'images/characters'/doc.get('sprite',name)
  anims=[dict(anim=x.get('name').replace('danceLeft','idle'),name=x.get('anim'),offsets=[float(x.get(k,0)) for k in ('x','y')]) for x in doc.findall('anim') if x.get('name') in ['idle','danceLeft','singLEFT','singDOWN','singUP','singRIGHT']]
  if name=='spirit':
   tmp=tempfile.TemporaryDirectory();b=Path(tmp.name)/name;shutil.copy(base.with_suffix('.png'),b.with_suffix('.png'));xml=ET.Element('TextureAtlas')
   for line in base.with_suffix('.txt').read_text().splitlines():
    if ' = ' in line:
     token,coords=line.split(' = ');ET.SubElement(xml,'SubTexture',name=token,**dict(zip(['x','y','width','height'],coords.split())))
   ET.ElementTree(xml).write(b.with_suffix('.xml'));base=b
 obj=ns['atlas'](base,'fnf/actors/'+name,dict(animations=anims),height=385)
 obj['renderScale']=(260 if name.startswith('bf') or name in ['pico','spooky','pico-blazin','darnell'] else 340)/obj['animations']['idle'][0]['fh']
 art['characters']['fnf:'+name]=obj
 print(name,list(obj['animations']),flush=True)
base=r.parent/'fnf garcello/SeoS/assets/shared/images/GF_assets'
base=test.parents[1]/'fnf garcello/SeoS/assets/shared/images/GF_assets'
gf=ns['atlas'](base,'fnf/actors/gf',dict(animations=[dict(anim=k,name=v) for k,v in zip(['idle','singLEFT','singDOWN','singUP','singRIGHT'],['GF Dancing Beat0','GF left note','GF Down Note','GF Up Note','GF Right Note'])]),height=300)
art['characters']['fnf:gf']=gf
for scene in art['scenes'].values():
 if scene['opponent']=='fnf:pico':scene['opponent']='fnf:pico-rival';scene['characters'][0]=scene['opponent']
art['characters']['fnf:pico-rival']=dict(art['characters']['fnf:pico'],flip=True)
layers={'mainStage':'default stageback stagefront','spookyMansion':'spooky halloween_bg','phillyTrain':'philly sky city win behindTrain street','limoRide':'limo limoSunset bgLimo limoDrive','mallXmas':'mall bgWalls bgEscalator christmasTree fgSnow','mallEvil':'mall evilBG evilTree evilSnow','school':'school weebSky weebSchool weebStreet','schoolEvil':'school animatedEvilSchool','tankmanBattlefield':'tank tankSky tankMountains tankBuildings tankRuins tankGround','phillyStreets':'phillyStreets phillySkybox phillySkyline phillyForegroundCity phillyHighway phillyForeground','phillyBlazin':'phillyBlazin skyBlur streetBlur'}
for stage,line in layers.items():
 folder,*names=line.split();canvas=Image.new('RGBA',(1120,530),'#211832')
 for name in names:
  path=(r/'weekend1/images' if folder.startswith('philly') and folder!='philly' else test/'images/stages')/folder/name
  im=Image.open(path.with_suffix('.png')).convert('RGBA')
  if path.with_suffix('.xml').exists():
   el=ET.parse(path.with_suffix('.xml')).getroot()[0];x,y,w,h=[int(el.get(k)) for k in ('x','y','width','height')];im=im.crop((x,y,x+w,y+h))
  top={'stagefront':345,'street':365,'behindTrain':320,'weebStreet':332,'limoDrive':344,'bgLimo':226,'fgSnow':370,'evilSnow':370,'streetBlur':305,'phillyForeground':315,'tankGround':292,'phillyHighway':259}.get(name,0)
  canvas.alpha_composite(im.resize((1120,530-top),Image.Resampling.LANCZOS),(0,top))
 dest=out/(stage+'.webp');canvas.convert('RGB').save(dest,quality=88);art['sprites']['fnf/'+stage]={'src':ns['web'](dest)}
assert all('fnf/'+s['stage'] in art['sprites'] for s in songs.values())
icon=root/'assets/mod-icons/fnf.webp'
f=art['characters']['fnf:bf']['animations']['idle'][0];im=Image.open(root/f['src']).crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']));im.thumbnail((180,180));im.save(icon,quality=92)
art['sprites']={k:v for k,v in art['sprites'].items() if '/actors/' not in k}
dump=lambda x:json.dumps(x,separators=(',',':'))
(root/'fnf-mod.js').write_text('(()=>{const tracks='+dump(songs)+',art='+dump(art)+""";
for(const track of Object.values(tracks)){
 for(const chart of Object.values(track.charts))for(const side of ['echo','nova']){
  const raw=chart[side];
  Object.defineProperty(chart,side,{enumerable:true,configurable:true,get(){
   const value=raw.map(([t,lane,l])=>({time:t/1000,lane,duration:Math.max(0,l/1000)}));
   Object.defineProperty(chart,side,{value,enumerable:true});return value;
  }});
 }
}
Object.assign(MOD_SONGS,tracks);
for(const key of ['characters','scenes','backgrounds'])Object.assign(MOD_ART[key],art[key]);
Object.assign(EXTRA_ART.sprites,art.sprites);
})();
""",encoding='utf8')
p=root/'mod-assets.json';p.write_text(json.dumps(list(dict.fromkeys(read(p)+['fnf-mod.js',ns['web'](icon)]+[ns['web'](f) for f in sorted(out.rglob('*')) if f.is_file()])),indent=2)+'\n',encoding='utf8')
