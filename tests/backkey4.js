const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.fulfill({contentType:'application/json',body:JSON.stringify({title:'레슨'})}));
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const view=()=>p.evaluate(()=>document.body.dataset.view);
  const st=()=>p.evaluate(()=>JSON.stringify(history.state));
  // 제스처 백: 가장자리에서 쓸기 -> 페이지에 touchstart 가 먼저 닿은 뒤 뒤로 간다
  async function gestureBack(){
    await p.evaluate(()=>{ const t=new Touch({identifier:1,target:document.body,clientX:2,clientY:400});
      document.body.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[t],changedTouches:[t]}));
      document.body.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[t]})); });
    await p.waitForTimeout(80);
    await p.goBack().catch(()=>{});
    await p.waitForTimeout(450);
  }
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(600);
  await oc(p); await p.fill('#inUrl','https://youtu.be/dQw4w9WgXcQ'); await p.click('#btnAdd'); await p.waitForTimeout(800);
  await p.click('[data-ptab="info"]'); await p.waitForTimeout(250);
  await p.click('#ppane [data-q]'); await p.waitForTimeout(300);
  await p.click('#btnBack'); await p.waitForTimeout(250);
  await p.click('[data-go="practice"]'); await p.waitForTimeout(300);
  await p.click('#qlist [data-open]'); await p.waitForTimeout(700);
  console.log('1 큐 영상:', await view());
  await gestureBack(); console.log('2 제스처백 ->', await view(), '| state', await st());
  await gestureBack(); console.log('3 제스처백 ->', await view(), '| state', await st());
  await gestureBack(); console.log('4 제스처백 -> 확인창', await p.locator('#exitAsk').count(), '| state(비어야 함)', await st());
  // 확인창에서 바로 제스처백 -> 앱이 닫혀야 한다
  { const before=p.url(); await gestureBack();
    const gone = p.url()!==before || await p.evaluate(()=>!document.querySelector('#inUrl')).catch(()=>true);
    console.log('4b 확인창에서 바로 제스처백 -> 떠났나:', gone);
    await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(700);
    await p.click('[data-go="lib"]'); await p.waitForTimeout(200);
    await gestureBack(); console.log('4c 다시 열고 보관함 제스처백 -> 확인창', await p.locator('#exitAsk').count()); }
  // 취소 -> 다시 잡혀야 한다
  await p.click('#exitNo'); await p.waitForTimeout(300);
  console.log('5 취소 -> state', await st(), '| 확인창', await p.locator('#exitAsk').count());
  await gestureBack(); console.log('6 제스처백 -> 확인창', await p.locator('#exitAsk').count(), '| state', await st());
  console.log('7 버튼들:', await p.$$eval('#exitAsk button', es=>es.map(e=>e.id+':'+e.textContent.trim())));
  console.log('7b 안내문:', JSON.stringify((await p.locator('#exitAsk .box p').textContent()).trim()));
  const before=p.url();
  await gestureBack();
  const gone = p.url()!==before || await p.evaluate(()=>!document.querySelector('#inUrl')).catch(()=>true);
  console.log('8 확인창에서 제스처백 -> 앱을 떠났나:', gone);
  console.log('ERRS', JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
