const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/kht80/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({headless:true,channel:'msedge'});try{const p=await b.newPage({viewport:{width:1400,height:950}}),errors=[];let requests=0;
p.on('pageerror',e=>errors.push(e.message));p.on('request',()=>requests++);await p.addInitScript(()=>requestAnimationFrame=()=>0);
await p.route('http://verify.local/**',r=>{const f=path.resolve(decodeURIComponent(new URL(r.request().url()).pathname).slice(1)||'index.html');return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404,body:'missing'});});await p.goto('http://verify.local/');
if(await p.locator('#updates-dialog').isVisible())await p.locator('#updates-confirm').click();


await p.locator('[data-mod="matt"]').click({timeout:5000});
const ids=await p.locator('#song option').evaluateAll(es=>es.map(e=>e.value));
assert.equal(ids.length,43);
const files=new Set(JSON.parse(fs.readFileSync('mod-assets.json')));
for(const id of ids){
 const paths=await p.evaluate(id=>{
 const s=SONGS[id];
 for(const [d,chart] of Object.entries(s.charts)){
 if(!chart.echo.length||[...chart.echo,...chart.nova].some(n=>!Number.isFinite(n.time+n.duration)||n.lane>3))throw Error(id+d);
 }
 return [s.audioSrc,...[s.voiceSrc].filter(Boolean)];
 },id);
 for(const f of paths)assert(files.has(f)&&fs.statSync(f).size>500,f);
}

const multi=[];
for(const [name,k] of Object.entries({snacks:6,lazulii:6,illusion:6,'long-awaited':7,heavenfall:9})){
 await p.selectOption('#song','matt-'+name);
 await p.selectOption('#matt-count',String(k));
 const id=await p.evaluate(()=>songId);assert.equal(id,'matt-'+name+'-'+k+'k');multi.push(id);
 const keys=await p.evaluate(()=>{const chart=createChart('hard');if(new Set(chart.map(n=>n.lane)).size!==song.mattKeys)throw Error(songId);return mattBindings(song.mattKeys)});
 await p.evaluate(()=>document.activeElement.blur());
 for(const [i,key] of keys.entries()){
  await p.keyboard.down(key===' '?'Space':key);
  assert(await p.evaluate(i=>laneHeld(i),i),JSON.stringify([key,errors,await p.evaluate(()=>[state,document.activeElement.id,Array.from(held)])]));
  await p.keyboard.up(key===' '?'Space':key);
  assert(!await p.evaluate(i=>laneHeld(i),i));
 }
}
console.log('PASS all five key selectors, individual inputs and releases');
for(const id of ids.concat(multi))for(const low of [false,true]){
 await p.evaluate(async({id,low})=>{selectSong(id+(low?'-low':''));settings.difficulty=song.defaultDifficulty;await prepareMod();state='paused';notes=createChart();opponentNotes=createChart(settings.difficulty,'nova');extraUpdate(10,true);draw(10);if(!notes.length)throw Error(id);},{id,low});
}
assert.deepEqual(errors,[]);console.log('PASS Matt stage loading and playback rendering');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
