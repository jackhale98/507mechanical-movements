(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const VERSION = 'mm507-v65';
  const REPO = 'https://github.com/jackhale98/507mechanical-movements';
  const MV = window.MOVEMENTS, FAM = window.FAMILIES, TAGS = window.TAGS, SC = window.SCENES || {};
  const S3N = new Set(window.SCENES3D || []);
  const MOVES = n => !!SC[n] || S3N.has(n); // animated in 2D, or shown moving in its 3D view
  const ALLMOVE = MV.every(m => MOVES(m.n)); // every movement is animated: there is nothing to tell apart, so no 'Animated' tab, count or badge
  const famName = Object.fromEntries(FAM.map(f => [f.k, f.name]));
  const tagName = Object.fromEntries(TAGS.map(t => [t.k, t.name]));
  const byN = n => MV[n - 1];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 920px)');

  /* ---------- saved state ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('mm507.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('mm507.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const stars = new Set(store.get('stars', []));
  const saveStars = () => { store.set('stars', [...stars]); $('#nStarred').textContent = stars.size || ''; };
  const st = Object.assign({ q: '', view: 'all', fam: null, tags: [] }, store.get('filters', {}));
  st.q = ''; if (ALLMOVE && st.view === 'moving') st.view = 'all';
  const saveFilters = () => store.set('filters', { view: st.view, fam: st.fam, tags: st.tags });

  /* ---------- icons ---------- */
  const I = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6M10 3.5v6l-3 3.5h10l-3-3.5v-6M12 13v7.5"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l1.5 2.4 2.8-.6.6 2.8 2.4 1.5-1.3 2.6 1.3 2.6-2.4 1.5-.6 2.8-2.8-.6L12 21.2l-1.5-2.4-2.8.6-.6-2.8-2.4-1.5L6 12.5 4.7 9.9l2.4-1.5.6-2.8 2.8.6z"/><circle cx="12" cy="12" r="3"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v11M7.5 8 12 3.5 16.5 8"/><path d="M6 11.5H5v9h14v-9h-1"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1"/></svg>',
    rev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M9 12l10-7v14z"/></svg>',
    dice: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.4" fill="currentColor" stroke="none"/></svg>'
  };

  /* ---------- search and filters ---------- */
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hay = MV.map(m => norm(`${m.t} ${m.s} ${famName[m.f]} ${m.g.map(g => tagName[g]).join(' ')} ${m.b || ''}`));
  function filtered() {
    const q = norm(st.q.trim());
    let rows = MV.filter(m => {
      if (st.view === 'moving' && !MOVES(m.n)) return false;
      if (st.view === 'starred' && !stars.has(m.n)) return false;
      if (st.fam && m.f !== st.fam) return false;
      for (const t of st.tags) if (!m.g.includes(t)) return false;
      return true;
    });
    if (q) {
      const num = /^\d{1,3}$/.test(q) ? +q : 0;
      const words = q.split(/\s+/).filter(Boolean);
      const scored = [];
      for (const m of rows) {
        let s = 0;
        if (num) { if (m.n === num) s = 1000; else if (String(m.n).startsWith(q)) s = 100 - String(m.n).length; else continue; }
        else {
          const h = hay[m.n - 1], t = norm(m.t); let ok = true;
          for (const w of words) { if (!h.includes(w)) { ok = false; break; } s += t.includes(w) ? 10 : 1; if (t.startsWith(w)) s += 5; }
          if (!ok) continue;
        }
        scored.push([s, m]);
      }
      scored.sort((a, b) => b[0] - a[0] || a[1].n - b[1].n);
      rows = scored.map(x => x[1]);
    }
    return rows;
  }

  function rowHTML(m) {
    const on = stars.has(m.n);
    const th = m.q ? `<span class="th" data-fig="${m.n}"></span>` : '<span class="th"></span>';
    return `<li class="row${MOVES(m.n) ? ' moving' : ''}" data-n="${m.n}"><a href="#no-${m.n}"><span class="no">${m.n}</span>${th}<span class="tx"><span class="tt">${esc(m.t)}${MOVES(m.n) && !ALLMOVE ? `<span class="mv" title="${SC[m.n] ? 'Animated' : 'Animated in 3D'}">${I.gear}</span>` : ''}</span><span class="ss">${esc(m.s)}</span></span></a><button class="star" type="button" aria-pressed="${on}" aria-label="${on ? 'Unstar' : 'Star'} No. ${m.n}" data-star="${m.n}">${I.star}</button></li>`;
  }
  let lastRows = MV;
  function renderList() {
    const rows = filtered(); lastRows = rows;
    const list = $('#list');
    if (!rows.length) {
      list.innerHTML = '';
      const why = st.view === 'starred' && !stars.size ? 'Nothing starred yet. Tap the star on any movement to keep it here, on this device.' : 'No movements match.';
      $('#count').innerHTML = '';
      list.innerHTML = `<li class="empty">${why} ${(st.q || st.fam || st.tags.length || st.view !== 'all') ? '<button type="button" id="resetAll">Show all 507</button>' : ''}</li>`;
      const r = $('#resetAll'); if (r) r.onclick = () => { st.q = ''; $('#q').value = ''; st.view = 'all'; st.fam = null; st.tags = []; syncControls(); renderList(); };
    } else {
      list.innerHTML = rows.map(rowHTML).join(''); watchThumbs();
      const nm = rows.filter(m => MOVES(m.n)).length;
      $('#count').textContent = rows.length === 507 ? (ALLMOVE ? '507 movements, all animated' : `507 movements, ${nm} animated`) : `${rows.length} of 507${nm && !ALLMOVE && st.view !== 'moving' ? `, ${nm} animated` : ''}`;
    }
    markCurrent();
  }
  function syncControls() {
    document.querySelectorAll('.views [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.view === st.view));
    const act = [];
    if (st.fam) act.push(`<button type="button" data-clear="fam" aria-label="Remove filter ${esc(famName[st.fam])}">${esc(famName[st.fam])}</button>`);
    for (const t of st.tags) act.push(`<button type="button" data-clear="tag:${t}" aria-label="Remove filter ${esc(tagName[t])}">${esc(tagName[t])}</button>`);
    $('#active').innerHTML = act.join('');
    $('#filterDot').hidden = !(st.fam || st.tags.length);
    buildChips();
    saveFilters();
  }
  function counts(kind) {
    const base = MV.filter(m => (st.view !== 'moving' || MOVES(m.n)) && (st.view !== 'starred' || stars.has(m.n)));
    const c = {};
    if (kind === 'tag') for (const m of base) { if (st.fam && m.f !== st.fam) continue; if (!st.tags.every(t => m.g.includes(t))) continue; for (const g of m.g) c[g] = (c[g] || 0) + 1; }
    else for (const m of base) { if (!st.tags.every(t => m.g.includes(t))) continue; c[m.f] = (c[m.f] || 0) + 1; }
    return c;
  }
  function buildChips() {
    const tc = counts('tag'), fc = counts('fam');
    $('#tagChips').innerHTML = TAGS.map(t => `<button type="button" data-tag="${t.k}" aria-pressed="${st.tags.includes(t.k)}">${esc(t.name)}<small>${tc[t.k] || 0}</small></button>`).join('');
    $('#famChips').innerHTML = FAM.map(f => `<button type="button" data-fam="${f.k}" aria-pressed="${st.fam === f.k}">${esc(f.name)}<small>${fc[f.k] || 0}</small></button>`).join('');
  }

  /* ---------- index events ---------- */
  let qTimer = 0;
  $('#q').addEventListener('input', e => { st.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(renderList, 60); });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { const r = lastRows[0]; if (r) { location.hash = '#no-' + r.n; e.target.blur(); } } });
  document.querySelector('.views').addEventListener('click', e => {
    const b = e.target.closest('[role=tab]'); if (!b) return; st.view = b.dataset.view; syncControls(); renderList();
  });
  $('#active').addEventListener('click', e => {
    const b = e.target.closest('[data-clear]'); if (!b) return; const c = b.dataset.clear;
    if (c === 'fam') st.fam = null; else st.tags = st.tags.filter(t => 'tag:' + t !== c);
    syncControls(); renderList();
  });
  $('#list').addEventListener('click', e => {
    const b = e.target.closest('[data-star]'); if (!b) return; e.preventDefault(); toggleStar(+b.dataset.star);
  });
  function toggleStar(n) {
    if (stars.has(n)) stars.delete(n); else stars.add(n); saveStars();
    document.querySelectorAll(`[data-star="${n}"]`).forEach(b => { const on = stars.has(n); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Unstar' : 'Star'} No. ${n}`); });
    if (st.view === 'starred') renderList();
  }
  // filter sheet
  const sheet = $('#sheet');
  const openSheet = () => { buildChips(); sheet.hidden = false; $('#filterBtn').setAttribute('aria-expanded', 'true'); $('#closeSheet').focus(); };
  const closeSheet = () => { sheet.hidden = true; $('#filterBtn').setAttribute('aria-expanded', 'false'); $('#filterBtn').focus(); };
  $('#filterBtn').onclick = openSheet; $('#closeSheet').onclick = closeSheet;
  sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
  $('#clearFilters').onclick = () => { st.fam = null; st.tags = []; syncControls(); renderList(); };
  sheet.addEventListener('click', e => {
    const t = e.target.closest('[data-tag]'), f = e.target.closest('[data-fam]');
    if (t) { const k = t.dataset.tag; st.tags = st.tags.includes(k) ? st.tags.filter(x => x !== k) : st.tags.concat(k); }
    else if (f) { st.fam = st.fam === f.dataset.fam ? null : f.dataset.fam; }
    else return;
    syncControls(); renderList();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !sheet.hidden) { closeSheet(); return; }
    // the browser's own shortcuts (Alt+Left is Back), typing, a menu, and an open dialog keep their keys
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.shiftKey && e.key !== '/') || !sheet.hidden || !dpop.hidden || e.target.matches('input,textarea,select,[contenteditable]')) return;
    if (current && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const d = e.key === 'ArrowRight' ? 1 : -1; slideTo(current + d, d); }
    if (current && e.key === ' ' && (player || view3) && !e.target.closest('button,a,summary')) { // on a button, Space presses it
      e.preventDefault(); togglePlay(); }
    if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
  });

  /* ---------- random ---------- */
  function randomPick() {
    const pool = (lastRows && lastRows.length ? lastRows : MV).filter(m => m.n !== current);
    const m = pool[Math.floor(Math.random() * pool.length)] || MV[0];
    go(m.n);
  }
  $('#random').onclick = randomPick;
  let navHint = null; // 'next' | 'prev' | 'fade': how the next route change should animate
  // between movements: the page in view slides off one side and the next slides in from the other, like turning a card.
  // fromDx: where a swipe left the page. Done with the Web Animations API so it behaves the same in every browser.
  let sliding = false, slideAt = 0;
  // put the page back square: no leftover drag offset, fade or unfinished slide (also on coming back to the app)
  function settlePage() { detail.getAnimations().forEach(a => a.cancel()); detail.style.transition = ''; detail.style.transform = ''; detail.style.opacity = ''; sliding = false; }
  window.addEventListener('pageshow', settlePage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && (!sliding || performance.now() - slideAt > 1500)) settlePage(); });
  function slideTo(k, dir, fromDx = 0) {
    if (k < 1 || k > 507) return;
    if (reduced || wide.matches || !detail.animate || sliding) { go(k, 'fade'); return; }
    sliding = true; slideAt = performance.now(); const W = innerWidth;
    const out = detail.animate([{ transform: `translateX(${fromDx}px)`, opacity: 1 }, { transform: `translateX(${-dir * W}px)`, opacity: 0.4 }],
      { duration: Math.max(90, 200 * (1 - Math.abs(fromDx) / W)), easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    out.finished.then(() => { navHint = dir > 0 ? 'slide-next' : 'slide-prev'; location.hash = '#no-' + k; }).catch(() => {});
  }
  const go = (n, hint) => { navHint = hint || null; location.hash = '#no-' + n; };

  /* ---------- today's movement (one animated scene per day) ---------- */
  let featurePlayer = null, featureSeen = false;
  // it runs only while it is on the screen, the page is in front, and no movement is open
  function runFeature() { if (!featurePlayer) return; if (featureSeen && !current && !document.hidden) featurePlayer.start(); else featurePlayer.stop(); }
  function feature() {
    const ns = Object.keys(SC).map(Number).sort((a, b) => a - b);
    const day = Math.floor(Date.now() / 864e5), n = ns[(day * 37) % ns.length], m = byN(n);
    $('#feature').href = '#no-' + n;
    $('#featureTitle').innerHTML = `<b>${n}</b>${esc(m.t)}`;
    try { featurePlayer = new MechKit.Player($('#featureCanvas'), SC[n], { reduced }); featurePlayer.cv.style.pointerEvents = 'none'; } catch (e) { console.error(e); $('#feature').hidden = true; return; }
    const io = new IntersectionObserver(es => { for (const en of es) featureSeen = en.isIntersecting; runFeature(); });
    io.observe($('#feature'));
    if (reduced) featurePlayer.renderOnce();
  }

  /* ---------- detail ---------- */
  let current = 0, player = null;
  const detail = $('#detail');
  function stopPlayer() { show3 = false; detail.style.scrollPaddingTop = ''; document.documentElement.style.scrollPaddingTop = ''; tunedQuery = ''; params3 = null; if (tune3) { tune3.destroy(); tune3 = null; } if (tune) { tune.destroy(); tune = null; } if (player) { player.destroy(); player = null; } if (view3) { view3.destroy(); view3 = null; } }
  function speedsHTML(cur) { return [0.25, 0.5, 1, 2].map(s => `<button type="button" data-speed="${s}" aria-pressed="${s === cur}" aria-label="Speed ${s} times">${s === 0.25 ? '¼' : s === 0.5 ? '½' : s}×</button>`).join(''); }
  let prefs = Object.assign({ speed: 1 }, store.get('prefs', {}));
  function near(m) {
    const same = MV.filter(x => x.n !== m.n && x.f === m.f);
    // the nearest of its family by number: Brown put like next to like
    return same.sort((a, b) => Math.abs(a.n - m.n) - Math.abs(b.n - m.n)).slice(0, 8).sort((a, b) => a.n - b.n);
  }
  function showDetail(n, q) {
    const m = byN(n); if (!m) return;
    current = n; stopPlayer();
    if (featurePlayer) featurePlayer.stop();
    const on = stars.has(n), anim = !!SC[n], has3 = (window.SCENES3D || []).includes(n);
    ctl = { playing: !reduced, speed: prefs.speed, dir: 1 };
    detail.hidden = false;
    detail.innerHTML = `
      <div class="bar">
        <a class="b back" href="#list" aria-label="Back to the list">${I.list}</a>
        <button class="b" type="button" id="prevB" aria-label="Previous, No. ${n - 1}" ${n === 1 ? 'disabled' : ''}>${I.prev}</button>
        <span class="where">No. ${n} <span style="opacity:.55">of 507</span></span>
        <button class="b" type="button" id="nextB" aria-label="Next, No. ${n + 1}" ${n === 507 ? 'disabled' : ''}>${I.next}</button>
        <button class="b" type="button" id="randB" aria-label="Random movement">${I.dice}</button>
      </div>
      ${has3 ? `<div class="vtabs" role="tablist" aria-label="View"><button role="tab" type="button" data-v="2d" aria-selected="true">${anim ? 'Drawing' : 'Engraving'}</button><button role="tab" type="button" data-v="3d" aria-selected="false">3D</button></div>` : ''}
      <div class="pinbox" id="pinbox"><div class="stagewrap">${anim || has3 ? `<button class="pinb" type="button" id="pinB" aria-pressed="false" aria-label="Pin the drawing to the top while you scroll" title="Pin while scrolling">${I.pin}</button>` : ''}
      <div id="v2">${anim ? '<div class="stage" id="stage"><canvas class="mech" id="cv" aria-label="Animated drawing of the movement. Drag a part to turn it."></canvas></div>' : plateHTML(m, true)}</div>
      ${has3 ? '<div class="stage s3d" id="stage3d" hidden></div>' : ''}</div>
      ${anim || has3 ? `<div class="controls" id="ctl" ${anim ? '' : 'hidden'}>
        <button class="play" type="button" id="playB" aria-label="Pause">${I.pause}</button>
        <button class="sec" type="button" id="revB" data-n="${n}" aria-pressed="false" aria-label="Run backwards"${oneWay(n) ? ` aria-disabled="true" title="${oneWay(n)}"` : ''}>${I.rev}</button>
        <button class="sec" type="button" id="resetB" aria-label="Back to start">${I.reset}</button>
        <div class="speeds" role="group" aria-label="Speed">${speedsHTML(prefs.speed)}</div>
      </div>
      <div class="pinrow" id="pinrow" hidden><label class="pinpick"><span>Curve</span><select id="pinSel"></select></label><div class="pinplot" id="pinPlot"></div></div>
      </div>
      <p class="hint" id="hint" ${anim ? '' : 'hidden'}>${anim ? 'Drag a part to turn it by hand.' : 'Drag to turn the view; pinch to zoom.'}</p>` : ''}
      <article class="body" id="body">
        <div class="head"><span class="bigno">${n}</span><h1>${esc(m.t)}</h1><button class="share" type="button" aria-label="Share a link to No. ${n}">${I.share}</button><button class="star" type="button" data-star="${n}" aria-pressed="${on}" aria-label="${on ? 'Unstar' : 'Star'} No. ${n}">${I.star}</button></div>
        <p class="summary">${esc(m.s)}</p>
        <div class="meta"><a class="fam" href="#list" data-gofam="${m.f}">${esc(famName[m.f])}</a>${m.g.map(g => `<a href="#list" data-gotag="${g}">${esc(tagName[g])}</a>`).join('')}</div>
        <dl class="reads" id="reads"></dl>
        ${anim ? `<section class="fig"><h2>Brown’s figure</h2>${plateHTML(m, false)}</section>` : ''}
        ${(() => { const nt = (window.NOTES && window.NOTES[n]) || (SC[n] && SC[n].note); return nt ? `<aside class="eng-note"><h2>Note</h2><p>${esc(nt)}</p></aside>` : ''; })()}
        <section class="brown"><h2>In Brown’s words, 1868</h2>${m.b ? `<blockquote>${esc(m.b)}</blockquote><p class="note">Machine-read from a scan of the book, so expect the odd misread word.</p>` : '<p class="note">The scan’s text for this number couldn’t be read cleanly. The summary above is based on it, and the plate shows his figure.</p>'}</section>
        <section class="near"><h2>Related</h2><ol>${near(m).map(x => `<li><a href="#no-${x.n}"><b>${x.n}</b><span>${esc(x.t)}</span>${MOVES(x.n) && !ALLMOVE ? '<i>animated</i>' : ''}</a></li>`).join('')}</ol></section>
        <section class="report"><h2>Something wrong, or missing?</h2><p>A part that moves the wrong way, a misread word, a movement you’d like explained or tuned: tell us on GitHub so it can be tracked. You’ll need a free GitHub account.</p><a class="reportbtn" href="${issueURL(n)}" target="_blank" rel="noopener" data-report="${n}">${I.flag}Report an issue or request a change</a></section>
      </article>`;
    detail.querySelectorAll('.plate').forEach(bindPlate);
    $('#prevB').onclick = () => slideTo(n - 1, -1); $('#nextB').onclick = () => slideTo(n + 1, 1); $('#randB').onclick = () => { navHint = 'fade'; randomPick(); };
    detail.querySelector('.head .star').onclick = () => toggleStar(n);
    detail.querySelector('.head .share').onclick = () => shareLink(n, m.t);
    detail.querySelector('.reportbtn').addEventListener('click', e => { e.currentTarget.href = issueURL(n); });
    detail.querySelector('.meta').addEventListener('click', e => {
      const f = e.target.closest('[data-gofam]'), t = e.target.closest('[data-gotag]');
      if (f) { st.fam = f.dataset.gofam; st.tags = []; } else if (t) { st.tags = [t.dataset.gotag]; st.fam = null; } else return;
      st.view = 'all'; st.q = ''; $('#q').value = ''; syncControls(); renderList();
    });
    if (anim) mountPlayer(n, q);
    if (anim || has3) bindControls();
    const pinB = $('#pinB'); if (pinB) pinB.onclick = () => { prefs.pin = !prefs.pin; store.set('prefs', prefs); applyPin(); };
    if (!anim) applyPin();
    if (has3) detail.querySelector('.vtabs').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setView3(b.dataset.v === '3d', n, anim); });
    detailQuery = q || '';
    // a link with dimensions for a movement whose 2D drawing has none is for its 3D view: open that
    if (has3 && q && !(SC[n] && SC[n].params)) setView3(true, n, anim);
    else if (has3 && !anim && !reduced) setView3(true, n, anim); // shown moving only in 3D: open there
    swipe(detail, n);
    if (!wide.matches) window.scrollTo(0, 0); else detail.scrollTop = 0;
    document.title = `No. ${n}, ${m.t} · 507 Mechanical Movements`;
    markCurrent();
  }
  // a figure is a window onto its plate page: one image per page serves every figure on it
  const pageURL = p => `plates/p${String(p).padStart(3, '0')}.webp`;
  function figStyle(m) {
    const [x, y, w, h] = m.q, PW = window.PAGES.w, PH = window.PAGES.h[m.p];
    return `--ar:${(w / h).toFixed(4)};aspect-ratio:${w}/${h};background-image:url(${pageURL(m.p)});background-size:${(PW / w * 100).toFixed(3)}% auto;background-position:${(x / Math.max(1, PW - w) * 100).toFixed(3)}% ${(y / Math.max(1, PH - h) * 100).toFixed(3)}%`;
  }
  function plateHTML(m, lead) {
    if (!m.p) return lead ? `<div class="stage flat"><div class="still">${I.gear}No figure for this number.</div></div>` : '';
    const one = !!m.q;
    return `<figure class="plate${lead ? ' lead' : ''}${one ? '' : ' whole'}" data-n="${m.n}">
      <div class="pl">${one ? `<div class="figimg" role="img" aria-label="Brown’s engraving for No. ${m.n}" style="${figStyle(m)}"></div>` : ''}<img class="pageimg" src="${one ? '' : pageURL(m.p)}" alt="The plate page with No. ${m.n}" ${one ? 'hidden' : ''} decoding="async"></div>
      <figcaption>${lead ? `<span>${S3N.has(m.n) ? 'Brown’s original engraving. The 3D view shows it moving.' : 'Not animated yet. This is Brown’s original engraving.'}</span>` : '<span>From the 1908 printing of the book.</span>'}${one ? '<button type="button" class="textbtn pagebtn" aria-pressed="false">Whole page</button>' : ''}</figcaption></figure>`;
  }
  function bindPlate(f) {
    const b = f.querySelector('.pagebtn'); if (!b) return;
    const m = byN(+f.dataset.n), fig = f.querySelector('.figimg'), img = f.querySelector('.pageimg');
    b.onclick = () => { const whole = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', whole); f.classList.toggle('whole', whole); if (whole && !img.getAttribute('src')) img.src = pageURL(m.p); img.hidden = !whole; fig.hidden = whole; b.textContent = whole ? 'Just this figure' : 'Whole page'; };
  }
  // list thumbnails load as rows scroll into view
  const thumbIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { const el = e.target, m = byN(+el.dataset.fig); thumbStyle(el, m); thumbIO.unobserve(el); } }, { rootMargin: '300px' }) : null;
  function watchThumbs() { document.querySelectorAll('#list .th[data-fig]').forEach(el => { if (thumbIO) thumbIO.observe(el); else thumbStyle(el, byN(+el.dataset.fig)); }); }
  function thumbStyle(el, m) { const [, , w, h] = m.q, k = 56 / Math.max(w, h); el.setAttribute('style', figStyle(m) + `;width:${Math.round(w * k)}px;height:${Math.round(h * k)}px`); }
  let ctl = { playing: true, speed: 1, dir: 1 }, view3 = null;
  const oneWay = n => (window.ONEWAY || {})[n]; // why a movement can't be run backwards, if it can't
  function mountPlayer(n, q) {
    const cv = $('#cv'), T = window.Tune;
    // a parametric movement starts with the dimensions in its address (#no-92?r=10&l=40), if they work
    const init = T && SC[n].params ? T.initial(SC[n], q) : null;
    try { player = new MechKit.Player(cv, SC[n], { reduced, params: init && init.params, oneWay: !!oneWay(n) }); }
    catch (e) { console.error(e); $('#stage').innerHTML = '<div class="still">This animation failed to load.</div>'; return; }
    Object.assign(player.m, { speed: ctl.speed, dir: ctl.dir, playing: ctl.playing });
    buildReads();
    if (T) mountTune(n, init);
    let shown = 0; player.onframe = m => { if (tune) tune.frame(m); const now = performance.now(); if (now - shown > 150) { shown = now; refreshReads(); } };
    player.start();
    if (reduced) { player.renderOnce(); if (tune) tune.frame(player.m, true); }
  }
  // the Tune and analyse panel, under the controls: dimensions go into the address so a setting can be linked
  let tune = null, tunedQuery = '', detailQuery = '';
  function mountTune(n, init) {
    tunedQuery = init && !init.error ? window.Tune.query(SC[n], init.params) : '';
    if (init && init.error) history.replaceState(null, '', '#no-' + n);
    const host = $('#hint') || $('#pinbox'); if (!host) return;
    tune = window.Tune.mount({ host, n, build: SC[n], player: () => player, params: init ? init.params : {}, notes: init ? init.notes : [], error: init && init.error,
      open: !!(init && (tunedQuery || init.error || init.notes.length)),
      onParams: (p, qs) => { tunedQuery = qs; history.replaceState(null, '', '#no-' + n + (qs ? '?' + qs : '')); buildReads(); },
      onPause: () => { ctl.playing = false; syncCtl(); }, share: () => shareLink(n, byN(n).t),
      onSeek: m => { if (view3) view3.setAngle((m.phase() - ph3) * dir3(m)); refreshReads(); },
      extra: p => view3 && view3.rebuild ? view3.rebuild(p) : null }); // the 3D view, when it shows, must work with them too
    applyPin();
  }
  // pinning: the drawing (and a chosen curve) stays at the top while the page scrolls under it, so it can be watched while tuning
  function applyPin() {
    const box = $('#pinbox'), btn = $('#pinB'), row = $('#pinrow'), sel = $('#pinSel'), host = $('#pinPlot'); if (!box || !btn) return;
    const bar = detail.querySelector('.bar'); if (bar) detail.style.setProperty('--barh', bar.offsetHeight + 'px');
    const on = !!prefs.pin; box.classList.toggle('pinned', on); btn.setAttribute('aria-pressed', on);
    // what scrolls into view (a focused slider) lands below the pinned box, not under it
    const pad = () => { const v = on ? ((bar ? bar.offsetHeight : 0) + box.offsetHeight + 8) + 'px' : ''; detail.style.scrollPaddingTop = v; document.documentElement.style.scrollPaddingTop = v; };
    pad(); if (!box._ro) { box._ro = new ResizeObserver(() => { if (box.classList.contains('pinned')) pad(); }); box._ro.observe(box); }
    btn.setAttribute('aria-label', on ? 'Unpin the drawing' : 'Pin the drawing to the top while you scroll');
    const T = tune && tune.figList ? tune : null;
    const list = on && T ? T.figList() : [];
    row.hidden = !on || !list.length;
    if (!on || !list.length) { if (T) T.pin(null, null); box.classList.remove('curve'); return; }
    const outs = [...new Set(list.map(x => x.k))], val = x => `${x.k}|${x.title}`;
    sel.innerHTML = '<option value="">None: drawing only</option>' + (outs.length > 1
      ? outs.map(k => `<optgroup label="${esc(list.find(x => x.k === k).out)}">${list.filter(x => x.k === k).map(x => `<option value="${esc(val(x))}">${esc(x.title)}</option>`).join('')}</optgroup>`).join('')
      : list.map(x => `<option value="${esc(val(x))}">${esc(x.title)}</option>`).join(''));
    // the curve chosen last time, by output and title, or by title on any output
    const want = prefs.pinCurve || '', hit = list.find(x => val(x) === want) || list.find(x => x.title === want.split('|').slice(1).join('|'));
    sel.value = hit ? val(hit) : '';
    const pick = () => { const v = sel.value; box.classList.toggle('curve', !!v);
      if (!v) { T.pin(host, null); host.innerHTML = ''; return; }
      const [k, ...t] = v.split('|'); T.pin(host, { k: +k, title: t.join('|') }); };
    sel.onchange = () => { prefs.pinCurve = sel.value; store.set('prefs', prefs); pick(); };
    pick();
  }
  // play, reverse, restart and speed act on whichever view is showing
  function bindControls() {
    const playB = $('#playB'), revB = $('#revB');
    const apply = () => { if (player) Object.assign(player.m, { speed: ctl.speed, dir: ctl.dir, playing: ctl.playing }); playB.innerHTML = ctl.playing ? I.pause : I.play; playB.setAttribute('aria-label', ctl.playing ? 'Pause' : 'Play'); revB.setAttribute('aria-pressed', ctl.dir < 0); };
    syncCtl = apply; apply();
    playB.onclick = togglePlay;
    revB.onclick = () => { const why = oneWay(+revB.dataset.n); if (why) return toast(why); ctl.dir *= -1; apply(); };
    $('#resetB').onclick = () => { if (view3) { view3.reset && view3.reset(); } else if (player) { player._state = { speed: ctl.speed, dir: ctl.dir, playing: ctl.playing }; player.reset(); buildReads(); if (tune) { tune.frame(player.m, true); if (reduced) player.renderOnce(); } } };
    detail.querySelector('.speeds').addEventListener('click', e => { const b = e.target.closest('[data-speed]'); if (!b) return; ctl.speed = prefs.speed = +b.dataset.speed; store.set('prefs', prefs); apply(); detail.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  }
  let syncCtl = () => {};
  // while the 3D view shows, the drawing behind it is stopped but kept at the same place, so the curves' cursor and the readouts follow the
  // model, and the drawing carries on from there. show3: the 3D view is the one showing; ph3: the drawing's phase at the model's start
  let show3 = false, ph3 = 0;
  const dir3 = m => (m.baseSpeed < 0 ? -1 : 1);
  function follow3(ang) {
    if (!player || !player.m.exact()) return; const m = player.m; let ph = ph3 + ang * dir3(m);
    if (m.swing) { const [a, b] = m.swing, w = b - a, u = MechKit.mod(ph - a, 2 * w); ph = a + (u > w ? 2 * w - u : u); }
    m.seek(ph); player.onframe && player.onframe(m);
  }
  async function setView3(on, n, anim) {
    detail.querySelectorAll('.vtabs [data-v]').forEach(b => b.setAttribute('aria-selected', (b.dataset.v === '3d') === on));
    const s3 = $('#stage3d'), v2 = $('#v2');
    v2.hidden = on; s3.hidden = !on; show3 = on;
    if (on && !view3 && player) { player.m.seek(player.m.swing ? Math.max(player.m.swing[0], Math.min(player.m.swing[1], 0)) : 0); ph3 = player.m.phase(); } // the model starts from its own start
    $('#ctl').hidden = !(on || anim); const hint = $('#hint'); hint.hidden = !(on || anim); hint.textContent = on ? 'Drag to turn the view; pinch to zoom.' : 'Drag a part to turn it by hand.';
    if (on) {
      if (player) player.stop();
      if (!view3) {
        s3.innerHTML = '<div class="still">Loading the 3D view…</div>';
        try { const mod = await import('./view3d.js'); if (current !== n || s3.hidden) return; s3.innerHTML = ''; mount3(mod, s3, n); }
        catch (e) { console.error(e); s3.innerHTML = '<div class="still">The 3D view needs WebGL, which this browser didn’t provide.</div>'; }
      }
    } else { if (tune3) { tune3.destroy(); tune3 = null; } if (view3) { view3.destroy(); view3 = null; s3.innerHTML = ''; } if (player) player.start(); }
  }
  // the 3D view takes the 2D panel's dimensions; a movement whose 3D view alone is parametric gets its own panel while the 3D view shows
  let tune3 = null, params3 = null;
  function mount3(mod, s3, n) {
    const T = window.Tune, decl = mod.paramDecl(n), own = decl && !(SC[n] && SC[n].params);
    let p = player && player.m ? Object.assign({}, player.m.params) : tune ? tune.params() : null, init = null; // the dimensions the drawing is built to (not a setting the panel refused)
    if (own && T) {
      if (params3 && params3.n === n) p = params3.p;
      else { init = T.parse({ params: decl }, detailQuery); p = init.params;
        if (detailQuery) { const t = mod.trial(n, s3, p); if (!t.ok) { init.error = 'The linked setting can’t work, so this shows Brown’s proportions. ' + t.error; p = T.defaults({ params: decl }); history.replaceState(null, '', '#no-' + n); } } }
    }
    view3 = mod.mount(s3, n, () => ctl, { params: p, onframe: follow3 });
    if (!own || !T) return;
    params3 = { n, p }; tunedQuery = T.query({ params: decl }, p);
    tune3 = T.mount({ host: $('#hint'), n, build: { params: decl }, params: p, notes: init ? init.notes : [], error: init && init.error,
      open: !!(tunedQuery || (init && (init.error || init.notes.length))), apply3d: q => view3 ? view3.rebuild(q) : 'The 3D view isn’t showing.',
      onParams: (q, qs) => { params3 = { n, p: q }; tunedQuery = qs; history.replaceState(null, '', '#no-' + n + (qs ? '?' + qs : '')); },
      share: () => shareLink(n, byN(n).t) });
  }
  function buildReads() {
    const dl = $('#reads'); if (!dl || !player) return;
    const ms = player.m.measures; dl.hidden = !ms.length;
    dl.innerHTML = ms.map(([k, f]) => `<dt>${esc(k)}</dt><dd>${esc(readOf(f))}</dd>`).join('');
  }
  const readOf = f => { try { return String(f(player.m) ?? ''); } catch (e) { return ''; } }; // measures may read the mech
  // readouts that depend on the position (which way it turns, held or driven) follow the drawing
  function refreshReads() {
    const dds = document.querySelectorAll('#reads dd'), ms = player ? player.m.measures : [];
    if (dds.length !== ms.length) return; ms.forEach(([, f], i) => { const v = readOf(f); if (dds[i].textContent !== v) dds[i].textContent = v; });
  }
  function togglePlay() { ctl.playing = !ctl.playing; syncCtl(); }
  // swipe between movements: the page follows the finger, and a long enough or quick enough swipe carries on to the next one
  let swipeBound = false;
  function swipe(el) {
    if (swipeBound) return; swipeBound = true;
    let x0 = 0, y0 = 0, t0 = 0, dx = 0, on = false, dead = false;
    const ok = e => !e.target.closest('#stage, #stage3d, .plate.whole, .controls, .vtabs, .tplot, .pinrow, input, button, select, a'); // Brown's figure swipes like the page; the whole-page view may scroll
    el.addEventListener('touchstart', e => { if (!current || e.touches.length > 1 || !ok(e)) { dead = true; return; } dead = false; on = false; const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); dx = 0; }, { passive: true });
    // once a gesture is read as sideways it owns the touch: the page stops scrolling up and down until the finger lifts
    el.addEventListener('touchmove', e => { if (dead) return; const t = e.touches[0], ddx = t.clientX - x0, ddy = t.clientY - y0;
      if (!on) { if (Math.abs(ddx) > 8 && Math.abs(ddx) > Math.abs(ddy) * 1.2) on = true; else if (Math.abs(ddy) > 8) { dead = true; return; } else return; }
      if (e.cancelable) e.preventDefault();
      const k = current - Math.sign(ddx), edge = k < 1 || k > 507; dx = edge ? ddx * 0.25 : ddx;
      el.style.transition = 'none'; el.style.transform = `translateX(${dx}px)`; el.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / innerWidth)); }, { passive: false });
    el.addEventListener('touchend', () => { if (dead || !on) return; on = false;
      const v = Math.abs(dx) / Math.max(1, Date.now() - t0), k = current - Math.sign(dx);
      if (k >= 1 && k <= 507 && (Math.abs(dx) > innerWidth * 0.28 || (v > 0.45 && Math.abs(dx) > 40))) {
        const d = dx; el.style.transform = ''; el.style.opacity = '';
        slideTo(k, d < 0 ? 1 : -1, d);
      } else { el.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1), opacity .28s'; el.style.transform = ''; el.style.opacity = ''; } }, { passive: true });
    // the system took the touch (a call, the app switcher, a scroll it claimed): spring back
    el.addEventListener('touchcancel', () => { if (!on) return; on = false; el.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1), opacity .28s'; el.style.transform = ''; el.style.opacity = ''; }, { passive: true });
  }
  function markCurrent() { document.querySelectorAll('.row.current').forEach(r => r.classList.remove('current')); if (current) { const r = document.querySelector(`.row[data-n="${current}"]`); if (r) r.classList.add('current'); } }

  /* ---------- routing ---------- */
  let listScroll = 0;
  function route() {
    const mm = location.hash.match(/^#(?:no-|\/)(\d{1,3})(?:\?(.*))?$/), to = mm && +mm[1] >= 1 && +mm[1] <= 507 ? +mm[1] : 0;
    const kind = navHint || (to && current ? (to > current ? 'next' : 'prev') : to ? 'open' : current ? 'back' : 'fade'); navHint = null;
    const update = () => {
      if (to) {
        if (!wide.matches && !current) listScroll = window.scrollY;
        if (!wide.matches) $('#index').hidden = true;
        showDetail(to, mm[2] || '');
      } else {
        stopPlayer(); current = 0; document.title = '507 Mechanical Movements';
        $('#index').hidden = false;
        if (wide.matches) { detail.hidden = false; detail.innerHTML = `<div class="welcome"><big>507</big><p>Pick a movement from the list, search by name or number, or press Random. Star the ones you use; they stay on this device.</p></div>`; }
        else { detail.hidden = true; detail.innerHTML = ''; window.scrollTo(0, listScroll); }
        runFeature();
        markCurrent();
      }
    };
    const root = document.documentElement;
    if (kind === 'slide-next' || kind === 'slide-prev') { // finish a slide: the new page comes in from the far side
      detail.getAnimations().forEach(a => a.cancel()); update();
      const dir = kind === 'slide-next' ? 1 : -1;
      detail.animate([{ transform: `translateX(${dir * innerWidth}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0,0,.2,1)' })
        .finished.catch(() => {}).finally(() => { sliding = false; });
      return;
    }
    settlePage();
    if (!document.startViewTransition || reduced || !routed) { update(); routed = true; root.style.removeProperty('--swipe-dx'); return; }
    root.dataset.nav = wide.matches ? 'wide' : kind;
    const vt = lastVT = document.startViewTransition(update);
    vt.ready.catch(() => {}); // skipped when the next movement is opened before this one has settled: nothing is wrong
    vt.finished.catch(() => {}).finally(() => { if (vt === lastVT) { delete root.dataset.nav; root.style.removeProperty('--swipe-dx'); } });
  }
  let routed = false, lastVT = null;
  window.addEventListener('hashchange', () => { if (!sheet.hidden && /^#no-/.test(location.hash)) { sheet.hidden = true; $('#filterBtn').setAttribute('aria-expanded', 'false'); } route(); });
  wide.addEventListener('change', route);
  document.addEventListener('visibilitychange', () => { if (document.hidden) player && player.stop(); else if (player && !show3) player.start(); runFeature(); }); // behind the 3D view the drawing stays stopped
  const recolor = () => { player && player.R.readColors(); featurePlayer && featurePlayer.R.readColors(); if (reduced) { player && player.renderOnce(); featurePlayer && featurePlayer.renderOnce(); } };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolor);
  new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- start ---------- */
  if (ALLMOVE) { const b = document.querySelector('.views [data-view=moving]'); if (b) b.hidden = true; }
  $('#nMoving').textContent = MV.filter(m => MOVES(m.n)).length;
  saveStars(); syncControls(); renderList(); feature(); route();

  /* ---------- offline and updates ---------- */
  // a new GitHub issue, filled in with the page, its settings and the view showing
  function issueURL(n) {
    const site = location.origin + location.pathname;
    if (!n) return `${REPO}/issues/new?` + new URLSearchParams({ body: `**What's wrong, or what would you like?**\n\n\n**Where?** (a movement number, the list, search, the Tune panel…)\n\n\n---\nSite version ${VERSION.replace('mm507-', '')} · ${navigator.userAgent}` });
    const m = MV.find(x => x.n === n), s3 = document.getElementById('stage3d'), in3 = !!(s3 && !s3.hidden);
    const here = /^#no-\d+/.test(location.hash) ? location.hash : `#no-${n}`;
    return `${REPO}/issues/new?` + new URLSearchParams({
      title: `No. ${n} (${m ? m.t : ''}): `,
      body: `**Movement:** No. ${n}, ${m ? m.t : ''}\n**Page:** ${site}${here}\n**View:** ${in3 ? '3D' : MOVES(n) ? '2D drawing' : 'engraving'}\n\n**What's wrong, or what would you like?**\n\n\n**What did you expect instead?** (Brown's text or figure, a reference, a sketch…)\n\n\n---\nSite version ${VERSION.replace('mm507-', '')} · ${navigator.userAgent}` });
  }
  // a direct link to one movement: the system share sheet where there is one, otherwise copied to the clipboard
  async function shareLink(n, title) {
    const qs = n === current && tunedQuery ? '?' + tunedQuery : '';
    const url = location.href.split('#')[0] + '#no-' + n + qs, text = `No. ${n}: ${title}${qs ? ' (re-proportioned)' : ''}`;
    if (navigator.share) { try { await navigator.share({ title: text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast('Link to No. ' + n + ' copied.'); }
    catch (e) { window.prompt('Copy this link', url); }
  }
  let toastT = 0; const toast = (text, btn, onBtn) => { $('#toastText').textContent = text; const b = $('#toastBtn'); b.hidden = !btn; b.textContent = btn || ''; b.onclick = onBtn; $('#toast').hidden = false; clearTimeout(toastT); if (!btn) toastT = setTimeout(() => { $('#toast').hidden = true; }, Math.max(2600, text.length * 65)); };
  let reloading = false;
  const reloadNow = () => { if (reloading) return; reloading = true; location.reload(); };
  const swOK = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost');
  let reg = null;
  if (swOK) {
    try {
      navigator.serviceWorker.register('sw.js').then(r => { reg = r; return navigator.serviceWorker.ready; }).then(r => { $('#offlineNote').textContent = 'Saved for offline use, plates included. You can add it to your home screen from the browser menu.'; if (r.active) r.active.postMessage('warm'); })
        .catch(() => { $('#offlineNote').textContent = 'Offline mode needs the app on its own web address; this preview can’t install it.'; });
      // a new version took over while the page was open: offer to load it
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) toast('A new version is ready.', 'Reload', reloadNow); });
    } catch (e) { $('#offlineNote').textContent = 'Offline mode needs the app on its own web address; this preview can’t install it.'; }
  }
  // the refresh button: look for a new version now, install it and reload; with nothing new, just reload
  // light or dark: follows the device until the reader picks one; the choice is kept on this device
  // display: theme (auto, light, dark) and text size, in a small pop-up from the masthead
  const dispBtn = $('#display'), dpop = $('#dpop'), darkMQ = matchMedia('(prefers-color-scheme: dark)'), root = document.documentElement;
  const isDark = () => (root.dataset.theme || (darkMQ.matches ? 'dark' : 'light')) === 'dark';
  const textSize = () => +(getComputedStyle(root).getPropertyValue('--ts') || 1) || 1;
  const syncDisplay = () => {
    const d = isDark(), th = root.dataset.theme || 'auto', ts = textSize();
    document.querySelectorAll('meta[name=theme-color]').forEach(mt => mt.setAttribute('content', d ? '#151c1f' : '#e6ebe6'));
    dpop.querySelectorAll('[data-k=theme] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === th));
    dpop.querySelectorAll('[data-k=text] button').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.v - ts) < 0.01));
  };
  const openDisp = on => { dpop.hidden = !on; dispBtn.setAttribute('aria-expanded', on); if (on) { syncDisplay(); (dpop.querySelector('[aria-pressed=true]') || dpop.querySelector('button')).focus(); } };
  dispBtn.onclick = e => { e.stopPropagation(); openDisp(dpop.hidden); };
  dpop.addEventListener('click', e => {
    const b = e.target.closest('.seg button'); if (!b) return; const k = b.closest('.seg').dataset.k, v = b.dataset.v;
    if (k === 'theme') { if (v === 'auto') delete root.dataset.theme; else root.dataset.theme = v; try { v === 'auto' ? localStorage.removeItem('mm507.theme') : localStorage.setItem('mm507.theme', v); } catch (err) {} }
    else { root.style.setProperty('--ts', v); try { localStorage.setItem('mm507.text', v); } catch (err) {} window.dispatchEvent(new Event('resize')); }
    syncDisplay();
  });
  document.addEventListener('click', e => { if (!dpop.hidden && !dpop.contains(e.target) && e.target !== dispBtn) openDisp(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dpop.hidden) { openDisp(false); dispBtn.focus(); } });
  darkMQ.addEventListener('change', syncDisplay); syncDisplay();
  $('#refresh').onclick = async () => {
    const b = $('#refresh'); b.classList.add('spin');
    if (!reg) { reloadNow(); return; }
    try {
      await reg.update();
      const nw = reg.installing || reg.waiting;
      if (!nw) { b.classList.remove('spin'); toast('You have the latest version.'); return; }
      navigator.serviceWorker.addEventListener('controllerchange', reloadNow, { once: true });
      setTimeout(reloadNow, 15000); // whatever happens, don't leave the person waiting
    } catch (e) { reloadNow(); }
  };
  $('#offlineNote').insertAdjacentHTML('afterend', `<p class="ver">Version ${VERSION.replace('mm507-', '')}</p><p><a class="reportbtn" href="${issueURL(0)}" target="_blank" rel="noopener">${I.flag}Report an issue or request a feature</a></p>`);
})();
