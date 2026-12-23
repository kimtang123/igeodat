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
  const vis=s=>p.locator(s).isVisible().catch(()=>false);
  const boxy=async sel=>p.$eval(sel, e=>{const r=e.getBoundingClientRect();return Math.round(r.y)}).catch(()=>null);
  const list=()=>p.$$eval('.vcard .t', es=>es.map(e=>e.textContent.trim()));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);

  console.log('A 처음: 모달', await vis('#catchModal'), '| 버튼', await vis('#btnCatch'));
  await p.click('#btnCatch'); await p.waitForTimeout(350);
  console.log('B 열었을 때: 모달', await vis('#catchModal'), '| 링크칸', await vis('#inUrl'), '| 폰영상', await vis('label[for="localFile"]'), '| 지금찍기', await vis('label[for="camFile"]'), '| 본문 스크롤 잠금', await p.evaluate(()=>getComputedStyle(document.body).overflow));
  await p.screenshot({path:SHOT+'catch_modal.png'});

  // 바깥 누르면 닫힘
  await p.mouse.click(195, 30); await p.waitForTimeout(300);
  console.log('C 바깥 누름:', await vis('#catchModal'), '| 스크롤', await p.evaluate(()=>getComputedStyle(document.body).overflow));

  // 담기 → 닫히고 플레이어로
  await p.click('#btnCatch'); await p.waitForTimeout(250);
  await p.fill('#inUrl','https://youtu.be/aaaaaaaaaaa'); await p.fill('#inPoint','가 백스윙');
  await p.click('#btnAdd'); await p.waitForTimeout(700);
  console.log('D 담은 직후: 모달', await vis('#catchModal'), '| view=', await p.evaluate(()=>document.body.dataset.view));
  await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('   돌아오면: 모달', await vis('#catchModal'), '| 목록', await list());

  // ★ 목록이 밀리지 않는지 — 담기 창을 열고 닫아도 첫 영상의 y 가 그대로여야 한다
  const y1=await boxy('.vcard');
  await p.click('#btnCatch'); await p.waitForTimeout(300);
  const y2=await boxy('.vcard');
  await p.click('#btnCatchX'); await p.waitForTimeout(300);
  const y3=await boxy('.vcard');
  console.log('E 첫 영상 y: 닫힘', y1, '/ 열림', y2, '/ 다시 닫힘', y3, '→ 안 밀림:', y1===y2 && y2===y3);

  // 백키로 닫기
  await p.click('#btnCatch'); await p.waitForTimeout(300);
  await p.goBack(); await p.waitForTimeout(500);
  console.log('F 백키: 모달', await vis('#catchModal'), '| view=', await p.evaluate(()=>document.body.dataset.view));
  // Esc
  await p.click('#btnCatch'); await p.waitForTimeout(250);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  console.log('G Esc: 모달', await vis('#catchModal'));

  // 폰 영상
  await p.click('#btnCatch'); await p.waitForTimeout(250);
  await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2500);
  console.log('H 폰 영상 담은 뒤: 모달', await vis('#catchModal'), '| view=', await p.evaluate(()=>document.body.dataset.view));
  await p.click('#btnBack'); await p.waitForTimeout(400);

  // 새 카테고리 — 모달 안에 붙어야 보인다
  await p.click('#btnCatch'); await p.waitForTimeout(250);
  await p.selectOption('#inCat','__new'); await p.waitForTimeout(400);
  const inModal=await p.$eval('#newCatRow', e=>!!e.closest('#catchModal')).catch(()=>null);
  console.log('I 새 카테고리 줄: 보임', await vis('#newCatRow'), '| 모달 안', inModal);
  await p.fill('#newCatIn','벙커'); await p.click('#newCatOk'); await p.waitForTimeout(400);
  console.log('   만든 뒤 고른 값:', await p.$eval('#inCat', e=>e.value), '| 모달', await vis('#catchModal'));
  await p.fill('#inUrl','https://youtu.be/ccccccccccc'); await p.fill('#inPoint','다 벙커샷');
  await p.click('#btnAdd'); await p.waitForTimeout(700); await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('   담긴 카테고리:', await p.$$eval('.vcard .tagpill.cat', es=>es.map(e=>e.textContent)));

  for(const w of [320,390,1280]){ await p.setViewportSize({width:w,height:844}); await p.waitForTimeout(200);
    await p.click('#btnCatch'); await p.waitForTimeout(250);
    console.log('J '+w+' 모달 폭', await p.$eval('#catchModal .box', e=>Math.round(e.getBoundingClientRect().width)), '| scrollW', await p.evaluate(()=>document.documentElement.scrollWidth), '| 모달높이', await p.$eval('#catchModal .box', e=>Math.round(e.getBoundingClientRect().height)));
    await p.click('#btnCatchX'); await p.waitForTimeout(200); }
  await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(200);
  await p.screenshot({path:SHOT+'catch_list.png', clip:{x:0,y:0,width:390,height:500}});
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
