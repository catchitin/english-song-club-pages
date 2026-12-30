(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const catalog = new Map(Array.from(byId('catalog').content.children, row => [row.dataset.id, row]));
  const list = byId('list');
  const share = byId('share');
  const field = byId('url');
  const status = byId('status');
  const missing = byId('missing');
  let shareUrl, timer;

  function draw() {
    // Never build a link or an iframe from supplied text. Resolve known song IDs only.
    const code = location.hash.slice(4);
    const valid = location.hash.startsWith('#v1-') && /^[\w-]+$/.test(code) && code.length % 8 === 0;
    const ids = valid ? [...new Set(code.match(/.{8}/g))] : [];
    const songs = ids.filter(id => catalog.has(id));
    field.hidden = true;
    status.textContent = '';
    list.replaceChildren();
    const art = byId('art').content.children;
    for (const [i, id] of songs.entries()) {
      const row = catalog.get(id).cloneNode(true);
      const symbol = art[i % art.length].cloneNode(true);
      symbol.setAttribute('aria-hidden', 'true');
      row.firstElementChild.prepend(symbol);
      row.firstElementChild.append(byId('icons').content.cloneNode(true));
      list.append(row);
    }
    const total = songs.length;
    byId('count').textContent = total ? total + ' 首翻唱' : '分享歌單';
    missing.hidden = total === ids.length && total > 0;
    missing.textContent = !valid ? '歌單網址不完整，請朋友再分享一次。'
      : !total ? '這張歌單的作品已無公開連結。'
      : missing.hidden ? '' : '另有 ' + (ids.length - total) + ' 首作品已無公開連結。';
    share.hidden = !total;
    shareUrl = location.origin + location.pathname + '#v1-' + songs.join('');
  }

  share.addEventListener('click', async () => {
    const url = shareUrl;
    if (navigator.share) {
      try {
        await navigator.share({url});
        return;
      } catch (err) {
        if (err.name === 'AbortError' || url !== shareUrl) return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      if (url !== shareUrl) return;
      status.textContent = '已複製歌單網址';
      clearTimeout(timer);
      timer = setTimeout(() => {status.textContent = '';}, 2200);
    } catch {
      if (url !== shareUrl) return;
      field.hidden = false;
      field.value = url;
      field.focus();
      field.select();
      status.textContent = '請複製下方網址';
    }
  });
  window.addEventListener('hashchange', draw);
  draw();
})();
