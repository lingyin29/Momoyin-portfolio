'use strict';

function buildTube(scene) {
  const root=new THREE.Group(), body=new THREE.Group();
  scene.add(root);
  root.add(body);
  body.rotation.y=.215;
  body.position.set(90*Math.cos(.215),0,-90*Math.sin(.215));

  const label=new THREE.CanvasTexture(lettering.printCanvas());
  label.anisotropy=4;
  // Positions and surface normals stay in the studio frame, even as the tube recoils.
  const plastic = kind => new THREE.ShaderMaterial({
    uniforms:{ink:{value:label},part:{value:kind}},
    side:THREE.DoubleSide,
    vertexShader:`
      varying vec3 N;
      varying vec2 printUV;
      varying vec3 local;
      void main(){
        N=normalMatrix*normal;
        local=position;
        printUV=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N,local;
      varying vec2 printUV;
      uniform sampler2D ink;
      uniform int part;
      float bell(float d,float width){return exp(-d*d/(width*width));}
      void main(){
        vec3 n=normalize(N);
        if(n.z<0.) n=-n;
        float up=dot(n,vec3(-.375,.927,0.));
        float along=dot(n,vec3(.927,.375,0.));
        float l=dot(n,normalize(vec3(-.5,.78,.62)));
        float rim=1.-max(0.,n.z);
        float t=local.x/440.;
        vec3 col;
        if(part==0){
          float side=smoothstep(-.54,.5,l);
          vec3 pink=vec3(1.,.192,.69);
          col=mix(vec3(.66,.004,.36),pink,side);
          col+=vec3(.06,.135,.067)*max(0.,l);
          col+=vec3(.11,.021,.085)*bell(up+.85,.22);
          col=mix(col,vec3(.62,.001,.395),.26*smoothstep(.65,.95,t));
          col=mix(col,vec3(.54,.0,.28),.29*rim*rim);
          col*=1.-.23*smoothstep(15.,39.,-local.x);
          vec4 print=texture2D(ink,printUV);
          if(local.z>0. && printUV.x>0. && printUV.x<1. && printUV.y>0. && printUV.y<1.)
            col=mix(col,print.rgb*(.90+.12*side),print.a);
          // Two softbox reflections and a thin edge of light along the laminated seam.
          float slope=up-.56+.25*t;
          float box=bell(slope,.135)*.27+bell(slope,.041)*.45;
          box*=smoothstep(-.035,.08,t)*(1.-smoothstep(.65,.96,t));
          box*=.56+.44*bell(t-.19,.16);
          float shoulder=bell(along+.48,.13)*bell(up-.49,.36);
          float edge=bell(up-.87,.052)*.44+bell(up+.968,.019)*.76;
          float bounce=bell(up+.73-.38*t,.085)*.17;
          float cap=bell(along+.86,.09)*(.23+.24*max(0.,up));
          col=mix(col,vec3(1.,.969,.99),clamp(box+edge+shoulder*.68+bounce+cap,0.,.92));
          col+=vec3(.11,.036,.07)*pow(rim,4.);
          col+=vec3(.012,.016,.014)*(fract(sin(dot(gl_FragCoord.xy,vec2(42.23,15.13)))*43758.54)-.5);
        }else if(part==1){
          float light=smoothstep(-.62,.85,l);
          col=mix(vec3(.66,.64,.23),vec3(.957,1.,.647),light);
          col+=vec3(.09,.08,.07)*bell(up+.89,.12);
          col*=.86+.14*smoothstep(0.,.65,along+.6);
          col=mix(col,vec3(1.,1.,.89),.65*bell(up-.58,.165)+.18*light);
          if(length(local.xz)<18.9)col*=.32;
        }else{
          col=vec3(.69,.0,.518)*(.73+.38*smoothstep(-.68,.68,l));
          col=mix(col,vec3(1.,.39,.84),.6*bell(along+.29,.21)+.14*max(0.,l));
        }
        gl_FragColor=vec4(col,1.);
      }`
  });

  const skin=new THREE.BufferGeometry();
  const rows=[], radial=96, uv=[], indices=[];
  // A quarter ellipse rolls the shoulder into the threaded neck.
  for(let i=0;i<20;i++) {
    const a=i/20*Math.PI/2;
    rows.push([-38*Math.cos(a),31+65*Math.sin(a),31+65*Math.sin(a)]);
  }
  for(let i=0;i<=88;i++) {
    const x=440*i/88, t=x/440;
    rows.push([x,96*(1+.13*t),2+94*Math.pow(1-Math.pow(Math.min(x/421,1),1.72),1.16)]);
  }
  const positions=new Float32Array(rows.length*(radial+1)*3);
  for(let i=0;i<rows.length;i++) {
    const [x]=rows[i];
    for(let j=0;j<=radial;j++) {
      const a=2*Math.PI*(j/radial-.5);
      uv.push((x-4)/411,.5+(a*.56+Math.sin(a)*.44)*.49);
      if(i && j){
        const n=i*(radial+1)+j;
        indices.push(n-radial-2,n-1,n,n-radial-2,n,n-radial-1);
      }
    }
  }
  skin.setIndex(indices);
  skin.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  skin.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const tube=new THREE.Mesh(skin,plastic(0));
  tube.frustumCulled=false;
  body.add(tube);

  const crimp=new THREE.Group(), crimpMat=plastic(2);
  body.add(crimp);
  crimp.position.x=429;
  crimp.add(new THREE.Mesh(new THREE.BoxGeometry(22,216.96,4.5),crimpMat));
  for(let i=0;i<4;i++) {
    const rib=new THREE.Mesh(new THREE.CylinderGeometry(2.28,2.28,216.96,24),crimpMat);
    rib.position.set(-8+i*5.3,0,2.15);
    crimp.add(rib);
  }
  const profile=[[18,-77],[18,-88],[19,-90],[26,-90],[27,-89],[27,-85]];
  for(let i=0;i<5;i++) {
    const x=-85+i*7;
    profile.push([27,x],[31,x+1.5],[31.5,x+2.6],[31,x+3.8],[27,x+5],[27,x+7]);
  }
  profile.push([29,-49],[34,-48],[36,-47],[36,-41],[35,-39],[31,-38],[0,-38]);
  const neck=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),80),plastic(1));
  neck.rotation.z=-Math.PI/2;
  body.add(neck);
  const hole=new THREE.Mesh(new THREE.CircleGeometry(18.4,56),new THREE.MeshBasicMaterial({color:0x490328,side:THREE.DoubleSide}));
  hole.position.x=-79;
  hole.rotation.y=-Math.PI/2;
  body.add(hole);
  const bead=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({
    uniforms:{dye:{value:new THREE.Vector3()}},
    vertexShader:'varying vec3 n; void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 dye;varying vec3 n;void main(){
      vec3 N=normalize(n);
      vec3 color=dye*(.72+.26*N.z)+.18*max(0.,-N.y);
      gl_FragColor=vec4(mix(color,vec3(1.),pow(max(0.,dot(N,normalize(vec3(-.45,.63,.74)))),35.)),1.);
    }`
  }));
  body.add(bead);
  bead.position.set(-90,0,0);
  const sines=[],cosines=[];
  for(let j=0;j<=radial;j++) {
    const a=2*Math.PI*(j/radial-.5);
    sines.push(Math.sin(a)); cosines.push(Math.cos(a));
  }
  function deform(pinch,wag) {
    let k=0;
    for(const [x,ry,rz] of rows){
      const t=Math.max(0,x/440);
      const stretch=1+pinch*(.07-.41*Math.exp(-Math.pow((t-.47)*4.9,2)));
      const lift=wag*t*t*t;
      const depth=1-pinch*.21*Math.sin(Math.PI*t)**2;
      for(let j=0;j<=radial;j++){
        positions[k++]=x;
        positions[k++]=ry*sines[j]*stretch+lift;
        positions[k++]=rz*cosines[j]*depth;
      }
    }
    skin.attributes.position.needsUpdate=true;
    skin.computeVertexNormals();
    crimp.scale.y=1+.07*pinch;
    crimp.position.y=wag*.95;
    crimp.rotation.z=wag*.005;
  }
  let pinch=0, velocity=0, kick=0, age=0, wobble=0;
  let x=0,y=0,scale=1;
  const angle=22*Math.PI/180;
  const hit=$('#tube');
  function place(left,top,size) {
    x=left;y=top;scale=size;
    root.scale.setScalar(size);
    Object.assign(hit.style,{
      left:x+'px',top:(y-111*scale)+'px',width:520*scale+'px',height:222*scale+'px',
      transform:'rotate(-22deg)',clipPath:'polygon(0 35%,10% 35%,12% 19%,17% 7%,100% 0,100% 100%,17% 93%,12% 81%,10% 65%,0 65%)'
    });
    draw(0,false,0,0);
  }
  function draw(dt,held,dye,charge) {
    age+=dt;
    velocity+=((+held-pinch)*244-velocity*19)*dt;
    pinch+=velocity*dt;
    kick*=Math.exp(-dt*26);
    const tremble=held ? Math.sin(age*67)*1.05 : 0;
    root.position.set(x+scale*(kick*7+tremble),-y+scale*(kick*3+tremble),0);
    root.rotation.z=angle+pinch*.006*Math.sin(age*33)+kick*.01;
    wobble=pinch*8*Math.sin(age*21)+velocity*1.4;
    deform(pinch,wobble);
    bead.visible=held;
    if(held) {
      bead.material.uniforms.dye.value.fromArray(dye);
      bead.scale.set(9+charge*21,14+charge*7,14+charge*7);
    }
  }
  return {place,draw,shoot(){kick=1;},get moving(){return Math.abs(pinch)+Math.abs(velocity)+kick>.0005;}};
}
