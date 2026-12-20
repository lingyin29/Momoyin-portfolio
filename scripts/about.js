'use strict';

(() => {
  const section = $('#about');
  const touch = $('.touch-slot');
  const click = $('.jelly-click');
  const slot = $('.play-slot');
  const runner = slot.querySelector('button');
  const stage = $('.balloon-stage');
  const skills = [
    ['Figma','#ff31b0','#b00084'],
    ['UI/UX','#f4ffa5','#c1c86a'],
    ['3D','#ffd3ea','#ff31b0']
  ];

  function fleck(parent,x,y,size,color,kind,frames,duration) {
    if (motion.matches) return;
    const dot = document.createElement('span');
    dot.className = 'fleck ' + kind;
    dot.style.cssText = `left:${x-size/2}px;top:${y-size/2}px;width:${size}px;height:${size}px;--fill:${color}`;
    parent.append(dot);
    dot.animate(frames,{duration,easing:'ease-out'}).onfinish = () => dot.remove();
  }
  function burst(parent,x,y,r,color) {
    const pop = parent === stage;
    if (pop) fleck(parent,x,y,2*r,color,'ring',[
      {transform:'scale(.6)'},{transform:'scale(1.6)',opacity:0}
    ],360);
    const count = pop ? 15 : 10;
    for (let i=0;i<count;i++) {
      const a = i*2*Math.PI/count, d = r*(1.25+Math.random());
      const dx = d*Math.cos(a), dy = d*Math.sin(a)*(pop ? 1 : .65);
      fleck(parent,x,y,r*(.1+Math.random()*.16),color || skills[i%2][1],pop ? '' : 'spark',[
        {transform:`translate(${dx*.45}px,${dy*.45}px) scale(.3)`},
        {transform:`translate(${dx*.8}px,${dy*.8}px) scale(1.2)`,offset:.4},
        {transform:`translate(${dx}px,${dy+r*.4}px) rotate(120deg) scale(.1)`,opacity:0}
      ],420+Math.random()*180);
    }
  }

  let lastTouch = -Infinity, hide;
  function flinch() {
    if (performance.now()-lastTouch < 220) return;
    lastTouch = performance.now();
    clearTimeout(hide);
    touch.classList.add('reacting');
    hide = setTimeout(() => touch.classList.remove('reacting'),1100);
    if (motion.matches) return;
    touch.querySelector('button').animate([
      'none','translateX(-3px) scale(1.18,.65)','translateX(3px) scale(.85,1.22)',
      'translateX(-2px) scale(1.07,.92)','none'
    ].map(transform=>({transform})),380);
    const bubble = touch.querySelector('span');
    bubble.getAnimations().forEach(a=>a.cancel());
    bubble.animate([
      {transform:'scale(.2)',opacity:0},{transform:'scale(1.18)',opacity:1,offset:.13},
      {transform:'scale(.94)',offset:.22},{transform:'scale(1)',offset:.3},
      {opacity:1,offset:.84},{transform:'translateY(-10px)',opacity:0}
    ],1300);
  }
  touch.onpointerenter = e => { if (e.pointerType === 'mouse') flinch(); };
  touch.onclick = flinch;
  click.onclick = () => {
    if (motion.matches) return;
    click.animate(['scale(1.12,.72)','scale(.9,1.19)','scale(1.06,.92)','scale(.98,1.04)','none']
      .map(transform=>({transform})),410);
    burst(click,click.offsetWidth/2,click.offsetHeight/2,click.offsetWidth*.37);
  };

  runner.onclick = async () => {
    if (slot.classList.contains('away')) return;
    if (motion.matches) {
      runner.style.color = 'var(--pink)';
      setTimeout(()=>runner.style.color='',400);
      return;
    }
    slot.classList.add('away');
    const dust = () => fleck(slot,runner.getBoundingClientRect().left-slot.getBoundingClientRect().left,
      slot.offsetHeight*1.32,8+Math.random()*10,'#ffd3ea','',[
        {transform:'scale(.4)'},{transform:'translate(-24px,-12px) scale(1.6)',opacity:0}
      ],390);
    const trail = setInterval(dust,65);
    // Transforms keep the word's original inline advance throughout the trip.
    const trip = runner.animate([
      {transform:'scaleY(.86)',offset:0},
      {transform:'translateY(.16em) skewX(-14deg)',offset:.035},
      {transform:'translate(110vw,.16em) skewX(-14deg)',offset:.16},
      {transform:'translate(110vw,.16em) skewX(12deg)',offset:1}
    ],{duration:5000,fill:'forwards'});
    setTimeout(()=>clearInterval(trail),800);
    await trip.finished;
    slot.classList.add('returning');
    trip.cancel();
    const back = runner.animate([
      {transform:'translate(110vw,.16em) skewX(12deg)'},
      {transform:'translate(1.35em,.16em) skewX(12deg)',offset:.45},
      {transform:'translate(1.25em,.2em) scale(1.18,.62)',offset:.54,easing:'ease-out'},
      {transform:'translate(.65em,-.94em) rotate(-9deg)',offset:.7,easing:'ease-in'},
      {transform:'scale(1.2,.68)',offset:.86},
      {transform:'scale(.91,1.14)',offset:.93},{transform:'none'}
    ],1100);
    setTimeout(()=>slot.classList.add('landing'),946);
    await back.finished;
    slot.classList.remove('away','returning','landing');
  };

  if (!window.Matter) { stage.hidden = true; return; }
  const {Engine,Bodies,Body,Composite,Constraint,Events} = Matter;
  const engine = Engine.create({enableSleeping:true});
  const canvas = stage.querySelector('canvas');
  let studio;
  if (window.THREE) {
    try { studio = Jelly.renderer(canvas); } catch { canvas.hidden = true; }
  }
  const balloons = [], words = [];
  let width, height, radius, unit, walls = [], drag, respawn = 0, clearCanvas = false;

  function resize() {
    const oldW = width, oldH = height, oldUnit = unit;
    if (!stage.clientWidth || !stage.clientHeight) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (oldW === width && oldH === height) return;
    release();
    radius = Math.min(width*.137,height*.133,115);
    unit = clamp(width/23,14,32);
    studio?.resize(width,height);
    Composite.remove(engine.world,walls);
    walls = [[width/2,height+50,width+200,100],[width/2,-50,width+200,100],
      [-50,height/2,100,height],[width+50,height/2,100,height]]
      .map(args=>Bodies.rectangle(...args,{isStatic:true}));
    Composite.add(engine.world,walls);
    for (const word of words) {
      const b = word.body;
      Body.scale(b,unit/oldUnit,unit/oldUnit);
      Matter.Sleeping.set(b,false);
      const halfW = (b.bounds.max.x-b.bounds.min.x)/2;
      const halfH = (b.bounds.max.y-b.bounds.min.y)/2;
      Body.setPosition(b,{x:clamp(b.position.x*width/oldW,halfW,width-halfW),
        y:clamp(b.position.y*height/oldH,halfH,height-halfH)});
      sizeWord(word);
    }
    for (const balloon of balloons) balloon.y *= height/oldH;
  }

  function sizeWord({el,ratio}) {
    el.style.width = unit*ratio+'px';
    el.style.height = unit*2.14+'px';
    el.style.fontSize = unit+'px';
  }
  function release() {
    if (!drag) return;
    Composite.remove(engine.world,drag.joint);
    drag = null;
  }
  function drop(index,x,y) {
    if (words.length >= 9) {
      for (const old of words.splice(0,3)) {
        if (drag?.word === old) release();
        Composite.remove(engine.world,old.body);
        if (motion.matches) old.el.remove();
        else old.el.animate([{scale:1},{scale:1.12},{scale:0,opacity:0}],260).onfinish=()=>old.el.remove();
      }
    }
    const [name,color,lip] = skills[index];
    const ratio = index === 2 ? 3.1 : 4.65;
    const body = Bodies.rectangle(x,y,ratio*unit,2.14*unit,{
      chamfer:{radius:unit},restitution:.62,friction:.38,frictionAir:.009
    });
    Body.setAngularVelocity(body,(Math.random()-.5)*.15);
    Body.setVelocity(body,{x:(Math.random()-.5)*3,y:0});
    Composite.add(engine.world,body);
    const el = document.createElement('button');
    el.className = 'skill-pill';
    el.textContent = name;
    el.style.cssText = `--fill:${color};--lip:${lip}`;
    const word = {body,el,ratio,squash:0};
    body.plugin.word = word;
    words.push(word);
    sizeWord(word);
    stage.append(el);
    drawWord(word);
    el.onpointerdown = e => {
      if (drag || e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      const rect = stage.getBoundingClientRect();
      const point = {x:e.clientX-rect.left,y:e.clientY-rect.top};
      Matter.Sleeping.set(body,false);
      const joint = Constraint.create({pointA:point,bodyB:body,
        pointB:{x:point.x-body.position.x,y:point.y-body.position.y},
        length:0,stiffness:.22,damping:.14});
      Composite.add(engine.world,joint);
      drag = {joint,word,id:e.pointerId,start:point,moved:false};
    };
    el.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const rect = stage.getBoundingClientRect();
      drag.joint.pointA = {x:clamp(e.clientX-rect.left,unit,width-unit),y:clamp(e.clientY-rect.top,unit,height-unit)};
      const {x,y} = drag.joint.pointA;
      if (Math.hypot(x-drag.start.x,y-drag.start.y)>4) drag.moved = true;
    };
    function poke() {
      Matter.Sleeping.set(body,false);
      Body.setVelocity(body,{x:(Math.random()-.5)*7,y:-10});
      Body.setAngularVelocity(body,.13);
      word.squash = .24;
    }
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => {
      if (drag?.id !== e.pointerId) return;
      if (e.type === 'pointerup' && !drag.moved) poke();
      release();
    };
    el.onclick = e => { if (e.detail === 0) poke(); };
  }
  Events.on(engine,'collisionStart',({pairs})=>{
    for (const {bodyA,bodyB} of pairs) {
      for (const b of [bodyA,bodyB]) {
        if (b.plugin.word && b.speed>3) b.plugin.word.squash = Math.min(.26,b.speed*.016);
      }
    }
  });
  function drawWord(word) {
    const {body,el} = word;
    const s = motion.matches ? 0 : drag?.word === word ? .15 : word.squash;
    el.style.transform = `translate(${body.position.x}px,${body.position.y}px) translate(-50%,-50%) rotate(${body.angle}rad) scale(${1+s},${1-s})`;
  }

  // Keep one reusable mesh, knot and flexible string per color.
  function makeBalloon([label,color],index) {
    const el = document.createElement('button');
    el.className = 'balloon-hit';
    el.setAttribute('aria-label','Pop ' + label + ' balloon');
    const balloon = {el,index};
    el.onclick = () => pop(balloon);
    if (!studio) {
      el.style.background = 'radial-gradient(ellipse at 30% 18%,white,transparent 19%),'+color;
      el.style.boxShadow = 'inset 0 -12px 18px #3b041833';
      return balloon;
    }
    const group = new THREE.Group();
    const geo = new THREE.SphereGeometry(1,48,36);
    const p = geo.attributes.position;
    for (let i=0;i<p.count;i++) {
      const y = p.getY(i), taper = 1+.16*y;
      p.setXYZ(i,p.getX(i)*taper,y*1.18,p.getZ(i)*taper);
    }
    geo.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({
      transparent:true,
      uniforms:{dye:{value:new THREE.Color(color).convertLinearToSRGB()},roughness:{value:Jelly.roughness}},
      vertexShader:`
        varying vec3 N;
        void main(){
          N=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        ${Jelly.studioShader}
        varying vec3 N;
        uniform vec3 dye;
        void main(){
          vec3 n=normalize(N);
          float rim=pow(1.-max(0.,n.z),2.);
          vec3 c=jellyDye(dye,n,18.);
          float glint=smoothstep(.979,.999,dot(n,normalize(vec3(-.36,.55,.76))));
          gl_FragColor=vec4(mix(c,vec3(1.),min(.96,jellyShine(n)+glint*.78+rim*.25)),.91+.08*rim);
        }`
    });
    const shell = new THREE.Mesh(geo,mat);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(.095,.16,16),mat);
    knot.position.y = -1.22;
    const thread = new THREE.BufferGeometry();
    thread.setAttribute('position',new THREE.BufferAttribute(new Float32Array(25*3),3));
    const line = new THREE.Line(thread,new THREE.LineBasicMaterial({color:0x3b0418,transparent:true,opacity:.48}));
    line.frustumCulled = false;
    group.add(shell,knot,line);
    studio.scene.add(group);
    group.visible = false;
    return Object.assign(balloon,{group,thread});
  }

  const pool = skills.map(makeBalloon);
  function spawn(first = false) {
    for (const b of pool) {
      b.y = first ? height*[.51,.31,.64][b.index] : height+radius*(1.2+b.index*.65);
      b.el.disabled = !first;
      stage.append(b.el);
      if (b.group) b.group.visible = true;
      balloons.push(b);
    }
  }
  function pop(b) {
    const i = balloons.indexOf(b);
    if (i < 0) return;
    balloons.splice(i,1);
    const focused = document.activeElement === b.el;
    b.el.remove();
    if (b.group) b.group.visible = false;
    burst(stage,b.x,b.y,radius,skills[b.index][1]);
    drop(b.index,b.x,b.y);
    if (focused) words.at(-1).el.focus({preventScroll:true});
    if (!balloons.length) {
      respawn = 3.5;
      clearCanvas = true;
    }
  }

  function float(b,dt,time) {
    const phase = time*1.6+b.index*2.3;
    const sway = motion.matches ? 0 : Math.sin(phase);
    b.x = width*(.18+.32*b.index)+radius*.2*sway;
    if (!motion.matches || b.y > height*[.51,.31,.64][b.index]) {
      b.y -= dt*height/(9+b.index*1.4);
    }
    if (b.y <= radius*1.24) { pop(b); return; }
    b.el.disabled = b.y > height-unit*1.1;
    const r = radius*(1+.025*sway);
    b.el.style.width = 2*r+'px';
    b.el.style.height = 2.36*radius+'px';
    b.el.style.transform = `translate(${b.x-r}px,${b.y-1.18*radius}px)`;
    if (!studio) return;
    b.group.position.set(b.x,-b.y,0);
    b.group.scale.set(r,radius*(1-.025*sway),radius);
    b.group.rotation.z = sway*.08;
    const points = b.thread.attributes.position;
    for (let i=0;i<points.count;i++) {
      const t = i/(points.count-1);
      points.setXYZ(i,.19*t*Math.sin(phase-6*t),-1.28-1.75*t,-.05);
    }
    points.needsUpdate = true;
  }

  let frame, last, time = 0, debt = 0, visible = false;
  function tick(now) {
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    time += dt;
    if (!balloons.length && (respawn -= dt) <= 0) spawn();
    for (let i=balloons.length-1;i>=0;i--) float(balloons[i],dt,time);
    if (studio && (balloons.length || clearCanvas)) {
      studio.draw();
      clearCanvas = false;
    }
    debt += dt;
    while (debt >= 1/60) {
      for (const {body} of words) {
        if (body.speed > 25) Body.setSpeed(body,25);
      }
      Engine.update(engine,1000/60);
      debt -= 1/60;
    }
    for (const word of words) {
      word.squash *= Math.exp(-15*dt);
      drawWord(word);
    }
    frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    if (visible === entry.isIntersecting) return;
    visible = entry.isIntersecting;
    if (visible) {
      resize();
      if (!last) spawn(true);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      release();
    }
  }).observe(stage);
})();
