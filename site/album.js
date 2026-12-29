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

  function shareControls(name, url) {
    const row = el('div', 'album-tools');
    const copy = button('複製連結', 'album-copy');
    const share = button('分享專輯', 'album-share');
    const hint = el('span', 'album-status');
    hint.setAttribute('role', 'status');
    const manual = el('input', 'album-address');
    manual.readOnly = true;
    manual.hidden = true;
    manual.setAttribute('aria-label', '專輯連結');
    manual.value = url;
    manual.addEventListener('click', () => manual.select());
    async function copyLink() {
      try {
        await navigator.clipboard.writeText(url);
        manual.hidden = true;
        hint.textContent = '已複製專輯連結';
      } catch (_) {
        manual.hidden = false;
        hint.textContent = '請長按或選取下方連結複製';
        manual.focus();
        manual.select();
      }
    }
    share.addEventListener('click', async () => {
      hint.textContent = '';
      manual.hidden = true;
      if (!navigator.share) return copyLink();
      try {
        await navigator.share({title:name + ' 的翻唱作品集', url});
      } catch (error) {
        if (error.name !== 'AbortError') await copyLink();
      }
    });
    copy.addEventListener('click', copyLink);
    if (navigator.share) row.append(share, copy);
    else {
      copy.textContent = '複製專輯連結';
      row.append(copy);
    }
    row.append(hint, manual);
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
    if (!url && typeof row.t === 'string' && row.t.trim()) {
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
    if (notes.childElementCount) item.append(notes);
    return item;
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
    head.append(el('h2', '', highlights[0]?.row.mvp ? '從得獎作品開始' : listen.length ? '從這首開始' : '翻唱紀錄'),
      shareControls(name, url));
    content.append(head);
    if (!listen.length) content.append(el('p','album-empty',archive.length ?
      '目前沒有公開的聆聽連結，還可以看看歷年歌單。' : '第一首作品還在準備中。'));
    highlights.slice(0,3).forEach((entry,i) => content.append(track(entry, !i)));
    function expand(title, source) {
      if (!source.length) return;
      const group = el('details','album-collection');
      const summary = el('summary','',title + '　' + source.length + ' 首');
      group.append(summary);
      group.addEventListener('toggle', () => {
        if (!group.open || group.childElementCount > 1) return;
        if (source === archive) group.append(el('p','album-empty','下列作品只有紀錄，沒有公開聆聽連結。'));
        for (const entry of source) group.append(track(entry,false));
      });
      content.append(group);
    }
    expand('更多翻唱', highlights.slice(3));
    expand('歷年紀錄', archive);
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
})();
