/* Carol Saba Arquitetura: portas que se abrem, paleta do quadro, WhatsApp */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smoothstep = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const WA = '5511971347020';

  /* ---------- divisão em palavras (leitor de tela lê a frase inteira) ---------- */
  function splitWords(el, seed, spread) {
    const text = el.textContent.trim();
    const r = rng(seed);
    const words = text.split(/\s+/);
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      s.style.setProperty('--th', (i / words.length * spread + r() * .05).toFixed(3));
      if (i) vis.appendChild(document.createTextNode(' '));
      vis.appendChild(s);
    });
    el.append(sr, vis);
    return $$('.w', vis);
  }

  /* ================= HERO: portas que se abrem ================= */
  const hero = $('.hero');
  const stage = $('.stage');
  const leafL = $('.leaf-l'), leafR = $('.leaf-r');
  const vao = $('.vao'), vaoImg = $('.vao-img'), shade = $('.shade'), glow = $('.led-glow'), cue = $('.cue');
  const bands = $$('.band').map((el, i) => {
    $$('.split', el).forEach((s, j) => splitWords(s, 7 + i * 13 + j, el.classList.contains('band-settle') ? .4 : .5));
    return { el, a: +el.dataset.a, b: +el.dataset.b, last: +el.dataset.b >= 1, op: -1, k: -1, off: null };
  });
  const cache = {};
  function put(el, key, prop, val) {
    if (cache[key] === val) return;
    cache[key] = val;
    if (prop === 'transform') el.style.transform = val; else el.style.opacity = val;
  }
  function heroProgress() {
    const r = hero.getBoundingClientRect();
    const range = hero.offsetHeight - innerHeight;
    return range > 0 ? clamp(-r.top / range, 0, 1) : 0;
  }
  function render(p) {
    const w = stage.clientWidth;
    const d = easeIO(clamp((p - .04) / .30, 0, 1));
    put(leafL, 'lL', 'transform', `translate3d(${(-d * 101).toFixed(2)}%,0,0)`);
    put(leafR, 'lR', 'transform', `translate3d(${(d * 101).toFixed(2)}%,0,0)`);
    const sc = 1.16 - .16 * d + .05 * clamp((p - .34) / .66, 0, 1);
    put(vaoImg, 'img', 'transform', `scale(${sc.toFixed(4)})`);
    put(shade, 'sh', 'opacity', (.62 * (1 - d)).toFixed(3));
    put(glow, 'gl', 'opacity', d.toFixed(3));
    const s = easeIO(clamp((p - .70) / .16, 0, 1));
    put(vao, 'vao', 'transform', `translate3d(${(s * .17 * w).toFixed(1)}px,0,0) scale(${(1 - .04 * s).toFixed(4)})`);
    put(cue, 'cue', 'opacity', (1 - clamp(p / .05, 0, 1)).toFixed(3));
    for (const b of bands) {
      const f = Math.min(.06, (b.b - b.a) / 3);
      let op = smoothstep(p, b.a, b.a + f) * (b.last ? 1 : 1 - smoothstep(p, b.b - f, b.b));
      op = Math.round(op * 1000) / 1000;
      const k = Math.round(clamp((p - b.a) / Math.min(.06, (b.b - b.a) * .35), 0, 1) / .008) * .008;
      if (op !== b.op) { b.op = op; b.el.style.opacity = op; }
      if (k !== b.k) { b.k = k; b.el.style.setProperty('--k', k.toFixed(3)); }
      const off = op === 0;
      if (off !== b.off) { b.off = off; b.el.style.visibility = off ? 'hidden' : 'visible'; }
    }
  }

  let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true;
  function tick(now) {
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    shown += (target - shown) * (1 - Math.pow(1 - .14, dt / 16.667));
    if (Math.abs(target - shown) < .0005) { shown = target; rafId = null; lastTick = 0; }
    else rafId = requestAnimationFrame(tick);
    render(shown);
  }
  function onHeroScroll() {
    target = heroProgress();
    if (rafId === null && heroOnScreen) rafId = requestAnimationFrame(tick);
  }
  new IntersectionObserver(es => { heroOnScreen = es[0].isIntersecting; if (heroOnScreen) onHeroScroll(); }).observe(hero);

  /* portões do hero estático: idênticos às media queries do CSS */
  const GATES = [
    '(max-width: 720px)',
    '(orientation: portrait) and (max-width: 1024px)',
    '(orientation: portrait) and (pointer: coarse)',
    '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',
    '(prefers-reduced-motion: reduce)'
  ];
  let scrubOn = false;
  function enableScrub() {
    if (scrubOn) return; scrubOn = true;
    addEventListener('scroll', onHeroScroll, { passive: true });
    for (const k in cache) delete cache[k];
    bands.forEach(b => { b.op = -1; b.k = -1; b.off = null; });
    shown = target = heroProgress();
    render(shown);
    onHeroScroll();
  }
  function disableScrub() {
    if (!scrubOn) return; scrubOn = false;
    removeEventListener('scroll', onHeroScroll);
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  }
  function applyHeroMode() { if (GATES.some(q => matchMedia(q).matches)) disableScrub(); else enableScrub(); }
  const MQLS = GATES.map(q => matchMedia(q));
  MQLS.forEach(m => m.addEventListener('change', applyHeroMode));
  addEventListener('resize', () => { if (scrubOn) { for (const k in cache) delete cache[k]; render(shown); } }, { passive: true });
  applyHeroMode();

  /* ================= página ================= */
  const nav = $('.nav'), waFloat = $('.wa-float');
  const light = $('.light-up');
  const lightWords = light ? splitWords(light, 3, 0) : [];
  let lightOn = -1, lightPinned = false, navSolid = null, floatShown = null;

  function pageScroll() {
    const past = hero.getBoundingClientRect().bottom < 72;
    const solid = past || (!scrubOn && scrollY > 24);
    if (solid !== navSolid) { navSolid = solid; nav.classList.toggle('solid', solid); }
    if (past !== floatShown) { floatShown = past; waFloat.classList.toggle('show', past); }
    if (light && !lightPinned) {
      const r = light.getBoundingClientRect();
      const lp = clamp((innerHeight * .82 - r.top) / (r.height + innerHeight * .25), 0, 1);
      const on = Math.round(lp * lightWords.length * 1.15);
      if (on !== lightOn) {
        lightWords.forEach((w, i) => w.classList.toggle('on', i < on));
        lightOn = on;
      }
    }
  }
  let pageRaf = null;
  addEventListener('scroll', () => { if (pageRaf === null) pageRaf = requestAnimationFrame(() => { pageRaf = null; pageScroll(); }); }, { passive: true });
  pageScroll();

  /* entradas coreografadas */
  const rvSel = '.q-media, .q-copy > *, .pj-head > *, .card, .b-text > *, .bento figure, .dt-head > *, .portas > li, .como-head > *, .passo, .cit-photo, .citacao blockquote, .sobre-photo, .sobre-copy > *, .pg-head > *, .faq details, .ct-copy > *, .form';
  const rvEls = $$(rvSel);
  rvEls.forEach(el => {
    const sib = [...el.parentElement.children].filter(c => c.matches(rvSel));
    el.classList.add('rv');
    el.style.setProperty('--i', Math.min(sib.indexOf(el), 6));
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    io.unobserve(el);
    if (el.classList.contains('rv')) setTimeout(() => el.classList.add('done'), 1700);
  }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
  [...rvEls, ...$$('.led'), $('.passos')].forEach(el => el && io.observe(el));

  /* ================= momento interativo: a paleta do quadro ================= */
  const quadro = $('#quadro'), picker = $('#picker'), qImg = $('#quadroImg');
  const slots = $$('.slot', quadro);
  const NAMES = [['Ocre', 185, 120, 47], ['Caramelo', 176, 118, 68], ['Madeira', 160, 113, 74], ['Freijó', 128, 86, 52], ['Verde musgo', 94, 122, 46], ['Verde folha', 70, 100, 50], ['Verde', 46, 88, 67], ['Petróleo', 30, 74, 69], ['Areia', 207, 200, 188], ['Off-white', 232, 226, 214], ['Branco', 246, 244, 239], ['Grafite', 62, 62, 60], ['Terracota', 170, 96, 62], ['Café', 70, 48, 34], ['Cinza', 150, 148, 142]];
  const PRESETS = [[.17, .30, '#B47630'], [.30, .22, '#1F4A44'], [.28, .40, '#E2D8C4'], [.40, .65, '#5C7A2C'], [.68, .35, '#A2724A'], [.70, .80, '#CFC7BA']];
  const AUTO = [[.17, .30], [.40, .65], [.68, .35], [.28, .40]];
  let ctx = null, tainted = false, filled = 0, busy = 0;
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  function sample(rx, ry) {
    if (!ctx && !tainted) {
      try {
        const c = document.createElement('canvas');
        c.width = qImg.naturalWidth; c.height = qImg.naturalHeight;
        ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(qImg, 0, 0);
        ctx.getImageData(0, 0, 1, 1);
      } catch (e) { tainted = true; ctx = null; }
    }
    if (ctx) {
      const x = clamp(Math.round(rx * qImg.naturalWidth) - 4, 0, qImg.naturalWidth - 9);
      const y = clamp(Math.round(ry * qImg.naturalHeight) - 4, 0, qImg.naturalHeight - 9);
      const d = ctx.getImageData(x, y, 9, 9).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4;
      return hex(r / n, g / n, b / n);
    }
    let best = PRESETS[0], bd = 9;
    for (const p of PRESETS) { const dd = (p[0] - rx) ** 2 + (p[1] - ry) ** 2; if (dd < bd) { bd = dd; best = p; } }
    return best[2];
  }
  function nameOf(h) {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    let best = NAMES[0], bd = Infinity;
    for (const n of NAMES) { const d = (n[1] - r) ** 2 * 2 + (n[2] - g) ** 2 * 4 + (n[3] - b) ** 2 * 3; if (d < bd) { bd = d; best = n; } }
    return best[0];
  }
  function fillSlot(slot, color) {
    slot.classList.add('full');
    $('.chip', slot).style.backgroundColor = color;
    $('.name', slot).textContent = nameOf(color) + ' ' + color;
  }
  function checkDone() {
    if (filled >= slots.length) quadro.classList.add('done');
  }
  function pick(rx, ry) {
    if (filled + busy >= slots.length) return;
    quadro.classList.add('started');
    const color = sample(rx, ry);
    const slot = slots[filled + busy];
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.left = (rx * 100) + '%';
    dot.style.top = (ry * 100) + '%';
    dot.style.backgroundColor = color;
    picker.appendChild(dot);
    if (reduceMQ.matches) { dot.classList.add('pop'); fillSlot(slot, color); filled++; checkDone(); return; }
    busy++;
    requestAnimationFrame(() => dot.classList.add('pop'));
    setTimeout(() => {
      const from = dot.getBoundingClientRect();
      const chip = $('.chip', slot).getBoundingClientRect();
      const clone = document.createElement('span');
      clone.className = 'fly-clone';
      clone.style.left = (from.left + from.width / 2) + 'px';
      clone.style.top = (from.top + from.height / 2) + 'px';
      clone.style.backgroundColor = color;
      document.body.appendChild(clone);
      const dx = chip.left + chip.width / 2 - (from.left + from.width / 2);
      const dy = chip.top + chip.height / 2 - (from.top + from.height / 2);
      requestAnimationFrame(() => requestAnimationFrame(() => { clone.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${(chip.width / 30).toFixed(2)})`; }));
      let ended = false;
      const end = () => { if (ended) return; ended = true; clone.remove(); fillSlot(slot, color); busy--; filled++; checkDone(); };
      clone.addEventListener('transitionend', end, { once: true });
      setTimeout(end, 1100);
    }, 420);
  }
  picker.addEventListener('click', e => {
    const r = picker.getBoundingClientRect();
    pick(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
  });
  function autoPick(instant) {
    let i = 0;
    const next = () => {
      if (filled + busy >= slots.length) return;
      const pt = AUTO[(filled + busy) % AUTO.length];
      pick(pt[0], pt[1]);
      if (++i < slots.length) instant ? next() : setTimeout(next, 520);
    };
    next();
  }
  $('#autoPick').addEventListener('click', () => autoPick(reduceMQ.matches));
  $('#resetPick').addEventListener('click', () => {
    if (busy) return;
    filled = 0;
    $$('.dot', picker).forEach(d => d.remove());
    slots.forEach((s, i) => { s.classList.remove('full'); $('.chip', s).style.backgroundColor = ''; $('.name', s).textContent = String(i + 1); });
    quadro.classList.remove('done', 'started');
  });

  /* ================= portas dos detalhes ================= */
  $$('.porta').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'))));

  /* ================= faixa de projetos ================= */
  const strip = $('#strip');
  $$('.arrow').forEach(a => a.addEventListener('click', () => {
    const card = $('.card', strip);
    const step = card ? card.getBoundingClientRect().width + 24 : 320;
    strip.scrollBy({ left: step * +a.dataset.dir, behavior: reduceMQ.matches ? 'auto' : 'smooth' });
  }));

  /* ================= formulário: abre o WhatsApp ================= */
  const form = $('#form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), tipo = form.tipo.value, msg = form.msg.value.trim();
    const err = $('.form-error', form);
    if (!nome || !msg) {
      err.textContent = !nome ? 'Me conta o seu nome.' : 'Me conta o que você quer transformar.';
      (!nome ? form.nome : form.msg).focus();
      return;
    }
    err.textContent = '';
    const artigo = tipo === 'casa' ? 'uma' : 'um';
    const texto = `Oi, Carol! Meu nome é ${nome}. Tenho ${artigo} ${tipo} e quero: ${msg}`;
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    form.classList.add('sent');
  });

  /* ================= movimento reduzido ao vivo e abas escondidas ================= */
  function pinToFinalStates() {
    lightPinned = true;
    lightWords.forEach(w => w.classList.add('on'));
    $$('.rv, .led, .passos').forEach(el => el && el.classList.add('in', 'done'));
    if (filled + busy < slots.length) autoPick(true);
  }
  function unpinFinalStates() {
    lightPinned = false;
    lightOn = -1;
    pageScroll();
  }
  reduceMQ.addEventListener('change', e => { if (e.matches) pinToFinalStates(); else { unpinFinalStates(); applyHeroMode(); } });
  if (reduceMQ.matches) pinToFinalStates();
  document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));
})();
