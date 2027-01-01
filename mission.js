/* Mission portfolio: shared behaviour for the home, archive and case studies. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  // Optional user-supplied assets are configured in one small file.
  const assets = window.MISSION_ASSETS || {};
  if (assets.illuminatingReport) {
    const download = $('[data-report-download]');
    if (download) { download.href = assets.illuminatingReport; download.hidden = false; }
    $$('[data-report-pending]').forEach(el => { el.hidden = true; });
  }
  if (assets.illuminatingTeamImage) {
    const placeholder = $('[data-team-placeholder]');
    if (placeholder) { const image = document.createElement('img'); image.src = assets.illuminatingTeamImage; image.alt = 'Illuminating the Margins project team'; image.loading = 'lazy'; placeholder.replaceChildren(image); }
  }
  if (assets.semMapImage) {
    $$('.phone img').forEach(image => { image.src = assets.semMapImage; image.alt = 'SemMap application screenshot'; });
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  let paused = reduced.matches;
  const nav = $('.site-nav');
  const menu = $('#mobile-menu');
  const menuButton = $('.menu-toggle');
  const main = $('main');
  const footer = $('.site-footer');
  const wordmark = document.createElement('button');
  const toggleMotion = $('#motionToggle');
  const progress = $('.reading-progress');
  function setMenu(open, restore = false) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    main.inert = open;
    footer.inert = wordmark.inert = open;
    $('.mission-status').inert = open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('a')?.focus();
    else if (restore) menuButton.focus();
  }
  menuButton.addEventListener('click', () => setMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  matchMedia('(min-width:761px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') setMenu(false, true);
    if (e.key === 'Tab') {
      const first = menuButton, last = menu.querySelector('a:last-child');
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  let journey;
  let scrollQueued = false, available = 0;
  function updateScroll(y = scrollY) {
    progress.style.transform = `scaleX(${available > 0 ? Math.min(1, y / available) : 0})`;
    nav.classList.toggle('scrolled', y > 25);
  }
  // Page height is read when it changes, not on every scroll event.
  function measurePage() {
    available = document.documentElement.scrollHeight - innerHeight;
    updateScroll();
  }
  addEventListener('scroll', () => {
    if (journey) journey.wake();
    else if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(() => { scrollQueued = false; updateScroll(); });
    }
  }, { passive: true });
  addEventListener('resize', measurePage);
  if ('ResizeObserver' in window) new ResizeObserver(measurePage).observe(document.body);
  measurePage();
  // Readable first; motion is a progressive enhancement.
  if ('IntersectionObserver' in window) {
    // Keep the initial viewport readable. Only animate elements arriving from offscreen.
    const reveal = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) {
        e.target.classList.add('offscreen');
        return;
      }
      e.target.classList.add('visible');
      reveal.unobserve(e.target);
    }), { rootMargin:'0px 0px 48px' });
    $$('.reveal').forEach(el => reveal.observe(el));
    const sectionLinks = $$('.site-nav nav a, .mobile-menu a');
    const chapters = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      for (const link of sectionLinks) {
        if (link.hash === '#' + e.target.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }), { rootMargin: '-27% 0px -71% 0px' });
    $$('[data-chapter]').forEach(el => chapters.observe(el));
    // Looping decoration rests while it is out of sight.
    const loops = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('resting', !e.isIntersecting)));
    $$('.solar-visual, .semmap-display, .contact-signal').forEach(el => loops.observe(el));
  }
  function localTime() {
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    $$('[data-local-time]').forEach(el => { el.textContent = `COLOMBO / ${time} SLT`; });
  }
  localTime(); setInterval(localTime, 60000);
  // Limit pointer work to one read/write per frame, even with high-polling mice.
  $$('.spotlight, .tilt-surface').forEach(el => {
    let frame = 0;
    const tilt = el.classList.contains('tilt-surface');
    el.addEventListener('pointermove', event => {
      if (!fine.matches || paused || tier === 0 || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (paused || tier === 0) return;
        const r = el.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top;
        if (tilt) {
          el.style.setProperty('--rx', (.5 - y / r.height) * 7 + 'deg');
          el.style.setProperty('--ry', (x / r.width - .5) * 10 + 'deg');
        } else {
          el.style.setProperty('--mx', x + 'px');
          el.style.setProperty('--my', y + 'px');
        }
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const prop of ['--rx','--ry','--mx','--my']) el.style.removeProperty(prop);
    });
  });
  const ease = 'cubic-bezier(.18,.84,.22,1)';
  // Replace an interrupted animation on the same element instead of queuing it.
  const running = new Map();
  function animate(el, frames, duration = 450, delay = 0) {
    if (paused || !el?.animate) return;
    running.get(el)?.cancel();
    const effect = el.animate(frames, { duration: tier ? duration : 180, easing: ease, delay, fill: 'backwards' });
    running.set(el, effect);
    effect.onfinish = effect.oncancel = () => { if (running.get(el) === effect) running.delete(el); };
  }
  function arrive(el, distance = 12, delay = 0) {
    animate(el, [{ opacity: .14, transform: 'translateY(' + distance + 'px)' }, { opacity: 1, transform: 'none' }], 510, delay);
  }
  // Hands-on engineering previews, also operable by keyboard.
  $$('[data-solar-toggle]').forEach(button => button.addEventListener('click', () => {
    const stage = button.closest('.solar-visual');
    const night = stage.dataset.light !== 'night';
    stage.dataset.light = night ? 'night' : 'day';
    button.setAttribute('aria-pressed', String(night));
    button.textContent = night ? 'Night mode / switch to day ↔' : 'Day mode / switch to night ↔';
  }));
  function drawMiniChair(stage, degrees) {
    const pivot = { x:142, y:169 }, attach = { x:241, y:175 }, base = { x:241, y:255 };
    const angle = degrees * Math.PI / 180, dx = attach.x-pivot.x, dy = attach.y-pivot.y;
    const end = { x:pivot.x+dx*Math.cos(angle)-dy*Math.sin(angle), y:pivot.y+dx*Math.sin(angle)+dy*Math.cos(angle) };
    stage.querySelector('.mini-seat').setAttribute('transform', `rotate(${degrees} ${pivot.x} ${pivot.y})`);
    const vx=end.x-base.x, vy=end.y-base.y, length=Math.hypot(vx,vy), ux=vx/length, uy=vy/length;
    const lead=10, width=8, coils=8, span=length-lead*2;
    let path=`M${base.x} ${base.y} L${base.x+ux*lead} ${base.y+uy*lead}`;
    for(let i=1;i<=coils*2;i++) {
      const distance=lead+span*i/(coils*2+1), side=(i%2?1:-1)*width;
      path+=` L${base.x+ux*distance-uy*side} ${base.y+uy*distance+ux*side}`;
    }
    path+=` L${end.x-ux*lead} ${end.y-uy*lead} L${end.x} ${end.y}`;
    stage.querySelector('.mini-spring').setAttribute('d',path);
  }
  $$('[data-chair-toggle]').forEach(button => {
    const stage=button.closest('.chair-visual'), state={angle:0,frame:0};
    drawMiniChair(stage,0);
    button.addEventListener('click', () => {
      const released=stage.dataset.released!=='true', target=released?-16:0;
      stage.dataset.released=String(released);button.setAttribute('aria-pressed',String(released));
      button.textContent=released?'Compress the spring ↓':'Release the spring ↑';
      cancelAnimationFrame(state.frame);
      if(paused||reduced.matches) {state.angle=target;drawMiniChair(stage,target);return;}
      const from=state.angle,start=performance.now();
      function step(now) {
        const fraction=paused ? 1 : Math.min(1,(now-start)/850),ease=1-Math.pow(1-fraction,3);
        state.angle=from+(target-from)*ease;drawMiniChair(stage,state.angle);
        if(fraction<1)state.frame=requestAnimationFrame(step);else state.frame=0;
      }
      state.frame=requestAnimationFrame(step);
    });
  });
  const disciplines = {
    engineering: { title: 'Understand it.\nThen build it.', copy: 'Mechanical engineering brings the ideas into the physical world: CAD, materials, mechanisms, and prototypes that have to work beyond the screen.', href: '#engineering', link: 'Explore engineering ↗' },
    development: { title: 'Make the complex\nfeel simple.', copy: 'From native Android capabilities and real-time sync to small browser tools. I build systems around the way people actually use them.', href: '/work.html', link: 'Explore software ↗' },
    design: { title: 'Give an idea\na life of its own.', copy: 'Brand identities, publications, digital graphics, and motion. Design is where a system becomes something people recognise and connect with.', href: '#creative', link: 'Explore creative work ↗' }
  };
  $$('[data-discipline]').forEach(button => button.addEventListener('click', () => {
    const d = disciplines[button.dataset.discipline];
    $$('[data-discipline]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    $('#disciplineTitle').textContent = d.title;
    $('#disciplineCopy').textContent = d.copy;
    $('#disciplineLink').href = d.href;
    $('#disciplineLink').textContent = d.link;
    arrive($('.discipline-detail'));
  }));
  const cards = $$('.index-card');
  const filters = $$('.work-filters button');
  function applyFilter(button, initial = false) {
    if (button.getAttribute('aria-pressed') === 'true') return;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    const before = initial ? [] : cards.map(card => card.hidden ? null : card.getBoundingClientRect());
    const shown = cards.filter(card => {
      card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;
      if (!card.hidden && !initial) card.classList.add('visible');
      return !card.hidden;
    });
    const after = initial ? [] : shown.map(card => card.getBoundingClientRect());
    if (!initial) shown.forEach((card, i) => {
      const a = before[cards.indexOf(card)], b = after[i];
      if (b.top > innerHeight || b.bottom < 0) return;
      if (!a || tier === 0) return arrive(card, 16, i * 24);
      animate(card, [{ transform: 'translate(' + (a.left-b.left) + 'px,' + (a.top-b.top) + 'px)' }, { transform: 'none' }]);
    });
    $('#filterStatus').textContent = shown.length + (shown.length === 1 ? ' project shown' : ' projects shown');
    measurePage();
  }
  filters.forEach(button => button.addEventListener('click', () => {
    applyFilter(button);
    const url = new URL(location.href);
    if (button.dataset.filter === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category',button.dataset.filter);
    history.replaceState(history.state,'',url);
  }));
  const category = new URLSearchParams(location.search).get('category');
  const selectedFilter = filters.find(b => b.dataset.filter === category);
  if (selectedFilter) applyFilter(selectedFilter,true);

  // Carry an archive filter back to the index without changing shareable study URLs.
  const archiveLink = $('.study-bar a');
  if (archiveLink && document.referrer) {
    const from = new URL(document.referrer);
    if (from.origin === location.origin && from.pathname === '/work.html') {
      const back = new URL('/work.html', location.origin);
      if (from.searchParams.has('category')) back.searchParams.set('category', from.searchParams.get('category'));
      archiveLink.textContent = '← Project archive';
      back.hash = 'project-index';
      archiveLink.href = back.href;
    }
  }

  // One native dialog for both galleries. Project links still work without JavaScript.
  const gallery = $('#galleryDialog');
  if (cards.length || $('[data-lightbox]')) {
    const image = gallery.querySelector('img'), caption = gallery.querySelector('p');
    const controls = document.createElement('div');
    controls.className = 'gallery-controls';
    controls.innerHTML = '<button aria-label="Previous preview">←</button><span></span><button aria-label="Next preview">→</button><a href="/work.html">Case study →</a>';
    gallery.append(controls);
    const [prev, counter, next, openLink] = controls.children;
    if (!cards.length) openLink.remove();
    caption.setAttribute('aria-live','polite');
    if (cards.length) gallery.setAttribute('aria-label','Software preview');
    const previews = cards.filter(card => card.querySelector('.index-visual img'));
    previews.forEach(card => {
      const button = document.createElement('button');
      button.className = 'quick-look';
      button.textContent = 'Preview';
      button.setAttribute('aria-label', 'Preview ' + card.querySelector('h3').textContent.replace('↗','').trim());
      button.setAttribute('aria-haspopup', 'dialog');
      card.querySelector('.index-visual').after(button);
      button.addEventListener('click', () => openGallery(card, previews.filter(c => !c.hidden)));
    });
    const creative = $$('[data-lightbox]');
    creative.forEach(button => button.addEventListener('click', () => openGallery(button, creative)));
    let group, index, origin, touch;
    function display(direction) {
      index = (index + direction + group.length) % group.length;
      const item = group[index], source = item.querySelector('img');
      image.src = item.dataset.lightbox || source.src;
      image.alt = source.alt;
      caption.textContent = item.dataset.caption || item.querySelector('h3').textContent.replace('↗','').trim();
      counter.textContent = (index+1) + ' / ' + group.length;
      prev.disabled = next.disabled = group.length === 1;
      openLink.hidden = !cards.length;
      if (cards.length) openLink.href = item.querySelector('a').href;
      if (direction) animate(image, [{opacity: .3, transform:'translateX(' + direction*28 + 'px)'}, {opacity:1, transform:'none'}], 330);
    }
    function openGallery(item, items) {
      group = items;
      index = items.indexOf(item);
      origin = item.querySelector('img').getBoundingClientRect();
      display(0);
      gallery.showModal();
      document.body.style.overflow = 'hidden';
      const dest = gallery.getBoundingClientRect();
      const dx = origin.x + origin.width / 2 - dest.x - dest.width / 2;
      const dy = origin.y + origin.height / 2 - dest.y - dest.height / 2;
      animate(gallery, [{opacity:.15,transform:'translate(' + dx + 'px,' + dy + 'px) scale(' + origin.width/dest.width + ')'}, {opacity:1,transform:'none'}], 410);
    }
    if (creative.length === 1) controls.hidden = true;
    prev.onclick = () => display(-1);
    next.onclick = () => display(1);
    gallery.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        display(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    image.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
    image.addEventListener('touchend', e => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX-touch.clientX, dy = e.changedTouches[0].clientY-touch.clientY;
      if (Math.abs(dx) > Math.max(44, Math.abs(dy)*1.5)) display(dx < 0 ? 1 : -1);
      touch = null;
    });
    gallery.querySelector('.dialog-close').onclick = () => gallery.close();
    gallery.addEventListener('click', e => {
      if (e.target !== gallery) return;
      const r = gallery.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) gallery.close();
    });
    gallery.addEventListener('close', () => { document.body.style.overflow = ''; });
  }
  $('[data-copy-email]')?.addEventListener('click', async e => {
    const button = e.currentTarget;
    try { await navigator.clipboard.writeText('hello@nimaat.top'); button.textContent = 'Copied ✓'; $('[data-copy-status]').textContent = 'Email address copied'; }
    catch { button.textContent = 'hello@nimaat.top'; $('[data-copy-status]').textContent = 'Select and copy hello@nimaat.top'; }
  });
  $('#expandOverview')?.addEventListener('click', e => {
    const expanded = $('#overviewFrame').classList.toggle('expanded');
    e.currentTarget.setAttribute('aria-pressed', String(expanded));
    e.currentTarget.textContent = expanded ? 'Collapse view ⤡' : 'Expand view ⤢';
  });
  const root = document.documentElement;
  const stars = $('#starfield'), sky = stars?.getContext('2d');
  const levels = ['Eco', 'Balanced', 'Fluid'];
  const quality = document.createElement('select');
  quality.setAttribute('aria-label', 'Animation quality');
  quality.className = 'quality';
  quality.add(new Option('Auto','auto'));
  levels.forEach((level,i) => quality.add(new Option(level, i)));
  toggleMotion.before(quality);
  const connection = navigator.connection;
  const cores = navigator.hardwareConcurrency || 6, ram = navigator.deviceMemory || 8;
  const ceiling = () => connection?.saveData || ram <= 2 || cores <= 2 ? 0 : 2;
  // Remember what this device managed, so the next page starts there instead of testing again.
  function initialTier() {
    let learned = null;
    try { learned = sessionStorage.getItem('mission-tier'); } catch {}
    return Math.min(ceiling(), learned !== null ? Number(learned) : cores <= 4 || ram <= 4 || !fine.matches ? 1 : 2);
  }
  let manualPause = false;
  try {
    const saved = localStorage.getItem('mission-quality');
    if (['0','1','2'].includes(saved)) quality.value = saved;
    manualPause = sessionStorage.getItem('mission-paused') === 'true';
  } catch {}
  let tier;
  const ink = () => root.dataset.theme === 'light' ? '#23272b' : '#edeff0';

  function spectrum() {
    const style = getComputedStyle(root);
    return ['sun','horizon','ember','dusk','sky'].map(key => style.getPropertyValue('--prism-' + key).trim());
  }

  // The sparse background needs one paint per resize or theme, not a full-screen canvas every frame.
  function paintSky() {
    if (!sky) return;
    stars.width = innerWidth;
    stars.height = innerHeight;
    const colored = root.hasAttribute('data-prism');
    const palette = colored ? spectrum() : [ink()];
    let seed = 42;
    function random() { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < Math.min(180, innerWidth / 8); i++) {
      const size = random() > .7 ? 1.5 : 1;
      sky.fillStyle = palette[i % palette.length];
      sky.globalAlpha = (colored ? .38 : .12) + random() * (colored ? .58 : .36);
      const side = colored ? size * 1.35 : size;
      sky.fillRect(random() * stars.width, random() * stars.height, side, side);
    }
  }
  function applyTier(value) {
    tier = value;
    root.dataset.quality = levels[tier].toLowerCase();
    quality.options[0].textContent = 'Auto · ' + levels[tier];
    frames = slow = 0;
    journey?.mode(tier, paused);
    if (!tier) wave?.finish();
    syncRim();
  }
  // Judge two seconds of frames at a time. Each step down makes the next attempt to step up wait longer.
  let frames = 0, slow = 0, good = 0, bad = 0, patience = 4;
  function sample(delta) {
    if (quality.value !== 'auto' || delta > 400) return;
    if (delta > 25) slow++;
    if (++frames < 120) return;
    const share = slow / frames;
    frames = slow = 0;
    bad = share > .2 ? bad + 1 : 0;
    good = share < .04 ? good + 1 : 0;
    // Auto keeps Eco for data saving and very small devices. Visitors can still choose it.
    const next = bad >= 2 && tier > 1 ? tier - 1 : good >= patience && tier < ceiling() ? tier + 1 : tier;
    if (next === tier) return;
    if (next < tier) patience *= 3;
    good = bad = 0;
    try { sessionStorage.setItem('mission-tier', next); } catch {}
    applyTier(next);
  }
  function chooseQuality() { applyTier(quality.value === 'auto' ? initialTier() : Number(quality.value)); }
  quality.onchange = () => {
    try { localStorage.setItem('mission-quality', quality.value); } catch {}
    chooseQuality();
  };
  connection?.addEventListener('change', () => { if (quality.value === 'auto') chooseQuality(); });

  let finder;
  function syncOverlays() {
    journey?.block(!menu.hidden || gallery.open || !!finder?.dialog.open);
  }
  function syncMotion() {
    paused = manualPause || reduced.matches;
    document.body.classList.toggle('motion-paused', paused);
    root.classList.toggle('js-motion', !paused && 'IntersectionObserver' in window);
    toggleMotion.setAttribute('aria-pressed', String(paused));
    toggleMotion.disabled = reduced.matches;
    toggleMotion.textContent = reduced.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion';
    journey?.mode(tier,paused);
    syncRim();
    if (paused) {
      wave?.finish();
      settleName?.cancel();
      delete root.dataset.landingIntro;
      for (const effect of running.values()) effect.cancel();
    }
  }
  toggleMotion.onclick = () => {
    manualPause = !manualPause;
    try { sessionStorage.setItem('mission-paused', String(manualPause)); } catch {}
    syncMotion();
  };
  reduced.addEventListener('change', syncMotion);
  const overlays = new MutationObserver(syncOverlays);
  overlays.observe(menu, {attributes:true,attributeFilter:['hidden']});
  overlays.observe(gallery, {attributes:true,attributeFilter:['open']});
  const findLink = $('.find-work');
  const shortcut = findLink.querySelector('kbd');
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) shortcut.textContent = 'Ctrl K';
  findLink.setAttribute('aria-haspopup','dialog');
  findLink.setAttribute('aria-keyshortcuts','Control+k Meta+k');
  async function openFinder() {
    if (gallery.open || finder?.dialog.open || findLink.hasAttribute('aria-busy')) return;
    if (!menu.hidden) setMenu(false);
    if (!finder) {
      findLink.setAttribute('aria-busy','true');
      try {
        const module = await import('./finder.js');
        finder = module.createFinder(animate);
        overlays.observe(finder.dialog, {attributes:true,attributeFilter:['open']});
      } catch {
        location.assign(findLink.href);
        return;
      } finally {
        findLink.removeAttribute('aria-busy');
      }
    }
    finder.open();
  }
  findLink.addEventListener('click',e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openFinder();
  });
  document.addEventListener('keydown', e => {
    if ((!e.metaKey && !e.ctrlKey) || e.key.toLowerCase() !== 'k' || e.altKey || gallery.open) return;
    e.preventDefault();
    if (e.repeat) return;
    if (finder?.dialog.open) finder.dialog.close();
    else openFinder();
  });
  // All dimensions in the light field are relative to the 1200-unit wordmark.
  wordmark.type = 'button';
  wordmark.className = 'footer-mark';
  wordmark.setAttribute('aria-label', 'Nimsandu · Color mode');
  wordmark.innerHTML = `
    <svg viewBox="-3 -5 1206 139" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="letter-face"><use href="/img/nimsandu.svg#name"/></clipPath>
        <linearGradient id="spectrum" x2="1" y2=".35" spreadMethod="reflect">
          <stop stop-color="var(--rose)"/><stop offset=".26" stop-color="var(--iris)"/>
          <stop offset=".53" stop-color="var(--blue)"/><stop offset=".72" stop-color="var(--ice)"/>
          <stop offset="1" stop-color="var(--rose)"/>
        </linearGradient>
        <radialGradient id="edge" gradientUnits="userSpaceOnUse" r="168">
          <stop stop-color="white"/><stop offset=".12" stop-color="white" stop-opacity=".68"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="glint" gradientUnits="userSpaceOnUse" r="62">
          <stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
        </radialGradient>
        <mask id="edge-falloff" maskUnits="userSpaceOnUse" x="-48" y="-48" width="1296" height="264">
          <rect x="-48" y="-48" width="1296" height="264" fill="url(#edge)"/>
        </mask>
        <filter id="diffusion" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5.6"/></filter>
        <filter id="letter-mist" x="-4%" y="-28%" width="108%" height="156%" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation="14" result="haze"/>
          <feTurbulence type="fractalNoise" baseFrequency=".021 .032" numOctaves="3" seed="7" result="texture"/>
          <feComposite in="haze" in2="texture" operator="in"/>
        </filter>
      </defs>
      <use class="letter-base" href="/img/nimsandu.svg#name"/>
      <g class="letter-light" fill="none" stroke-linejoin="round">
        <g mask="url(#edge-falloff)" stroke="url(#spectrum)">
          <use href="/img/nimsandu.svg#name" stroke="var(--text)" stroke-width="14" filter="url(#letter-mist)" opacity=".15"/>
          <!-- Diffuse across the edge, with a second, stronger reflection inside the face. -->
          <use href="/img/nimsandu.svg#name" stroke-width="6" filter="url(#diffusion)" opacity=".22"/>
          <g clip-path="url(#letter-face)">
            <use href="/img/nimsandu.svg#name" fill="url(#spectrum)" opacity=".047"/>
            <use href="/img/nimsandu.svg#name" stroke-width="6" filter="url(#diffusion)" opacity=".31"/>
          </g>
          <use href="/img/nimsandu.svg#name" stroke-width=".94"/>
        </g>
        <use href="/img/nimsandu.svg#name" stroke="url(#glint)" stroke-width="1.3"/>
      </g>
    </svg>`;
  footer.before(wordmark);
  // The fine glint catches up first. The diffused light follows a little later.
  const lights = [
    { gradient:wordmark.querySelector('#glint'), x:630, y:60, decay:19 },
    { gradient:wordmark.querySelector('#edge'), x:630, y:60, decay:38 }
  ];
  let frame = 0, previous = 0, pointer, targetX = 630, targetY = 60;
  function focusLight(now) {
    if (pointer) {
      const svg = wordmark.firstElementChild;
      const rect = svg.getBoundingClientRect(), view = svg.viewBox.baseVal;
      targetX = (pointer.clientX - rect.left) * view.width / rect.width + view.x;
      targetY = (pointer.clientY - rect.top) * view.height / rect.height + view.y;
      pointer = null;
    }
    const dt = previous ? now - previous : 16;
    let moving = false;
    lights.forEach(light => {
      const k = paused || !tier ? 1 : 1 - Math.exp(-dt / light.decay);
      light.x += (targetX - light.x) * k;
      light.y += (targetY - light.y) * k;
      light.gradient.setAttribute('cx', light.x.toFixed(2));
      light.gradient.setAttribute('cy', light.y.toFixed(2));
      moving ||= Math.hypot(targetX - light.x, targetY - light.y) > .1;
    });
    previous = moving ? now : 0;
    frame = moving ? requestAnimationFrame(focusLight) : 0;
  }
  function aimLight(event) {
    pointer = event;
    if (!frame) frame = requestAnimationFrame(focusLight);
  }
  wordmark.addEventListener('pointermove', event => {
    if (fine.matches && !paused && tier && event.pointerType !== 'touch') aimLight(event);
  });
  // Four narrow strips share one continuous coordinate around the viewport.
  // Only shade the pixels near the glass, leaving the page center untouched.
  let rim, wave, settleName;
  function createRim() {
    const layer = document.createElement('div');
    layer.className = 'liquid-rim';
    layer.setAttribute('aria-hidden','true');
    const w = innerWidth, h = innerHeight;
    const edges = [s => [s,0], s => [w,s], s => [w-s,h], s => [0,h-s]];
    const sides = Array.from({length:4}, (_,i) => {
      const canvas = document.createElement('canvas');
      layer.append(canvas);
      const length = i % 2 ? h : w;
      canvas.width = Math.ceil(length / (tier === 2 ? 3 : 4));
      canvas.height = 56;
      const context = canvas.getContext('2d');
      if (!context) return null;
      return {length, point:edges[i], context, image:context.createImageData(canvas.width,canvas.height)};
    });
    if (sides.includes(null)) return;
    document.body.append(layer);
    const perimeter = 2 * (w + h);
    const palette = spectrum().map(hex => hex.slice(1).match(/../g).map(v => parseInt(v,16)));
    palette.push(palette[3],palette[2],palette[1],palette[0]);
    const dark = root.dataset.theme === 'dark';
    let frame, last = 0;
    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (!wave && now - last < (tier === 2 ? 22 : 31)) return;
      last = now;
      const time = now * .001;
      let offset = 0;
      for (const {length,point,context,image} of sides) {
        const {width,height,data} = image;
        for (let i = 0; i < width; i++) {
          const s = length * i / width;
          const wet = wave ? wave.coverage(...point(s)) : 1;
          const u = (offset + s) / perimeter;
          const a = u * 2 * Math.PI;
          const tide = Math.sin(3*a - time * .83 + .8 * Math.sin(5*a + time * .62));
          const roll = Math.sin(7*a + time * 1.19 + 1.2*tide);
          const eddy = Math.sin(13*a - time * 1.47 + roll);
          const swell = .5 + .27*tide + .16*roll + .07*eddy;
          const corner = Math.min(1,s/36,(length-s)/36);
          const crest = .4 + 16*swell*swell*corner;
          const echo = .7 + (1 + Math.cos(6*a - time*1.15 + eddy*.38)) * 4.4*corner;
          const hue = (u*16 + 8 + .68*Math.sin(4*a + time*.65) + time*.56) % 8;
          const k = Math.floor(hue), f = hue - k;
          const from = palette[k], to = palette[k+1];
          const r = from[0] + f*(to[0]-from[0]);
          const g = from[1] + f*(to[1]-from[1]);
          const b = from[2] + f*(to[2]-from[2]);
          // Thin caustics cross a much wider, dimmer band of scattered light.
          for (let j = 0, p = 4*i; j < height; j++, p += 4*width) {
            const d = j / (10 + crest*1.36);
            const primary = (j - crest) / (1 + .13*crest);
            const secondary = (j - echo) / 1.7;
            const glint = corner * (.35/(1+primary*primary) + .16/(1+secondary*secondary));
            const bloom = .47/(1+d*d*2.7) + .48/(1+j*j*.11);
            const shine = dark ? glint*.82 : 0;
            data[p] = r + (255-r)*shine;
            data[p+1] = g + (255-g)*shine;
            data[p+2] = b + (255-b)*shine;
            data[p+3] = 255 * wet * (bloom+glint) * (.17+.91*swell) * (1-j/height) * (dark ? 1 : .83);
          }
        }
        context.putImageData(image,0,0);
        offset += length;
      }
    }
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); layer.remove(); };
  }
  function syncRim() {
    rim?.();
    rim = null;
    if (!tier || paused || document.hidden || !root.hasAttribute('data-prism')) return;
    rim = createRim();
  }
  document.addEventListener('visibilitychange', syncRim);
  document.addEventListener('mission:theme', () => { wave?.finish(); syncRim(); });

  // One playhead drives both the soft desaturation mask and the droplets.
  // Turning around halfway preserves the same surface, origin and momentum.
  function ripple(x, y, enabled) {
    const layer = document.createElement('div');
    layer.className = 'color-ripple';
    layer.setAttribute('aria-hidden','true');
    const mask = document.createElement('canvas');
    const veil = mask.getContext('2d');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || !veil) return;
    const width = innerWidth, height = innerHeight;
    const reach = Math.hypot(Math.max(x,width-x), Math.max(y,height-y)) + 90;
    const scale = Math.min(devicePixelRatio, tier === 2 ? 1.5 : 1);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    // Overscan keeps the soft edge from leaking color at viewport boundaries.
    mask.width = Math.ceil((width+128)/4);
    mask.height = Math.ceil((height+128)/4);
    veil.scale(mask.width/(width+128),mask.height/(height+128));
    veil.translate(64,64);
    veil.fillStyle = '#888';
    layer.append(mask,canvas);
    document.body.append(layer);
    const palette = spectrum();
    const count = Math.min(tier === 2 ? 5200 : 3000, Math.round(reach * 4.5));
    const drops = Array.from({length:count}, (_,i) => ({
      angle:i * 2 * Math.PI / count,
      depth:Math.random() ** 2,
      drift:Math.random() - .5,
      size:.65 + Math.random() ** 3 * 1.5
    }));
    let position = enabled ? 0 : 1, speed = 0, direction = enabled ? 1 : -1;
    let last = performance.now(), frame;
    let t, radius, spread;
    function surface(a, depth) {
      const swell = .3 * Math.sin(4*a - 5*t + 2*depth) + .18 * Math.sin(7*a + 6*t + 4*depth);
      const curl = .12 * Math.sin(11*a + 8*depth - 7*t) + .05 * Math.cos(20*a + 8*t);
      return radius + spread * (swell + curl - depth * 1.5);
    }
    function coverage(px,py) {
      const r = surface(Math.atan2(py-y,px-x), 0);
      const distance = r - Math.hypot(px-x,py-y);
      const f = Math.min(1,Math.max(0,(distance+12)/90));
      return f*f*(3-2*f);
    }
    function draw(now) {
      const elapsed = Math.max(0,Math.min(now-last,65));
      last = now;
      speed += (direction-speed) * (1-Math.exp(-elapsed/85));
      position = Math.min(1,Math.max(0,position + speed * elapsed/2050));
      if (elapsed && position === (direction > 0 ? 1 : 0)) return finish();
      t = position * (.58 + .42*position*(3-2*position));
      radius = reach * t;
      spread = Math.min(radius*.33, (reach-radius)*.5, 96);
      const fade = Math.min(1,t*9,(1-t)*5);
      const light = Math.min(1,position*3.4);
      root.style.setProperty('--wash', (light*light*(3-2*light)).toFixed(3));
      veil.clearRect(-64,-64,width+128,height+128);
      veil.beginPath();
      veil.rect(-64,-64,width+128,height+128);
      for (let i=0; i<=160; i++) {
        const a = i*Math.PI/80, r = surface(a,0);
        const px = x+r*Math.cos(a), py = y+r*Math.sin(a);
        if (i) veil.lineTo(px,py); else veil.moveTo(px,py);
      }
      veil.fill('evenodd');
      ctx.clearRect(0,0,width,height);
      for (const {angle, depth, drift, size} of drops) {
        const a = angle + .08 * depth * Math.sin(4 * angle + 5 * t) + drift * .03 * t;
        const r = surface(a,depth) + spread * drift * (.06 + .32 * depth);
        const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
        if (px < 0 || py < 0 || px > width || py > height) continue;
        ctx.fillStyle = palette[Math.floor((.5 + .49 * Math.sin(a * 3 + depth + 2 * t)) * palette.length)];
        ctx.globalAlpha = fade * (.87 - depth * .67) * (.79 + .21 * Math.sin(18 * a - 9 * t));
        ctx.fillRect(px, py, size, size);
      }
      frame = requestAnimationFrame(draw);
    }
    function finish() {
      cancelAnimationFrame(frame);
      layer.remove();
      wave = null;
      window.MissionTheme.applyColor();
      root.style.removeProperty('--wash');
    }
    draw(last);
    return {finish, coverage, reverse() { direction *= -1; }};
  }
  wordmark.addEventListener('click', event => {
    if (event.detail) aimLight(event);
    const animate = tier && !paused && !reduced.matches;
    const enabled = window.MissionTheme.toggleColor(animate);
    wordmark.setAttribute('aria-pressed',String(enabled));
    if (!animate) return;
    if (wave) wave.reverse();
    else {
      const rect = wordmark.firstElementChild.getBoundingClientRect();
      wave = ripple(event.detail ? event.clientX : rect.left + rect.width / 2,
                    event.detail ? event.clientY : rect.top + rect.height / 2, enabled);
      if (!wave) window.MissionTheme.applyColor();
    }
  });
  addEventListener('pagehide', () => wave?.finish());
  addEventListener('resize', () => { wave?.finish(); syncRim(); });
  focusLight(0);
  // Keep the liquid color within the ink. Only animate visible titles.
  const titles = $$('.hero-statement p, .wordmark, .client-sign-in strong, ' +
    '.contact-destinations strong, .creative-meta strong, .scene-project strong');
  // A transformed italic line must never be painted into its parent's text mask.
  // Keep the original text nodes, line breaks and layout of each heading.
  for (const heading of $$('main :is(h1,h2,h3)')) {
    if (!heading.querySelector('em')) {
      titles.push(heading);
      continue;
    }
    for (const run of [heading, ...heading.querySelectorAll('em,span')]) {
      for (const text of [...run.childNodes]) {
        if (text.nodeType !== Node.TEXT_NODE || !text.data.trim()) continue;
        const ink = document.createElement('span');
        text.replaceWith(ink);
        ink.append(text);
        titles.push(ink);
      }
    }
  }
  titles.forEach(el => el.classList.add('prism-ink'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) target.classList.toggle('prism-visible', isIntersecting);
    });
    [...titles, wordmark].forEach(el => observer.observe(el));
  }
  function syncColor() {
    wave?.finish();
    syncRim();
    const enabled = root.hasAttribute('data-prism');
    wordmark.setAttribute('aria-pressed', String(enabled));
    settleName?.cancel();
    if (enabled && tier && !paused) {
      settleName = wordmark.querySelector('.letter-base').animate(
        [{fillOpacity:.35, strokeOpacity:.88}, {fillOpacity:.1, strokeOpacity:.1}],
        {delay:3750, duration:1250, easing:'ease-in-out', fill:'backwards'}
      );
    }
    paintSky();
  }
  document.addEventListener('mission:color', syncColor);
  syncColor();

  document.addEventListener('mission:theme', paintSky);
  addEventListener('resize', () => { if (stars.width !== innerWidth || innerHeight > stars.height) paintSky(); });
  chooseQuality();
  if (window.createJourney && $('#sculpture')) journey = window.createJourney({ ink, reportLoad: sample, onScroll: updateScroll, arrive });
  syncMotion();
  if (!paused && scrollY < 100 && tier > 0) arrive($('.archive-heading h1'), 16);
})();
