'use strict';
/* Every particle on the homepage: the sculpture, the falling thread, the ocean, the wind and the
   closing signature. Positions are worked out in the vertex shaders, so JavaScript only sends a few
   numbers per frame. Returns null when WebGL is unavailable. */
window.createScenes = function createScenes({ ink, onChange }) {
  const $ = s => document.querySelector(s);
  const clamp = (n,min=0,max=1) => Math.max(min, Math.min(max,n));
  const tau = Math.PI * 2;
  if (!window.WebGLRenderingContext) return null;

  /* ── Shaders ─────────────────────────────────────────────────────── */
  // Sample a slowly bending band of light at each particle or line vertex.
  const LIGHT = `precision highp float;
    uniform vec3 ink,view; uniform vec2 prism;
    varying mediump vec3 tone;
    vec3 tint(vec2 at) {
      if (prism.x==0.) return ink;
      vec2 p=at/view.xy;
      float t=prism.y;
      float phase=5.4*p.x+2.*p.y+.84*sin(4.7*p.y+t)+.62*sin(6.*p.x-t*.8)+t;
      float u=.5+.5*cos(phase);
      vec3 sky=vec3(.24,.68,1.), dusk=vec3(.82,.42,.68);
      vec3 ember=vec3(1.,.24,.16), sun=vec3(1.,.86,.39);
      vec3 color=mix(mix(sky,dusk,smoothstep(.02,.38,u)),mix(ember,sun,smoothstep(.67,.99,u)),smoothstep(.32,.67,u));
      if (ink.r<.5) color=(1.-color)*.78;
      return mix(ink,color,prism.x);
    }`;
  const DOT = LIGHT + `
    varying vec4 box;
    void hide() { gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; box=vec4(0.,0.,1.,0.); }
    void put(vec2 at,vec2 size,float alpha) {
      tone=tint(at);
      gl_Position=vec4(at/view.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=ceil(max(size.x,size.y)*view.z)+2.;
      box=vec4(size*view.z*.5,gl_PointSize,min(1.,alpha*(1.+.45*prism.x)));
    }`;
  const DOT_INK = `precision mediump float;
    varying vec3 tone; varying vec4 box;
    void main() {
      vec2 away=abs(gl_PointCoord-.5)*box.z;
      vec2 cover=clamp(box.xy-away+.5,0.,1.)*min(box.xy*2.,1.);
      gl_FragColor=vec4(tone,1.)*(cover.x*cover.y*box.w);
    }`;
  const LINE_INK = `precision mediump float;
    varying vec3 tone; varying vec3 edge;
    void main() { gl_FragColor=vec4(tone,1.)*(clamp(edge.y-abs(edge.x),0.,1.)*edge.z); }`;
  const WAVES = `uniform vec3 waves[3];`;

  // Where a dot sits in the sculpture, and when the pour reaches it.
  const GEAR = `
    attribute vec3 start,dest; attribute vec4 traits; attribute float order;
    uniform vec4 body; uniform vec2 turn; uniform vec4 beat; uniform vec3 cursor;
    vec3 formed() {
      float t=clamp((beat.y-traits.w)/.83,0.,1.);
      return mix(start,dest,t*t*(3.-2.*t));
    }
    // The lowest points let go first. Height does not change as the gear spins.
    float release(vec3 at) { return .22*clamp(.5-at.y*.45,0.,1.)+.12*order; }
    vec4 gear(vec3 at) {
      float lift=sin(beat.y*3.14159), strength=sin(beat.z*3.14159);
      vec3 q=at*(1.+.018*sin(traits.x+beat.x)+lift*.24*cos(traits.x)
        +strength*(.1+.14*sin(traits.x-beat.z*9.)));
      vec2 c=cos(turn), s=sin(turn);
      float dy=q.y*c.x-q.z*s.x, dz=q.y*s.x+q.z*c.x, depth=dz*c.y-q.x*s.y;
      float k=4.4/(4.4+depth);
      vec2 p=body.xy+vec2(q.x*c.y+dz*s.y,dy)*k*body.z;
      vec2 d=p-cursor.xy;
      float fall=max(0.,1.-dot(d,d)/(cursor.z*cursor.z));
      p+=d*fall*fall*beat.w*.86;
      return vec4(p,traits.z*body.w*k,min(.97,(.8-depth*.27)*traits.y));
    }`;
  // A perspective grid of travelling waves. Each tap emits a short radial wave.
  const WATER = `
    attribute vec2 cell;
    uniform vec2 sea,finger; uniform vec3 tide; ${WAVES}
    vec4 water() {
      float u=cell.x, v=cell.y, swell=min(sea.y*.24,72.);
      float cycle=tide.x*.8+tide.y*4.6, z=1./(1.75-v), near=.3+.7*v;
      float base=sea.y*(.24+(z-.57)*.65)+sea.y*.42*(.5-tide.y)*.15;
      float a=v*5.-cycle, b=v*7.+cycle*.63;
      float height=sin(9.*u+a)*.63+cos(16.*u-b)*.38+sin(u*23.+a*.6)*.16;
      vec2 p=vec2(sea.x*.5+u*sea.x*(.87+z*.34)+sin(v*4.+cycle*.24)*22.,
        base+swell*(height*near+(finger.y-.5)*tide.z*(v-.5)*.36)+(finger.x-.5)*tide.z*u*32.);
      float inside=step(0.,p.x)*step(p.x,sea.x);
      vec2 d=p-finger*sea;
      float q=max(0.,1.-dot(d,d)/24000.)*tide.z;
      p+=vec2(d.x*q*.24,-q*q*swell*.9);
      for (int i=0;i<3;i++) {
        vec3 w=waves[i];
        vec2 o=vec2(p.x,base)-w.xy*sea;
        float r=sqrt(o.x*o.x+o.y*o.y*2.1)-w.z*min(sea.x*.75,520.);
        float ring=max(0.,1.-abs(r)/98.);
        p.y+=cos(r*.056)*ring*ring*max(0.,1.-w.z)*swell;
      }
      return vec4(p,(.75+v*1.65)*(.82+.22*height)*inside,.15+.73*near);
    }`;
  const POUR = `attribute vec4 strand; uniform float pour;
    float progress(vec3 at) { return (pour-release(at)-strand.x)/.6; }`;

  const gearDots = DOT + GEAR + POUR + `
    void main() {
      vec3 at=formed();
      if (progress(at)>0.) { hide(); return; }
      vec4 g=gear(at);
      put(g.xy,g.zz,g.w);
    }`;
  const seaDots = DOT + GEAR + WATER + POUR + `
    void main() {
      vec4 w=water();
      if (w.z<=0. || progress(formed())<1.) { hide(); return; }
      put(w.xy,w.zz,w.w);
    }`;
  // Each dot keeps its place in both scenes, so it always knows where it will land.
  const threadDots = DOT + GEAR + WATER + POUR + `
    uniform vec2 gearAt,seaAt; uniform vec4 lane; uniform vec2 fall;
    float ease(float n) { n=clamp(n,0.,1.); return n*n*(3.-2.*n); }
    void main() {
      vec3 at=formed();
      float f=progress(at);
      if (f<=0. || f>=1.) { hide(); return; }
      vec4 g=gear(at), w=water();
      float lands=strand.w*step(.001,w.z), e=ease(f);
      vec2 a=gearAt+g.xy, b=seaAt+w.xy;
      float y=mix(a.y,b.y,e), turn=y*.011-fall.x*.9;
      // Most dots stay near the core and a few drift wide, so the line has no hard edge.
      float x=lane.x+lane.y*(.3*sin(y*.0075+fall.x*.6)+strand.y*cos(turn)-strand.z*sin(turn));
      x=mix(a.x,x,ease((y-a.y)/max(1.,lane.z-a.y)));
      x=mix(x,b.x,ease((y-lane.w)/max(1.,b.y-lane.w)));
      float size=mix(g.z,mix(g.z,w.z,lands),e), tail=size*(1.+2.2*sin(3.14159*f));
      put(vec2(x,y-fall.y+(tail-size)*.5),vec2(size,tail),mix(g.w,w.w*lands,e));
    }`;
  const LINE = LIGHT + `
    varying vec3 edge;
    void line(vec2 at,float side,float width,float alpha) {
      tone=tint(at);
      gl_Position=vec4(at/view.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      float reach=width*view.z*.5+.5;
      edge=vec3(side*(reach+.5),reach,min(1.,alpha*(1.+.45*prism.x))*min(1.,width*view.z));
    }`;
  const strokes = LINE + `
    attribute vec4 mark;
    void main() { line(mark.xy,mark.z,.8,mark.w); }`;
  // A tapering, twisted ribbon. Dots travel along the curves independently.
  const WIND = `
    uniform vec4 wind; uniform vec2 finger; ${WAVES}
    vec2 blown(float u,float offset) {
      float centre=.56+.14*sin(u*6.5+wind.x*.35)+.058*cos(u*10.-wind.x*.5)-wind.y*.18;
      vec2 p=vec2(u,centre+offset+(finger.y-.5)*wind.z*.24*cos((u-finger.x)*6.))*view.xy;
      vec2 d=p-finger*view.xy;
      float push=max(0.,1.-dot(d,d)/20000.)*wind.z*.95;
      return p+vec2(d.y,-d.x)*push;
    }`;
  const windDots = DOT + WIND + `
    attribute vec4 seed;
    void main() {
      float u=fract(seed.x+wind.x*(.018+seed.z*.017)+wind.y*.18), angle=u*9.+wind.x*.46+seed.y*.85;
      float z=seed.z*seed.z*seed.z;
      vec2 p=blown(u,(.055+seed.z*.102)*(seed.y*sin(angle)+.56*cos(angle))+.14*z*z*sin(seed.w+angle));
      for (int i=0;i<3;i++) {
        vec3 w=waves[i];
        p.y+=max(0.,1.-abs(distance(p,w.xy*view.xy)-w.z*360.)/48.)*30.*max(0.,1.-w.z);
      }
      put(p,vec2(.7+1.32*seed.z),(.12+.54*seed.z)*sin(u*3.14159)*wind.w);
    }`;
  const windLines = LINE + WIND + `
    attribute vec3 along;
    vec2 contour(float u) {
      float angle=u*9.+wind.x*.46+along.y*.85;
      return blown(u,.115*(along.y*sin(angle)+.56*cos(angle)));
    }
    void main() {
      vec2 p=contour(along.x), d=normalize(contour(along.x+.004)-p);
      p+=vec2(-d.y,d.x)*along.z*(.34+1./view.z);
      line(p,along.z,.68,(.145-.15*abs(along.y))*wind.w);
    }`;
  // Scroll gathers scattered points into the letters.
  const markDots = DOT + `
    attribute vec2 glyph; attribute vec4 seed;
    uniform vec4 pull; uniform vec2 finger; ${WAVES}
    void main() {
      vec2 p=view.xy*.5+glyph*pull.x+pull.y*view.xy*vec2(.54*seed.y,sin(seed.w+pull.z));
      vec2 d=p-finger*view.xy;
      float near=max(0.,1.-length(d)/70.), push=pull.w*near*near*2.5;
      for (int i=0;i<3;i++) {
        vec3 w=waves[i];
        push+=max(0.,1.-abs(distance(p,w.xy*view.xy)-w.z*240.)/38.)*max(0.,1.-w.z)*.48;
      }
      put(p+d*push,vec2(pull.x*(1.1+seed.z*.53)),.55+.4*seed.z);
    }`;

  /* ── One small WebGL layer per canvas ────────────────────────────── */
  const setters = {5126:'uniform1fv',35664:'uniform2fv',35665:'uniform3fv',35666:'uniform4fv'};
  function createLayer(canvas, sources) {
    const layer = {canvas, w:0, h:0, ratio:1, painted:false};
    let gl, passes, parallel, dead = false;
    // Shaders compile in the background. Nothing waits for them.
    layer.open = () => {
      if (passes || dead || gl?.isContextLost()) return;
      gl = canvas.getContext('webgl',{antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if (!gl) { dead = true; return; }
      parallel = gl.getExtension('KHR_parallel_shader_compile');
      passes = {};
      for (const [name,[vertex,fragment,format]] of Object.entries(sources)) {
        const program = gl.createProgram();
        for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
          const shader = gl.createShader(type);
          gl.shaderSource(shader,source);
          gl.compileShader(shader);
          gl.attachShader(program,shader);
        }
        gl.linkProgram(program);
        passes[name] = {program,format,buffer:gl.createBuffer(),data:null};
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    };
    layer.ready = () => {
      layer.open();
      if (!passes || gl.isContextLost()) return false;
      for (const pass of Object.values(passes)) {
        if (pass.uniforms) continue;
        if (parallel && !gl.getProgramParameter(pass.program,parallel.COMPLETION_STATUS_KHR)) return false;
        if (!gl.getProgramParameter(pass.program,gl.LINK_STATUS)) {
          console.warn('Particles are off:',gl.getProgramInfoLog(pass.program));
          dead = true;
          return false;
        }
        pass.uniforms = {};
        for (let i=0;i<gl.getProgramParameter(pass.program,gl.ACTIVE_UNIFORMS);i++) {
          const {name,type} = gl.getActiveUniform(pass.program,i);
          const at = gl.getUniformLocation(pass.program,name);
          pass.uniforms[name.replace('[0]','')] = value => gl[setters[type]](at,value);
        }
        let offset = 0;
        const stride = pass.format.reduce((n,[,size]) => n+size,0);
        pass.attributes = pass.format.map(([name,size]) => {
          const entry = [gl.getAttribLocation(pass.program,name),size,stride*4,offset*4];
          offset += size;
          return entry;
        }).filter(([at]) => at>=0);
        pass.stride = stride;
      }
      return true;
    };
    layer.resize = (w,h,limit) => {
      const ratio = Math.min(devicePixelRatio || 1,limit);
      Object.assign(layer,{w,h,ratio});
      const cw = Math.round(w*ratio), ch = Math.round(h*ratio);
      if (canvas.width!==cw) canvas.width = cw;
      if (canvas.height!==ch) canvas.height = ch;
    };
    layer.clear = () => {
      if (!layer.painted) return;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      layer.painted = false;
    };
    layer.draw = (name,data,values,{count=data.length/passes[name].stride,mode='POINTS'}={}) => {
      const pass = passes[name];
      gl.useProgram(pass.program);
      gl.bindBuffer(gl.ARRAY_BUFFER,pass.buffer);
      if (pass.data!==data) {
        gl.bufferData(gl.ARRAY_BUFFER,data,pass.data ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
        pass.data = data;
      }
      for (const [at,size,stride,offset] of pass.attributes) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at,size,gl.FLOAT,false,stride,offset);
      }
      const hex = parseInt(ink().slice(1),16);
      const all = {...values,prism:[strength,phase],view:[layer.w,layer.h,layer.ratio],ink:[(hex>>16)/255,(hex>>8&255)/255,(hex&255)/255]};
      for (const key in all) pass.uniforms[key]?.(all[key]);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.drawArrays(gl[mode],0,count);
      layer.painted = true;
    };
    Object.defineProperty(layer,'dead',{get:() => dead || Boolean(gl?.isContextLost())});
    canvas.addEventListener('webglcontextlost',e => { e.preventDefault(); passes = null; layer.painted = false; });
    canvas.addEventListener('webglcontextrestored',() => onChange(true));
    return layer;
  }

  /* ── Points shared by the sculpture, the thread and the ocean ────── */
  const MESH = 4608;
  const levels = [
    {gear:1296,rows:16,cols:94, wind:720, lines:5, ratio:1,   wide:1},
    {gear:2688,rows:24,cols:148,wind:720, lines:5, ratio:1.5, wide:1.25},
    {gear:4608,rows:33,cols:205,wind:1350,lines:11,ratio:2,   wide:1.6}
  ];
  const FORMAT = [['start',3],['dest',3],['traits',4],['order',1],['cell',2],['strand',4]];
  const shapes = {engineering:new Float32Array(MESH*3),development:new Float32Array(MESH*3),design:new Float32Array(MESH*3)};
  const traits = new Float32Array(MESH*4);
  // A coprime stride spreads every quality level across the whole mesh, including all six faces.
  for (let i=0;i<MESH;i++) {
    const index = (i*1789)%MESH;
    const a = Math.floor(index/32)*tau/144, b = (index%32)*tau/32;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const gear = .865+.13*Math.tanh(Math.cos(a*12)*3)+.23*cb;
    const ribbon = .79+.26*Math.cos(a*3)+.145*cb;
    const face = index%6, offset = Math.floor(index/6);
    const u = (offset%32)/31*2-1, v = Math.floor(offset/32)/23*2-1;
    const cube = [[1,u,v],[-1,u,v],[v,1,u],[v,-1,u],[u,v,1],[u,v,-1]][face];
    shapes.engineering.set([gear*ca,gear*sa,.22*sb],i*3);
    shapes.development.set(cube.map(n => n*.74),i*3);
    shapes.design.set([ribbon*ca,ribbon*sa,.52*Math.sin(3*a)+.145*sb],i*3);
    traits.set([a*3+b,.58+.4*Math.sin(a+b),.82+.27*cb,.085*(1+ca)],i*4);
  }
  let start = shapes.engineering, dest = shapes.engineering;
  let cloud = new Float32Array(0), gearCount = 0, seaCount = 0, cloudKey = '';
  function pack() {
    const level = levels[tier];
    gearCount = Math.round(level.gear*(gear.layer.w<460 ? .72 : 1));
    const cols = Math.max(8,Math.min(level.cols,Math.round(sea.layer.w/4))), row = Math.ceil(cols*1.12);
    seaCount = level.rows*row;
    const key = [gearCount,cols,level.rows].join();
    if (key===cloudKey) return;
    cloudKey = key;
    const total = Math.max(gearCount,seaCount);
    cloud = new Float32Array(total*17);
    for (let i=0;i<total;i++) {
      const g = i%gearCount, w = i%seaCount, a = i*2.39996, loose = .12+.88*Math.pow(i*.754878%1,2.4);
      cloud.set(start.subarray(g*3,g*3+3),i*17);
      cloud.set(dest.subarray(g*3,g*3+3),i*17+3);
      cloud.set(traits.subarray(g*4,g*4+4),i*17+6);
      cloud.set([(g*.618034)%1,(w%row-cols*.56)/cols,Math.floor(w/row)/(level.rows-1),
        .05*(i*.381966%1),Math.cos(a)*loose,Math.sin(a)*loose,i<seaCount ? 1 : 0],i*17+10);
    }
  }

  /* ── Scenes ──────────────────────────────────────────────────────── */
  let tier = 1, paused = true;
  const threadCanvas = document.createElement('canvas');
  threadCanvas.className = 'thread';
  threadCanvas.setAttribute('aria-hidden','true');
  $('main').prepend(threadCanvas);
  const hasObservers = 'IntersectionObserver' in window;
  const field = (canvas,sources) => ({
    canvas, layer:createLayer(canvas,sources), shown:!hasObservers,
    x:.5,y:.5,tx:.5,ty:.5,force:0,over:false,waves:[],phase:0,scroll:0
  });
  const dots = vertex => [vertex,DOT_INK,FORMAT];
  const gear = {canvas:$('#sculpture'),shown:!hasObservers,box:$('.discipline-map')};
  gear.layer = createLayer(gear.canvas,{dots:dots(gearDots),lines:[strokes,LINE_INK,[['mark',4]]]});
  const sky = field($('.drift'),{dots:[windDots,DOT_INK,[['seed',4]]],lines:[windLines,LINE_INK,[['along',3]]]});
  const sea = field($('.tide canvas'),{dots:dots(seaDots)});
  const mark = field($('.signature canvas'),{dots:[markDots,DOT_INK,[['glyph',2],['seed',4]]]});
  const thread = {layer:createLayer(threadCanvas,{dots:dots(threadDots)}),on:false,pour:0,phase:0};
  const fields = [sky,sea,mark];
  gear.layer.open();
  if (gear.layer.dead) { threadCanvas.remove(); return null; }
  sky.layer.open();
  // The first view gets the first turn. The rest compile while the page is idle.
  const later = window.requestIdleCallback || (run => setTimeout(run,700));
  later(() => { sea.layer.open(); thread.layer.open(); });

  const seeds = [];
  let seed = 318;
  const random = () => { seed = (seed*16807)%2147483647; return seed/2147483647; };
  for (let i=0;i<1350;i++) seeds.push(random(),random()*2-1,random(),random()*tau);
  const windSeeds = new Float32Array(seeds);
  let contours, contourLines = 0;
  function buildContours() {
    const {lines} = levels[tier];
    if (lines===contourLines) return;
    contourLines = lines;
    const out = [];
    for (let line=0;line<lines;line++) {
      const v = line/(lines-1)-.5;
      for (let j=0;j<100;j++) {
        const a = j/100, b = (j+1)/100;
        out.push(a,v,-1, a,v,1, b,v,-1, b,v,-1, a,v,1, b,v,1);
      }
    }
    contours = new Float32Array(out);
  }
  // Rasterize the wordmark once.
  let glyph;
  function buildGlyph() {
    const mask = document.createElement('canvas');
    mask.width = 240; mask.height = 110;
    const pen = mask.getContext('2d',{willReadFrequently:true});
    pen.font = '100px Georgia,serif';
    pen.textAlign = 'center';
    pen.fillText('NK.',120,90);
    const pixels = pen.getImageData(0,0,240,110).data, out = [];
    for (let y=0,i=0;y<110;y+=2) for (let x=0;x<240;x+=2) {
      if (pixels[(y*240+x)*4+3]<=90) continue;
      const s = (i++%1350)*4;
      out.push(x-120,y-55,seeds[s],seeds[s+1],seeds[s+2],seeds[s+3]);
    }
    glyph = new Float32Array(out);
  }

  // The sculpture's own motion.
  const spin = {x:.55,y:.12,tx:.55,ty:.12,elapsed:0,blend:1,pulse:1,hover:0,inside:false,cx:0,cy:0,pointer:null};
  const links = [...document.querySelectorAll('.scene-project')];
  const anchors = [[-.68,-.08,0],[.61,.42,.12]];
  let ends = [];
  function measureLinks() {
    ends = links.map((link,i) => [link.offsetLeft+(i ? 0 : link.offsetWidth),link.offsetTop+link.offsetHeight/2]);
  }
  gear.canvas.addEventListener('pointerdown',e => {
    if (paused || !e.isPrimary || e.button!==0) return;
    Object.assign(spin,{pointer:e.pointerId,travel:0,px:e.clientX,py:e.clientY,inside:false});
    gear.canvas.setPointerCapture(e.pointerId);
  });
  gear.canvas.addEventListener('pointermove',e => {
    if (paused) return;
    if (spin.pointer===null) {
      spin.inside = e.pointerType==='mouse';
      spin.cx = e.offsetX; spin.cy = e.offsetY;
    } else if (spin.pointer===e.pointerId) {
      const dx = e.clientX-spin.px, dy = e.clientY-spin.py;
      spin.travel += Math.abs(dx)+Math.abs(dy);
      spin.ty += dx*.009; spin.tx += dy*.009;
      spin.px = e.clientX; spin.py = e.clientY;
    }
  });
  gear.canvas.addEventListener('pointerleave',() => { spin.inside = false; });
  gear.canvas.addEventListener('pointerup',e => {
    if (spin.pointer===e.pointerId && spin.travel<6 && !paused) spin.pulse = 0;
  });
  gear.canvas.addEventListener('lostpointercapture',e => { if (spin.pointer===e.pointerId) spin.pointer = null; });

  function follow(target,element) {
    function move(e) {
      if (paused || !tier) return;
      const box = target.canvas.getBoundingClientRect();
      target.tx = clamp((e.clientX-box.left)/box.width);
      target.ty = clamp((e.clientY-box.top)/box.height);
      target.over = true;
    }
    const leave = () => { target.over = false; };
    element.addEventListener('pointermove',move,{passive:true});
    element.addEventListener('pointerdown',e => {
      if (paused || !tier) return;
      move(e);
      target.waves.push({x:target.tx,y:target.ty,t:0});
      if (target.waves.length>3) target.waves.shift();
      onChange();
    },{passive:true});
    element.addEventListener('pointerleave',leave);
    element.addEventListener('pointercancel',leave);
    element.addEventListener('pointerup',e => { if (e.pointerType!=='mouse') leave(); });
  }
  follow(sky,$('#home'));
  follow(sea,sea.canvas);
  follow(mark,$('.signature'));

  // Fields share these. Unused waves have already ended.
  const ripples = f => [0,1,2].flatMap(i => f.waves[i] ? [f.waves[i].x,f.waves[i].y,f.waves[i].t] : [0,0,1]);
  const gearValues = spread => {
    const {w,h} = gear.layer, level = levels[tier];
    return {
      body:[w*.52,h*.45,Math.min(w/3.85,h/3.95),(w<460 ? 1.65 : 2.12)*(MESH/level.gear)**.25],
      turn:[spin.x+spread,spin.y+spread*2], beat:[spin.elapsed,spin.blend,spin.pulse,spin.hover],
      cursor:[spin.cx,spin.cy,Math.max(1,Math.min(90,w*.21))], pour:[thread.on ? thread.pour : -1]
    };
  };
  const seaValues = () => ({
    sea:[sea.layer.w,sea.layer.h], finger:[sea.x,sea.y], tide:[sea.phase,sea.scroll,sea.force], waves:ripples(sea)
  });

  // The rings and the two lines that tie the projects to the sculpture.
  function drawLines(values,spread) {
    const hold = thread.on ? Math.max(0,1-thread.pour/.3) : 1;
    if (!hold) return;
    const [cx,cy,scale] = values.body, reach = .4+1/gear.layer.ratio, out = [], specks = [];
    const segment = (ax,ay,bx,by,alpha) => {
      const d = Math.hypot(bx-ax,by-ay)||1, nx = -(by-ay)/d*reach, ny = (bx-ax)/d*reach;
      out.push(ax-nx,ay-ny,-1,alpha, ax+nx,ay+ny,1,alpha, bx-nx,by-ny,-1,alpha,
        bx-nx,by-ny,-1,alpha, ax+nx,ay+ny,1,alpha, bx+nx,by+ny,1,alpha);
    };
    const speck = (x,y,r,alpha) => { for (let i=-r;i<r;i+=.8) segment(x-r,y+i+.4,x+r,y+i+.4,alpha); };
    for (let ring=0;ring<2;ring++) {
      const r = scale*(1.5+ring*.13), flat = ring ? .32 : .64;
      const tilt = (ring ? -.36 : .24)+Math.sin(spin.elapsed*.15)*.1, c = Math.cos(tilt), s = Math.sin(tilt);
      const at = a => { const x = r*Math.cos(a), y = r*flat*Math.sin(a); return [cx+x*c-y*s,cy+x*s+y*c]; };
      for (let i=0;i<96;i++) segment(...at(i/96*tau),...at((i+1)/96*tau),(ring ? .095 : .17)*hold);
      specks.push([...at(spin.elapsed*(ring ? -.36 : .23)+ring*2),1.6,.85*hold]);
    }
    const [tx,ty] = values.turn, ax = Math.cos(tx), bx = Math.sin(tx), ay = Math.cos(ty), by = Math.sin(ty);
    anchors.forEach(([x,y,z],i) => {
      if (!ends[i]) return;
      const dz = y*bx+z*ax, k = scale*4.4/(4.4+dz*ay-x*by);
      const sx = cx+(x*ay+dz*by)*k, sy = cy+(y*ax-z*bx)*k;
      segment(sx,sy,ends[i][0],ends[i][1]+(i ? 42 : -42)*spread,.26*hold);
      specks.push([sx,sy,1.7,.8*hold]);
    });
    specks.forEach(s => speck(...s));
    gear.layer.draw('lines',new Float32Array(out),{},{mode:'TRIANGLES'});
  }

  let waiting = false;
  function usable(layer) {
    if (layer.dead) return false;
    if (layer.ready()) return true;
    waiting = !layer.dead;
    return false;
  }
  function drawGear(spread) {
    if (!gear.shown || !gear.layer.w || !usable(gear.layer)) return;
    gear.layer.clear();
    if (thread.on && thread.pour>.4) return;
    const values = gearValues(spread);
    gear.layer.draw('dots',cloud,values,{count:gearCount});
    drawLines(values,spread);
  }
  function drawSky() {
    if (!sky.shown || !sky.layer.w || !usable(sky.layer)) return;
    buildContours();
    const values = {wind:[sky.phase,sky.scroll,sky.force,sky.layer.w<=760 ? .85 : 1],finger:[sky.x,sky.y],waves:ripples(sky)};
    sky.layer.clear();
    sky.layer.draw('lines',contours,values,{mode:'TRIANGLES'});
    sky.layer.draw('dots',windSeeds,values,{count:levels[tier].wind});
  }
  function drawSea() {
    if (!sea.shown || !sea.layer.w || !usable(sea.layer)) return;
    sea.layer.clear();
    sea.layer.draw('dots',cloud,{...gearValues(0),...seaValues(),pour:[thread.on ? thread.pour : 9]},{count:seaCount});
  }
  function drawMark() {
    if (!mark.shown || !mark.layer.w || !usable(mark.layer)) return;
    if (!glyph) buildGlyph();
    mark.layer.clear();
    mark.layer.draw('dots',glyph,{
      pull:[Math.min(mark.layer.w/210,mark.layer.h/104),paused ? 0 : (1-mark.scroll)**2,mark.phase,mark.force],
      finger:[mark.x,mark.y],waves:ripples(mark)
    });
  }
  const pouring = () => thread.on && thread.pour>0 && thread.pour<1;
  function drawThread(y,spread) {
    const show = pouring();
    // A hidden canvas costs the compositor nothing.
    if (threadCanvas.hidden===show) threadCanvas.hidden = !show;
    if (!show || !usable(thread.layer)) return;
    thread.layer.clear();
    thread.layer.draw('dots',cloud,{...gearValues(spread),...seaValues(),pour:[thread.pour],
      gearAt:thread.gearAt,seaAt:thread.seaAt,lane:thread.lane,fall:[thread.phase,y]});
  }

  function measure(y) {
    const level = levels[tier], page = document.documentElement;
    for (const [layer,limit] of [[gear.layer,level.ratio],[sky.layer,level.wide],[sea.layer,level.wide],[mark.layer,level.wide]]) {
      layer.resize(layer.canvas.clientWidth,layer.canvas.clientHeight,limit);
    }
    threadCanvas.hidden = false;
    const w = page.clientWidth, h = threadCanvas.clientHeight;
    thread.layer.resize(w,h,level.wide);
    threadCanvas.hidden = !pouring();
    measureLinks();
    pack();
    const g = gear.canvas.getBoundingClientRect(), s = sea.canvas.getBoundingClientRect();
    const intro = $('.about-intro').getBoundingClientRect(), copy = $('.about-intro>div').getBoundingClientRect();
    thread.from = Math.max(24,g.top+y+g.height*.45-innerHeight*.5);
    thread.to = s.top+y+s.height*.5-innerHeight*.62;
    // Very tall windows show both ends at once. There is no distance to travel, so keep them separate.
    thread.on = !paused && !thread.layer.dead && g.width>0 && thread.to-thread.from>260;
    thread.gearAt = [g.left,g.top+y];
    thread.seaAt = [s.left,s.top+y];
    // Fall between the headline and the copy. Without a gap, follow the empty right margin.
    const left = intro.left+$('.about-intro h2 em').offsetWidth, gap = copy.left-left, margin = w-intro.right;
    const beside = copy.top<intro.top+intro.height*.5 && gap>90;
    thread.lane = [beside ? left+gap*.56 : w-margin*.5,beside ? Math.min(44,gap*.23) : Math.min(16,margin*.3),
      intro.top+y-30,intro.bottom+y-70];
  }
  function step(dt) {
    const glide = rate => 1-Math.exp(-dt*rate);
    if (gear.shown || pouring()) {
      const k = glide(spin.pointer===null ? 9 : 19);
      spin.elapsed += dt;
      spin.blend = Math.min(1,spin.blend+dt/.92);
      spin.pulse = Math.min(1,spin.pulse+dt/.82);
      if (spin.pointer===null) spin.ty += dt*.125;
      spin.x += (spin.tx-spin.x)*k;
      spin.y += (spin.ty-spin.y)*k;
      spin.hover += ((spin.inside && tier ? 1 : 0)-spin.hover)*k;
      thread.phase += dt;
    }
    // Eco moves the water and wind with the scroll only.
    if (!tier) return;
    for (const f of fields) {
      if (!f.shown && !(f===sea && pouring())) continue;
      f.phase += dt;
      f.x += (f.tx-f.x)*glide(7.8);
      f.y += (f.ty-f.y)*glide(7.8);
      f.force += ((f.over ? 1 : 0)-f.force)*glide(6.3);
      for (const wave of f.waves) wave.t += dt*.72;
      if (f.waves[0]?.t>1) f.waves.shift();
    }
  }
  let strength = document.documentElement.hasAttribute('data-prism') ? 1 : 0, phase = 0;
  const markBusy = () => strength>0 || mark.over || mark.force>.002 || mark.waves.length>0;
  const pourAt = y => thread.on ? clamp((y-thread.from)/(thread.to-thread.from)) : 0;
  // Advance by dt seconds and paint what the reader can see. `all` repaints still scenes too.
  function frame(dt,y,spread,all) {
    waiting = false;
    const wasColored = strength>0;
    const goal = document.documentElement.hasAttribute('data-prism') ? 1 : 0;
    if (paused || !tier || !dt) strength = goal;
    else strength += (goal-strength)*(1-Math.exp(-dt*6));
    if (Math.abs(goal-strength)<.002) strength=goal;
    if (strength && tier) phase=(phase + dt*.82) % (Math.PI*10);
    thread.pour = pourAt(y);
    if (dt) step(dt);
    drawGear(spread);
    if (tier || all) { drawSky(); drawSea(); }
    if (all || markBusy() || wasColored) drawMark();
    drawThread(y,spread);
  }
  function setShape(name) {
    // Continue from wherever each dot is now, even halfway through the last change.
    const from = new Float32Array(MESH*3);
    for (let i=0;i<MESH;i++) {
      const t = clamp((spin.blend-traits[i*4+3])/.83), e = t*t*(3-2*t);
      for (let j=i*3;j<i*3+3;j++) from[j] = start[j]+(dest[j]-start[j])*e;
    }
    start = from;
    dest = shapes[name];
    spin.blend = paused ? 1 : 0;
    if (!paused) spin.ty += .45;
    cloudKey = '';
    pack();
    measureLinks();
    onChange();
  }
  function setMode(level,stop) {
    tier = level;
    paused = stop;
    if (paused || !tier) for (const f of fields) { f.over = false; f.force = 0; f.waves.length = 0; }
    if (paused) Object.assign(spin,{blend:1,pulse:1,hover:0,inside:false,pointer:null});
  }
  if (hasObservers) {
    const seen = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        const scene = target===gear.canvas ? gear : fields.find(f => f.canvas===target);
        scene.shown = isIntersecting;
        if (!isIntersecting && scene.waves) { scene.over = false; scene.waves.length = 0; }
      }
      onChange();
    });
    for (const scene of [gear,...fields]) seen.observe(scene.canvas);
  }
  return {
    measure, frame, setMode, setShape, fields:{sky,sea,mark},
    pulse() { if (!paused) spin.pulse = 0; },
    get waiting() { return waiting; },
    get busy() { return gear.shown || pouring() || (tier>0 && (sky.shown || sea.shown || (mark.shown && markBusy()))); }
  };
};
