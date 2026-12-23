const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const SHOT=(()=>{const p=require('path').join(__dirname,'out');require('fs').mkdirSync(p,{recursive:true});return p+require('path').sep;})();
const YTSTUB='window.YT={Player:function(el,o){this.o=o;const self=this;setTimeout(function(){o.events&&o.events.onReady&&o.events.onReady({target:self})},10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0,BUFFERING:3,CUED:5}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const vis=async s=>p.locator(s).first().isVisible().catch(()=>false);
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);

  // 1) youtube video still works
  await oc(p); await p.fill('#inUrl','https://youtu.be/dQw4w9WgXcQ');
  await p.click('#btnAdd'); await p.waitForTimeout(800);
  console.log('A yt added; stage cls', await p.evaluate(()=>document.querySelector('#stage')?.className));
  console.log('A pfixed/pmenu visible', await vis('.pfixed'), await vis('.pmenu'), 'header hidden', await p.evaluate(()=>getComputedStyle(document.querySelector('header.top')).display));

  // back to library, add portrait local
  await p.click('#btnBack'); await p.waitForTimeout(300);
  console.log('B header back', await p.evaluate(()=>getComputedStyle(document.querySelector('header.top')).display));
  await oc(p); await p.setInputFiles('#localFile', D+'clip_v.mp4'); await p.waitForTimeout(2500);

  const g=await p.evaluate(()=>{const r=document.querySelector('#stage .ratio').getBoundingClientRect(),
    v=document.querySelector('#locVid').getBoundingClientRect(), f=document.querySelector('.pfixed').getBoundingClientRect(),
    body=document.querySelector('.pbody').getBoundingClientRect();
    return {ratio:[r.width|0,r.height|0], vid:[v.width|0,v.height|0], fit:Math.abs(r.width-v.width)<1&&Math.abs(r.height-v.height)<1,
      pfixedBottom:f.bottom|0, pbodyBottom:body.bottom|0, vh:innerHeight, scrollH:document.documentElement.scrollHeight};});
  console.log('C geometry', JSON.stringify(g));

  // frame step + A-B + draw
  await p.click('[data-step="1"]'); await p.waitForTimeout(250);
  const t1=await p.evaluate(()=>document.querySelector('#locVid').currentTime);
  await p.click("[data-set=\"A\"]"); await p.waitForTimeout(150);
  await p.click('[data-nudge="0.5"]'); await p.waitForTimeout(250);
  await p.click("[data-set=\"B\"]"); await p.waitForTimeout(200);
  const ab=await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('igeodat.v1'));const v=S.vids.find(x=>x.src==='local');return [v.loopA,v.loopB];});
  console.log('D frameStep',t1.toFixed(3),'AB',JSON.stringify(ab));
  await p.click('#btnBm'); await p.waitForTimeout(300);
  console.log('E bookmark count', await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.find(x=>x.src==='local').bookmarks.length));
  // drawing
  await p.click('[data-ptab="play"]'); await p.waitForTimeout(200);
  await p.click('#btnDraw'); await p.waitForTimeout(250);
  const cb=await p.locator('#overlay').boundingBox();
  await p.mouse.move(cb.x+40,cb.y+60); await p.mouse.down(); await p.mouse.move(cb.x+150,cb.y+220,{steps:6}); await p.mouse.up();
  await p.waitForTimeout(300);
  console.log('F lines', await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.find(x=>x.src==='local').lines.length));
  // flip
  await p.click('#btnFlip'); await p.waitForTimeout(200);
  console.log('G flip cls', await p.evaluate(()=>document.querySelector('#stage').className), 'transform', await p.evaluate(()=>getComputedStyle(document.querySelector('#locVid')).transform));

  await p.screenshot({path:SHOT+'loc_short.png'});

  // landscape local
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2500);
  const g2=await p.evaluate(()=>{const r=document.querySelector('#stage .ratio').getBoundingClientRect(),v=document.querySelector('#locVid').getBoundingClientRect();
    return {cls:document.querySelector('#stage').className, ratio:[r.width|0,r.height|0], fit:Math.abs(r.width-v.width)<1&&Math.abs(r.height-v.height)<1, scrollH:document.documentElement.scrollHeight};});
  console.log('H landscape', JSON.stringify(g2));
  await p.screenshot({path:SHOT+'loc_long.png'});

  // thumbnails in library
  await p.click('#btnBack'); await p.waitForTimeout(800);
  console.log('I thumbs', await p.evaluate(()=>Array.from(document.querySelectorAll('img[data-thumb]')).map(i=>i.src.slice(0,5)+':'+(i.naturalWidth||0))));

  // storage card
  await p.click('[data-go="backup"]'); await p.waitForTimeout(900);
  console.log('J storeBody', await p.evaluate(()=>document.querySelector('#storeBody').textContent.replace(/\s+/g,' ').trim().slice(0,120)));
  await p.click('[data-locdel]'); await p.waitForTimeout(200);
  await p.click('[data-locdel]'); await p.waitForTimeout(900);
  console.log('K after delete, locals=', await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.filter(v=>v.src==='local').length));
  console.log('K storeBody', await p.evaluate(()=>document.querySelector('#storeBody').textContent.replace(/\s+/g,' ').trim().slice(0,90)));

  // reload persistence
  await p.reload(); await p.waitForTimeout(1200);
  await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('igeodat.v1'));const v=S.vids.find(x=>x.src==='local');window.__id=v&&v.id;});
  await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('igeodat.v1'));const v=S.vids.find(x=>x.src==='local'); if(v) document.querySelector('[data-open="'+v.id+'"]').click();});
  await p.waitForTimeout(2000);
  console.log('L after reload locVid', await p.evaluate(()=>{const v=document.querySelector('#locVid');return v?{rs:v.readyState,dur:v.duration}:null}));
  console.log('ERRS', JSON.stringify(errs.slice(0,8)));
  await b.close();
})();
