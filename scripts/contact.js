'use strict';

(() => {
  const contact = document.querySelector('#contact');
  const stage = contact.querySelector('.hire-stage');
  const hire = stage.querySelector('.hire');
  const slot = contact.querySelector('.later-slot');
  const later = slot.querySelector('button');
  const reply = slot.querySelector('.reply');
  const toast = contact.querySelector('.copy-toast');
  const mailbox = contact.querySelector('.mailbox');
  const invitation = contact.querySelector('.invitation');
  const mail = invitation.querySelector('.address');
  const copy = invitation.querySelector('.copy');
  mail.textContent = contact.querySelector('.contact-email').textContent = EMAIL;
  invitation.querySelector('.compose').href = mail.href + '?subject=Interview%20Invitation%20for%20Momoyin';
  const model = createMailbox();
  const messages = ['Wait!!','Wrong button!','I do Figma + 3D!','Click the pink one!'];
  let count = 0, moving = false, x = 0, y = 0, replyTimer, toastTimer;

  function show(el,text) {
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function spring(button) {
    if (motion.matches) return;
    button.animate([
      'translateY(4px) scale(1.08,.76)','scale(.93,1.14)',
      'scale(1.04,.94)','scale(.98,1.03)','none'
    ].map(transform=>({transform})),390);
  }

  function dodge() {
    if (moving || opening || invitation.open || count >= messages.length) return;
    let box = stage.getBoundingClientRect();
    if (Math.min(box.bottom,innerHeight)-Math.max(box.top,0) < slot.offsetHeight+155) {
      stage.scrollIntoView({block:'center',behavior:'instant'});
      box = stage.getBoundingClientRect();
    }
    const pos = slot.getBoundingClientRect();
    const left = pos.left-x, top = pos.top-y;
    // Keep the entire path to the right of Hire Me, including the bounce.
    const minX = hire.getBoundingClientRect().right+12;
    const maxX = Math.max(minX,box.right-pos.width-5);
    const minY = Math.max(box.top,0)+64;
    const maxY = Math.min(box.bottom,innerHeight)-pos.height-16;
    if (maxY < minY) return;
    const random = (a,b) => a+Math.random()*(b-a);
    let dx,dy,best = -1;
    for (let i=0;i<24;i++) {
      const nextX = random(minX,maxX)-left, nextY = random(minY,maxY)-top;
      const distance = Math.max(Math.abs(nextX-x)/(pos.width+8),Math.abs(nextY-y)/(pos.height+15));
      if (distance > best) {
        best = distance;
        dx = nextX;
        dy = nextY;
      }
      if (best > 1) break;
    }
    moving = true;
    clearTimeout(replyTimer);
    reply.classList.remove('show');
    x = dx;
    y = dy;
    slot.style.transition = motion.matches ? 'none' : 'transform .32s cubic-bezier(.25,.8,.3,1)';
    slot.style.transform = `translate(${x}px,${y}px)`;
    const message = messages[count++];
    setTimeout(() => {
      moving = false;
      show(reply,message);
      replyTimer = setTimeout(()=>reply.classList.remove('show'),1500);
      if (count === messages.length) {
        later.classList.add('ready');
        later.setAttribute('aria-haspopup','dialog');
        later.querySelector('span').textContent = 'Okay, hire me!';
      }
      spring(later);
    },motion.matches ? 0 : 320);
  }

  new ResizeObserver(() => {
    slot.style.transition = 'none';
    slot.style.transform = '';
    x = y = 0;
  }).observe(stage);

  function celebrate() {
    if (motion.matches) return;
    const box = contact.getBoundingClientRect();
    const rect = mailbox.getBoundingClientRect();
    for (let i=0;i<32;i++) {
      const piece = document.createElement('span');
      const angle = Math.random()*Math.PI*2;
      const distance = 55+Math.random()*105;
      const dx = distance*Math.cos(angle), dy = distance*Math.sin(angle)-48;
      const size = 6+Math.random()*6;
      piece.className = 'confetti';
      piece.style.cssText = `left:${rect.left-box.left+rect.width/2}px;top:${rect.top-box.top+rect.height/2}px;
        width:${size}px;height:${size*(1+Math.random())}px;--jelly:${['#ff31b0','#f4ffa5','#ffd3ea'][i%3]}`;
      contact.append(piece);
      piece.animate([
        {transform:'scale(.2)',easing:'ease-out'},
        {transform:`translate(${dx}px,${dy}px) rotate(240deg)`,offset:.48,easing:'ease-in'},
        {transform:`translate(${dx*1.22}px,${dy+95}px) rotate(540deg) scale(.45)`,opacity:0}
      ],650+Math.random()*350).onfinish = () => piece.remove();
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(mail.textContent);
      return true;
    } catch {
      // Leave the address selected for manual copying if both methods fail.
      const selection = window.getSelection();
      if (!selection) return false;
      selection.selectAllChildren(mail);
      try {
        if (!document.execCommand('copy')) return false;
        selection.removeAllRanges();
        return true;
      } catch { return false; }
    }
  }

  let opening = false, closing = false, resetCopy;
  function origin() {
    const rect = mailbox.getBoundingClientRect();
    return `translate(${rect.left+rect.width*.42-innerWidth/2}px,${rect.top+rect.height*.53-innerHeight/2}px) scale(.08) rotate(-12deg)`;
  }
  function accept(button) {
    if (opening || invitation.open) return;
    opening = true;
    if (button !== mailbox || !model) spring(button);
    reply.classList.remove('show');
    const rect = mailbox.getBoundingClientRect();
    if (rect.bottom < 80 || rect.top > innerHeight-80) mailbox.scrollIntoView({block:'center',behavior:'instant'});
    model?.setOpen(true);
    setTimeout(celebrate,motion.matches ? 0 : 330);
    setTimeout(() => {
      invitation.showModal();
      opening = false;
      if (!motion.matches) invitation.animate([
        {transform:origin(),opacity:0},{transform:'scale(1.04) rotate(2deg)',opacity:1,offset:.7},
        {transform:'none'}
      ],{duration:480,easing:'ease-out'});
    },motion.matches ? 0 : 520);
  }
  async function tuck() {
    if (closing) return;
    closing = true;
    if (!motion.matches) await invitation.animate([
      {transform:'none'},{transform:origin(),opacity:0}
    ],{duration:300,easing:'ease-in'}).finished;
    invitation.close();
    model?.setOpen(false);
    closing = false;
    toast.classList.remove('show');
    copy.textContent = 'Copy Email';
  }
  invitation.querySelector('.tuck').onclick = tuck;
  invitation.oncancel = e => { e.preventDefault(); tuck(); };
  invitation.onclick = e => {
    const r = invitation.getBoundingClientRect();
    if (e.target === invitation && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) tuck();
  };
  copy.onclick = async () => {
    const copied = await copyEmail();
    if (!invitation.open) return;
    clearTimeout(resetCopy);
    clearTimeout(toastTimer);
    if (copied) {
      toast.classList.remove('show');
      copy.textContent = 'Copied! ✓';
      spring(copy);
      resetCopy = setTimeout(()=>copy.textContent='Copy Email',2200);
    } else {
      show(toast,'Copy blocked. Copy the address or tap it to email me.');
      toastTimer = setTimeout(()=>toast.classList.remove('show'),3000);
    }
  };
  mailbox.onclick = () => accept(mailbox);
  hire.onclick = () => accept(hire);
  later.onpointerenter = e => { if (e.pointerType === 'mouse') dodge(); };
  later.onclick = () => {
    if (moving) return;
    if (count < messages.length) dodge();
    else accept(later);
  };

  function createMailbox() {
    if (!window.THREE) return;
    const canvas = mailbox.querySelector('canvas');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    } catch { return; }
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-3,3,3,-3,.1,40);
    camera.position.z = 12;
    const box = new THREE.Group();
    scene.add(box);

    // Broad studio reflections across the arch and the beveled door.
    const sky = document.createElement('canvas');
    sky.width = 512;
    sky.height = 256;
    const ctx = sky.getContext('2d');
    ctx.fillStyle = '#34112b';
    ctx.fillRect(0,0,512,256);
    ctx.fillStyle = 'white';
    ctx.fillRect(30,44,175,27);
    ctx.fillRect(320,58,20,88);
    ctx.fillRect(390,86,92,12);
    ctx.fillStyle = '#ffd3ea';
    ctx.fillRect(15,170,400,22);
    const env = new THREE.CanvasTexture(sky);
    env.mapping = THREE.EquirectangularReflectionMapping;
    env.colorSpace = THREE.SRGBColorSpace;
    scene.environment = env;
    scene.add(new THREE.HemisphereLight(0xfff5fa,0xff94ce,1.45));
    function light(x,y,z,power) {
      const lamp = new THREE.DirectionalLight(0xffffff,power);
      lamp.position.set(x,y,z);
      scene.add(lamp);
    }
    light(-4,6,5,1.9);
    light(4,2,-4,2.8);
    function gloss(color) {
      return new THREE.MeshPhysicalMaterial({color,roughness:.19,clearcoat:1,clearcoatRoughness:.085});
    }
    const pink = gloss(0xff31b0), rose = gloss(0xffd3ea), grape = gloss(0xb00084);
    const lemon = gloss(0xf4ffa5);
    lemon.emissive.setHex(0x383807);
    pink.transparent = true;
    pink.opacity = .94;
    const inside = new THREE.MeshStandardMaterial({color:0x39051b});
    function add(parent,geometry,material,x,y,z) {
      const mesh = new THREE.Mesh(geometry,material);
      mesh.position.set(x,y,z);
      parent.add(mesh);
      return mesh;
    }
    function padded(shape,depth,bevel) {
      return new THREE.ExtrudeGeometry(shape,{depth,curveSegments:36,
        bevelSegments:8,bevelSize:bevel,bevelThickness:bevel});
    }
    function arch(radius,depth,bevel) {
      const s = new THREE.Shape();
      s.moveTo(-radius+.15,0);
      s.lineTo(radius-.15,0);
      s.quadraticCurveTo(radius,0,radius,.15);
      s.lineTo(radius,1.1);
      s.absarc(0,1.1,radius,0,Math.PI,false);
      s.lineTo(-radius,.15);
      s.quadraticCurveTo(-radius,0,-radius+.15,0);
      return padded(s,depth,bevel);
    }
    add(box,arch(1.05,2.58,.14),pink,0,-.85,-1.29);
    add(box,arch(1,.03,.04),inside,0,-.87,1.43);
    add(box,new THREE.CylinderGeometry(.32,.4,.78,48),grape,0,-1.28,0);
    const foot = add(box,new THREE.SphereGeometry(1,48,24),pink,0,-1.66,0);
    foot.scale.set(1.03,.19,.86);

    const door = new THREE.Group();
    door.position.set(0,-.88,1.56);
    box.add(door);
    add(door,arch(.91,.07,.09),rose,0,0,0);
    // Heart-shaped seal on the flap.
    const heart = new THREE.Shape();
    heart.moveTo(0,0);
    heart.bezierCurveTo(-.8,.55,-.25,.87,0,.54);
    heart.bezierCurveTo(.25,.87,.8,.55,0,0);
    add(door,padded(heart,.04,.045),pink,0,.69,.18);
    const latch = add(door,new THREE.CapsuleGeometry(.08,.34,8,24),grape,0,1.7,.22);
    latch.rotation.z = Math.PI/2;

    const flag = new THREE.Group();
    flag.position.set(1.27,-.04,.7);
    box.add(flag);
    add(flag,new THREE.CapsuleGeometry(.073,1.98,8,24),lemon,0,.99,0);
    const tab = new THREE.Shape();
    tab.moveTo(0,0); tab.lineTo(.62,0); tab.lineTo(.62,.42); tab.lineTo(0,.42); tab.closePath();
    add(flag,padded(tab,.08,.065),lemon,-.04,1.56,0).rotation.y = Math.PI/2;
    add(flag,new THREE.SphereGeometry(.17,32,20),lemon,.04,0,0);

    let active = false, frame, last, clock = 0, impulse = 0, open = false;
    let lift = 0, velocity = 0, flap = 0, mx = 0, my = 0;
    function draw(now) {
      const dt = Math.min(.04,(now-last)/1000);
      last = now;
      const still = motion.matches;
      if (!still) clock += dt;
      const target = Number(open);
      velocity = (velocity+(target-lift)*170*dt)*Math.exp(-10*dt);
      lift = still ? target : lift+velocity*dt;
      flap += (target-flap)*(still ? 1 : 1-Math.exp(-8*dt));
      flag.rotation.x = (lift-1)*Math.PI/2;
      door.rotation.x = flap*1.85;
      const wave = still ? 0 : Math.sin(clock*2);
      const squash = still ? 0 : impulse*Math.cos(clock*23)+.012*wave;
      impulse *= Math.exp(-6*dt);
      box.scale.set(1+squash*.56,1-squash,1+squash*.4);
      box.position.set(.14,-.02+.065*wave,0);
      box.rotation.y += (-.62+(still ? 0 : mx*.17)-box.rotation.y)*Math.min(1,dt*9);
      box.rotation.x += (.21+(still ? 0 : my*.11)-box.rotation.x)*Math.min(1,dt*9);
      renderer.render(scene,camera);
      frame = requestAnimationFrame(draw);
    }
    box.rotation.set(.21,-.62,0);
    mailbox.onpointerenter = () => { impulse = .09; };
    mailbox.onpointermove = e => {
      const rect = mailbox.getBoundingClientRect();
      mx = 2*(e.clientX-rect.left)/rect.width-1;
      my = 2*(e.clientY-rect.top)/rect.height-1;
    };
    mailbox.onpointerleave = () => { mx = my = 0; };
    new ResizeObserver(() => {
      const w = mailbox.clientWidth, h = mailbox.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      renderer.setSize(w,h,false);
      camera.right = 2.95*w/h;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
    }).observe(mailbox);
    new IntersectionObserver(([entry]) => {
      if (active === entry.isIntersecting) return;
      active = entry.isIntersecting;
      if (active) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      } else cancelAnimationFrame(frame);
    }).observe(contact);
    mailbox.querySelector('span').hidden = true;
    return {setOpen(value) {
      open = value;
      impulse = .19;
      clock = 0;
    }};
  }
})();
