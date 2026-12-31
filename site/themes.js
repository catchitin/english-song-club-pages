/* Runs only in the public club mirror. GAS provides the content and link targets. Pages uses native navigation. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (getComputedStyle(root).getPropertyValue('--club-picker').trim() !== '1') return;
  const themes = [
    ['forest', '蜂狂地瓜'],
    ['garden', '翡翠花園'],
    ['wagtail', '銀灰黑膠'],
    ['forest-rabbit', '兔然開唱'],
    ['berry', '莓好電台'],
    ['orange', '橙光樂團'],
    ['light', '奶油圓點'],
    ['dark', '霓虹星夜']
  ];
  // Old review links contain theme=light, not a choice made by the reader.
  const key = 'engsong_club_look_v1';
  const valid = value => themes.some(([id]) => id === value);
  function stored() {
    let id;
    try { id = localStorage.getItem(key); } catch (_) { return null; }
    // Only website preferences are migrated. LINE still offers its own rock style.
    if (id !== 'rock') return id;
    try { localStorage.setItem(key, 'wagtail'); } catch (_) { /* Read-only storage. */ }
    return 'wagtail';
  }
  const prior = stored();
  function paint(id) {
    root.dataset.club = id;
    root.classList.toggle('club-art', id !== 'light' && id !== 'dark');
    root.classList.toggle('club-concert', id === 'berry' || id === 'orange');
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
    // Move the one live list between the header and the modal. Focus must stay
    // inside the dialog while it is open.
    const inset = node('div', 'club-picker club-drawer-picker');
    let inline = false;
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
        if (!inline) close(true);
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
      trigger.setAttribute('aria-label', '換造型，目前為' + title);
      buttons.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.look === id)));
    }
    function close(restoreFocus) {
      if (inline) return;
      choices.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({preventScroll:true});
    }
    function open() {
      choices.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      choices.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }
    function keys(e) {
      if (e.target.closest('.club-size')) return;
      if (e.key === 'Escape' && !choices.hidden) {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (choices.hidden) return open();
        const current = buttons.indexOf(document.activeElement);
        const step = e.key === 'ArrowDown' ? 1 : -1;
        buttons[(current + step + buttons.length) % buttons.length].focus();
      }
    }
    trigger.addEventListener('click',()=>choices.hidden ? open() : close(true));
    box.addEventListener('keydown',keys);
    const dismiss = e => {
      if (!inline && !choices.hidden && !box.contains(e.target)) close(false);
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
    return {box, inset, choices, hide:() => close(false), inline(on) {
      inline = on;
      trigger.setAttribute('aria-expanded','false');
      (on ? inset : box).append(choices);
      choices.hidden = !on;
    }};
  }

  // Both the mirrored and themed sheets use pixel type, including in media
  // queries. Parameterise those sizes once, never measure/rescale individual
  // cards. Only the reading area defines --reading, so the toolbar stays put.
  function prepareReadingSizes() {
    function scale(rules) {
      for (const rule of rules) {
        if (rule.cssRules) scale(rule.cssRules);
        if (!rule.selectorText || !rule.style) continue;
        const style = rule.style;
        const name = style.fontSize ? 'font-size' : 'font';
        const value = style.getPropertyValue(name);
        const next = value.replace(/(^|\s)(\d+(?:\.\d+)?px)(?=\/|\s|$)/,
          '$1calc($2 * var(--reading, 1))');
        if (next !== value) style.setProperty(name, next, style.getPropertyPriority(name));
      }
    }
    const sheets = ['style.css', 'club/themes.css'].map(path => new URL(path, location.href).pathname);
    for (const sheet of document.styleSheets) {
      if (!sheet.href) continue;
      const url = new URL(sheet.href);
      if (url.origin === location.origin && sheets.includes(url.pathname)) scale(sheet.cssRules);
    }
  }

  function readingSize(looks) {
    const storageKey = 'engsong_club_text_v1';
    const min = 60, max = 200, step = 5;
    const menu = node('details', 'club-size');
    const summary = node('summary', '', '字體大小');
    const value = node('span', 'club-size-value');
    const mark = node('span', 'club-size-mark', 'Aa');
    mark.setAttribute('aria-hidden', 'true');
    summary.prepend(mark);
    summary.append(value);
    const panel = node('div', 'club-size-panel');
    const range = node('input', 'club-range');
    Object.assign(range, {type:'range', min, max, step, value:100});
    range.setAttribute('aria-label', '內文字體大小');
    const down = button('club-size-step', 'A−');
    const up = button('club-size-step', 'A+');
    down.setAttribute('aria-label', '縮小文字');
    up.setAttribute('aria-label', '放大文字');
    const reset = button('club-size-reset', '還原');
    reset.setAttribute('aria-label', '還原字體大小為 100%');
    const sample = node('span', 'club-size-sample', '作品與心得');
    panel.append(down, range, up, sample, reset);
    menu.append(summary, panel);
    let prepared = false;
    function apply(n, save) {
      const size = n >= min && n <= max && (n - min) % step === 0 ? n : 100;
      if (size !== 100 && !prepared) { prepareReadingSizes(); prepared = true; }
      root.style.setProperty('--club-scale', String(size / 100));
      root.toggleAttribute('data-large-text', size >= 135);
      range.value = String(size);
      range.setAttribute('aria-valuetext', size + '%');
      value.textContent = size + '%';
      down.disabled = size === min;
      up.disabled = size === max;
      if (!save) return;
      try {
        if (size === 100) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, String(size));
      } catch (_) { /* The current page still works without storage. */ }
    }
    function load() {
      let saved;
      try { saved = Number(localStorage.getItem(storageKey)); } catch (_) {}
      apply(saved, false);
    }
    range.addEventListener('input', () => apply(range.valueAsNumber, true));
    down.addEventListener('click', () => apply(range.valueAsNumber - step, true));
    up.addEventListener('click', () => apply(range.valueAsNumber + step, true));
    reset.addEventListener('click', () => apply(100, true));
    window.addEventListener('storage', e => { if (!e.key || e.key === storageKey) load(); });
    window.addEventListener('pageshow', e => { if (e.persisted) load(); });
    load();

    const small = matchMedia('(max-width: 920px)');
    const drawer = looks.inset.closest('dialog');
    const direct = node('div','club-size direct-size');
    const label = node('h2','setting-title','字體大小');
    direct.append(label);
    drawer?.querySelector('.helper-launch').before(direct);
    function place() {
      menu.open = false;
      if (drawer && small.matches) {
        label.append(value);
        direct.append(panel);
      } else {
        summary.append(value);
        menu.append(panel);
        if (small.matches) looks.choices.append(menu);
        else looks.box.prepend(menu);
      }
    }
    place();
    small.addEventListener('change', place);
    drawer?.addEventListener('close', () => { menu.open = false; });
    summary.addEventListener('click', () => {
      if (!menu.open && !looks.choices.contains(menu)) looks.hide();
    });
    const dismiss = e => {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    };
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', e => { if (!small.matches) dismiss(e); });
    menu.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !menu.open) return;
      e.preventDefault();
      e.stopPropagation();
      menu.open = false;
      summary.focus();
    });
  }

  // Keys are the existing destinations, independent of link order or language.
  const drawerIcons = {
    shuffle:'M3 6h2c5 0 9 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 5-4M14 9q2-3 4-3h3m-3-3 3 3-3 3',
    members:'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21c0-9 16-9 16 0M16 4a4 4 0 0 1 0 8M18 15q4 1 4 6',
    appearance:'M12 3C6 3 2 7 2 12s4.5 9 9.5 9c3 0 3-2.3 2.2-3.7-1.1-2 .5-3.2 2.6-3.2H18c6 0 5-11.1-6-11.1ZM7 11h.15M10 7.6h.15M15 7.6h.15M18 10.6h.15',
    favorites:'M20.8 5.7a5.6 5.6 0 0 0-8 0l-.8.9-.9-.9a5.6 5.6 0 0 0-8 8l8.9 8.1 8.8-8.1a5.6 5.6 0 0 0 0-8Z',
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
    path.setAttribute('d', drawerIcons[key==='hotThemes' ? 'themes' : key] || drawerIcons.more);
    icon.append(path);
    return icon;
  }

  function helperGallery(panel) {
    const open = button('helper-launch','小幫手造型');
    open.append(node('span','','預覽'));
    open.setAttribute('aria-haspopup','dialog');
    const gallery = node('dialog','helper-gallery');
    gallery.setAttribute('aria-label','小幫手造型預覽');
    const top = node('div','helper-top'), close = button('settings-back','回外觀');
    close.onclick = () => gallery.close();
    const pages = node('div','helper-pages'), list = node('div','helper-list');
    const cards = [['garden','花園電台'],['forest','森林合唱團'],['rock','岩灰']].map(([id,name])=>{
      const figure = node('figure',''), img = node('img','');
      img.width=2500;
      img.height=1686;
      figure.append(node('figcaption','',name),img);
      list.append(figure);
      return {id,name,img};
    });
    function show(tab,src) {
      for (const btn of pages.children) btn.setAttribute('aria-pressed',String(btn===tab));
      for (const {id,name,img} of cards) {
        img.alt = name+'・'+tab.textContent+'圖文選單';
        img.src = 'looks/img/'+id+'/menu-'+src+'.jpg';
      }
      list.scrollTop=0;
    }
    for (const [id,name] of [['daily','常用'],['club','社團'],['surprise','驚喜活動']]) {
      const tab=button('',name);
      tab.onclick=()=>show(tab,id);
      pages.append(tab);
    }
    top.append(close,node('b','','小幫手造型預覽'));
    gallery.append(top,pages,list,node('p','','到 LINE 小幫手的「我的資料」點「換造型」。'));
    panel.append(gallery);
    open.onclick=()=>{pages.firstChild.click();gallery.showModal();};
    return open;
  }

  // Only draw on demand. Data-light pages use the home catalog, never a second copy.
  function randomListening(panel) {
    const modal = node('dialog','random-listen');
    modal.setAttribute('aria-label','隨機聽一首');
    const record = node('div','record');
    const info = node('div','track-info');
    info.setAttribute('aria-live','polite');
    const play = shortcut('','play-link','聽這首 ↗');
    play.target='_blank';
    play.rel='noopener noreferrer';
    const next = button('another','再抽一首');
    next.prepend(drawerIcon('shuffle'));
    const back = button('to-menu','回聽歌');
    back.onclick=()=>modal.close();
    modal.append(record,info,play,next,back);
    panel.append(modal);
    let last='';
    function draw(){
      const pool=(window.D||[]).filter(row=>{
        if (!row.link) return false;
        try {
          const u=new URL(row.link);
          return u.protocol==='https:' && !u.username && !u.password && u.hostname.includes('.');
        } catch (_) {return false;}
      });
      const rest=pool.filter(row=>row.link!==last);
      const row=rest[Math.floor(Math.random()*rest.length)] || pool[0];
      if (row) {
        last=play.href=row.link;
        info.replaceChildren(node('h2','',row.song||'未命名作品'),
          node('p','',row.m+' 翻唱 · '+row.s));
      } else info.textContent='目前沒有可開啟的作品。';
      play.hidden=!row;
      next.hidden=!pool.some(r=>r.link!==last);
      if (!modal.open) modal.showModal();
    }
    next.onclick=draw;
    return draw;
  }


  function mobileNavigation(bar, nav, looks) {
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
    const wordmark = node('b', '', '選單');
    const close = button('club-drawer-close');
    close.setAttribute('aria-label', '關閉網站選單');
    head.append(wordmark, close);
    const links = node('nav', 'club-drawer-links');
    links.setAttribute('aria-label', '社團網站');
    const rail = node('div', 'rail');
    rail.setAttribute('role', 'group');
    rail.setAttribute('aria-label', '選單分類');
    const art = node('div', 'art');
    art.setAttribute('aria-hidden', 'true');
    panel.classList.add('integrated');
    panel.append(head, links, art);
    links.append(rail);

    const albums = /*PUBLISHED_ALBUMS*/[];
    const narrow = matchMedia('(max-width:349px)');
    const compact = () => narrow.matches || root.hasAttribute('data-large-text');
    const sections = new Map(), tabs = new Map();
    const labels = {songs:'全部作品', board:'主唱排行', top:'熱門歌曲榜', hall:'MVP 精選輯',
      themes:'主題庫', rules:'社團規則', more:'連結與書籤'};
    const remaining = new Set(nav.querySelectorAll('a[href]'));
    const activeArtist = () => document.querySelector('.album-name')?.textContent || window.INITM;
    let selected = 'listen', previous = 'listen';
    function entry(key, url, label) {
      const source = [...remaining].find(a => a.dataset.v === key);
      remaining.delete(source);
      const a = shortcut(url || source.getAttribute('href'), '', label || labels[key] || source.textContent.trim());
      a.dataset.v = key;
      a.prepend(drawerIcon(key));
      return a;
    }
    function section(id, title, icon) {
      const tab = button('category', title);
      tab.prepend(drawerIcon(icon));
      tab.dataset.group = id;
      const part = node('div','club-drawer-section');
      part.id = 'club-part-' + id;
      part.append(node('span','',title));
      tab.setAttribute('aria-controls',part.id);
      tab.addEventListener('click',()=>activate(id));
      sections.set(id,part);
      tabs.set(id,tab);
      rail.append(tab);
      links.append(part);
      return part;
    }
    const listen = section('listen','聽歌','appreciate');
    const shuffle = entry('shuffle','home.html?shuffle','隨機聽一首');
    listen.append(shuffle,entry('home'),entry('songs'),entry('appreciate'));
    const roster = section('members','社員','members');
    roster.classList.add('roster');
    for (const [i,[name,total]] of albums.entries()) {
      const a = newTab(shortcut('me-'+encodeURIComponent(name)+'.html','',name));
      a.dataset.artist = name;
      a.setAttribute('aria-label',name+' 的翻唱專輯，'+total+' 首有連結的作品，另開分頁');
      const disc = node('span','mini-disc');
      disc.setAttribute('aria-hidden','true');
      a.style.setProperty('--disc-tone',['#ffab91','#9ce4d5','#ffdb88','#d4beff'][i%4]);
      a.prepend(disc);
      a.append(node('small','',total+' 首'));
      roster.append(a);
    }
    if (!albums.length) roster.append(node('p','','目前沒有公開專輯。'));

    // Favorites is a direct destination, including in the single-column layout.
    const favorite = entry('favorites',null,'收藏');
    favorite.className = 'category';
    favorite.dataset.group = 'favorites';
    const compactFavorite = entry('saved',favorite.getAttribute('href'),'收藏');
    compactFavorite.replaceChildren(drawerIcon('favorites'),'收藏');
    rail.append(favorite);
    links.append(compactFavorite);

    const charts = section('charts','榜單','top');
    charts.append(entry('top'), entry('hotThemes','themes.html?sort=hot','熱門主題榜'),entry('board'),entry('hall'));
    const club = section('club','社務','rules');
    club.append(entry('leave'),entry('themes'),entry('rules'),entry('more'));
    for (const a of remaining) club.append(entry(a.dataset.v));

    const compactOpen = button('compact-open','外觀');
    compactOpen.prepend(drawerIcon('appearance'));
    links.append(compactOpen);
    const settings = section('appearance','外觀','appearance');
    settings.className = 'appearance';
    const back = button('settings-back','返回選單');
    settings.replaceChildren(back, looks.inset);
    compactOpen.setAttribute('aria-controls',settings.id);
    compactOpen.onclick = () => {activate('appearance'); back.focus({preventScroll:true});};
    back.onclick = () => {activate(previous); compactOpen.focus();};

    const gallery = helperGallery(panel);
    settings.insertBefore(gallery,looks.inset);
    gallery.after(node('h2','setting-title','網站造型'));
    const draw = randomListening(panel);
    shuffle.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !window.D?.length) return;
      e.preventDefault();
      e.stopPropagation();
      draw();
    });

    function activate(id,initial=false) {
      const split = !compact(), editing = id==='appearance';
      if (!editing) previous = id;
      selected = id;
      panel.classList.toggle('split',split);
      panel.classList.toggle('adjusting',editing);
      panel.classList.toggle('listing',id==='members');
      rail.hidden = !split;
      compactFavorite.hidden = compactOpen.hidden = split || editing;
      back.hidden = split;
      for (const [key,part] of sections) {
        const active = key===id;
        tabs.get(key).setAttribute('aria-pressed',String(active));
        part.hidden = split || editing ? !active : key==='appearance';
      }
      const part = sections.get(id);
      if (!initial && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
        part.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:150});
      }
      if (!initial || !editing) {
        part.scrollTop = 0;
        links.scrollTop = 0;
      }
      const selectedLink = (split ? part : links).querySelector('[aria-current=page]');
      if (selectedLink && !editing) {
        const scroller = split ? part : links;
        const overflow = selectedLink.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom;
        if (overflow > 0) scroller.scrollTop += overflow + 8;
      }
    }
    function populate() {
      const view = root.dataset.clubView;
      const artist = activeArtist();
      const hot = view==='themes' && document.querySelector('#ctl .chip.on')?.textContent==='最熱門';
      let group = 'listen';
      for (const [key,part] of sections) {
        for (const a of part.querySelectorAll('a')) {
          const current = artist ? a.dataset.artist===artist : a.dataset.v===(hot?'hotThemes':view);
          if (current) { a.setAttribute('aria-current','page'); group = key; }
          else a.removeAttribute('aria-current');
        }
      }
      for (const a of [favorite,compactFavorite]) {
        if (view==='favorites') a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
      looks.inline(true);
      settings.scrollTop = rail.scrollTop = 0;
      activate(group,true);
    }
    function reflow() {
      if (panel.open && !panel.querySelector('.club-range:active')) activate(selected,true);
    }
    narrow.addEventListener('change',reflow);
    new MutationObserver(reflow).observe(root,{attributes:true,attributeFilter:['data-large-text']});
    panel.addEventListener('change',e=>{if(e.target.matches('.club-range')) reflow();});
    panel.addEventListener('cancel',e=>{
      if (compact() && selected==='appearance') { e.preventDefault(); back.click(); }
    });
    function reset() {
      for (const sub of panel.querySelectorAll('dialog[open]')) sub.close();
      looks.inline(false);
      root.classList.remove('club-drawer-open');
      trigger.setAttribute('aria-expanded','false');
    }
    function dismiss() {
      if (panel.open) panel.close();
      reset();
    }
    trigger.addEventListener('click', () => {
      if (!small.matches || panel.open) return;
      panel.showModal();
      populate();
      root.classList.add('club-drawer-open');
      trigger.setAttribute('aria-expanded','true');
    });
    close.addEventListener('click',dismiss);
    panel.addEventListener('close',()=>{ if (!panel.open) reset(); });
    panel.addEventListener('click', e => {
      if (e.target===panel && e.clientX>=panel.getBoundingClientRect().right) dismiss();
    });
    links.addEventListener('click', e=>{ if (e.target.closest('a')) dismiss(); });
    let start;
    panel.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && e.target.closest('dialog')===panel && !e.target.closest('.club-size') ? e.touches[0] : null;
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
    const params = new URLSearchParams(location.search);
    if (params.has('shuffle') && nav.querySelector('[data-v=home].cur')) {
      params.delete('shuffle');
      history.replaceState(history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);
      if (small.matches) { trigger.click(); draw(); }
      else document.querySelector('#count .drawSong')?.click();
    }
  }

  // Only return to a club page, never another site or another project on this host.
  const clubRoot = new URL('.', location.href);
  function clubPage(value) {
    if (!value) return null;
    let url;
    try { url = new URL(value); } catch (_) { return null; }
    if (url.origin !== clubRoot.origin || !url.pathname.startsWith(clubRoot.pathname)) return null;
    const path = url.pathname.slice(clubRoot.pathname.length);
    return /^(?:(?:index|home|songs|board|leave|appreciate|top|themes|hall|rules|more|me-[^/]+)\.html|(?:looks|mix)\/(?:index\.html)?)?$/.test(path) ? url : null;
  }

  // WebViews without the Navigation API cannot inspect an adjacent history entry.
  // Keep a tab-local trail of anonymous entry IDs only, never URLs or form data.
  function legacyTrail(source) {
    const key = 'engsong_club_steps_v1';
    let id = history.state?.clubStep;
    function read() {
      const value = JSON.parse(sessionStorage.getItem(key) || 'null');
      return Array.isArray(value?.steps) ? value : {steps:[], at:-1};
    }
    try {
      const state = read();
      if (!id || !state.steps.includes(id)) {
        id = Date.now().toString(36) + Math.random().toString(36).slice(2);
        state.steps = source && history.length > 1 ? state.steps.slice(0, state.at + 1) : [];
        state.steps.push(id);
        state.steps = state.steps.slice(-50);
        state.at = state.steps.length - 1;
        sessionStorage.setItem(key, JSON.stringify(state));
      }
    } catch (_) { return () => false; }
    return () => {
      try {
        if (history.state?.clubStep !== id) history.replaceState({...history.state, clubStep:id}, '');
        const state = read();
        const at = state.steps.indexOf(id);
        if (at < 0) return false;
        if (at !== state.at) sessionStorage.setItem(key, JSON.stringify({...state, at}));
        return at + 1 < state.steps.length;
      } catch (_) { return false; }
    };
  }

  function bottomNavigation(nav) {
    const dock = node('div', 'club-bottom');
    dock.setAttribute('role', 'navigation');
    dock.setAttribute('aria-label', '頁面導覽');
    const back = button('club-back', '上一頁');
    const home = shortcut(nav.querySelector('[data-v=home]')?.getAttribute('href') || 'home.html',
      'club-home', '首頁');
    const next = button('club-next', '下一頁');
    const icon = (link, path) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const line = document.createElementNS(svg.namespaceURI, 'path');
      line.setAttribute('d', path);
      svg.append(line);
      link.prepend(svg);
    };
    icon(back, 'M15 5l-7 7 7 7');
    icon(home, 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z');
    icon(next, 'M9 5l7 7-7 7');
    dock.append(back, home, next);
    document.body.append(dock);
    document.body.classList.add('club-has-controls');
    const source = clubPage(document.referrer);
    const legacy = window.navigation?.currentEntry ? null : legacyTrail(source);
    const fromTab = () => history.length === 1 && source && source.pathname !== location.pathname;
    const board = () => root.dataset.clubView === 'board';
    const ranking = () => board() && document.querySelector('#ctl > button.clr');
    let artist = '', hasNext = false;
    function resumeAlbum() {
      if (!artist || !board() || ranking()) return null;
      return [...document.querySelectorAll('#list button.membtn')].find(b => b.textContent.trim() === artist);
    }
    function adjacent(delta) {
      const n = window.navigation;
      if (n?.currentEntry) return clubPage(n.entries()[n.currentEntry.index + delta]?.url);
      return delta < 0 ? history.length > 1 && source : hasNext;
    }
    function update() {
      hasNext = legacy?.() || false;
      back.hidden = back.disabled = !(ranking() || fromTab() || adjacent(-1));
      next.hidden = next.disabled = !(resumeAlbum() || adjacent(1));
      const empty = back.hidden && next.hidden;
      root.toggleAttribute('data-empty-dock', empty);
      dock.hidden = empty;
      if (root.dataset.clubView === 'home') home.setAttribute('aria-current', 'page');
      else home.removeAttribute('aria-current');
    }
    // The ranking renders albums in place. Its own controls preserve sort and scroll.
    document.addEventListener('click', event => {
      if (!board()) return;
      if (event.target.closest('#ctl > button.clr')) {
        artist = document.querySelector('.album-name')?.textContent.trim() || '';
      } else if (event.target.closest('button.membtn')) artist = '';
    }, true);
    back.addEventListener('click', () => {
      const parent = ranking();
      if (fromTab()) {
        const policy = document.createElement('meta');
        policy.name = 'referrer';
        policy.content = 'no-referrer';
        document.head.append(policy);
        location.replace(source.pathname + source.search + source.hash);
      } else if (parent) parent.click();
      else if (adjacent(-1)) history.back();
    });
    next.addEventListener('click', () => {
      const album = resumeAlbum();
      if (album) album.click();
      else if (adjacent(1)) history.forward();
    });
    home.addEventListener('click', e => {
      if (root.dataset.clubView !== 'home' || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      window.scrollTo({top:0,behavior:'instant'});
    });
    window.addEventListener('pageshow', update);
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    // The mini player disappears on albums and changes height with the type size.
    const player = document.querySelector('.player');
    if (player) {
      const measure = () => root.style.setProperty('--club-player-height', player.offsetHeight + 'px');
      measure();
      // Restore the player's space before the album's next-frame scroll restoration.
      // Waiting for ResizeObserver alone clamps the final row one player-height too high.
      new MutationObserver(measure).observe(root, {attributes:true, attributeFilter:['data-album']});
      if (window.ResizeObserver) new ResizeObserver(measure).observe(player, {box:'border-box'});
      else window.addEventListener('resize', measure);
    }
    return update;
  }

  // Keep both live toolbars in their original places. The decorative space above
  // and below the controls may scroll away without changing the page height.
  function stickyNavigation(bar, nav) {
    const shade = node('span', 'club-bar-shade');
    shade.setAttribute('aria-hidden', 'true');
    bar.append(shade);
    const top = document.getElementById('top');
    if (top) {
      top.setAttribute('aria-label', '回到頁首');
      top.title = '回到頁首';
    }
    let inset = 0;
    function pin() {
      root.classList.toggle('club-pinned', window.scrollY > inset);
    }
    function measure() {
      const height = bar.offsetHeight;
      const art = root.classList.contains('club-art');
      const tools = art ? Math.min(60, height) : height;
      inset = Math.floor((height - tools) / 2);
      root.style.setProperty('--club-bar-trim', inset + 'px');
      root.style.setProperty('--club-bar-height', tools + 'px');
      root.style.setProperty('--club-nav-height', nav.offsetHeight + 'px');
      pin();
    }
    measure();
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(measure);
      observer.observe(bar, {box:'border-box'});
      observer.observe(nav, {box:'border-box'});
    } else {
      window.addEventListener('resize', measure);
      new MutationObserver(measure).observe(root, {attributes:true, attributeFilter:['data-club']});
    }
    window.addEventListener('scroll', pin, {passive:true});
    window.addEventListener('pageshow', measure);
  }

  // Keep the reading position, random order and expanded notes in the original tab.
  function newTab(link) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (clubPage(link.href)) {
      link.rel = 'noopener';
      link.referrerPolicy = 'same-origin';
    }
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
    copy.append(node('strong', '', '小幫手造型預覽'), node('span', '', '比較森林合唱團、花園電台和岩灰的選單與小卡。'));
    link.append(pair, copy, node('span', 'club-try', '試玩三款造型'));
    card.append(link);
    return card;
  }

  function memberLimit() {
    const card = node('section', 'stat club-member-limit');
    const about = node('h2', '', '一起唱英文歌');
    const rules = node('p', 'c', '每週跟著主題選一首歌，錄好翻唱、分享給大家。心得可以晚點補。');
    const time = node('p','c','週一 23:59 前選歌，週日 23:59 前交歌。當週評審免交歌，隔週聽歌、寫講評。');
    const join = node('p','c');
    join.append(node('strong','','想加入？'), ' 請透過介紹你來的社員或原本的社團聯絡管道，向主揪詢問名額。');
    const cap = node('details','club-limit');
    cap.append(node('summary','','為什麼最多收 14 人？'),
      node('p','c','英唱小幫手使用 LINE 官方帳號，每月有 200 則免費推播額度。群組公告發給 14 人就會用掉 14 則，還要留一些給個別提醒。'));
    card.append(about,rules,time,join,cap);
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
    const library = shortcut('songs.html?favorites', '', '我的最愛');
    library.dataset.v = 'favorites';
    const songsLink = nav.querySelector('[data-v=songs]');
    const weekly = nav.querySelector('[data-v=appreciate]');
    if (weekly) weekly.textContent = '每週最新';
    const artists = nav.querySelector('[data-v=board]');
    if (artists) artists.textContent = '社員專輯';
    if (songsLink) songsLink.after(library);
    else nav.append(library);
    const looks = picker(host);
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
    mobileNavigation(bar, nav, looks);
    readingSize(looks);
    const updateDock = bottomNavigation(nav);
    const feature = node('div', 'club-feature');
    const cover = shortcut('songs.html', 'club-cover');
    cover.setAttribute('aria-label', '作品集，聽聽大家的翻唱');
    // In the forest layout the drawing and live title share one link.
    const label = node('span', 'club-cover-label');
    label.append(node('i', '', 'Song Club'), node('strong', '', '作品集'), node('span', '', '聽聽大家的翻唱'));
    cover.append(label);
    feature.append(cover, shortcut('appreciate.html', 'club-jump club-judge', '每週最新'),
      shortcut('hall.html', 'club-jump', 'MVP 精選輯'),
      shortcut('rules.html', 'club-jump', '社團規則'));
    list.before(feature);

    function decorate() {
      const current = location.pathname.endsWith('/songs.html') && new URLSearchParams(location.search).has('favorites')
        ? library : nav.querySelector('.cur');
      if (current === library && !library.classList.contains('cur')) {
        songsLink?.classList.remove('cur');
        library.classList.add('cur');
      }
      const view = current ? current.dataset.v : '';
      root.dataset.clubView = view;
      updateDock();
      for (const a of nav.querySelectorAll('a')) {
        if (current === a) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      }
      if (view === 'more' && !list.querySelector('.club-ballot')) list.prepend(looksEntry());
      if (view === 'rules' && !list.querySelector('.club-member-limit')) list.prepend(memberLimit());
      if (view === 'appreciate') {
        const title = heading?.querySelector('span');
        if (title?.lastChild?.nodeType === Node.TEXT_NODE) title.lastChild.data = '每週最新';
        const sub = document.getElementById('sub');
        if (sub && sub.textContent.includes('評審入口')) sub.textContent = '公開欣賞 · 評選請從 LINE「我輪值」進入';
        const last = document.querySelector('#ctl .wktab.last .wt2');
        if (last?.textContent.includes('評審')) last.textContent = '已截稿';
        const label = document.querySelector('.wkhead .wkbig');
        const week = document.querySelector('#ctl select')?.value;
        const match = week?.match(/^(\d{4})Q([1-4])-W(\d+)$/);
        if (heading && match) heading.dataset.edition = match[1] + ' Q' + match[2] + ' · W' + match[3];
        else if (heading) delete heading.dataset.edition;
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
    if (root.dataset.clubView==='themes' && new URLSearchParams(location.search).get('sort')==='hot') {
      const hot = [...document.querySelectorAll('#ctl .chip')].find(b=>b.textContent==='最熱門');
      hot?.click();
    }
    stickyNavigation(bar, nav);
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
