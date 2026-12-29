'use strict';
// Run only against a local mirror. Never contact a music service or share anything.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = 'https://test.invalid/';
const dir = path.resolve(process.argv[2] || 'out');
const members = JSON.parse(fs.readFileSync(path.join(dir,'home.html'),'utf8').match(/,MEMBERS=(\[[^\]]*\])/)[1]);
async function test(browser) {
  const ctx = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',offline:true});
  const p = await ctx.newPage();
  p.setDefaultTimeout(3500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.name));
  let fixture;
  await p.route('**/*', r => {
    const url = new URL(r.request().url());
    const cb = url.searchParams.get('callback');
    if (/^engsongRoster_[a-z0-9]+$/.test(cb) && url.searchParams.get('p')==='roster')
      return r.fulfill({contentType:'text/javascript',body:cb+'('+JSON.stringify({ok:true,members})+');'});
    if (!url.href.startsWith(root)) return r.abort();
    if (fixture && url.pathname === '/songs-data.js')
      return r.fulfill({contentType:'text/javascript',body:'var D='+JSON.stringify(fixture)+';'});
    const file = path.resolve(dir,url.pathname.slice(1));
    if (!file.startsWith(dir+path.sep) || !fs.existsSync(file)) return r.abort();
    return r.fulfill({path:file});
  });
  await p.addInitScript(() => {
    localStorage.setItem('engsong_filt',JSON.stringify({q:'empty search testing hidden filters'}));
    Object.defineProperty(navigator,'share',{value:data=>{window.shared=data;}});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:s=>{window.copied=s;}}});
  });
  const go = file => p.goto(root+file,{waitUntil:'load'});
  const address = name => 'me-'+encodeURIComponent(name)+'.html';
  const checkLayout = async (w, h=844) => {
    await p.setViewportSize({width:w,height:h});
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll('.album,.album-track,.album-name,.album-notes,.album-intro,.album-credit,.album-play,.album-text')].every(e=>
        !e.clientWidth || (e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().right<=innerWidth+1))), 'Album overflows at '+w);
  };
  for (const m of members) {
    const file=address(m);
    await go(file+'?from=test#local');
    assert.equal(await p.locator('.album-name').innerText(), m);
    assert.equal(await p.locator('meta[property="og:title"]').getAttribute('content'),await p.title());
    assert.ok(await p.locator('.player').isHidden());
    assert.ok(await p.evaluate(() => {
      const rows = D.filter(d=>d.m===INITM && d.link);
      const ordered = rows.filter(d=>d.mvp).concat(rows.filter(d=>!d.mvp));
      return [...document.querySelectorAll('.album-track')].length===Math.min(3,ordered.length) &&
        ordered.slice(0,3).every((r,i)=>{
          const el = document.querySelectorAll('.album-track')[i];
          return el.querySelector('.album-play').getAttribute('href')===new URL(r.link).href &&
            !!el.querySelector('.album-award')===!!r.mvp &&
            !!el.querySelector('.album-refl')===!!r.refl?.trim() &&
            !!el.querySelector('.album-note')===!!r.note?.trim();
        });
    }), 'Unexpected album ordering or text');
    await p.locator('.album-share').click();
    assert.equal(await p.evaluate(()=>shared.url),root+file);
    await p.locator('.album-copy').click();
    assert.equal(await p.evaluate(()=>copied),root+file);
    for (const summary of await p.locator('.album-collection>summary').all()) await summary.click();
    await p.waitForFunction(()=>document.querySelectorAll('.album-track').length===D.filter(r=>r.m===INITM).length);
    assert.ok(await p.evaluate(()=>{
      const rows=D.filter(r=>r.m===INITM);
      const expected=rows.filter(r=>r.link&&r.mvp).concat(rows.filter(r=>r.link&&!r.mvp),rows.filter(r=>!r.link));
      return [...document.querySelectorAll('.album-track')].every((el,i)=>{
        const r=expected[i], a=el.querySelector('.album-play');
        return el.querySelector('h3').textContent===(r.song||'未命名作品') &&
          (r.link ? a?.href===new URL(r.link).href : !a) &&
          (!r.refl || el.querySelector('.album-refl .album-text')?.textContent===r.refl.trim()) &&
          (!r.note || el.querySelector('.album-note .album-text')?.textContent===r.note.trim());
      });
    }),'History or published feedback mismatch');
    for (const w of [320,360,390,768,1024,1440]) await checkLayout(w);
  }
  await go('board.html');
  await checkLayout(320,568);
  const last=p.locator('button.membtn').last();
  await last.scrollIntoViewIfNeeded();
  const y=await p.evaluate(()=>scrollY);
  assert.ok(y>0);
  const artist=await last.innerText();
  await last.click();
  assert.equal(await p.locator('.album-name').innerText(),artist);
  await p.locator('.album-share').click();
  assert.equal(await p.evaluate(()=>shared.url),root+address(artist));
  await p.locator('.club-back').click();
  await p.waitForFunction(y=>Math.abs(scrollY-y)<2,y);
  assert.ok(await last.isVisible());
  const m=members[0];
  const external='https://music.invalid/1';
  fixture=[
    {m, song:'Example '.repeat(34),link:external,refl:'Hello '.repeat(80),note:'<img src=x> text'},
    {m, song:'Only archive',link:'javascript:void(0)',mvp:true},
    {m:'Somebody else', song:'Not mine',link:external,mvp:true}
  ];
  await go(address(m));
  assert.equal(await p.locator('.album-play').count(),1);
  assert.equal(await p.locator('.album-intro h2').innerText(),'從這首開始');
  for (const type of ['refl','note']) {
    const d=p.locator('.album-'+type);
    assert.ok(await d.locator('div').isHidden());
    await d.locator('summary').click();
    assert.ok(await d.locator('div').isVisible());
  }
  assert.equal(await p.locator('.album-text img').count(),0);
  await p.locator('.club-range').evaluate(el=>{el.value=200;el.dispatchEvent(new Event('input'));});
  for (const w of [320,360,390,768,1024,1440]) await checkLayout(w);
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await p.locator('.album-copy').click();
  assert.equal(await p.locator('.album-address').inputValue(),root+address(m));
  assert.ok(await p.locator('.album-address').isVisible());
  fixture=[
    {m,song:'Short',link:'https://joyparty.app.link/e/example'},
    {m,song:'Web',link:'https://party-work-share.fe.joyparty.tw/?feedId=sample'},
    {m,song:'Archive',t:'  <b>回憶</b> ' + '長主題'.repeat(25)},
    {m,song:'Empty theme',t:'  '}
  ];
  await go(address(m));
  for (const [i,entry] of fixture.slice(0,2).entries()) {
    const link=p.locator('.album-play').nth(i);
    assert.match(await link.getAttribute('aria-label'),/全民 Party/);
    assert.equal(await link.getAttribute('href'),entry.link);
  }
  await p.locator('.album-collection > summary').click();
  // The collection renders on the asynchronous details toggle event.
  await p.locator('.album-theme').first().waitFor({state:'attached'});
  assert.equal(await p.locator('.album-theme').count(),1);
  assert.equal(await p.locator('.album-theme').textContent(), '主題｜'+fixture[2].t.trim());
  assert.equal(await p.locator('.album-theme b,.album-collection .album-play').count(),0);
  await checkLayout(320,568);
  fixture=[{m, song:'No link'}];
  await go(address(m));
  assert.equal(await p.locator('.album-play').count(),0);
  assert.ok(await p.locator('.album-collection').isVisible());
  fixture=[];
  await go(address(m));
  assert.match(await p.locator('.album-empty').innerText(),/第一首/);
  assert.deepEqual(errors,[]);
  console.log(members.length+' member albums, published text, six widths, 200%, share fallbacks, history, unsafe link and empty states passed');
  await ctx.close();
}
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-background-networking','--disable-extensions','--no-default-browser-check']});
  try {await test(b);} finally {await b.close();}
})().catch(e=>{console.error(e.name,e.message.slice(0,160),e.stack.split('\n').find(l=>l.includes('at test')));process.exitCode=1;});
