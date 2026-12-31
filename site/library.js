/* Only public recordings can leave this device, as IDs in the playlist fragment. */
(() => {
  'use strict';
  const ids = /*TRACK_INDEX*/{};
  const key = 'engsong_club_favorites_v1';
  const root = document.documentElement;
  const el = (tag, cls, label) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (label) n.textContent = label;
    return n;
  };
  const names = {home:'首頁',songs:'全部作品',board:'社員專輯',appreciate:'每週作品',rules:'社團規則',
    hall:'得獎精選',themes:'歷屆主題',top:'熱門翻唱',leave:'請假與點數',more:'更多'};
  const lookup = new Map();
  function recordingId(link) {
    if (!link || !window.crypto?.subtle) return Promise.resolve();
    const text = link.trim();
    if (!lookup.has(text)) {
      const bytes = new TextEncoder().encode(text);
      lookup.set(text, crypto.subtle.digest('SHA-256',bytes).then(hash => {
        const k = Array.from(new Uint8Array(hash,0,8), x => x.toString(16).padStart(2,'0')).join('');
        return ids[k];
      }).catch(() => null));
    }
    return lookup.get(text);
  }
  function pageLabel(path) {
    if (typeof path !== 'string') return '';
    if (/^[a-z]+\.html$/.test(path)) return names[path.slice(0,-5)] || '';
    const m = path.match(/^(?:me-([\w%-]+)\.html|board\.html#([\w%-]+))$/);
    if (m) {
      try {
        const who = decodeURIComponent(m[1] || m[2]);
        if (/^[\p{L}\p{M}\p{N} _.-]+$/u.test(who)) return who + ' 的專輯';
      } catch (_) {}
    }
    if (/^appreciate\.html#\d{4}Q[1-4]-W\d+$/.test(path)) return '每週作品 · ' + path.split('#')[1];
    return '';
  }
  function pagePath() {
    const artist = document.querySelector('#list .album-name')?.textContent;
    if (artist) return (window.MEMBERS || []).includes(artist) ? 'me-' + encodeURIComponent(artist) + '.html'
      : 'board.html#' + encodeURIComponent(artist);
    const view = root.dataset.clubView;
    if (view === 'appreciate') {
      const week = document.querySelector('#ctl select')?.value;
      if (week && /^\d{4}Q[1-4]-W\d+$/.test(week)) return 'appreciate.html#' + week;
    }
    return view + '.html';
  }
  function load() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    const read = (name, test) => new Set(Array.isArray(saved?.[name]) ? saved[name].filter(test) : []);
    return {pages:read('pages',pageLabel),tracks:read('tracks',id=>typeof id === 'string' && /^[\w-]{8}$/.test(id))};
  }
  let store = load(), pageButton, library, timer, notice;
  const catalog = new Map();
  const index = new Map();
  function say(text, action, callback) {
    clearTimeout(timer);
    notice.replaceChildren(el('span','',text));
    if (action) {
      const control = el(callback ? 'button' : 'a','',action);
      if (callback) {
        control.type = 'button';
        control.onclick = callback;
      } else control.href = 'songs.html?favorites';
      notice.append(control);
    }
    const dismiss = () => {
      if (notice.contains(document.activeElement)) timer = setTimeout(dismiss,2000);
      else notice.replaceChildren();
    };
    timer = setTimeout(dismiss,action ? 5200 : 2300);
  }
  function sync(b) {
    const {kind,ref} = b.dataset;
    const saved = store[kind].has(ref);
    b.setAttribute('aria-pressed', String(saved));
    b.title = (saved ? '取消收藏' : '收藏') + (kind === 'tracks' ? '這首歌' : '此頁');
    b.setAttribute('aria-label', b.title);
  }
  function updatePage() {
    if (!pageButton) return;
    pageButton.dataset.ref = pagePath();
    pageButton.hidden = !pageLabel(pageButton.dataset.ref);
    sync(pageButton);
  }
  function refresh() {
    updatePage();
    for (const b of document.querySelectorAll('.club-heart')) sync(b);
    if (library) draw();
  }
  function persist() {
    try {
      localStorage.setItem(key,JSON.stringify({pages:[...store.pages],tracks:[...store.tracks]}));
      return true;
    } catch (_) {
      say('瀏覽器無法儲存，僅保留在本頁');
      return false;
    }
  }
  function toggle(kind, ref) {
    if (kind === 'pages' ? !pageLabel(ref) : !ref) return;
    const add = !store[kind].has(ref);
    const original = [...store[kind]].indexOf(ref);
    if (add) store[kind] = new Set([ref,...store[kind]]);
    else store[kind].delete(ref);
    if (persist()) {
      if (add) say('已加入我的最愛',kind === 'tracks' ? '查看歌單' : '查看收藏');
      else say('已取消收藏','復原',() => {
        const remaining = [...store[kind]];
        remaining.splice(original,0,ref);
        store[kind] = new Set(remaining);
        if (persist()) say('已復原');
        refresh();
      });
    }
    refresh();
  }
  function heart(kind,ref) {
    const b = el('button','club-heart');
    b.type = 'button';
    b.dataset.kind = kind;
    b.dataset.ref = ref;
    // Static icon. Never interpolate a song, page title, or URL into markup.
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.8 5.8a5.6 5.6 0 0 0-8 0L12 6.7l-.9-.9a5.6 5.6 0 0 0-8 8l8.9 8.1 8.8-8.1a5.6 5.6 0 0 0 0-8Z"/></svg>';
    sync(b);
    b.addEventListener('click', e => {
      e.stopPropagation();
      toggle(kind,b.dataset.ref);
    });
    return b;
  }
  const seen = new WeakSet();
  const targets = '.album-track a.album-play,.card a.plink,.club-track a.club-record,.home-hit a.plink,a.drawPlay';
  function addStars(node) {
    if (node.nodeType !== 1 || node.closest('[inert]')) return;
    const mount = async a => {
      if (seen.has(a)) return;
      seen.add(a);
      const id = await recordingId(index.get(a.href) || a.getAttribute('href'));
      const track = a.closest('.album-track,.card,.club-track,.home-hit') || (a.matches('.drawPlay') && a.parentElement);
      if (!id || !track || track.querySelector('.club-heart')) return;
      const b = heart('tracks',id);
      const tools = track.querySelector('.album-notes');
      if (tools) tools.prepend(b);
      else if (track.matches('.club-track,.home-hit') || a.matches('.drawPlay')) track.append(b);
      else a.before(b);
    };
    if (node.matches(targets)) mount(node);
    node.querySelectorAll(targets).forEach(mount);
  }
  async function share(ids) {
    const url = new URL('mix/#v1-' + ids.join(''),location.href).href;
    if (navigator.share) {
      try { await navigator.share({url}); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); say('已複製歌單網址'); }
    catch (_) {
      const field = library.querySelector('input');
      field.value = url;
      field.hidden = false;
      field.focus();
      field.select();
      say('長按複製歌單網址');
    }
  }
  function draw() {
    const tracks = [...store.tracks].filter(id => catalog.has(id));
    const pages = [...store.pages];
    const hero = el('div','favorite-hero');
    hero.append(el('small','','ENGLISH SONG CLUB'),el('h1','','我的最愛'));
    if (tracks.length) {
      const button = el('button','favorite-share','分享歌單');
      button.type = 'button';
      button.addEventListener('click',()=>share(tracks));
      hero.append(button);
    }
    const field = el('input','favorite-url');
    field.setAttribute('aria-label','歌單網址');
    field.readOnly = field.hidden = true;
    const note = el('p','favorite-hint',tracks.length ? '分享這 ' + tracks.length + ' 首歌，收藏的頁面只有自己看得到。' :
      '點歌旁的愛心存成歌單，點右上角的愛心收藏頁面。');
    library.replaceChildren(hero,field,note);
    if (!tracks.length) {
      const browse = el('a','favorite-browse','去聽歌 ›');
      browse.href = 'songs.html';
      library.append(browse);
    }
    for (const [kind, title, rows] of [['tracks','歌曲',tracks],['pages','頁面',pages]]) {
      if (!rows.length) continue;
      library.append(el('h2','',title));
      for (const ref of rows) {
        const row = el('div','favorite-row');
        const song = catalog.get(ref);
        const a = el('a',song ? 'plink' : 'favorite-page');
        if (song) {
          a.href = song.link;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          const credit = el('span','favorite-title');
          credit.append(el('strong','',song.song),el('small','',song.m + ' 翻唱'));
          a.append(el('span','pbtn','▶'),credit);
        } else {
          a.href = ref;
          a.textContent = pageLabel(ref);
        }
        row.append(a,heart(kind,ref));
        library.append(row);
      }
    }
    if (store.tracks.size > tracks.length) {
      const clear = el('button','favorite-browse','清除已下架的收藏');
      clear.type = 'button';
      clear.onclick = () => {
        store.tracks = new Set(tracks);
        if (persist()) say('已清除下架作品');
        refresh();
      };
      library.append(clear);
    }
  }
  // Keep the public review order and all original cards, including unlinked submissions.
  function weekly(list) {
    const mode = matchMedia('(max-width:920px)');
    const strip = el('div','album-switch week-switch');
    const label = el('span','');
    label.setAttribute('role','status');
    let cards = [], current = 0;
    function arrow(name,text,step) {
      const b = el('button','',text);
      b.type = 'button';
      b.setAttribute('aria-label',name);
      b.onclick = () => list.scrollTo({left:(current+step)*list.clientWidth,behavior:'instant'});
      return b;
    }
    const prev = arrow('上一首','‹',-1), next = arrow('下一首','›',1);
    strip.append(prev,label,next);
    list.before(strip);
    const size = () => {
      if (!strip.hidden && cards[current]) list.style.height = cards[current].offsetHeight + 'px';
      else list.style.height = '';
    };
    const observer = window.ResizeObserver && new ResizeObserver(size);
    function draw() {
      prev.hidden = current === 0;
      next.hidden = current === cards.length-1;
      label.textContent = (cards[current]?.querySelector('.rvname')?.textContent || '') +
        ' · ' + (current+1) + ' / ' + cards.length;
      size();
    }
    function layout() {
      strip.hidden = !mode.matches || cards.length < 2 || cards.length !== list.childElementCount;
      list.classList.toggle('weekly-swipe',!strip.hidden);
      draw();
      if (!strip.hidden) list.scrollLeft = current*list.clientWidth;
    }
    function reset() {
      observer?.disconnect();
      current = 0;
      cards = [...list.querySelectorAll(':scope > .card.rv')];
      for (const card of cards) observer?.observe(card);
      layout();
    }
    list.addEventListener('scroll',()=>{
      if (strip.hidden || !list.clientWidth) return;
      const i = Math.min(cards.length-1, Math.max(0,Math.round(list.scrollLeft/list.clientWidth)));
      if (current === i) return;
      list.dispatchEvent(new Event('club-jump',{bubbles:true}));
      current = i;
      draw();
      if (list.getBoundingClientRect().top < strip.getBoundingClientRect().bottom - 1)
        list.scrollIntoView({block:'start',behavior:'instant'});
    },{passive:true});
    new MutationObserver(reset).observe(list,{childList:true});
    window.addEventListener('resize',layout);
    reset();
  }
  function memberShelf(list) {
    const section = el('section','member-shelf');
    section.setAttribute('aria-label','社員專輯');
    const rail = el('div','');
    section.append(el('h2','','社員專輯'),rail);
    let previous = '';
    function sync() {
      const names = [...new Set(window.MEMBERS || [])].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
      section.hidden = !names.length || root.hasAttribute('data-album');
      if (previous === JSON.stringify(names)) return;
      previous = JSON.stringify(names);
      rail.replaceChildren(...names.map(name=>{
        const a = el('a','',name);
        a.href = 'me-' + encodeURIComponent(name) + '.html';
        return a;
      }));
    }
    list.before(section);
    sync();
    new MutationObserver(sync).observe(list,{childList:true});
  }
  async function mount() {
    const list = document.getElementById('list');
    const bar = document.querySelector('.osbar');
    if (!list || !bar) return;
    if (root.dataset.clubView === 'appreciate') weekly(list);
    if (['home','board'].includes(root.dataset.clubView)) memberShelf(list);
    notice = el('div','favorite-toast');
    notice.setAttribute('role','status');
    document.body.append(notice);
    const rows = (window.D || []).filter(row => row.link);
    for (const row of rows) {
      try { index.set(new URL(row.link).href,row.link); } catch (_) {}
    }
    if (root.dataset.clubView === 'favorites') {
      document.title = '我的最愛｜英唱小幫手';
      await Promise.all(rows.map(async row => {
        const id = await recordingId(row.link);
        if (id) catalog.set(id,row);
      }));
      library = el('section','club-library');
      list.before(library);
      draw();
    } else {
      pageButton = heart('pages','');
      bar.append(pageButton);
      updatePage();
      addStars(list.closest('.winbody') || list);
      new MutationObserver(changes => {
        for (const change of changes) for (const node of change.addedNodes) addStars(node);
        if (changes.some(c => c.target === list || c.target.classList.contains('album-stage'))) updatePage();
      }).observe(list.closest('.winbody') || list,{subtree:true,childList:true});
      window.addEventListener('hashchange', updatePage);
      document.getElementById('ctl')?.addEventListener('change',updatePage);
    }
    window.addEventListener('storage',e => {
      if (!e.key || e.key === key) { notice.replaceChildren(); store = load(); refresh(); }
    });
    window.addEventListener('pageshow',e => { if (e.persisted) {store = load(); refresh();} });
  }
  document.addEventListener('DOMContentLoaded',mount,{once:true});
})();
