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
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  const box=async sel=>p.$eval(sel, e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}}).catch(()=>null);
  const vis=async sel=>p.locator(sel).isVisible().catch(()=>false);

  // 롱폼
  await oc(p); await p.fill('#inUrl','https://youtu.be/aaaaaaaaaaa'); await oc(p); await p.fill('#inPoint','가 백스윙');
  await p.click('#btnAdd'); await p.waitForTimeout(700);
  console.log('A 재생화면 view=', await p.evaluate(()=>document.body.dataset.view), '전체화면 버튼:', await vis('#btnFull'), '나가기 버튼:', await vis('#btnFullX'));
  console.log('   보통 때 영상칸:', await box('.stage .ratio'), 'pbody:', await vis('.pbody'));

  await p.click('#btnFull'); await p.waitForTimeout(600);
  console.log('B 전체화면 class:', await p.evaluate(()=>document.body.className));
  console.log('   영상칸:', await box('.stage .ratio'), '뷰포트 390x844');
  console.log('   iframe:', await box('#ytHost iframe'));
  console.log('   제목줄/기능칸 숨김:', !(await vis('.phead')), !(await vis('.pbody')), '| 헤더 숨김:', !(await vis('header.top')));
  console.log('   조작막대 보임:', await vis('.pfixed'), await box('.pfixed'), '| ✕ 보임:', await vis('#btnFullX'), await box('#btnFullX'));
  console.log('   프레임 버튼 보임:', await vis('[data-step="1"]'), '| 재생 버튼:', await vis('#btnPlay'), '| 스크러버:', await vis('#scrub'));
  console.log('   scrollW/H:', await p.evaluate(()=>[document.documentElement.scrollWidth, document.documentElement.scrollHeight]));
  await p.screenshot({path:SHOT+'full_yt.png'});

  // 프레임 이동이 전체화면에서도 되는지
  await p.click('[data-step="1"]'); await p.waitForTimeout(300);
  console.log('C 프레임 누른 뒤 시간표시:', await p.$eval('#tcNow', e=>e.textContent.trim()));

  // ✕ 로 나가기
  await p.click('#btnFullX'); await p.waitForTimeout(400);
  console.log('D 나간 뒤 class:', await p.evaluate(()=>document.body.className), '| 기능칸 보임:', await vis('.pbody'), '| 영상칸:', await box('.stage .ratio'));

  // Escape 로 나가기
  await p.click('#btnFull'); await p.waitForTimeout(400);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  console.log('E Escape 뒤 전체화면:', await p.evaluate(()=>document.body.classList.contains('vfull')));

  // 백키는 전체화면만 닫는다 (플레이어에 남아야 한다)
  await p.click('#btnFull'); await p.waitForTimeout(400);
  await p.goBack(); await p.waitForTimeout(500);
  console.log('F 백키 뒤 전체화면:', await p.evaluate(()=>document.body.classList.contains('vfull')), '| view=', await p.evaluate(()=>document.body.dataset.view));
  await p.goBack(); await p.waitForTimeout(500);
  console.log('   한 번 더: view=', await p.evaluate(()=>document.body.dataset.view));

  // 숏츠
  await oc(p); await p.fill('#inUrl','https://www.youtube.com/shorts/sssssssssss'); await oc(p); await p.fill('#inPoint','나 숏츠');
  await p.click('#btnAdd'); await p.waitForTimeout(700);
  await p.click('#btnFull'); await p.waitForTimeout(500);
  console.log('G 숏츠 전체화면 영상칸:', await box('.stage .ratio'), 'scrollW', await p.evaluate(()=>document.documentElement.scrollWidth));
  await p.screenshot({path:SHOT+'full_short.png'});
  await p.click('#btnFullX'); await p.waitForTimeout(300);
  console.log('   나온 뒤 숏츠 영상칸:', await box('.stage .ratio'));

  // 폰 영상
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2500);
  console.log('H 폰 영상 view=', await p.evaluate(()=>document.body.dataset.view));
  await p.click('#btnFull'); await p.waitForTimeout(600);
  console.log('   video 칸:', await box('#locVid'), '| object-fit:', await p.$eval('#locVid', e=>getComputedStyle(e).objectFit), '| readyState:', await p.$eval('#locVid', e=>e.readyState));
  console.log('   캔버스 크기:', await p.$eval('#overlay', e=>[e.width,e.height]), '영상칸:', await box('.stage .ratio'));
  await p.screenshot({path:SHOT+'full_loc.png'});
  await p.click('#btnFullX'); await p.waitForTimeout(300);
  console.log('I 나간 뒤 캔버스:', await p.$eval('#overlay', e=>[e.width,e.height]), '영상칸:', await box('.stage .ratio'));

  // 보관함으로 나가면 전체화면도 풀려야 한다
  await p.click('#btnFull'); await p.waitForTimeout(400);
  await p.evaluate(()=>go('lib')); await p.waitForTimeout(400);
  console.log('J 보관함으로 갔을 때 전체화면:', await p.evaluate(()=>document.body.classList.contains('vfull')), '| 목록 보임:', await vis('#vlist'));
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
