# Mission portfolio

A complete redesign of the portfolio around a monochrome mission-through-space aesthetic. The main site, software archive and engineering case studies share navigation, typography, a star field, motion settings and a mission status bar. Day and night palettes now apply across these pages, with the same time-based theme selector on Rates & Policies. It remains a static site, with no build step or runtime dependencies.

![Night discipline map](preview.jpg)

![Daylight discipline map](light-theme.jpg)

![Engineering missions](engineering-preview.jpg)

## Pages

- `/`: portrait-led landing, interactive orbital sculpture, engineering projects, featured software, interactive discipline console, open source, creative gallery and contact.
- `/work.html`: software archive. The Poet’s Calendar and SemMap lead the archive. The final showcase card jumps to the full 15-project index. Filter by Apps (3), Tools (6), Experiments (4) or Open source (2).
- `/engineering/illuminating-margins.html`: a simple case study with the A+ result, project summary, Group 19 credit, report area, and the original interactive overview in an expandable iframe. A separate link opens the overview in a new tab.
- `/pro/monolyft/`: the user's complete case study, reframed in the shared mission shell. Its text, prototype photographs, results and working spring demo are retained. The homepage records its Y1S1 grade A.
- `/pro/asg-sus.html`: the original interactive overview, retained unchanged.

## Add a project

Open `projects.js`, copy the template block, fill it in and set `enabled: true`. Put its screenshot in `img/projects/`. `project-cards.js` then adds the archive card, a filter for any new category, the finder entry, every project count, an optional homepage slide and a case study at `/project.html?p=<title-in-lowercase>`. The homepage reel grows to fit. Projects without a screenshot use their title as the cover. Missing details are reported in the browser console.

Run `node tests/projects.mjs` to check the entries for missing text, images and broken paths.

Projects added through `projects.js` share the archive artwork because the browser creates their pages. For a dedicated link preview, add a static page in `projects/<slug>/`, add its card to `work.html` and list it in `finder.js`, `sitemap.html` and `sitemap.xml`.

## Sharing and search

The homepage, archive and case studies include their canonical links, Open Graph tags, X cards and structured data in the HTML. When adding a study, give it a unique title, description, image URL and image description. Run `python3 tests/portfolio.py` to check the static cards and sitemaps.

The 1200 × 630 JPEGs in `img/share/` and the NK. icons are checked in. To change the artwork, edit `scripts/social-cards.cjs` and run `node scripts/social-cards.cjs` with Playwright and Chromium available. Set `CHROMIUM_PATH` if using a local Chromium binary. The wallpaper at `/dots/` keeps its own icon and preview.

## Color mode

Click the footer name or focus it and press Enter or Space. The site remembers this choice independently of the day and night setting. The particle wave respects reduced motion, pause and Eco mode. The white edge, diffusion and mist share the scale of the wordmark in `img/nimsandu.svg`.

## Project studies

The thirteen software projects and two open-source contributions each have a static page in `projects/<slug>/index.html`. A card leads to its study. The study links to the app and to public source when available. The site needs no build step.

Card images and icons start in grayscale on the home page and in the archive. Color mode restores their original colors. The expanded gallery and the studies display the originals. The `data-shot` value pairs thumbnails with cover images for browsers that support cross-document view transitions. `study.css` styles the pages. `study.js` draws the small canvas demos on input. `stories.js` powers the longer studies for SemMap, The Poet’s Calendar, Deepbolt and both cutout tools. Code examples are simplified explanations.

The Deepbolt and Cozy Dots images show their opening screens. The SemMap screens show a made-up semester and match the ones on semmap.org. BitPaint, Scrapbook and Cutout previews were captured from the corresponding local projects. The Bloom cover comes from [the theme repository](https://github.com/nimsandu/spicetify-bloom). The Latin font files and accompanying OFL licenses are in `fonts/`.

## Asset handoff

Edit `mission-config.js` after adding the assets:

```js
window.MISSION_ASSETS = Object.freeze({
  semMapImage: '/img/semmap-screenshot.png',
  illuminatingReport: '/reports/illuminating-margins.pdf',
  illuminatingTeamImage: '/img/illuminating-team.jpg',
});
```

The example paths above are optional overrides. With null values the site uses the bundled SemMap screen, the Group 19 credit and a pending report notice. Adding an actual report path enables its download link.

## Interaction and accessibility

- On the homepage, `journey.js` and `journey.css` add depth to the portrait and gallery, a particle ocean at `#ocean` and the closing NK. signature. Tap or move the pointer over the ocean to disturb the surface. The canvases stop animating outside the viewport. Eco renders the fields without continuous animation.
- Scrolling out of the hero pours the discipline sculpture's particles down the page into the ocean, and scrolling back up reverses it. Paused motion, reduced motion and very tall windows keep the sculpture and the ocean as separate scenes.
- `scenes.js` holds every particle scene. Positions are calculated in WebGL vertex shaders, so each frame sends only a few numbers. Without WebGL a plain ring replaces the sculpture and the water is left out. `journey.js` runs one animation loop for the page, reads layout only when it changes, and stops when nothing on screen moves.
- At `#showcase`, vertical scrolling moves the chosen projects and the archive link horizontally across a sticky stage. A drag, swipe, arrow key or chapter control also moves between projects. The stage releases after the archive card. Pausing motion, requesting reduced motion or using a short viewport returns the projects to a grid.
- Keep the view transition declaration in each page head before the theme script. This lets the browser opt in before the first paint, even when external styles are still loading.
- The discipline explorer morphs between an engineering gear, a development cube and a design ribbon. Each selection updates relevant skills, two real project links and their connecting lines. It supports drag rotation and click disturbance, with semantic buttons and a live selection announcement.
- The portrait fades horizontally toward the scene on desktop; mobile uses a vertical fade beneath the name. Responsive WebP versions use the original photograph.
- Engineering cards expose day/night solar and spring-release previews through keyboard-operable buttons.
- The discipline console switches between engineering, development and design content.
- Software filters announce their result count. Native dialog semantics provide creative preview focus handling, Escape and focus return.
- Contact supports copying the email address, with a readable fallback if clipboard access fails.
- Motion respects the system preference, can be paused, and keeps that choice for the browser session. Background-tab animation stops; the sculpture skips rendering outside the viewport. Eco, Balanced and Fluid idle at 30, 30 and 60 frames per second, with fewer particles and lower pixel ratios on the lower settings. Scrolling always follows the display. Auto starts from processor, memory, input and data-saving hints, then judges two seconds of frames at a time. It steps down after sustained missed frames, waits longer before each retry, and remembers the result for the session. A manual choice persists locally. The starfield is static, and the sculpture stops while menus and dialogs are open.
- The main content remains readable without JavaScript. Mobile navigation keeps background content inert while open.

## Validation

JavaScript syntax; local routes, assets and cross-page anchors; unique IDs and no nested links. Browser checks cover desktop and 390px embedded mobile layouts, sculpture forms and pause, engineering controls, discipline switching, archive filters (12 total / 4 experiments), creative dialog open/Escape, the embedded overview and expand control, MonoLyft's original spring demo, mobile menu navigation, loaded images and horizontal overflow.

The report PDF and team photo remain optional additions. The academic grades are supplied by the user. The Illuminating summary describes the proposal and avoids presenting estimated benefits in the older interactive map as measured project outcomes.

## Day and night themes

`theme.js` runs before the stylesheet to choose the initial palette without flashing the wrong theme. Auto uses Asia/Colombo time: light from 06:00 inclusive to 18:00 exclusive; dark otherwise. It refreshes once a minute and when the page becomes visible again. Light and Dark override Auto, and the choice persists between pages and visits in local storage. Blocked or invalid storage falls back to Auto. The header button switches between the two themes on every screen size. Picking the theme the clock would show anyway returns to Auto.

The canvas changes its ink for each palette, including when motion is paused. `theme.css` contains the daylight styling, project-map cards, restored Fractal.X feature and refined contact/footer layouts. The original assets remain in the repository alongside optimized previews.

## Restored film and closing chapter

The Fractal.X visual-storytelling video is restored with `img/vid1.webp` and its exact original LinkedIn destination from the initial source. The design scene links directly to the film feature. Contact leads with the client portal at `consumer.nimaat.top`, the way to start a project or sign in as a client. Email (with a copy control and readable fallback), GitHub and LinkedIn follow. Rates and policies live in the portal, and the old `rates.html` is gone.

Additional validation: automatic theme boundaries (05:59/06:00 and 17:59/18:00 Sri Lankan time), midnight, manual overrides, saved preferences, invalid settings and blocked storage; browser theme changes and persistence across pages; all three discipline-to-project mappings; restored film destination equality against the original source; desktop and 390px mobile layouts. Clipboard copying falls back gracefully when the browser denies access.

## Identity and MonoLyft correction

About now comes immediately after the landing section, followed by Engineering and Software. The section numbers, header/mobile navigation and exploration link follow that order. The existing SLIIT and Ananda College crests are restored as monochrome education cards, with responsive layouts and readable backgrounds in either theme.

Light mode applies `grayscale(1) invert(1)` to the original hero image. Dark mode keeps its prior treatment.

The MonoLyft mechanism is corrected to pivot at the outer edge opposite the backrest. The detailed diagram now rotates by −14° around (100, 170), keeping that hinge fixed while the backrest-side edge rises. Its spring attachment follows the rotated seat underside. The homepage preview uses the matching outer-edge pivot and continuously recomputes the spring during its movement. The hinge label, image caption, release description and accessible status are corrected to match. Other case-study content is retained.

Validation: JavaScript syntax; direct execution of the actual detailed-demo script with reduced motion to verify the pivot, backrest rise, connected spring, status and reset; section order, both logo sources and light-only inversion; local links/assets/anchors and IDs; desktop and 390px mobile browser checks.

![Corrected MonoLyft mechanism](monolyft-hinge.jpg)

## Project navigation

Use the magnifier or ⌘ K / Ctrl K on any portfolio page. The finder searches project names, disciplines and technologies. Enter opens the highlighted result. Arrow keys move between links and Escape closes the dialog. The project data and preview images load on demand. Projects in `projects.js` are included automatically.

Archive filters use the `category` query parameter so browser Back and reload preserve the selection. The return link on a study uses a same-origin archive referrer when available. Every software and open-source study includes direct links to `#why`, `#implementation` and `#try`, followed by a preview of the next project.

Run `python3 tests/portfolio.py` to check local references, archive coverage, counts and filters. For a local review, run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root. Check the following in light and dark themes.

- Open the finder, search for “canvas dots”, press Enter and jump to How it works. Change the brightness slider and follow the next project.
- From the archive, select Tools, open a preview and navigate between results. Open a study and return to the filtered archive.
- On the homepage, drag through the five highlights to the archive card. Pause motion and verify the same links remain available as a grid. Resume and navigate by keyboard.
- At narrow widths, open the menu, visit Open source and check the engineering results table with keyboard focus.

![Search by project or technology](project-finder.jpg)

![Final archive card in the pinned showcase](project-showcase.jpg)

![Mobile Deepbolt case study](mobile-study.jpg)

## Featured studies

The Poet’s Calendar opens the homepage software section at `#poets-calendar`. Its launch date, illustration credits and dedication come from the app’s public About and Creator pages. The launch-day cover and vault screenshots come from the [project site](https://tpc.nimaat.top/). The calendar leads into the private writing and editing workflow. Open either screenshot and use the arrow keys to compare them.

The poem card at `/projects/poets-calendar/#try` is a standalone portfolio demo. Change a line break and switch paper, then download the PNG. Only the title and verse are drawn. Changing the backstory should leave the image unchanged. An empty or oversized poem disables the download. The separate restore example runs on sample text in memory.

![Poem image example with a separate backstory field](poetry-studio.jpg)

![Flagship cover on mobile](poetry-mobile.jpg)

The [Deepbolt](https://deepbolt.nimaat.top/) study uses public screens captured on 16 December 2026. Visit `/projects/deepbolt/#modes` to compare Practice Lab, Worlds, Challenges and Multiplayer. The score exercise at `#try` caps a run at seven turns and assumes the highest possible rarity on each question. Choose 25% and drill, then time out. The score should stay at 300 m and efficiency should fall to 13%.

![Deepbolt Practice Lab and recall rules](deepbolt-tour.jpg)

The scrapbook example uses four layers from one render of `pro/scrap-cut.html`. The randomizer uses a sheet with five columns and four print variations from `pro/ran-mizer.html`. Only the corresponding study loads these images. Concept links belong beside each project, separate from its case study link, so visitors can open the creator’s profile directly.

## Open source

The homepage links to Bloom’s case study and [GitHub repository](https://github.com/nimsandu/spicetify-bloom) separately. The 680 stars mark a milestone verified on 15 December 2026. No live API requests are required. The screenshots are optimised copies of the project’s Dark, Light and Coffee previews.

At `/projects/bloom/#try`, switch to Coffee, then drag the divider or use the arrow keys. Home and End should expose each full screenshot. The control announces the two visible percentages and the selected palette.

![Comparing Bloom in Dark and Coffee](bloom-comparison.jpg)

The Fractal.X row has separate links to the portfolio study and [fractalx.org](https://fractalx.org/). The film in Creative still opens the original announcement.
