/* Interaction layer for the read-only mirror. All queries stay inside this tab. */
(() => {
  'use strict';
  const root = document.documentElement;
  const small = matchMedia('(max-width:920px)');
  const $ = selector => document.querySelector(selector);
  const el = (tag,cls,text) => {
    const elem = document.createElement(tag);
    elem.className = cls;
    if (tag==='button') elem.type='button';
    if (text) elem.textContent=text;
    return elem;
  };
  function icon(button,label,path) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    shape.setAttribute('d',path);
    svg.append(shape);
    button.append(svg);
    button.title=label;
    button.setAttribute('aria-label',label);
    return button;
  }
  function readable(url) {
    try {
      const target = new URL(url);
      return /^https?:$/.test(target.protocol) && !target.username && !target.password && target.hostname.includes('.');
    } catch (_) { return false; }
  }
  function homeFinder(list) {
    const tools = window.clubSongTools;
    if (!tools?.query || !window.D?.length) return;
    const box = el('div','quick-find');
    const query = el('input','find-text');
    query.type='search';
    query.placeholder='找歌名、社員或主題';
    query.setAttribute('aria-label',query.placeholder);
    query.autocomplete='off';
    query.enterKeyHint='search';
    const glass = icon(el('span','find-icon'),'搜尋','M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6');
    glass.setAttribute('aria-hidden','true');
    const clear=el('button','find-clear','×');
    clear.setAttribute('aria-label','清除搜尋');
    const output=el('section','home-results');
    const status=el('div','search-status');
    status.setAttribute('role','status');
    const hits=el('div','home-hits');
    const sentinel=el('div','search-end');
    output.append(status,hits,sentinel);
    box.append(glass,query,clear);
    // Do not put the query into a URL or a member's share link.
    const count=$('#count');
    count.before(box,output);
    // Keep the original draw handler and its status, even on a roster refresh.
    box.append(count);
    const shuffle=()=>{
      const button=count.querySelector('.drawSong');
      if (!button || button.hasAttribute('aria-label')) return;
      button.setAttribute('aria-label','隨機聽一首');
    };
    shuffle();
    new MutationObserver(shuffle).observe(count,{childList:true});
    const artist = name=>{
      const a=el('a','club-artist',name);
      a.href=(window.MEMBERS||[]).includes(name) ? 'me-'+encodeURIComponent(name)+'.html' :
        'board.html#'+encodeURIComponent(name);
      a.setAttribute('aria-label','看 '+name+' 的專輯');
      return a;
    };
    let matches=[],shown=0;
    function append() {
      const end=Math.min(shown+12,matches.length);
      for (;shown<end;shown++) {
        const row=matches[shown];
        const line=el('article','home-hit');
        const text=el('div','hit-info');
        const title=el('strong','hit-title',row.song || '未命名作品');
        text.append(title,artist(row.m));
        if (row.mvp) text.append(el('small','hit-medal','MVP'));
        if (!readable(row.link)) {
          text.append(el('small','hit-history','歷年紀錄'));
          line.append(text);
        } else {
          const play=el('a','plink');
          play.href=row.link;
          play.rel='noopener noreferrer';
          play.target='_blank';
          play.setAttribute('aria-label','聽 '+row.m+' 翻唱的 '+row.song);
          play.append(el('span','pbtn','▶'));
          line.append(play,text);
        }
        hits.append(line);
      }
      sentinel.hidden=shown===matches.length;
      if (!window.IntersectionObserver && !sentinel.hidden && !sentinel.children.length) {
        sentinel.append(el('button','chip','顯示更多'));
      }
    }
    function draw() {
      const term=query.value.trim();
      hits.replaceChildren();
      shown=0;
      matches=[];
      output.hidden=clear.hidden=!term;
      root.toggleAttribute('data-searching',!!term);
      if (!term) return;
      const filter=tools.query(term);
      const found=window.D.filter(filter);
      matches=found.filter(r=>r.link).concat(found.filter(r=>!r.link));
      const member=(window.MEMBERS||[]).find(n=>n.toLowerCase()===term.toLowerCase());
      status.textContent=found.length ? found.length+' 首作品' : '找不到作品，換個關鍵字試試。';
      if (member) {
        const direct=artist(member);
        direct.textContent=member+' 的專輯 ›';
        status.append(direct);
      }
      append();
    }
    if (window.IntersectionObserver) new IntersectionObserver(([entry])=>{
      if (entry.isIntersecting && shown<matches.length) append();
    },{rootMargin:'300px'}).observe(sentinel);
    else sentinel.addEventListener('click',append);
    query.addEventListener('input',draw);
    query.addEventListener('keydown',e=>{
      if (e.key==='Enter' && !e.isComposing) {e.preventDefault();query.blur();}
    });
    clear.onclick=()=>{
      query.value='';
      draw();
      query.focus({preventScroll:true});
    };
    draw();
    return {
      save:()=>({text:query.value,shown}),
      restore:state=>{
        if (typeof state?.text!=='string') return;
        query.value=state.text;
        draw();
        while(shown<Math.min(matches.length,state.shown)) append();
      }
    };
  }

  // Move the original controls, including their native event handlers, into a sheet.
  function filters(ctl) {
    let current,undo;
    const enhance=()=>{
      const query=ctl.querySelector('#q');
      if (current===query) return;
      if (undo) undo();
      current=query;
      if (!query || !small.matches || !window.HTMLDialogElement?.prototype.showModal) return;
      const row=ctl.querySelector('.ctlrow'),week=ctl.querySelector('#wk');
      if (!row || !week) return;
      const clear=row.querySelector('.clr');
      const label=week.previousElementSibling, heading=row.previousElementSibling;
      const previous=query.placeholder;
      const options=[...row.querySelectorAll('#sort option')].map(o=>[o,o.text]);
      for (const [option,full] of options) option.text=full.replace(/^排序[:：]\s*/,'');
      query.placeholder='找歌名、社員或主題';
      const area=el('div','quick-find archive-search');
      const filter=icon(el('button','filter-toggle'),'篩選與排序','M3 6h5m4 0h9M3 18h10m4 0h4M3 12h12m4 0h2M8 4v4m7 8v4m2-10v4');
      const clearText=el('button','find-clear','×');
      clearText.setAttribute('aria-label','清除搜尋');
      clearText.onclick=()=>{
        query.value='';
        query.dispatchEvent(new Event('input',{bubbles:true}));
        query.focus();
      };
      const dialog=el('dialog','filter-sheet');
      dialog.setAttribute('aria-label','篩選與排序');
      filter.setAttribute('aria-haspopup','dialog');
      const head=el('div','filter-head');
      const close=el('button','filter-close','×');
      close.setAttribute('aria-label','關閉篩選');
      head.append(el('strong','','篩選與排序'),close);
      const done=el('button','filter-done');
      const actions=el('div','filter-actions');
      const clearFilters=el('button','filter-reset','重設篩選');
      clearFilters.onclick=()=>{
        const value=query.value;
        dialog.close();
        clear.click();
        const next=ctl.querySelector('#q');
        next.value=value;
        next.dispatchEvent(new Event('input',{bubbles:true}));
      };
      actions.append(clearFilters,done);
      const inner=el('div','filter-body');
      const placeholder=el('span','filter-marker');
      placeholder.hidden=true;
      row.before(placeholder);
      inner.append(row,label,week);
      dialog.append(head,inner,actions);
      area.append(query,clearText,filter);
      heading.hidden=clear.hidden=true;
      placeholder.after(area,dialog);
      const update=()=>{
        const active=[...row.querySelectorAll('select'),week].filter(s=>s.value&&s.value!=='new').length+
          Number(!!row.querySelector('.chip.on'));
        clearText.hidden=!query.value;
        filter.classList.toggle('has-filter',!!active);
        filter.setAttribute('aria-label',active?'篩選與排序，已套用 '+active+' 項':'篩選與排序');
        const count=$('#count')?.firstChild?.textContent.match(/\d+/)?.[0];
        done.textContent=count?'查看 '+count+' 首':'完成';
      };
      const lock=()=>root.classList.toggle('filter-open',!!$('dialog.filter-sheet[open]'));
      filter.onclick=()=>{update();dialog.showModal();lock();};
      const dismiss=()=>{dialog.close();lock();};
      close.onclick=done.onclick=dismiss;
      dialog.addEventListener('close',lock);
      dialog.addEventListener('click',e=>{
        if (e.target===dialog && e.clientY<dialog.getBoundingClientRect().top) dismiss();
        else update();
      });
      let start;
      head.addEventListener('touchstart',e=>{start=e.touches[0].clientY;},{passive:true});
      head.addEventListener('touchend',e=>{
        if(e.changedTouches[0].clientY-start>55) dismiss();
      },{passive:true});
      query.addEventListener('input',update);
      row.addEventListener('change',update);
      week.addEventListener('change',update);
      update();
      undo=()=>{
        undo=null;
        if (dialog.open) dismiss();
        if (!placeholder.isConnected) {lock();return;}
        query.removeEventListener('input',update);
        row.removeEventListener('change',update);
        week.removeEventListener('change',update);
        query.placeholder=previous;
        for (const [option,full] of options) option.text=full;
        clear.before(query);
        heading.hidden=clear.hidden=false;
        placeholder.replaceWith(row,label,week);
        area.remove();
        dialog.remove();
      };
    };
    small.addEventListener('change',()=>{current=null;enhance();});
    new MutationObserver(enhance).observe(ctl,{childList:true});
    enhance();
  }
  function albumControls() {
    const stage = $('#list .album-stage');
    if (!stage || stage.querySelector('.share-current')) return;
    const bar=stage.querySelector('.album-switch');
    const quick=icon(el('button','share-current'),'分享專輯',
      'M12 15V3m-5 5 5-5 5 5M6 10H4v10h16V10h-2');
    quick.onclick=()=>{
      const tools=stage.querySelector('.album:not(.album-preview) .album-tools');
      (tools.querySelector('.album-share') || tools.querySelector('.album-copy')).click();
    };
    bar.insertBefore(quick,bar.lastChild);
    const status=el('span','share-status');
    status.setAttribute('role','status');
    bar.append(status);
    let timer;
    new MutationObserver(changes=>{
      if (!changes.some(c=>c.target.closest?.(".album-tools"))) return;
      const active=stage.querySelector('.album:not(.album-preview) .album-tools');
      if (!active || !small.matches) return;
      const field=active.querySelector('.album-address');
      const text=active.querySelector('.album-status')?.textContent || '';
      if (field) field.scrollIntoView({block:'center'});
      if (text && !field && !status.textContent) {
        status.textContent=text;
        clearTimeout(timer);
        timer=setTimeout(()=>{status.textContent='';},2200);
      }
    }).observe(stage,{childList:true,subtree:true});
  }

  function awardHistory() {
    const history=$('#mvpw');
    if (!history) return;
    const details=el('details','weekly-awards');
    const head=history.firstElementChild;
    const summary=el('summary','', '每週得獎講評');
    if (head) {
      summary.append(el('small','',head.textContent.replace('本季一覽','').trim()));
      head.hidden=true;
    }
    history.before(details);
    details.append(summary,history);
  }
  function ranking(list) {
    const records=[...list.querySelectorAll(':scope > .thm[data-linked]')];
    if (!records.length) return;
    const linked=records.filter(card=>Number(card.dataset.linked)>0);
    const archive=records.filter(card=>!Number(card.dataset.linked));
    // The original rank is independent of the availability of a recording.
    const label=el('div','rank-count',linked.length+' 首有錄音連結');
    if (linked.length) list.prepend(label,...linked);
    if (archive.length && linked.length) {
      const past=el('details','rank-past');
      list.append(past);
      past.append(el('summary','','歷年排行 · '+archive.length+' 首無公開連結'),...archive);
    }
    for (const card of records) {
      const title=card.querySelector('.tt > div:first-child');
      const hint=title?.nextElementSibling;
      if (!hint) continue;
      const count=Number(card.dataset.linked);
      const versions=hint.nextElementSibling;
      const expand=card.onclick;
      if (!expand || !versions) continue;
      // Keep the existing lazy list and its member links. Only one recording is unambiguous.
      const detail=()=>{
        expand.call(card);
        const open=versions.style.display!=='none';
        hint.setAttribute('aria-expanded',String(open));
        hint.textContent=open?'收起翻唱名單':(count>1?'選聽 '+count+' 個版本':'誰唱過 ›');
      };
      const action=()=>{
        if (count===1) {
          if (!versions.childElementCount) {expand.call(card);expand.call(card);}
          const a=versions.querySelector('a[data-work]');
          if (a) {a.click();return;}
        }
        detail();
      };
      hint.textContent=count>1?'選聽 '+count+' 個版本':'誰唱過 ›';
      hint.setAttribute('aria-expanded','false');
      for (const node of [title,hint]) {
        node.tabIndex=0;
        node.setAttribute('role','button');
        node.onkeydown=e=>{
          if(e.key==='Enter'||e.key===' ') {e.preventDefault();node.click();}
        };
      }
      if (count===1) title.classList.add('play-version');
      card.onclick=e=>{
        if (e.target.closest('a,button,.club-audio') || window.getSelection()?.toString()) return;
        if (hint.contains(e.target) || versions.contains(e.target)) detail();
        else action();
      };
    }
  }

  // All surfaces reuse the same original playback target. Never create media or autoplay.
  function playAreas(body) {
    const area='.card,.album-track,.home-hit';
    const ignore='a,button,input,select,label,textarea,summary,details,.club-audio,.album-notes,.note,.rtext,.rvname,.meta,.album-meta';
    const link=card=>card?.querySelector('a.plink,a.album-play');
    function decorate(node) {
      if (node.nodeType!==1 || node.closest('a,button')) return;
      const mark=card=>{
        const target=link(card);
        if (!target) return;
        card.classList.add('tap-work');
        const title=card.querySelector('.song,.hit-title,h3');
        if (!title || title.querySelector('a') || title.hasAttribute('tabindex')) return;
        title.tabIndex=0;
        title.setAttribute('role','link');
        title.setAttribute('aria-label','聽 '+title.textContent.trim());
      };
      if (node.matches(area)) mark(node);
      node.querySelectorAll(area).forEach(mark);
    }
    decorate(body);
    new MutationObserver(changes=>{
      for(const change of changes) for(const node of change.addedNodes) decorate(node);
    }).observe(body,{subtree:true,childList:true});
    body.addEventListener('keydown',e=>{
      if(e.key==='Enter' && e.target.matches('.tap-work [role=link]')) {
        e.preventDefault();
        link(e.target.closest(area))?.click();
      }
    });
    body.addEventListener('click',e=>{
      if(e.defaultPrevented || e.target.closest(ignore) || window.getSelection()?.toString()) return;
      const cell=e.target.closest('#list > table td');
      if(cell && root.dataset.clubView==='board') {
        cell.parentElement.querySelector('button.membtn')?.click();
        return;
      }
      const a=link(e.target.closest(area));
      if(a) a.click();
    });
  }

  function nowPlaying() {
    const player=$('.player'), go=$('#npgo');
    if (!player || !go || !Array.isArray(window.D) || root.dataset.clubView==='favorites') return;
    const rows=new Map();
    for (const row of window.D) if (row.link && readable(row.link)) rows.set(new URL(row.link).href,row);
    const close=el('button','hide-player','×');
    close.setAttribute('aria-label','關閉播放器');
    close.onclick=()=>{
      document.dispatchEvent(new Event('club-jump'));
      player.classList.remove('active-player');
    };
    player.querySelector('.pin').append(close);
    function show(a) {
      if(!a || a===go || a.closest('.player') || root.hasAttribute('data-album')) return;
      const row=rows.get(a.href);
      if(!row) return;
      if (!window.clubCanEmbedWork?.(a.href)) document.dispatchEvent(new Event('club-jump'));
      $('#npt').textContent=row.song;
      $('#npa').textContent=(row.mvp?'★ MVP · ':'')+row.m+' · '+row.s;
      go.href=a.href;
      const label=$('#npgt');
      label.replaceChildren(el('b','',window.clubCanEmbedWork?.(a.href)?'站內聽':'開啟 ↗'));
      player.classList.add('active-player');
    }
    document.addEventListener('click',e=>show(e.target.closest('a.plink,a[data-work],a.drawPlay,a.club-record')),true);
    document.addEventListener('club-draw',e=>show(e.target));
    $('#npsh')?.addEventListener('click',()=>document.dispatchEvent(new Event('club-jump')));
  }

  function compactBar() {
    let y=scrollY;
    const top=$('#top');
    const bar=$('.osbar');
    const original=top?.parentElement;
    const move=()=>{
      if(top) (small.matches ? bar : original).append(top);
      root.classList.remove('hide-mast','show-up');
      y=scrollY;
    };
    move();
    small.addEventListener('change',move);
    function reveal() {root.classList.remove('hide-mast');}
    bar.addEventListener('focusin',reveal);
    window.addEventListener('scroll',()=>{
      if (!small.matches || document.querySelector('dialog[open]')) return;
      const next=Math.max(0,scrollY);
      if (next>100 && Math.abs(next-y)<12) return;
      const up=next<y;
      root.classList.toggle('hide-mast',next>125 && !up && !root.classList.contains('club-drawer-open'));
      root.classList.toggle('show-up',up && next>400);
      y=next;
    },{passive:true});
  }

  function resume(view, list, finder) {
    const tools=window.clubSongTools;
    const album=()=>root.hasAttribute('data-album');
    const save=()=>{
      const state={view,top:scrollY,home:finder?.save()};
      if (view==='songs' && !album()) {
        state.filters=tools?.results?.();
        state.shown=list.childElementCount;
      }
      if (view==='top') {
        state.past=$('.rank-past')?.open;
        state.versions=[...list.querySelectorAll('.thm .tt [aria-expanded]')].flatMap((hint,i)=>
          hint.getAttribute('aria-expanded')==='true'?[i]:[]);
      }
      if (view==='hall') {
        state.hall=[...document.querySelectorAll('#ctl select')].map(s=>s.value);
        state.announcements=$('.weekly-awards')?.open;
      }
      const rail=$('.member-shelf > div');
      if (rail) state.shelf=rail.scrollLeft;
      if (view==='appreciate') {
        state.week=$('#ctl select')?.value;
        state.position=Math.round(list.scrollLeft/(list.clientWidth||1));
        state.weekArtist=list.children[state.position]?.querySelector('.rvname')?.textContent;
      }
      if (album()) {
        state.artist=$('.album-artist')?.value;
        state.album=[...list.querySelectorAll('.album-fields input,.album-fields select')].map(field=>field.value);
      }
      state.notes=[...list.querySelectorAll('.note input.exp,.album details')].flatMap((n,i)=>n.open||n.checked?[i]:[]);
      try {history.replaceState({...history.state,clubRead:state},'');} catch (_) {}
    };
    window.addEventListener('pagehide',save);
    const saved=history.state?.clubRead;
    if (!saved || saved.view!==view) return;
    // On a browser back/forward cache hit the intact document already owns its position.
    if (view==='songs' && !album()) tools?.restore?.(saved.filters,saved.shown);
    if (saved.home) finder?.restore(saved.home);
    if (saved.versions) {
      if ($('.rank-past')) $('.rank-past').open=!!saved.past;
      const hints=list.querySelectorAll('.thm .tt [aria-expanded]');
      saved.versions.forEach(i=>hints[i]?.click());
    }
    if (saved.hall) {
      for (const [i,value] of saved.hall.entries()) {
        const field=document.querySelectorAll('#ctl select')[i];
        if (field && value && [...field.options].some(o=>o.value===value)) {
          field.value=value;
          field.dispatchEvent(new Event('change'));
        }
      }
      if ($('.weekly-awards')) $('.weekly-awards').open=!!saved.announcements;
    }
    if (album() && saved.artist===$('.album-artist')?.value && saved.album) {
      list.querySelectorAll('.album-fields input,.album-fields select').forEach((field,i)=>{
        if (!saved.album[i]) return;
        field.value=saved.album[i];
        field.dispatchEvent(new Event(field.matches('input')?'input':'change'));
      });
    }
    list.querySelectorAll('.note input.exp,.album details').forEach((n,i)=>{
      if (!saved.notes?.includes(i)) return;
      if (n.matches('details')) n.open=true; else n.checked=true;
    });
    window.addEventListener('pageshow',e=>{
      if (e.persisted) return;
      requestAnimationFrame(()=>{
        if (saved.shelf && $('.member-shelf > div')) $('.member-shelf > div').scrollLeft=saved.shelf;
        if (saved.week && saved.week===$('#ctl select')?.value) {
          const position=[...list.children].findIndex(card=>saved.weekArtist &&
            card.querySelector('.rvname')?.textContent===saved.weekArtist);
          list.scrollTo({left:(position<0 ? saved.position : position)*list.clientWidth,behavior:'instant'});
        }
        if (saved.top) window.scrollTo({top:saved.top,behavior:'instant'});
      });
    },{once:true});
  }

  document.addEventListener('DOMContentLoaded',()=>{
    const list=$('#list'), ctl=$('#ctl'), view=root.dataset.clubView;
    if(!view || !list || !ctl || !$('.osbar')) return;
    const sub=$('#sub');
    if (sub) {
      const check=()=>sub.querySelector('.count')?.classList.toggle('roster-warning',/無法|失敗/.test(sub.textContent));
      new MutationObserver(check).observe(sub,{childList:true,subtree:true,characterData:true});
      check();
    }
    const finder=view==='home' ? homeFinder(list) : null;
    if(view==='songs' && !window.INITM) filters(ctl);
    if(view==='hall') awardHistory();
    if(view==='top') ranking(list);
    if (view==='board' || window.INITM) {
      albumControls();
      new MutationObserver(albumControls).observe(list,{childList:true});
    }
    playAreas(list.closest('.winbody')||list);
    nowPlaying();
    compactBar();
    resume(view,list,finder);
  },{once:true});
})();
