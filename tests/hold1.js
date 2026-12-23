const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events&&o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);

  // --- local video ---
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2200);
  const tOf=()=>p.evaluate(()=>document.querySelector('#locVid').currentTime);
  // single tap
  const a0=await tOf();
  await p.click('[data-step="1"]'); await p.waitForTimeout(300);
  const a1=await tOf();
  console.log('tap: ', a0.toFixed(3),'->',a1.toFixed(3),'(1프레임 =',(1/30).toFixed(4),')');
  // hold 1.5s
  const bb=await p.locator('[data-step="1"]').boundingBox();
  await p.mouse.move(bb.x+bb.width/2, bb.y+bb.height/2);
  await p.mouse.down();
  await p.waitForTimeout(300);
  const mid=await tOf();
  const holdingCls=await p.evaluate(()=>document.querySelector('[data-step="1"]').className);
  await p.waitForTimeout(1300);
  const h2=await tOf();
  await p.mouse.up(); await p.waitForTimeout(400);
  const after=await tOf();
  console.log('hold: start',a1.toFixed(3),'| @0.3s',mid.toFixed(3),'| @1.6s',h2.toFixed(3),'| release+0.4s',after.toFixed(3));
  console.log('frames advanced during hold:', Math.round((h2-a1)*30), 'class while holding:', holdingCls);
  console.log('no extra step after release:', Math.abs(after-h2)<1e-6);
  // backwards hold
  await p.mouse.move(0,0);
  const bk=await p.locator('[data-step="-1"]').boundingBox();
  await p.mouse.move(bk.x+bk.width/2, bk.y+bk.height/2); await p.mouse.down();
  await p.waitForTimeout(1200); await p.mouse.up(); await p.waitForTimeout(300);
  const back=await tOf();
  console.log('hold back ->', back.toFixed(3), '(멈춤: 0에서 더 안 내려감)', back>=0);
  // hold the 0.5s button forward
  const nb=await p.locator('[data-nudge="0.5"]').boundingBox();
  await p.mouse.move(nb.x+nb.width/2, nb.y+nb.height/2); await p.mouse.down();
  await p.waitForTimeout(1500); await p.mouse.up(); await p.waitForTimeout(300);
  console.log('hold 0.5s btn ->', (await tOf()).toFixed(3), 'dur 2.0 (끝에서 멈춤)');
  console.log('class cleared:', await p.evaluate(()=>document.querySelectorAll('.holding').length));

  // --- youtube ---
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await oc(p); await p.fill('#inUrl','https://youtu.be/dQw4w9WgXcQ');
  await p.click('#btnAdd'); await p.waitForTimeout(900);
  const yb=await p.locator('[data-step="1"]').boundingBox();
  await p.mouse.move(yb.x+yb.width/2, yb.y+yb.height/2); await p.mouse.down();
  await p.waitForTimeout(1600); await p.mouse.up(); await p.waitForTimeout(300);
  console.log('yt hold ->', await p.evaluate(()=>document.querySelector('#tcNow').textContent));
  console.log('ERRS',JSON.stringify(errs.slice(0,5)));
  await b.close();
})();
