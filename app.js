(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
  // Kategoria "Music" jest ukryta — widoczna tylko pod linkiem dla wybranych: ?muzyka
  const SHOW_MUSIC = new URLSearchParams(location.search).has('muzyka');
  const HIDDEN = SHOW_MUSIC ? ['architecture'] : ['music', 'architecture'];
  // Architektura: w portfolio zostają tylko wybrane kadry (zielona szafa, krzesło, biuro z kotarą)
  const ARCH_KEEP = ['architecture-10', 'architecture-11', 'architecture-14'];
  const PHOTOS = (window.PHOTOS || []).filter(p => !HIDDEN.includes(p.cat) && (p.cat !== 'architecture' || ARCH_KEEP.some(k => p.src.includes(k + '.'))));
  const CATS = Object.fromEntries(Object.entries(window.CATS || {}).filter(([k]) => !HIDDEN.includes(k)));

  const VIDEOS = {
    vertical: [
      { id: 'showreel', t: 'Showreel', d: 'Wybrane realizacje' },
      { id: 'przepis-na-ciastka', t: 'Przepis na ciastka', d: 'Video kulinarne' },
      { id: 'spedz-dzien', t: 'Spędź dzień', d: 'Historia opowiedziana w pionie' },
      { id: 'foremki', t: 'Foremki', d: 'Produkt w kolorze' },
      { id: 'oddychanie', t: 'Oddychanie', d: 'Pionowa realizacja video' },
    ],
    landscape: [
      { id: 'rozlewnia-metali', t: 'Rozlewnia Metali', d: 'Film firmowy' },
      { id: 'bigram', t: 'BIGRAM', d: 'Film rekrutacyjny' },
      { id: 'niunia-kas', t: 'Fashion Reel', d: '2026' },
      { id: 'gobrain', t: 'GoBrain', d: 'Film edukacyjny' },
      { id: 'greenmax', t: 'GreenMax', d: 'Materiał ekspercki' },
      { id: 'czarek', t: 'AVORA CORE', d: 'Podcast intro' },
    ],
  };

  /* ---------------- pointer state ---------------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, active: false };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });

  /* ---------------- loader ---------------- */
  const loader = $('.loader'), num = $('#loaderNum');
  const start = performance.now();
  const minTime = reduced ? 200 : 1300;
  let ready = false;
  Promise.all([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 50))]).then(() => ready = true);
  (function tick(now) {
    const p = clamp((now - start) / minTime, 0, ready ? 1 : .92);
    num.textContent = String(Math.round(p * 100)).padStart(3, '0');
    if (p < 1) return requestAnimationFrame(tick);
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    heroIntro();
    setTimeout(() => loader.remove(), 1200);
  })(start);

  /* ---------------- cursor ---------------- */
  const cursor = $('.cursor'), cLabel = $('.cursor-label');
  let cx = mouse.x, cy = mouse.y;
  if (finePointer) {
    (function loop() {
      cx = lerp(cx, mouse.x, .22); cy = lerp(cy, mouse.y, .22);
      cursor.style.transform = `translate(${cx}px,${cy}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      cursor.classList.toggle('big', !!t);
      cLabel.textContent = t ? t.dataset.cursor : '';
      const red = e.target.closest('.hero, .video, .mobile-menu, .filters button.active');
      cursor.classList.toggle('on-red', !!red);
    });
  }

  /* ---------------- nav / mobile ---------------- */
  const burger = $('.nav-burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('.mobile-menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  /* ---------------- HERO blur name ---------------- */
  const chars = [];
  $$('.blur-word').forEach(w => {
    [...w.dataset.word].forEach(ch => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
      w.appendChild(s); chars.push(s);
    });
  });
  const hero = $('.hero');
  let heroOn = false;
  // blur via text-shadow (transparent glyph + soft shadow): no filter layers,
  // so no visible boxes around letters and no overlap artefacts in Safari
  function setBlur(c, b) {
    if (b < .4) { c.style.color = ''; c.style.textShadow = ''; return; }
    c.style.color = 'transparent';
    c.style.textShadow = `0 0 ${(b * 1.6).toFixed(1)}px var(--ink)`;
  }
  function heroIntro() {
    chars.forEach((c, i) => {
      setBlur(c, 40);
      c.style.transform = 'translateY(30%) scaleY(1.6)';
      setTimeout(() => { setBlur(c, 0); c.style.transform = ''; }, 80 + i * 45);
    });
    setTimeout(() => heroOn = true, 900);
  }
  let autoT = 0;
  function heroLoop() {
    requestAnimationFrame(heroLoop);
    if (!heroOn || reduced) return;
    const r = hero.getBoundingClientRect();
    if (r.bottom < 0) return;
    let fx = mouse.x, fy = mouse.y;
    if (!finePointer || !mouse.active) {
      autoT += .012;
      fx = innerWidth * (.5 + .42 * Math.sin(autoT));
      fy = r.top + r.height * (.45 + .12 * Math.sin(autoT * 1.7));
    }
    const scrollBlur = clamp(-r.top / r.height, 0, 1) * 18;
    const reach = Math.max(innerWidth * .28, 220);
    for (const c of chars) {
      const b = c.getBoundingClientRect();
      const d = Math.hypot(b.left + b.width / 2 - fx, b.top + b.height / 2 - fy);
      const k = clamp(d / reach, 0, 1);
      const blur = k * k * 22 + scrollBlur;
      setBlur(c, blur);
      c.style.transform = `scaleY(${(1 + k * .18).toFixed(3)})`;
    }
  }
  heroLoop();

  /* ---------------- HALFTONE LENS ---------------- */
  if ($('#halftone')) {
  const cv = $('#halftone'), ctx = cv.getContext('2d');
  const himg = new Image();
  himg.src = SHOW_MUSIC ? 'assets/img/music/music-06.jpg' : 'assets/img/commercial/commercial-05.jpg';
  let dots = [], W = 0, H = 0, dpr = 1, cover = null, lensX = -999, lensY = -999, lensR = 0, lensVis = false;
  const lensSec = $('.lens');
  const touch = { x: 0, y: 0, t: -1e9 };
  const onTouch = e => { const p = e.touches[0]; if (p) { touch.x = p.clientX; touch.y = p.clientY - 90; touch.t = performance.now(); } };
  lensSec.addEventListener('touchstart', onTouch, { passive: true });
  lensSec.addEventListener('touchmove', onTouch, { passive: true });
  if (!finePointer) $('.lens-copy p').textContent = 'Dotknij zdjęcia — soczewka pójdzie za palcem.';
  function buildHalftone() {
    if (!himg.complete || !himg.naturalWidth) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr;
    const s = Math.max(W / himg.naturalWidth, H / himg.naturalHeight);
    const iw = himg.naturalWidth * s, ih = himg.naturalHeight * s;
    cover = { x: (W - iw) / 2, y: (H - ih) / 2, w: iw, h: ih };
    const step = W < 700 ? 9 : 12;
    const cols = Math.ceil(W / step), rows = Math.ceil(H / step);
    const off = document.createElement('canvas');
    off.width = cols; off.height = rows;
    const o = off.getContext('2d');
    o.drawImage(himg, cover.x / step, cover.y / step, iw / step, ih / step);
    const data = o.getImageData(0, 0, cols, rows).data;
    dots = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const L = (data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11) / 255;
      dots.push(x * step + step / 2 + (y % 2 ? step / 2 : 0), y * step + step / 2, (step / 2) * (0.18 + 0.82 * Math.pow(1 - L, 1.1)));
    }
    lensR = Math.max(110, Math.min(W, H) * .2);
  }
  himg.onload = buildHalftone;
  addEventListener('resize', buildHalftone);
  let lt = 0;
  function drawHalftone() {
    requestAnimationFrame(drawHalftone);
    const r = cv.getBoundingClientRect();
    if (!dots.length || Math.abs(r.width - W) > 1) { if (r.width) buildHalftone(); if (!dots.length) return; }
    if (r.bottom < 0 || r.top > innerHeight) return;
    let tx, ty;
    const inside = mouse.active && finePointer && mouse.y > r.top && mouse.y < r.bottom;
    const touching = performance.now() - touch.t < 1800;
    if (inside) { tx = mouse.x - r.left; ty = mouse.y - r.top; }
    else if (touching) { tx = touch.x - r.left; ty = touch.y - r.top; lt = Math.asin(clamp((tx / W - .5) / .3, -1, 1)); }
    else { lt += .008; tx = W * (.5 + .3 * Math.sin(lt)); ty = H * (.45 + .25 * Math.sin(lt * 1.3)); }
    lensX = lensX < -900 ? tx : lerp(lensX, tx, .14);
    lensY = lensY < -900 ? ty : lerp(lensY, ty, .14);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ff2a12'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0b0b0b';
    ctx.beginPath();
    const R2 = (lensR * 1.9) ** 2;
    for (let i = 0; i < dots.length; i += 3) {
      const x = dots[i], y = dots[i + 1];
      let rad = dots[i + 2];
      const dd = (x - lensX) ** 2 + (y - lensY) ** 2;
      if (dd < R2) rad *= 1 + (1 - dd / R2) * .9; // magnify near lens
      ctx.moveTo(x + rad, y); ctx.arc(x, y, rad, 0, Math.PI * 2);
    }
    ctx.fill();
    // real image inside lens
    ctx.save();
    ctx.beginPath(); ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2); ctx.clip();
    const z = 1.25; // slight zoom
    ctx.drawImage(himg, lensX - (lensX - cover.x) * z, lensY - (lensY - cover.y) * z, cover.w * z, cover.h * z);
    ctx.restore();
    ctx.strokeStyle = '#ff2a12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lensX - 10, lensY); ctx.lineTo(lensX + 10, lensY);
    ctx.moveTo(lensX, lensY - 10); ctx.lineTo(lensX, lensY + 10); ctx.stroke();
    ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = '#ff2a12';
    if (W > 700) ctx.fillText(`X ${Math.round(lensX)}  Y ${Math.round(lensY)}  ×1.25`, lensX + lensR * .72, lensY - lensR * .78);
  }
  drawHalftone();
  }

  /* ---------------- PERSPECTIVES ---------------- */
  const persp = $('.persp'), stage = $('.persp-stage'), tabs = $$('.persp-tabs button');
  if (persp) {
  const pVideo = $('.pm-2'), prog = $('.persp-progress i'), af = $('#afPoint'), tc = $('#tc');
  let mode = -1, tcStart = 0;
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    stage.dataset.mode = m;
    tabs.forEach((t, i) => { t.classList.toggle('active', i === m); t.setAttribute('aria-selected', i === m); });
    if (m === 2) { pVideo.preload = 'auto'; pVideo.play().catch(() => {}); tcStart = performance.now(); }
    else pVideo.pause();
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    const top = persp.offsetTop + (persp.offsetHeight - innerHeight) * ((i + .5) / 3);
    scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    setMode(i);
  }));
  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    af.style.left = clamp((e.clientX - r.left) / r.width * 100, 8, 92) + '%';
    af.style.top = clamp((e.clientY - r.top) / r.height * 100, 10, 85) + '%';
  });
  function tcLoop() {
    requestAnimationFrame(tcLoop);
    if (mode !== 2) return;
    const t = (performance.now() - tcStart) / 1000;
    const f = Math.floor((t % 1) * 25), s = Math.floor(t) % 60, m = Math.floor(t / 60) % 60;
    tc.textContent = `00:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
  }
  tcLoop();
  window.__persp = { setMode, prog };
  }

  /* ---------------- 3D SPACE ---------------- */
  const space = $('.space'), world = $('#spaceWorld'), depthEl = $('#spaceDepth');
  if (space) {
  const spacePicks = [
    'music/music-01', 'food/food-02', 'celebrities/celebrities-06', 'product/product-03', 'commercial/commercial-17',
    'commercial/commercial-09', 'music/music-10', 'food/food-06', 'celebrities/celebrities-04', 'product/product-16',
    'food/food-07', 'commercial/commercial-15', 'music/music-12', 'food/food-15', 'product/product-06',
    'celebrities/celebrities-10', 'commercial/commercial-01', 'music/music-17'
  ];
  const DEPTH = 650;
  const spaceFallback = ['food/food-13', 'celebrities/celebrities-17', 'product/product-11', 'product/product-02'];
  const picks = spacePicks.map(p => p.startsWith('music/') && !SHOW_MUSIC ? spaceFallback.shift() : p);
  const planes = picks.map((p, i) => {
    const ph = PHOTOS.find(x => x.src.includes(p + '.')) || PHOTOS[i];
    const fig = document.createElement('figure');
    const landscape = ph.w > ph.h;
    const w = landscape ? 420 : 300, h = w * ph.h / ph.w;
    fig.style.width = w + 'px'; fig.style.height = h + 'px';
    fig.style.marginLeft = -w / 2 + 'px'; fig.style.marginTop = -h / 2 + 'px';
    fig.innerHTML = `<img data-src="${ph.src}" alt="" decoding="async"><figcaption>${CATS[ph.cat]} — ${String(i + 1).padStart(2, '0')}</figcaption>`;
    world.appendChild(fig);
    const side = i % 2 ? 1 : -1;
    return {
      el: fig, w, h, ready: false,
      x: side * (180 + ((i * 137) % 260)),
      y: ((i * 89) % 360) - 180,
      z: -i * DEPTH - 300,
    };
  });
  const totalDepth = planes.length * DEPTH;
  // preload tunnel photos early so they fly in from the distance instead of popping in
  let spaceLoaded = false;
  function loadSpace() {
    if (spaceLoaded) return; spaceLoaded = true;
    planes.forEach(pl => {
      const img = pl.el.querySelector('img');
      img.onload = img.onerror = () => { pl.ready = true; };
      img.src = img.dataset.src;
    });
  }
  if (document.readyState === 'complete') setTimeout(loadSpace, 300);
  else addEventListener('load', () => setTimeout(loadSpace, 300), { once: true });
  let camZ = 0, camTarget = 0, rx = 0, ry = 0;
  function spaceLoop() {
    requestAnimationFrame(spaceLoop);
    const r = space.getBoundingClientRect();
    if (r.top < innerHeight * 4) loadSpace();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
    camTarget = p * totalDepth;
    camZ = lerp(camZ, camTarget, reduced ? 1 : .1);
    const mx = finePointer ? (mouse.x / innerWidth - .5) : 0, my = finePointer ? (mouse.y / innerHeight - .5) : 0;
    rx = lerp(rx, my * -6, .06); ry = lerp(ry, mx * 8, .06);
    // perspective projection computed in JS (works the same in every browser, no CSS 3D flattening)
    const P = 900, ay = ry * Math.PI / 180, ax = rx * Math.PI / 180;
    const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    const sc = innerWidth < 700 ? .55 : 1;
    for (const pl of planes) {
      const z = pl.z + camZ;
      const op = z > 400 ? 0 : z > 150 ? 1 - (z - 150) / 250 : z < -4200 ? 0 : z < -3000 ? 1 - (-3000 - z) / 1200 : 1;
      pl.fade = lerp(pl.fade || 0, pl.ready ? 1 : 0, .08);
      const o = op * pl.fade;
      pl.el.style.opacity = o.toFixed(3);
      pl.el.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
      const X = pl.x * sc, Y = pl.y * sc;
      const x1 = X * cy + z * sy, z1 = -X * sy + z * cy;
      const y2 = Y * cx - z1 * sx, z2 = Y * sx + z1 * cx;
      if (z2 > P - 60) { pl.el.style.visibility = 'hidden'; continue; }
      const s = P / (P - z2);
      pl.el.style.zIndex = String(Math.round(20000 + z2));
      pl.el.style.transform = `translate(${(x1 * s).toFixed(1)}px,${(y2 * s).toFixed(1)}px) scale(${s.toFixed(4)})`;
    }
    depthEl.textContent = 'Z: ' + String(Math.round(camZ)).padStart(5, '0');
  }
  spaceLoop();
  }

  const catKeys = Object.keys(CATS);

  /* ---------------- GALLERY ---------------- */
  const masonry = $('#masonry'), filters = $('#filters');
  let current = 'all', shown = [];
  const fb = (k, label, n) => `<button data-f="${k}">${label}<sup>${n}</sup></button>`;
  filters.innerHTML = fb('all', 'Wszystko', PHOTOS.length) + catKeys.map(k => fb(k, CATS[k], PHOTOS.filter(p => p.cat === k).length)).join('');
  filters.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFilter(b.dataset.f); });
  // Own column layout (flex columns) instead of CSS multi-column:
  // CSS columns made tiles flicker on hover and broke lazy-loading in some browsers.
  let pending = [], revealQueued = false, colCount = 0;
  const isStrip = () => masonry.classList.contains('strip');
  function revealCheck() {
    revealQueued = false;
    const lim = innerHeight * .95, loadLim = innerHeight * 2.2, strip = isStrip();
    pending = pending.filter(el => {
      const b = el.getBoundingClientRect();
      const img = el.firstElementChild;
      if (img.dataset.src && (strip ? b.left < innerWidth * 2.5 : b.top < loadLim)) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
      if (strip || (b.top < lim && b.bottom > -50)) { el.classList.add('in'); if (!img.dataset.src) return false; }
      return true;
    });
  }
  const queueReveal = () => { if (!revealQueued) { revealQueued = true; requestAnimationFrame(revealCheck); } };
  addEventListener('scroll', queueReveal, { passive: true });
  setInterval(() => { if (pending.length) queueReveal(); }, 500); // safety net: never leave tiles unloaded
  function shuffleMix(arr) { // interleave categories for "all"
    const by = catKeys.map(k => arr.filter(p => p.cat === k));
    const out = []; let i = 0;
    while (out.length < arr.length) { by.forEach(b => b[i] && out.push(b[i])); i++; }
    return out;
  }
  const colsFor = w => w >= 1100 ? 4 : w >= 760 ? 3 : 2;
  const tile = (p, i) => `<a class="ph" href="${p.src}" data-i="${i}" data-cursor="POWIĘKSZ"><img data-src="${p.src}" width="${p.w}" height="${p.h}" style="aspect-ratio:${p.w}/${p.h}" alt="${CATS[p.cat]} — fotografia Krystiana Pakieły" decoding="async"><span>${CATS[p.cat]}</span></a>`;
  function render() {
    pending = [];
    if (isStrip()) {
      colCount = 0;
      masonry.innerHTML = shown.map(tile).join('');
    } else {
      colCount = colsFor(masonry.clientWidth || innerWidth);
      const cols = Array.from({ length: colCount }, () => ({ h: 0, html: [] }));
      shown.forEach((p, i) => { // drop each photo into the currently shortest column
        const c = cols.reduce((m, x) => x.h < m.h ? x : m);
        c.html.push(tile(p, i)); c.h += p.h / p.w;
      });
      masonry.innerHTML = cols.map(c => `<div class="mcol">${c.html.join('')}</div>`).join('');
    }
    $$('.ph', masonry).forEach((el, k) => {
      el.style.transitionDelay = (k % 4) * 60 + 'ms';
      if (reduced) el.classList.add('in');
      pending.push(el);
    });
    queueReveal();
  }
  function setFilter(f) {
    current = f;
    $$('button', filters).forEach(b => b.classList.toggle('active', b.dataset.f === f));
    shown = f === 'all' ? shuffleMix(PHOTOS) : PHOTOS.filter(p => p.cat === f);
    render();
  }
  setFilter('all');
  addEventListener('resize', () => { if (!isStrip() && colsFor(masonry.clientWidth || innerWidth) !== colCount) render(); else queueReveal(); });
  $$('.view-toggle button').forEach(b => b.addEventListener('click', () => {
    $$('.view-toggle button').forEach(x => x.classList.toggle('active', x === b));
    masonry.classList.toggle('strip', b.dataset.view === 'strip');
    render();
  }));
  masonry.addEventListener('scroll', queueReveal, { passive: true });

  /* ---------------- LIGHTBOX ---------------- */
  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let lbI = 0, lbList = [];
  function openLb(i) {
    lbI = (i + lbList.length) % lbList.length;
    const p = lbList[lbI];
    lbImg.src = p.src; lbCap.textContent = `${p.cap} — ${lbI + 1} / ${lbList.length}`;
    lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  }
  const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
  masonry.addEventListener('click', e => {
    const a = e.target.closest('.ph'); if (!a) return; e.preventDefault();
    lbList = shown.map(p => ({ src: p.src, cap: CATS[p.cat] })); openLb(+a.dataset.i);
  });
  $('.lb-close', lb).addEventListener('click', closeLb);
  $('.lb-prev', lb).addEventListener('click', () => openLb(lbI - 1));
  $('.lb-next', lb).addEventListener('click', () => openLb(lbI + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  let tsx = 0;
  lb.addEventListener('touchstart', e => tsx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - tsx; if (Math.abs(dx) > 50) openLb(lbI + (dx < 0 ? 1 : -1)); });

  /* ---------------- ARCHIVE (old category grid, collapsed) ---------------- */
  const archBody = $('.archive-body'), archMore = $('#archiveMore');
  if (archMore) {
    archMore.textContent = `Pokaż całe archiwum — ${PHOTOS.length} kadrów ↓`;
    archMore.addEventListener('click', () => { archBody.classList.add('open'); queueReveal(); });
    filters.addEventListener('click', () => { archBody.classList.add('open'); queueReveal(); });
  }

  /* ---------------- PROJECTS ---------------- */
  const PROJ = window.PROJECTS || [];
  const pdir = id => `assets/img/projects/${id}/`;
  const pad2 = n => String(n).padStart(2, '0');
  const pgrid = $('#pgrid'), pj = $('#proj'), pjPhotos = $('#projPhotos');
  let pjI = -1;
  // rows: 7+5, 5+7, then threes; a leftover of 1 or 2 turns the last cards into halves (no orphans)
  const pSize = i => {
    if (i < 4) return '';
    const rest = PROJ.length - 4, mod = rest % 3, halves = mod === 1 ? 4 : mod === 2 ? 2 : 0;
    return i >= PROJ.length - halves ? 's2' : 's3';
  };
  if (pgrid && PROJ.length) {
    pgrid.innerHTML = PROJ.map((p, i) => `
      <a class="pcard pc${i} ${pSize(i)}" href="#projekt-${p.id}" data-i="${i}" data-cursor="OTWÓRZ">
        <div class="pcard-img"><img src="${pdir(p.id)}${p.p[0][0]}.jpg"${p.o ? ` data-pos style="--pos:${p.o}"` : ''} alt="${p.t} — projekt Krystiana Pakieły" loading="lazy" decoding="async"></div>
        <div class="pcard-info"><span class="pnum">${pad2(i + 1)}</span><h3>${p.t}</h3><span class="pcount">${p.p.length} kadrów ↗</span><p>${p.k}${p.y ? ' · ' + p.y : ''}</p></div>
      </a>`).join('');
    pgrid.addEventListener('click', e => { const a = e.target.closest('.pcard'); if (!a) return; e.preventDefault(); openProj(+a.dataset.i); });

    const colsP = () => innerWidth >= 1100 ? 3 : innerWidth >= 640 ? 2 : 1;
    let pjCols = 0;
    function layoutProj() {
      const p = PROJ[pjI], d = pdir(p.id);
      pjCols = colsP();
      const C = Array.from({ length: pjCols }, () => ({ h: 0, html: [] }));
      p.p.forEach(([n, w, h], k) => {
        const c = C.reduce((m, x) => x.h < m.h ? x : m);
        c.html.push(`<a class="pph" href="${d}${n}.jpg" data-k="${k}" data-cursor="POWIĘKSZ"><img src="${d}t/${n}.jpg" srcset="${d}t/${n}.jpg 800w, ${d}${n}.jpg 1800w" sizes="(min-width:1100px) 33vw, (min-width:640px) 50vw, 100vw" width="${w}" height="${h}" style="aspect-ratio:${w}/${h}" alt="${p.t} — kadr ${k + 1}" loading="lazy" decoding="async"></a>`);
        c.h += h / w;
      });
      pjPhotos.innerHTML = C.map(c => `<div class="pcol">${c.html.join('')}</div>`).join('');
    }
    function openProj(i) {
      pjI = (i + PROJ.length) % PROJ.length;
      const p = PROJ[pjI];
      $('#projCount').textContent = `PROJEKT ${pad2(pjI + 1)} / ${pad2(PROJ.length)}`;
      $('#projKind').textContent = p.k + (p.y ? ' · ' + p.y : '');
      $('#projTitle').textContent = p.t;
      $('#projDesc').textContent = p.d;
      $('#projNextName').textContent = PROJ[(pjI + 1) % PROJ.length].t;
      layoutProj();
      pj.scrollTop = 0;
      pj.classList.add('open'); pj.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('proj-lock');
      history.replaceState(null, '', '#projekt-' + p.id);
    }
    window.closeProj = function closeProj() {
      pj.classList.remove('open'); pj.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('proj-lock');
      history.replaceState(null, '', location.pathname + location.search);
      pjI = -1;
    };
    $('#projClose').addEventListener('click', closeProj);
    $('#projNext').addEventListener('click', () => openProj(pjI + 1));
    pjPhotos.addEventListener('click', e => {
      const a = e.target.closest('.pph'); if (!a) return; e.preventDefault();
      const p = PROJ[pjI];
      lbList = p.p.map(([n]) => ({ src: pdir(p.id) + n + '.jpg', cap: p.t }));
      openLb(+a.dataset.k);
    });
    addEventListener('resize', () => { if (pjI >= 0 && colsP() !== pjCols) layoutProj(); });
    const h0 = location.hash.match(/^#projekt-(.+)$/);
    if (h0) { const k = PROJ.findIndex(p => p.id === h0[1]); if (k >= 0) openProj(k); }
  }

  /* ---------------- VIDEO ---------------- */
  const card = (v, i, prefix) => `
    <article class="vcard" data-video="assets/video/${v.id}.mp4" data-title="${v.t}" data-cursor="PLAY">
      <video src="assets/video/${v.id}.mp4" poster="assets/video/${v.id}.jpg" muted loop playsinline preload="none"></video>
      <span class="vtc">● LIVE</span>
      <div class="vinfo"><h4>${v.t}</h4><p>${v.d}</p></div>
    </article>`;
  $('#railVertical').innerHTML = VIDEOS.vertical.map((v, i) => card(v, i, 'V')).join('');
  $('#gridLandscape').innerHTML = VIDEOS.landscape.map((v, i) => card(v, i, 'H')).join('');
  const feature = $('.reel-feature'); feature.dataset.cursor = 'PLAY';
  const mvSec = $('#wiecej-video'), mvToggle = $('#mvToggle');
  $('#mvCount').textContent = `${VIDEOS.vertical.length + VIDEOS.landscape.length} realizacji`;
  mvToggle.addEventListener('click', () => {
    const open = !mvSec.classList.contains('open');
    mvSec.classList.toggle('open', open); mvToggle.setAttribute('aria-expanded', open);
    if (!open) {
      $$('.vcard', mvSec).forEach(c => { $('video', c).pause(); c.classList.remove('playing'); });
      mvSec.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  });

  const vcards = $$('.vcard');
  const playCard = (c, on) => {
    const v = $('video', c);
    if (on) { v.preload = 'auto'; v.play().then(() => c.classList.add('playing')).catch(() => {}); }
    else { v.pause(); c.classList.remove('playing'); }
  };
  if (finePointer) {
    vcards.forEach(c => {
      c.addEventListener('pointerenter', () => playCard(c, true));
      c.addEventListener('pointerleave', () => playCard(c, false));
    });
  } else {
    const vio = new IntersectionObserver(es => es.forEach(e => playCard(e.target, e.intersectionRatio > .6)), { threshold: [0, .6, 1] });
    vcards.forEach(c => vio.observe(c));
  }
  // featured autoplays muted when in view
  const fv = $('video', feature);
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && !reduced ? fv.play().catch(() => {}) : fv.pause()), { threshold: .35 }).observe(feature);

  // Video player with a playlist: ← / → (buttons, keys, swipe) switch films without closing,
  // and the next film starts by itself when one ends.
  const vm = $('#vmodal'), vmVideo = $('video', vm), vmTitle = $('.vmodal-title', vm), vmCount = $('.vmodal-count', vm);
  let vList = [], vIdx = 0, vListName = '';
  function showVideo(i) {
    vIdx = (i + vList.length) % vList.length;
    const it = vList[vIdx];
    vmVideo.src = it.src; vmVideo.muted = false; vmVideo.currentTime = 0;
    vmTitle.textContent = it.title;
    vmCount.textContent = vList.length > 1 ? `${String(vIdx + 1).padStart(2, '0')} / ${String(vList.length).padStart(2, '0')}` : '';
    vm.classList.toggle('single', vList.length < 2);
    vmVideo.play().catch(() => {});
  }
  function openVideo(list, i, name = '') {
    vcards.forEach(c => playCard(c, false)); fv.pause(); hotPause();
    vList = list; vListName = name;
    vm.classList.add('open'); vm.setAttribute('aria-hidden', 'false');
    showVideo(i);
  }
  function closeVideo() {
    vm.classList.remove('open'); vm.setAttribute('aria-hidden', 'true');
    vmVideo.pause(); vmVideo.removeAttribute('src'); vmVideo.load();
    if (vListName === 'hot' && vIdx !== hot) hotSet(vIdx); else hotPlayActive(); // keep the carousel on the last watched film
  }
  const listOf = cards => cards.map(c => ({ src: c.dataset.video, title: c.dataset.title }));
  const railCards = $$('.vcard', $('#railVertical')), gridCards = $$('.vcard', $('#gridLandscape'));
  railCards.forEach((c, i) => c.addEventListener('click', () => openVideo(listOf(railCards), i, 'rail')));
  gridCards.forEach((c, i) => c.addEventListener('click', () => openVideo(listOf(gridCards), i, 'grid')));
  feature.addEventListener('click', () => openVideo(listOf([feature, ...gridCards]), 0, 'grid'));
  vmVideo.addEventListener('ended', () => { if (vList.length > 1) showVideo(vIdx + 1); });
  $('.lb-close', vm).addEventListener('click', closeVideo);
  $('.vm-prev', vm).addEventListener('click', () => showVideo(vIdx - 1));
  $('.vm-next', vm).addEventListener('click', () => showVideo(vIdx + 1));
  vm.addEventListener('click', e => { if (e.target === vm) closeVideo(); });
  let vsx = 0, vsy = 0;
  vm.addEventListener('touchstart', e => { vsx = e.touches[0].clientX; vsy = e.touches[0].clientY; }, { passive: true });
  vm.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - vsx, dy = e.changedTouches[0].clientY - vsy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && vList.length > 1) showVideo(vIdx + (dx < 0 ? 1 : -1));
  });

  /* ---------------- HOT CUTS coverflow ---------------- */
  const HOT = [
    { id: 'low-noise', t: 'Low Noise', d: 'Eksperyment wizualny' },
    { id: 'pawel', t: 'Paweł Deląg × Philips', d: 'Spot produktowy' },
    { id: 'montaz-b23', t: 'Bar / B23', d: 'UGC — Taste Dictator' },
    { id: 'showreel-2025-09', t: 'Showreel 2026', d: 'Najlepsze kadry', p: 'showreel-2026-cover' },
    { id: 'edited-2', t: 'Smolna', d: 'David Löhlein' },
    { id: 'partnerzy-short-plansza', t: 'Kampania Fiskars', d: 'Paweł Deląg' },
  ];
  const hotStage = $('#hotStage'), hotDots = $('#hotDots');
  hotStage.innerHTML = HOT.map((v, i) => `
    <div class="hcard" data-i="${i}" data-cursor="">
      <img src="assets/video/hot/${v.p || v.id}.jpg" alt="" loading="lazy">
      <video data-src="assets/video/hot/${v.id}.mp4" muted playsinline preload="none"></video>
      <span class="hc-num">★ ${String(i + 1).padStart(2, '0')}</span>
      <span class="hc-play">DŹWIĘK</span>
      <i class="hc-prog"></i>
    </div>`).join('');
  hotDots.innerHTML = HOT.map((v, i) => `<button aria-label="${v.t}"></button>`).join('');
  const hcards = $$('.hcard', hotStage), hdots = $$('button', hotDots);
  let hot = 0, hotVisible = false;
  const hv = c => $('video', c);
  function hotPause() { hcards.forEach(c => { hv(c).pause(); c.classList.remove('playing'); }); }
  function hotPlayActive() {
    if (!hotVisible || reduced) return;
    const c = hcards[hot], v = hv(c);
    if (!v.src) v.src = v.dataset.src;
    v.play().then(() => c.classList.add('playing')).catch(() => {});
  }
  function hotSet(i) {
    const n = HOT.length;
    hot = (i + n) % n;
    hotPause();
    const narrow = innerWidth < 760;
    hcards.forEach((c, j) => {
      let o = j - hot;
      if (o > n / 2) o -= n; if (o < -n / 2) o += n;
      const a = Math.abs(o);
      c.classList.toggle('active', o === 0);
      c.style.zIndex = 100 - a;
      c.style.opacity = a > 3 ? 0 : 1;
      c.style.pointerEvents = a > 3 ? 'none' : 'auto';
      c.style.transform = `translateX(calc(-50% + ${o * (narrow ? 62 : 78)}%)) translateZ(${-a * 220}px) rotateY(${o * -32}deg)`;
      c.dataset.cursor = o === 0 ? 'DŹWIĘK' : (o < 0 ? '←' : '→');
    });
    hdots.forEach((d, j) => d.classList.toggle('active', j === hot));
    $('#hotCount').textContent = `${String(hot + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    $('#hotTitle').textContent = HOT[hot].t;
    $('#hotDesc').textContent = HOT[hot].d;
    hotPlayActive();
  }
  hcards.forEach((c, i) => {
    const v = hv(c), bar = $('.hc-prog', c);
    v.addEventListener('timeupdate', () => { if (v.duration) bar.style.width = (v.currentTime / v.duration * 100) + '%'; });
    v.addEventListener('ended', () => hotSet(hot + 1));
    c.addEventListener('click', () => {
      if (hotDrag.moved) return;
      if (i === hot) { hotPause(); openVideo(HOT.map(v => ({ src: `assets/video/hot/${v.id}.mp4`, title: v.t })), i, 'hot'); }
      else hotSet(i);
    });
  });
  hdots.forEach((d, i) => d.addEventListener('click', () => hotSet(i)));
  $('.hot-prev').addEventListener('click', () => hotSet(hot - 1));
  $('.hot-next').addEventListener('click', () => hotSet(hot + 1));
  const hotDrag = { x: 0, on: false, moved: false };
  hotStage.addEventListener('pointerdown', e => { hotDrag.x = e.clientX; hotDrag.on = true; hotDrag.moved = false; });
  addEventListener('pointerup', e => {
    if (!hotDrag.on) return;
    hotDrag.on = false;
    const dx = e.clientX - hotDrag.x;
    if (Math.abs(dx) > 40) { hotDrag.moved = true; hotSet(hot + (dx < 0 ? 1 : -1)); setTimeout(() => hotDrag.moved = false, 50); }
  });
  new IntersectionObserver(es => es.forEach(e => {
    hotVisible = e.isIntersecting;
    hotVisible ? hotPlayActive() : hotPause();
  }), { threshold: .35 }).observe(hotStage);
  addEventListener('resize', () => hotSet(hot));
  hotSet(0);

  addEventListener('keydown', e => {
    const projOpen = pj && pj.classList.contains('open');
    if (projOpen && !lb.classList.contains('open') && e.key === 'Escape') closeProj();
    if (hotVisible && !projOpen && !lb.classList.contains('open') && !vm.classList.contains('open')) {
      if (e.key === 'ArrowRight') hotSet(hot + 1);
      if (e.key === 'ArrowLeft') hotSet(hot - 1);
    }
    if (lb.classList.contains('open')) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowRight') openLb(lbI + 1);
      if (e.key === 'ArrowLeft') openLb(lbI - 1);
    }
    if (vm.classList.contains('open')) {
      if (e.key === 'Escape') closeVideo();
      if (e.key === 'ArrowRight' && vList.length > 1) showVideo(vIdx + 1);
      if (e.key === 'ArrowLeft' && vList.length > 1) showVideo(vIdx - 1);
    }
  });

  /* ---------------- scroll-driven bits ---------------- */
  const navEl = $('.nav'), lightSecs = $$('.hero, .video, .persp, .about');
  function onScroll() {
    const under = lightSecs.find(s => { const b = s.getBoundingClientRect(); return b.top <= 30 && b.bottom > 30; });
    navEl.classList.toggle('dark', !!under);
    navEl.dataset.bg = !under ? 'ink' : under.matches('.hero, .video') ? 'red' : 'paper';
    navEl.classList.toggle('scrolled', scrollY > 40);
    if (persp) {
      const r = persp.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
      window.__persp.prog.style.width = p * 100 + '%';
      if (r.top < innerHeight && r.bottom > 0) window.__persp.setMode(Math.min(2, Math.floor(p * 3)));
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- FAQ ---------------- */
  $$('#faq li').forEach(li => $('button', li).addEventListener('click', () => li.classList.toggle('open')));

  /* ---------------- clock ---------------- */
  const clock = $('#clock');
  const tickClock = () => clock.textContent = 'WARSZAWA ' + new Date().toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' });
  tickClock(); setInterval(tickClock, 15000);
})();
