'use strict';

// The two wordmarks share the same hand-drawn outlines. Units run down from the ascenders.
const lettering = (() => {
  const shapes = {
  o: {rings: [[80, 109, 67, 60, 27]]},
  p: {rings: [[94, 109, 66, 60, 27]], tubes: [[[38, 72, 22], [35, 130, 21], [36, 197, 25]]]},
  r: {tubes: [[[37, 74, 24], [39, 110, 21], [36, 144, 25]], [[40, 116, 19], [58, 86, 22], [92, 77, 25]]]},
  t: {tubes: [[[54, 34, 25], [51, 78, 21], [52, 118, 22], [68, 143, 23], [98, 141, 24]], [[24, 78, 18], [58, 77, 18], [96, 77, 19]]]},
  f: {tubes: [[[108, 36, 24], [80, 31, 22], [57, 54, 22], [54, 100, 21], [52, 144, 25]], [[24, 86, 18], [56, 85, 18], [94, 85, 19]]]},
  l: {tubes: [[[36, 33, 25], [39, 86, 20], [35, 143, 25]]]},
  m: {tubes: [[[36, 74, 23], [38, 110, 20], [35, 144, 24]], [[38, 104, 18], [56, 77, 20], [84, 77, 21], [99, 106, 20], [98, 144, 24]], [[101, 104, 18], [119, 77, 20], [147, 77, 21], [162, 106, 20], [161, 144, 24]]]},
  y: {tubes: [[[34, 75, 24], [37, 114, 21], [62, 143, 22], [96, 130, 20]], [[104, 75, 24], [104, 132, 21], [94, 180, 22], [56, 197, 23]]]},
  j: {tubes: [[[64, 83, 24], [65, 130, 20], [57, 180, 22], [27, 195, 23]], [[64, 28, 24.5], [64, 28.1, 24.5]]]},
  e: {rings: [[80, 109, 67, 60, 0]], cuts: [[[64, 94, 9], [80, 89, 12], [97, 94, 9]], [[66, 129, 10], [100, 129, 9.5], [132, 124, 9], [170, 114, 9]]]},
  c: {tubes: [[[123, 78, 22], [94, 70, 21], [56, 77, 21], [38, 109, 21], [56, 141, 21], [94, 148, 21], [123, 140, 22]]]},
  s: {tubes: [[[107, 69, 19], [76, 65, 17], [43, 79, 17.5], [58, 103, 17], [92, 113, 17], [107, 135, 17.5], [76, 152, 17], [37, 148, 19.5]]]},
  i: {tubes: [[[36, 83, 24], [38, 112, 18], [35, 145, 23.5]], [[36, 28, 24.5], [36, 28.1, 24.5]]]},
  };
  const cache = new Map();
  function stroke(ctx, points) {
    for (let i = 0; i < points.length - 1; ++i) {
      const a = points[Math.max(0, i-1)], b = points[i], c = points[i+1], d = points[Math.min(i+2,points.length-1)];
      const steps = Math.ceil(Math.hypot(b[0]-c[0], b[1]-c[1])*2);
      for (let j=0; j<=steps; j++) {
        const t = j/steps;
        const [x,y,r] = b.map((v,k) => v + .5*t*(c[k]-a[k] + t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
        ctx.beginPath();
        ctx.arc(x,y,r,0,2*Math.PI);
        ctx.fill();
      }
    }
  }
  function glyph(char) {
    if (cache.has(char)) return cache.get(char);
    const {rings=[], tubes=[], cuts=[]} = shapes[char];
    const canvas = document.createElement('canvas');
    const s = 2, w=canvas.width=214*s, h=canvas.height=244*s;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    ctx.scale(s,s);
    ctx.translate(8,8);
    rings.forEach(([x,y,rx,ry,hole]) => {
      ctx.beginPath();
      ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      if (hole) {
        ctx.moveTo(x+hole,y);
        ctx.arc(x,y,hole,0,Math.PI*2);
      }
      ctx.fill('evenodd');
    });
    for (const tube of tubes) stroke(ctx,tube);
    ctx.globalCompositeOperation='destination-out';
    for (const cut of cuts) stroke(ctx,cut);

    // Separable box blur, 16 light passes. Keep the field for subpixel mesh contours.
    const rgba = ctx.getImageData(0,0,w,h);
    const field = new Float32Array(w*h), temp = new Float32Array(w*h);
    for (let i=0;i<field.length;i++) field[i]=rgba.data[4*i+3]/255;
    for (let k=0;k<16;k++) {
      for (let i=2;i<field.length-2;i++)
        temp[i]=(field[i-2]+field[i-1]+field[i]+field[i+1]+field[i+2])*.2;
      for (let i=w*2;i<field.length-w*2;i++)
        field[i]=(temp[i-2*w]+temp[i-w]+temp[i]+temp[i+w]+temp[i+2*w])*.2;
    }
    let left=w, right=0, top=h, bottom=0;
    const L=new Int16Array(h).fill(w), R=new Int16Array(h).fill(-1);
    for (let i=0;i<field.length;i++) {
      rgba.data[4*i+3]=clamp((field[i]-.5)*12+.5,0,1)*255;
      if (field[i]<.5) continue;
      const x=i%w,y=Math.floor(i/w);
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
      L[y]=Math.min(L[y],x); R[y]=Math.max(R[y],x);
    }
    ctx.putImageData(rgba,0,0);
    const g = {canvas,field,w,h,L,R,left,right,top,bottom,s};
    cache.set(char,g);
    return g;
  }
  function compose(text) {
    const parts=[];
    let cursor=0, top=Infinity, bottom=0, prev;
    for (const char of text) {
      if (char===' ') {cursor+=56;prev=null;continue;}
      const g=glyph(char);
      let x=cursor-g.left/g.s;
      if (prev) {
        x=-Infinity;
        // Fit adjacent silhouettes by the minimum Euclidean gap, even at diagonals.
        for (let y=prev.g.top;y<=prev.g.bottom;y++) {
          if (prev.g.R[y]<0) continue;
          for (let dy=-10;dy<=10;dy++) {
            const left=g.L[y+dy];
            if (left===undefined || left===g.w) continue;
            x=Math.max(x,prev.x+(prev.g.R[y]-left+Math.sqrt(100-dy*dy))/g.s);
          }
        }
      }
      prev={char,g,x};
      parts.push(prev);
      cursor=x+g.right/g.s;
      top=Math.min(top,g.top/g.s);
      bottom=Math.max(bottom,g.bottom/g.s);
    }
    return {parts,width:cursor,top,bottom};
  }
  function printCanvas() {
    const canvas=document.createElement('canvas');
    canvas.width=2048; canvas.height=1024;
    const ctx=canvas.getContext('2d');
    const word=compose('portfolio');
    const k=canvas.width*.92/word.width;
    for (const {g,x} of word.parts)
      ctx.drawImage(g.canvas,canvas.width*.04+x*k,457-(word.top+word.bottom)*.5*k,g.w*k/g.s,g.h*k/g.s);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#f4ffa5';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation='source-over';
    ctx.font='700 61px Satoshi, sans-serif';
    ctx.fillText('67% curious mind',129,814);
    ctx.textAlign='right';
    ctx.fillText('by Momoyin',1922,814);
    return canvas;
  }
  return {compose,printCanvas};
})();
