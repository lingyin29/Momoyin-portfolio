'use strict';

(() => {
  const button=$('#theme-toggle');
  const root=document.documentElement;
  const canvas=button.querySelector('canvas');
  const fallback=button.querySelector('svg');
  let lamp, tugActivated=false;

  function setTheme(dark) {
    root.dataset.theme=dark?'dark':'light';
    button.setAttribute('aria-pressed',String(dark));
    $('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--page').trim();
    lamp?.light(dark);
  }

  function toggle(){
    setTheme(root.dataset.theme!=='dark');
    try {localStorage.setItem('momoyin-theme',root.dataset.theme);} catch {}
  }
  // Keyboard and assistive technology clicks have no pointer click count.
  button.addEventListener('click',event=>{
    if(tugActivated && event.detail>0)return;
    toggle();
  });
  setTheme(root.dataset.theme==='dark');

  if(!window.THREE)return;
  let stage;
  try {stage=Jelly.renderer(canvas);} catch {return;}
  stage.resize(56,72);
  const pivot=new THREE.Group();
  pivot.position.x=28;
  stage.scene.add(pivot);

  const cordPaint=new THREE.MeshBasicMaterial();
  const cord=new THREE.Mesh(new THREE.CylinderGeometry(.69,.69,1,12),cordPaint);
  const socket=new THREE.Group(), globe=new THREE.Group();
  pivot.add(cord,socket);
  socket.add(globe);
  globe.position.y=-13;
  const loop=new THREE.Mesh(new THREE.TorusGeometry(2.4,.87,10,32),cordPaint);
  socket.add(loop);

  // Profiles are [radius, distance down from the suspension loop or glass neck].
  function turn(profile,samples){
    const curve=new THREE.SplineCurve(profile.map(([r,y])=>new THREE.Vector2(r,-y)).reverse());
    return new THREE.LatheGeometry(curve.getPoints(samples),64);
  }
  const capShape=turn([
    [0,1.5],[5,1.5],[6,2],[6.6,3],[7.7,4],[7.6,5],[6.45,5.8],
    [7.8,6.8],[7.8,7.8],[6.6,8.7],[8,9.6],[8.1,10.6],[7.1,11.4],
    [8.3,12.3],[8.15,13.7],[7,14.1],[0,14.1]
  ],82);
  const glassShape=turn([
    [0,0],[6.6,0],[7.3,1.1],[7.75,3.5],[9.5,6.3],[12.8,10.3],
    [14.9,14.6],[15.5,19],[14.75,23.4],[12.5,27.5],[9,30.7],[4.8,32.6],[0,33.3]
  ],56);

  const power={value:0};
  function jellyMaterial(glass) {
    return new THREE.ShaderMaterial({
      uniforms:{dye:{value:new THREE.Color()},lit:power,roughness:{value:Jelly.roughness}},
      transparent:glass,depthWrite:!glass,
      vertexShader:`
        varying vec3 N;
        varying vec3 local;
        void main(){
          N=normalMatrix*normal;
          local=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        ${Jelly.studioShader}
        varying vec3 N;
        varying vec3 local;
        uniform vec3 dye;
        uniform float lit;
        void main(){
          vec3 n=normalize(N);
          float shine=jellyShine(n);
          vec3 base=jellyDye(dye,n,max(0.,local.z)*1.7);
          float alpha=1.;
          ${glass ? `
            // A thicker coloured rim surrounds a translucent centre and a luminous core.
            float centre=1.-smoothstep(.0,16.,length(local.xy+vec2(0.,18.)));
            float rim=pow(1.-clamp(n.z,0.,1.),1.3);
            vec3 tint=mix(vec3(.96,.24,.55),vec3(1.,.63,.025),lit);
            base=mix(base,tint,.73*rim);
            base+=vec3(.12,.04,.065)*centre;
            base+=lit*(vec3(.06,.07,.0)+centre*vec3(.14,.19,.25));
            shine=min(.99,shine*1.3);
            alpha=min(1.,.48+.55*rim+.70*shine);
          ` : `
            shine*=.61;
          `}
          gl_FragColor=vec4(mix(base,vec3(1.),shine),alpha);
        }`
    });
  }
  const cap=jellyMaterial(false),glass=jellyMaterial(true);
  const inner=new THREE.MeshBasicMaterial({side:THREE.BackSide});
  socket.add(new THREE.Mesh(capShape,cap));
  globe.add(new THREE.Mesh(glassShape,inner),new THREE.Mesh(glassShape,glass));

  // A continuous bent wire sits behind the front surface of the jelly.
  const wire=new THREE.MeshBasicMaterial();
  const filament=new THREE.CatmullRomCurve3([
    [-2.6,0],[-2.6,8],[-5.25,16.2],[-4,19.5],[0,16.1],[4,19.5],[5.25,16.2],[2.6,8],[2.6,0]
  ].map(([x,y])=>new THREE.Vector3(x,-y,1)));
  globe.add(new THREE.Mesh(new THREE.TubeGeometry(filament,56,.87,8,false),wire));

  let frame=0,last=0,phase=0,stretch=0,speed=0,tilt=0,hover=false;
  let visible=true,available=true,press=null;
  function paint() {
    const swing=.081*Math.sin(phase)+tilt;
    pivot.rotation.z=swing;
    const length=16.5+stretch*12;
    cord.scale.y=length-1;
    cord.position.y=-(length-1)/2;
    socket.position.y=-length;
    const sy=1+stretch;
    globe.scale.set(1/Math.sqrt(sy),sy,1/Math.sqrt(sy));
    stage.draw();
  }
  function animate(now) {
    frame=0;
    const dt=clamp((now-last)/1000,0,.033);
    last=now;
    phase+=dt*1.88;
    const target=press ? press.pull : hover ? -.055 : 0;
    speed+=(target-stretch)*Jelly.spring*dt;
    speed*=Math.exp(-Jelly.damping*dt);
    stretch=clamp(stretch+speed*dt,-.23,.154);
    tilt+=((hover ? .055 : 0)-tilt)*Math.min(1,dt*12);
    paint();
    frame=requestAnimationFrame(animate);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    frame=0;
    if(!available || !visible || document.hidden)return;
    if(motion.matches)phase=stretch=speed=tilt=0;
    paint();
    if(!motion.matches){
      last=performance.now();
      frame=requestAnimationFrame(animate);
    }
  }
  lamp={
    light(dark, bounce=true){
      const palette=getComputedStyle(root);
      const color=name=>palette.getPropertyValue(name).trim();
      cordPaint.color.set(color('--ink'));
      inner.color.set(color('--glass'));
      wire.color.set(dark?'#cc6d02':'#a10e58');
      glass.uniforms.dye.value.copy(inner.color).convertLinearToSRGB();
      cap.uniforms.dye.value.set(color('--cap')).convertLinearToSRGB();
      power.value=dark?1:0;
      // Release a stretched cord upward, or squash briefly on a simple click.
      if(bounce && !motion.matches)speed=stretch>.04?-2.5:-2.15;
      refresh();
    }
  };
  button.addEventListener('pointerenter',e=>{hover=e.pointerType!=='touch';});
  button.addEventListener('pointerleave',()=>{hover=false;});
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary)return;
    tugActivated=false;
    press={id:e.pointerId,y:e.clientY,pull:-.085,tugged:false};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
    if(press?.id!==e.pointerId)return;
    const dy=e.clientY-press.y;
    if(dy>=10)press.tugged=true;
    press.pull=clamp(dy/90-.085,-.1,.15);
  });
  // Touch browsers may suppress click after dragging. Commit on release,
  // then ignore any extra pointer click until the next press.
  button.addEventListener('pointerup',e=>{
    if(press?.id!==e.pointerId)return;
    tugActivated=press.tugged || e.clientY-press.y>=10;
    press=null;
    if(tugActivated)toggle();
  });
  button.addEventListener('lostpointercapture',()=>{press=null;});
  window.addEventListener('blur',()=>{hover=false;press=null;});
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  }).observe(button);
  function display3D(ok){
    available=ok;
    fallback.toggleAttribute('hidden',ok);
    canvas.hidden=!ok;
    refresh();
  }
  canvas.addEventListener('webglcontextlost',()=>display3D(false));
  canvas.addEventListener('webglcontextrestored',()=>display3D(true));
  lamp.light(root.dataset.theme==='dark',false);
  display3D(true);
})();
