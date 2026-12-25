'use strict';
/* Turns the entries in projects.js into archive cards, homepage slides, search results, counts and
   case study pages. Nothing here needs editing to add a project. Runs before mission.js. */
(() => {
  if (window.portfolio) return;
  const $ = s => document.querySelector(s);
  const list = value => (Array.isArray(value) ? value : [value]).filter(Boolean);
  // A plain file name lives in img/projects/. Full paths and links are left alone.
  const asset = name => !name || /^(\/|https?:)/.test(name) ? name || '' : '/img/projects/' + name;
  const slugOf = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const labelOf = category => category[0].toUpperCase() + category.slice(1).replace(/-/g,' ');

  // Text goes in as text, so quotes, & and < in the content are always safe.
  function el(tag,props = {},...children) {
    const node = document.createElement(tag);
    for (const [key,value] of Object.entries(props)) if (value !== '' && value != null) node.setAttribute(key,value);
    node.append(...children.filter(child => child || child === 0));
    return node;
  }
  const arrow = () => el('span',{},'↗');
  const external = {target:'_blank',rel:'noopener'};

  const taken = new Set();
  const projects = list(window.PROJECTS).filter(p => p.enabled).map(p => {
    const title = String(p.title || '').trim();
    if (!title) { console.warn('projects.js: a project was skipped because it has no title.'); return null; }
    let slug = slugOf(title) || 'project';
    while (taken.has(slug)) slug += '-2';
    taken.add(slug);
    for (const field of ['summary','image']) if (!p[field]) console.warn(`projects.js: “${title}” has no ${field}.`);
    return {
      ...p, title, slug,
      type: p.type || 'Project',
      category: slugOf(p.category || 'experiments'),
      summary: p.summary || '',
      image: asset(p.image), alt: p.imageAlt || title, icon: asset(p.icon),
      tools: list(p.tools), sections: list(p.sections),
      href: p.page || '/project.html?p=' + slug
    };
  }).filter(Boolean);
  window.portfolio = projects;

  function icon(p) {
    if (p.icon) return el('img',{class:'project-icon',src:p.icon,alt:'',width:28,height:28,loading:'lazy'});
    const holder = el('span');
    holder.innerHTML = '<svg class="project-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="m12 3 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8"/></svg>';
    return holder.firstChild;
  }
  function picture(src,alt,props) {
    const img = el('img',{src,decoding:'async',...props});
    img.alt = alt;
    return el('span',{class:'image-reveal',style:'--image-preview:none'},img);
  }
  // Without a screenshot, the title becomes the cover.
  const shot = p => p.image ? picture(p.image,p.alt,{loading:'lazy','data-shot':'shot-'+p.slug})
    : el('span',{class:'title-cover','aria-hidden':'true'},p.title);
  const credit = p => p.concept?.name && el('span',{class:'concept'},'Concept by ',
    p.concept.link ? el('a',{href:p.concept.link,...external},p.concept.name+' ↗') : p.concept.name);

  function card(p) {
    return el('article',{class:'index-card reveal spotlight','data-category':p.category},
      el('a',{class:'index-visual',href:p.href,'aria-label':p.image ? '' : p.title},shot(p)),
      el('div',{class:'index-meta'},
        el('a',{href:p.href},el('h3',{},icon(p),p.title+' ',arrow())),
        el('p',{},p.summary),
        credit(p),
        el('div',{class:'index-bottom'},
          el('span',{},p.tools.join(' · ') || p.type),
          p.source ? el('a',{href:p.source,...external,'aria-label':'View source for '+p.title},'Source ↗')
            : p.tools.length>0 && el('span',{},p.type))));
  }
  function slide(p) {
    return el('article',{class:'software-tile spotlight'+(p.title.length>12 ? ' long-title' : ''),'data-label':p.title},
      el('div',{},
        el('span',{class:'eyebrow'},p.type.toUpperCase()),
        el('h3',{},icon(p),p.title+' ',arrow()),
        el('p',{},p.summary),
        el('a',{class:'study-link',href:p.href,'aria-label':'Read the case study for '+p.title},'Read the case study ',arrow()),
        credit(p)),
      el('div',{class:'frame'},el('div',{},shot(p))));
  }

  // Archive: cards first in the grid, and a filter for any new category.
  const grid = $('.project-index'), filters = $('.work-filters');
  if (grid) {
    grid.prepend(...projects.map(card));
    for (const {category} of projects) {
      if (filters.querySelector(`[data-filter="${category}"]`)) continue;
      filters.append(el('button',{'data-filter':category,'aria-pressed':'false'},labelOf(category)));
    }
  }
  // Homepage reel.
  $('#project-track')?.prepend(...projects.filter(p => p.showOnHome).map(slide));
  // Every written count, such as "All 15 projects".
  for (const node of projects.length ? document.querySelectorAll('[data-count]') : []) {
    const before = node.dataset.count, after = String(Number(before)+projects.length);
    for (const child of node.childNodes) if (child.nodeType===3) child.data = child.data.replace(before,after);
    if (node.hasAttribute('aria-label')) node.setAttribute('aria-label',node.getAttribute('aria-label').replace(before,after));
  }

  // Case study page: /project.html?p=my-new-project
  const study = $('[data-study]');
  if (!study) return;
  const p = projects.find(({slug}) => slug === new URLSearchParams(location.search).get('p'));
  if (!p) {
    document.title = 'Project not found · Nimsandu Kottage';
    document.head.append(el('meta',{name:'robots',content:'noindex'}));
    return;
  }
  document.title = p.title + ' — Case study · Nimsandu Kottage';
  $('meta[name=description]').content = p.summary;
  document.head.append(el('link',{rel:'canonical',href:'https://nimaat.top'+p.href}));

  const stop = text => /[.!?…]$/.test(text) ? '' : el('em',{},'.');
  const visual = (src,alt,props) => src && el('button',{class:'study-shot',type:'button','data-lightbox':src,'data-caption':alt,'aria-haspopup':'dialog'},
    picture(src,alt,props),el('span',{},'Expand ⤢'));
  const open = props => p.link && el('a',{href:p.link,...external,...props},'Open project ',arrow());
  const source = () => p.source && el('a',{class:'text-link',href:p.source,...external},'View source ↗');
  const sections = p.sections.filter(s => s.title);
  const ids = sections.map((s,i) => slugOf(s.title) || 'section-'+(i+1));
  const next = projects[projects.indexOf(p)+1]
    || {title:'The Poet’s Calendar',href:'/projects/poets-calendar/',image:'/img/projects/poetry-calendar-small.webp'};
  study.replaceChildren(...[
    el('div',{class:'study-bar'},el('a',{class:'text-link',href:'/work.html'},'← Project archive')),
    sections.length>1 && el('nav',{class:'study-jumps','aria-label':'In this case study'},
      ...sections.map((s,i) => el('a',{href:'#'+ids[i]},el('span',{},s.title)))),
    el('section',{class:'study-cover'},
      el('div',{},
        el('p',{class:'eyebrow'},p.type),
        el('h1',{},p.title,stop(p.title)),
        el('p',{class:'study-lead'},p.summary),
        el('p',{class:'study-stack'},p.tools.join(' · ')),
        credit(p),
        el('div',{class:'study-actions'},open({class:'primary-link'}),source())),
      visual(p.image,p.alt,{fetchpriority:'high','data-shot':'shot-'+p.slug})),
    ...sections.map((s,i) => el('section',{class:'study-section reveal',id:ids[i]},
      el('h2',{},s.title,stop(s.title)),
      el('div',{},
        ...list(s.text).map(text => el('p',{},text)),
        visual(asset(s.image),s.imageAlt || p.title,{loading:'lazy'})))),
    el('a',{class:'next-study',href:next.href},
      next.image && el('img',{src:next.image,alt:'',width:192,height:120,loading:'lazy',decoding:'async'}),
      el('span',{},el('small',{},'Next study'),next.title),
      el('span',{'aria-hidden':'true'},'→'))
  ].filter(Boolean));
})();
