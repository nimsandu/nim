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
  if (assets.semAppImage) {
    $$('.phone img').forEach(image => { image.src = assets.semAppImage; image.alt = 'FoE-SemApp application screenshot'; });
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  let paused = reduced.matches;
  const nav = $('.site-nav');
  const menu = $('#mobile-menu');
  const menuButton = $('.menu-toggle');
  const main = $('main');
  const footer = $('.site-footer');
  const toggleMotion = $('#motionToggle');
  const progress = $('.reading-progress');
  const chapter = $('#chapterStatus');
  function setMenu(open, restore = false) {
    menu.hidden = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    main.inert = open;
    footer.inert = open;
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
  let scrollQueued = false;
  function updateScroll() {
    const available = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${available ? scrollY / available : 0})`;
    nav.classList.toggle('scrolled', scrollY > 25);
    journey?.scroll();
    scrollQueued = false;
  }
  addEventListener('scroll', () => {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(updateScroll); }
  }, { passive: true });
  addEventListener('resize', updateScroll);
  updateScroll();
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
    const sectionLinks = $$('.site-nav nav a, .mobile-menu a, .nav-contact');
    const chapters = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting || !chapter) return;
      chapter.textContent = e.target.dataset.chapter;
      if (!journey || !e.target.id) return;
      for (const link of sectionLinks) {
        if (link.hash === '#' + e.target.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }), { rootMargin: '-27% 0px -71% 0px' });
    $$('[data-chapter]').forEach(el => chapters.observe(el));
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
    engineering: { label: 'MATTER / MOTION / CONSTRAINTS', title: 'Understand it.\nThen build it.', copy: 'Mechanical engineering brings the ideas into the physical world: CAD, materials, mechanisms, and prototypes that have to work beyond the screen.', href: '#engineering', link: 'Explore engineering ↗' },
    development: { label: 'LOGIC / SYSTEMS / POSSIBILITY', title: 'Make the complex\nfeel simple.', copy: 'From native Android capabilities and real-time sync to small browser tools. I build systems around the way people actually use them.', href: '/work.html', link: 'Explore software ↗' },
    design: { label: 'IDENTITY / PRINT / MOTION', title: 'Give an idea\na life of its own.', copy: 'Brand identities, publications, digital graphics, and motion. Design is where a system becomes something people recognise and connect with.', href: '#creative', link: 'Explore creative work ↗' }
  };
  $$('[data-discipline]').forEach(button => button.addEventListener('click', () => {
    const d = disciplines[button.dataset.discipline];
    $$('[data-discipline]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    $('#disciplineLabel').textContent = d.label;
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
    $('#filterStatus').textContent = shown.length + ' projects shown';
    updateScroll();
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
    cards.forEach(card => {
      const button = document.createElement('button');
      button.className = 'quick-look';
      button.textContent = 'Preview';
      button.setAttribute('aria-label', 'Preview ' + card.querySelector('h3').textContent.replace('↗','').trim());
      button.setAttribute('aria-haspopup', 'dialog');
      card.querySelector('.index-visual').after(button);
      button.addEventListener('click', () => openGallery(card, cards.filter(c => !c.hidden)));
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
  const sculpture = $('#sculpture'), context = sculpture?.getContext('2d');
  const stars = $('#starfield'), sky = stars?.getContext('2d');
  const levels = [
    { name: 'Eco', count: 1296, fps: 24, dpr: 1 },
    { name: 'Balanced', count: 2688, fps: 40, dpr: 1.4 },
    { name: 'Fluid', count: 4608, fps: 60, dpr: 1.8 }
  ];
  const quality = document.createElement('select');
  quality.setAttribute('aria-label', 'Animation quality');
  quality.className = 'quality';
  quality.add(new Option('Auto','auto'));
  levels.forEach((level,i) => quality.add(new Option(level.name, i)));
  toggleMotion.before(quality);
  const connection = navigator.connection;
  const cores = navigator.hardwareConcurrency || 6, ram = navigator.deviceMemory || 8;
  const ceiling = () => connection?.saveData || ram <= 2 || cores <= 2 ? 0 : 2;
  const initialTier = () => Math.min(ceiling(), cores <= 4 || ram <= 4 || !fine.matches ? 1 : 2);
  let manualPause = false;
  try {
    const saved = localStorage.getItem('mission-quality');
    if (['0','1','2'].includes(saved)) quality.value = saved;
    manualPause = sessionStorage.getItem('mission-paused') === 'true';
  } catch {}
  let tier, width, height, visible = Boolean(context) && !('IntersectionObserver' in window), raf = 0, last = 0, due = 0;
  let elapsed = 0, blend = 1, current = 'engineering', pulse = 1;
  let rx = .55, ry = .12, targetX = rx, targetY = ry;
  let pointerId = null, lastX, lastY, travel, cursorX = 0, cursorY = 0, hover = 0, inside = false;
  const ink = () => root.dataset.theme === 'light' ? '#23272b' : '#edeff0';

  // The sparse background needs one paint per resize or theme, not a full-screen canvas every frame.
  function paintSky() {
    if (!sky) return;
    stars.width = innerWidth;
    stars.height = innerHeight;
    sky.fillStyle = ink();
    let seed = 42;
    function random() { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < Math.min(180, innerWidth / 8); i++) {
      const size = random() > .7 ? 1.5 : 1;
      sky.globalAlpha = .12 + random() * .36;
      sky.fillRect(random() * stars.width, random() * stars.height, size, size);
    }
  }
  function resize() {
    // Window and element observers often report the same change in one frame.
    if (stars.width !== innerWidth || stars.height !== innerHeight) paintSky();
    if (!context) return;
    measureLinks();
    width = sculpture.clientWidth; height = sculpture.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, levels[tier].dpr);
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (sculpture.width !== w) sculpture.width = w;
    if (sculpture.height !== h) sculpture.height = h;
    context.setTransform(dpr,0,0,dpr,0,0);
    drawSculpture();
  }
  // Measure consecutive rendering windows. Recovery needs more evidence than a downgrade.
  let frames = 0, slow = 0, cost = 0, good = 0, bad = 0;
  function resetStats() { frames = slow = cost = good = bad = 0; }
  function applyTier(value) {
    tier = value;
    root.dataset.quality = levels[tier].name.toLowerCase();
    quality.options[0].textContent = 'Auto · ' + levels[tier].name;
    resetStats();
    due = last = 0;
    resize();
    journey?.mode(tier,paused);
  }
  function sample(delta, work, budget = 1000 / levels[tier].fps) {
    if (quality.value !== 'auto' || !delta) return;

    if (delta > budget * 1.55) slow++;
    cost += work/budget;
    if (++frames < 2000/budget) return;
    const strained = slow > frames * .18 || cost / frames > .62;
    const spare = slow < frames * .04 && cost / frames < .26;
    bad = strained ? bad + 1 : 0;
    good = spare ? good + 1 : 0;
    frames = slow = cost = 0;
    if (bad >= 2 && tier > 0) applyTier(tier - 1);
    else if (good >= 5 && tier < ceiling()) applyTier(tier + 1);
  }
  function chooseQuality() { applyTier(quality.value === 'auto' ? initialTier() : Number(quality.value)); }
  quality.onchange = () => {
    try { localStorage.setItem('mission-quality', quality.value); } catch {}
    chooseQuality();
  };
  connection?.addEventListener('change', () => { if (quality.value === 'auto') chooseQuality(); });

  // Precompute the three surfaces only on the landing page. The coprime stride
  // distributes every quality level across the whole mesh, including all six faces.
  const points = [], tau = Math.PI * 2;
  function activeCount() {
    return Math.round(levels[tier].count * (width < 460 ? .72 : 1));
  }
  function buildMesh() {
    for (let i = points.length; i < activeCount(); i++) {
      const index = (i * 1789) % levels[2].count;
      const a = Math.floor(index / 32) * tau / 144, b = (index % 32) * tau / 32;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const gear = .865 + .13 * Math.tanh(Math.cos(a * 12) * 3) + .23 * cb;
      const ribbon = .79 + .26 * Math.cos(a * 3) + .145 * cb;
      const face = index % 6, offset = Math.floor(index / 6);
      const u = (offset % 32) / 31 * 2 - 1, v = Math.floor(offset / 32) / 23 * 2 - 1;
      const cube = [[1,u,v],[-1,u,v],[v,1,u],[v,-1,u],[u,v,1],[u,v,-1]][face];
      const engineering = [gear * ca, gear * sa, .22 * sb];
      points.push({
        engineering, development: cube.map(n => n * .74),
        design: [ribbon * ca, ribbon * sa, .52 * Math.sin(3*a) + .145 * sb],
        start: engineering.slice(), pos: engineering.slice(), phase: a*3 + b,
        lum: .58 + .4 * Math.sin(a + b), size: .82 + .27 * cb, delay: .085 * (1 + ca),
        order: (i * .618034) % 1, x: 0, y: 0, dot: 0, alpha: 0, leave: 0
      });
    }
  }

  const links = $$('.scene-project');
  const anchors = [[-.68,-.08,0],[.61,.42,.12]];
  let endpoints;
  function measureLinks() {
    endpoints = links.map((link,i) => [link.offsetLeft + (i ? 0 : link.offsetWidth), link.offsetTop + link.offsetHeight/2]);
  }
  // Project every point, and paint those still in the gear unless only positions are needed.
  function drawSculpture(paint = true) {
    if (!context || !width || (paint && !visible)) return;
    if (points.length < activeCount()) buildMesh();
    const c = context, color = ink();
    const pour = journey?.pour || 0, pouring = journey?.pouring;
    if (paint) c.clearRect(0,0,width,height);
    // Every point has left by now. Their last positions stay valid for the ones still falling.
    if (paint && pouring && pour > .345 && points[0].dot) return;
    const scale = Math.min(width / 3.85, height / 3.95);
    const cx = width * .52, cy = height * .45;
    const spread = journey?.dissolve || 0;
    const ax = Math.cos(rx + spread), bx = Math.sin(rx + spread);
    const ay = Math.cos(ry + spread*2), by = Math.sin(ry + spread*2);
    const lift = Math.sin(blend * Math.PI), strength = Math.sin(pulse * Math.PI);
    c.fillStyle = c.strokeStyle = color;
    // Same-colour dots composite in any order. Reuse positions and avoid sorting or allocating per frame.
    const count = activeCount();
    const dot = (width < 460 ? 1.65 : 2.12) * (tier === 0 ? 1.3 : tier === 1 ? 1.12 : 1);
    const reach = Math.min(90, width * .21);
    for (let i = 0; i < count; i++) {
      const p = points[i], dest = p[current], pos = p.pos;
      const t = Math.max(0, Math.min(1, (blend - p.delay) / .83));
      const f = t*t*(3-2*t);
      for (let j=0; j<3; j++) pos[j] = p.start[j] + (dest[j]-p.start[j])*f;
      const wave = 1 + .018 * Math.sin(p.phase + elapsed) + lift * .24 * Math.cos(p.phase)
        + strength * (.1 + .14 * Math.sin(p.phase - pulse * 9));
      const x = pos[0] * wave, y = pos[1] * wave, z = pos[2] * wave;
      const dy = y*ax - z*bx, dz = y*bx + z*ax, depth = dz*ay - x*by;
      const k = 4.4 / (4.4 + depth);
      let sx = cx + (x*ay + dz*by) * k * scale, sy = cy + dy * k * scale;
      if (hover > .01) {
        const dx = sx-cursorX, dy = sy-cursorY;
        const falloff = Math.max(0, 1 - (dx*dx+dy*dy)/(reach*reach));
        const force = falloff * falloff * hover * .86;
        sx += dx * force; sy += dy * force;
      }
      p.alpha = Math.min(.97, (.8 - depth*.27) * p.lum);
      if (spread && !pouring) {
        const disperse = spread*spread*scale;
        sx += Math.cos(p.phase)*disperse*1.4;
        sy += Math.sin(p.phase*2.3)*disperse + spread*scale*.4;
      }
      const size = p.size * dot * k;
      p.x = sx; p.y = sy; p.dot = size;
      // The lowest points let go first. Height does not change as the gear spins.
      p.leave = .22 * Math.max(0, Math.min(1, .5 - pos[1] * .45)) + .12 * p.order;
      if (!paint || (pouring && pour > p.leave)) continue;
      c.globalAlpha = p.alpha;
      c.fillRect(sx-size/2,sy-size/2,size,size);
    }
    if (!paint) return;
    const hold = pouring ? Math.max(0, 1 - pour / .3) : 1;
    c.lineWidth = .8;
    for (let ring = 0; ring < 2; ring++) {
      const r = scale * (1.5 + ring*.13), angle = (ring ? -.36 : .24) + Math.sin(elapsed*.15)*.1;
      c.save();
      c.translate(cx, cy); c.rotate(angle);
      c.globalAlpha = (ring ? .095 : .17) * hold;
      c.beginPath(); c.ellipse(0,0,r,r*(ring ? .32 : .64),0,0,tau); c.stroke();
      const a = elapsed * (ring ? -.36 : .23) + ring*2;
      c.globalAlpha = .85 * hold;
      c.fillRect(r*Math.cos(a)-1.6,r*(ring ? .32 : .64)*Math.sin(a)-1.6,3.2,3.2);
      c.restore();
    }
    anchors.forEach(([x,y,z],i) => {
      const dz = y*bx + z*ax, k = scale * 4.4 / (4.4 + dz*ay - x*by);
      const sx = cx + (x*ay + dz*by)*k, sy = cy + (y*ax - z*bx)*k;
      const [tx,anchorY] = endpoints[i];
      const ty = anchorY + (i ? 42 : -42)*spread;
      c.globalAlpha = .26 * hold;
      c.beginPath(); c.moveTo(sx,sy); c.lineTo(tx,ty); c.stroke();
      c.globalAlpha = .8 * hold; c.fillRect(sx-1.7,sy-1.7,3.4,3.4);
    });
    c.globalAlpha = 1;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (now + .75 < due) return;
    const interval = 1000 / levels[tier].fps;
    due = !due || now - due >= interval ? now + interval : due + interval;
    const delta = last ? now - last : 0, dt = Math.min(delta, 70) / 1000;
    last = now;
    elapsed += dt;
    blend = Math.min(1, blend + dt / .92);
    pulse = Math.min(1, pulse + dt / .82);
    const catchUp = 1 - Math.exp(-dt * (pointerId === null ? 9 : 19));
    if (pointerId === null) targetY += dt * .125;
    rx += (targetX-rx) * catchUp;
    ry += (targetY-ry) * catchUp;
    hover += ((inside && tier > 0 ? 1 : 0) - hover) * catchUp;
    const started = performance.now();
    drawSculpture();
    sample(delta, performance.now() - started);
  }
  let finder;
  function syncLoop() {
    const blocked = !menu.hidden || gallery.open || !!finder?.dialog.open;
    journey?.block(blocked);
    if (paused || !visible || document.hidden || blocked) {
      cancelAnimationFrame(raf);
      raf = last = due = 0;
      resetStats();
    } else if (!raf) raf = requestAnimationFrame(loop);
  }
  function syncMotion() {
    paused = manualPause || reduced.matches;
    document.body.classList.toggle('motion-paused', paused);
    root.classList.toggle('js-motion', !paused && 'IntersectionObserver' in window);
    toggleMotion.setAttribute('aria-pressed', String(paused));
    toggleMotion.disabled = reduced.matches;
    toggleMotion.textContent = reduced.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion';
    journey?.mode(tier,paused);
    if (paused) {
      delete root.dataset.landingIntro;
      for (const effect of running.values()) effect.cancel();
      blend = pulse = 1;
      hover = 0;
      inside = false;
      pointerId = null;
      drawSculpture();
    }
    syncLoop();
  }
  toggleMotion.onclick = () => {
    manualPause = !manualPause;
    try { sessionStorage.setItem('mission-paused', String(manualPause)); } catch {}
    syncMotion();
  };
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncLoop);
  const overlays = new MutationObserver(syncLoop);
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
  const sceneContent = {
    engineering: { descriptor: 'ENGINEERING / FORM, FORCE & FUNCTION', skills: ['CAD', 'Mechanisms', 'Prototyping'], projects: [
      { title: 'MonoLyft', meta: 'MECHANICAL DESIGN / GRADE A', href: '/pro/monolyft/' },
      { title: 'Illuminating the Margins', meta: 'SUSTAINABILITY / GRADE A+', href: '/engineering/illuminating-margins.html' }
    ] },
    development: { descriptor: 'DEVELOPMENT / STRUCTURE, LOGIC & CONNECTION', skills: ['React / Vite', 'Firebase', 'Web & Android'], projects: [
      { title: 'FoE-SemApp', meta: 'NATIVE AND CROSS-PLATFORM', href: '/projects/semapp/' },
      { title: 'The Poet’s Calendar', meta: 'POETRY STUDIO / REACT', href: '/projects/poets-calendar/' }
    ] },
    design: { descriptor: 'DESIGN / IDENTITY, PRINT & MOTION', skills: ['Brand identity', 'Editorial', 'Video'], projects: [
      { title: 'Fractal.X film', meta: 'VISUAL STORYTELLING', href: '#fractalx-film' },
      { title: 'Visual explorations', meta: 'BRAND / PRINT / DIGITAL', href: '#creative' }
    ] }
  };
  function updateSceneContent(key) {
    const data = sceneContent[key];
    $('#sceneDescriptor').textContent = data.descriptor;
    $('#sceneSkills').replaceChildren(...data.skills.map(text => { const span=document.createElement('span');span.textContent=text;return span; }));
    ['#sceneProjectOne','#sceneProjectTwo'].forEach((selector,index) => {
      const link=$(selector), project=data.projects[index];
      link.href=project.href;
      link.querySelector('.scene-node-meta').textContent=project.meta;
      link.querySelector('strong').replaceChildren(document.createTextNode(project.title+' '),Object.assign(document.createElement('span'),{textContent:'↗'}));
      if(project.href.startsWith('https:')){link.target='_blank';link.rel='noopener';}else{link.removeAttribute('target');link.removeAttribute('rel');}
    });
    $('#shapeStatus').textContent = `${key[0].toUpperCase()+key.slice(1)} selected. Explore ${data.projects.map(p=>p.title).join(' and ')}.`;
  }
  $$('[data-shape]').forEach(button => button.addEventListener('click', () => {
    if (current === button.dataset.shape) { if (!paused) pulse = 0; return; }
    for (const p of points) for (let j = 0; j < 3; j++) p.start[j] = p.pos[j];
    current = button.dataset.shape;
    blend = paused ? 1 : 0;
    $$('[data-shape]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    updateSceneContent(current);
    measureLinks();
    if (!paused) targetY += .45;
    arrive($('.scene-skillset'), 8);
    links.forEach((link, i) => arrive(link, 15, i*55 + 50));
    drawSculpture();
  }));
  if (context) {
    sculpture.addEventListener('pointerdown', e => {
      if (paused || !e.isPrimary || e.button !== 0) return;
      pointerId = e.pointerId;
      travel = 0; lastX = e.clientX; lastY = e.clientY;
      inside = false;
      sculpture.setPointerCapture(pointerId);
    });
    sculpture.addEventListener('pointermove', e => {
      if (paused) return;
      if (pointerId === null) {
        inside = e.pointerType === 'mouse';
        cursorX = e.offsetX; cursorY = e.offsetY;
      } else if (pointerId === e.pointerId) {
        const dx = e.clientX-lastX, dy = e.clientY-lastY;
        travel += Math.abs(dx) + Math.abs(dy);
        targetY += dx*.009;
        targetX += dy*.009;
        lastX = e.clientX; lastY = e.clientY;
      }
    });
    sculpture.addEventListener('pointerleave', () => { inside = false; });
    sculpture.addEventListener('pointerup', e => {
      if (pointerId === e.pointerId && travel < 6 && !paused) pulse = 0;
    });
    sculpture.addEventListener('lostpointercapture', e => {
      if (pointerId === e.pointerId) pointerId = null;
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .14;
      if (visible) drawSculpture();
      syncLoop();
    }, { threshold: [0, .14] }).observe(sculpture);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(resize);
      observer.observe(sculpture);
      links.forEach(link => observer.observe(link));
    }
  }
  document.addEventListener('mission:theme', () => { paintSky(); drawSculpture(); });
  addEventListener('resize', resize);
  chooseQuality();
  if (sculpture && window.createJourney) journey = window.createJourney({ink, reportLoad:sample, gear:context && {
    canvas:sculpture, points, count:activeCount, project:() => drawSculpture(false), get shown() { return visible; }
  }});
  syncMotion();
  updateScroll();
  if (!paused && scrollY < 100 && tier > 0) arrive($('.archive-heading h1'), 16);
})();
