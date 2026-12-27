from pathlib import Path
import json,re,xml.etree.ElementTree as ET
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[1];r=Path("C:/Users/kht80/Desktop/fnf matt/Wii Funkin' - VS Matt/mods");out=root/'assets/extra-mods/matt'
def layer(path):
 b=r/'images'/path
 im=Image.open(b.with_suffix('.png')).convert('RGBA')
 if b.with_suffix('.xml').exists():
  f=ET.parse(b.with_suffix('.xml')).getroot()[0];x,y,w,h=[round(float(f.get(k))) for k in ('x','y','width','height')];im=im.crop((x,y,x+w,y+h))
 return im
for p in (r/'stages').glob('*.lua'):
 if p.stem in ['unknown','3hot','boxingnight','arena','mattvoid']:continue
 s=re.sub(r'--\[\[.*?\]\]|--[^\n]*','',p.read_text(errors='ignore'),flags=re.S)
 layers=re.findall(r"""make(?:Animated)?LuaSprite\s*\([^,]+,\s*["']([^"']+)""",s)
 names={'mansion':['gbg/Sky','gbg/Moon','gbg/Background','gbg/Stairs'],'corruptedring':['destiny/bg','destiny/roof','destiny/ring'],'eclipsewg':['eclipsewg_/spaceCombined'],'miisacre':['miisacre/Stage'],'motioncontrol':['motioncontrol/Corrupted_Mii','motioncontrol/Glitched Ring'],'unknownnew':['wiikz/unknownBG','wiikz/4','wiikz/5','wiikz/near'],'arenawg':['arenawg_/sky','arenawg_/ground'],'wiiu':['wiiu/wii_u_bg','wiiu/wii_u_platform'],'swapnote':['swapnote/Background','swapnote/Stage']}.get(p.stem,layers)
 canvas=Image.new('RGBA',(1120,530),'#201938');used=[]
 for path in dict.fromkeys(names):
  if not (r/'images'/(path+'.png')).exists() or re.search('impact|shadow|black|visualizer|overlay|lightpost|spotlight|flag|cloud|particle|sun[12]|moon|bolt|flash',path,re.I):continue
  im=layer(path)
  if im.width<im.height*.93 and used:continue
  top=max(0,530-round(1120*im.height/im.width)) if used else 0
  if path.endswith('crowd'):top=min(220,top)
  canvas.alpha_composite(im.resize((1120,530-top),Image.Resampling.LANCZOS),(0,top));used.append(path)
 print(p.stem,len(used))
 canvas.convert('RGB').save(out/(p.stem+'.webp'),quality=88)
im=Image.open(r/'images/icons/icon-matt.png');im.crop((0,0,im.height,im.height)).save(root/'assets/mod-icons/matt.webp',lossless=True)
