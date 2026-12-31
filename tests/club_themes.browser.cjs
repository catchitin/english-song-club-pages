'use strict';
// Test a local copy of published HTML. Never click or send requests to a live service.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir = path.resolve(process.argv[2] || 'out');
const root = 'https://club.invalid/';
const files = fs.readdirSync(dir).filter(name => name.endsWith('.html') &&
  fs.readFileSync(path.join(dir, name), 'utf8').includes('data-club-themes='));
const names = ['蜂狂地瓜', '翡翠花園', '銀灰黑膠', '兔然開唱', '莓好電台', '橙光樂團', '奶油圓點', '霓虹星夜'];
const styles = ['garden', 'forest', 'wagtail', 'forest-rabbit', 'berry', 'orange', 'light', 'dark'];
const members = JSON.parse(fs.readFileSync(path.join(dir, 'home.html'), 'utf8').match(/,MEMBERS=(\[[^\]]*\])/)[1]);

async function check(browser) {
  const context = await browser.newContext({viewport:{width:390,height:844}, reducedMotion:'reduce'});
  const p = await context.newPage();
  p.setDefaultTimeout(4000);
  const failures = [];
  let blockCatalog = false, catalogRequests = 0;
  p.on('pageerror', e => failures.push(e.name));
  await p.context().route('**/*', route => {
    const url = new URL(route.request().url());
    const cb = url.searchParams.get('callback');
    if (url.href === 'https://chat.invalid/share') {
      return route.fulfill({contentType:'text/html',body:'<a href="'+root+'rules.html">Club</a>'});
    }
    if (url.searchParams.get('p') === 'roster' && /^engsongRoster_[a-z0-9]+$/.test(cb)) {
      return route.fulfill({contentType:'text/javascript',body:cb+'('+JSON.stringify({ok:true,members})+');'});
    }
    if (url.origin + '/' !== root) return route.abort();
    if (url.pathname === '/songs-data.js') {
      catalogRequests++;
      if (blockCatalog) return route.abort();
    }
    const target = path.resolve(dir, url.pathname === '/looks/' ? 'looks/index.html' : url.pathname.slice(1));
    if (!target.startsWith(dir + path.sep) || !fs.existsSync(target)) {
      if (url.pathname !== '/favicon.ico') failures.push('asset');
      return route.abort();
    }
    return route.fulfill({path:target});
  });
  // An old light or dark preference must not change the default of the new picker.
  await p.addInitScript(() => { try { localStorage.setItem('engsong_theme', 'dark'); } catch (_) {} });
  const go = file => p.goto(root + file, {waitUntil:'load',timeout:12000});
  const picked = () => p.evaluate(() => document.documentElement.dataset.club);
  const open = p.locator('.club-trigger');
  const menu = p.locator('.club-menu-button');
  const drawer = p.locator('dialog.club-drawer');
  const back = p.locator('.club-back');
  const quick = drawer.locator('[data-group=appearance]:visible, .compact-open:visible');
  const tab = id => drawer.locator('[data-group="'+id+'"]');
  async function navigate(section) {
    await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    if (await tab('listen').isVisible()) await tab(['rules','more'].includes(section)?'club':'listen').click();
    await drawer.locator('a[data-v="'+section+'"]').click();
  }
  async function choose(style) {
    const small = await menu.isVisible();
    if (small) { await menu.click(); await quick.click(); }
    else await open.click();
    await p.locator('.club-option[data-look="'+style+'"]').click();
    if (small) await drawer.locator('.club-drawer-close').click();
    assert.equal(await picked(), style);
    assert.equal(await p.locator('.club-option[aria-pressed=true]').count(), 1);
    assert.equal(await p.locator('body').evaluate(b => b.classList.contains('light')),style==='light');
    assert.equal(await open.getAttribute('aria-expanded'), 'false');
  }
  assert.ok(files.length >= 11);
  // WebViews without the Navigation API must never return to the external link.
  const legacy = await p.context().newPage();
  legacy.setDefaultTimeout(4000);
  await legacy.addInitScript(() => Object.defineProperty(window, 'navigation', {value:undefined}));
  await legacy.goto('https://chat.invalid/share');
  await legacy.locator('a').click();
  const oldBack = legacy.locator('.club-back');
  assert.ok(await oldBack.isDisabled());
  assert.ok(await legacy.locator('.club-next').isDisabled());
  assert.ok(await legacy.locator('.club-bottom').isHidden());
  await legacy.locator('.club-brand').click();
  await legacy.waitForURL(root+'home.html');
  assert.ok(await oldBack.isEnabled());
  assert.ok(await legacy.locator('.club-next').isDisabled());
  await legacy.locator('.club-menu-button').click();
  await legacy.locator('.club-drawer [data-v="appreciate"]').click();
  await legacy.waitForURL(root+'appreciate.html');
  await legacy.reload();
  assert.equal(await oldBack.innerText(), '上一頁');
  await oldBack.click();
  await legacy.waitForURL(root+'home.html');
  await legacy.locator('.club-next').click();
  await legacy.waitForURL(root+'appreciate.html');
  assert.ok(await legacy.locator('.club-next').isDisabled());
  await oldBack.click();
  await legacy.waitForURL(root+'home.html');
  await legacy.locator('.club-menu-button').click();
  await legacy.locator('[data-group=club]').click();
  await legacy.locator('.club-drawer [data-v="rules"]').click();
  await legacy.waitForURL(root+'rules.html');
  assert.ok(await legacy.locator('.club-next').isDisabled());
  await legacy.close();
  await go('rules.html');
  const next = p.locator('.club-next');
  const homeKey = p.locator('.club-home');
  assert.deepEqual(await p.locator('.club-bottom > *').allTextContents(), ['上一頁','首頁','下一頁']);
  assert.ok(await back.isDisabled() && await next.isDisabled());
  assert.ok(await p.locator('.club-bottom').isHidden());
  await p.locator('.club-brand').click();
  await p.waitForURL(root+'home.html');
  assert.ok(await back.isEnabled() && await next.isDisabled());
  assert.ok(await back.isVisible() && await homeKey.isVisible() && await next.isHidden());
  await back.click();
  await p.waitForURL(root+'rules.html');
  assert.ok(await back.isDisabled() && await next.isEnabled());
  assert.ok(await back.isHidden() && await homeKey.isVisible() && await next.isVisible());
  await next.click();
  await p.waitForURL(root+'home.html');
  assert.ok(await next.isDisabled());
  for (const file of ['index.html', 'songs.html']) {
    await go(file);
    assert.equal(await picked(), 'garden');
    assert.equal(await open.getAttribute('data-look'), 'garden');
    assert.equal(await p.evaluate(() => localStorage.getItem('engsong_club_look_v1')), null);
  }
  for (const old of ['rock', 'wagtail']) {
    await p.evaluate(value => localStorage.setItem('engsong_club_look_v1', value), old);
    await go('home.html');
    assert.equal(await picked(), 'wagtail');
    assert.equal(await p.locator('.club-option[aria-pressed=true]').textContent(), '銀灰黑膠');
    assert.ok(await p.locator('.club-feature .club-judge').isVisible());
    const player = p.locator('.player a.plink .ptx').first();
    if (await player.count()) assert.equal(await player.evaluate(el => getComputedStyle(el).color), 'rgb(255, 253, 248)');
    assert.equal(await p.evaluate(() => localStorage.getItem('engsong_club_look_v1')), 'wagtail');
    await go('songs.html');
    assert.equal(await picked(), 'wagtail');
  }
  await p.evaluate(() => localStorage.removeItem('engsong_club_look_v1'));
  await go('appreciate.html?theme=light');
  assert.equal(await picked(), 'garden');
  assert.deepEqual(await p.locator('.club-option').allTextContents(), names);
  await p.setViewportSize({width:1120,height:820});
  await open.focus();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Escape');
  assert.equal(await open.getAttribute('aria-expanded'), 'false');
  await p.setViewportSize({width:390,height:844});
  await choose('forest');
  const previousWeek = await p.locator('#ctl select option').evaluateAll(options => options.find(o => o.value)?.value);
  const hash = previousWeek ? '#' + encodeURIComponent(previousWeek) : '';
  await go('appreciate.html?theme=light' + hash);
  assert.equal(await picked(), 'forest');
  assert.equal(await p.locator('.club-current').textContent(), '蜂狂地瓜');
  assert.equal(await open.getAttribute('aria-label'),'換造型，目前為蜂狂地瓜');
  const review = () => p.evaluate(() => [location.hash, document.querySelector('#ctl select')?.value,
    ...Array.from(document.querySelectorAll('#list .card'), el => [el.textContent, el.querySelector('a.plink')?.href])]);
  const before = await review();
  await p.evaluate(() => { window.originalReviews = [...document.querySelectorAll('#list .card')]; });
  const summary = p.locator('.club-size summary');
  const range = p.locator('.club-range');
  const font = selector => p.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  const note = '#list .card .rtext, #list .card .note, #list .card .song';
  const initialSize = await font(note);
  const headingSize = await font('.club-back');
  await menu.click();
  await quick.click();
  await range.press('End');
  assert.equal(await range.inputValue(), '200');
  assert.equal(await font(note), 2 * initialSize);
  assert.equal(await font('.club-back'), headingSize);
  assert.ok(await p.locator('.club-size-step').last().isDisabled());
  await range.press('ArrowLeft');
  assert.equal(await range.inputValue(), '195');
  await p.locator('.club-size-step').last().click();
  assert.equal(await range.inputValue(), '200');
  await drawer.locator('.club-drawer-close').click();
  assert.ok(JSON.stringify(before) === JSON.stringify(await review()), 'Sizing reset the review');
  await p.setViewportSize({width:1280,height:850});
  await p.locator('.osbar .club-size summary').click();
  await range.press('Home');
  assert.equal(await range.inputValue(), '60');
  assert.ok(await p.locator('.club-size-step').first().isDisabled());
  const smallDesktopText = await font(note);
  await range.press('ArrowRight');
  assert.equal(await range.inputValue(), '65');
  await p.locator('.club-size-reset').click();
  assert.equal(await range.inputValue(), '100');
  assert.ok(Math.abs(smallDesktopText - .6 * await font(note)) < .05);
  await p.keyboard.press('Escape');
  await p.setViewportSize({width:390,height:844});
  assert.equal(await font(note), initialSize);
  for (const style of styles) {
    await choose(style);
    if (style === 'berry' || style === 'orange') {
      assert.ok(await p.evaluate(id => {
        const art = getComputedStyle(document.querySelector('#ttl'), '::after').backgroundImage;
        const family = id === 'berry' ? 'garden' : 'forest';
        const colors = id === 'berry' ? ['rgb(140, 32, 91)', 'rgb(255, 173, 188)'] : ['rgb(172, 57, 46)', 'rgb(255, 187, 125)'];
        const decoration = getComputedStyle(document.querySelector(id === 'berry' ? '#sub' : '.osbar'),
          id === 'berry' ? '::after' : '::before').backgroundImage;
        return art.includes('/'+family+'/symbol-15.svg') && art.includes('/'+family+'/symbol-16.svg') &&
          decoration.includes(id === 'berry' ? 'garden.svg' : 'forest-wagtail.svg') &&
          getComputedStyle(document.body).backgroundImage.includes(colors[0]) &&
          getComputedStyle(document.querySelector('.card.rv .song')).backgroundColor === colors[1];
      }, style), 'Review artwork or label missing in '+style);
      if (previousWeek) assert.equal(await p.locator('#ttl').getAttribute('data-edition'),previousWeek.replace('Q',' Q').replace('-',' · '));
    }
    if (style === 'wagtail') {
      // The old player link transitions from the previous theme's background.
      await p.locator('.card.rv a.plink').first().evaluate(el =>
        Promise.all(el.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished)));
      assert.ok(await p.locator('#ttl').evaluate(e => getComputedStyle(e, '::before').backgroundImage.includes('wagtail.svg')));
      assert.ok(await p.evaluate(() => ['body', '.card.rv', '.note', '.wkhead', '.wktab.on'].every(selector => {
        const el = document.querySelector(selector);
        if (!el) return true;
        const [r,g,b] = getComputedStyle(el).backgroundColor.match(/\d+/g).map(Number);
        if (selector === '.wktab.on') return r > g && g > b && r < 90;
        return r >= 240 && r > g && g > b && b >= 225;
      })), 'Warm reading surfaces or selected week contrast');
      assert.equal(await p.locator('.card.rv .song').first().evaluate(el=>getComputedStyle(el).color),'rgb(52, 37, 30)');
      assert.equal(await p.locator('.card.rv a.plink').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(162, 65, 36)');
      assert.ok(await p.evaluate(() => ['#ttl','.wktab .wt1','.wktab .wt2','.card.rv .song','.card.rv .rvname a','.card a.plink .ptx','.note .rtext']
        .every(selector => !document.querySelector(selector) || Number(getComputedStyle(document.querySelector(selector)).fontWeight) <= 500)));
    }
    await menu.click();
    assert.equal(await drawer.locator('a[aria-current=page]').getAttribute('data-v'), 'appreciate');
    const targets = links => links.map(a => [a.dataset.v, a.href]).sort();
    assert.deepEqual(await drawer.locator('a[data-v]:not([data-v=shuffle],[data-v=hotThemes],[data-v=saved])').evaluateAll(targets),
      await p.locator('#nav a').evaluateAll(targets));
    assert.deepEqual(await drawer.locator('.rail .category').allTextContents(),['聽歌','社員','收藏','外觀','榜單','社務']);
    assert.deepEqual(await drawer.locator('#club-part-listen a').allTextContents(),['隨機聽一首','首頁','全部作品','每週最新']);
    const checkRows = () => drawer.locator('a:visible,button:visible').evaluateAll(items=>items.every(a=>a.offsetHeight>=44 && a.scrollWidth<=a.clientWidth+1));
    assert.ok(await checkRows(),style+' listening');
    assert.ok(await drawer.locator('.rail svg[aria-hidden=true]').count()===6);
    const albums=drawer.locator('.roster a');
    const namesSorted=[...members].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
    assert.deepEqual(await albums.evaluateAll(all=>all.map(a=>[a.dataset.artist,a.href,a.target])),
      namesSorted.map(n=>[n,root+'me-'+encodeURIComponent(n)+'.html','_blank']));
    assert.ok(await drawer.evaluate(d => {
      const active = getComputedStyle(d.querySelector('[aria-current]'));
      const label = d.querySelector('.club-drawer-head b');
      return active.backgroundColor !== getComputedStyle(d).backgroundColor &&
        label.offsetHeight <= parseFloat(getComputedStyle(label).lineHeight) + 1 && d.scrollWidth <= d.clientWidth;
    }), 'Drawer selection, title or width failed for '+style);
    await tab('members').click();
    assert.ok(await checkRows(),style+' albums');
    await tab('charts').click();
    assert.ok(await checkRows(),style+' charts');
    await tab('club').click();
    assert.ok(await checkRows(),style+' club');
    await quick.click();
    assert.ok(await checkRows(),style+' settings');
    assert.deepEqual(await drawer.locator('.club-option').allTextContents(), names);
    assert.equal(await drawer.locator('.club-option[aria-pressed=true]').getAttribute('data-look'), style);
    await drawer.locator('.helper-launch').click();
    assert.equal(await drawer.locator('.helper-gallery figure').count(),3);
    await p.keyboard.press('Escape');
    assert.ok(await drawer.isVisible());
    assert.ok(await drawer.locator('.helper-gallery').isHidden());
    const other = style === 'garden' ? 'forest' : 'garden';
    await drawer.locator('[data-look="'+other+'"].club-option').click();
    assert.equal(await picked(), other);
    assert.equal(await open.getAttribute('data-look'), other);
    await drawer.locator('.club-option[data-look="'+style+'"]').click();
    assert.equal(await p.evaluate(() => localStorage.getItem('engsong_club_look_v1')), style);
    assert.equal(await p.locator('#club-options').count(), 1);
    await p.keyboard.press('Escape');
    await drawer.waitFor({state:'hidden'});
    assert.ok(await menu.evaluate(btn => document.activeElement === btn));
    assert.ok(await p.evaluate(() => window.originalReviews.every((n,i) => n === document.querySelectorAll('#list .card')[i])));
    assert.ok(JSON.stringify(before) === JSON.stringify(await review()), 'Switching reset the review');
  }
  await p.setViewportSize({width:320,height:568});
  await go('more.html');
  await menu.click();
  assert.ok(await drawer.locator('a[aria-current=page]').evaluate(a => {
    const close = document.querySelector('.club-drawer-close').getBoundingClientRect();
    const row = a.getBoundingClientRect();
    return close.top >= 0 && close.bottom <= row.top && row.bottom <= innerHeight;
  }), 'Active destination or close button out of view on short screens');
  await drawer.locator('.club-drawer-close').click();
  await p.setViewportSize({width:390,height:844});
  await go('songs.html');
  assert.equal(await picked(),'dark');
  const q = p.locator('#q');
  const term = await p.locator('.song').first().evaluate(el => el.innerText.trim().split(/\s+/)[0]);
  await q.fill(term);
  const count = await p.locator('#list .card').count();
  await menu.click();
  await p.keyboard.press('Escape');
  await drawer.waitFor({state:'hidden'});
  for (const style of ['berry','orange','wagtail','garden']) {
    await choose(style);
    assert.ok(await q.inputValue() === term);
    assert.equal(await p.locator('#list .card').count(), count);
  }
  await q.fill('');
  const more = p.locator('.note .more').first();
  if (await more.count()) {
    await more.click();
    for (const style of ['berry','orange','wagtail','forest']) {
      await choose(style);
      assert.ok(await p.locator('.note .exp:checked').count() >= 1);
    }
  }
  for (const section of ['home','songs','home']) {
    await navigate(section);
    await p.waitForFunction(v => document.documentElement.dataset.clubView === v, section);
    assert.equal(await p.locator('.club-recent').count(), section === 'home' ? 1 : 0);
  }
  assert.ok(await p.evaluate(() => {
    const urls = s => Array.from(document.querySelectorAll(s), a => a.href);
    return JSON.stringify(urls('.club-raw a:not(.club-artist)')) === JSON.stringify(urls('.club-track a.club-record'));
  }));
  // The browser masks real history. Give the same selectors an equivalent test class.
  const colors = () => p.locator('.club-track a, .club-all, .club-jump')
    .evaluateAll(links => links.map(a => getComputedStyle(a).color));
  const original = await colors();
  await p.evaluate(() => {
    for (const sheet of document.styleSheets) {
      if (!sheet.href?.startsWith(location.origin)) continue;
      for (const rule of sheet.cssRules) {
        if (rule.selectorText?.includes(':visited'))
          rule.selectorText = rule.selectorText.replaceAll(':visited', '.fixture-visited');
      }
    }
    document.querySelectorAll('a[href]').forEach(a => a.classList.add('fixture-visited'));
  });
  assert.deepEqual(await colors(), original, 'Already played tracks must keep their text colour');
  // Theme-specific drawings must stay aligned with the same member in each view.
  assert.ok(await p.evaluate(() => {
    const avatars = ['forest-dog.svg', 'forest-heron.svg', 'forest-cat.svg'];
    const credits = [...document.querySelectorAll('.club-track[data-face],.club-members .club-artist[data-face]')];
    const style = (el, pseudo) => getComputedStyle(el, pseudo).backgroundImage;
    const artist = document.querySelector('#npa [data-face]');
    const pic = document.querySelector('.player .pic');
    return style(document.querySelector('.osbar'), '::before').includes('forest-wagtail.svg') &&
      style(document.querySelector('.club-cover')).includes('forest-band.svg') &&
      credits.every(el => style(el, '::before').includes(avatars[el.dataset.face])) &&
      (!artist || (pic && style(pic).includes(avatars[artist.dataset.face])));
  }), 'Forest portraits or stage missing');
  // All anchors must preserve their meaning, even for late-loaded cards.
  const artist = p.locator('.club-recent .club-artist').first();
  const name = await artist.innerText();
  const popup = p.waitForEvent('popup');
  await artist.click();
  const album = await popup;
  await album.waitForLoadState('load');
  assert.equal(decodeURIComponent(new URL(album.url()).hash.slice(1)),name);
  assert.equal(await album.locator('#list .album-name').innerText(),name);
  assert.equal(await album.locator('#list .album').getAttribute('aria-label'),name+' 的作品集');
  assert.ok(await album.locator('#list .album-lead .album-play').isVisible());
  assert.ok(await album.locator('.player').isHidden());
  await album.locator('.club-back').click();
  await album.waitForFunction(() => document.documentElement.dataset.clubView === 'home');
  await album.close();
  assert.equal(await p.locator('.club-track a a').count(),0);
  const faces = await p.locator('.club-members .club-artist').evaluateAll(all => Object.fromEntries(all.map(el=>[el.textContent,el.dataset.face])));
  for (const page of ['board','leave','songs','appreciate','hall']) {
    await go(page+'.html');
    const selector = page==='board'?'.membtn':page==='leave'?'.leave-member-name a':'.card :is(.meta,.rvname) .club-artist';
    const links = p.locator(selector);
    assert.equal(await links.count(),await p.locator(page==='board'?'#list td .membtn':page==='leave'?'.leave-member-name a':'.card').count());
    assert.ok(await links.evaluateAll((els,faces)=>els.every(el=>el.dataset.face && (!faces[el.textContent] || faces[el.textContent]===el.dataset.face) &&
      (!el.href || (el.href.includes('board.html#') && decodeURIComponent(new URL(el.href).hash.slice(1))===el.textContent))),faces));
  }
  assert.ok(await p.locator('.weekly-awards > summary').isVisible());
  assert.ok(await p.locator('#mvpw').isHidden());
  await p.locator('.weekly-awards > summary').click();
  assert.ok(await p.locator('#mvpw').isVisible());
  const calls = await p.locator('#mvpw .club-week-link').evaluateAll(links=>links.map(a=>[a.textContent,a.hash,a.target]));
  for (const [label,hash,target] of calls) {
    assert.ok(label.includes(hash.split('-').slice(1).join('-')) && target==='_blank');
    await go('appreciate.html?theme=light'+hash);
    assert.equal(await p.locator('#ctl select').inputValue(),hash.slice(1));
  }
  await go('songs.html');
  await p.evaluate(()=>{
    const box=document.createElement('div');
    box.className='note club-example';
    box.textContent='試聽（https://example.org/a?x=1&y=2#now），(https://example.org/music_(live)).\nwww.example.org/ok！ javascript:alert(1) https://fake@bad.test <b>原文</b>';
    const old=document.createElement('a');old.href='#old';old.textContent='https://old.example.org';
    box.append(old);
    document.getElementById('list').append(box);
  });
  const example=p.locator('.club-example');
  assert.deepEqual(await example.locator('.club-url').evaluateAll(all=>all.map(link=>link.href)),[
    'https://example.org/a?x=1&y=2#now','https://example.org/music_(live)','https://www.example.org/ok']);
  assert.equal(await example.locator('a a,b').count(),0);
  await go('more.html');
  const preview = p.locator('.club-preview');
  assert.equal(await preview.count(),1);
  assert.equal(await preview.getAttribute('href'),'looks/?from=more');
  console.log('Album, avatars, raw URLs, '+calls.length+' weekly announcements and voting link passed');
  // The public mirror needs native history, even when entering from a shared chart link.
  const view = async key => {
    await p.waitForURL(root + key + '.html', {waitUntil:'load'});
    await p.waitForFunction(v => document.documentElement.dataset.clubView === v, key);
    assert.equal(new URL(p.url()).pathname, '/' + key + '.html');
    assert.equal(await p.evaluate(() => document.documentElement.dataset.clubView), key);
  };
  await go('home.html');
  await menu.click();
  await drawer.locator('[data-v=shuffle]').click();
  const random = drawer.locator('.random-listen .play-link');
  const first = await random.getAttribute('href');
  assert.ok(first.startsWith('https://'));
  await drawer.locator('.another').click();
  assert.notEqual(await random.getAttribute('href'),first);
  await drawer.locator('.to-menu').click();
  await tab('favorites').click();
  await p.locator('.favorite-hero').waitFor();
  await menu.click();
  await tab('charts').click();
  await drawer.locator('[data-v=hotThemes]').click();
  await p.waitForURL(root+'themes.html?sort=hot');
  assert.equal(await p.locator('#ctl .chip.on').first().textContent(),'最熱門');
  await go('top.html');
  for (const section of ['songs', 'home', 'appreciate']) {
    await navigate(section);
    await view(section);
  }
  await p.reload({waitUntil:'load'});
  await view('appreciate');
  await p.goBack({waitUntil:'load'});
  await view('home');
  await p.goForward({waitUntil:'load'});
  await view('appreciate');
  await go('board.html');
  const member = p.locator('button.membtn').first();
  const artistName = (await member.textContent()).trim();
  await member.click();
  assert.equal(decodeURIComponent(new URL(p.url()).hash.slice(1)), artistName);
  await p.reload({waitUntil:'load'});
  assert.equal(await p.locator('.album-name').innerText(),artistName);
  await back.click();
  await member.waitFor();
  assert.equal(new URL(p.url()).hash, '');
  await next.click();
  assert.equal(await p.locator('.album-name').innerText(), artistName);
  await back.click();
  await member.waitFor();
  console.log('Reload, back/forward and member album URL passed');
  await go('home.html');
  await navigate('rules');
  await view('rules');
  const limit = p.locator('#list > .club-member-limit:first-child');
  assert.equal(await limit.count(), 1);
  assert.match(await limit.innerText(),/每週[\s\S]*週一[\s\S]*週日[\s\S]*想加入/);
  assert.ok(await limit.locator('.club-limit p').isHidden());
  await limit.locator('.club-limit summary').click();
  assert.match(await limit.innerText(), /最多收 14 人[\s\S]*每月有 200 則[\s\S]*用掉 14 則/);
  await menu.click();
  await quick.click();
  await range.press('End');
  await drawer.locator('.club-drawer-close').click();
  await p.reload({waitUntil:'load'});
  for (const style of styles) {
    await choose(style);
    assert.equal(await font('.club-member-limit p'), 32);
    assert.equal(await range.inputValue(), '200');
  }
  await menu.click();
  await quick.click();
  await drawer.locator('.club-size-reset').click();
  assert.equal(await font('.club-member-limit p'), 16);
  await drawer.locator('.club-drawer-close').click();
  console.log('Text size, persistence, review order and WebView history passed');
  assert.equal(await back.innerText(), '上一頁');
  await back.click();
  await view('home');
  await navigate('more');
  await view('more');
  await preview.click();
  await p.locator('#returnToClub').click();
  await view('more');
  await back.click();
  await view('home');
  console.log('Rules first, drawer theme switch and site return path passed');
  await go('home.html');
  await choose('forest-rabbit');
  await p.reload({waitUntil:'load'});
  assert.equal(await picked(),'forest-rabbit');
  assert.equal(await p.locator('.club-current').innerText(),'兔然開唱');
  const hasArt = (sel,pseudo,name) => p.evaluate(([s,pic,f])=>getComputedStyle(document.querySelector(s),pic).backgroundImage.includes(f),[sel,pseudo,name]);
  await menu.click();
  await drawer.locator('.club-drawer-close').click();
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  await menu.click();
  await p.setViewportSize({width:1366,height:850});
  await drawer.waitFor({state:'hidden'});
  assert.ok(await p.locator('#nav').isVisible());
  assert.ok(await menu.isHidden());
  assert.ok(await hasArt('body','::before','forest-boughs.svg'));
  assert.ok(await hasArt('.club-cover',null,'forest-rabbit-band.svg'));
  await p.setViewportSize({width:390,height:844});
  assert.ok(await hasArt('.osbar','::before','forest-wagtail.svg'));
  await choose('wagtail');
  assert.ok(await hasArt('.club-cover','::before','wagtail.svg'));
  await p.setViewportSize({width:1440,height:850});
  assert.ok(await hasArt('.club-brand','::before','wagtail.svg'));
  for (const [id, picture] of [['berry','garden.svg'],['orange','forest-stage.svg']]) {
    await choose(id);
    for (const side of ['::before','::after']) assert.ok(await hasArt('body',side,picture));
    if (id === 'berry') assert.ok(await hasArt('#sub','::before','garden.svg'));
    if (id === 'orange') assert.ok(await hasArt('.osbar','::after','forest-rabbit-festoon.svg'));
  }
  // Verify the controls before Playwright can scroll them into view for a click.
  await go('songs.html');
  for (const style of styles) {
    await choose(style);
    for (const width of [390,1280]) {
      await p.setViewportSize({width,height:810});
      await p.evaluate(() => window.scrollTo(0,850));
      await p.waitForFunction(() => document.documentElement.classList.contains('club-pinned'));
      if (width===390) {
        await p.waitForFunction(()=>document.documentElement.classList.contains('hide-mast'));
        assert.ok(await p.locator('#top').isHidden());
        await p.evaluate(()=>window.scrollTo(0,670));
        await p.waitForFunction(()=>document.documentElement.classList.contains('show-up'));
      }
      const pinned = await p.evaluate(async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const hit = selector => {
          const el = document.querySelector(selector);
          const r = el.getBoundingClientRect();
          const pinned = el.closest('.club-bottom') ?
            r.height >= 44 && Math.abs(r.bottom - innerHeight) <= 1 : r.top >= 0 && r.bottom <= 145;
          return pinned && r.width > 0 &&
            el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
        };
        const mobile = innerWidth <= 920;
        const dock = document.querySelector('.club-bottom');
        return scrollY > 400 && hit('.osbar .club-heart') && (mobile ?
          hit('.club-menu-button') && !document.querySelector('.club-trigger').offsetWidth &&
          hit('.club-home') && ['.club-back','.club-next'].every(s => document.querySelector(s).disabled ?
            !document.querySelector(s).offsetWidth : hit(s)) :
          !dock.offsetHeight && hit('.club-trigger') && hit('#nav a[data-v="home"]') && hit('.osbar .club-size summary'));
      });
      assert.ok(pinned, 'Pinned controls in '+style+' at '+width);
      if (width === 390) {
        // Locator.click() can auto-scroll a sticky target under scroll-padding.
        const button = await menu.boundingBox();
        const y = await p.evaluate(() => scrollY);
        await p.mouse.click(button.x + button.width/2, button.y + button.height/2);
        assert.equal(await menu.getAttribute('aria-expanded'), 'true');
        assert.ok((await menu.boundingBox()).y >= 0, 'Toolbar behind drawer in '+style);
        await drawer.locator('.club-drawer-close').click();
        assert.ok(Math.abs(await p.evaluate(() => scrollY) - y) < 3, 'Keep reading position in '+style);
      }
    }
  }
  await p.locator('#top').click();
  await p.waitForFunction(() => scrollY < 1 && !document.documentElement.classList.contains('club-pinned'));
  await p.setViewportSize({width:390,height:844});
  await choose('forest');
  const sizes = [320,390,768,1280];
  let checks = 0;
  for (const file of files) {
    await go(file);
    assert.equal(await picked(),'forest');
    assert.equal(await open.count(), 1);
    assert.equal(await p.locator('#ctl select:not([aria-label])').count(), 0, 'Unnamed filter on '+file);
    assert.equal(await p.locator('a[data-work]:not([rel~=noreferrer]), .album-play[target=_blank]:not([rel~=noreferrer])').count(), 0);
    await p.evaluate(() => { window.originalList = document.getElementById('list'); });
    for (const style of [...styles.filter(id => id !== 'forest'), 'forest']) {
      await choose(style);
      for (const width of sizes) {
        await p.setViewportSize({width,height:850});
        const ok = await p.evaluate(() => {
          const rect = document.querySelector(innerWidth <= 920 ? '.osbar .club-heart' : '.club-trigger').getBoundingClientRect();
          const root = document.documentElement;
          const panel = document.querySelector('.club-options');
          const trigger = document.querySelector('.club-menu-button').getBoundingClientRect();
          const mobile = innerWidth <= 920;
          const original = document.querySelector('#nav').getBoundingClientRect();
          const dock = document.querySelector('.club-bottom').getBoundingClientRect();
          const keys = [...document.querySelectorAll('.club-bottom > *')].map(b => b.getBoundingClientRect());
          const player = document.querySelector('.player')?.getBoundingClientRect();
          return window.originalList === document.getElementById('list') && panel.hidden &&
            keys.length === 3 && (mobile && dock.height ?
              keys.every((r,i) => (i!==1 && document.querySelectorAll('.club-bottom > *')[i].disabled) ?
                !r.width : r.width >= 44 && r.height >= 44 && (!i || keys[i-1].right <= r.left+1) &&
                r.top >= dock.top && r.bottom <= dock.bottom) &&
              Math.abs(dock.bottom-innerHeight)<=1 && Math.abs(keys[1].x + keys[1].width/2-innerWidth/2)<=1 :
              !dock.height && keys.every(r=>!r.height)) &&
            (!player || player.bottom <= (dock.height?dock.top:innerHeight)+1) &&
            (mobile ? trigger.width >= 44 && trigger.height >= 44 && trigger.right <= rect.left &&
              original.width === 0 : trigger.width === 0 && original.width > 0) &&
            rect.right <= innerWidth + 1 && rect.left > 0 && rect.top < 75 &&
            (!root.classList.contains('club-art') || root.scrollWidth <= innerWidth + 1);
        });
        assert.ok(ok, 'layout or list changed on '+(file.startsWith('me-')?'member album':file)+' '+style+' '+width);
        checks++;
      }
    }
  }
  await p.setViewportSize({width:320,height:780});
  await go('home.html');
  await p.locator('.club-range').evaluate(el => {
    el.value = '200';
    el.dispatchEvent(new Event('input'));
  });
  for (const file of ['home','appreciate','board','leave','songs']) {
    await go(file+'.html');
    for (const style of ['orange','berry','wagtail']) {
      await choose(style);
      assert.equal(await range.inputValue(), '200');
      const fits = await p.evaluate(() => {
        const targets = '.club-jump, .card a.plink, .club-track, .leave-ledger :is(th,td), #list>table :is(th,td), [data-club-view=board] #list';
        return document.documentElement.scrollWidth <= innerWidth + 1 &&
          [...document.querySelectorAll(targets)].every(el => !el.clientWidth || el.scrollWidth <= el.clientWidth + 2);
      });
      assert.ok(fits, 'Large type overflow on '+file+' '+style);
    }
  }
  await go('board.html');
  for (const [label,key] of [['依 MVP 次數排序','Enter'],['依交歌首數排序','Space']]) {
    const button = p.getByRole('button',{name:label});
    await button.press(key);
    assert.ok(await button.evaluate(b => b === document.activeElement &&
      b.closest('th').getAttribute('aria-sort') === 'descending' &&
      document.querySelectorAll('th[aria-sort]').length === 1));
  }
  await go('appreciate.html');
  const rail=p.locator('.week-switch');
  if (await rail.isVisible()) {
    await rail.locator('button').last().click();
    await p.waitForFunction(()=>document.querySelector('.week-switch span').textContent.includes('2 /'));
    const credit=await rail.locator('span').textContent();
    await go('rules.html');
    await p.goBack({waitUntil:'load'});
    await p.waitForFunction(credit=>document.querySelector('.week-switch span')?.textContent===credit,credit);
    assert.ok(await p.evaluate(()=>document.querySelector('#list').scrollLeft===document.querySelector('#list').clientWidth));
  }
  blockCatalog = true;
  catalogRequests = 0;
  await go('songs.html?theme=light#retry');
  const retryAt = p.url();
  assert.equal(catalogRequests, 1);
  assert.ok(await p.locator('#list [role=alert]').isVisible());
  assert.ok(await p.locator('.player').isHidden());
  blockCatalog = false;
  await Promise.all([p.waitForEvent('load'),p.getByRole('button',{name:'重新載入'}).press('Enter')]);
  assert.equal(catalogRequests, 2);
  assert.equal(p.url(), retryAt);
  assert.equal(await p.locator('#list [role=alert]').count(), 0);
  assert.ok(await p.locator('#list>*').count());
  await p.setViewportSize({width:1280,height:850});
  await p.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  await go('index.html');
  assert.equal(await picked(), 'garden');
  await choose('dark');
  await summary.click();
  await range.press('End');
  assert.equal(await range.inputValue(), '200');
  assert.deepEqual(failures, []);
  console.log(files.length+' pages, '+checks+' theme/width checks, review, filters, navigation and storage passed');
}
(async () => {
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--disable-background-networking','--disable-extensions','--no-default-browser-check']});
  try { await check(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e.message.slice(0,250),e.stack.split('\n').find(l=>l.includes('at check')));process.exitCode=1;});
