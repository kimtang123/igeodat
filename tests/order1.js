const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
const NOSPACE='가'.repeat(120);
async function W(w,h,tag){
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:w,height:h}});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  let n=0;
  await ctx.route('**/oembed*', r=>{n++; r.fulfill({contentType:'application/json',body:JSON.stringify({title:(n%2? NOSPACE : '아주 긴 레슨 제목 '.repeat(8))})});});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const sw=()=>p.evaluate(()=>document.documentElement.scrollWidth);
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  for(const [u,pt] of [['https://youtu.be/aaaaaaaaaaa','첫째'],['https://youtu.be/bbbbbbbbbbb','둘째'],['https://www.youtube.com/shorts/ccccccccccc','셋째']]){
    await oc(p); await p.fill('#inUrl',u); await oc(p); await p.fill('#inPoint',pt+' 핵심 '+NOSPACE.slice(0,40)); await p.click('#btnAdd'); await p.waitForTimeout(1100);
    if(w<980) await p.click('#btnBack'); await p.waitForTimeout(400);
  }
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2300);
  if(w<980){ await p.click('#btnBack'); await p.waitForTimeout(500); }
  console.log(tag,'보관함 순서:', await p.$$eval('.vcard .t', es=>es.map(e=>e.textContent.slice(0,12))));
  console.log(tag,'scrollW', await sw(), '/ clientW', w);
  // 가장 오래된 것을 다시 열어 봐도 순서가 안 바뀌어야 한다
  const ids=await p.$$eval('[data-open]', es=>es.map(e=>e.dataset.open));
  await p.click('[data-open="'+ids[ids.length-1]+'"]'); await p.waitForTimeout(700);
  console.log(tag,'재생 중 scrollW', await sw());
  if(w<980) await p.click('#btnBack');
  await p.waitForTimeout(500);
  console.log(tag,'다시 본 뒤 순서:', await p.$$eval('.vcard .t', es=>es.map(e=>e.textContent.slice(0,12))));
  console.log(tag,'ERRS',JSON.stringify(errs.slice(0,3)));
  await b.close();
}
(async()=>{ await W(320,700,'[320]'); await W(390,844,'[390]'); await W(1280,900,'[PC]'); })();
