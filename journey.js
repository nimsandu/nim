'use strict';
/* Homepage motion: the project reel, scroll depth and the single animation loop. Scrolling stays native. */
window.createJourney = function createJourney({ ink, reportLoad, onScroll, arrive }) {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const clamp = (n,min=0,max=1) => Math.max(min, Math.min(max,n));
  const tau = Math.PI * 2;
  const hero = $('#home');
  const reel = $('#showcase'), stage = $('.showcase-stage'), track = $('#project-track');
  const slides = [...track.children], last = slides.length-1;
  const destinations = slides.map(s => s.querySelector('.study-link'));
  const bar = $('.reel-bar'), controls = $('.reel-controls'), steps = $('.reel-steps');
  const prev = $('.reel-back'), next = $('.reel-next');
  reel.style.setProperty('--steps',last);
  reel.classList.toggle('crowded',slides.length>7);
  const mobile = matchMedia('(max-width:760px)');
  const room = matchMedia('(min-height:660px), (min-width:761px) and (min-height:580px)');
  const fine = matchMedia('(pointer:fine) and (hover:hover)');
  const hasObservers = 'IntersectionObserver' in window;
  let tier = 0, paused = false, blocked = false, pinned = false;
  let start = 0, distance = 0, span = 0, index = 0, position = 0;
  let drag = null, ignoreClick = false;
  const chapters = slides.map((slide,i) => {
    const button = document.createElement('button');
    const title = slide.dataset.label;
    button.type = 'button';
    const number = String(i+1).padStart(2,'0');
    button.setAttribute('aria-label','Show ' + number + ' ' + title);
    button.setAttribute('aria-controls',track.id);
    button.append(Object.assign(document.createElement('b'),{textContent:number}),
      slide.querySelector('.project-icon').cloneNode(true),
      Object.assign(document.createElement('span'),{textContent:title}));
    button.addEventListener('click', () => { button.focus({preventScroll:true}); seek(i); });
    steps.append(button);
    slide.addEventListener('focusin', e => {
      if (pinned && e.target.matches(':focus-visible') && Math.abs(position-i)>.05) seek(i,true);
    });
    return button;
  });
  function seek(i,instant=false) {
    if (!pinned) return;
    const target = start + distance * clamp(i,0,last)/last;
    window.scrollTo({top:target,behavior:instant ? 'instant' : 'smooth'});
  }
  bar.querySelector('a').addEventListener('click', e => {
    if (!pinned || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    seek(last,true);
    destinations[last].focus({preventScroll:true});
  });
  prev.onclick = () => { prev.focus({preventScroll:true}); if (index>0) seek(index-1); };
  next.onclick = () => { next.focus({preventScroll:true}); if (index<last) seek(index+1); };
  reel.addEventListener('keydown', e => {
    if (!pinned || e.altKey || e.ctrlKey || e.metaKey) return;
    const move = {ArrowRight:index+1, ArrowLeft:index-1, Home:0, End:last}[e.key];
    if (move === undefined) return;
    e.preventDefault();
    const i = clamp(move,0,last);
    if (track.contains(e.target)) {
      seek(i,true);
      destinations[i].focus({preventScroll:true});
    }
    else {
      if (chapters.includes(e.target)) chapters[i].focus({preventScroll:true});
      seek(i);
    }
  });
  track.addEventListener('pointerdown', e => {
    if (!pinned || !e.isPrimary || e.button !== 0) return;
    ignoreClick = false;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,origin:position,moved:false};
  });
  track.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType==='mouse' && !e.buttons) {drag=null;return;}
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!drag.moved) {
      if (Math.abs(dy)>Math.abs(dx) && Math.abs(dy)>7) { drag=null; return; }
      if (Math.abs(dx)<7) return;
      drag.moved=true;
      track.setPointerCapture(e.pointerId);
      reel.classList.add('dragging');
    }
    seek(drag.origin - dx/span, true);
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      const delta = (drag.x-e.clientX)/span;
      const step = Math.abs(delta)>.13 ? Math.sign(delta) : 0;
      seek(Math.round(drag.origin)+step);
      ignoreClick=true;
    }
    drag=null;
    reel.classList.remove('dragging');
  }
  track.addEventListener('pointerup',release);
  track.addEventListener('pointercancel',() => { drag=null; reel.classList.remove('dragging'); });
  track.addEventListener('dragstart', e => { if (pinned) e.preventDefault(); });
  track.addEventListener('click', e => {
    if (ignoreClick && e.detail) e.preventDefault();
    ignoreClick=false;
  },true);

  let lastDrawn = -1;
  const offsets = [];
  function moveTrack(y) {
    if (!pinned || !distance) return;
    position = clamp((y-start)/distance)*last;
    if (position === lastDrawn) return;
    const previous = lastDrawn === -1 ? -1 : index;
    lastDrawn=position;
    // Slow down through each reading position without trapping or snapping the wheel.
    const x = position - Math.sin(position*tau)*.81/tau;
    index = Math.round(x);
    track.style.transform='translate3d(' + -span*x + 'px,0,0)';
    slides.forEach((slide,i) => {
      const d=clamp(i-x,-1,1), edge=Math.abs(d);
      // Only the two slides crossing the viewport need fresh transforms.
      if (offsets[i] === d) return;
      offsets[i] = d;
      const layer=tier ? d : 0;
      const style=slide.style;
      style.setProperty('--art-x', -layer*span*.075+'px');
      style.setProperty('--intro-x',layer*span*.055+'px');
      style.setProperty('--number-x',-layer*span*.19+'px');
      style.setProperty('--yaw',-layer*14+'deg');
      style.setProperty('--zoom',1-Math.abs(layer)*.12);
      style.setProperty('--crop-x',-layer*5+'%');
      style.setProperty('--crop-size',1+Math.abs(layer)*.12);
      style.setProperty('--presence',1-edge*.58);
      chapters[i].style.setProperty('--fill',clamp(1+x-i));
      if (chapters[i].getAttribute('aria-current')!==String(index===i)) {
        chapters[i].setAttribute('aria-current',String(index===i));
      }
    });
    if (previous === index) return;
    prev.setAttribute('aria-disabled',String(index===0));
    next.setAttribute('aria-disabled',String(index===last));
  }
  function measureTrack() {
    const enable = !paused && room.matches && CSS.supports('overflow','clip');
    const wasPinned=pinned;
    const oldTop=reel.getBoundingClientRect().top;
    const oldBottom=oldTop+reel.offsetHeight;
    // Preserve the visible project when changing the motion setting mid-sequence.
    const active = wasPinned ? index : slides.findIndex(s => s.getBoundingClientRect().bottom>innerHeight*.4);
    pinned=enable;
    reel.classList.toggle('pinned',pinned);
    bar.hidden=controls.hidden=!pinned;
    if (pinned) {
      span=track.getBoundingClientRect().width;
      start=reel.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top);
      distance=reel.offsetHeight-stage.offsetHeight-parseFloat(getComputedStyle(reel).paddingBottom);
      offsets.length=0;
      lastDrawn=-1;
    } else {
      track.style.removeProperty('transform');
    }
    if (wasPinned !== pinned) {
      if (oldBottom<0) scrollBy({top:reel.getBoundingClientRect().bottom-oldBottom,behavior:'instant'});
      else if (oldTop<innerHeight*.28 && oldBottom>innerHeight*.55 && active>=0) {
        if (pinned) seek(active,true);
        else slides[active].scrollIntoView({block:'center',behavior:'instant'});
      }
    }
    moveTrack(scrollY);
  }

  /* Scroll depth. Positions are measured when the layout changes, never while scrolling. */
  const portrait=$('.hero-portrait'), name=$('#home h1'), statement=$('.hero-statement');
  const nodes=$$('.scene-project'), help=$('.scene-help');
  const headings=$$('.section-kicker').map(el=>({el,title:el.parentElement.querySelector('h2 em'),top:0}));
  const creative=$$('.creative-item');
  const gallery={el:$('.creative-grid')}, phone={el:$('.semapp-display'),part:$('.semapp-display .phone')};
  const film={el:$('.story-image'),part:$('.story-image img')};
  const tide=$('.tide'), signature={el:$('.signature canvas')};
  tide.hidden=signature.el.hidden=false;
  const scenes=window.createScenes?.({ink,onChange:full=>{ if (full) schedule(); stale=true; wake(); }});
  if (!scenes) {
    tide.hidden=signature.el.hidden=true;
    $('.discipline-map').classList.add('flat');
  }
  const ocean={el:$('.tide canvas')};
  let dissolve=0, lookX=0, lookY=0, view=innerHeight;
  // Skip writes that would not change anything, so settled elements cost no style work.
  const written=new WeakMap();
  function put(el,property,value) {
    if (!el) return;
    let last=written.get(el);
    if (!last) written.set(el,last={});
    if (last[property]===value) return;
    last[property]=value;
    if (value==='') el.style.removeProperty(property);
    else el.style.setProperty(property,value);
  }
  const px=n=>Math.round(n*10)/10+'px';
  function measureDepth(y) {
    view=innerHeight;
    for (const item of [...headings,gallery,phone,film,signature,ocean]) {
      const box=item.el.getBoundingClientRect();
      item.top=box.top+y;
      item.height=box.height;
    }
  }
  function place(y) {
    const small=mobile.matches, amount=tier ? 1 : .25, depth=clamp(y/(small ? 690 : 800));
    put(portrait,'translate',px(lookX)+' '+px(depth*(small ? 60 : 115)*amount+lookY));
    put(name,'translate','0 '+px(-depth*76*amount));
    put(statement,'translate','0 '+px(-depth*58*amount));
    dissolve=clamp((y-(small ? 730 : 65))/(small ? 420 : 540))*amount;
    nodes.forEach((node,i)=>put(node,'translate','0 '+px((i ? 42 : -42)*dissolve)));
    if (scenes) put(help,'opacity',String(Math.round(clamp(1-scenes.pourAt(y)*7)*100)/100));
  }
  function parallax(y) {
    moveTrack(y);
    if (paused) return;
    const h=view, small=mobile.matches, amount=tier ? 1 : .25;
    if (y<h*1.6 || dissolve<1) place(y);
    if (scenes) {
      const {sky,sea,mark}=scenes.fields;
      sky.scroll=clamp(y/(small ? 690 : 800));
      sea.scroll=clamp((h-ocean.top+y)/(h+ocean.height));
      mark.scroll=clamp((h-signature.top+y)/(h*.48));
    }
    for (const {el,title,top} of headings) {
      const at=top-y;
      if (at < -h || at > h+100) continue;
      const t=clamp((h-at)/(h*.65));
      put(el,'--line-size',String(Math.round((.05+.95*t)*1e3)/1e3));
      put(el,'--cross',Math.round(t*180)+'deg');
      put(title,'translate',px((1-t)*amount*(small ? 12 : 65))+' 0');
    }
    const g=gallery.top-y;
    if (!small && g<h+120 && g+gallery.height>-120) {
      const phase=clamp((h*.5-g-gallery.height*.5)/(h+gallery.height),-.5,.5);
      creative.forEach((el,i)=>put(el,'translate','0 '+px(phase*(i%3===1 ? -152 : 80)*amount)));
    }
    for (const [item,reach] of [[phone,50],[film,-17]]) {
      const at=item.top-y;
      if (at<h+80 && at+item.height>-80) put(item.part,'translate','0 '+px(clamp((at+item.height/2-h/2)/h,-1,1)*amount*reach));
    }
  }
  function settle() {
    for (const el of [portrait,name,statement,...nodes,phone.part,film.part,...creative,...headings.map(({title})=>title)]) put(el,'translate','');
    put(help,'opacity','');
    lookX=lookY=dissolve=0;
  }

  $$('.primary-link,.start-project').forEach(link=>{
    const arrow=link.querySelector('i,span:last-child');
    if (!arrow) return;
    let box;
    link.addEventListener('pointerenter',()=>{ box=link.getBoundingClientRect(); });
    link.addEventListener('pointermove',e=>{
      if (!box || !fine.matches || paused || !tier) return;
      arrow.style.setProperty('--pull-x',((e.clientX-box.left)/box.width-.5)*18+'px');
      arrow.style.setProperty('--pull-y',((e.clientY-box.top)/box.height-.5)*16+'px');
    },{passive:true});
    link.addEventListener('pointerleave',()=>{
      arrow.style.removeProperty('--pull-x');
      arrow.style.removeProperty('--pull-y');
    });
  });

  // Each discipline shows its shape, its skills and two projects.
  const disciplines={
    engineering:{skills:['CAD','Mechanisms','Prototyping'],projects:[
      ['MonoLyft','MECHANICAL DESIGN / GRADE A','/pro/monolyft/'],
      ['Illuminating the Margins','SUSTAINABILITY / GRADE A+','/engineering/illuminating-margins.html']]},
    development:{skills:['React / Vite','Firebase','Web & Android'],projects:[
      ['FoE-SemApp','NATIVE AND CROSS-PLATFORM','/projects/semapp/'],
      ['The Poet’s Calendar','POETRY STUDIO / REACT','/projects/poets-calendar/']]},
    design:{skills:['Brand identity','Editorial','Video'],projects:[
      ['Fractal.X film','VISUAL STORYTELLING','#fractalx-film'],
      ['Visual explorations','BRAND / PRINT / DIGITAL','#creative']]}
  };
  const text=(tag,value)=>Object.assign(document.createElement(tag),{textContent:value});
  let shape='engineering';
  const shapeButtons=$$('[data-shape]');
  shapeButtons.forEach(button=>button.addEventListener('click',()=>{
    if (shape===button.dataset.shape) { scenes?.pulse(); return; }
    shape=button.dataset.shape;
    shapeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    const {skills,projects}=disciplines[shape];
    $('#sceneSkills').replaceChildren(...skills.map(skill=>text('span',skill)));
    nodes.forEach((link,i)=>{
      const [title,meta,href]=projects[i];
      link.href=href;
      link.querySelector('.scene-node-meta').textContent=meta;
      link.querySelector('strong').replaceChildren(title+' ',text('span','↗'));
    });
    $('#shapeStatus').textContent=button.textContent+' selected. Explore '+projects.map(p=>p[0]).join(' and ')+'.';
    scenes?.setShape(shape);
    arrive($('.scene-skillset'),8);
    nodes.forEach((link,i)=>arrive(link,15,i*55+50));
  }));

  /* One loop for the whole page. It follows the display while scrolling, settles to 60 or 30
     frames a second when idle, and stops when nothing on screen moves. */
  let request=0, previous=0, drawn=0, seen=-1, stale=true, awake=fine.matches;
  const animating=()=>!paused && !blocked && awake && !document.hidden && Boolean(scenes?.busy);
  function tick(now) {
    request=0;
    const y=scrollY, moved=y!==seen, running=animating();
    if (moved) { seen=y; onScroll(y); parallax(y); }
    if (running && previous) reportLoad(now-previous);
    const interval=1000/(tier===2 ? 60 : 30);
    if (moved || stale || (running && now-drawn>=interval-3)) {
      const all=moved || stale;
      stale=false;
      const dt=running && drawn ? Math.min(.065,(now-drawn)/1000) : 0;
      drawn=now;
      if (dt && tier && fine.matches && scenes.fields.sky.shown) {
        const {sky}=scenes.fields, k=1-Math.exp(-dt*4.9);
        lookX+=((sky.over ? (sky.tx-.5)*19 : 0)-lookX)*k;
        lookY+=((sky.over ? (sky.ty-.5)*15 : 0)-lookY)*k;
        place(y);
      }
      scenes?.frame(dt,y,dissolve,all);
      if (scenes?.waiting) stale=true;
    }
    previous=running ? now : 0;
    if (running || moved || stale) wake();
    else drawn=0;
  }
  function wake() { if (!request && !document.hidden) request=requestAnimationFrame(tick); }
  function rouse() { awake=true; wake(); }
  if (!awake) for (const type of ['pointerdown','scroll','keydown']) addEventListener(type,rouse,{passive:true,once:true});

  let pending=0, wide=0, tall=0;
  function measure() {
    pending=0;
    wide=innerWidth; tall=innerHeight;
    measureTrack();
    const y=scrollY;
    measureDepth(y);
    scenes?.measure(y);
    seen=-1;
    stale=true;
    wake();
  }
  function schedule() { if (!pending) pending=requestAnimationFrame(measure); }
  addEventListener('resize',()=>{
    // A phone's address bar sliding away is not a new layout.
    if (!fine.matches && innerWidth===wide && Math.abs(innerHeight-tall)<160) return;
    schedule();
  });
  addEventListener('pageshow',e=>{
    schedule();
    if (!e.persisted && location.hash==='#all-projects') requestAnimationFrame(()=>seek(last,true));
  });
  addEventListener('hashchange',()=>{ if (location.hash==='#all-projects') seek(last,true); });
  document.fonts?.ready.then(schedule);
  document.addEventListener('mission:theme',()=>{ stale=true; wake(); });
  document.addEventListener('visibilitychange',()=>{ previous=drawn=0; wake(); });
  // Late images or fonts can move everything below them.
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe($('main'));
  function mode(level,stop) {
    tier=level;
    paused=stop;
    scenes?.setMode(tier,paused);
    if (paused) settle();
    measure();
  }
  return {mode, wake, block(value) { blocked=value; previous=drawn=0; wake(); }};
};
