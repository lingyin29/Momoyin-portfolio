'use strict';

(async () => {
  // HTML, links and dialogs are independent of WebGL.
  await Promise.race([
    Promise.allSettled([document.fonts.load('700 26px Satoshi'),document.fonts.load('500 18px Satoshi'),document.fonts.load('44px "Instrument Serif"')]),
    new Promise(resolve=>setTimeout(resolve,2500))
  ]);
  if(!window.THREE || !window.Matter)return flatPortfolio();
  let stage;
  try {stage=Jelly.renderer($('#playground'));}
  catch {return flatPortfolio();}
  const {Engine,Composite,Bodies,Body,Events,Sleeping}=Matter;
  const engine=Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:7});
  const tube=buildTube(stage.scene);
  const button=$('#squeeze'),hint=$('#hint'),shadow=$('#shadow');
  button.hidden=hint.hidden=false;
  const pieces=[],melting=[],drops=[];
  let width,height,scale,stacked,nozzle,controlsBottom,limit;
  let current=0,order=0,held=false,automatic=false,visible=false,dirty=true;
  let squeezePointer=null,drag=null,remaining=0,shotIn=0,started=false;
  let elapsed=0,lastTime=0,frame=0;
  const STEP=1/60;
  const rectInHero=el=>{
    const a=el.getBoundingClientRect(),b=hero.getBoundingClientRect();
    return {x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height};
  };
  const nextItem=i=>i%2===0 ? projects[i/2%projects.length] : facts[Math.floor(i/2)%facts.length];

  function layout(){
    const widthNow=hero.clientWidth,heightNow=hero.clientHeight;
    if(widthNow===width && heightNow===height) return;
    const old=pieces.map(p=>({item:p.item,tint:p.tint}));
    endGrab();
    for(const p of [...pieces,...melting]) {p.view.remove();p.hit.remove();}
    pieces.length=melting.length=0;
    for(const d of drops)stage.scene.remove(d.mesh);
    drops.length=0;
    Composite.clear(engine.world,false);
    Engine.clear(engine);
    width=widthNow;height=heightNow;stacked=width<1000;
    stage.resize(width,height);
    const pad=parseFloat(getComputedStyle(hero).paddingLeft);
    const buttons=rectInHero($('.actions')),nav=rectInHero($('nav'));
    controlsBottom=buttons.y+buttons.h;
    scale=stacked ? clamp(Math.min(width/710,height/1340),.44,.91) :
      clamp(Math.min(width/1330,height/760),.74,1.44);
    limit=width*height*.18;
    const room=height-controlsBottom;
    const size=stacked ? Math.min((width-2*pad)/534,(room-Math.min(244*scale+33,room*.45)-20)/370) :
      Math.min((width*.49)/522,(height*.51)/299);
    const x=stacked ? (width-size*500)/2 : width-pad-524*size;
    const y=stacked ? controlsBottom+Math.max(20,(room-size*370-206*scale)*.27)+size*297 :
      Math.max(nav.h+4,height*.135)+size*297;
    nozzle={x,y,size};
    tube.place(x,y,size);
    Object.assign(shadow.style,{left:x+202*size+'px',top:y+80*size+'px',width:453*size+'px'});
    const hintX=Math.min(width-hint.offsetWidth*.55-pad,x+(stacked && width<560 ? 466:390)*size);
    const arrowX=hintX-hint.offsetWidth*.45;
    const hintY=y+100*size-.38*(arrowX-x)+clamp(14*size,10,26);
    Object.assign(hint.style,{left:hintX+'px',top:hintY+'px'});
    const wall=(x,y,w,h,settings={})=>Bodies.rectangle(x,y,w,h,{isStatic:true,friction:.3,...settings});
    const walls=[
      wall(width/2,height+49,width+200,100),wall(width/2,-50,width+200,100),
      wall(-50,height/2,100,height+100),wall(width+50,height/2,100,height+100)
    ];
    // A single collider protects the copy, including the gaps between the lines.
    const title=rectInHero($('h1')),para=rectInHero($('.intro p'));
    const edge=Math.max(buttons.x+buttons.w,title.x+title.w,para.x+para.w)+5;
    const roof=stacked ? width+12 : edge;
    walls.push(wall(roof/2,controlsBottom/2,roof,controlsBottom+6,{friction:0,label:'copy'}));
    Composite.add(engine.world,walls);
    engine.gravity.y=1.62*scale;
    if(old.length) settle(old);
    wake();
  }

  function wake() {
    dirty=true;
    if(visible && !frame) {lastTime=performance.now();frame=requestAnimationFrame(loop);}
  }
  function melt(p) {
    if(drag?.piece===p)endGrab();
    Composite.remove(engine.world,p.body);
    p.hit.remove();
    pieces.splice(pieces.indexOf(p),1);
    p.view.uniforms.hasLabel.value=false;
    p.life=1;
    melting.push(p);
  }

  function attachPointer(p) {
    const {hit,body,view}=p;
    hit.addEventListener('pointerdown',e=>{
      if(e.button!==0 || drag) return;
      e.preventDefault();
      hit.setPointerCapture(e.pointerId);
      const r=hero.getBoundingClientRect();
      const x=e.clientX-r.left,y=e.clientY-r.top;
      const dx=x-body.position.x,dy=y-body.position.y;
      const c=Math.cos(body.angle),s=Math.sin(body.angle);
      view.grab((c*dx+s*dy)/scale,(s*dx-c*dy)/scale);
      view.order(++order);
      hit.style.zIndex=order;
      drag={piece:p,id:e.pointerId,x,y,fromX:x,fromY:y,dx,dy,vx:0,vy:0,t:e.timeStamp,moved:false};
      Sleeping.set(body,false);
      wake();
    });
    hit.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId || drag.piece!==p)return;
      const r=hero.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const dt=Math.max(6,e.timeStamp-drag.t);
      if(Math.hypot(x-drag.fromX,y-drag.fromY)>5)drag.moved=true;
      drag.vx=.42*drag.vx+.58*(x-drag.x)*1000/dt;
      drag.vy=.42*drag.vy+.58*(y-drag.y)*1000/dt;
      Object.assign(drag,{x,y,t:e.timeStamp});
      wake();
    });
    hit.addEventListener('pointerup',endGrab);
    hit.addEventListener('pointercancel',endGrab);
    hit.addEventListener('lostpointercapture',endGrab);
    hit.addEventListener('click',e=>{if(e.detail===0)showPreview(p.item,hit);});
    hit.addEventListener('contextmenu',e=>e.preventDefault());
  }
  function endGrab(e) {
    if(!drag || (e && e.pointerId!==drag.id))return;
    const {piece:p,moved,vx,vy,t}=drag;
    drag=null;
    p.view.drop();
    if(e?.type==='pointerup') {
      if(!moved) showPreview(p.item,p.hit);
      else {
        const fade=Math.exp(-Math.max(0,e.timeStamp-t-28)/80);
        Body.setVelocity(p.body,{x:clamp(vx*fade/60,-36,36)*scale,y:clamp(vy*fade/60,-39,39)*scale});
        Body.setAngularVelocity(p.body,clamp(vx*.00006,-.2,.2));
      }
    }
    wake();
  }
  function carry(){
    const {piece:p,x,y,dx,dy}=drag;
    const {body}=p;
    const cx=clamp(x-dx,p.w*.24,width-p.w*.24),cy=clamp(y-dy,p.h/2,height-p.h/2);
    Body.setVelocity(body,{x:clamp((cx-body.position.x)*.19,-27,27),y:clamp((cy-body.position.y)*.19,-27,27)});
    Body.setAngularVelocity(body,body.angularVelocity*.45);
    Sleeping.set(body,false);
  }
  function followPointer(){
    const {piece:{body,view},x,y}=drag;
    const ox=x-body.position.x,oy=y-body.position.y,c=Math.cos(body.angle),s=Math.sin(body.angle);
    view.target.set((c*ox+s*oy)/scale,(s*ox-c*oy)/scale).sub(view.grip);
  }
  function makePiece(item,tint,x,y,angle,settled=false) {
    const data=Jelly.pill(item.name),w=data.w*scale,h=data.h*scale;
    const view=Jelly.create(stage.scene,data,tint);
    view.order(++order);
    const body=Bodies.rectangle(x,y,w,h,{
      angle,chamfer:{radius:h*.499,quality:10},restitution:.34,friction:.35,frictionAir:.011,
      sleepThreshold:46,collisionFilter:{category:2,mask:settled?3:1}
    });
    const hit=document.createElement('button');
    hit.setAttribute('aria-label',item.name);
    hit.setAttribute('aria-haspopup','dialog');
    Object.assign(hit.style,{width:w+'px',height:h+'px',zIndex:order});
    $('#pieces').append(hit);
    const p={item,tint,body,view,hit,w,h,age:settled?1:0,squash:0,area:w*h};
    body.plugin.piece=p;
    p.growth=settled?1:.21;
    if(!settled)Body.scale(body,p.growth,p.growth);
    pieces.push(p);
    Composite.add(engine.world,body);
    attachPointer(p);
    return p;
  }
  const dropGeo=new THREE.SphereGeometry(1,14,10);
  const dropMat=Jelly.colors.map(rgb=>new THREE.ShaderMaterial({
    vertexShader:'varying vec3 v; void main(){v=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v; void main(){vec3 n=normalize(v);vec3 c=vec3(${rgb.join(',')})*(.7+.3*n.z);
      gl_FragColor=vec4(mix(c,vec3(1.),pow(max(0.,dot(n,normalize(vec3(-.5,.6,.7)))),19.)),1.);}`
  }));
  function fire(){
    const item=nextItem(current),tint=current%8;
    const duplicate=pieces.find(p=>p.item===item);
    if(duplicate)melt(duplicate);
    const {x,y,size}=nozzle;
    const power=[.71,.27,.95,.055,.5,.86,.12,.39,.98,.16,.51,.81,.08,.74,.38,.9,.22][current%17];
    const speed=(2+power*34)*scale;
    const angle=.36+Math.random()*.36;
    const p=makePiece(item,tint,x-5*size,y+6*size,-angle);
    p.power=power;
    Body.setVelocity(p.body,{x:-speed*Math.cos(angle),y:speed*Math.sin(angle)+1.9*scale});
    Body.setAngularVelocity(p.body,(Math.random()-.31)*.16);
    for(let i=0;i<3;i++){
      const mesh=new THREE.Mesh(dropGeo,dropMat[tint]);
      stage.scene.add(mesh);
      const a=angle+(Math.random()-.5)*1.65,v=(5+Math.random()*17)*scale;
      drops.push({mesh,x,y,dx:-Math.cos(a)*v,dy:Math.sin(a)*v,r:(3+Math.random()*7)*size,age:0});
    }
    current++;
    tube.shoot();
    let area=pieces.reduce((sum,p)=>sum+p.area,0);
    while(area>limit && pieces.length>1){area-=pieces[0].area;melt(pieces[0]);}
  }

  Events.on(engine,'collisionStart',({pairs})=>{
    for(const {bodyA,bodyB} of pairs)for(const body of [bodyA,bodyB]){
      const p=body.plugin.piece;
      if(p && p.age>.1) p.squash=Math.max(p.squash,Math.min(.26,body.speed*.018));
    }
  });
  function simulate() {
    if(drag)carry();
    for(const p of pieces) {
      const {body:b}=p;
      p.age+=STEP;
      if(p.growth<1){
        const growth=Math.min(1,.21+p.age*4.65);
        Body.scale(b,growth/p.growth,growth/p.growth);
        p.growth=growth;
      }
      if(p.age>.145)b.collisionFilter.mask=3;
      if(b.isSleeping || drag?.piece===p)continue;
      // A shot can ricochet off the wall on phones. Dribbles roll back under
      // the nozzle. A brief horizontal impulse keeps the next shot's path clear.
      if(!p.rebounded && p.age<.44 && (stacked ?
          (b.bounds.min.x<5 || p.age>.15) : (p.power<.34 && p.age>.14))) {
        p.rebounded=true;
        const roll=stacked ? (5+36*p.power) : (1+(.34-p.power)*93);
        Body.setVelocity(b,{x:roll*scale,y:Math.max(b.velocity.y,3*scale)});
        Body.setAngularVelocity(b,(Math.random()-.5)*.18);
      }
      const angle=Math.atan2(Math.sin(b.angle),Math.cos(b.angle));
      const correction=clamp(angle,-1.4,1.4)*.0055;
      Body.setAngularVelocity(b,b.angularVelocity*.936-correction);
    }
    Engine.update(engine,STEP*1000);
    if(drag)followPointer();
  }

  function settle(list) {
    // Reduced motion and reflows start with the result of a real, off-screen simulation.
    let x=0,y=height-34*scale,total=0;
    for(const {item,tint} of list.slice().reverse()) {
      const w=Jelly.pill(item.name).w*scale;
      if(total+w*66*scale>limit)break;
      if(x+w>width) {y-=74*scale;x=0;}
      makePiece(item,tint,x+w/2,y,(Math.random()-.5)*.26,true);
      total+=w*66*scale;x+=w+2;
    }
    pieces.reverse();
    for(let i=0;i<150;i++)simulate();
    for(const p of pieces){Sleeping.set(p.body,true);p.squash=0;}
  }
  function paint(p) {
    const {position:b,angle}=p.body;
    const view=p.view;
    const m=p.life??1,grow=Math.min(1,p.age/.17);
    const stretch=1+.6*Math.sin(Math.PI*grow);
    const sx=scale*grow*stretch*(1+p.squash*.6)*Math.sqrt(m);
    const sy=scale*grow/stretch*(1-p.squash)*m*m;
    view.group.position.x=b.x;
    view.group.position.y=-b.y-(1-m*m)*p.h*.46;
    view.group.rotation.z=-angle;
    view.group.scale.set(sx,sy,scale);
    view.uniforms.opacity.value=Math.min(1,m*2);
    p.hit.style.transform='translate('+(b.x-p.w/2)+'px,'+(b.y-p.h/2)+'px) rotate('+angle+'rad)';
  }

  function tick() {
    if(held) {
      remaining-=STEP;
      if(remaining<.00001)stop();
      else {
        shotIn-=STEP;
        if(shotIn<=0){fire();shotIn+=.105;}
      }
    }
    if(held || tube.moving || dirty)tube.draw(STEP,held,Jelly.colors[current%8],1-shotIn/.105);
    simulate();
    for(const p of pieces) {p.squash*=.79;p.view.tick(STEP);}
    for(let i=melting.length-1;i>=0;i--) {
      const p=melting[i];
      p.life-=STEP/.19;
      if(p.life<=0){p.view.remove();melting.splice(i,1);}
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];d.age+=STEP;
      d.dy+=.65*scale;d.x+=d.dx;d.y+=d.dy;
      const r=d.r*(1-d.age/.49);
      if(r<=0 || d.y>height) {stage.scene.remove(d.mesh);drops.splice(i,1);continue;}
      d.mesh.position.set(d.x,-d.y,157);d.mesh.scale.set(r*1.3,r,r);
      d.mesh.rotation.z=-Math.atan2(d.dy,d.dx);
    }
  }
  function loop(time) {
    frame=0;
    if(!visible)return;
    elapsed+=clamp((time-lastTime)/1000,0,.12);
    lastTime=time;
    if(elapsed>=STEP || dirty) {
      while(elapsed>=STEP){tick();elapsed-=STEP;}
      for(const p of pieces) paint(p);
      for(const p of melting)paint(p);
      stage.draw();
      dirty=false;
    }
    if(held||drag||tube.moving||drops.length||melting.length||
        pieces.some(p=>!p.body.isSleeping||p.view.moving||p.squash>.001))frame=requestAnimationFrame(loop);
  }

  function start(auto=false,duration=0) {
    if(!visible || card.open) return;
    closePreview();
    automatic=auto;
    held=true;
    remaining=duration ? duration/1000 : Infinity;
    if(!auto) {
      hint.classList.add('used');
      button.classList.add('held');
    }
    shotIn=.105;
    fire();wake();
  }
  function stop() {
    if(!held)return;
    held=automatic=false;
    remaining=0;squeezePointer=null;
    button.classList.remove('held');
    wake();
  }
  function interrupt(){
    endGrab();stop();
  }
  for(const el of [button,$('#tube')]) {
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0 || squeezePointer!==null)return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      squeezePointer=e.pointerId;
      start();
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])
      el.addEventListener(type,e=>{if(e.pointerId===squeezePointer)stop();});
    el.addEventListener('contextmenu',e=>e.preventDefault());
  }
  button.addEventListener('click',e=>{if(e.detail===0&&!held)start(false,315);});
  document.addEventListener('keydown',e=>{
    if(!visible||card.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Enter' && e.target===button) {
      e.preventDefault();
      if(!e.repeat)start(false,315);
    }
    if(e.code!=='Space')return;
    if(e.target!==button && e.target.closest('a,button,input,textarea,select,[contenteditable]'))return;
    e.preventDefault();
    if(!e.repeat)start();
  });
  document.addEventListener('keyup',e=>{if(e.code==='Space'&&!automatic&&squeezePointer===null)stop();});
  window.addEventListener('blur',interrupt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  motion.addEventListener('change',()=>{if(motion.matches)interrupt();});
  layout();
  // Prime both materials before the timed squeeze. The first visible shot
  // should not be waiting for the browser's shader compiler.
  const warmup=Jelly.create(stage.scene,Jelly.pill(projects[0].name),0);
  warmup.group.position.x=-500;
  const droplet=new THREE.Mesh(dropGeo,dropMat[0]);
  droplet.position.x=-50;
  stage.scene.add(droplet);
  stage.draw();
  warmup.remove();
  stage.scene.remove(droplet);
  new ResizeObserver(layout).observe(hero);
  function updateVisibility(){
    const bounds=hero.getBoundingClientRect();
    const inView=bounds.bottom>0 && bounds.top<innerHeight && !document.hidden;
    if(inView===visible)return;
    visible=inView;
    if(!visible) {interrupt();closePreview();return;}
    if(!started){
      started=true;
      if(motion.matches) {
        const list=[];
        for(;current<17;current++){
          const item=nextItem(current);
          if(!list.some(a=>a.item===item))list.push({item,tint:current%8});
        }
        settle(list);
      } else requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!current && visible && !motion.matches)start(true,1700);
      }));
    }
    wake();
  }
  // An exactly screen-high hero can touch the viewport at zero visible pixels,
  // which still counts as intersecting for an IntersectionObserver.
  window.addEventListener('scroll',updateVisibility,{passive:true});
  window.addEventListener('resize',updateVisibility);
  document.addEventListener('visibilitychange',updateVisibility);
  updateVisibility();
  // Prepare out of view once the demo finishes, or immediately on early navigation.
  $('#projects-title').classList.add('drawn');
  const prepareTitle=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting)loadHeading();
  },{rootMargin:'0px 0px -1px'});
  let titleReady=false;
  function loadHeading(){
    if(titleReady)return;
    titleReady=true;
    prepareTitle.disconnect();
    initHeading();
  }
  prepareTitle.observe($('#projects'));
  setTimeout(loadHeading,2600);
})();
