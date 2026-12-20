'use strict';

// Canvas 2D retains the real outlines and the project links on machines without WebGL.
function flatHeading() {
  const h2=$('#projects-title');
  const word=lettering.compose('my projects');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  h2.querySelector('canvas').replaceWith(canvas);
  canvas.width=word.width*2;canvas.height=canvas.width/5.6;
  canvas.style.cssText='inset:0;width:100%;height:100%';
  const ctx=canvas.getContext('2d');
  word.parts.forEach(({x,g},i)=>{
    const mask=document.createElement('canvas');
    mask.width=g.w;mask.height=g.h;
    const paint=mask.getContext('2d');
    paint.drawImage(g.canvas,0,0);
    paint.globalCompositeOperation='source-in';
    paint.fillStyle=flavours[i%8];
    paint.fillRect(0,0,g.w,g.h);
    ctx.drawImage(mask,2*x,canvas.height/2-word.top-word.bottom);
  });
  h2.classList.add('drawn');
}

function flatPortfolio() {
  hero.classList.add('flat');
  const canvas=document.createElement('canvas');
  canvas.id='playground';
  canvas.setAttribute('aria-hidden','true');
  $('#playground').replaceWith(canvas);
  const print=lettering.printCanvas();
  projects.flatMap((project,i)=>[project,facts[i]]).forEach((item,i)=>{
    const btn=document.createElement('button');
    btn.style.backgroundColor=flavours[i%8];
    btn.style.color=(i%8===0 || i%8===6)?'#ff31b0':'white';
    btn.textContent=item.name;
    btn.onclick=()=>showPreview(item,btn);
    $('#pieces').append(btn);
  });
  function resize(){
    const w=hero.clientWidth,h=hero.clientHeight;
    const bottom=$('.actions').getBoundingClientRect().bottom-hero.getBoundingClientRect().top;
    const floor=h-$('#pieces').offsetHeight;
    canvas.width=w*2;canvas.height=h*2;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2);
    const scale=w<1000 ? Math.min(w*.9/540,(floor-bottom-30)/375):Math.min(w*.49/540,(floor-h*.16)/395);
    const x=w<1000?(w-scale*500)/2:w*.968-scale*536;
    const y=w<1000?(bottom+floor)/2+115*scale:h*.135+scale*303;
    Object.assign($('#shadow').style,{left:x+202*scale+'px',top:y+80*scale+'px',width:453*scale+'px'});
    ctx.translate(x,y);
    ctx.rotate(-22*Math.PI/180);ctx.scale(scale,scale);
    const tube=ctx.createLinearGradient(0,-108,0,108);
    ['#b00084','#ff39b0','#ff88cc','#ff31b0','#ff31b0','#ed189a','#b00066','#e52098'].forEach((c,i)=>tube.addColorStop(i/7,c));
    ctx.fillStyle=tube;
    ctx.beginPath();ctx.moveTo(47,-28);ctx.quadraticCurveTo(54,-96,88,-96);
    ctx.lineTo(522,-108);ctx.lineTo(522,108);ctx.lineTo(88,96);ctx.quadraticCurveTo(54,96,47,28);ctx.fill();
    ctx.drawImage(print,85,-99,417,198);
    for(let i=0;i<4;i++){
      ctx.fillStyle='#b00084';ctx.fillRect(518+5*i,-108,5,216);
      ctx.fillStyle='#eb349f';ctx.fillRect(518+5*i,-108,1,216);
    }
    const screw=ctx.createLinearGradient(0,-30,0,30);
    screw.addColorStop(0,'#fff');screw.addColorStop(.3,'#f4ffa5');screw.addColorStop(1,'#a39835');
    for(let i=6;i>=0;i--){
      ctx.fillStyle=screw;
      ctx.beginPath();ctx.ellipse(i*8+6,0,9,31,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#bdb449';ctx.fillRect(i*8+5,-30,2,60);
    }
    ctx.fillStyle='#483622';ctx.beginPath();ctx.ellipse(5,0,5,22,0,0,Math.PI*2);ctx.fill();
  }
  new ResizeObserver(resize).observe(hero);
  flatHeading();
  resize();
}
