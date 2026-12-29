/* Runs only in the public club mirror. GAS provides the content and link targets. Pages uses native navigation. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (getComputedStyle(root).getPropertyValue('--club-picker').trim() !== '1') return;
  const themes = [
    ['forest', '森林合唱團'],
    ['garden', '花園電台'],
    ['forest-rabbit', '森林合唱團-兔兔'],
    ['light', '原版亮色'],
    ['dark', '原版暗色']
  ];
  // Old review links contain theme=light, not a choice made by the reader.
  const key = 'engsong_club_look_v1';
  const valid = value => themes.some(([id]) => id === value);
  function stored() {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  const prior = stored();
  function paint(id) {
    root.dataset.club = id;
    root.classList.toggle('club-art', id === 'garden' || id === 'forest' || id === 'forest-rabbit');
  }
  paint(valid(prior) ? prior : 'garden');

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  function shortcut(url, cls, label) {
    const link = node('a', cls, label);
    link.href = url;
    return link;
  }

  function button(cls, label) {
    const btn = node('button', cls, label);
    btn.type = 'button';
    return btn;
  }

  function picker(host) {
    const box = node('div', 'club-picker');
    const trigger = button('club-trigger');
    const caption = node('span', 'club-current');
    const label = node('span', 'club-label', '換造型');
    trigger.append(node('span', 'club-swatch'), label, caption);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'club-options');
    const choices = node('div', 'club-options');
    choices.id = 'club-options';
    choices.hidden = true;
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', '網站造型');
    choices.append(node('span', 'club-heading', '切換網站造型'));
    const buttons = themes.map(([id, title]) => {
      const option = button('club-option', title);
      option.dataset.look = id;
      option.prepend(node('span', 'club-swatch'));
      option.addEventListener('click', () => {
        select(id);
        try { localStorage.setItem(key, id); } catch (_) { /* Still works in this document. */ }
        close(true);
      });
      choices.append(option);
      return option;
    });
    box.append(trigger, choices);
    host.replaceWith(box);

    function select(id) {
      if (!valid(id)) return;
      paint(id);
      document.body.classList.toggle('light', id === 'light');
      const title = themes.find(([value]) => value === id)[1];
      trigger.dataset.look = id;
      caption.textContent = title;
      trigger.setAttribute('aria-label', '切換網站造型，目前為' + title);
      buttons.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.look === id)));
    }
    function close(restoreFocus) {
      choices.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({preventScroll: true});
    }
    function open() {
      choices.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      choices.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
    }
    trigger.addEventListener('click', () => choices.hidden ? open() : close(true));
    box.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !choices.hidden) {
        e.preventDefault();
        close(true);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (choices.hidden) return open();
        const current = buttons.indexOf(document.activeElement);
        const step = e.key === 'ArrowDown' ? 1 : -1;
        buttons[(current + step + buttons.length) % buttons.length].focus();
      }
    });
    const dismiss = e => {
      if (!choices.hidden && !box.contains(e.target)) close(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    select(root.dataset.club);
    window.addEventListener('storage', e => {
      if (e.key === key && valid(e.newValue)) select(e.newValue);
    });
    window.addEventListener('pageshow', e => {
      if (e.persisted) { close(false); select(stored()); }
    });
  }

  // Only collapse the native links when the browser can provide modal focus and dismissal.
  // Keys are the existing destinations, independent of link order or language.
  const drawerIcons = {
    home:'M3 10 12 3l9 7v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2Z',
    songs:'M9 17V6l11-2v11M9 10l11-2M9 17a3.2 2.7 0 1 1-6.4 0 3.2 2.7 0 1 1 6.4 0M20 15a3.2 2.7 0 1 1-6.4 0 3.2 2.7 0 1 1 6.4 0',
    board:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 20c0-4.5 3.5-6 8-6s8 1.5 8 6',
    appreciate:'M3 14v-2a9 9 0 0 1 18 0v2M3 15a3 3 0 0 1 3-3h1q1 0 1 1v6q0 1-1 1H6a3 3 0 0 1-3-3ZM21 15a3 3 0 0 0-3-3h-1q-1 0-1 1v6q0 1 1 1h1a3 3 0 0 0 3-3Z',
    leave:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4',
    themes:'M12 3a7 7 0 0 0-4 12.75L9 17h6l1-1.25A7 7 0 0 0 12 3ZM10 21h4m-2-4v-5l-2-2m2 2 2-2',
    rules:'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1ZM12 6v14',
    top:'M5 20V10m7 10V4m7 16v-7',
    hall:'M12 2.6 15 9l7 .9-5.1 4.9 1.3 6.6-6.2-3.3-6.2 3.3 1.3-6.6L2 9.9 9 9Z',
    more:'M3 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2ZM14 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2ZM3 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2Zm11 1.5h7M17.5 14v7'
  };
  function drawerIcon(key) {
    const ns = 'http://www.w3.org/2000/svg';
    const icon = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    path.setAttribute('d', drawerIcons[key] || drawerIcons.more);
    icon.append(path);
    return icon;
  }

  function mobileNavigation(bar, nav) {
    const panel = node('dialog', 'club-drawer');
    if (!panel.showModal || !nav.querySelector('a[href]')) return;
    const small = matchMedia('(max-width: 920px)');
    const trigger = button('club-menu-button');
    trigger.append(node('span', 'club-bars'));
    panel.id = 'club-navigation';
    panel.setAttribute('aria-label', '網站選單');
    trigger.setAttribute('aria-label', '開啟網站選單');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', panel.id);
    trigger.setAttribute('aria-expanded', 'false');
    const head = node('div', 'club-drawer-head');
    const wordmark = node('b', '', '英唱小幫手');
    wordmark.append(node('small', '', 'English Song Club'));
    const close = button('club-drawer-close');
    close.setAttribute('aria-label', '關閉網站選單');
    head.append(wordmark, close);
    const links = node('nav', 'club-drawer-links');
    links.setAttribute('aria-label', '社團網站');
    panel.append(head, links);
    const groups = [
      ['聽歌', ['home', 'songs', 'board', 'appreciate']],
      ['社團', ['leave', 'themes', 'rules']],
      ['探索', ['top', 'hall', 'more']]
    ];
    function populate() {
      const remaining = new Set(nav.querySelectorAll('a[href]'));
      const menu = document.createDocumentFragment();
      function entry(a) {
        remaining.delete(a);
        const link = shortcut(a.getAttribute('href'), '', a.textContent.trim());
        link.dataset.v = a.dataset.v || '';
        link.prepend(drawerIcon(link.dataset.v));
        if (a.target) link.target = a.target;
        if (a.rel) link.rel = a.rel;
        if (a.classList.contains('cur')) link.setAttribute('aria-current', 'page');
        return link;
      }
      for (const [title, keys] of groups) {
        const items = keys.map(key => [...remaining].find(a => a.dataset.v === key)).filter(Boolean);
        if (!items.length) continue;
        const section = node('div', 'club-drawer-section');
        section.append(node('span', '', title), ...items.map(entry));
        menu.append(section);
      }
      // Keep new pages reachable even before they have a group.
      menu.append(...Array.from(remaining, entry));
      links.replaceChildren(menu);
    }
    function reset() {
      root.classList.remove('club-drawer-open');
      trigger.setAttribute('aria-expanded', 'false');
    }
    function dismiss() {
      if (panel.open) panel.close();
      reset();
    }
    trigger.addEventListener('click', () => {
      if (!small.matches || panel.open) return;
      populate();
      panel.showModal();
      panel.scrollTop = 0;
      // On shorter screens keep the active link in view without scrolling the page.
      const current = links.querySelector('[aria-current=page]');
      if (current) {
        const edge = current.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
        if (edge > panel.clientHeight) panel.scrollTop = edge - panel.clientHeight + 14;
      }
      root.classList.add('club-drawer-open');
      trigger.setAttribute('aria-expanded', 'true');
    });
    close.addEventListener('click', dismiss);
    panel.addEventListener('close', () => { if (!panel.open) reset(); });
    panel.addEventListener('click', e => {
      if (e.target === panel && e.clientX >= panel.getBoundingClientRect().right) dismiss();
    });
    links.addEventListener('click', e => {
      if (e.target.closest('a')) dismiss();
    });
    let start;
    panel.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    panel.addEventListener('touchend', e => {
      if (!start) return;
      const end = e.changedTouches[0];
      const dx = start.clientX - end.clientX;
      if (dx > 60 && dx > Math.abs(start.clientY - end.clientY) * 1.5) dismiss();
      start = null;
    }, {passive:true});
    small.addEventListener('change', () => { if (!small.matches) dismiss(); });
    window.addEventListener('pagehide', dismiss);
    document.body.append(panel);
    bar.prepend(trigger);
    document.body.classList.add('club-has-drawer');
  }

  // Keep the reading position, random order and expanded notes in the original tab.
  function newTab(link) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.addEventListener('click', e => e.stopPropagation());
    return link;
  }

  // Use public display names only. No photo, LINE id or private roster required.
  function face(el, name) {
    let hash = 0;
    for (const letter of name.trim().toLowerCase()) hash = (hash * 127 + letter.codePointAt(0)) >>> 0;
    el.dataset.face = String((3 - hash % 3) % 3);
    el.classList.add('club-face');
  }

  function artist(name) {
    const a = newTab(shortcut('board.html#' + encodeURIComponent(name), 'club-artist', name));
    face(a, name);
    a.title = '看 ' + name + ' 的作品集';
    a.setAttribute('aria-label', a.title + '（另開分頁）');
    return a;
  }

  // Only use display names in structured credits, never guesses from free text.
  function credit(el, pattern) {
    if (!el || el.childElementCount) return;
    const m = el.textContent.match(pattern);
    if (m && m[2].trim()) el.replaceChildren(m[1] || '', artist(m[2]), m[3] || '');
  }

  function songLine(line) {
    const tail = line.lastChild;
    if (tail?.nodeType !== Node.TEXT_NODE) return;
    const parts = tail.data.match(/^(.*[\s　]—[\s　])(.+?)(（[^）]*）)?(?: ↗)?$/);
    if (parts) tail.replaceWith(parts[1], artist(parts[2]), parts[3] || '');
  }

  function chartLine(line) {
    if (line.querySelector('.club-artist')) return;
    const play = line.querySelector('a');
    if (!play) return credit(line, /^(・)(.+?)(（.+）)$/);
    // In the covers chart the name used to be the only playback control.
    const name = play.textContent.replace(/ ↗$/, '');
    play.before(artist(name), '　');
    play.textContent = '播放作品';
    play.setAttribute('aria-label', '播放 ' + name + ' 的作品');
  }

  function announcement(box) {
    // The mirror emits one text node per line and separate anchors for songs.
    // Join adjacent text so a label and the following URL can form one button.
    box.normalize();
    for (const child of Array.from(box.childNodes)) {
      if (child.nodeType !== Node.TEXT_NODE) continue;
      const m = child.data.match(/(^|\n)(🎖️ *MVP *\d+：)([^｜\n]+)｜$/);
      if (m) child.replaceWith(child.data.slice(0, m.index) + m[1] + m[2], artist(m[3].trim()), '｜');
    }
  }

  const webAddress = /(?:https?:\/\/|www\.)[^\s<>"「」『』【】。，、！？；：（）《》\u200b-\u200f\uFEFF]+/gi;
  function linksInText(text) {
    const value = text.data;
    if (!/(?:https?:\/\/|www\.)/i.test(value) ||
        text.parentElement.closest('a,button,select,textarea,script,style,code,[contenteditable]')) return;
    const output = document.createDocumentFragment();
    let end = 0;
    for (const match of value.matchAll(webAddress)) {
      if (match.index && /[\w@/]/.test(value[match.index - 1])) continue;
      let raw = match[0].replace(/[.,;:!?'"’”]+$/, '');
      for (const pair of ['()', '[]', '{}']) {
        let extra = raw.split(pair[1]).length - raw.split(pair[0]).length;
        while (extra-- > 0 && raw.endsWith(pair[1])) raw = raw.slice(0, -1);
      }
      let url;
      try { url = new URL(/^www\./i.test(raw) ? 'https://' + raw : raw); } catch (_) { continue; }
      if (!/^https?:$/.test(url.protocol) || url.username || url.password || !url.hostname.includes('.')) continue;
      let before = value.slice(end, match.index);
      const link = newTab(shortcut(url.href, 'club-url', raw));
      const week = url.hash.match(/^#\d{4}Q[1-4]-W(\d+(?:-\d+)?)$/);
      const label = before.match(/(?:^|\n)[ \t]*(看\s*W([\d-]+)\s*全部作品與心得)\s*$/);
      if (week && label && label[2] === week[1] &&
          url.origin === 'https://catchitin.github.io' &&
          url.pathname === '/english-song-club-pages/appreciate.html') {
        before = before.slice(0, before.lastIndexOf(label[1]));
        link.textContent = label[1];
        link.classList.add('club-week-link');
      }
      output.append(before, link);
      end = match.index + raw.length;
    }
    if (end) {
      output.append(value.slice(end));
      text.replaceWith(output);
    }
  }

  function enhance(container) {
    if (container.nodeType === Node.TEXT_NODE) return linksInText(container);
    if (container.nodeType !== Node.ELEMENT_NODE || container.closest('a,button,select,textarea')) return;
    const each = (selector, apply) => {
      if (container.matches(selector)) apply(container);
      container.querySelectorAll(selector).forEach(apply);
    };
    each('.card .meta > span:first-child', el => credit(el, /^()(.+?)( · .*)$/));
    each('.rvname', el => credit(el, /^(翻唱者：)?(.+)()$/));
    each('.club-members > div > div:first-child', el => credit(el, /^()(.+)()$/));
    each('button.membtn', el => face(el, el.textContent));
    each('.leave-member-name a:not(.club-artist)', el => el.replaceWith(artist(el.textContent.trim())));
    each('.mvpwtx', announcement);
    each('.thm .tt .c', el => {
      if (root.dataset.clubView === 'top') chartLine(el);
      else if (root.dataset.clubView === 'themes') songLine(el);
    });
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(linksInText);
  }

  function looksEntry() {
    const card = node('div', 'stat club-ballot');
    const link = shortcut('looks/?from=more', 'club-preview');
    const pair = node('span', 'club-pair');
    for (const key of ['garden', 'forest']) {
      const img = node('img', '');
      img.src = 'looks/img/' + key + '/avatar.webp';
      img.alt = '';
      pair.append(img);
    }
    const copy = node('span', 'club-ballot-copy');
    copy.append(node('strong', '', '小幫手造型預覽'), node('span', '', '比較花園電台和森林合唱團的選單與小卡。'));
    link.append(pair, copy, node('span', 'club-try', '試玩兩款造型'));
    card.append(link);
    return card;
  }

  // The original eight recent entries may include a song without an external URL.
  // Use the links GAS already created. Never interpret a member's text as HTML.
  function decorateRecent(source) {
    if (source.classList.contains('club-raw')) return;
    const recent = node('section', 'club-recent');
    const line = node('div', 'club-section');
    line.append(node('h2', '', '最新交歌'), shortcut('songs.html', 'club-all', '全部作品'));
    recent.append(line);
    for (const row of Array.from(source.children).slice(1)) {
      const detail = row.firstElementChild;
      if (!detail || detail === row.lastElementChild) return;
      const oldLink = detail.querySelector('a');
      const value = detail.textContent.trim();
      const split = oldLink ? oldLink.textContent.length : value.lastIndexOf(' — ');
      if (split < 0) return;
      const track = node('div', 'club-track');
      const title = value.slice(0, split).replace(/^🔰\s*/, '');
      const by = value.slice(split).replace(/^\s*—\s*/, '').replace(/\s*↗\s*$/, '');
      const info = node('span', 'club-track-info');
      const record = oldLink ? oldLink.cloneNode(false) : node('strong', '');
      record.removeAttribute('style');
      record.className = 'club-record';
      record.textContent = title;
      face(track, by);
      info.append(record, artist(by));
      songLine(detail);
      track.append(info, node('span', 'club-date', row.lastElementChild.textContent));
      if (oldLink) {
        const play = node('span', 'club-play');
        play.setAttribute('aria-hidden', 'true');
        track.append(play);
      }
      recent.append(track);
    }
    if (recent.children.length > 1) {
      source.after(recent);
      source.classList.add('club-raw');
    }
  }

  function mount() {
    const host = document.getElementById('th');
    const nav = document.getElementById('nav');
    const list = document.getElementById('list');
    if (!host || !nav || !list) { root.classList.remove('club-art'); delete root.dataset.club; return; }
    picker(host);
    const heading = document.getElementById('ttl');
    const prefix = heading?.textContent.match(/^[♪♬★※🪁]\s+/u)?.[0];
    if (prefix && !heading.childElementCount) {
      const inner = node('span', '');
      inner.append(node('span', 'club-prefix', prefix), heading.textContent.slice(prefix.length));
      heading.replaceChildren(inner);
    }
    // The member table opens an album in place. Keep its public deep link on reload.
    list.addEventListener('click', e => {
      const name = e.target.closest('button.membtn')?.textContent.trim();
      if (name && root.dataset.clubView === 'board') {
        history.replaceState(history.state, '', '#' + encodeURIComponent(name));
      }
    }, true);
    const brand = shortcut('home.html', 'club-brand');
    const title = node('span', 'club-wordmark', '英唱小幫手');
    title.append(node('small', '', 'English Song Club'));
    brand.append(title);
    const bar = document.querySelector('.osbar');
    bar.prepend(brand);
    mobileNavigation(bar, nav);
    const feature = node('div', 'club-feature');
    const cover = shortcut('songs.html', 'club-cover');
    cover.setAttribute('aria-label', '作品集，聽聽大家的翻唱');
    // In the forest layout the drawing and live title share one link.
    const label = node('span', 'club-cover-label');
    label.append(node('i', '', 'Song Club'), node('strong', '', '作品集'), node('span', '', '聽聽大家的翻唱'));
    cover.append(label);
    feature.append(cover, shortcut('appreciate.html', 'club-jump club-judge', '評審入口'),
      shortcut('hall.html', 'club-jump', 'MVP 精選輯'),
      shortcut('rules.html', 'club-jump', '社團規則'));
    list.before(feature);

    function decorate() {
      const current = nav.querySelector('.cur');
      const view = current ? current.dataset.v : '';
      root.dataset.clubView = view;
      for (const a of nav.querySelectorAll('a')) {
        if (current === a) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      }
      if (view === 'more' && !list.querySelector('.club-ballot')) list.prepend(looksEntry());
      if (view === 'appreciate') {
        const label = document.querySelector('.wkhead .wkbig');
        const week = document.querySelector('#ctl select')?.value;
        if (week && label && week !== window.REV?.cur && /^🎧 上週 /.test(label.textContent)) {
          label.textContent = label.textContent.replace(/^🎧 上週 /, week.split('-')[0] + ' ');
        }
      }
      if (view === 'themes' && !list.children.length) {
        const all = Array.from(document.querySelectorAll('#ctl button')).find(btn => btn.textContent === '全部');
        if (all && !all.classList.contains('on')) {
          const empty = node('div', 'stat', '這段期間沒有主題。');
          const browse = button('chip', '看全部主題');
          browse.addEventListener('click', () => all.click());
          empty.append(browse);
          list.append(empty);
        }
      }
      if (view === 'board') {
        const heading = document.querySelector('#ctl .stat > div:first-child');
        const match = heading?.textContent.match(/^♪ (?:#\d+ )?(.+) 的作品集$/);
        if (match) face(heading, match[1]);
      }
      if (view !== 'home') return;
      for (const section of Array.from(list.children)) {
        if (!section.classList.contains('stat')) continue;
        const heading = section.firstElementChild?.textContent || '';
        if (heading.includes('最新交歌')) decorateRecent(section);
        else if (heading.includes('數據總覽')) section.classList.add('club-stats');
        else if (heading.includes('現役成員與交歌數')) section.classList.add('club-members');
        else section.classList.add('club-week');
      }
    }
    // Switching themes in place preserves searches and the review order.
    // Following a different weekly link in this tab need not reload the HTML.
    window.addEventListener('hashchange', () => {
      if (root.dataset.clubView !== 'appreciate') return;
      const select = document.querySelector('#ctl select');
      const key = location.hash.slice(1);
      if (!select || !key || select.value === key || !Array.from(select.options).some(o => o.value === key)) return;
      select.value = key;
      select.dispatchEvent(new Event('change'));
    });
    const body = list.closest('.winbody') || list;
    const player = document.getElementById('npa');
    const artistInPlayer = () => credit(player, /^(★ MVP · )?(.+?)( · .+)$/);
    decorate();
    enhance(body);
    artistInPlayer();
    const observer = new MutationObserver(records => {
      if (records.some(r => r.target === list || r.target.id === 'ctl' || r.type === 'attributes')) decorate();
      for (const record of records) {
        if (record.target === player) {
          artistInPlayer();
          continue;
        }
        for (const added of record.addedNodes) {
          if (added.isConnected) enhance(added);
        }
      }
    });
    observer.observe(nav, {subtree:true, attributes:true, attributeFilter:['class']});
    observer.observe(body, {childList:true, subtree:true});
    if (player) observer.observe(player, {childList:true});
  }
  document.addEventListener('DOMContentLoaded', mount, {once:true});
})();
