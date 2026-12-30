'use strict';
const canvas = document.querySelector('#stage');
let ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const COLORS = ['#c24b99','#00ffff','#00f000','#f9393f'];
const KEYS = {ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3};
let playKeys=['d','f','j','k'],bindingLane=null;
try{const saved=JSON.parse(localStorage.getItem('fnf-play-keys-v1'));if(Array.isArray(saved)&&saved.length===4&&new Set(saved).size===4&&saved.every(k=>typeof k==='string'&&/^[a-z0-9]$/.test(k)))playKeys=saved;}catch{}
function inputKey(e){return /^Key[A-Z]$/.test(e.code||'')?e.code.slice(3).toLowerCase():/^Digit[0-9]$/.test(e.code||'')?e.code.slice(5):e.key.length===1?e.key.toLowerCase():e.key;}
function applyPlayKeys(){
 for(const key of Object.keys(KEYS))if(!key.startsWith('Arrow'))delete KEYS[key];
 playKeys.forEach((key,lane)=>{KEYS[key]=lane;});
}
applyPlayKeys();
function showPlayKeys(){
 playKeys.forEach((key,i)=>{
  const button=$('bind-'+i);if(button)button.textContent=['←','↓','↑','→'][i]+' '+(bindingLane===i?'키 입력…':key.toUpperCase());
  const cap=$('keycap-'+['d','f','j','k'][i])?.querySelector?.('kbd');if(cap)cap.textContent=key.toUpperCase();
  for(const touch of document.querySelectorAll('[data-lane="'+i+'"] kbd'))touch.textContent=key.toUpperCase();
 });
 if($('hint'))$('hint').textContent='방향키 또는 '+playKeys.map(k=>k.toUpperCase()).join(' · ');
}
function savePlayKeys(){applyPlayKeys();held.clear();refreshButtons();showPlayKeys();try{localStorage.setItem('fnf-play-keys-v1',JSON.stringify(playKeys));}catch{}}

const SONGS = {
  midnight:{title:'Midnight Circuit',bpm:120,beats:96,genre:'SYNTH POP',description:'네온빛 도시의 콜 앤 리스폰스',roots:[130.81,103.83,155.56,116.54],scale:[0,3,7,10],chord:[1,1.1892,1.4983],pattern:[0,1,2,3,2,1,0,2,3,1,2,0,1,3,2,1],parts:['nova','echo','nova','echo','duet','nova','echo','duet','nova','echo','duet'],voice:'triangle',sky:['#151c30','#253044']},
  sunrise:{title:'Peach Sunrise',bpm:100,beats:112,genre:'DREAM POP',description:'따뜻한 메이저 화음과 여유로운 그루브',roots:[130.81,174.61,146.83,196],scale:[0,4,7,11],chord:[1,1.2599,1.4983],pattern:[2,1,3,0,1,3,2,0,3,2,0,1,2,0,3,1],parts:['nova','echo','nova','echo','duet','duet','nova','echo','nova','echo','duet','nova','duet'],voice:'sine',sky:['#362238','#754950']},
  voltage:{title:'Voltage Rush',bpm:150,beats:128,genre:'CHIP ELECTRO',description:'빠른 아르페지오와 폭발하는 합주',roots:[164.81,130.81,196,146.83],scale:[0,7,10,12],chord:[1,1.1892,1.4983],pattern:[3,0,2,1,0,3,1,2,0,2,3,1,3,1,0,2],parts:['nova','echo','duet','nova','echo','duet','duet','nova','echo','duet','nova','echo','duet','duet','duet'],voice:'square',sky:['#20133b','#253a59']}
};
if(typeof IMPORTED_SONG!=='undefined')SONGS.self=IMPORTED_SONG;
if(typeof MOD_SONGS!=='undefined')Object.assign(SONGS,MOD_SONGS);
if(typeof MOD_SONGS!=='undefined')for(const [id,track] of Object.entries(MOD_SONGS)){
 if(track.pack==='impostor'&&typeof document.createElement==='function'){const original=document.createElement('option');original.value=id;original.textContent=track.title;$('song').appendChild(original);}
 const lowId=id+'-low';SONGS[lowId]={...track,baseSongId:id,lowSpec:true,title:track.title+' [저사양]',description:track.description+' · 특수효과 없는 저사양 버전'};
 if(track.pack==='dustin')track.description='일반 모드 · 원본 컷신·무대 연출·특수노트·전용 기믹 복원';
 if(typeof document.createElement==='function'){const option=document.createElement('option');option.value=lowId;option.textContent=SONGS[lowId].title;$('song').appendChild(option);}
}
let songId='midnight',song=SONGS[songId],BPM=song.bpm,BEAT=60/BPM,DURATION=song.duration||song.beats*BEAT;
const LEAD=2.2;
const countdownImages=typeof Image==='undefined'?[]:['ready','set','go'].map(name=>{const im=new Image();im.src='assets/countdown/'+name+'.png';return im;});
let countdownBuffers=[];
async function prepareCountdown(){if(!countdownBuffers.length)countdownBuffers=await Promise.all([3,2,1,'Go'].map(async n=>{const r=await fetch('assets/countdown/intro'+n+'.ogg');if(!r.ok)throw Error('카운트다운 로드 실패');return audio.decodeAudioData(await r.arrayBuffer());}));}
function countdownCue(t){const beat=t/BEAT;if(beat< -3||beat>=0)return null;const index=Math.floor(beat+3);return {index,visible:true,progress:beat+3-index};}
function drawCountdown(t){const cue=countdownCue(t);if(!cue||!cue.visible)return;const progress=cue.progress,ease=progress<.5?4*progress**3:1-(-2*progress+2)**3/2;ctx.save();ctx.globalAlpha=1-ease;ctx.translate(0,song.lowSpec?0:100*ease);const im=countdownImages[cue.index];if(im?.complete&&im.naturalWidth){const scale=Math.min(540/im.naturalWidth,240/im.naturalHeight);ctx.drawImage(im,560-im.naturalWidth*scale/2,265-im.naturalHeight*scale/2,im.naturalWidth*scale,im.naturalHeight*scale);}else label(['READY?','SET!?','GO!'][cue.index],560,280,65,['#ff9e00','#ffe45b','#00e516'][cue.index]);ctx.restore();}

function formatTime(seconds){const n=Math.max(0,Math.floor(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function selectSong(id){
  const selected=SONGS[id]?id:'midnight';song=SONGS[selected];songId=song.baseSongId||selected;BPM=song.bpm;for(const option of $('difficulty')?.options||[])option.textContent=song.difficultyLabels?.[option.value]||option.value.toUpperCase();BEAT=60/BPM;DURATION=song.duration||song.beats*BEAT;
  $('track-title').textContent=song.title;$('track-meta').textContent=(song.audioSrc?'약 ':'')+BPM+' BPM · '+song.genre+' · '+formatTime(DURATION);
  $('track-number').textContent=(song.audioSrc?'YOUR TRACK / ':'ORIGINAL TRACK / ')+String(Object.keys(SONGS).indexOf(songId)+1).padStart(2,'0');
  $('song-description').textContent=song.description;
}
let volumeLevel=1,volumeTimer;
let audio, master, muted = false, state = 'ready', startTime = 0, pausedTime = 0;
let notes = [], score = 0, combo = 0, maxCombo = 0, health = 50, earned = 0, judged = 0;
let songIndex = 0, feedback = '', feedbackAt = -10, feedbackColor = '#fff', sources = [];
let feedbackOffsetMs = null;
function timingOffsetText(ms){if(!Number.isFinite(ms))return '— ms';const rounded=Math.round(ms*10)/10;return (rounded>0?'+':rounded<0?'−':'')+Math.abs(rounded).toFixed(1)+' ms';}
let hits = {perfect:0,good:0,bad:0,miss:0}, flashes = [0,0,0,0], held = new Map();
let settings = {difficulty:'normal',scroll:'up',speed:2.5,rate:1}, resumeGraceUntil = -1;
let splashes = [], opponentNotes=[], voiceEvents=[], voiceIndex=0;
const actors={nova:{lane:-1,until:-1,miss:false},echo:{lane:-1,until:-1,miss:false}};

function playerSide(){return settings.playSide==='nova'?'nova':'echo';}
function autoSide(){return playerSide()==='echo'?'nova':'echo';}
function sectionAt(t){if(song.sections){const section=song.sections.find(s=>t>=s.start&&t<s.end);return section?section.mode:t<song.sections[0].start?'intro':'outro';}const beat=Math.round(t/BEAT*1e8)/1e8;return beat<8?'intro':beat>=song.beats-4?'outro':song.parts[Math.floor((beat-8)/8)];}
function sings(side,t){const part=sectionAt(t);return part===side||part==='duet';}
function laneX(lane,side='echo'){if(song.mattKeys)return (side==='nova'?270:850)+(lane-(song.mattKeys-1)/2)*490/song.mattKeys;if(song.pack==='silly'&&extraState?.middle&&side==='echo')return 425+lane*90;const swap=song.sceneKey==='dustin-broken-reality'?1:typeof tripleActive==='function'&&tripleActive()?tripleSwap():typeof extraSwap==='function'?extraSwap():0;return (side==='nova'?135+580*swap:715-580*swap)+lane*90;}
function singingEnd(side,t,hold,miss){
 if(miss)return t+hold;const chart=side===playerSide()?notes:opponentNotes;let lo=0,hi=chart.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(chart[mid].time<=t+.001)lo=mid+1;else hi=mid;}
 const beat=song.pack==='dustin'&&typeof dustinTempo==='function'?60/dustinTempo(t).bpm:BEAT;
 for(let i=lo;i<chart.length&&chart[i].time<=t+beat;i++){const n=chart[i];if(n.hurt||n.noAnimation)continue;return Math.max(t+hold,n.time+.015);}
 return t+hold;
}
function animateSinger(side,lane,t,duration=0,miss=false){
 lane=mattDirection(lane);const previous=actors[side],hold=(song.pack==='survent'?.36:song.pack==='impostor'?.2:.23)*(settings.rate||1);
 const same=!miss&&!previous.miss&&previous.lane===lane&&previous.until>t;
 actors[side]={lane,at:same?previous.at:t,until:singingEnd(side,t,Math.max(hold,duration),miss),sustainUntil:duration>0?t+duration:-1,miss};
}
// Each chart owns its cursor; replacing a chart automatically resets traversal.
const chartCursors=new WeakMap();
function chartStart(chart){let i=chartCursors.get(chart)||0;while(i<chart.length&&chart[i].done)i++;chartCursors.set(chart,i);return i;}
function updateOpponent(t){
  for(let i=chartStart(opponentNotes);i<opponentNotes.length;i++){const note=opponentNotes[i];
    if(note.time>t)break;
    if(note.done)continue;
    if(!note.started&&t>=note.time){note.started=true;if($('nightmare')?.checked&&!(typeof destructionInvulnerable==='function'&&destructionInvulnerable(t))){health-=Math.min(.9,Math.max(0,health-1));updateHud();}if(!note.noAnimation)animateSinger(autoSide(),note.lane,note.time,note.duration);actors[autoSide()].character=note.character||0;if(typeof extraNote==='function')extraNote(note,autoSide());}
    if(note.started&&t>=note.time+note.duration)note.done=true;
  }
}
function buildVoices(){
  if(song.audioSrc){voiceEvents=[];voiceIndex=0;return;}
  voiceEvents=[...notes.map(n=>({...n,side:playerSide()})),...opponentNotes.map(n=>({...n,side:autoSide()}))].sort((a,b)=>a.time-b.time);voiceIndex=0;
}
function scheduleVoices(){
  if(song.audioSrc)return;
  while(voiceIndex<voiceEvents.length&&voiceEvents[voiceIndex].time<time()+.15){
    const event=voiceEvents[voiceIndex++],at=startTime+event.time/(settings.rate||1);
    if(at<audio.currentTime-.02)continue;
    const root=song.roots[Math.floor(event.time/(BEAT*8))%song.roots.length];
    const frequency=root*Math.pow(2,song.scale[event.lane]/12)*(event.side==='echo'?2:1);
    const length=event.duration||.19,pan=event.side==='nova'?-.55:.55;
    tone(frequency,at,length,song.voice,song.voice==='square'?.04:.095,frequency*.985,pan);
    tone(frequency*2,at,length*.85,'sine',.025,undefined,pan);
  }
}
function timingResult(delta){
  const ms=Math.round(Math.abs(delta)*1e9)/1e6;
  // PBOT1 score curve with wider 60/110/180 ms judgment windows.
  // UI maps sick to PERFECT, and combines bad/shit under BAD.
  if(ms>180)return {kind:'miss',value:0,points:-100};
  const points=ms<5?500:Math.trunc(500*(1-1/(1+Math.exp(-.08*(ms-54.99))))+9);
  if(ms<=60)return {kind:'perfect',value:1,points};
  if(ms<=110)return {kind:'good',value:.75,points};
  return {kind:'bad',value:ms<=150?.4:.1,points};
}
function splash(lane){if(song.lowSpec)return;splashes.push({lane,at:time()});}

function createChart(difficulty = settings.difficulty, side = playerSide()){
  if(song.charts){const extra=typeof dustinFull==='function'&&dustinFull()?(dustinData()?.hazards[difficulty]?.[side]||[]):[];return [...song.charts[difficulty][side],...extra].sort((a,b)=>a.time-b.time).map(note=>({...note,...(typeof dustinFull==='function'&&dustinFull()?{dustinSkin:dustinSkinAt(note.time)}:{}),done:false,holding:false}));}
  const chart=[], blockedUntil=[-1,-1,-1,-1];
  const step=difficulty==='easy'?2:difficulty==='hard'?.5:1;
  for(let beat=8;beat<song.beats-4;beat+=step){
    if(!sings(side,beat*BEAT)||beat%16===15)continue;
    const lane=song.pattern[(Math.floor((beat-8)%8)+(beat%1?5:0))%16], at=beat*BEAT;
    if(at<=blockedUntil[lane]+.2)continue;
    // Sustains begin with the chord on each two-bar boundary.
    const duration=beat%8===0?3*BEAT:0;
    chart.push({time:at,lane,duration,done:false,holding:false});
    blockedUntil[lane]=at+duration;
  }
  return chart;
}
function setSettingsLocked(locked){if($('matt-count'))$('matt-count').disabled=locked||mobileMode;if($('mobile-mode'))$('mobile-mode').disabled=!!song.mattKeys&&locked;for(const id of ['song','performance-mode','difficulty','scroll','rate','practice','nightmare','play-side','bot-mode'])$(id).disabled=locked;for(const button of document.querySelectorAll?.('.mod-card, #change-mod')||[])button.disabled=locked;}
function mattBindings(k){return ({6:['s','d','f','j','k','l'],7:['s','d','f',' ','j','k','l'],9:['a','s','d','f',' ','j','k','l',';']})[k];}
function mattDirection(i){return song.mattKeys?({6:[0,2,3,0,1,3],7:[0,2,3,1,0,1,3],9:[0,1,2,3,2,0,1,2,3]})[song.mattKeys][i]:i;}
function readSettings(){
  const selected=$('song').value,track=SONGS[selected],count=$('matt-count');
  let choice=selected;
  if(count&&$('matt-choice')){
   const k=track?.mattOption;
   $('matt-choice').hidden=!k;
   if(count.dataset.track!==selected||mobileMode)count.value='4';
   count.dataset.track=selected;
   for(const o of count.options)o.hidden=o.disabled=+o.value!==4&&+o.value!==k;
   count.disabled=mobileMode;
   if(k&&+count.value===k)choice=(track.baseSongId||selected)+'-'+k+'k'+(track.lowSpec?'-low':'');
   $('matt-guide').textContent=mobileMode?'모바일은 4키 지원':(mattBindings(+count.value)||playKeys).map(key=>key===' '?'SPACE':key.toUpperCase()).join(' · ');
  }
  selectSong(choice);
  const available=song.charts?Object.keys(song.charts):['easy','normal','hard'];
  for(const option of ($('difficulty').options||[]))option.disabled=!available.includes(option.value);
  if(!available.includes($('difficulty').value))$('difficulty').value=song.defaultDifficulty||available[0];
  if(song.sectionsByDifficulty)song.sections=song.sectionsByDifficulty[$('difficulty').value];
  settings={playSide:$('play-side')?.value==='nova'?'nova':'echo',bot:!!$('bot-mode')?.checked,difficulty:$('difficulty').value,scroll:$('scroll').value,speed:Math.min(Number($('speed').max)||10,Math.max(.25,Number($('speed').value)||1)),rate:Math.min(16,Math.max(.5,Number($('rate').value)||1))};
  if(song.bpmByDifficulty){BPM=song.bpmByDifficulty[settings.difficulty];BEAT=60/BPM;}
  $('track-meta').textContent='원곡 '+BPM+' BPM (1×) · 현재 '+Number((BPM*settings.rate).toFixed(2))+' BPM ('+settings.rate+'×) · '+formatTime(DURATION/settings.rate);
  if(typeof syncModUI==='function')syncModUI();if($('qt-dodge'))$('qt-dodge').hidden=!song.qtDodge;
  $('speed-value').textContent=settings.speed.toFixed(2)+'×';
  const chart=createChart();
  if(typeof updateSongProgress==='function')updateSongProgress(state==='ready'||state==='loading'?0:time());
  $('chart-info').textContent=(settings.bot?'BOT · ':'')+(playerSide()==='nova'?'상대 파트 · ':'보프 파트 · ')+'내 노트 '+chart.length+'개 · 롱노트 '+chart.filter(n=>n.duration).length+'개 / '+BPM+' BPM';
}
function targetY(side=playerSide(),t=time()){return typeof dustinScrollLayout==='function'?dustinScrollLayout(side,t).y:settings.scroll==='down'?448:82;}
function noteY(at,t,side=playerSide()){const direction=typeof dustinScrollLayout==='function'?dustinScrollLayout(side,t).sign:settings.scroll==='down'?-1:1;return targetY(side,t)+direction*(at-t)/LEAD*430*settings.speed*(typeof dustinScrollFactor==='function'?dustinScrollFactor(t):1)*(typeof impostorScrollSpeed==='function'?impostorScrollSpeed(t):1);}
function laneHeld(lane){for(const value of held.values())if(value===lane)return true;return false;}
function refreshButtons(){for(const button of document.querySelectorAll('[data-lane]'))button.classList.toggle('active',laneHeld(Number(button.dataset.lane)));for(const key of ['d','f','j','k'])$('keycap-'+key)?.classList.toggle('active',laneHeld(['d','f','j','k'].indexOf(key)));}
const keyCountStorage='fnf-key-counts-v1';
let keyPressCounts=[0,0,0,0],keyCountSaveTimer=null;
try{const saved=JSON.parse(localStorage.getItem(keyCountStorage));if(Array.isArray(saved)&&saved.length===4)keyPressCounts=saved.map(n=>Number.isSafeInteger(n)&&n>=0?n:0);}catch{}
function showKeyPressCounts(){for(const [i,key] of ['d','f','j','k'].entries()){const node=$('count-'+key);if(node)node.textContent=String(keyPressCounts[i]);}}
function saveKeyPressCounts(){if(keyCountSaveTimer!==null){clearTimeout(keyCountSaveTimer);keyCountSaveTimer=null;}try{localStorage.setItem(keyCountStorage,JSON.stringify(keyPressCounts));}catch{}}
function queueKeyCountSave(){if(keyCountSaveTimer===null&&typeof setTimeout==='function')keyCountSaveTimer=setTimeout(saveKeyPressCounts,1000);}
showKeyPressCounts();window.addEventListener('pagehide',saveKeyPressCounts);
function inputDown(source,lane){
  if(settings.bot&&state==='playing')return;
  if(held.has(source))return;
  if(state==='playing'&&(source==='key:'+playKeys[lane]||source.startsWith('pointer:'))){keyPressCounts[lane]++;queueKeyCountSave();const node=$('count-'+['d','f','j','k'][lane]);if(node)node.textContent=String(keyPressCounts[lane]);}
  if(state==='playing')updateNotes(time());
  const wasHeld=laneHeld(lane);held.set(source,lane);refreshButtons();
  if(!wasHeld)press(lane);
}
// Sustain judgments use fixed real-time intervals, independent of frame rate.
function sustainTick(note,kind){
  judge({...note,done:false,holding:false},kind,kind==='miss'?0:note.headValue,kind==='miss'?0:Math.round((note.headPoints||0)/10));
}
function updateSustain(note,t){
  const end=note.time+note.duration,interval=.15*(settings.rate||1);
  while(note.nextTick<end&&note.nextTick<=t){
    if(note.nextTick>resumeGraceUntil||settings.bot||laneHeld(note.lane))sustainTick(note,(settings.bot||laneHeld(note.lane))?note.headKind:'miss');
    note.nextTick+=interval;
  }
  if(t>=end){note.done=true;note.holding=false;}
}
function inputUp(source){
  const lane=held.get(source);if(lane===undefined)return;
  if(state==='playing')updateNotes(time());
  held.delete(source);refreshButtons();
  if(state==='playing'&&!laneHeld(lane))for(const note of notes){
    if(note.holding&&!note.done&&note.lane===lane){sustainTick(note,'miss');note.nextTick=time()+.15*(settings.rate||1);}
  }
}
function updateHeldPose(t){
  const actor=actors[playerSide()];let note=null;
  for(let i=chartStart(notes);i<notes.length;i++){
    const n=notes[i];if(n.time>t+.18*(settings.rate||1))break;
    if(!n.noAnimation&&n.holding&&!n.done&&(settings.bot||laneHeld(n.lane))&&t<n.time+n.duration){note=n;if(n.lane===actor.lane)break;}
  }
  if(!note)return;
  if(actor.lane!==note.lane||actor.miss||actor.until<=t){animateSinger(playerSide(),note.lane,t,note.time+note.duration-t);if(typeof extraNote==='function')extraNote(note,playerSide());}
  else actor.until=Math.max(actor.until,note.time+note.duration);
}
function updateBot(t){
 for(let i=chartStart(notes);i<notes.length;i++){
  const note=notes[i];if(note.time>t)break;if(note.done||note.holding)continue;
  // Avoid traps; autoplay hits only playable notes, including simultaneous heads.
  if(note.hurt||(!song.pack&&note.type===3)){note.done=true;continue;}
  note.hitOffsetMs=0;flashes[note.lane]=t+.13;
  if(!note.noAnimation)animateSinger(playerSide(),note.lane,note.time,note.duration||0);
  if(typeof extraNote==='function')extraNote(note,playerSide());
  if(note.duration){note.holding=true;note.headKind='perfect';note.headValue=1;note.headPoints=500;note.nextTick=note.time+.15*(settings.rate||1);judge({...note,done:false},'perfect',1,500);}
  else judge(note,'perfect',1,500);
 }
}
function updateNotes(t){
  if(settings.bot)updateBot(t);
  for(let i=chartStart(notes);i<notes.length;i++){const note=notes[i];
    if(note.time>t)break;
    if(note.done)continue;
    if(note.holding)updateSustain(note,t);
    else if(timingResult((t-note.time)/(settings.rate||1)).kind==='miss'){
      if(note.heal){note.done=true;continue;}
      if(note.duration&&!note.hurt){note.holding=true;note.headKind='perfect';note.headValue=1;note.headPoints=500;note.nextTick=note.time+.18*(settings.rate||1);updateSustain(note,t);}
      else judge(note,'miss',0);
    }
  }
  updateHeldPose(t);
}
function time(){return state==='playing' ? (audio.currentTime-startTime)*(settings.rate||1) : pausedTime;}
function tone(freq,at,length,type,volume,slide,pan=0){
  const rate=settings.rate||1;length/=rate;freq*=rate;if(slide)slide*=rate;
  const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,at);
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,at+length);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+length);
  const panner=audio.createStereoPanner();panner.pan.value=pan;o.connect(g);g.connect(panner);panner.connect(master);o.start(at);o.stop(at+length+.02);sources.push(o);o.onended=()=>{o.disconnect();g.disconnect();panner.disconnect();sources=sources.filter(s=>s!==o);};
}
function scheduleMusic(){
  if(song.audioSrc)return;
  while(songIndex<song.beats*4 && songIndex*(BEAT/4)<time()+.15){
    const i=songIndex++,t=startTime+i*(BEAT/4)/(settings.rate||1);if(t<audio.currentTime-.02)continue;
    const beat=Math.floor(i/4),bar=Math.floor(beat/4),root=song.roots[Math.floor(bar/2)%song.roots.length];
    if(songId==='sunrise'?(i%16===0||i%16===10):i%4===0)tone(songId==='voltage'?155:130,t,.2,'sine',.3,42);
    if(i%8===4){tone(180,t,.09,'triangle',.13,65);tone(950,t,.055,'sawtooth',.035,300);}
    if(i%(songId==='voltage'?1:2)===0)tone(6400+(i%3)*500,t,.035,'square',.014,4100);
    if(i%(songId==='sunrise'?4:2)===0)tone(root/(songId==='voltage'&&i%8===6?1:2),t,BEAT*.38,'triangle',.16);
    if(i%16===0)for(const ratio of song.chord)tone(root*ratio,t,BEAT*3,'sine',.05);
    if(songId==='sunrise'&&i%4===2)tone(root*song.chord[Math.floor(i/4)%3]*2,t,BEAT*.7,'sine',.045);
    if(songId==='voltage'&&i%2===0)tone(root*Math.pow(2,[0,7,12,19,12,7,10,7][(i/2)%8]/12)*2,t,BEAT*.2,'square',.014);

  }
}
function stopSources(){if(typeof pauseDustinVideos==='function')pauseDustinVideos();if(typeof sillyVideos!=='undefined')for(const video of sillyVideos.values())video.pause();for(const source of [...sources]){try{source.stop();}catch{}}sources=[];}
let healthLayoutKey='';
function updateHealthDirection(){
 const novaLeft=laneX(0,'nova')<laneX(0,'echo'),playerLeft=playerSide()==='nova'?novaLeft:!novaLeft,key=[novaLeft,playerSide(),health].join(':');
 if(key===healthLayoutKey)return;healthLayoutKey=key;
 $('health').style.cssFloat=playerLeft?'left':'right';
 $('health').style.background=playerSide()==='nova'?'#ef79b6':'#8cf5d9';
 $('health-meter').style.background=playerSide()==='nova'?'#8cf5d9':'#ef79b6';
 $('health-icons').style.left=(playerLeft?health:100-health)+'%';
 $('health-icons').style.flexDirection=novaLeft?'row':'row-reverse';
 document.querySelector('.health-label').style.flexDirection=novaLeft?'row':'row-reverse';
}
function updateHud(){ $('score').textContent=(score<0?'-':'')+String(Math.abs(score)).padStart(6,'0');$('accuracy').textContent=judged?(earned/judged*100).toFixed(1)+'%':'—';$('health').style.width=health+'%';updateHealthDirection();$('health-meter').setAttribute('aria-valuenow',Math.round(health));$('health-number').textContent=Math.round(health)+'%';$('combo').textContent=combo;$('misses').textContent=hits.miss; }
const audioBuffers=new Map();
let pauseAfterLoad=false;
let pauseTransition=false;
function showPauseActions(visible){
  $('pause-actions').hidden=!visible;
  $('restart').disabled=!visible;
  $('stop-song').disabled=!visible;
}
async function restartSong(){
  if(state!=='paused'||pauseTransition)return;
  await start();
}
function stopSong(){
  if(state!=='paused'||pauseTransition)return;
  if(typeof extraReset==='function')extraReset();
  stopSources();state='ready';pausedTime=0;pauseAfterLoad=false;resumeGraceUntil=-1;
  notes=[];opponentNotes=[];voiceEvents=[];voiceIndex=0;songIndex=0;
  score=combo=maxCombo=earned=judged=0;health=50;hits={perfect:0,good:0,bad:0,miss:0};
  feedback='';feedbackOffsetMs=null;splashes=[];flashes=[-1,-1,-1,-1];held.clear();refreshButtons();
  actors.nova={lane:-1,until:-1,miss:false};actors.echo={lane:-1,until:-1,miss:false};
  showPauseActions(false);setSettingsLocked(false);updateHud();$('pause').disabled=true;
  $('overline').textContent='SELECT YOUR TRACK';$('title').textContent='곡을 멈췄어요.';
  $('description').textContent='다른 곡을 고르거나 같은 곡을 처음부터 시작하세요.';
  $('start').innerHTML='플레이 시작 <span>↗</span>';$('start').disabled=false;
  showPlayKeys();$('status').textContent='READY TO PLAY';
  $('overlay').classList.remove('hidden');$('song').focus?.();$('song').scrollIntoView?.({block:'center',behavior:'smooth'});
}
async function loadTrackAudio(track){
  if(audioBuffers.has(track.audioSrc))return audioBuffers.get(track.audioSrc);
  const load=(async()=>{
    let bytes;
    if(location.protocol==='file:'){
      if(!track.inlineSrc)throw Error('이 모드의 음원은 웹 주소로 실행해야 합니다. play.cmd를 실행한 뒤 http://127.0.0.1:5174/ 로 접속해 주세요.');
      if(typeof IMPORTED_AUDIO_BASE64==='undefined')await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src=track.inlineSrc;script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('음원 파일을 읽을 수 없습니다. assets 폴더를 확인해 주세요.'));};document.head.appendChild(script);
      });
      bytes=Uint8Array.from(atob(IMPORTED_AUDIO_BASE64),char=>char.charCodeAt(0)).buffer;
    }else{
      const response=await fetch(track.audioSrc);if(!response.ok)throw Error('음원을 불러오지 못했습니다. 새 게임 주소로 열어 주세요.');bytes=await response.arrayBuffer();
    }
    return audio.decodeAudioData(bytes);
  })();
  audioBuffers.set(track.audioSrc,load);
  try{return await load;}catch(error){audioBuffers.delete(track.audioSrc);throw error;}
}
function playTrackBuffer(buffer,when){
  const source=audio.createBufferSource();source.buffer=buffer;if(source.playbackRate)source.playbackRate.value=settings.rate||1;source.connect(master);sources.push(source);
  source.onended=()=>{source.disconnect();sources=sources.filter(item=>item!==source);};source.start(when);
}
async function start(){
  if(state==='loading')return;
  resetRenderBudget();
  showPauseActions(false);$('pause').disabled=true;stopSources();
  state='loading';pausedTime=0;pauseAfterLoad=false;readSettings();setSettingsLocked(true);$('start').disabled=true;$('start').textContent='음원 준비 중…';$('status').textContent='LOADING';
  try{
    if(!audio){audio=new AudioContext();master=audio.createGain();master.gain.value=muted?0:.65*volumeLevel;master.connect(audio.destination);}
    await audio.resume();
    // Release the previous song's decoded audio before loading the next stage.
    const voiceSources=song.voiceSources||(song.voiceSrc?[song.voiceSrc]:[]);
    for(const key of audioBuffers.keys())if(key!==song.audioSrc&&!voiceSources.includes(key))audioBuffers.delete(key);
    await prepareCountdown();
    if(typeof prepareMod==='function')await prepareMod();
    $('start').textContent='음원 준비 중…';
    const buffers=song.audioSrc?await Promise.all([loadTrackAudio(song),...voiceSources.map(audioSrc=>loadTrackAudio({audioSrc}))]):[];
    const buffer=buffers[0];
    if(buffer)DURATION=Math.max(...buffers.map(b=>b.duration));
    notes=createChart();opponentNotes=createChart(settings.difficulty,autoSide());buildVoices();actors.nova={lane:-1,until:-1,miss:false};actors.echo={lane:-1,until:-1,miss:false};score=combo=maxCombo=earned=judged=0;health=50;hits={perfect:0,good:0,bad:0,miss:0};songIndex=0;pausedTime=0;feedback='';feedbackOffsetMs=null;splashes=[];held.clear();refreshButtons();resumeGraceUntil=-1;flashes=[-1,-1,-1,-1];
    if(typeof playDustinStory==='function')await playDustinStory('intro');
    if(typeof playUndertaleIntro==='function')await playUndertaleIntro();
    startTime=audio.currentTime+5*BEAT/(settings.rate||1)+.05;for(const stem of buffers)playTrackBuffer(stem,startTime);
    countdownBuffers.forEach((sound,i)=>playTrackBuffer(sound,startTime-(4-i)*BEAT/(settings.rate||1)));
    state='playing';$('overlay').classList.add('hidden');$('pause').disabled=false;$('pause').innerHTML='일시정지 <kbd>ESC / Enter</kbd>';$('status').textContent='LIVE / '+song.title.toUpperCase();updateHud();
    if(pauseAfterLoad||document.hidden)await pause();
  }catch(error){
    stopSources();state='ready';setSettingsLocked(false);$('overlay').classList.remove('hidden');$('title').textContent='음원을 준비하지 못했어요.';$('description').textContent=error.message;$('status').textContent='LOAD FAILED';
  }finally{$('start').disabled=false;$('start').innerHTML=state==='paused'?'계속 플레이 <span>↗</span>':'플레이 시작 <span>↗</span>';}
}
function judge(note,kind,value,points=note.headPoints||0){
  if(note.done)return;if(typeof modJudge==='function'&&modJudge(note,kind))return;note.done=true;note.holding=false;judged++;earned+=value;hits[kind]++;feedback=kind.toUpperCase();feedbackOffsetMs=kind==='miss'?null:(note.hitOffsetMs??null);feedbackAt=time();
  if(kind==='miss'){score-=100;combo=0;if(!(typeof destructionInvulnerable==='function'&&destructionInvulnerable()))health=Math.max(0,health-3);feedbackColor='#f58bc6';}
  else{
    if(kind==='bad'){combo=0;if(!(typeof destructionInvulnerable==='function'&&destructionInvulnerable()))health=Math.max(0,health-1);}else{combo++;maxCombo=Math.max(combo,maxCombo);health=Math.min(100,health+1.4);}
    score+=points;feedbackColor=kind==='perfect'?'#8cf5d9':kind==='good'?'#82e6f5':'#ffd491';
    if(kind==='perfect'&&!note.duration)splash(note.lane);
  }
  if(typeof extraAfterJudge==='function')extraAfterJudge(kind);
  updateHud();
}
function findPlayableNote(t,predicate){
  const until=t+.180000001*(settings.rate||1);
  for(let i=chartStart(notes);i<notes.length;i++){const note=notes[i];if(note.time>until)break;if(predicate(note))return note;}
}
function press(lane){
  if(state!=='playing'||settings.bot)return;const t=time();flashes[lane]=t+.13;
  const continuing=findPlayableNote(t,n=>n.holding&&!n.done&&n.lane===lane&&t<n.time+n.duration);
  if(continuing){sustainTick(continuing,continuing.headKind);continuing.nextTick=t+.15*(settings.rate||1);if(!continuing.noAnimation)animateSinger(playerSide(),lane,t,continuing.time+continuing.duration-t);return;}
  const hittable=n=>!n.done&&!n.holding&&n.lane===lane&&(song.pack==='death'&&n.hurt?Math.abs((n.time-t)/(settings.rate||1))<=.045+1e-9:timingResult((n.time-t)/(settings.rate||1)).kind!=='miss');
  const note=(song.pack==='death'?findPlayableNote(t,n=>!n.hurt&&hittable(n)):null)||findPlayableNote(t,hittable);
  if(!note&&typeof undertaleMove==='function')undertaleMove(lane,t);
  if(note){
    if(note.hurt&&typeof extraHurt==='function'){extraHurt(note,'hit');return;}
    note.hitOffsetMs=(t-note.time)/(settings.rate||1)*1000;
    const {kind,value,points}=timingResult((note.time-t)/(settings.rate||1));if(!note.noAnimation)animateSinger(playerSide(),lane,t,Math.max(0,note.time+(note.duration||0)-t));if(typeof extraNote==='function')extraNote(note,playerSide());
    if(note.duration){note.holding=true;note.headKind=kind;note.headValue=value;note.headPoints=points;note.nextTick=Math.max(t,note.time)+.15*(settings.rate||1);judge({...note,done:false},kind,value,points);feedback=kind.toUpperCase();feedbackOffsetMs=note.hitOffsetMs;feedbackAt=t;feedbackColor=song.mattKeys?mattLaneArt[lane].color:COLORS[lane];if(kind==='perfect')splash(lane);if(kind==='bad')combo=0;}
    else judge(note,kind,value,points);
  }
}
async function pause(){
  if(pauseTransition||!['playing','paused'].includes(state))return;
  pauseTransition=true;
  try{
    if(state==='playing'){
      pausedTime=time();state='paused';await audio.suspend();
      $('title').textContent='잠깐, 숨 고르기.';$('overline').textContent='PAUSED';
      $('description').textContent='롱노트 중이었다면 재개 직후 같은 키를 다시 누르세요.';
      $('start').innerHTML='계속하기 <span>▶</span>';$('hint').textContent='ESC / Enter로 계속하기 · 재시작과 곡 멈추기는 점수를 초기화합니다.';
      showPauseActions(true);$('overlay').classList.remove('hidden');$('status').textContent='PAUSED';$('start').focus?.();
    }else{
      await audio.resume();
    resumeGraceUntil=pausedTime+.25*(settings.rate||1);state='playing';showPauseActions(false);
      $('overlay').classList.add('hidden');$('status').textContent='LIVE / '+song.title.toUpperCase();
    }
  }finally{pauseTransition=false;}
}
function finish(failed=false){
  if(typeof extraHealthVisibility==='function')extraHealthVisibility(false);
  showPauseActions(false);
  pausedTime=failed?time():DURATION;state='finished';stopSources();setSettingsLocked(false);held.clear();refreshButtons();$('pause').disabled=true;$('status').textContent=failed?'GAME OVER':'TRACK COMPLETE';
  const accuracy=judged?earned/judged*100:0,rank=accuracy>=95?'S':accuracy>=85?'A':accuracy>=70?'B':accuracy>=50?'C':'D';
  $('overline').textContent=failed?'GAME OVER / HEALTH EMPTY':(settings.bot?'BOT · 자동 플레이 / ':'')+(playerSide()==='nova'?'상대 파트 / ':'보프 파트 / ')+song.title+' / '+settings.difficulty.toUpperCase()+' / RANK '+rank;$('title').textContent=failed?'다시, 리듬을 잡아봐.':'너의 리듬, '+rank+' 랭크.';
  $('description').innerHTML=`점수 ${score.toLocaleString()} · 정확도 ${accuracy.toFixed(1)}%<br>최대 콤보 ${maxCombo} · 놓친 노트 ${hits.miss}<br>PERFECT ${hits.perfect} / GOOD ${hits.good} / BAD ${hits.bad} / MISS ${hits.miss}`;
  $('start').innerHTML='다시 플레이 <span>↗</span>';$('hint').textContent='다시 도전해서 최고 기록을 만들어 보세요.';$('overlay').classList.remove('hidden');
  window.dispatchEvent(new CustomEvent('fnf:finished',{detail:{failed,bot:settings.bot,score,accuracy:Number(Math.min(100,Math.max(0,accuracy)).toFixed(4)),max_combo:maxCombo,misses:hits.miss,mode:{song_id:song.lowSpec?songId+'-low':songId,difficulty:settings.difficulty,play_side:playerSide(),rate:settings.rate,practice:!!$('practice').checked,nightmare:!!$('nightmare').checked}}}));
  if(typeof extraFinish==='function')extraFinish(failed);
  if(!failed&&typeof playDustinStory==='function')void playDustinStory('outro');
}
const noteSkinImage=typeof Image!=='undefined'?new Image():null;
if(noteSkinImage)noteSkinImage.src='assets/note-skin.png';
function customNoteSkin(){return song.noteSkin&&modImages.get(song.noteSkin.src)?.complete?song.noteSkin:null;}
function skinReady(){return !!customNoteSkin()|| typeof NOTE_SKIN!=='undefined'&&noteSkinImage?.complete&&noteSkinImage.naturalWidth>0;}
const majinSkinImage=typeof Image!=='undefined'?new Image():null;
if(majinSkinImage)majinSkinImage.src='assets/majin-notes.png';
function endlessSkin(at,receptor=false){return songId==='sonic-endless'&&at>= (receptor?899:912)*60/155/4&&typeof MAJIN_SKIN!=='undefined'&&majinSkinImage?.complete&&majinSkinImage.naturalWidth>0;}
const endlessSpins=[272,276,336,340,400,404,464,468,528,532,592,596,656,660,720,724,784,788,848,852,912,916,976,980,1040,1044,1104,1108,1424,1428,1488,1492,1552,1556,1616,1620];
function endlessAngle(t){if(song.lowSpec||songId!=='sonic-endless')return 0;for(let i=endlessSpins.length-1;i>=0;i--){const age=(t-endlessSpins[i]*60/155/4)/(settings.rate||1);if(age>=0)return age<.2?Math.PI*2*(1-(1-age/.2)**5):0;}return 0;}
function stageArrow(x,y,lane,size,color,fill,t,at=t){
 const angle=endlessAngle(t)+(!fill&&typeof agotiNoteAngle==='function'?agotiNoteAngle(t):0),majin=endlessSkin(at,!fill);
 if(!angle){arrow(x,y,lane,size,color,fill,majin);return;}
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);arrow(0,0,lane,size,color,fill,majin);ctx.restore();
}
function skinFrame(frame,x,y,width,height,majin=false){
  ctx.drawImage(customNoteSkin()?modImages.get(song.noteSkin.src):majin?majinSkinImage:(song.pack==='silly'&&extraState?.blueNotes?sillyNoteAtlas():noteSkinImage),frame.x,frame.y,frame.width,frame.height,x,y,width,height);
}
function skinArrow(x,y,lane,size,fill,color,majin=false){
  if(!skinReady())return false;
  const skin=(customNoteSkin()?.frames||(majin?MAJIN_SKIN:NOTE_SKIN))[lane],lit=!fill&&color===COLORS[lane];
  const frame=skin[fill?'note':lit?'confirm':'idle'];
  const base=skin.idle,scale=size*2/Math.max(base.width,base.height);
  const fw=frame.frameWidth||frame.width,fh=frame.frameHeight||frame.height;
  const smoothing=ctx.imageSmoothingEnabled;if(customNoteSkin()?.pixel)ctx.imageSmoothingEnabled=false;
  skinFrame(frame,x-fw*scale/2-frame.frameX*scale,y-fh*scale/2-frame.frameY*scale,frame.width*scale,frame.height*scale,majin);
  ctx.imageSmoothingEnabled=smoothing;return true;
}
function sustainSkin(x,head,tail,lane,color,majin=false){
  const top=Math.max(-30,Math.min(head,tail)),bottom=Math.min(560,Math.max(head,tail));
  if(!skinReady()){rect(x-12,top,24,Math.max(0,bottom-top),color);return;}
  const skin=(customNoteSkin()?.frames||(majin?MAJIN_SKIN:NOTE_SKIN))[lane],scale=72/Math.max(skin.idle.width,skin.idle.height);
  const width=skin.body.width*scale,capHeight=Math.min(Math.abs(tail-head),skin.tail.height*scale);
  const sign=tail>=head?1:-1;
  const bodyEnd=tail-sign*capHeight;
  const bodyTop=Math.max(-30,Math.min(head,bodyEnd)),bodyBottom=Math.min(560,Math.max(head,bodyEnd));
  if(bodyBottom>bodyTop)skinFrame(skin.body,x-width/2,bodyTop,width,bodyBottom-bodyTop,majin);
  if(capHeight>0&&tail>=-60&&tail<=590){
    ctx.save();ctx.translate(x,bodyEnd);ctx.scale(1,sign);
    skinFrame(skin.tail,-width/2,0,width,capHeight,majin);ctx.restore();
  }
}
function arrow(x,y,lane,size,color,fill=true,majin=false){
  if(skinArrow(x,y,lane,size,fill,color,majin))return;

  ctx.save();ctx.translate(x,y);ctx.rotate([Math.PI,Math.PI/2,-Math.PI/2,0][lane]);ctx.beginPath();
  for(const [i,p] of [[-1,-.35],[.05,-.35],[.05,-.8],[.85,0],[.05,.8],[.05,.35],[-1,.35]].entries()){if(i===0)ctx.moveTo(p[0]*size,p[1]*size);else ctx.lineTo(p[0]*size,p[1]*size);}
  ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=fill?3:4;ctx.strokeStyle=color;if(fill){ctx.fillStyle=color;ctx.fill();}else ctx.stroke();ctx.restore();
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function label(text,x,y,size,color,font='monospace'){ctx.fillStyle=color;ctx.textAlign='center';ctx.font=`700 ${size}px ${font}`;ctx.fillText(text,x,y);}
function character(x,y,color,isNova,t){
  const actor=actors[isNova?'nova':'echo'],singing=t<actor.until;
  const lane=singing?actor.lane:-1,bounce=Math.sin(t/BEAT*Math.PI)*6;
  const dx=lane===0?-20:lane===3?20:0,dy=lane===1?20:lane===2?-18:0;
  ctx.save();ctx.translate(x+dx,y+bounce+dy);ctx.rotate(lane===0?-.12:lane===3?.12:0);
  ctx.scale(lane===1?1.06:1,lane===1?.9:lane===2?1.07:1);if(!isNova)ctx.scale(-1,1);
  if(actor.miss&&singing)color='#9692b9';
  ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,153-bounce,82,13,0,0,Math.PI*2);ctx.fill();
  rect(-44,85,30,61,'#202b43');rect(15,85,30,61,'#202b43');rect(-51,139,39,14,color);rect(13,139,42,14,'#e1e8f2');
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-42,7);ctx.lineTo(34,7);ctx.lineTo(51,92);ctx.lineTo(-48,92);ctx.closePath();ctx.fill();
  rect(-19,24,34,46,'#162232');ctx.save();if(!isNova)ctx.scale(-1,1);label(isNova?'N':'E',-2,56,25,color);ctx.restore();
  ctx.strokeStyle=color;ctx.lineWidth=24;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-37,25);ctx.lineTo(-61,69);ctx.moveTo(32,24);ctx.lineTo(65,44);ctx.lineTo(84,10);ctx.stroke();
  rect(74,-10,12,29,'#26334a');ctx.fillStyle='#dbe3f0';ctx.beginPath();ctx.arc(80,-12,11,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e9bdaf';ctx.beginPath();ctx.roundRect(-35,-61,70,72,20);ctx.fill();
  ctx.fillStyle=isNova?'#df65ad':'#375979';ctx.beginPath();ctx.moveTo(-45,-28);ctx.lineTo(-44,-72);ctx.lineTo(-23,-63);ctx.lineTo(-8,-87);ctx.lineTo(7,-69);ctx.lineTo(31,-77);ctx.lineTo(43,-35);ctx.lineTo(3,-47);ctx.lineTo(-17,-28);ctx.closePath();ctx.fill();
  rect(-36,-31,70,20,'#141e30');rect(-24,-26,17,6,color);rect(6,-26,17,6,color);rect(0,-1,15,singing&&!actor.miss?10:3,'#945879');
  ctx.strokeStyle=color;ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,-29,44,Math.PI,Math.PI*2);ctx.stroke();rect(-48,-36,12,26,color);rect(36,-36,12,26,color);
  ctx.restore();
}
let stageDisplayWidth=0;
let renderScaleLimit=1.25,renderFrameAt=null,renderSamples=[];
function resetRenderBudget(){renderScaleLimit=1.25;renderFrameAt=null;renderSamples=[];}
function trackRenderBudget(timestamp){
 if(state!=='playing'||song.lowSpec||!Number.isFinite(timestamp)){renderFrameAt=null;renderSamples=[];return;}
 const delta=renderFrameAt===null?0:timestamp-renderFrameAt;renderFrameAt=timestamp;
 // Ignore tab stalls. Lower only once per song; never oscillate quality mid-song.
 if(delta>0&&delta<150)renderSamples.push(delta);
 if(renderSamples.length>=45){
  const slow=renderSamples.filter(ms=>ms>22).length;
  if(slow>=15)renderScaleLimit=1;
  renderSamples=[];
 }
}
function measureStage(){stageDisplayWidth=canvas.getBoundingClientRect?.().width||1120;}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(measureStage).observe(canvas);
window.addEventListener('resize',measureStage);
function prepareStageResolution(){
 if(!stageDisplayWidth)measureStage();
 const width=stageDisplayWidth;
 const ratio=(song.lowSpec||song.qtDodge)?1:Math.min(renderScaleLimit,Math.max(1,width*(window.devicePixelRatio||1)/1120));
 const w=Math.round(1120*ratio),h=Math.round(530*ratio);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.setTransform(w/1120,0,0,h/530,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';
}
const flashEndCache=new WeakMap();
function opponentFlashEnds(chart){
 let ends=flashEndCache.get(chart);if(!ends){ends=[];let end=-Infinity;for(const n of chart){end=Math.max(end,n.time+Math.max(.15,n.duration||0));ends.push(end);}flashEndCache.set(chart,ends);}return ends;
}
// Stage animation runs at 30 fps independently of the full-rate note layer.
let sceneCanvas=null,sceneFrame=null,sceneSong=null,sceneState=null;
function drawScene(t){
  ctx.clearRect(0,0,1120,530);const bg=ctx.createLinearGradient(0,0,0,530);bg.addColorStop(0,song.sky[0]);bg.addColorStop(1,song.sky[1]);ctx.fillStyle=bg;ctx.fillRect(0,0,1120,530);
  if(typeof modActive==='function'&&modActive()){drawModStage(t);}else{
  ctx.fillStyle='#a5b8d755';for(let i=0;i<38;i++)ctx.fillRect((i*193)%1120,(i*71)%260,2,2);
  ctx.fillStyle='#b3c4e0';ctx.beginPath();ctx.arc(938,69,28,0,Math.PI*2);ctx.fill();
  for(let i=0;i<20;i++){const x=i*61,h=50+(i*47)%140;rect(x,320-h,54,h,'#101827');for(let j=0;j<4;j++)for(let k=0;k<3;k++)if((i+j+k)%3===0)rect(x+9+k*13,328-h+j*25,5,9,'#59617c66');}
  rect(0,320,1120,210,'#182332');ctx.strokeStyle='#334158';ctx.lineWidth=1;for(let i=0;i<12;i++){ctx.beginPath();ctx.moveTo(560,305);ctx.lineTo(i*145-230,530);ctx.stroke();}for(let y=340;y<530;y+=35){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1120,y);ctx.stroke();}
  rect(50,255,76,102,'#101522');rect(994,255,76,102,'#101522');for(const x of [88,1032])for(const y of [282,326]){ctx.strokeStyle='#435268';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,19,0,Math.PI*2);ctx.stroke();}
  // Center speakers and two performers share the same open stage.
  rect(492,252,136,180,'#0a101c');rect(501,261,118,162,'#26334a');
  for(const y of [300,380]){ctx.fillStyle='#0c1422';ctx.beginPath();ctx.arc(560,y,32+Math.sin(t/BEAT*Math.PI*2)*2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#596681';ctx.lineWidth=3;ctx.stroke();}
  character(280,274,'#f58bc6',true,t);character(843,274,'#8cf5d9',false,t);
  label('NOVA / AUTO',265,508,12,'#f58bc6');label('ECHO / YOU',850,508,12,'#8cf5d9');
  }
}
function drawCachedScene(t){
 if(song.lowSpec||typeof document.createElement!=='function'){drawScene(t);return;}
 if(!sceneCanvas){sceneCanvas=document.createElement('canvas');sceneCanvas.width=1120;sceneCanvas.height=530;}
 const tick=Math.floor(t*30/(settings.rate||1));
 if(state!=='playing'||sceneFrame!==tick||sceneSong!==song||sceneState!==state){
  const main=ctx;
  try{ctx=sceneCanvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';drawScene(t);}
  finally{ctx=main;}
  sceneFrame=tick;sceneSong=song;sceneState=state;
 }
 ctx.clearRect(0,0,1120,530);ctx.drawImage(sceneCanvas,0,0,1120,530);
}
function draw(t){prepareStageResolution();
  drawCachedScene(t);
  if(typeof mobilePortraitActive==='function'&&mobilePortraitActive()){drawMobilePortrait(t);return;}
  if(typeof drawUndertaleUnderlay==='function')drawUndertaleUnderlay(t);
  if(typeof dustinUnderlay==='function')dustinUnderlay(t);
  if(song.pack==='silly'&&!song.lowSpec)sillyUnderlay(t);
  const impostorVideo=song.pack==='impostor'&&impostorVideoFrame(t);
  ctx.save();if(typeof extraHudAlpha==='function')ctx.globalAlpha=extraHudAlpha(t);
  const opponentLit=[false,false,false,false],botLit=[false,false,false,false];
  if(settings.bot)for(let i=chartStart(notes);i<notes.length;i++){const n=notes[i];if(n.time>t)break;if(n.holding&&!n.done)botLit[n.lane]=true;}
  // Prefix end times retain long holds while skipping old receptor flashes.
  const ends=opponentFlashEnds(opponentNotes);let lo=0,hi=ends.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(ends[mid]<=t)lo=mid+1;else hi=mid;}
  for(let i=lo;i<opponentNotes.length;i++){const n=opponentNotes[i];if(n.time>t)break;if(n.started&&t<n.time+Math.max(.15,n.duration||0))opponentLit[n.lane]=true;}
  const visibleUntil=t+LEAD/(settings.speed*(typeof dustinScrollFactor==='function'?dustinScrollFactor(t):1)*(typeof impostorScrollSpeed==='function'?impostorScrollSpeed(t):1))*1.3;
  const galaxyNotes=typeof drawGalaxyNotes==='function'&&drawGalaxyNotes(t);
  for(const side of ['nova','echo']){
    if(song.mattKeys){
      if(mattLaneArt.length!==song.mattKeys)continue;
      const k=song.mattKeys,keys=mattBindings(k),size=210/k,y0=targetY(side,t),human=side===playerSide(),chart=human?notes:opponentNotes;
      for(let i=0;i<k;i++){
        const x=laneX(i,side),d=mattDirection(i),lit=human?(flashes[i]>t||laneHeld(i)||botLit[i]):opponentLit[i];
        mattHead(i,x,y0,size,lit?'lit':'idle');
      }
      for(let j=chartStart(chart);j<chart.length;j++){
        const n=chart[j];if(n.time>visibleUntil)break;if(n.done)continue;
        const x=laneX(n.lane,side),d=mattDirection(n.lane),y=(human?n.holding:n.started)?y0:noteY(n.time,t,side);
        if(n.duration)mattHold(n.lane,x,y,noteY(n.time+n.duration,t,side),size);
        mattHead(n.lane,x,y,size,'note');
      }
      if(human)keys.forEach((key,i)=>label(key===' '?'SPACE':key.toUpperCase(),laneX(i,side),y0+size+12,13,'#ffffff'));
      continue;
    }
    if(galaxyNotes)continue;
    if(impostorVideo||typeof allStarsCinemaActive==='function'&&allStarsCinemaActive(t))continue;
    if(typeof sillyCutsceneActive==='function'&&((side==='nova'&&sillyCutsceneActive(t))||(side==='echo'&&sillyOpeningActive(t))))continue;
    ctx.save();
    if(typeof dustinFull==='function'&&dustinFull()&&side===playerSide()&&dustinFX?.direction==='left'){const center=laneX(1,side)+45;ctx.translate(center,265);ctx.rotate(-Math.PI/2);ctx.translate(-center,-265);}
    const left=laneX(0,side)-47;
    label(side===playerSide()?(settings.bot?'BOT · 자동':'PLAYER · 직접 연주'):'AUTO',laneX(1,side)+45,18,11,side===playerSide()?'#8cf5d9':'#a7b7cd');
    const shade=ctx.createLinearGradient(0,0,0,530);shade.addColorStop(0,['survent-casanova','survent-gospel'].includes(songId)?'#080e1d55':'#080e1da8');shade.addColorStop(.5,'#080e1d0a');shade.addColorStop(1,'#080e1d55');
    if(song.pack!=='undertale'&&song.pack!=='evil-reference'){ctx.fillStyle=shade;ctx.fillRect(left,0,366,490);}
    for(let lane=0;lane<4;lane++){
      const activeOpponent=opponentLit[lane];
      const lit=state==='playing'&&t>=0&&(side===autoSide()?activeOpponent:(flashes[lane]>t||laneHeld(lane)||botLit[lane]));
      const offset=typeof modOffset==='function'?modOffset(lane,side,t):{x:0,y:0};const x=laneX(lane,side)+offset.x;
      if(lit)rect(x-38,targetY(side,t)-43,76,86,COLORS[lane]+'22');
      if(!(typeof drawDustinReceptor==='function'&&drawDustinReceptor(lane,x,targetY(side,t)+offset.y,lit,t))&&!(typeof drawKapiReceptor==='function'&&drawKapiReceptor(side,lane,x,targetY(side,t)+offset.y,lit)))stageArrow(x,targetY(side,t)+offset.y,lane,36,lit?COLORS[lane]:'#aab7cd',false,t);
      if(side===playerSide())label(playKeys[lane].toUpperCase(),x,settings.scroll==='down'?492:33,10,'#a7b7cd');
    }
    ctx.save();ctx.beginPath();ctx.rect(left,0,366,490);ctx.clip();
    const chart=side===autoSide()?opponentNotes:notes;
    for(let i=chartStart(chart);i<chart.length;i++){const note=chart[i];
      if(note.time>visibleUntil)break;
      if(note.done)continue;
      const holding=side===autoSide()?note.started:note.holding;
      const offset=typeof modOffset==='function'?modOffset(note.lane,side,t):{x:0,y:0};const x=laneX(note.lane,side)+offset.x;let y=(holding?targetY(side,t):noteY(note.time,t,side))+offset.y,tail=noteY(note.time+(note.duration||0),t,side)+offset.y;
      if(Math.max(y,tail)<-35||Math.min(y,tail)>565)continue;
      const color=note.type===3?'#bd7aff':note.type===2?'#ffffff':COLORS[note.lane];
      if(typeof drawDustinNote==='function'&&drawDustinNote(note,x,y,tail,t))continue;
      if(typeof drawMarioNote==='function'&&drawMarioNote(note,x,y,tail,t,side))continue;
      if(typeof drawUndertaleNote==='function'&&drawUndertaleNote(note,x,y,tail))continue;
      if(typeof drawEvilReferenceNote==='function'&&drawEvilReferenceNote(note,x,y,tail))continue;
      if(note.hurt&&typeof extraDrawHurt==='function'){extraDrawHurt(note,x,y,tail);continue;}
      if(note.duration){
        sustainSkin(x,y,tail,note.lane,COLORS[note.lane],endlessSkin(note.time));
      }
      if(typeof drawSonicSpecialNote==='function'&&drawSonicSpecialNote(note,x,y,t))continue;
      stageArrow(x,y,note.lane,36,COLORS[note.lane],true,t,note.time);
    }
    ctx.restore();
    ctx.restore();
  }
  splashes=splashes.filter(effect=>t-effect.at<.45);
  for(const effect of splashes){
    const age=Math.max(0,t-effect.at),progress=age/.45,x=laneX(effect.lane,playerSide()),y=targetY();
    ctx.save();ctx.globalAlpha=1-progress;ctx.strokeStyle=song.mattKeys?mattLaneArt[effect.lane].color:COLORS[effect.lane];ctx.lineWidth=3*(1-progress)+1;
    ctx.beginPath();ctx.arc(x,y,25+progress*45,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5,radius=29+progress*65;
      ctx.beginPath();ctx.moveTo(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
      ctx.lineTo(x+Math.cos(angle)*(radius+12*(1-progress)),y+Math.sin(angle)*(radius+12*(1-progress)));ctx.stroke();
    }
    ctx.restore();
  }
  if(state==='playing')drawCountdown(t);
  if(t-feedbackAt<.65&&feedback){label(feedback,560,166,19,feedbackColor);if(/^(PERFECT|GOOD|BAD|MISS)/.test(feedback))label(timingOffsetText(feedbackOffsetMs),560,184,12,'#d5deec');if(combo>1){label(String(combo),560,222,29,'#ffffff');label('COMBO',560,239,9,'#8c9bb0');}}
  ctx.restore();
  if(typeof drawModHud==='function')drawModHud(t);if(typeof drawQTHud==='function')drawQTHud(t);if(typeof drawDustinEffectsHud==='function')drawDustinEffectsHud(t);
  rect(0,527,1120*Math.max(0,t)/DURATION,3,'#8cf5d9');
  if(typeof drawUndertaleHud==='function')drawUndertaleHud(t);
  if(typeof drawGalaxyWindow==='function')drawGalaxyWindow(t);
  if(typeof extraDeathFrame==='function')extraDeathFrame();
}
function frame(timestamp){updateHealthDirection();trackRenderBudget(timestamp);const t=time();if(state==='playing'){scheduleMusic();scheduleVoices();if(typeof updateMod==='function')updateMod(t);updateOpponent(t);updateNotes(t);if(typeof updateQT==='function')updateQT(t);if(typeof updateUndertale==='function')updateUndertale(t);if(health<=0&&!$('practice').checked&&!(typeof undertaleFinaleProtected==='function'&&undertaleFinaleProtected(t)))finish(true);else if(t>=DURATION)finish();}
  draw(state==='ready'?0:t);if(typeof updateSongProgress==='function')updateSongProgress(state==='ready'||state==='loading'?0:t);requestAnimationFrame(frame);
}
$('start').addEventListener('click',()=>state==='paused'?pause():start());$('pause').addEventListener('click',pause);
$('matt-count')?.addEventListener('change',()=>{ $('song').dispatchEvent(new Event('input'));$('song').dispatchEvent(new Event('change')); });
$('mobile-mode')?.addEventListener('click',()=>{if(song.mattOption&&['ready','finished'].includes(state))$('song').dispatchEvent(new Event('input'));});
$('restart').addEventListener('click',restartSong);$('stop-song').addEventListener('click',stopSong);
$('sound').addEventListener('click',()=>{muted=!muted;if(!muted&&volumeLevel===0)volumeLevel=1;if(master)master.gain.value=muted?0:.65*volumeLevel;$('sound').textContent=muted?'SOUND OFF':'SOUND ON';$('sound').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');});
document.addEventListener('keydown',e=>{
  if($('key-settings-dialog')?.open)return;
  if(state==='playing'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.matches?.('input,textarea,[contenteditable=true]')&&['Minus','Equal'].includes(e.code)){e.preventDefault();changeVolume(e.code==='Equal'?1:-1);return;}
  const key=inputKey(e);
  if(typeof dustinKey==='function'&&dustinKey(e,true))return;
  if(key==='Escape'&&document.querySelector('.game')?.classList.contains('game-only')&&!document.fullscreenElement){e.preventDefault();setGameOnly(false);return;}
  if(key==='Escape'||(key==='Enter'&&['playing','paused'].includes(state))){e.preventDefault();if(!e.repeat)pause();return;}
  if(e.target?.matches?.('select,input,button')&&state!=='playing')return;
  if(song.mattKeys){
    const lane=mattBindings(song.mattKeys).indexOf(e.code==='Semicolon'?';':key);
    if(lane>=0){e.preventDefault();if(!e.repeat)inputDown('key:'+key,lane);}return;
  }
  if(KEYS[key]!==undefined){e.preventDefault();if(!e.repeat)inputDown('key:'+key,KEYS[key]);}
});
document.addEventListener('keyup',e=>{if(typeof dustinKey==='function')dustinKey(e,false);const key=inputKey(e);inputUp('key:'+key);});
for(const button of document.querySelectorAll('[data-lane]')){
  button.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();button.setPointerCapture(e.pointerId);inputDown('pointer:'+e.pointerId,Number(button.dataset.lane));});
  button.addEventListener('contextmenu',e=>e.preventDefault());
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>inputUp('pointer:'+e.pointerId));
}
function loseFocus(){saveKeyPressCounts();if(state==='loading')pauseAfterLoad=true;if(state==='playing')pause();held.clear();refreshButtons();}
window.addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});
for(const id of ['song','difficulty','scroll','speed','rate','play-side','bot-mode'])$(id).addEventListener('input',()=>{if(state==='ready'||state==='finished'){const previous=song;readSettings();if(previous!==song){state='ready';pausedTime=0;notes=[];opponentNotes=[];voiceEvents=[];voiceIndex=0;score=combo=maxCombo=earned=judged=0;health=50;hits={perfect:0,good:0,bad:0,miss:0};splashes=[];feedback='';feedbackOffsetMs=null;actors.nova.until=actors.echo.until=-1;updateHud();$('title').textContent='새로운 비트, 새로운 무대.';$('description').textContent=song.description+' · 오른쪽 노트를 연주하세요.';$('overline').textContent='YOUR STAGE IS WAITING';$('start').innerHTML='플레이 시작 <span>↗</span>';showPlayKeys();$('status').textContent='READY TO PLAY';}}});
function changeScrollSpeed(value){
 const speed=Math.min(Number($('speed').max)||10,Math.max(.25,Number(value)||1));settings.speed=speed;
 $('speed').value=String(speed);$('speed-number').value=String(speed);$('speed-value').textContent=speed.toFixed(2)+'×';
}
$('speed').addEventListener('input',()=>changeScrollSpeed($('speed').value));
$('speed-number').addEventListener('change',()=>changeScrollSpeed($('speed-number').value));
readSettings();frame();

function setGameOnly(active){
 const game=document.querySelector('.game');game.classList.toggle('game-only',active);
 $('game-only').setAttribute('aria-pressed',String(active));
}
$('game-only').addEventListener('click',async()=>{
 setGameOnly(true);
 // A fixed viewport also works on mobile browsers without the Fullscreen API.
 if(!document.fullscreenElement)try{await document.querySelector('.game').requestFullscreen?.();}catch{}
});
$('exit-game-only').addEventListener('click',async()=>{
 setGameOnly(false);if(document.fullscreenElement)try{await document.exitFullscreen();}catch{}
});
const fullscreenButton=$('fullscreen');
fullscreenButton.addEventListener('click',async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.querySelector('.game').requestFullscreen();
 }catch(error){fullscreenButton.textContent='전체화면 불가 · F11';fullscreenButton.title=error.message;}
});
document.addEventListener('fullscreenchange',()=>{
 const active=!!document.fullscreenElement;
 if(!active)setGameOnly(false);
 fullscreenButton.textContent=active?'⛶ 전체화면 해제':'⛶ 전체화면';
 fullscreenButton.setAttribute('aria-pressed',String(active));
 fullscreenButton.setAttribute('aria-label',active?'전체화면 해제':'게임 전체화면');
});

// Story sequence from the original Impostor V4 weeks/weekList.txt and week JSONs.
const impostorStoryOrder=["sussus-moogus", "sabotage", "meltdown", "sussus-toogus", "lights-down", "reactor", "ejected", "mando", "dlow", "oversight", "danger", "double-kill", "defeat", "ashes", "magmatic", "boiling-point", "delusion", "blackout", "neurotic", "heartbeat", "pinkwave", "pretender", "o2", "voting-time", "turbulence", "victory", "titular", "greatest-plan", "reinforcements", "armed", "sussy-bussy", "rivals", "chewmate", "christmas", "spookpostor", "alpha-moogus", "actin-sus"];
const modNames={matt:"Wii Funkin’ · VS Matt V3",fnf:'FNF Original','evil-reference':'Corruption · 영상 재구성',undertale:'UNDERTALE · Sans / Asriel / Flowey',galaxy:'In the Galaxy',corruption:'Corruption+',dustin:'Dustin',qt:'QT · 회피 있음','qt-safe':'QT · 회피 없음',sonic:'Sonic.exe',virus:'Virus R',death:'Deathmatch',tainted:'Tainted Fate',silly:'Silly Billy',impostor:'Impostor V4',survent:'Mid-Fight Masses / Selever',agoti:'A.G.O.T.I',camellia:'Camellia',kapi:'Kapi · Arcade Showdown',garcello:'Garcello · Smoke ’Em Out Struggle',mario:"Mario’s Madness",original:'기본 곡 / 추가 음악'};
let selectedMod=null;
function songFamily(id,track){return track.pack||((track.baseSongId||id).startsWith('sonic-')?'sonic':'original');}
function buildModCards(){
 const root=$('mod-cards');if(!root)return;root.replaceChildren();
 for(const [family,name] of Object.entries(modNames)){
  const tracks=Object.entries(SONGS).filter(([id,s])=>!s.lowSpec&&!s.mattKeys&&songFamily(id,s)===family);if(!tracks.length)continue;
  const button=document.createElement('button');button.type='button';button.className='mod-card';button.dataset.mod=family;
  const icon=document.createElement('img');icon.src='assets/mod-icons/'+family+'.webp';icon.alt='';icon.width=72;icon.height=72;
  const title=document.createElement('strong');title.textContent=name;
  const count=document.createElement('span');count.textContent=tracks.length+'곡';
  button.append(icon,title,count);button.addEventListener('click',()=>{
   if(!['ready','finished'].includes(state))return;selectedMod=family;
   root.hidden=true;$('change-mod').hidden=false;$('mod-heading').textContent=name;
   document.querySelector('.song-picker').hidden=false;rebuildSongPicker();$('song').focus();
  });root.appendChild(button);
 }
 $('change-mod').addEventListener('click',()=>{if(!['ready','finished'].includes(state))return;root.hidden=false;$('change-mod').hidden=true;document.querySelector('.song-picker').hidden=true;$('mod-heading').textContent='모드를 선택하세요';root.querySelector('[data-mod="'+selectedMod+'"]')?.focus();});
}
// Source: Mario-Madness CustomFreeplayState world lists; finale follows the worlds.
const marioStoryOrder='its-a-me starman-slaughter so-cool nourishing-blood mario-sing-and-game-rythm-9 alone oh-god-no i-hate-you thalassophobia apparition last-course dark-forest bad-day day-out dictator racetraitors no-hope golden-land no-party paranoia overdue powerdown demise promotion abandoned the-end all-stars unbeatable its-a-me-old golden-land-old i-hate-you-old powerdown-old apparition-old forbidden-star alone-old racetraitors-old dictator-old no-party-old overdue-old demise-old all-stars-old'.split(' ');
function rebuildSongPicker(){
 if(!selectedMod)return;
 const picker=$('song'),low=$('performance-mode').value==='low';
 const previous=picker.value,base=SONGS[previous]?.baseSongId||previous;
 const preferred=low?base+'-low':base;
 const groups=new Map();picker.replaceChildren();
 const entries=Object.entries(SONGS);
 const rank=id=>{const key=(SONGS[id].baseSongId||id).replace(/^impostor-/,'');const index=impostorStoryOrder.indexOf(key.toLowerCase());return index<0?impostorStoryOrder.length:index;};
 // Sort within this pack only; preserve every other pack's existing order.
 const orderedImpostor=entries.filter(([,track])=>track.pack==='impostor').sort((a,b)=>rank(a[0])-rank(b[0]));
 const marioRank=id=>{const key=(SONGS[id].baseSongId||id).replace(/^mario-/,'');const i=marioStoryOrder.indexOf(key);return i<0?marioStoryOrder.length:i;};
 const orderedMario=entries.filter(([,track])=>track.pack==='mario').sort((a,b)=>marioRank(a[0])-marioRank(b[0]));
 let nextImpostor=0,nextMario=0;
 for(const entry of entries){
  const [id,track]=entry[1].pack==='impostor'?orderedImpostor[nextImpostor++]:entry[1].pack==='mario'?orderedMario[nextMario++]:entry;
  if(track.mattKeys||songFamily(id,track)!==selectedMod||!!track.lowSpec!==low)continue;
  const family=track.pack|| (id.startsWith('sonic-')||track.baseSongId?.startsWith('sonic-')?'sonic':'original');
  const name=family==='fnf'?track.genre:modNames[family]||family;
  if(!groups.has(name)){const group=document.createElement('optgroup');group.label=name;groups.set(name,group);picker.appendChild(group);}
  const option=document.createElement('option');option.value=id;option.textContent=track.title.replace(/ \[저사양\]$/,'');groups.get(name).appendChild(option);
 }
 if(!picker.options.length&&low){$('performance-mode').value='normal';return rebuildSongPicker();}
 if([...picker.options].some(option=>option.value===preferred))picker.value=preferred;
 picker.dispatchEvent(new Event('input',{bubbles:true}));
}
$('performance-mode').addEventListener('change',rebuildSongPicker);
if(typeof document.createElement==='function'){buildModCards();rebuildSongPicker();}

for(let i=0;i<4;i++)$('bind-'+i)?.addEventListener('click',()=>{if(state==='playing')pause();bindingLane=i;held.clear();refreshButtons();showPlayKeys();$('binding-message').textContent='사용할 영문자나 숫자 키를 누르세요. Esc: 취소';});
$('reset-bindings')?.addEventListener('click',()=>{if(state==='playing')pause();bindingLane=null;playKeys=['d','f','j','k'];savePlayKeys();$('binding-message').textContent='기본 키로 돌아왔습니다. 누른 횟수는 방향별로 유지됩니다.';});
document.addEventListener('keydown',e=>{
 if(bindingLane===null)return;
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 const key=inputKey(e);
 if(key==='Escape'){bindingLane=null;showPlayKeys();$('binding-message').textContent='변경을 취소했습니다.';return;}
 if(e.ctrlKey||e.altKey||e.metaKey||!/^[a-z0-9]$/.test(key)){$('binding-message').textContent='영문자 A~Z 또는 숫자 0~9를 선택하세요.';return;}
 if(playKeys.some((k,i)=>k===key&&i!==bindingLane)){$('binding-message').textContent='다른 방향에서 사용 중인 키입니다. 다른 키를 누르세요.';return;}
 playKeys[bindingLane]=key;bindingLane=null;savePlayKeys();$('binding-message').textContent='저장했습니다. 방향키도 그대로 사용할 수 있습니다.';
},true);
showPlayKeys();

$('open-key-settings')?.addEventListener('click',()=>{
 if(state==='playing')pause();if(state==='loading')pauseAfterLoad=true;
 bindingLane=null;held.clear();refreshButtons();showPlayKeys();
 $('binding-message').textContent='버튼을 누른 뒤 원하는 영문자·숫자 키를 누르세요. 자동 저장됩니다.';
 $('key-settings-dialog').showModal();
});
$('close-key-settings')?.addEventListener('click',()=>$('key-settings-dialog').close());
$('key-settings-dialog')?.addEventListener('close',()=>{bindingLane=null;held.clear();refreshButtons();showPlayKeys();});


// Remember controls on this browser without storing in-progress game state.
const savedControlIds=['difficulty','scroll','speed','rate','practice','nightmare','play-side','bot-mode','performance-mode'];
function saveGamePreferences(){try{const controls={};for(const id of savedControlIds){const e=$(id);if(e)controls[id]=e.type==='checkbox'?e.checked:e.value;}localStorage.setItem('fnf-preferences-v1',JSON.stringify({controls,muted,volumeLevel}));}catch{}}
function restoreGamePreferences(){try{const saved=JSON.parse(localStorage.getItem('fnf-preferences-v1'));if(!saved?.controls)return;
 for(const id of savedControlIds){const e=$(id),v=saved.controls[id];if(!e||v===undefined)continue;if(e.type==='checkbox'){if(typeof v==='boolean')e.checked=v;}else if(e.tagName==='SELECT'){if([...e.options].some(o=>o.value===v))e.value=v;}else if(Number.isFinite(Number(v))){e.value=String(Math.max(Number(e.min)||0,Math.min(Number(e.max)||Infinity,Number(v))));}}
 if(typeof saved.volumeLevel==='number'&&Number.isFinite(saved.volumeLevel))volumeLevel=Math.max(0,Math.min(1,saved.volumeLevel));
 muted=!!saved.muted;$('sound').textContent=muted?'SOUND OFF':'SOUND ON';$('sound').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');
 rebuildSongPicker();readSettings();changeScrollSpeed($('speed').value);updateHealthDirection();
 }catch{}}
restoreGamePreferences();
for(const id of [...savedControlIds,'speed-number'])for(const event of ['input','change'])$(id)?.addEventListener(event,saveGamePreferences);
$('sound').addEventListener('click',saveGamePreferences);

function changeVolume(direction){
 volumeLevel=Math.max(0,Math.min(1,Math.round(((muted?0:volumeLevel)+direction*.1)*10)/10));muted=volumeLevel===0;
 if(master)master.gain.value=muted?0:.65*volumeLevel;
 $('sound').textContent=muted?'SOUND OFF':'SOUND ON';$('sound').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');
 const tray=$('volume-tray'),bars=$('volume-bars'),level=Math.round(volumeLevel*10);bars.hidden=level===0;if(level)bars.src='assets/volume/bars_'+level+'.png';$('volume-value').textContent=Math.round(volumeLevel*100)+'%';tray.hidden=false;clearTimeout(volumeTimer);volumeTimer=setTimeout(()=>tray.hidden=true,1400);saveGamePreferences();
}
