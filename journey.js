'use strict';
/* Home scenes share the mission motion settings. Scrolling stays native. */
window.createJourney = function createJourney({ ink, reportLoad, gear }) {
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

  const lineGroups=$$('.section-kicker').map(el=>({el,title:el.parentElement.querySelector('h2')}));
  const creative=$$('.creative-item');
  const gallery=$('.creative-grid'), phone=$('.semapp-display'), film=$('.story-image');
  const tide=$('.tide'), signature=$('.signature canvas');
  tide.hidden=signature.hidden=false;
  const meter=$('.wave-meter');
  const fields = [$('.drift'),$('.tide canvas'),signature].map((canvas,i)=>({
    canvas, ctx:canvas.getContext('2d'), id:i, shown:!hasObservers,
    x:.5, y:.5, tx:.5, ty:.5, force:0, over:false, waves:[], phase:0, scroll:0
  }));
  const [sky, sea, mark] = fields;
  let dissolve=0, tiltX=0, tiltY=0, currentX=0, currentY=0;
  function scroll() {
    const y=scrollY, h=innerHeight;
    moveTrack(y);
    if (paused) return;
    // Read geometry together before changing any transforms.
    const rects=lineGroups.map(({el})=>el.getBoundingClientRect().top);
    const g=gallery.getBoundingClientRect(), f=film.getBoundingClientRect();
    const p=phone.getBoundingClientRect(), m=signature.getBoundingClientRect(), s=sea.canvas.getBoundingClientRect();
    const amount = tier ? 1 : .25;
    const depth=clamp(y/(mobile.matches?690:800));
    dissolve=clamp((y - (mobile.matches ? 730 : 65))/(mobile.matches?420:540))*amount;
    hero.style.setProperty('--depth-y',depth*(mobile.matches?60:115)*amount+'px');
    hero.style.setProperty('--name-y',-depth*76*amount+'px');
    hero.style.setProperty('--copy-y',-depth*58*amount+'px');
    hero.style.setProperty('--node-y',-dissolve*42+'px');
    sky.scroll=depth;
    sea.scroll=clamp((h-s.top)/(h+s.height));
    mark.scroll=clamp((h-m.top)/(h*.48));
    rects.forEach((top,i) => {
      const {el,title}=lineGroups[i];
      if (top < -h || top > h+100) return;
      const t=clamp((h-top)/(h*.65));
      el.style.setProperty('--line-size',.05+.95*t);
      el.style.setProperty('--cross',t*180+'deg');
      title?.style.setProperty('--line-x',(1-t)*amount*(mobile.matches?12:65)+'px');
    });
    if (!mobile.matches && g.top<h+120 && g.bottom>-120) {
      const phase=clamp((h*.5-g.top-g.height*.5)/(h+g.height),-.5,.5);
      creative.forEach((el,i) => el.style.setProperty('--float-y',phase*(i%3===1 ? -152 : 80)*amount+'px'));
    }
    if (p.top<h+80 && p.bottom>-80) phone.style.setProperty('--phone-y',
      clamp((p.top+p.height/2-h/2)/h,-1,1)*amount*50+'px');
    if (f.top<h+80 && f.bottom>-80) film.style.setProperty('--image-y',
      clamp((h/2-f.top-f.height/2)/h,-1,1)*amount*17+'px');
    if (mark.shown && !mark.over && !mark.waves.length) paint(mark);
    const moved=thread.on && setPour(y);
    thread.seen=y;
    if (sea.shown && (!tier || moved)) paint(sea);
    if (moved) paintThread();
    hero.style.setProperty('--hush',thread.on ? clamp(thread.pour*7) : 0);
  }

  function pointer(field,el) {
    function move(e) {
      if (paused || !tier) return;
      const box=field.canvas.getBoundingClientRect();
      field.tx=clamp((e.clientX-box.left)/box.width);
      field.ty=clamp((e.clientY-box.top)/box.height);
      field.over=true;
      sync();
      if (field===sky && fine.matches) {
        tiltX=(field.tx-.5)*19;
        tiltY=(field.ty-.5)*15;
      }
    }
    function leave() {
      field.over=false;
      if (field===sky) tiltX=tiltY=0;
    }
    el.addEventListener('pointermove',move,{passive:true});
    el.addEventListener('pointerdown',e=>{
      if (paused || !tier) return;
      move(e);
      field.waves.push({x:field.tx,y:field.ty,t:0});
      if (field.waves.length>3) field.waves.shift();
    },{passive:true});
    el.addEventListener('pointerleave',leave);
    el.addEventListener('pointercancel',leave);
    el.addEventListener('pointerup',e=>{if (e.pointerType!=='mouse') leave();});
  }
  pointer(sky,hero);
  pointer(sea,sea.canvas);
  pointer(mark,signature);
  $$('.primary-link,.contact-email,.transmission').forEach(link=>{
    const arrow=link.querySelector('.big-arrow,.email-arrow,span');
    if (!arrow) return;
    link.addEventListener('pointermove',e=>{
      if (!fine.matches || paused || !tier) return;
      const r=link.getBoundingClientRect();
      arrow.style.setProperty('--pull-x',((e.clientX-r.left)/r.width-.5)*18+'px');
      arrow.style.setProperty('--pull-y',((e.clientY-r.top)/r.height-.5)*16+'px');
    },{passive:true});
    link.addEventListener('pointerleave',()=>{
      arrow.style.removeProperty('--pull-x');
      arrow.style.removeProperty('--pull-y');
    });
  });

  // Sample a tapering, twisted ribbon. Dots travel along the curves independently.
  const seeds=[];
  let seed=318;
  function random() { seed=(seed*16807)%2147483647; return seed/2147483647; }
  for (let i=0;i<1350;i++) seeds.push({t:random(),r:random()*2-1,z:random(),a:random()*tau});
  function ribbon(field) {
    const {ctx:c,w,h,phase:t,x,y,force,scroll}=field;
    const count=tier===2 ? 1350 : 720;
    const small=mobile.matches;
    const bend=(y-.5)*force*.24;
    const gain=small ? .85 : 1;
    // Fine contour lines make the wind visible between the moving points.
    c.strokeStyle=ink();
    c.lineWidth=.68;
    const lines=tier===2 ? 11 : 5;
    for (let line=0;line<lines;line++) {
      const v=line/(lines-1)-.5;
      c.globalAlpha=(.145-.15*Math.abs(v))*gain;
      c.beginPath();
      for (let j=0;j<=100;j++) {
        const u=j/100;
        const angle=u*9+t*.46+v*.85;
        const center=.56+.14*Math.sin(u*6.5+t*.35)+.058*Math.cos(u*10-t*.5)-scroll*.18;
        let px=u*w,py=h*(center+.115*(v*Math.sin(angle)+.56*Math.cos(angle))+bend*Math.cos((u-x)*6));
        const dx=px-x*w,dy=py-y*h;
        const push=Math.max(0,1-(dx*dx+dy*dy)/20000)*force;
        px+=dy*push*.95;
        py-=dx*push*.95;
        c.lineTo(px,py);
      }
      c.stroke();
    }
    for (let i=0;i<count;i++) {
      const p=seeds[i];
      const u=(p.t+t*(.018+p.z*.017)+scroll*.18)%1;
      const angle=u*9+t*.46+p.r*.85;
      const spread=.055+p.z*.102;
      let px=u*w;
      const center=.56+.14*Math.sin(u*6.5+t*.35)+.058*Math.cos(u*10-t*.5)-scroll*.18;
      let py=(center + spread*(p.r*Math.sin(angle)+.56*Math.cos(angle))
        +.14*Math.pow(p.z,6)*Math.sin(p.a+angle)+bend*Math.cos((u-x)*6))*h;
      const dx=px-x*w,dy=py-y*h;
      const push=Math.max(0,1-(dx*dx+dy*dy)/20000)*force;
      px+=dy*push*.95;
      py-=dx*push*.95;
      for (const wave of field.waves) {
        const d=Math.hypot(px-wave.x*w,py-wave.y*h);
        py+=Math.max(0,1-Math.abs(d-wave.t*360)/48)*30*(1-wave.t);
      }
      const size=.7+1.32*p.z;
      c.globalAlpha=(.12+.54*p.z)*Math.sin(u*Math.PI)*gain;
      c.fillRect(px,py,size,size);
    }
    if (!small && (Math.abs(currentX-tiltX)>.02 || Math.abs(currentY-tiltY)>.02)) {
      currentX+=(tiltX-currentX)*.15;
      currentY+=(tiltY-currentY)*.15;
      hero.style.setProperty('--look-x',currentX+'px');
      hero.style.setProperty('--look-y',currentY+'px');
    }
  }

  // A perspective grid of travelling waves. Each tap emits a short radial wave.
  // Every grid point keeps its index, so a falling dot always knows where it will land.
  const water={n:0,x:[],y:[],size:[],alpha:[],key:''};
  function shapeWater(field) {
    const {w,h,phase:t,x,y,force,scroll}=field;
    // The surface only moves with its own clock, so the thread can reuse the last shape.
    const key=[w,h,t,x,y,force,scroll,tier].join();
    if (key===water.key) return;
    water.key=key;
    const rows=[16,24,33][tier], cols=Math.min([94,148,205][tier],Math.round(w/4));
    let n=0;
    const cycle=t*.8+scroll*4.6;
    const near=h*.42;
    const waves=field.waves;
    const cursorX=w*x, cursorY=h*y;
    const swell=Math.min(h*.24,72);
    for (let j=0;j<rows;j++) {
      const v=j/(rows-1);
      const z=1/(1.75-v);
      const rz=.3 + .7*v;
      const base=h*(.24+(z-.57)*.65)+near*(.5-scroll)*.15;
      const a=v*5-cycle, b=v*7+cycle*.63;
      const step=w/cols*(.87+z*.34);
      const shift=Math.sin(v*4+cycle*.24)*22;
      const radius=.75+v*1.65;
      const opacity=.15+.73*rz;
      const roll=(y-.5)*force*(v-.5)*.36;
      for (let i=-cols*.56;i<cols*.56;i++) {
        const u=i/cols;
        let px=w*.5+i*step+shift;
        const at=n++;
        water.size[at]=0;
        if (px<0 || px>w) continue;
        const height=(Math.sin(9*u+a)*.63+Math.cos(16*u-b)*.38+Math.sin(u*23+a*.6)*.16);
        let py=base+swell*(height*rz+roll)+(x-.5)*force*u*32;
        const dx=px-cursorX, dy=py-cursorY;
        if (force>.01) {
          const q=Math.max(0,1-(dx*dx+dy*dy)/24000);
          py-=q*q*force*swell*.9;
          px+=dx*q*force*.24;
        }
        for (const wave of waves) {
          const wx=px-wave.x*w,wy=base-wave.y*h;
          const d=Math.sqrt(wx*wx+wy*wy*2.1)-wave.t*Math.min(w*.75,520);
          if (Math.abs(d)<98) py+=Math.cos(d*.056)*Math.pow(1-Math.abs(d)/98,2)*(1-wave.t)*swell;
        }
        water.x[at]=px;
        water.y[at]=py;
        water.size[at]=radius*(.82+.22*height);
        water.alpha[at]=opacity;
      }
    }
    water.n=n;
  }
  function ocean(field) {
    const {ctx:c,x,force}=field;
    shapeWater(field);
    const filling=thread.on && thread.pour<1;
    if (filling && !readyGear()) return;
    const count=filling ? gear.count() : 0;
    for (let i=0;i<water.n;i++) {
      const size=water.size[i];
      if (!size || (filling && progress(i,count)<1)) continue;
      c.globalAlpha=water.alpha[i];
      c.fillRect(water.x[i],water.y[i],size,size);
    }
    const angle=Math.round((.5+(x-.5)*force)*180);
    if (angle!==field.angle) {
      field.angle=angle;
      meter.textContent=String(angle).padStart(3,'0');
      tide.style.setProperty('--needle',angle/1.8+'%');
    }
  }

  /* One continuous set of dots: gear, falling thread, ocean. Scroll alone sets the
     progress, so the pour runs backwards when the reader scrolls up. */
  const thread={on:false,pour:0,phase:0,seen:0,canvas:document.createElement('canvas')};
  thread.canvas.className='thread';
  thread.canvas.setAttribute('aria-hidden','true');
  $('main').prepend(thread.canvas);
  // Thousands of separate 2D fills across the whole window miss frames. One batch of points does not.
  function createBrush(canvas) {
    const gl=canvas.getContext('webgl',{antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if (!gl) return null;
    const program=gl.createProgram();
    const shaders=[[gl.VERTEX_SHADER,`attribute vec4 dot; attribute float ink; uniform vec3 view; varying vec4 box;
      void main() {
        gl_Position=vec4(dot.x/view.x*2.-1.,1.-dot.y/view.y*2.,0.,1.);
        gl_PointSize=ceil(max(dot.z,dot.w)*view.z)+2.;
        box=vec4(dot.zw*view.z*.5,gl_PointSize,ink);
      }`],[gl.FRAGMENT_SHADER,`precision mediump float; uniform vec3 color; varying vec4 box;
      void main() {
        vec2 away=abs(gl_PointCoord-.5)*box.z;
        vec2 cover=clamp(box.xy-away+.5,0.,1.)*min(box.xy*2.,1.);
        gl_FragColor=vec4(color,1.)*(cover.x*cover.y*box.w);
      }`]];
    for (const [type,source] of shaders) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for (const [name,size,offset] of [['dot',4,0],['ink',1,16]]) {
      const at=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at,size,gl.FLOAT,false,20,offset);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const view=gl.getUniformLocation(program,'view'), color=gl.getUniformLocation(program,'color');
    return {
      size(w,h,ratio) { gl.viewport(0,0,canvas.width,canvas.height); gl.uniform3f(view,w,h,ratio); },
      clear() { gl.clear(gl.COLOR_BUFFER_BIT); },
      draw(data,count,hex) {
        const n=parseInt(hex.slice(1),16);
        gl.uniform3f(color,(n>>16)/255,(n>>8&255)/255,(n&255)/255);
        gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,count*5),gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.POINTS,0,count);
      }
    };
  }
  thread.brush=createBrush(thread.canvas);
  thread.data=new Float32Array(0);
  thread.canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); thread.brush=null; schedule(); });
  thread.canvas.addEventListener('webglcontextrestored',()=>{ thread.brush=createBrush(thread.canvas); schedule(); });
  const FLIGHT=.6;
  const smooth=n=>{ n=clamp(n); return n*n*(3-2*n); };
  const mix=(a,b,n)=>a+(b-a)*n;
  // Fixed traits of each falling dot: when it lets go, where it sits in the twist, how far it strays.
  const strands=[];
  function strand(i) {
    const a=i*2.39996, loose=.12+.88*Math.pow(i*.754878%1,2.4);
    return strands[i]={late:.05*(i*.381966%1),cos:Math.cos(a)*loose,sin:Math.sin(a)*loose};
  }
  function readyGear() {
    if (gear.points.length<gear.count() || !gear.points[0]?.dot) gear.project();
    return Boolean(gear.points[0]?.dot);
  }
  function progress(i,count) {
    return (thread.pour-gear.points[i%count].leave-(strands[i]||strand(i)).late)/FLIGHT;
  }
  function setPour(y) {
    const previous=thread.pour;
    thread.pour=clamp((y-thread.from)/(thread.to-thread.from));
    return previous!==thread.pour || (thread.pour>0 && thread.pour<1);
  }
  function measureThread() {
    const wasOn=thread.on, brush=thread.brush;
    thread.on=false;
    if (gear && brush && !paused && tier) {
      const y=scrollY, h=innerHeight, w=document.documentElement.clientWidth;
      const g=gear.canvas.getBoundingClientRect(), s=sea.canvas.getBoundingClientRect();
      const intro=$('.about-intro').getBoundingClientRect(), copy=$('.about-intro>div').getBoundingClientRect();
      const title=$('.about-intro h2 em');
      thread.from=Math.max(24,g.top+y+g.height*.45-h*.5);
      thread.to=s.top+y+s.height*.5-h*.62;
      // Very tall windows show both ends at once. There is no distance to travel, so keep them separate.
      thread.on=g.width>0 && thread.to-thread.from>260;
      Object.assign(thread,{w,h,gx:g.left,gy:g.top+y,sx:s.left,sy:s.top+y,top:intro.top+y-30,bottom:intro.bottom+y-70});
      // Fall between the headline and the copy. Without a gap, follow the empty right margin.
      const left=intro.left+title.offsetWidth, gap=copy.left-left;
      const beside=copy.top<intro.top+intro.height*.5 && gap>90;
      const margin=w-intro.right;
      thread.lane=beside ? left+gap*.56 : w-margin*.5;
      thread.half=beside ? Math.min(44,gap*.23) : Math.min(16,margin*.3);
      const ratio=Math.min(devicePixelRatio||1,tier===2 ? 1.55 : 1.15);
      const cw=Math.round(w*ratio), ch=Math.round(h*ratio);
      if (thread.canvas.width!==cw) thread.canvas.width=cw;
      if (thread.canvas.height!==ch) thread.canvas.height=ch;
      brush.size(w,h,ratio);
      if (thread.on) {
        if (!sea.w) { sea.w=sea.canvas.clientWidth; sea.h=sea.canvas.clientHeight; sea.stale=true; }
        if (!gear.shown) gear.project();
        thread.seen=y;
        setPour(y);
      }
    }
    if (!thread.on) thread.pour=0;
    if (wasOn || thread.on) paintThread();
  }
  let threadDirty=false;
  function paintThread() {
    const {brush,h,pour,lane,half,top,bottom}=thread;
    if (!brush) return;
    if (threadDirty) brush.clear();
    threadDirty=false;
    if (!thread.on || pour<=0 || pour>=1 || !readyGear()) return;
    // The ocean canvas may still be below the window. Its surface is needed as the destination.
    if (!sea.shown) shapeWater(sea);
    const t=thread.phase, count=gear.count(), total=Math.max(water.n,count);
    if (thread.data.length<total*5) thread.data=new Float32Array(total*5);
    // Use the position the scroll handler already read. Asking again here would force a layout.
    const data=thread.data, offset=thread.seen;
    let n=0;
    threadDirty=true;
    for (let i=0;i<total;i++) {
      const f=progress(i,count);
      if (f<=0 || f>=1) continue;
      const p=gear.points[i%count], j=i%water.n;
      const lands=i<water.n && water.size[j]>0;
      const e=f*f*(3-2*f);
      const ax=thread.gx+p.x, ay=thread.gy+p.y;
      const bx=thread.sx+(water.x[j]||0), by=thread.sy+(water.y[j]||0);
      const y=mix(ay,by,e), py=y-offset;
      if (py<-20 || py>h+20) continue;
      // Most dots stay near the core and a few drift wide, so the line has no hard edge.
      const gather=smooth((y-ay)/Math.max(1,top-ay)), spread=smooth((y-bottom)/Math.max(1,by-bottom));
      let x=ax;
      if (gather) {
        const turn=y*.011-t*.9, s=strands[i];
        x=mix(ax,lane+half*(.3*Math.sin(y*.0075+t*.6)+s.cos*Math.cos(turn)-s.sin*Math.sin(turn)),gather);
      }
      if (spread) x=mix(x,bx,spread);
      const size=mix(p.dot,lands ? water.size[j] : p.dot,e);
      const tail=size*(1+2.2*Math.sin(Math.PI*f));
      data[n++]=x;
      data[n++]=py+(tail-size)/2;
      data[n++]=size;
      data[n++]=tail;
      data[n++]=mix(p.alpha,lands ? water.alpha[j] : 0,e);
    }
    brush.draw(data,n/5,ink());
  }

  // Rasterize the wordmark once. Scroll gathers the scattered points into the letters.
  let glyph;
  function sampleGlyph() {
    const mask=document.createElement('canvas');
    mask.width=240; mask.height=110;
    const pen=mask.getContext('2d');
    pen.font='100px Georgia,serif';
    pen.textAlign='center';
    pen.fillText('NK.',120,90);
    const pixels=pen.getImageData(0,0,240,110).data;
    glyph=[];
    for (let y=0;y<110;y+=2) for (let x=0;x<240;x+=2) {
      if (pixels[(y*240+x)*4+3]>90) glyph.push([x-120,y-55]);
    }
  }
  function wordmark(field) {
    if (!glyph) sampleGlyph();
    const {ctx:c,w,h,phase:t,x,y,force,scroll}=field;
    const scale=Math.min(w/210,h/104);
    const scattered=paused ? 0 : Math.pow(1-scroll,2);
    glyph.forEach(([gx,gy],i)=>{
      const p=seeds[i%seeds.length];
      let px=w*.5+scale*gx+scattered*w*.54*p.r;
      let py=h*.5+scale*gy+scattered*h*Math.sin(p.a+t);
      const dx=px-x*w,dy=py-y*h;
      const dist=Math.sqrt(dx*dx+dy*dy);
      let push=force*Math.pow(Math.max(0,1-dist/70),2)*2.5;
      for (const wave of field.waves) {
        const d=Math.hypot(px-wave.x*w,py-wave.y*h);
        push+=Math.max(0,1-Math.abs(d-wave.t*240)/38)*(1-wave.t)*.48;
      }
      px+=dx*push; py+=dy*push;
      const size=scale*(1.1+p.z*.53);
      c.globalAlpha=.55+.4*p.z;
      c.fillRect(px,py,size,size);
    });
  }

  const renderers=[ribbon,ocean,wordmark];
  function paint(field) {
    const {canvas,ctx:c}=field;
    if (!c || !field.shown) return;
    if (!field.w || field.stale) {
      field.stale=false;
      field.w=canvas.clientWidth; field.h=canvas.clientHeight;
      if (!field.w || !field.h) return;
      const ratio=Math.min(devicePixelRatio||1,tier===2 ? 1.55 : 1.15);
      const w=Math.round(field.w*ratio), h=Math.round(field.h*ratio);
      if (canvas.width!==w) canvas.width=w;
      if (canvas.height!==h) canvas.height=h;
      c.setTransform(ratio,0,0,ratio,0,0);
    }
    c.clearRect(0,0,field.w,field.h);
    c.fillStyle=ink();
    renderers[field.id](field);
  }
  function refresh() { fields.forEach(paint); if (thread.on) paintThread(); }

  let frame=0, lastTime=0, nextTime=0, awake=fine.matches;
  function canAnimate() {
    return !paused && !blocked && tier>0 && awake && !document.hidden && ((thread.on && thread.pour>0 && thread.pour<1) || fields.some(f=>f.shown && (f!==mark || f.over || f.force>.002 || f.waves.length)));
  }
  function loop(now) {
    frame=0;
    if (!canAnimate()) return;
    const interval=tier===2 ? 1000/30 : 1000/24;
    if (now>=nextTime-.8) {
      const dt=Math.min(65,now-lastTime)/1000;
      const tick=performance.now();
      // The scroll handler runs later in this frame and paints both ends of the pour itself.
      const falling=thread.on && thread.pour>0 && thread.pour<1, handled=falling && scrollY!==thread.seen;
      fields.forEach(field=>{
        if (!field.shown) return;
        field.phase+=dt;
        field.x+=(field.tx-field.x)*.23;
        field.y+=(field.ty-field.y)*.23;
        field.force+=((field.over?1:0)-field.force)*.19;
        for (const wave of field.waves) wave.t+=dt*.72;
        if (field.waves[0]?.t>1) field.waves.shift();
        if (field!==sea || !handled) paint(field);
      });
      if (falling) {
        thread.phase+=dt;
        if (!handled) paintThread();
      }
      const cost=performance.now()-tick;
      if (lastTime && !sky.shown) reportLoad(now-lastTime,cost,interval);
      lastTime=now;
      nextTime=nextTime && now-nextTime<interval ? nextTime+interval : now+interval;
    }
    if (!frame && canAnimate()) frame=requestAnimationFrame(loop);
  }
  function sync() {
    if (!canAnimate()) {
      cancelAnimationFrame(frame);
      frame=lastTime=nextTime=0;
    } else if (!frame) frame=requestAnimationFrame(loop);
  }
  function wake() { awake=true; sync(); }
  if (!awake) for (const type of ['pointerdown','scroll','keydown']) addEventListener(type,wake,{passive:true,once:true});
  if (hasObservers) {
    const observer=new IntersectionObserver(entries=>{
      for (const entry of entries) {
        const field=fields.find(f=>f.canvas===entry.target);
        field.shown=entry.isIntersecting;
        if (!field.shown) { field.over=false; field.waves.length=0; }
        else paint(field);
      }
      sync();
    });
    fields.forEach(f=>observer.observe(f.canvas));
  }
  let pending=0;
  function measure() {
    pending=0;
    measureTrack();
    for (const f of fields) f.w=0;
    measureThread();
    scroll();
    refresh();
  }
  function schedule() { if (!pending) pending=requestAnimationFrame(measure); }
  addEventListener('resize',schedule);
  addEventListener('pageshow',e=>{
    schedule();
    if (!e.persisted && location.hash==='#all-projects') requestAnimationFrame(()=>seek(last,true));
  });
  addEventListener('hashchange',()=>{ if (location.hash==='#all-projects') seek(last,true); });
  document.fonts?.ready.then(schedule);
  document.addEventListener('mission:theme',refresh);
  document.addEventListener('visibilitychange',sync);
  if ('ResizeObserver' in window) {
    const resize=new ResizeObserver(schedule);
    resize.observe($('.semapp-mission'));
    resize.observe($('.about-intro'));
  }
  function mode(level,stop) {
    tier=level;
    paused=stop;
    if (paused || !tier) {
      for (const field of fields) {field.over=false;field.force=0;field.waves.length=0;}
      for (const key of ['hush','look-x','look-y','depth-y','copy-y','name-y','node-y']) hero.style.removeProperty('--'+key);
      tiltX=tiltY=currentX=currentY=dissolve=0;
      phone.style.removeProperty('--phone-y');
      film.style.removeProperty('--image-y');
    }
    measure();
    sync();
  }
  return {mode,scroll, get dissolve(){return dissolve;}, get pour(){return thread.pour;}, get pouring(){return thread.on;}, block(value){blocked=value; sync();}};
};
