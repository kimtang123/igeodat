const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const SHOT=(()=>{const p=require('path').join(__dirname,'out');require('fs').mkdirSync(p,{recursive:true});return p+require('path').sep;})();
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(){},getCurrentTime(){return 0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  console.log('camFile 속성:', await p.evaluate(()=>{const e=document.querySelector('#camFile');
    return JSON.stringify({accept:e.accept, capture:e.getAttribute('capture')});}));
  console.log('버튼들:', await p.$$eval('.catch label.btn', es=>es.map(e=>e.textContent.trim())));
  await oc(p); await p.setInputFiles('#camFile', D+'clip_v.mp4'); await p.waitForTimeout(2400);
  const v=await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids[0]);
  console.log('담김:', JSON.stringify({src:v.src, kind:v.kind, title:v.title, secs:v.secs}));
  console.log('바로 열렸나:', await p.evaluate(()=>document.body.dataset.view), '| 영상:', await p.evaluate(()=>{const e=document.querySelector('#locVid'); return e?e.readyState:null}));
  console.log('안내:', JSON.stringify((await p.locator('.toast').textContent()).trim()));
  await p.click('#btnBack'); await p.waitForTimeout(700);
  // 일반 담기도 그대로
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2400);
  console.log('일반 담기 제목:', await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.map(x=>x.title)));
  await p.click('#btnBack'); await p.waitForTimeout(700);
  console.log('scrollW', await p.evaluate(()=>document.documentElement.scrollWidth));
  await p.screenshot({path:SHOT+'cam_lib.png', clip:{x:0,y:120,width:390,height:380}});
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
