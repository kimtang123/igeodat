const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const SHOT=(()=>{const p=require('path').join(__dirname,'out');require('fs').mkdirSync(p,{recursive:true});return p+require('path').sep;})();
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const list=()=>p.$$eval('.vcard .t', es=>es.map(e=>e.textContent.trim()));
  const row=()=>p.$$eval('#srcRow button', es=>es.map(e=>e.textContent.trim()+(e.getAttribute('aria-pressed')==='true'?'*':'')));
  const vis=s=>p.locator(s).isVisible().catch(()=>false);
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);

  for(const [u,t] of [['https://youtu.be/aaaaaaaaaaa','가 백스윙'],['https://youtu.be/bbbbbbbbbbb','나 임팩트']]){
    await oc(p); await p.fill('#inUrl',u); await oc(p); await p.fill('#inPoint',t); await p.click('#btnAdd'); await p.waitForTimeout(500);
    await p.click('#btnBack'); await p.waitForTimeout(250);
  }
  console.log('A 유튜브만 있을 때 보기 줄:', await vis('#srcRow'), '| 목록', await list());

  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2500);
  await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('B 폰 영상 담은 뒤 보기 줄:', await vis('#srcRow'), await row());
  console.log('   배지:', await p.$$eval('.thumb .kind', es=>es.map(e=>e.textContent+'|'+e.className)));

  await p.click('[data-src="yt"]'); await p.waitForTimeout(350);
  console.log('C 유튜브:', await row(), await list(), '| 개수표시', await p.$eval('#filtHint',e=>e.textContent));
  await p.click('[data-src="mine"]'); await p.waitForTimeout(350);
  console.log('D 내 영상:', await row(), await list(), '| 개수표시', await p.$eval('#filtHint',e=>e.textContent));

  // 정렬·검색·카테고리와 겹쳐 쓰기
  await p.click('[data-src="all"]'); await p.waitForTimeout(250);
  await p.fill('#inSearch','임팩트'); await p.waitForTimeout(350);
  console.log('E 검색 중 개수:', await row(), await list());
  await p.fill('#inSearch',''); await p.waitForTimeout(250);
  await p.click('[data-src="mine"]'); await p.waitForTimeout(250);
  await p.click('[data-sort="title"]'); await p.waitForTimeout(250);
  console.log('F 정렬 바꿔도 보기 유지:', await row(), await list());

  // 새로고침해도 기억
  await p.reload(); await p.waitForTimeout(1200);
  console.log('G 새로고침 뒤:', await row(), await list());

  // 내 영상만 켠 채 그 영상을 지우면 — 줄이 사라지고 빈 화면이 되면 안 된다
  const id=(await p.$$eval('[data-del]', es=>es.map(e=>e.dataset.del)))[0];
  await p.click('[data-del="'+id+'"]'); await p.waitForTimeout(250);
  await p.click('[data-del="'+id+'"]'); await p.waitForTimeout(600);
  console.log('H 내 영상 지운 뒤 보기 줄:', await vis('#srcRow'), '| 목록', await list());
  await p.reload(); await p.waitForTimeout(1000);
  console.log('   새로고침 뒤에도:', await vis('#srcRow'), '| 목록', await list());

  // 다시 폰 영상을 담으면 줄이 돌아오고, 저장돼 있던 '내 영상'이 되살아난다
  await oc(p); await p.setInputFiles('#localFile', D+'clip_v.mp4'); await p.waitForTimeout(2500);
  await p.click('#btnBack'); await p.waitForTimeout(500);
  console.log('I 다시 담은 뒤:', await vis('#srcRow'), await row(), await list());

  console.log('J scrollW', await p.evaluate(()=>document.documentElement.scrollWidth));
  await p.click('[data-src="all"]'); await p.waitForTimeout(300);
  await p.locator('.pane-list .card').first().screenshot({path:SHOT+'src_lib.png'});
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
