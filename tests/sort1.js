const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const SHOT=(()=>{const p=require('path').join(__dirname,'out');require('fs').mkdirSync(p,{recursive:true});return p+require('path').sep;})();
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const list=()=>p.$$eval('.vcard .t', es=>es.map(e=>e.textContent.trim()));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  // 다 담기: 핵심 한 줄이 제목이 된다 (oembed 막음)
  for(const [u,t] of [['https://youtu.be/aaaaaaaaaaa','다 백스윙'],['https://youtu.be/bbbbbbbbbbb','나 임팩트'],['https://youtu.be/ccccccccccc','가 퍼팅']]){
    await oc(p); await p.fill('#inUrl',u); await oc(p); await p.fill('#inPoint',t); await p.click('#btnAdd'); await p.waitForTimeout(600);
    await p.click('#btnBack'); await p.waitForTimeout(300);
  }
  console.log('정렬 버튼:', await p.$$eval('#sortRow button', es=>es.map(e=>e.textContent+(e.getAttribute('aria-pressed')==='true'?'*':''))));
  console.log('A 담은 순:', await list());
  // 가장 먼저 담은 것을 다시 본다
  const ids=await p.$$eval('[data-open]', es=>es.map(e=>e.dataset.open));
  await p.click('[data-open="'+ids[ids.length-1]+'"]'); await p.waitForTimeout(600);
  await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('B 다시 본 뒤에도 담은 순:', await list());
  await p.click('[data-sort="seen"]'); await p.waitForTimeout(400);
  console.log('C 본 순:', await list());
  // 없어진 정렬이 저장돼 있던 경우에도 등록순으로 되돌아가야 한다
  await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('igeodat.v1')); o.sort='stale'; localStorage.setItem('igeodat.v1',JSON.stringify(o));});
  await p.reload(); await p.waitForTimeout(900);
  console.log('D 없어진 정렬 복구:', await p.$$eval('#sortRow button[aria-pressed="true"]', es=>es.map(e=>e.textContent)), await list());
  await p.click('[data-sort="title"]'); await p.waitForTimeout(400);
  console.log('E 가나다:', await list());
  console.log('   눌린 버튼:', await p.$$eval('#sortRow button[aria-pressed="true"]', es=>es.map(e=>e.textContent)));
  // 새로고침해도 기억
  await p.reload(); await p.waitForTimeout(900);
  console.log('F 새로고침 후:', await p.$$eval('#sortRow button[aria-pressed="true"]', es=>es.map(e=>e.textContent)), await list());
  // 검색·카테고리와 같이 써도 되는지
  await p.fill('#inSearch','임팩트'); await p.waitForTimeout(400);
  console.log('G 검색 중:', await list());
  await p.fill('#inSearch',''); await p.waitForTimeout(300);
  console.log('H scrollW', await p.evaluate(()=>document.documentElement.scrollWidth));
  await p.screenshot({path:SHOT+'sort_lib.png', clip:{x:0,y:240,width:390,height:420}});
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
