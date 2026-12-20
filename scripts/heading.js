'use strict';

function initHeading(){
  const el=$('#projects-title'),canvas=$('#projects-title canvas');
  let stage;
  try {stage=Jelly.renderer(canvas);}catch{return flatHeading();}
  const word=lettering.compose('my projects');
  const letters=word.parts.map(({char,x,g},i)=>{
    const view=Jelly.create(stage.scene,Jelly.letter(char,g),i%8);
    view.order(i+1);
    const hit=document.createElement('div');
    hit.setAttribute('aria-hidden','true');hit.className='pullable';
    el.append(hit);
    return {view,hit,cx:x+(g.left+g.right)/2/g.s,cy:(g.top+g.bottom)/2/g.s,i};
  });
  let scale,borderX,borderY,drag=null,visible=false,frame=0,last=0,time=0;
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;
    scale=w/word.width;
    borderX=Math.min(innerWidth*.13,250);
    borderY=Math.min(innerWidth*.13,210);
    const cw=w+2*borderX,ch=h+2*borderY;
    Object.assign(canvas.style,{left:-borderX+'px',top:-borderY+'px',width:cw+'px',height:ch+'px'});
    stage.resize(cw,ch);
    for(const p of letters){
      const {view,hit}=p;
      p.x=p.cx*scale;
      p.y=h/2+(p.cy-(word.top+word.bottom)/2)*scale;
      Object.assign(hit.style,{left:p.x-view.w*scale/2+'px',top:p.y-view.h*scale/2+'px',
        width:view.w*scale+'px',height:view.h*scale+'px'});
    }
    wake();
  }
  function wake(){
    if(!frame&&visible){last=performance.now();frame=requestAnimationFrame(render);}
  }
  function render(now) {
    frame=0;
    if(!visible)return;
    const dt=clamp((now-last)/1000,0,.035);
    last=now;time=motion.matches?3:time+dt;
    for(const p of letters){
      const {view,i}=p;
      const t=clamp(time-.048*i,0,1);
      const dy=t<1 ? -Math.exp(-6.8*t)*Math.cos(13*t) : 0;
      const size=1-.15*Math.max(0,dy);
      view.group.scale.set(scale/size,scale*size,scale);
      view.group.position.x=borderX+p.x;
      view.group.position.y=-(borderY+p.y+dy*borderY);
      view.group.rotation.z=dy*.14*(i%2?1:-1);
      view.uniforms.opacity.value=Math.min(1,t*8);
      view.tick(dt);
    }
    stage.draw();
    if(time<1.55 || letters.some(p=>p.view.moving)) frame=requestAnimationFrame(render);
  }
  for(const p of letters){
    const {view,hit}=p;
    hit.addEventListener('pointerdown',e=>{
      if(drag || e.button!==0)return;
      e.preventDefault();
      hit.setPointerCapture(e.pointerId);
      const r=el.getBoundingClientRect();
      view.grab((e.clientX-r.left-p.x)/scale,(p.y-e.clientY+r.top)/scale);
      view.order(30);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,p};
      wake();
    });
    hit.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId||p!==drag.p)return;
      view.target.set((e.clientX-drag.x)/scale,(drag.y-e.clientY)/scale).clampLength(0,180);
    });
    hit.addEventListener('lostpointercapture',()=>{
      if(p!==drag?.p)return;
      view.drop();view.order(p.i+1);drag=null;wake();
    });
  }
  resize();
  el.classList.add('drawn');
  new ResizeObserver(resize).observe(el);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();}).observe(el);
}
