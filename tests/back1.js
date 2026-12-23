const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events&&o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.fulfill({contentType:'application/json',body:JSON.stringify({title:'임팩트 레슨'})}));
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const view=()=>p.evaluate(()=>document.body.dataset.view);
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  await oc(p); await p.fill('#inUrl','https://youtu.be/dQw4w9WgXcQ'); await p.click('#btnAdd'); await p.waitForTimeout(900);
  // queue it from the memo pane
  await p.click('[data-ptab="info"]'); await p.waitForTimeout(300);
  await p.click('#ppane [data-q]'); await p.waitForTimeout(400);
  await p.click('#btnBack'); await p.waitForTimeout(300);
  console.log('1 opened from lib -> back goes to', await view());

  await p.click('[data-go="practice"]'); await p.waitForTimeout(400);
  console.log('2 now in', await view(), '| queue rows:', await p.locator('#qlist [data-open]').count());
  await p.click('#qlist [data-open]'); await p.waitForTimeout(900);
  console.log('3 opened from queue -> view', await view(), '| back btn title:', JSON.stringify(await p.locator('#btnBack').getAttribute('title')));
  await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('4 back goes to', await view(), '| queue visible:', await p.locator('#qlist').isVisible());

  // and again from the library
  await p.click('[data-go="lib"]'); await p.waitForTimeout(300);
  await p.click('[data-open]'); await p.waitForTimeout(800);
  console.log('5 back btn title:', JSON.stringify(await p.locator('#btnBack').getAttribute('title')));
  await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('6 back goes to', await view());
  console.log('ERRS',JSON.stringify(errs.slice(0,5)));
  await b.close();
})();
