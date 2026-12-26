// Loaded only on first use. Keep links usable with the browser's normal tab and history controls.
const entries = [
  ['The Poet’s Calendar', 'Flagship · Poetry studio', 'poets-calendar', 'projects/poetry-calendar-small.webp', 'react firebase workbox poetry vision tpc writing app private poem vault library collections drafts editor backup restore share image export cloud sync'],
  ['Deepbolt', 'Engineering game', 'deepbolt', 'projects/deepbolt.webp', 'canvas js javascript pixel art engineering quiz corebreaker six worlds adaptive practice lab crew multiplayer survival exam challenge blitz spaced recall Chalanya Ranaweera'],
  ['Cozy Dots', 'Ambient clock', 'cozy-dots', 'projects/dots-small.webp', 'canvas js javascript dot matrix wallpaper'],
  ['MonoLyft', 'Mechanical engineering', '/pro/monolyft/', '/pro/monolyft/assets/chair.webp', 'chair spring cad prototype'],
  ['SemMap', 'Flagship · Semester app', 'semmap', 'projects/semmap-home.webp', 'react vite firebase capacitor timetable calendar android ios pwa widgets labs exams assignments planner encryption student university semapp'],
  ['Illuminating the Margins', 'Solar engineering', '/engineering/illuminating-margins.html', '', 'sustainability energy lighting'],
  ['BitPaint', 'Pixel art', 'bitpaint', 'projects/bitpaint.webp', 'canvas js javascript paint drawing'],
  ['CozyClock V02', 'Clock', 'cozyclock-v2', 'pro2-small.webp', 'css html javascript js timer'],
  ['Scrapbook Cutout Shop', 'Typography', 'scrapbook', 'projects/scrap.webp', 'canvas js javascript png export scrapcut Chalanya Ranaweera'],
  ['Cutout Word Randomizer', 'Typography', 'cutout-randomizer', 'projects/cutout.webp', 'canvas js javascript ransomizer ranzomizer Chalanya Ranaweera'],
  ['Study Timer', 'Reading tool', 'study-timer', 'pro3.png', 'js javascript countdown'],
  ['Page Goal Timer', 'Reading tool', 'page-goal', 'pro6.png', 'css js javascript countdown'],
  ['CalendarClock', 'Clock', 'calendarclock', 'pro4-small.webp', 'google calendar html javascript js'],
  ['CozyClock V01', 'Clock', 'cozyclock-v1', 'pro5.png', 'css javascript js timer'],
  ['Countries Explorer', 'Geography', 'countries', 'pro7.png', 'next.js react rest api'],
  ['Spicetify Bloom', 'Creator · 680 GitHub stars', 'bloom', 'projects/bloom-small.webp', 'spotify css theme fluent design javascript developer github 680 stars open source lyrics'],
  ['Fractal.X', 'Open source', 'fractalx', 'projects/fractalx.webp', 'fractalx.org design visual identity motion interface film']
];

// Projects added in projects.js come first.
await import('./projects.js').catch(() => {});
await import('./project-cards.js');
entries.unshift(...window.portfolio.map(p => [p.title,p.type,p.href,p.image,[p.category,p.summary,p.keywords,p.concept?.name,...p.tools].join(' ')]));

const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
export function createFinder(animate) {
  const dialog = document.createElement('dialog');
  dialog.className = 'finder';
  dialog.setAttribute('aria-label', 'Find a project');
  dialog.innerHTML = `
    <div class="finder-bar">
      <input type="search" aria-label="Search by project or technology" placeholder="Search projects or tools…" autocomplete="off" autofocus>
      <button type="button" aria-label="Close search">Close ×</button>
    </div>
    <div class="finder-body">
      <nav aria-label="Matching projects"></nav>
      <div class="finder-art" aria-hidden="true">
        <img alt=""><span>☼</span><small></small>
      </div>
    </div>
    <div class="finder-info">
      <span role="status"></span>
      <a href="/work.html">Software archive ↗</a>
    </div>`;
  document.body.append(dialog);
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('nav');
  const art = dialog.querySelector('.finder-art');
  const image = art.querySelector('img');
  const count = dialog.querySelector('[role=status]');
  const empty = document.createElement('p');
  empty.textContent = 'No matches. Try “clock”, “React” or “engineering”.';
  let current;
  function highlight(link) {
    if (current === link) return;
    current?.removeAttribute('data-active');
    current = link;
    art.hidden = !link;
    if (!link) return;
    link.setAttribute('data-active', '');
    if (!art.offsetWidth) return;
    const [,category,,src] = entries[Number(link.dataset.index)];
    art.querySelector('small').textContent = category;
    image.hidden = !src;
    art.querySelector('span').hidden = !!src;
    if (src) image.src = /^(\/|https?:)/.test(src) ? src : '/img/' + src;
    animate(art, [{opacity:.5, transform:'translateY(5px)'},{opacity:1, transform:'none'}],220);
  }
  const links = entries.map(([title,category,path,,tags],i) => {
    const a = document.createElement('a');
    a.href = path.startsWith('/') ? path : '/projects/' + path + '/';
    a.dataset.index = i;
    a.textContent = title;
    a.dataset.keywords = normalize([title,category,path,tags].join(' '));
    a.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !list.contains(document.activeElement)) highlight(a);
    });
    a.addEventListener('focus', () => highlight(a));
    return a;
  });
  function filter() {
    const words = input.value.trim().split(/\s+/).map(normalize);
    const shown = links.filter(a => words.every(word => a.dataset.keywords.includes(word)));
    list.replaceChildren(...(shown.length ? shown : [empty]));
    list.scrollTop = 0;
    highlight(shown[0]);
    count.textContent = shown.length + (shown.length === 1 ? ' project' : ' projects');
  }
  input.addEventListener('input',filter);
  dialog.addEventListener('keydown',e => {
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      current?.click();
    }
    if (e.target !== input && !list.contains(e.target)) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const next = e.key === 'ArrowDown';
    const target = e.target === input
      ? list.querySelector(next ? 'a:first-child' : 'a:last-child')
      : (next ? e.target.nextElementSibling : e.target.previousElementSibling);
    (target || input).focus();
  });
  dialog.addEventListener('click', e => {
    if (e.target.closest('button,a')) return dialog.close();
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  });
  dialog.addEventListener('close', () => { current?.removeAttribute('data-active'); current = null; });
  return {dialog, open() {
    input.value = '';
    dialog.showModal();
    filter();
    input.focus();
    animate(dialog, [{opacity:.2,transform:'scale(.975) translateY(12px)'},{opacity:1,transform:'none'}],320);
  }};
}
