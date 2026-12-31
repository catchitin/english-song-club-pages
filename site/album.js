/* Albums are a view of the public mirror. No account, custom settings or write API. */
(() => {
  'use strict';
  const root = document.documentElement;
  const el = (tag, cls, text) => {
    const item = document.createElement(tag);
    item.className = cls;
    if (text != null) item.textContent = text;
    return item;
  };
  const button = (text, cls) => {
    const b = el('button', cls, text);
    b.type = 'button';
    return b;
  };
  function recording(link) {
    if (typeof link !== 'string' || !/^https?:\/\//i.test(link.trim())) return null;
    try {
      const parsed = new URL(link);
      if (!parsed.username && !parsed.password && parsed.hostname.includes('.')) return parsed;
    } catch (_) { /* Leave a non-public link in history without a play button. */ }
    return null;
  }

  function service(host) {
    const providers = [
      ['StarMaker', /(^|\.)(starmakerstudios\.com|starmaker\.onelink\.me)$/],
      ['Google Drive', /^(drive|docs)\.google\.com$/],
      ['YouTube', /(^|\.)(youtube\.com|youtu\.be)$/],
      ['全民 Party', /^(joyparty\.app\.link|(.+\.)?joyparty\.tw)$/],
      ['Notion', /(^|\.)notion\.(site|so)$/],
      ['SoundCloud', /(^|\.)soundcloud\.com$/],
      ['Instagram', /(^|\.)instagram\.com$/],
      ['Smule', /(^|\.)smule\.com$/],
      ['全民K歌', /(^|\.)(kg\.qq\.com|k256\.cn)$/]
    ];
    return providers.find(([,pattern]) => pattern.test(host))?.[0] || host.replace(/^www\./,'');
  }

  function copyControls(row, copy, value, label) {
    const hint = el('span', 'album-status');
    hint.setAttribute('role', 'status');
    function reset() {
      hint.textContent = '';
      row.querySelector('.album-address')?.remove();
    }
    copy.addEventListener('click', async () => {
      reset();
      try {
        await navigator.clipboard.writeText(value);
        hint.textContent = '已複製' + label;
      } catch (_) {
        const manual = el(value.includes('\n') ? 'textarea' : 'input', 'album-address');
        manual.readOnly = true;
        manual.setAttribute('aria-label', label);
        manual.value = value;
        manual.addEventListener('click', () => manual.select());
        hint.textContent = '請長按或選取下方內容複製';
        row.append(manual);
        manual.focus();
        manual.select();
      }
    });
    row.append(copy, hint);
    return reset;
  }
  function shareControls(name, url) {
    const row = el('div', 'album-tools');
    const copy = button(navigator.share ? '複製連結' : '複製專輯連結', 'album-copy');
    const reset = copyControls(row, copy, url, '專輯連結');
    if (navigator.share) {
      const share = button('分享專輯', 'album-share');
      share.addEventListener('click', async () => {
        reset();
        try {
          await navigator.share({title:name + ' 的翻唱作品集', url});
        } catch (error) {
          if (error.name !== 'AbortError') copy.click();
        }
      });
      row.prepend(share);
    }
    return row;
  }

  // Only published fields already used on the public song cards are eligible.
  function reading(row) {
    const notes = el('div', 'album-notes');
    for (const [key, label] of [['refl','心得'],['note','評語']]) {
      const value = row[key];
      if (typeof value !== 'string' || !value.trim()) continue;
      const detail = el('details', 'album-' + key);
      const summary = el('summary', '', '看' + label);
      detail.addEventListener('toggle', () => {
        summary.textContent = (detail.open ? '收起' : '看') + label;
      });
      detail.append(summary, el('div', 'album-text', value.trim()));
      notes.append(detail);
    }
    return notes;
  }
  function track(entry, lead) {
    const {row, url} = entry;
    const title = row.song || '未命名作品';
    const item = el('article', 'album-track' + (lead ? ' album-lead' : ''));
    const about = el('div', 'album-info');
    const meta = el('div','album-meta');
    if (row.mvp) meta.append(el('strong','album-award','★ MVP'));
    const date = [row.s, String(row.w || '').replace(/^📆\s*/u,'')].filter(Boolean).join(' · ');
    if (date) meta.append(el('span','',date));
    if (url && !lead) meta.append(el('span','', service(url.hostname)+' ↗'));
    const heading = el('h3', '', title);
    // Preserve the public credit verbatim and group the trailing words if they fit.
    const parts = title.split(' - ');
    if (parts.length === 2) heading.replaceChildren(parts[0] + ' ', el('span','album-credit','- ' + parts[1]));
    about.append(heading, meta);
    if (typeof row.t === 'string' && row.t.trim()) {
      about.append(el('div', 'album-meta album-theme', '主題｜' + row.t.trim()));
    }
    item.append(about);
    if (url) {
      const provider = service(url.hostname);
      const link = el('a', 'album-play', lead ? '▶　到 ' + provider + ' 聽這首 ↗' : '▶');
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', '到 ' + provider + ' 聽 ' + title + '（另開分頁）');
      item.append(link);
    }
    const notes = reading(row);
    if (url) {
      const copy = button('複製這首', 'album-song-copy');
      copy.title = '複製歌名與連結';
      copy.setAttribute('aria-label', '複製這首的歌名與連結 · ' + title);
      copyControls(notes, copy, row.m + '｜' + title + '\n' + url.href, '歌名與連結');
    }
    if (notes.childElementCount) item.append(notes);
    entry.card = item;
    return item;
  }
  function finder(entries, onChange) {
    const panel = el('details', 'album-find');
    const summary = el('summary', '', '找作品');
    const fields = el('div', 'album-fields');
    const query = el('input', 'album-query');
    query.type = 'search';
    query.placeholder = '歌名、歌手或主題';
    query.setAttribute('aria-label', '搜尋歌名、歌手或主題，空格可組合關鍵字');
    const season = el('select', 'album-season');
    season.setAttribute('aria-label', '依歌單季別篩選');
    season.add(new Option('全部季別', ''));
    for (const s of new Set(entries.map(e => e.row.s).filter(Boolean))) season.add(new Option(s, s));
    const tools = window.clubSongTools;
    const playback = tools ? tools.playbackFilter('', entries.map(e => e.row)) : el('select','');
    // A cached older mirror can still use the original link-only filter.
    if (!tools) {
      playback.setAttribute('aria-label', '依播放方式篩選');
      playback.add(new Option('全部作品',''));
      playback.add(new Option('有連結','linked'));
    }
    playback.className = 'album-playback';
    const clear = button('清除篩選', 'album-clear');
    const status = el('p', 'album-stats');
    status.setAttribute('role', 'status');
    const actions = el('div', 'album-fields');
    fields.append(query, season);
    actions.append(playback, clear);
    panel.append(summary, fields, actions, status);
    const normalize = v => String(v || '').normalize('NFKC').trim().toLowerCase();
    function update() {
      const q = normalize(query.value);
      const match = tools ? tools.query(q) : row => normalize(row.song).includes(q) || normalize(row.t).includes(q);
      const active = Boolean(q || season.value || playback.value);
      const found = entries.filter(({row, url}) =>
        (!season.value || row.s === season.value) && (!playback.value || url) &&
        (playback.value !== 'inline' || window.clubCanEmbedWork(row.link)) && (!q || match(row)));
      const themes = new Set(found.map(e => normalize(e.row.t)).filter(Boolean));
      summary.textContent = active ? '找作品 · ' + found.length + ' 首' : '找作品';
      status.textContent = found.length ? found.length + ' 首 · ' + themes.size + ' 個主題 · ' +
        found.filter(e => e.url).length + ' 首有連結' : '找不到作品，試試其他關鍵字或清除篩選。';
      onChange(active ? new Set(found) : null);
    }
    query.addEventListener('input', update);
    season.addEventListener('change', update);
    playback.addEventListener('change', update);
    clear.addEventListener('click', () => {
      query.value = '';
      season.value = '';
      playback.value = '';
      update();
      query.focus();
    });
    update();
    return panel;
  }
  function render(name, rows, url) {
    const box = el('section', 'album');
    box.setAttribute('aria-label', name + ' 的作品集');
    const cover = el('div','album-cover');
    cover.dataset.print = String(Array.from(name).reduce((sum, c) => sum + c.codePointAt(0), 0) % 3);
    const artist = el('h1', 'album-name', name);
    artist.style.setProperty('--artist-size', Math.min(13.5, 72 / Array.from(name).length) + 'cqw');
    cover.append(el('span', 'album-edition','ENGLISH SONG CLUB'), artist,
      el('i','','Side A'), el('b','','唱給你聽'));
    const content = el('div', 'album-content');
    const entries = rows.map(row => ({row, url:recording(row.link)}));
    // D is newest first. A stable partition keeps the source order within both groups.
    const listen = entries.filter(e => e.url);
    const highlights = [...listen.filter(e => e.row.mvp), ...listen.filter(e => !e.row.mvp)];
    const archive = entries.filter(e => !e.url);
    const head = el('div', 'album-intro');
    const intro = highlights[0]?.row.mvp ? '從得獎作品開始' : listen.length ? '從這首開始' : '翻唱紀錄';
    const heading = el('h2', '', intro);
    head.append(heading, shareControls(name, url));
    content.append(head);
    const groups = [];
    let visible = null;
    if (!listen.length) content.append(el('p','album-empty',archive.length ?
      '目前沒有公開的聆聽連結，還可以看看歷年歌單。' : '第一首作品還在準備中。'));
    highlights.slice(0,3).forEach((entry,i) => content.append(track(entry, !i)));
    function expand(title, source) {
      if (!source.length) return;
      const group = el('details','album-collection');
      const summary = el('summary','',title + '　' + source.length + ' 首');
      group.append(summary);
      if (source === archive) group.append(el('p','album-empty','下列作品只有紀錄，沒有公開聆聽連結。'));
      function fill() {
        if (!group.open) return;
        // Insert missing matches in order without moving a playing iframe.
        let next = null;
        for (let i = source.length - 1; i >= 0; i--) {
          const entry = source[i];
          if (!entry.card && (!visible || visible.has(entry))) group.insertBefore(track(entry,false), next);
          if (entry.card) next = entry.card;
        }
      }
      group.addEventListener('toggle', fill);
      groups.push({group, source, fill});
      content.append(group);
    }
    expand('更多翻唱', highlights.slice(3));
    expand('歷年紀錄', archive);
    if (entries.length) head.after(finder(entries, matches => {
      const wasFiltered = content.classList.contains('album-filtered');
      if (!matches && !wasFiltered) return;
      content.classList.toggle('album-filtered', !!matches);
      heading.textContent = matches ? '篩選結果' : intro;
      visible = matches;
      // Temporarily open matching collections. Clearing restores the reader's original choices.
      for (const part of groups) {
        if (!wasFiltered) part.wasOpen = part.group.open;
        part.group.hidden = !!matches && !part.source.some(e => matches.has(e));
        part.group.open = matches ? !part.group.hidden : part.wasOpen;
        part.fill();
      }
      // Keep the player's frame attached while its song still matches.
      for (const entry of entries) {
        if (!entry.card) continue;
        entry.card.hidden = !!matches && !matches.has(entry);
        if (entry.card.hidden && entry.card.querySelector('.album-play[aria-expanded=true]'))
          entry.card.dispatchEvent(new Event('club-jump', {bubbles:true}));
      }
    }));
    box.append(cover,content);
    return box;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const list = document.getElementById('list');
    const controls = document.getElementById('ctl');
    const board = root.dataset.clubView === 'board';
    const standalone = typeof window.INITM === 'string' && window.INITM;
    if ((!board && !standalone) || !list || !controls || !Array.isArray(window.D)) return;
    const originalTitle = document.title;
    const publishedMembers = new Set(Array.isArray(window.MEMBERS) ? window.MEMBERS : []);
    let origin = null;
    if (board) list.addEventListener('click', event => {
      const caller = event.target.closest('button.membtn');
      if (caller) origin = {name:caller.textContent.trim(), y:scrollY};
    }, true);
    function refresh() {
      if (list.firstElementChild?.classList.contains('album')) return;
      const selected = board && controls.querySelector('button.clr');
      if (!standalone && !selected) {
        root.removeAttribute('data-album');
        document.title = originalTitle;
        if (origin) {
          const {name, y} = origin;
          origin = null;
          requestAnimationFrame(() => {
            if (root.hasAttribute('data-album')) return;
            [...list.querySelectorAll('.membtn')].find(b => b.textContent.trim() === name)?.focus({preventScroll:true});
            window.scrollTo({top:y,behavior:'instant'});
          });
        }
        return;
      }
      let name = standalone;
      if (!name) {
        try { name = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
      }
      if (!name) return;
      const rows = window.D.filter(r => r.m === name);
      if (!rows.length && !publishedMembers.has(name) && !standalone) return;
      const target = standalone || publishedMembers.has(name)
        ? 'me-' + encodeURIComponent(name) + '.html' : 'board.html#' + encodeURIComponent(name);
      const shareUrl = new URL(target, location.href).href;
      const album = render(name, rows, shareUrl);
      root.dataset.album = board ? 'board' : 'individual';
      document.title = name + ' 的翻唱作品集｜英唱小幫手';
      list.replaceChildren(album);
    }
    refresh();
    if (board) new MutationObserver(refresh).observe(list, {childList:true});
  }, {once:true});
  // The public renderer can skip building the old song list once this handler is installed.
  window.clubRendersAlbums = true;
})();
