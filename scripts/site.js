'use strict';

const EMAIL = 'lingyin1997@gmail.com';
const $ = selector => document.querySelector(selector);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const projects = [
  ['Oculus website', 'A Campus Library & Management Portal.', 'oculus', 'https://oculus-uts-website.vercel.app/'],
  ['Learnly', 'An Education Platform.', 'Learnly', 'https://learnly-education-website.vercel.app/'],
  ['ReFix', 'An Electronics Repair Studio.', 'ReFix', 'https://refix-website.vercel.app/'],
  ['LinguaLink', 'A Cross-Platform Language Learning App.', 'LinguaLink', 'https://lingyin29.github.io/LinguaLink-flutter-project/'],
  ['Dragon Fire', 'The first Trading Card I learned to make in Figma.', 'Dragon Fire'],
  ['Baby Duck', 'The Trading Card I learned to make in Figma.', 'Baby Duck']
].map(([name, line, file, url]) => ({name, line, image:'asset/' + file + '.png', url}));

const facts = [
  ['website', "Built so far, and I'm still counting."],
  ['Figma', 'Where most ideas get their first shape.'],
  ['GitHub', 'Where I push the projects.'],
  ['UI/UX', 'User-centred from the first sketch.'],
  ['Motion', 'Movement that makes a page feel alive.'],
  ['CSS', 'guess it.'],
  ['Say hello', "Tell me what you'd like to build."],
  ['React', 'For the parts that need to work hard.'],
  ['Codex', 'My favourite building partner.'],
  ['HTML', 'You know it right?'],
  ['Framer', 'For sites that need to move fast.'],
  ['print("Hello, World!")', "Tell me what you'd like to build."],
  ['Python', 'programming language.']
].map(([name,line]) => ({name, line}));

const flavours = ['#ffc400','#6a1fff','#00a862','#ff31b0','#1e8bff','#ff6a13','#f4ffa5','#e4002b'];
const preview = $('#preview');
const card = $('#card');
const hero = $('#home');
let returnFocus;

for (const a of document.querySelectorAll('[data-mail]')) a.href = 'mailto:' + EMAIL;
$('footer a').addEventListener('click', e => {
  if (motion.matches) return;
  e.currentTarget.animate([
    {transform:'scale(1.1,.76)'}, {transform:'translateY(-9px) scale(.94,1.12)'},
    {transform:'scale(1.04,.94)'}, {transform:'none'}
  ], {duration:420,easing:'ease-out'});
});

function projectAction(project) {
  const el = document.createElement(project.url ? 'a' : 'button');
  if (project.url) {
    el.href = project.url;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  } else {
    el.setAttribute('aria-haspopup', 'dialog');
    el.addEventListener('click', () => {
      closePreview(true);
      card.setAttribute('aria-label', project.name);
      cardImage.src = project.image;
      cardImage.alt = project.name + ' trading card';
      cardFace.disabled = !window.THREE || card.classList.contains('no-jelly');
      cardFace.querySelector('.speech').hidden = cardFace.disabled;
      card.showModal();
    });
  }
  return el;
}

projects.forEach((project, i) => {
  const key = projectAction(project);
  key.className = 'key';
  key.innerHTML = `<span class="photo"><img src="${project.image}" alt="" loading="lazy"></span>
    <span class="key-head"><span class="name">${project.name}</span>
      <svg class="icon" aria-hidden="true"><use href="#diagonal"/></svg></span>
    <span class="caption">${project.line}</span>`;
  $('#keyboard').append(key);
});

function closePreview(restore = false) {
  if (preview.hidden) return;
  preview.hidden = true;
  if (restore) returnFocus?.focus({preventScroll:true});
}

function showPreview(item, anchor) {
  returnFocus = anchor;
  const img = $('#preview img');
  img.hidden = !item.image;
  if (item.image) img.src = item.image;
  $('#preview-name').textContent = item.name;
  $('#preview p').textContent = item.line;
  const slot = $('#preview .cta');
  slot.replaceChildren();
  if (item.image || item.name === 'Say hello') {
    const action = item.image ? projectAction(item) : document.createElement('a');
    if (!item.image) action.href = 'mailto:' + EMAIL;
    action.textContent = item.image ? (item.url ? 'Open project' : 'View 3D card') : 'Email me';
    action.className = 'pill primary';
    slot.append(action);
  }
  preview.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const x = rect.left + (rect.width - preview.offsetWidth) / 2;
  let y = rect.top - preview.offsetHeight - 12;
  if (y < 12 && rect.bottom + preview.offsetHeight + 24 < innerHeight) y = rect.bottom + 12;
  preview.style.left = clamp(x, 12, hero.clientWidth - preview.offsetWidth - 12) + 'px';
  preview.style.top = clamp(y, 12, innerHeight - preview.offsetHeight - 12) + 'px';
  $('#preview .close').focus({preventScroll:true});
}

$('#preview .close').onclick = () => closePreview(true);
$('#card .close').onclick = () => card.close();
card.addEventListener('click', e => { if (e.target === card) card.close(); });
const cardFace = $('#card .stage');
const cardImage = $('#card img');
const cardTools = $('#card .card-tools');
const ouch = $('#card .ouch');
let cardJelly;

function resetCard() {
  cardJelly?.dispose();
  cardJelly = null;
  card.classList.remove('jelly');
  cardTools.hidden = ouch.hidden = true;
  ouch.classList.remove('pop');
  cardFace.removeAttribute('aria-label');
  if (card.open) cardFace.focus({preventScroll:true});
}
card.addEventListener('close', resetCard);
cardTools.querySelector('button').onclick = resetCard;

cardFace.onclick = e => {
  if (cardJelly) {
    if (e.detail === 0) cardJelly.squish();
    return;
  }
  if (!cardImage.complete || !cardImage.naturalWidth) return;
  const canvas = document.createElement('canvas');
  const events = new AbortController();
  const options = {signal:events.signal};
  let stage, view, geo, map, frame, timer, pointer, scale;
  cardJelly = {dispose, squish};
  function dispose() {
    events.abort();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    view?.remove();
    geo?.dispose();
    map?.dispose();
    stage?.dispose();
    canvas.remove();
  }
  function fallback() {
    resetCard();
    card.classList.add('no-jelly');
    cardFace.disabled = true;
    cardFace.querySelector('.speech').hidden = true;
    $('#card .close').focus();
  }
  try {
    stage = Jelly.renderer(canvas);
    // Exclude transparent PNG padding and baked shadows from the inflated face.
    const [x,y,width,height] = cardImage.src.includes('Dragon') ? [17,13,518,668] : [35,57,448,577];
    const art = document.createElement('canvas');
    art.width = width;
    art.height = height;
    art.getContext('2d').drawImage(cardImage,x,y,width,height,0,0,width,height);
    map = new THREE.CanvasTexture(art);
    const w = 160, h = w * height / width, radius = 16;
    geo = Jelly.inflate(w,h,2,(u,v) => radius - Math.hypot(
      Math.max(0,Math.abs(u)-w/2+radius),Math.max(0,Math.abs(v)-h/2+radius)
    ),.46);
    view = Jelly.create(stage.scene,{geo,w,h,map,cardArt:true},0);
    view.order(0);
    card.append(canvas);
    card.classList.add('jelly');
    cardTools.hidden = false;
    cardFace.setAttribute('aria-label',cardImage.alt + ', press to squish');
    function resize() {
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      stage.resize(cw,ch);
      scale = cardImage.clientWidth / cardImage.naturalWidth * width / w;
      view.group.scale.setScalar(scale);
      view.group.position.set(cw/2,-ch/2,180);
      stage.draw();
    }
    resize();
    window.addEventListener('resize',resize,options);
    canvas.addEventListener('webglcontextlost',fallback,options);
  } catch {
    fallback();
    return;
  }

  let last;
  function animate(now) {
    view.tick(clamp((now-last)/1000,0,1/30));
    last = now;
    stage.draw();
    frame = view.moving ? requestAnimationFrame(animate) : 0;
  }
  function move(x,y,grab = false) {
    const rect = cardFace.getBoundingClientRect();
    const dx = x-rect.left, dy = y-rect.top;
    const u = (dx-rect.width/2)/scale, v = (rect.height/2-dy)/scale;
    if (grab) view.grab(u,v);
    view.target.set(u,v).sub(view.grip);
    ouch.style.left = clamp(dx,55,rect.width-55)+'px';
    ouch.style.top = clamp(dy-64,0,rect.height-50)+'px';
  }
  function press(x,y) {
    clearTimeout(timer);
    move(x,y,true);
    view.tick(1/60);
    ouch.hidden = false;
    ouch.classList.remove('pop');
    void ouch.offsetWidth;
    ouch.classList.add('pop');
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  function release() {
    pointer = null;
    view.drop();
    timer = setTimeout(() => ouch.classList.remove('pop'),300);
  }
  cardFace.addEventListener('pointerdown', e => {
    if (pointer != null || e.button !== 0) return;
    pointer = e.pointerId;
    cardFace.setPointerCapture(pointer);
    press(e.clientX,e.clientY);
  },options);
  cardFace.addEventListener('pointermove', e => {
    if (e.pointerId === pointer) move(e.clientX,e.clientY);
  },options);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    cardFace.addEventListener(type, e => {
      if (e.pointerId === pointer) release();
    },options);
  }
  function squish() {
    if (pointer != null) return;
    const rect = cardFace.getBoundingClientRect();
    press(rect.left+rect.width/2,rect.top+rect.height/2);
    timer = setTimeout(release,220);
  }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePreview(true); });
document.addEventListener('pointerdown', e => { if (!preview.contains(e.target)) closePreview(); });
window.addEventListener('resize', () => closePreview());
window.addEventListener('scroll', () => closePreview(), {passive:true});
