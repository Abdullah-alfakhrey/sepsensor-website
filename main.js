(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Navigation ---------- */
  const nav = document.querySelector('.nav');
  const menu = document.getElementById('menu');
  const toggle = document.querySelector('.menu-toggle');
  const compact = window.matchMedia('(max-width: 820px)');

  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  function syncLayout() {
    toggle.hidden = !compact.matches;
    setMenu(false);
  }
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  compact.addEventListener('change', syncLayout);
  syncLayout();

  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the section in view
  const links = new Map([...menu.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.remove('active'));
        const a = links.get(entry.target.id);
        if (a) a.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));

    // Reveal on scroll
    const reveals = document.querySelectorAll('.reveal');
    if (reduceMotion) {
      reveals.forEach((el) => el.classList.add('in'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach((el, i) => {
        el.style.transitionDelay = `${(i % 4) * 70}ms`;
        io.observe(el);
      });
    }
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  /* ---------- Auto-calibration illustration ----------
     A didactic simulation: the same sample measured 12 times while sources of
     variation are switched on and off. It illustrates the benefit only. It is not
     measured data and does not model the proprietary calibration method. */
  const chartEl = document.getElementById('chart');
  if (!chartEl) return;

  const N = 12;
  const sources = {
    lot:      Array.from({ length: N }, (_, i) => [14, -10, 21, -17, 7, -13, 18, -5, 12, -20, 9, -8][i]),
    temp:     Array.from({ length: N }, (_, i) => 11 * Math.sin((i + 1) * 0.9)),
    light:    Array.from({ length: N }, (_, i) => 8 - 2.4 * i),
    handling: [-6, 9, -3, 11, -9, 4, -12, 7, 2, -7, 10, -4],
  };
  const jitter = [1.2, -0.8, 0.5, -1.4, 0.9, -0.3, 1.1, -1.0, 0.4, -0.6, 1.3, -0.9];
  const active = new Set(Object.keys(sources));

  const Y_MIN = 50, Y_MAX = 150;
  const clamp = (v) => Math.max(Y_MIN + 1, Math.min(Y_MAX - 1, v));

  function compute() {
    const raw = [], cal = [];
    for (let i = 0; i < N; i++) {
      let err = 0;
      active.forEach((k) => { err += sources[k][i]; });
      raw.push(clamp(100 + err));
      cal.push(clamp(100 + err * 0.06 + jitter[i] * (active.size ? 1 : 0.4)));
    }
    return { raw, cal };
  }
  const cv = (arr) => {
    const m = arr.reduce((a, b) => a + b, 0) / arr.length;
    const sd = Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1));
    return (sd / m) * 100;
  };
  const fmtCv = (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(1));

  const SVG = 'http://www.w3.org/2000/svg';
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };

  let state = compute();
  let shown = { raw: state.raw.slice(), cal: state.cal.slice() };
  let geom = null;
  let hoverIndex = -1;
  const tooltip = document.getElementById('tooltip');

  function layout() {
    const w = chartEl.clientWidth || 640;
    const h = chartEl.clientHeight || 320;
    const wide = w > 520;
    const m = { top: 18, right: wide ? 112 : 14, bottom: 40, left: 46 };
    return {
      w, h, m, wide,
      x: (i) => m.left + (i / (N - 1)) * (w - m.left - m.right),
      y: (v) => m.top + (1 - (v - Y_MIN) / (Y_MAX - Y_MIN)) * (h - m.top - m.bottom),
    };
  }

  function linePath(vals, g) {
    return vals.map((v, i) => `${i ? 'L' : 'M'}${g.x(i).toFixed(1)},${g.y(v).toFixed(1)}`).join('');
  }

  let svg, rawPath, calPath, rawDots, calDots, rawLabel, calLabel, cross, hit;

  function build() {
    geom = layout();
    const g = geom;
    chartEl.querySelectorAll('svg').forEach((s) => s.remove());
    svg = el('svg', { viewBox: `0 0 ${g.w} ${g.h}`, role: 'img', 'aria-label': 'Line chart of reported IL-6 as a percentage of the true value across twelve repeat tests, with and without auto-calibration. Illustrative simulation.' });
    chartEl.appendChild(svg);

    const grid = el('g', { class: 'grid' }, svg);
    const axis = el('g', { class: 'axis' }, svg);
    [50, 75, 100, 125, 150].forEach((t) => {
      el('line', { x1: g.m.left, x2: g.w - g.m.right, y1: g.y(t), y2: g.y(t) }, grid);
      const tx = el('text', { x: g.m.left - 8, y: g.y(t) + 4, 'text-anchor': 'end' }, axis);
      tx.textContent = `${t}%`;
    });
    for (let i = 0; i < N; i++) {
      if (!g.wide && i % 2) continue;
      const tx = el('text', { x: g.x(i), y: g.h - g.m.bottom + 18, 'text-anchor': 'middle' }, axis);
      tx.textContent = String(i + 1);
    }
    const xt = el('text', { class: 'axis-title', x: g.m.left + (g.w - g.m.left - g.m.right) / 2, y: g.h - 4, 'text-anchor': 'middle' }, svg);
    xt.textContent = 'Repeat test of the same sample';

    el('line', { class: 'true-line', x1: g.m.left, x2: g.w - g.m.right, y1: g.y(100), y2: g.y(100) }, svg);

    cross = el('line', { class: 'crosshair', y1: g.m.top, y2: g.h - g.m.bottom, x1: -10, x2: -10, visibility: 'hidden' }, svg);

    const sRaw = el('g', { class: 'series s-raw' }, svg);
    const sCal = el('g', { class: 'series s-cal' }, svg);
    rawPath = el('path', {}, sRaw);
    calPath = el('path', {}, sCal);
    rawDots = [], calDots = [];
    for (let i = 0; i < N; i++) {
      rawDots.push(el('circle', { r: 4.5 }, sRaw));
      calDots.push(el('circle', { r: 4.5 }, sCal));
    }
    rawLabel = el('text', { class: 'end-label', 'text-anchor': 'start' }, svg);
    calLabel = el('text', { class: 'end-label', 'text-anchor': 'start' }, svg);
    rawLabel.textContent = 'Without';
    calLabel.textContent = 'Auto-calibrated';

    hit = el('rect', { class: 'hit', x: g.m.left - 12, y: g.m.top, width: g.w - g.m.left - g.m.right + 24, height: g.h - g.m.top - g.m.bottom, tabindex: '0', 'aria-label': 'Chart values. Use left and right arrow keys to step through tests.' }, svg);
    hit.addEventListener('pointermove', onPointer);
    hit.addEventListener('pointerdown', onPointer);
    hit.addEventListener('pointerleave', hideHover);
    hit.addEventListener('focus', () => showHover(hoverIndex < 0 ? 0 : hoverIndex));
    hit.addEventListener('blur', hideHover);
    hit.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { showHover(Math.min(N - 1, hoverIndex + 1)); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { showHover(Math.max(0, hoverIndex - 1)); e.preventDefault(); }
      if (e.key === 'Escape') hideHover();
    });

    draw(shown);
  }

  function draw(vals) {
    const g = geom;
    rawPath.setAttribute('d', linePath(vals.raw, g));
    calPath.setAttribute('d', linePath(vals.cal, g));
    for (let i = 0; i < N; i++) {
      rawDots[i].setAttribute('cx', g.x(i)); rawDots[i].setAttribute('cy', g.y(vals.raw[i]));
      calDots[i].setAttribute('cx', g.x(i)); calDots[i].setAttribute('cy', g.y(vals.cal[i]));
    }
    // Direct end labels only when there is room and they don't collide
    const yr = g.y(vals.raw[N - 1]), yc = g.y(vals.cal[N - 1]);
    const show = g.wide && Math.abs(yr - yc) > 16;
    [[rawLabel, yr], [calLabel, yc]].forEach(([lab, y]) => {
      lab.setAttribute('x', g.x(N - 1) + 12);
      lab.setAttribute('y', y + 4);
      lab.style.opacity = show ? 1 : 0;
    });
    if (hoverIndex >= 0) positionHover(hoverIndex);
  }

  let anim = 0;
  function animateTo(target) {
    cancelAnimationFrame(anim);
    if (reduceMotion) { shown = { raw: target.raw.slice(), cal: target.cal.slice() }; draw(shown); return; }
    const from = { raw: shown.raw.slice(), cal: shown.cal.slice() };
    const t0 = performance.now(), dur = 520;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      shown = {
        raw: from.raw.map((v, i) => v + (target.raw[i] - v) * e),
        cal: from.cal.map((v, i) => v + (target.cal[i] - v) * e),
      };
      draw(shown);
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function onPointer(e) {
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * geom.w;
    const span = (geom.w - geom.m.left - geom.m.right) / (N - 1);
    const i = Math.max(0, Math.min(N - 1, Math.round((px - geom.m.left) / span)));
    showHover(i);
  }

  function showHover(i) {
    hoverIndex = i;
    rawDots.forEach((d, k) => d.setAttribute('r', k === i ? 6.5 : 4.5));
    calDots.forEach((d, k) => d.setAttribute('r', k === i ? 6.5 : 4.5));
    positionHover(i);
    tooltip.hidden = false;
  }

  function positionHover(i) {
    const g = geom;
    const x = g.x(i);
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
    const top = Math.min(g.y(state.raw[i]), g.y(state.cal[i]));
    const scale = svg.getBoundingClientRect().width / g.w;
    const left = Math.max(100, Math.min(chartEl.clientWidth - 100, x * scale));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${chartEl.offsetTop + top * scale}px`;

    tooltip.replaceChildren();
    const h = document.createElement('div');
    h.className = 'tt-h';
    h.textContent = `Test ${i + 1} · true value 100%`;
    tooltip.appendChild(h);
    [['Without calibration', state.raw[i], 'var(--chart-raw)'], ['Auto-calibrated', state.cal[i], 'var(--chart-cal)']].forEach(([name, v, c]) => {
      const row = document.createElement('div');
      row.className = 'tt-row';
      const key = document.createElement('span');
      key.className = 'tt-key';
      key.style.background = c;
      const b = document.createElement('b');
      b.textContent = `${Math.round(v)}%`;
      const s = document.createElement('span');
      s.textContent = name;
      row.append(key, b, s);
      tooltip.appendChild(row);
    });
  }

  function hideHover() {
    hoverIndex = -1;
    tooltip.hidden = true;
    if (cross) cross.setAttribute('visibility', 'hidden');
    rawDots.forEach((d) => d.setAttribute('r', 4.5));
    calDots.forEach((d) => d.setAttribute('r', 4.5));
  }

  const table = document.getElementById('chart-table');
  function renderTable() {
    const caption = table.querySelector('caption');
    table.replaceChildren(caption);
    const thead = table.createTHead();
    const hr = thead.insertRow();
    ['Test', 'Without calibration', 'Auto-calibrated'].forEach((t) => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = t;
      hr.appendChild(th);
    });
    const tb = table.createTBody();
    for (let i = 0; i < N; i++) {
      const r = tb.insertRow();
      r.insertCell().textContent = String(i + 1);
      r.insertCell().textContent = `${Math.round(state.raw[i])}%`;
      r.insertCell().textContent = `${Math.round(state.cal[i])}%`;
    }
  }

  const cvRaw = document.getElementById('cv-raw');
  const cvCal = document.getElementById('cv-cal');
  function update() {
    state = compute();
    cvRaw.textContent = fmtCv(cv(state.raw));
    cvCal.textContent = fmtCv(cv(state.cal));
    renderTable();
    animateTo(state);
  }

  document.querySelectorAll('.toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      if (on) active.add(btn.dataset.src); else active.delete(btn.dataset.src);
      update();
    });
  });

  build();
  update();

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { const keep = hoverIndex; build(); if (keep >= 0) showHover(keep); }, 120);
  });
})();
