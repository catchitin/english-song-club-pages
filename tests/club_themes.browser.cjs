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
const names = ['花園電台', '森林合唱團', '原版亮色', '原版暗色'];
const styles = ['garden', 'forest', 'light', 'dark'];
const members = JSON.parse(fs.readFileSync(path.join(dir, 'home.html'), 'utf8').match(/,MEMBERS=(\[[^\]]*\])/)[1]);

async function check(browser) {
  const p = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:'reduce'});
  p.setDefaultTimeout(4000);
  const failures = [];
  p.on('pageerror', e => failures.push(e.name));
  await p.route('**/*', route => {
    const url = new URL(route.request().url());
    const cb = url.searchParams.get('callback');
    if (url.searchParams.get('p') === 'roster' && /^engsongRoster_[a-z0-9]+$/.test(cb)) {
      return route.fulfill({contentType:'text/javascript',body:cb+'('+JSON.stringify({ok:true,members})+');'});
    }
    if (url.origin + '/' !== root) return route.abort();
    const target = path.resolve(dir, url.pathname.slice(1));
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
  async function choose(style) {
    await open.click();
    await p.locator('.club-option[data-look="'+style+'"]').click();
    assert.equal(await picked(), style);
    assert.equal(await p.locator('.club-option[aria-pressed=true]').count(), 1);
    assert.equal(await p.locator('body').evaluate(b => b.classList.contains('light')),style==='light');
    assert.equal(await open.getAttribute('aria-expanded'), 'false');
  }
  assert.ok(files.length >= 11);
  await go('appreciate.html?theme=light');
  assert.equal(await picked(), 'garden');
  assert.deepEqual(await p.locator('.club-option').allTextContents(), names);
  await open.focus();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Escape');
  assert.equal(await open.getAttribute('aria-expanded'), 'false');
  await choose('forest');
  const previousWeek = await p.locator('#ctl select option').evaluateAll(options => options.find(o => o.value)?.value);
  const hash = previousWeek ? '#' + encodeURIComponent(previousWeek) : '';
  await go('appreciate.html?theme=light' + hash);
  assert.equal(await picked(), 'forest');
  const review = () => p.evaluate(() => [location.hash, document.querySelector('#ctl select')?.value,
    ...Array.from(document.querySelectorAll('#list .card'), el => [el.textContent, el.querySelector('a.plink')?.href])]);
  const before = await review();
  await p.evaluate(() => { window.originalReviews = [...document.querySelectorAll('#list .card')]; });
  for (const style of styles) {
    await choose(style);
    assert.ok(await p.evaluate(() => window.originalReviews.every((n,i) => n === document.querySelectorAll('#list .card')[i])));
    assert.ok(JSON.stringify(before) === JSON.stringify(await review()), 'Switching reset the review');
  }
  await go('songs.html');
  assert.equal(await picked(),'dark');
  const q = p.locator('#q');
  const term = await p.locator('.song').first().evaluate(el => el.innerText.trim().split(/\s+/)[0]);
  await q.fill(term);
  const count = await p.locator('#list .card').count();
  await choose('garden');
  assert.ok(await q.inputValue() === term);
  assert.equal(await p.locator('#list .card').count(), count);
  await q.fill('');
  const more = p.locator('.note .more').first();
  if (await more.count()) {
    await more.click();
    await choose('forest');
    assert.ok(await p.locator('.note .exp:checked').count() >= 1);
  }
  for (const section of ['home','songs','home']) {
    await p.locator('#nav a[data-v="'+section+'"]').click();
    await p.waitForFunction(v => document.documentElement.dataset.clubView === v, section);
    assert.equal(await p.locator('.club-recent').count(), section === 'home' ? 1 : 0);
  }
  assert.ok(await p.evaluate(() => {
    const urls = s => Array.from(document.querySelectorAll(s), a => a.href);
    return JSON.stringify(urls('.club-raw a')) === JSON.stringify(urls('a.club-track'));
  }));
  const sizes = [320,390,768,1280];
  let checks = 0;
  for (const file of files) {
    await go(file);
    assert.equal(await picked(),'forest');
    assert.equal(await open.count(), 1);
    await p.evaluate(() => { window.originalList = document.getElementById('list'); });
    for (const style of ['light','dark','garden','forest']) {
      await choose(style);
      for (const width of sizes) {
        await p.setViewportSize({width,height:850});
        const ok = await p.evaluate(() => {
          const rect = document.querySelector('.club-trigger').getBoundingClientRect();
          const root = document.documentElement;
          const panel = document.querySelector('.club-options');
          return window.originalList === document.getElementById('list') && panel.hidden &&
            rect.right <= innerWidth + 1 && rect.left > 0 && rect.top < 75 &&
            (!root.classList.contains('club-art') || root.scrollWidth <= innerWidth + 1);
        });
        assert.ok(ok, 'layout or list changed on '+(file.startsWith('me-')?'member album':file)+' '+style+' '+width);
        checks++;
      }
    }
  }
  await p.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));
  await go('index.html');
  assert.equal(await picked(), 'garden');
  await choose('dark');
  assert.deepEqual(failures, []);
  console.log(files.length+' pages, '+checks+' theme/width checks, review, filters, SPA and storage passed');
}
(async () => {
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined,
    args:['--disable-background-networking','--disable-extensions','--no-default-browser-check']});
  try { await check(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e.message.slice(0,250),e.stack.split('\n').find(l=>l.includes('at check')));process.exitCode=1;});
