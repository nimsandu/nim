// Optional artwork export. Only the rendered images are needed on the live site.
const { chromium } = require('playwright');
const { readFileSync, mkdirSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const root = resolve(__dirname, '..');

// Use the same imagery, type and color cues as each project. A slash breaks a title.
const cards = [
  ['portfolio', 'Nimsandu/Kottage', 'Design, software & mechanical engineering', 'portrait-1440.webp', '#ff9454'],
  ['work', 'Software &/experiments', 'Project archive', 'projects/poetry-calendar.webp', '#ff9955'],
  ['monolyft', 'MonoLyft', 'Spring-assisted chair', '../pro/monolyft/assets/chair.webp', '#efae69'],
  ['illuminating-margins', 'Illuminating/the Margins', 'Solar street lighting', null, '#ffbd59'],
  ['bitpaint', 'BitPaint', 'Pixel art studio', 'projects/bitpaint.webp', '#f59287'],
  ['bloom', 'Spicetify/Bloom', 'Spotify desktop theme', 'projects/bloom-dark.webp', '#7de3af'],
  ['calendarclock', 'CalendarClock', 'Clock & agenda', 'pro4.png', '#84c6f8'],
  ['countries', 'Countries/Explorer', 'Interactive atlas', 'pro7.png', '#adadff'],
  ['cozy-dots', 'Cozy Dots', 'Ambient wallpaper', 'projects/dots.webp', '#ff90bd'],
  ['cozyclock-v1', 'CozyClock/V01', 'Clock & timer', 'pro5.png', '#a8ccff'],
  ['cozyclock-v2', 'CozyClock/V02', 'Reading timer', 'pro2.png', '#94e8cd'],
  ['cutout-randomizer', 'Cutout Word/Randomizer', 'Experimental typography', 'projects/cutout.webp', '#fbc06b'],
  ['deepbolt', 'Deepbolt', 'Engineering game', 'projects/deepbolt-cover.webp', '#7abffe'],
  ['fractalx', 'Fractal.X', 'Interface design & film', 'projects/fractalx.webp', '#ff8b55'],
  ['page-goal', 'Page Goal/Timer', 'Reading progress', 'pro6.png', '#54e3ec'],
  ['poets-calendar', 'The Poet’s/Calendar', 'Private poetry studio', 'projects/poetry-calendar.webp', '#ff9955'],
  ['scrapbook', 'Scrapbook/Cutout Shop', 'Digital paper collage', 'projects/scrap.webp', '#fa8885'],
  ['semmap', 'SemMap', 'Semester planner', 'projects/semmap-og.jpg', '#e1cdb1'],
  ['study-timer', 'Study Timer', 'Reading tool', 'pro3.png', '#b7a9ff']
];

const style = `
  @font-face { font-family:Syne; src:url(fonts/syne.woff2); }
  @font-face { font-family:Cormorant; src:url(fonts/cormorant.woff2); }
  @font-face { font-family:Cormorant; font-style:italic; src:url(fonts/cormorant-italic.woff2); }
  @font-face { font-family:Mono; src:url(fonts/jetbrains.woff2); }
  body { margin:0; background:#0b0c0e; color:#faf8f5; font:400 25px Syne; }
  article { position:relative; height:630px; overflow:hidden; background:
    radial-gradient(ellipse 57% 96% at 84% 38%,color-mix(in srgb,var(--tone) 22%,transparent),transparent); }
  header,footer,main { position:absolute; left:68px; }
  header { top:51px; display:flex; align-items:center; gap:25px; }
  .logo { font:500 52px/1 Cormorant; letter-spacing:-.105em; }
  b { color:var(--tone); font-weight:inherit; }
  main { top:49%; transform:translateY(-50%); }
  h1 { font:400 106px/.99 Syne; letter-spacing:-.067em; margin:0; width:max-content; white-space:nowrap; }
  em { font:italic 400 1.16em/.92 Cormorant; letter-spacing:-.052em; }
  p { color:var(--tone); font:400 19px Mono; letter-spacing:.06em; text-transform:uppercase; margin:0 0 30px; }
  footer { bottom:56px; font:20px Mono; color:#d1cfce; }
  .screen { position:absolute; width:588px; height:auto; right:-20px; top:50%;
    transform:translateY(-50%) perspective(1300px) rotateY(-13deg) rotateZ(3deg);
    box-shadow:0 32px 80px #000a,0 0 0 1px #ffffff35; border-radius:16px; }
  .work .screen { transform:translateY(-40%) rotate(-5deg); right:-46px; }
  .work .back { position:absolute; width:490px; right:24px; top:68px; transform:rotate(8deg); border-radius:12px; }
  .monolyft .screen { box-shadow:none; width:550px; height:530px; right:60px; object-fit:contain; transform:translateY(-50%); }
  .solar-diagram { position:absolute; width:780px; left:476px; top:58px; color:#ffcf81; }
  .solar-diagram .sun,.solar-diagram .sun-rays { display:none; }
  .solar-diagram .light-beam { opacity:.28; }
  canvas { position:absolute; inset:0; }
  .portfolio { background:#04060d; }
  .portfolio .screen { height:100%; width:1010px; right:-177px; object-fit:cover; transform:translateY(-50%);
    mask-image:linear-gradient(90deg,transparent,#000 51%); border-radius:0; box-shadow:none; }
  .portfolio h1 { font-size:137px; }
  .portfolio em { color:#ffbd87; }
  .portfolio main { top:50%; }
  .portfolio p { font:400 27px Syne; color:#f5eeeb; text-transform:none; letter-spacing:-.025em; margin:42px 0 0; }
  .icon { display:grid; place-items:center; aspect-ratio:1; --tone:#ff9254; }
  .icon .logo { font-size:55vw; font-weight:600; margin-right:.1em; }
`;

async function render() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport:{width:1200,height:630} });
    await page.goto(pathToFileURL(resolve(root,'mission.css')).href);
    const layout = async html => {
      await page.setContent('<!doctype html><meta charset="utf-8"><style>'+style+'</style>'+html);
      await page.evaluate(() => document.fonts.ready);
    };
    const logo = '<span class="logo">NK<b>.</b></span>';
    const lamp = readFileSync(resolve(root,'engineering/illuminating-margins.html'),'utf8')
      .match(/<svg class="solar-diagram"[\s\S]*?<\/svg>/)[0];
    mkdirSync(resolve(root,'img/share'), {recursive:true});
    for (const [id, title, caption, image, tone] of cards) {
      const home = id === 'portfolio';
      const [first, second] = title.split('/');
      const name = first + (second ? '<br><em>'+second+'.</em>' : '<b>.</b>');
      const art = image ? '<img class="screen" src="img/'+image+'">' : lamp;
      const back = id === 'work' ? '<img class="back" src="img/projects/dots.webp">' : '';
      await layout(`<article class="${id}" style="--tone:${tone}">
        ${back}${art}<canvas width="1200" height="630"></canvas>
        <header>${logo}${home ? '' : 'Nimsandu Kottage'}</header>
        <main>${home ? '' : '<p>'+caption+'</p>'}<h1>${name}</h1>${home ? '<p>'+caption+'</p>' : ''}</main>
        <footer>nimaat.top</footer></article>`);
      await page.evaluate(({home,tone}) => {
        if ([...document.images].some(img => !img.naturalWidth)) throw Error('Missing artwork');
        const h = document.querySelector('h1');
        let size = parseInt(getComputedStyle(h).fontSize);
        while (h.offsetWidth > (home ? 625 : 505)) h.style.fontSize = --size+'px';
        // One still of the particle current, seeded for repeatable exports.
        const ctx = document.querySelector('canvas').getContext('2d');
        let seed = 19;
        const random = () => (seed = seed*16807 % 2147483647) / 2147483647;
        ctx.fillStyle = tone;
        for (let i=0;i<1400;i++) {
          const u = random(), v = random()-.5;
          const x = 160+u*1100, y = 555+42*Math.sin(8*u+v*2.6)+v*(38+80*u);
          const r = .7+random()**3*2;
          ctx.globalAlpha = Math.sin(u*Math.PI)*random()*.68;
          ctx.fillRect(x,y,r,r);
        }
      }, {home,tone});
      await page.screenshot({path:resolve(root,'img/share/'+id+'.jpg'),quality:91});
    }
    for (const size of [96,180]) {
      await page.setViewportSize({width:size,height:size});
      await layout('<div class="icon">'+logo+'</div>');
      await page.screenshot({path:resolve(root,'img/nk-'+size+'.png')});
    }
  } finally { await browser.close(); }
}
render().catch(error => { console.error(error); process.exitCode = 1; });
