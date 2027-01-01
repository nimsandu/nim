/* Run before styles: choose a theme without a wrong-theme flash. */
(() => {
  'use strict';
  const root = document.documentElement;

  // Set the entrance state before styles can paint the landing page.
  if (root.hasAttribute('data-landing') && (!location.hash || location.hash === '#home')
    && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    let paused = false;
    let savedQuality;
    try {
      paused = sessionStorage.getItem('mission-paused') === 'true';
      savedQuality = localStorage.getItem('mission-quality');
    } catch {}
    if (!paused) {
      const constrained = navigator.connection?.saveData || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
      root.dataset.landingIntro = savedQuality === '0' || (savedQuality !== '1' && savedQuality !== '2' && constrained)
        ? 'gentle' : 'full';
      addEventListener('pagehide', () => { delete root.dataset.landingIntro; }, { once: true });
    }
  }

  // Leave the native image and its alt text in place. The preview is a paint layer.
  document.addEventListener('DOMContentLoaded', () => {
    for (const frame of document.querySelectorAll('.image-reveal')) {
      const image = frame.querySelector('img');
      if (image.complete) {
        frame.dataset.imageState = 'ready';
        continue;
      }

      function showImage(animate) {
        image.removeEventListener('load', reveal);
        image.removeEventListener('error', showFallback);
        frame.dataset.imageState = animate ? 'revealing' : 'ready';
      }

      function reveal() {
        const finish = () => showImage(true);
        if (image.decode) image.decode().then(finish, showFallback);
        else finish();
      }

      function showFallback() {
        showImage(false);
      }

      image.addEventListener('load', reveal, { once: true });
      image.addEventListener('error', showFallback, { once: true });
    }
  });
  root.classList.add('image-reveals');

  function projectIn(url) {
    if (!url) return null;
    const { pathname, searchParams } = new URL(url);
    return pathname.startsWith('/projects/') ? pathname.split('/')[2] : pathname === '/project.html' ? searchParams.get('p') : null;
  }
  // Capture only the selected project. Rapid navigation can skip the transition.
  function prepareShot(event) {
    const transition = event.viewTransition;
    if (!transition) return;
    // Both promises can reject on a superseded navigation. The browser then paints the destination normally.
    transition.ready.catch(() => {});
    transition.updateCallbackDone.catch(() => {});
    if (root.dataset.quality === 'eco' || document.body?.classList.contains('motion-paused')
      || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      transition.skipTransition();
      return;
    }
    const destination = event.activation?.entry?.url || location.href;
    const previous = window.navigation?.activation?.from?.url;
    const slug = [destination, location.href, previous].map(projectIn).find(Boolean);
    if (!slug) return;
    const img = [...document.querySelectorAll('[data-shot]')].find(el => el.dataset.shot === 'shot-' + slug);
    if (!img?.naturalWidth || img.closest('[hidden]') || document.querySelector('dialog[open]')) return;
    img.style.viewTransitionName = img.dataset.shot;
    const releaseShot = () => img.style.removeProperty('view-transition-name');
    transition.finished.then(releaseShot, releaseShot);
  }
  addEventListener('pageswap', prepareShot);
  addEventListener('pagereveal', prepareShot);
  const modes = ['auto', 'light', 'dark'];
  const storageKey = 'mission-theme';
  function resolve(mode, date = new Date()) {
    if (mode === 'light' || mode === 'dark') return mode;
    const hour = Number(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Colombo', hour: '2-digit', hourCycle: 'h23'
    }).format(date));
    return hour >= 6 && hour < 18 ? 'light' : 'dark';
  }
  let mode = 'auto';
  try { const saved = localStorage.getItem(storageKey); if (modes.includes(saved)) mode = saved; } catch {}
  function apply(next = mode, persist = false) {
    mode = modes.includes(next) ? next : 'auto';
    const theme = resolve(mode);
    const changed = root.dataset.theme !== theme;
    root.dataset.theme = theme;
    root.dataset.themeMode = mode;
    root.style.colorScheme = theme;
    const label = `Switch to ${theme === 'light' ? 'dark' : 'light'} theme`;
    document.querySelectorAll('[data-theme-toggle]').forEach(button => { button.title = label; button.setAttribute('aria-label', label); });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f1f1ec' : '#0b0c0e');
    if (persist) { try { localStorage.setItem(storageKey, mode); } catch {} }
    if (changed) document.dispatchEvent(new CustomEvent('mission:theme', { detail: { theme, mode } }));
  }
  // Choosing the theme the clock would pick anyway hands control back to the clock.
  function toggle() {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    apply(next === resolve('auto') ? 'auto' : next, true);
  }
  // This preference is independent of the day/night theme.
  const colorKey = 'mission-prism';
  // Save the choice immediately, but keep the live palette during the return wave.
  let colorTarget = false;
  function applyColor(forceSync = false) {
    if (!forceSync && colorTarget === root.hasAttribute('data-prism')) return;
    root.toggleAttribute('data-prism', colorTarget);
    document.dispatchEvent(new Event('mission:color'));
  }
  function restoreColor() {
    const previous = colorTarget;
    try { colorTarget = localStorage.getItem(colorKey) === 'true'; } catch {}
    // Another tab can switch back on before a local return wave finishes.
    applyColor(previous !== colorTarget);
  }
  function toggleColor(deferOff = false) {
    colorTarget = !colorTarget;
    try { localStorage.setItem(colorKey, String(colorTarget)); } catch {}
    if (colorTarget || !deferOff) applyColor();
    return colorTarget;
  }
  restoreColor();
  addEventListener('pageshow', e => { if (e.persisted) restoreColor(); });
  addEventListener('storage', e => { if (!e.key || e.key === colorKey) restoreColor(); });
  window.MissionTheme = Object.freeze({ resolve, apply, toggleColor, applyColor, get mode() { return mode; } });
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelectorAll('[data-theme-toggle]').forEach(button => button.addEventListener('click', toggle));
  });
  setInterval(() => { if (mode === 'auto') apply(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
})();
