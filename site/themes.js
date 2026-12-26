/* Runs only in the public club mirror. GAS still owns navigation, content and state. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (getComputedStyle(root).getPropertyValue('--club-picker').trim() !== '1') return;
  const themes = [
    ['garden', '花園電台'],
    ['forest', '森林合唱團'],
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
    root.classList.toggle('club-art', id === 'garden' || id === 'forest');
  }
  paint(valid(prior) ? prior : themes[0][0]);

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
      const track = oldLink ? oldLink.cloneNode(false) : node('div', '');
      track.removeAttribute('style');
      track.className = 'club-track';
      const title = value.slice(0, split).replace(/^🔰\s*/, '');
      const by = value.slice(split).replace(/^\s*—\s*/, '').replace(/\s*↗\s*$/, '');
      const info = node('span', 'club-track-info');
      info.append(node('strong', '', title), node('span', '', by));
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
    const brand = shortcut('home.html', 'club-brand');
    const title = node('span', 'club-wordmark', '英唱小幫手');
    title.append(node('small', '', 'English Song Club'));
    brand.append(title);
    document.querySelector('.osbar').prepend(brand);
    const feature = node('div', 'club-feature');
    const cover = shortcut('songs.html', 'club-cover');
    cover.setAttribute('aria-label', '作品集，聽聽大家的翻唱');
    feature.append(cover, shortcut('hall.html', 'club-jump', 'MVP 精選輯'),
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
    // Some sections navigate in place, others are separate HTML pages. Do not
    // call show() when changing a theme: it would reset searches and reshuffle reviews.
    const observer = new MutationObserver(decorate);
    observer.observe(nav, {subtree:true, attributes:true, attributeFilter:['class']});
    observer.observe(list, {childList:true});
    decorate();
  }
  document.addEventListener('DOMContentLoaded', mount, {once:true});
})();
