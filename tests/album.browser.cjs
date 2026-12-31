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
  let fixture, previews=0;
  await p.route('**/*', r => {
    const url = new URL(r.request().url());
    if (url.href==='https://drive.google.com/file/d/album-test-only/preview') {
      previews++;
      return r.fulfill({contentType:'text/html',body:'offline'});
    }
    const cb = url.searchParams.get('callback');
    if (/^engsongRoster_[a-z0-9]+$/.test(cb) && url.searchParams.get('p')==='roster')
      return r.fulfill({contentType:'text/javascript',body:cb+'('+JSON.stringify({ok:true,members})+');'});
    if (!url.href.startsWith(root)) return r.abort();
    if (fixture && url.pathname === '/songs-data.js')
      return r.fulfill({contentType:'text/javascript',body:'var D='+JSON.stringify(fixture)+';'});
    const file = path.resolve(dir,url.pathname === '/mix/' ? 'mix/index.html' : url.pathname.slice(1));
    if (!file.startsWith(dir+path.sep) || !fs.existsSync(file)) return r.abort();
    return r.fulfill({path:file});
  });
  await p.addInitScript(() => {
    // Include short-lived cards removed before the album becomes visible.
    window.legacyCards = 0;
    new MutationObserver(changes => {
      for (const change of changes) if (change.target.id === 'list') {
        for (const node of change.addedNodes) if (node.classList?.contains('card')) window.legacyCards++;
      }
    }).observe(document, {childList:true, subtree:true});
    localStorage.setItem('engsong_filt',JSON.stringify({q:'empty search testing hidden filters'}));
    Object.defineProperty(navigator,'share',{value:data=>{window.shared=data;}});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:s=>{window.copied=s;}}});
  });
  const go = file => p.goto(root+file,{waitUntil:'load'});
  const address = name => 'me-'+encodeURIComponent(name)+'.html';
  const checkLayout = async (w, h=844) => {
    await p.setViewportSize({width:w,height:h});
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll('.album,.album-track,.album-name,.album-notes,.album-intro,.album-credit,.album-play,.album-text,.album-find,.album-fields,.album-stats,.album-song-copy')].every(e=>
        !e.clientWidth || (e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().right<=innerWidth+1))), 'Album overflows at '+w);
  };
  // Use an isolated tab and the actual mirror (no playback or sharing leaves the test).
  const alpha = [...members].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
  await go('home.html');
  assert.deepEqual(await p.locator('.member-shelf a').allTextContents(),alpha);
  await p.locator('.member-shelf a').first().click();
  const current = p.locator('.album-artist');
  await current.waitFor();
  assert.deepEqual(await current.locator('option').allTextContents(),alpha);
  if (alpha.length>1) {
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    await p.evaluate(() => window.scrollTo(0,400));
    const y = await p.evaluate(()=>scrollY);
    const drag = async (left, expected) => {
      const pt = await p.evaluate(() => {
        for(let y=185;y<600;y+=10) {
          const node = document.elementFromPoint(295,y);
          if (node.closest('.album') && !node.closest('button,select,input')) return y;
        }
        return 210;
      });
      for(let i=0;i<=9;i++) {
        const x=left ? 295-23*i : 80+23*i;
        await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y:pt}]});
      }
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await p.waitForURL(root+address(expected));
      assert.equal(await current.inputValue(),expected);
      assert.equal(await p.locator('.osbar .club-heart').getAttribute('data-ref'),address(expected));
    };
    await drag(true,alpha[1]);
    await p.locator('.share-current').click();
    assert.equal(await p.evaluate(()=>shared.url),root+address(alpha[1]));
    await drag(false,alpha[0]);
    assert.ok(Math.abs(await p.evaluate(()=>scrollY)-y)<3);
  }
  await p.locator('.osbar .club-heart').click();
  await go('songs.html?source=test');
  await p.locator('#q').fill('');
  await p.waitForFunction(()=>document.querySelectorAll('#list .club-heart').length>=2);
  const ready = p.locator('.card:has(.plink[aria-expanded]) .club-heart').first();
  if (await ready.count()) await ready.click();
  const first = p.locator('.card .club-heart[aria-pressed=false]').first();
  await first.click();
  if (await p.locator('.card .club-heart[aria-pressed=true]').count()===1) await first.click();
  await p.getByRole('link',{name:'查看歌單'}).click();
  await p.waitForURL(root+'songs.html?favorites');
  await p.waitForSelector('.favorite-share');
  assert.equal(await p.locator('.favorite-page').count(),1);
  assert.equal(await p.locator('.favorite-row .plink').count(),2);
  const original = await p.locator('.favorite-row .plink').evaluateAll(all=>all.map(a=>a.href));
  await p.locator('.favorite-share').click();
  const shared = await p.evaluate(()=>window.shared);
  assert.deepEqual(Object.keys(shared),['url']);
  assert.ok(shared.url.startsWith(root+'mix/#v1-') && /^[\w-]{16}$/.test(shared.url.split('#v1-')[1]));
  await p.locator('.favorite-row .club-heart').first().click();
  await p.getByRole('button',{name:'復原',exact:true}).click();
  assert.deepEqual(await p.locator('.favorite-row .plink').evaluateAll(all=>all.map(a=>a.href)),original);
  await p.locator('.favorite-row .club-heart').first().click();
  await p.reload();
  await p.waitForSelector('.favorite-share');
  assert.equal(await p.locator('.favorite-row .plink').count(),1);
  await p.goto(shared.url);
  assert.deepEqual(await p.locator('#list .plink').evaluateAll(all=>all.map(a=>a.href)),original);
  assert.equal(await p.locator('.favorite-page,.album-text,.club-heart,form').count(),0);
  console.log('Album gestures, local favorites and single public playlist link passed');
  for (const m of members) {
    const file=address(m);
    await go(file+'?from=test#local');
    assert.equal(await p.locator('.album-name').innerText(), m);
    assert.equal(await p.evaluate(()=>legacyCards),0);
    assert.equal(await p.locator('meta[property="og:title"]').getAttribute('content'),await p.title());
    assert.ok(await p.locator('.player').isHidden());
    assert.ok(await p.evaluate(() => {
      const rows = D.filter(d=>d.m===INITM && d.link);
      const ordered = rows.filter(d=>d.mvp).concat(rows.filter(d=>!d.mvp));
      return [...document.querySelectorAll('.album-track')].length===ordered.length &&
        ordered.every((r,i)=>{
          const el = document.querySelectorAll('.album-track')[i];
          return el.querySelector('.album-play').getAttribute('href')===new URL(r.link).href &&
            !!el.querySelector('.album-award')===!!r.mvp &&
            !!el.querySelector('.album-refl')===!!r.refl?.trim() &&
            !!el.querySelector('.album-note')===!!r.note?.trim();
        });
    }), 'Unexpected album ordering or text');
    await p.locator('.album-share:visible,.share-current:visible').click();
    assert.equal(await p.evaluate(()=>shared.url),root+file);
    if (p.viewportSize().width<=920) await checkLayout(1024);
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
          (r.link ? a?.href===new URL(r.link).href : !a) && !!el.querySelector('.album-song-copy')===!!r.link &&
          (!r.refl || el.querySelector('.album-refl .album-text')?.textContent===r.refl.trim()) &&
          (!r.note || el.querySelector('.album-note .album-text')?.textContent===r.note.trim());
      });
    }),'History or published feedback mismatch');
    await p.locator('.album-find summary').click();
    await p.locator('.album-playback').selectOption('linked');
    assert.equal(await p.locator('.album-track:visible').count(), await p.evaluate(()=>D.filter(r=>r.m===INITM&&r.link).length));
    await p.locator('.album-clear').click();
    assert.equal(await p.locator('.album-track:visible').count(), await p.evaluate(()=>D.filter(r=>r.m===INITM).length));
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
  assert.equal(await p.evaluate(()=>legacyCards),0);
  await p.locator('.album-find summary').click();
  await p.locator('.album-query').fill('unmatched words for test');
  assert.ok(await p.locator('.album-stats').isVisible());
  assert.equal(await p.locator('.album-track:visible').count(),0);
  await p.locator('.album-share:visible,.share-current:visible').click();
  assert.equal(await p.evaluate(()=>shared.url),root+address(artist));
  await p.locator('.club-back').click();
  await p.waitForFunction(y=>Math.abs(scrollY-y)<2,y);
  assert.ok(await last.isVisible());
  const topArtist=await p.locator('button.membtn').first().innerText();
  await go('board.html#'+encodeURIComponent(topArtist));
  assert.equal(await p.locator('.album-name').innerText(),topArtist);
  await go('board.html#'+encodeURIComponent(artist));
  await p.waitForFunction(name=>document.querySelector('.album-name')?.textContent===name,artist);
  await p.reload();
  assert.equal(await p.locator('.album-name').innerText(),artist);
  assert.equal(await p.evaluate(()=>legacyCards),0);
  await go('board.html#%E0%A4');
  await p.locator('button.membtn').first().waitFor();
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
  await p.locator('.album-song-copy').click();
  const manual = p.locator('.album-track .album-address');
  assert.equal(await manual.inputValue(),m+'｜'+fixture[0].song+'\n'+external);
  assert.ok(await manual.evaluate(e=>e.readOnly && e.selectionStart===0 && e.selectionEnd===e.value.length));
  await p.locator('.album-find summary').click();
  await p.locator('.album-query').fill('only archive');
  assert.equal(await p.locator('.album-track:visible').count(),1);
  assert.equal(await p.locator('.album-song-copy:visible,.album-play:visible').count(),0);
  await checkLayout(320);
  // Filtering searches the whole album, including unopened sections, without reloading a matching player.
  const drive='https://drive.google.com/file/d/album-test-only/view?usp=sharing';
  fixture=[
    {m,s:'2026 Q4',song:'River - River',t:'夏天',link:external,mvp:true},
    {m,s:'2026 Q4',song:'Sea',t:' 夏天 ',link:external},
    {m,s:'2026 Q3',song:'Road',t:'遠方',link:external},
    {m,s:'2026 Q3',song:'Garden - Jessie Lee',t:'回憶',link:drive,refl:'my thoughts',note:'written feedback'},
    {m,s:'2021 Q1',song:'Long ago',t:'回憶'},
    {m,s:'2021 Q1',song:'I’m  Home',t:'夏天'},
    {m:'Somebody else',s:'2025 Q4',song:'Elsewhere',t:'回憶',link:external}
  ];
  // A direct search must neither autoplay nor put the query in a link.
  await go('home.html');
  const search=p.locator('.find-text');
  await search.fill('ＪＥＳＳＩＥ 回憶');
  assert.equal(await p.locator('.home-hit').count(),1);
  assert.ok(await p.locator('.player').isHidden());
  assert.equal(await p.locator('iframe').count(),0);
  const hit = p.locator('.home-hit');
  assert.equal(await hit.locator('.club-artist').getAttribute('href'),address(m));
  await hit.locator('.club-artist').click();
  await p.waitForURL(root+address(m));
  await p.goBack({waitUntil:'load'});
  assert.equal(await search.inputValue(),'ＪＥＳＳＩＥ 回憶');
  await hit.locator('.hit-title').click();
  await p.waitForSelector('.club-audio iframe');
  assert.ok(await p.locator('.player').isVisible());
  assert.equal(await p.locator('#npgo').getAttribute('href'),drive);
  await p.locator('.hide-player').click();
  assert.ok(await p.locator('.player').isHidden());
  assert.equal(await p.locator('iframe').count(),0);
  assert.equal(previews,1);
  previews=0;
  await search.fill('nothing to find');
  assert.match(await p.locator('.search-status').textContent(),/找不到/);
  await p.locator('.find-clear').click();
  assert.ok(await p.locator('.member-shelf').isVisible());
  assert.equal(p.url(),root+'home.html');
  // The public list and both album routes use the same matching and eligibility rules.
  await go('songs.html');
  await p.locator('.archive-search .find-clear').click();
  assert.ok(await p.locator('.player').isHidden());
  assert.deepEqual(await p.locator('#list .card').evaluateAll(cards=>cards.map(c=>!!c.querySelector('.plink'))),
    [true,true,true,true,true,false,false]);
  await p.locator('.filter-toggle').click();
  const formats=p.locator('.filter-sheet [aria-label=依播放方式篩選]');
  await formats.selectOption('linked');
  assert.equal(await p.locator('#list a.plink').count(),5);
  await formats.selectOption('inline');
  assert.equal(await p.locator('#list a.plink').count(),1);
  assert.equal(await p.locator('#list a.plink').getAttribute('href'),drive);
  assert.match(await p.locator('.filter-done').textContent(),/1 首/);
  await p.locator('.filter-done').click();
  assert.ok(await p.locator('.filter-toggle.has-filter').isVisible());
  await p.locator('#q').fill('  ＪＥＳＳＩＥ  回憶');
  assert.equal(await p.locator('#list .card').count(),1);
  await p.locator('#q').fill('Only an external song');
  assert.match(await p.locator('.emptySongs').innerText(),/可站內聽/);
  await p.locator('.emptySongs button').click();
  assert.equal(await formats.inputValue(),'');
  assert.equal(await p.locator('#list .card').count(),fixture.length);
  await p.locator('#q').fill('夏天');
  await p.locator('.filter-toggle').click();
  await formats.selectOption('linked');
  await p.locator('.filter-reset').click();
  assert.equal(await p.locator('#q').inputValue(),'夏天');
  assert.equal(await p.locator('#list .card').count(),3);
  assert.equal(await formats.inputValue(),'');
  assert.ok(await p.locator('.filter-sheet').isHidden());
  assert.ok(await p.evaluate(()=>!document.documentElement.classList.contains('filter-open')));
  await p.locator('.archive-search .find-clear').click();
  assert.equal(await p.locator('.club-audio iframe').count(),0);
  await go(address(m)+'?from=test#local');
  await p.locator('.album-find summary').click();
  const query=p.locator('.album-query'), season=p.locator('.album-season');
  const titles=()=>p.locator('.album-track:visible h3').allTextContents();
  assert.equal(await p.locator('.album-stats').innerText(),'6 首 · 3 個主題 · 4 首有連結');
  assert.deepEqual(await season.locator('option').allTextContents(),['全部季別','2026 Q4','2026 Q3','2021 Q1']);
  const mode=p.locator('.album-playback');
  await mode.selectOption('inline');
  assert.deepEqual(await titles(),['Garden - Jessie Lee']);
  assert.equal(await p.locator('iframe').count(),0);
  await query.fill('  回憶　ＪＥＳＳＩＥ  ');
  assert.deepEqual(await titles(),['Garden - Jessie Lee']);
  await mode.selectOption('');
  await query.fill('  ＪＥＳＳＩＥ  ');
  assert.deepEqual(await titles(),['Garden - Jessie Lee']);
  await p.locator('.album-song-copy:visible').click();
  assert.equal(await p.evaluate(()=>copied),m+'｜Garden - Jessie Lee\n'+drive);
  assert.equal(await p.locator('iframe').count(),0);
  await p.locator('.album-track:visible h3').click();
  await p.waitForSelector('#club-work-player iframe');
  await query.fill('回憶');
  assert.deepEqual(await titles(),['Garden - Jessie Lee','Long ago']);
  await season.selectOption('2026 Q3');
  assert.deepEqual(await titles(),['Garden - Jessie Lee']);
  assert.equal(await p.locator('#club-work-player iframe:visible').count(),1);
  await season.selectOption('2021 Q1');
  assert.deepEqual(await titles(),['Long ago']);
  assert.equal(await p.locator('.album-collection:visible .album-track').count(),1);
  await query.fill("I'm Home");
  assert.deepEqual(await titles(),['I’m  Home']);
  await query.fill('回憶');
  assert.equal(await p.locator('#club-work-player').count(),0);
  assert.equal(previews,1);
  await p.locator('.album-playback').selectOption('linked');
  assert.match(await p.locator('.album-stats').innerText(),/找不到作品/);
  await p.locator('.album-clear').click();
  assert.deepEqual(await titles(),['River - River','Sea','Road','Garden - Jessie Lee']);
  assert.ok(await query.evaluate(e=>document.activeElement===e));
  assert.equal(await season.inputValue(),'');
  assert.equal(await p.locator('.album-playback').inputValue(),'');
  assert.match(await p.locator('.album-collection > summary').last().innerText(), /歷年紀錄\s+2 首/);
  await p.locator('.album-collection > summary').last().click();
  assert.deepEqual(await titles(),['River - River','Sea','Road','Garden - Jessie Lee','Long ago','I’m  Home']);
  await p.locator('.album-collection > summary').last().click();
  assert.equal(await p.locator('.album-collection[open]').count(),0);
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
  assert.equal(await p.locator('.album-find').count(),0);
  assert.deepEqual(errors,[]);
  console.log(members.length+' member albums, six widths, 200%, text, search, seasons, player, copy, fallback, history, unsafe link and empty states passed');
  await ctx.close();
}
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-background-networking','--disable-extensions','--no-default-browser-check']});
  try {await test(b);} finally {await b.close();}
})().catch(e=>{console.error(e.name,e.message.slice(0,160),e.stack.split('\n').find(l=>l.includes('at test')));process.exitCode=1;});
