/* ─────────────────────────────────────────────────────────────────────
   ADD A PROJECT

   1. Put a screenshot in  img/projects/  (landscape, about 1200 × 750, .webp or .jpg).
   2. Copy the block below, from { to }, and fill it in.
   3. Change  enabled: false  to  enabled: true.

   That is all. The site then adds the project to the archive and its filters, the search,
   the homepage reel and every project count, and gives it a case study page.
   Projects appear in the order you list them, ahead of the older ones.
   Leave anything you don't need as '' and it will not be shown.
   ───────────────────────────────────────────────────────────────────── */
window.PROJECTS = [

  {
    enabled: false,                       // true = on the site, false = hidden

    title: 'My New Project',
    type: 'Focus tool',                   // two or three words
    category: 'apps',                     // apps, tools, experiments or open-source. A new word adds a new filter.
    summary: 'One or two sentences about what it does and who it is for.',

    image: 'my-project.webp',             // file name inside img/projects/
    imageAlt: 'What the screenshot shows',
    icon: '',                             // optional small square logo inside img/projects/

    tools: ['React', 'Firebase'],
    link: 'https://example.com',          // the live project
    source: '',                           // its GitHub page
    concept: { name: '', link: '' },      // optional credit: "Concept by …"
    showOnHome: true,                     // also show it in the homepage reel

    // The case study. Add, remove or reorder sections freely.
    sections: [
      {
        title: 'Why it exists',
        text: ['The problem you noticed.', 'What you decided to do about it.'],
      },
      {
        title: 'How it works',
        text: ['The interesting part of how you built it.'],
        image: '',                        // optional second screenshot
        imageAlt: '',
      },
    ],

    keywords: '',                         // extra words people might search for
    page: '',                             // only if you made your own page, such as '/projects/my-project/'
  },

];
