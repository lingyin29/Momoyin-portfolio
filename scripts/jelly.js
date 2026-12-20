'use strict';

const Jelly = (() => {
  const flex=.66, spring=620*Math.pow(.1,flex), damping=12-9.6*flex;
  const cache=new Map();
  const colors=flavours.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
  const measure=document.createElement('canvas').getContext('2d');
  const font='700 26px Satoshi, sans-serif';

  // Solve -Laplacian(u)=1 on the interior of the silhouette with a zero boundary.
  // Successive over-relaxation keeps this quick enough to run locally on first use.
  function inflate(width,height,step,sample,flat) {
    const nx=Math.ceil(width/step)+3,ny=Math.ceil(height/step)+3;
    const field=new Float32Array(nx*ny),u=new Float32Array(nx*ny);
    const inside=[],dx=(nx-1)*step/2,dy=(ny-1)*step/2;
    for(let y=0,i=0;y<ny;y++) for(let x=0;x<nx;x++,i++) {
      const d=field[i]=sample(x*step-dx,dy-y*step);
      if(d>0) inside.push(i);
    }
    const h2=step*step;
    for(let iter=0;iter<110;iter++){
      let error=0;
      for(let j=0;j<inside.length;j++){
        const i=inside[j];
        const delta=(u[i+1]+u[i-1]+u[i-nx]+u[i+nx]+h2)*.25-u[i];
        u[i]+=1.78*delta;
        error=Math.max(error,Math.abs(delta));
      }
      if(error<.006) break;
    }

    // Interpolate boundary crossings instead of snapping the outline to the grid.
    const vertices=[],uv=[],triangles=[],ids=new Int32Array(nx*ny).fill(-1),cuts=new Map();
    function add(x,y,z) {
      uv.push(.5+x/width,.5+y/height);
      vertices.push(x,y,z);
      return vertices.length/3-1;
    }
    for(const i of inside) {
      const x=(i%nx)*step-dx, y=dy-Math.floor(i/nx)*step;
      ids[i]=add(x,y,Math.sqrt(3*u[i])*flat);
    }
    function edge(i,j) {
      const key=Math.min(i,j)*ids.length+Math.max(i,j);
      if(cuts.has(key)) return cuts.get(key);
      const t=clamp(field[i]/(field[i]-field[j]),.001,.999);
      const x=(i%nx)*(1-t)+(j%nx)*t, y=Math.floor(i/nx)*(1-t)+Math.floor(j/nx)*t;
      const id=add(x*step-dx,dy-y*step,0);
      cuts.set(key,id);
      return id;
    }
    function face(a,b,c) {
      if(ids[a]>=0 && ids[b]>=0 && ids[c]>=0) {
        triangles.push(ids[a],ids[b],ids[c]);return;
      }
      if(ids[a]+ids[b]+ids[c]===-3) return;
      const poly=[];
      for(const [i,j] of [[a,b],[b,c],[c,a]]) {
        if(ids[i]>=0) poly.push(ids[i]);
        if((ids[i]>=0)!==(ids[j]>=0)) poly.push(edge(i,j));
      }
      triangles.push(poly[0],poly[1],poly[2]);
      if(poly.length===4) triangles.push(poly[0],poly[2],poly[3]);
    }
    for(let y=0;y<ny-1;y++) for(let x=0;x<nx-1;x++){
      const i=y*nx+x;
      face(i,i+nx,i+1);face(i+1,i+nx,i+nx+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(triangles);
    geo.computeVertexNormals();
    return geo;
  }

  function pill(name) {
    if(cache.has(name)) return cache.get(name);
    measure.font=font;
    const w=Math.ceil(measure.measureText(name).width)+58,h=66;
    // A signed distance mask describes the capsule. Same solver as the glyphs.
    const geo=inflate(w,h,1.5,(x,y)=>h/2-Math.hypot(Math.max(0,Math.abs(x)-(w-h)/2),y),.55);
    const canvas=document.createElement('canvas');
    canvas.width=w*3;canvas.height=h*3;
    const ctx=canvas.getContext('2d');
    ctx.scale(3,3);ctx.font=font;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
    ctx.fillText(name,w/2,h/2+1);
    const map=new THREE.CanvasTexture(canvas);
    const data={geo,w,h,map};
    cache.set(name,data);
    return data;
  }
  function letter(char,g) {
    const key='glyph-'+char;
    if(cache.has(key)) return cache.get(key);
    const w=(g.right-g.left+1)/g.s,h=(g.bottom-g.top+1)/g.s;
    const cx=(g.right+g.left)/2, cy=(g.bottom+g.top)/2;
    const geo=inflate(w,h,2,(x,y)=>g.field[Math.round(cy-y*g.s)*g.w+Math.round(cx+x*g.s)]-.5,.92);
    const data={geo,w,h,map:null};
    cache.set(key,data);
    return data;
  }

  const vertex=`
    uniform vec2 grip, pull, size;
    uniform float press;
    varying vec3 N;
    varying vec2 tex;
    varying float thickness;
    vec3 deform(vec3 p){
      vec2 r=p.xy-grip;
      float len=length(pull);
      vec2 dir=pull/max(len,.001);
      vec2 side=vec2(-dir.y,dir.x);
      // Moving each cross-section by a monotonic amount prevents inversions
      // when the cursor travels farther than the unstretched length.
      float reach=max(.32*min(size.x,size.y),.5*dot(abs(dir),size)+dot(grip,dir));
      float weight=smoothstep(-reach,0.,dot(r,dir));
      float neck=sin(3.14159*weight)*min(.56,.52*len/reach);
      float dent=press*exp(-dot(r,r)/420.);
      p.xy+=pull*weight-side*dot(side,p.xy)*neck;
      p.z*=1.-neck*.62-dent*.3;
      return p;
    }
    void main() {
      vec3 p=position, n=normal;
      if(length(pull)+press>.0001){
        vec3 tangent=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
        vec3 bitangent=cross(n,tangent);
        p=deform(position);
        vec3 a=deform(position+.15*tangent)-p;
        vec3 b=deform(position+.15*bitangent)-p;
        n=normalize(cross(a,b));
      }
      N=normalMatrix*n;
      thickness=position.z;
      tex=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  // Share the dye, softboxes and spring constants with the hanging lamp.
  const roughness=.09;
  const studioShader=`
    uniform float roughness;
    float bell(float v,float s){return exp(-v*v/(s*s));}
    vec3 jellyDye(vec3 dye,vec3 n,float thickness){
      float edge=pow(clamp(1.-n.z,0.,1.),.62);
      float glow=clamp(.5-.51*n.y+.2*n.x,0.,1.);
      float deep=smoothstep(.48,1.,n.y)+.65*edge;
      vec3 base=dye*(.91+.17*glow-.25*deep);
      base=mix(base,vec3(1.),.35*pow(glow,2.)*(1.-edge));
      base+=.11*vec3(1.,.72,.72)*max(0.,-n.y);
      return base*(.78+.22*smoothstep(0.,12.,thickness));
    }
    float jellyShine(vec3 n){
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float y=r.y-.944+.075*r.x;
      float studio=bell(y,roughness*.71)*bell(r.z-.21,.33)*bell(r.x+.13,.69);
      float top=bell(n.y-.54+.085*n.x,.039+roughness*.37)*bell(n.x+.16,.38);
      float left=bell(n.x+.66,.083)*bell(n.y-.24,.28);
      float dotLight=bell(n.x+.43,.168)*bell(n.y-.45,.097);
      float bottom=bell(n.y+.76,.078)*bell(n.x-.18,.62);
      float rim=bell(n.z-.27,.12);
      return min(.97,.56*studio+.48*top+.73*left+.89*dotLight+.36*bottom+.26*rim);
    }`;
  const fragment=`
    ${studioShader}
    varying vec3 N;
    varying vec2 tex;
    varying float thickness;
    uniform sampler2D label;
    uniform bool hasLabel, pinkInk;
    uniform vec3 dye;
    uniform float opacity;
    void main(){
      vec3 n=normalize(N);
      #ifdef CARD_ART
      vec4 art=texture2D(label,tex);
      vec3 base=mix(art.rgb,jellyDye(art.rgb,n,thickness),.5);
      gl_FragColor=vec4(mix(base,vec3(1.),jellyShine(n)),art.a*opacity);
      #else
      vec3 base=jellyDye(dye,n,thickness);
      if(hasLabel) {
        vec3 type=pinkInk?vec3(1.,.192,.69):vec3(1.);
        base=mix(base,type,texture2D(label,tex).a);
      }
      gl_FragColor=vec4(mix(base,vec3(1.),jellyShine(n)),opacity);
      #endif
    }`;
  const shadowFragment=`
    varying float thickness;
    uniform float opacity;
    void main(){gl_FragColor=vec4(.19,.015,.085,.165*opacity*smoothstep(0.,18.,thickness));}`;

  function create(scene,data,index) {
    const {geo,w,h,map}=data;
    const group=new THREE.Group(), grip=new THREE.Vector2(),pull=new THREE.Vector2(),speed=new THREE.Vector2();
    const target=new THREE.Vector2();
    const uniforms={
      grip:{value:grip},pull:{value:pull},size:{value:new THREE.Vector2(w,h)},press:{value:0},
      dye:{value:colors[index]},label:{value:map},hasLabel:{value:!!map},pinkInk:{value:index===0||index===6},
      roughness:{value:roughness},opacity:{value:1}
    };
    function surface(fragmentShader) {
      const mat=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader,uniforms,
        transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,forceSinglePass:true});
      const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;
      group.add(mesh);return mesh;
    }
    const shadow=surface(shadowFragment),mesh=surface(fragment);
    if(data.cardArt) mesh.material.defines.CARD_ART=1;
    scene.add(group);
    let holding=false;
    return {
      group,grip,target,pull,w,h,uniforms,
      get moving(){return holding||pull.lengthSq()+speed.lengthSq()+uniforms.press.value>.001;},
      order(id) {
        group.renderOrder=id;
        mesh.renderOrder=2*id+1;shadow.renderOrder=2*id;
        group.position.z=180+id*.02;
      },
      grab(x,y) {grip.set(x,y);holding=true;speed.set(0,0);},
      drop(){holding=false;target.set(0,0);},
      tick(dt) {
        if(holding) {
          pull.copy(target);
          speed.set(0,0);
        } else {
          speed.addScaledVector(pull,-spring*dt).multiplyScalar(Math.exp(-damping*dt));
          pull.addScaledVector(speed,dt);
        }
        uniforms.press.value+=(+holding-uniforms.press.value)*Math.min(1,dt*23);
        shadow.position.set(-5*Math.sin(group.rotation.z),-5*Math.cos(group.rotation.z),-1);
      },
      remove(){
        scene.remove(group);mesh.material.dispose();shadow.material.dispose();
      }
    };
  }
  function renderer(canvas) {
    const gl=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    gl.setClearColor(0xffffff,0);
    const camera=new THREE.OrthographicCamera(0,1,0,-1,1,3000);
    camera.position.z=1200;
    const scene=new THREE.Scene();
    return {scene,resize(w,h){
      gl.setPixelRatio(clamp(window.devicePixelRatio||1,w<1000?1.65:1.2,2));
      gl.setSize(w,h,false);
      camera.right=w;camera.bottom=-h;
      camera.updateProjectionMatrix();
    },draw(){gl.render(scene,camera);},dispose(){gl.dispose();gl.forceContextLoss();}};
  }
  return {pill,letter,inflate,create,colors,renderer,studioShader,roughness,spring,damping};
})();
