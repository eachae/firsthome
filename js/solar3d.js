/* COSMOS — 태양계 3D (Three.js)
   라이브러리는 js/vendor/ 에 함께 넣어 두었으므로 인터넷 없이도 동작합니다.
   크기·거리는 보기 좋게 줄인 값이고, 공전 주기의 '비율'만 실제와 같게 맞췄습니다. */

import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const stage  = document.getElementById('stage');
const canvas = document.getElementById('scene');
const msgBox = document.getElementById('stageMsg');

/* ── 행성 데이터 ───────────────────────────────────────────
   r: 화면상 반지름 · d: 태양에서의 화면상 거리 · days: 실제 공전 주기(일)
   spin: 자전 느낌 · tilt: 자전축 기울기(도) */
const DATA = [
  { id:'mercury', ko:'수성',   en:'MERCURY', r:0.55, d:14,  days:88,     spin:0.6, tilt:0,
    color:0x9a948c, kind:'rock',
    desc:'태양에서 가장 가깝고 가장 작은 행성입니다. 공기가 거의 없어 낮과 밤의 온도 차가 극단적으로 큽니다.',
    facts:{ '지름':'약 4,879 km', '태양까지':'0.39 AU', '공전 주기':'약 88일', '위성':'없음' } },

  { id:'venus',   ko:'금성',   en:'VENUS',   r:0.92, d:19,  days:225,    spin:-0.3, tilt:177,
    color:0xd8b97a, kind:'rock',
    desc:'표면이 가장 뜨거운 행성입니다. 두꺼운 이산화탄소 대기가 열을 가둬, 수성보다 멀어도 더 뜨겁습니다.',
    facts:{ '지름':'약 12,104 km', '태양까지':'0.72 AU', '공전 주기':'약 225일', '표면 온도':'약 460℃' } },

  { id:'earth',   ko:'지구',   en:'EARTH',   r:1.00, d:25,  days:365,    spin:1.0, tilt:23.4,
    color:0x3b7fd4, kind:'earth', moon:true,
    desc:'지금까지 생명이 확인된 유일한 행성입니다. 액체 상태의 물과 숨 쉴 수 있는 대기를 가지고 있습니다.',
    facts:{ '지름':'약 12,756 km', '태양까지':'1 AU', '공전 주기':'약 365일', '위성':'1개 (달)' } },

  { id:'mars',    ko:'화성',   en:'MARS',    r:0.70, d:32,  days:687,    spin:0.95, tilt:25.2,
    color:0xc1552f, kind:'rock',
    desc:'붉은 흙(산화철) 때문에 붉게 보입니다. 과거 물이 흐른 흔적이 있어 탐사선이 가장 많이 찾아가는 행성입니다.',
    facts:{ '지름':'약 6,792 km', '태양까지':'1.52 AU', '공전 주기':'약 687일', '위성':'2개' } },

  { id:'jupiter', ko:'목성',   en:'JUPITER', r:3.20, d:52,  days:4333,   spin:2.4, tilt:3.1,
    color:0xc89b6a, kind:'gas', spot:true,
    desc:'태양계에서 가장 큰 행성입니다. 표면의 대적점은 수백 년 이어진 거대한 폭풍입니다.',
    facts:{ '지름':'약 142,984 km', '지구 대비':'약 11배', '태양까지':'5.2 AU', '공전 주기':'약 12년' } },

  { id:'saturn',  ko:'토성',   en:'SATURN',  r:2.70, d:72,  days:10759,  spin:2.2, tilt:26.7,
    color:0xd9c190, kind:'gas', ring:true,
    desc:'뚜렷한 고리로 유명합니다. 고리는 하나의 판이 아니라 수많은 얼음과 돌 조각이 모여 있는 것입니다.',
    facts:{ '지름':'약 120,536 km', '태양까지':'9.5 AU', '공전 주기':'약 29년', '특징':'얼음 고리' } },

  { id:'uranus',  ko:'천왕성', en:'URANUS',  r:1.70, d:92,  days:30687,  spin:-1.4, tilt:98,
    color:0x89ccd4, kind:'ice', ring:true, thinRing:true,
    desc:'자전축이 거의 옆으로 누워 있어서, 공처럼 구르듯 돌며 태양을 공전합니다.',
    facts:{ '지름':'약 51,118 km', '태양까지':'19.2 AU', '공전 주기':'약 84년', '자전축':'약 98°' } },

  { id:'neptune', ko:'해왕성', en:'NEPTUNE', r:1.65, d:110, days:60190,  spin:1.5, tilt:28.3,
    color:0x3b62c4, kind:'ice',
    desc:'태양에서 가장 먼 행성이며, 태양계에서 가장 빠른 바람이 부는 곳으로 알려져 있습니다.',
    facts:{ '지름':'약 49,528 km', '태양까지':'30.1 AU', '공전 주기':'약 165년', '위성':'14개 이상' } }
];

const SUN_INFO = {
  id:'sun', ko:'태양', en:'THE SUN',
  desc:'스스로 빛을 내는 별입니다. 태양계 전체 질량의 99% 이상을 차지해 나머지 천체를 모두 붙잡아 돌게 합니다.',
  facts:{ '지름':'약 139만 km', '지구 대비':'약 109배', '표면 온도':'약 5,500℃', '분류':'항성' }
};

/* ── 텍스처를 코드로 그립니다 (이미지 파일 없이) ───────── */
function noiseCanvas(size, base, draw){
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const hex = n => '#' + n.toString(16).padStart(6, '0');

function planetTexture(p){
  const base = hex(p.color);
  return noiseCanvas(512, base, (g, s) => {
    if (p.kind === 'gas' || p.kind === 'ice'){
      // 가로 줄무늬 (기체 행성의 띠)
      const bands = p.kind === 'gas' ? 26 : 14;
      for (let i = 0; i < bands; i++){
        const y = i / bands * s, h = s / bands;
        const light = (Math.sin(i * 1.7) + Math.sin(i * 0.6)) * 0.5;
        g.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.abs(light) * 0.07) + ')';
        g.fillRect(0, y, s, h * (0.6 + Math.random() * 0.5));
        g.fillStyle = 'rgba(0,0,0,' + (0.02 + Math.random() * 0.05) + ')';
        g.fillRect(0, y + h * 0.6, s, h * 0.35);
      }
      if (p.spot){                                    // 목성의 대적점
        g.fillStyle = 'rgba(190,80,50,.75)';
        g.beginPath(); g.ellipse(s * 0.68, s * 0.62, s * 0.085, s * 0.045, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(230,140,110,.35)';
        g.beginPath(); g.ellipse(s * 0.68, s * 0.62, s * 0.05, s * 0.025, 0, 0, Math.PI * 2); g.fill();
      }
    } else if (p.kind === 'earth'){
      // 대륙처럼 보이는 얼룩 + 구름
      g.fillStyle = '#2f7a46';
      for (let i = 0; i < 26; i++){
        g.beginPath();
        g.ellipse(Math.random() * s, s * (0.2 + Math.random() * 0.6),
                  s * (0.03 + Math.random() * 0.1), s * (0.02 + Math.random() * 0.07),
                  Math.random() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(245,250,255,.75)';          // 극지방
      g.fillRect(0, 0, s, s * 0.06); g.fillRect(0, s * 0.94, s, s * 0.06);
      g.fillStyle = 'rgba(255,255,255,.30)';          // 구름
      for (let i = 0; i < 40; i++){
        g.beginPath();
        g.ellipse(Math.random() * s, Math.random() * s, s * (0.02 + Math.random() * 0.06), s * 0.015,
                  Math.random() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // 암석 행성: 크레이터 느낌의 얼룩
      for (let i = 0; i < 420; i++){
        const rr = s * (0.004 + Math.random() * 0.02);
        g.fillStyle = 'rgba(0,0,0,' + (0.05 + Math.random() * 0.18) + ')';
        g.beginPath(); g.arc(Math.random() * s, Math.random() * s, rr, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,' + (0.02 + Math.random() * 0.07) + ')';
        g.beginPath(); g.arc(Math.random() * s, Math.random() * s, rr * 0.7, 0, Math.PI * 2); g.fill();
      }
    }
  });
}

function glowTexture(){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0,    'rgba(255,245,200,1)');
  grad.addColorStop(0.22, 'rgba(255,190,80,.55)');
  grad.addColorStop(0.55, 'rgba(255,140,40,.16)');
  grad.addColorStop(1,    'rgba(255,120,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function ringTexture(thin){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 8;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 8);
  for (let x = 0; x < 1024; x++){
    const t = x / 1024;                                   // 0 = 안쪽, 1 = 바깥쪽
    // 가는 고리들이 촘촘히 겹친 느낌
    let a = 0.45 + 0.35 * Math.sin(t * 90) * Math.sin(t * 17);
    a *= Math.min(1, t * 6) * (1 - Math.pow(t, 3));       // 안팎 가장자리는 옅게
    if (!thin && t > 0.60 && t < 0.66) a *= 0.12;         // 카시니 간극
    if (thin) a *= 0.45;
    const col = thin ? '150,220,235,' : '238,224,192,';
    g.fillStyle = 'rgba(' + col + Math.max(0, a).toFixed(3) + ')';
    g.fillRect(x, 0, 1, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ── 장면 만들기 ───────────────────────────────────────── */
let renderer, scene, camera, controls, raycaster, pointer;
let sun, sunGlow, belt, moonPivot;
const planets = [];          // { data, pivot, mesh, orbitLine, label }
const orbitLines = [];
let running = true, speed = 1, clock, elapsed = 0;
let focusTarget = null;      // 카메라가 따라가는 행성

function build(){
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  scene.fog = null;

  camera = new THREE.PerspectiveCamera(50, stage.clientWidth / stage.clientHeight, 0.1, 4000);
  camera.position.set(0, 42, 95);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = 420;
  controls.target.set(0, 0, 0);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  clock = new THREE.Clock();

  addStars();
  addSun();
  DATA.forEach(addPlanet);
  addBelt();

  scene.add(new THREE.AmbientLight(0x6688cc, 0.35));   // 아주 약한 환경광
  const rim = new THREE.DirectionalLight(0x8899ff, 0.35);
  rim.position.set(-1, 0.6, -1);
  scene.add(rim);
}

function addStars(){
  // 별 6천 개 — 거리와 밝기를 조금씩 다르게
  const n = 6000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++){
    const r = 600 + Math.random() * 900;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(Math.random() * 2 - 1);
    pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
    pos[i*3+1] = r * Math.cos(ph) * 0.6;
    pos[i*3+2] = r * Math.sin(ph) * Math.sin(th);
    const t = Math.random();
    c.setHSL(t < 0.75 ? 0.58 : 0.09, t < 0.75 ? 0.25 : 0.5, 0.65 + Math.random() * 0.3);
    col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
    size:1.6, sizeAttenuation:true, vertexColors:true, transparent:true, opacity:0.9, depthWrite:false
  })));

  // 은하수 느낌의 먼 성운 띠
  const neb = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 32),
    new THREE.MeshBasicMaterial({ color:0x121a33, side:THREE.BackSide, transparent:true, opacity:0.55 })
  );
  scene.add(neb);
}

function addSun(){
  sun = new THREE.Mesh(
    new THREE.SphereGeometry(5, 48, 48),
    new THREE.MeshBasicMaterial({ color:0xffcf57 })
  );
  sun.userData.info = SUN_INFO;
  scene.add(sun);

  sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map:glowTexture(), color:0xffffff, transparent:true,
    blending:THREE.AdditiveBlending, depthWrite:false
  }));
  sunGlow.scale.set(34, 34, 1);
  scene.add(sunGlow);

  // decay 0 — 교실에서 바깥쪽 행성도 잘 보이도록 거리에 따라 어두워지지 않게 합니다
  const light = new THREE.PointLight(0xfff0cc, 2.6, 0, 0);
  scene.add(light);

  makeLabel(sun, '태양', true);
}

function addPlanet(p){
  const pivot = new THREE.Object3D();                 // 태양을 도는 축
  scene.add(pivot);

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(p.r, 40, 40),
    new THREE.MeshStandardMaterial({
      map: planetTexture(p),
      roughness: p.kind === 'gas' || p.kind === 'ice' ? 0.85 : 0.95,
      metalness: 0.02
    })
  );
  mesh.position.x = p.d;
  mesh.rotation.z = THREE.MathUtils.degToRad(p.tilt);
  mesh.userData.info = p;
  pivot.add(mesh);

  if (p.ring){
    const inner = p.r * 1.35, outer = p.r * (p.thinRing ? 1.8 : 2.3);
    const ringGeo = new THREE.RingGeometry(inner, outer, 128, 1);
    // 기본 UV 는 고리를 따라 돌기만 해서 무늬가 안 보입니다.
    // 안쪽→바깥쪽(반지름 방향)으로 텍스처가 깔리도록 UV 를 다시 계산합니다.
    const pos = ringGeo.attributes.position, uv = ringGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++){
      const d = Math.hypot(pos.getX(i), pos.getY(i));
      uv.setXY(i, (d - inner) / (outer - inner), 0.5);
    }
    uv.needsUpdate = true;
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        map:ringTexture(p.thinRing), side:THREE.DoubleSide,
        transparent:true, opacity: p.thinRing ? 0.55 : 0.95, depthWrite:false
      })
    );
    ring.rotation.x = Math.PI / 2 - THREE.MathUtils.degToRad(p.thinRing ? 8 : 18);
    mesh.add(ring);
  }

  if (p.moon){                                        // 지구의 달
    moonPivot = new THREE.Object3D();
    mesh.add(moonPivot);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(p.r * 0.27, 20, 20),
      new THREE.MeshStandardMaterial({ color:0xb9b4ad, roughness:1 })
    );
    moon.position.x = p.r * 2.4;
    moonPivot.add(moon);
  }

  // 궤도선
  const pts = [];
  for (let i = 0; i <= 160; i++){
    const a = i / 160 * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * p.d, 0, Math.sin(a) * p.d));
  }
  const line = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color:0x7dd3fc, transparent:true, opacity:0.16 })
  );
  scene.add(line);
  orbitLines.push(line);

  const label = makeLabel(mesh, p.ko, false);
  planets.push({ data:p, pivot, mesh, label });
}

function addBelt(){
  // 소행성대 — 작은 돌 900개
  const n = 900;
  const geo = new THREE.DodecahedronGeometry(0.16, 0);
  const mat = new THREE.MeshStandardMaterial({ color:0x8b8b96, roughness:1 });
  belt = new THREE.InstancedMesh(geo, mat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2;
    const r = 38 + Math.random() * 7;
    const y = (Math.random() - 0.5) * 1.6;
    const sc = 0.4 + Math.random() * 1.3;
    q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
    s.set(sc, sc, sc);
    m.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q, s);
    belt.setMatrixAt(i, m);
  }
  belt.instanceMatrix.needsUpdate = true;
  scene.add(belt);
}

/* ── 이름표 (HTML 로 그려서 또렷하게) ─────────────────── */
const labelBox = document.getElementById('labels');
function makeLabel(obj3d, text, isSun){
  const el = document.createElement('div');
  el.className = 'label' + (isSun ? ' sun' : '');
  el.textContent = text;
  labelBox.appendChild(el);
  return { el, obj3d };
}
const labels = [];
function collectLabels(){
  labels.length = 0;
  labels.push({ el: labelBox.children[0], obj: sun });
  planets.forEach(function(p, i){ labels.push({ el: labelBox.children[i + 1], obj: p.mesh }); });
}
const v = new THREE.Vector3();
function drawLabels(){
  const w = stage.clientWidth, h = stage.clientHeight;
  labels.forEach(function(l){
    l.obj.getWorldPosition(v);
    const dist = camera.position.distanceTo(v);
    v.project(camera);
    const visible = v.z < 1 && dist < 330;
    l.el.style.display = visible ? 'block' : 'none';
    if (!visible) return;
    l.el.style.left = ((v.x * 0.5 + 0.5) * w) + 'px';
    l.el.style.top  = ((-v.y * 0.5 + 0.5) * h - 22) + 'px';
    l.el.style.opacity = Math.max(0.25, 1 - dist / 330);
  });
}

/* ── 애니메이션 ────────────────────────────────────────── */
function animate(){
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  if (running) elapsed += dt * speed;

  // 지구의 1년을 약 12초로 보고, 나머지는 실제 주기 비율대로
  planets.forEach(function(p){
    const years = elapsed / 12;
    p.pivot.rotation.y = -years * (365 / p.data.days) * Math.PI * 2;
    p.mesh.rotation.y += dt * (running ? speed : 0) * p.data.spin * 0.6;
  });
  if (moonPivot && running) moonPivot.rotation.y -= dt * speed * 1.6;
  if (belt && running) belt.rotation.y -= dt * speed * 0.03;
  if (sun) sun.rotation.y += dt * 0.02;

  if (focusTarget){                                   // 선택한 행성을 따라갑니다
    focusTarget.getWorldPosition(v);
    controls.target.lerp(v, 0.08);
  }

  controls.update();
  renderer.render(scene, camera);
  drawLabels();
}

/* ── 조작 ──────────────────────────────────────────────── */
function onResize(){
  const w = stage.clientWidth, h = stage.clientHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

function pickAt(ev){
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const targets = [sun].concat(planets.map(p => p.mesh));
  const hit = raycaster.intersectObjects(targets, false)[0];
  return hit ? hit.object : null;
}

const info = {
  box:   document.getElementById('info'),
  en:    document.getElementById('infoEn'),
  name:  document.getElementById('infoName'),
  desc:  document.getElementById('infoDesc'),
  facts: document.getElementById('infoFacts')
};
function showInfo(obj){
  const d = obj.userData.info;
  if (!d) return;
  info.en.textContent   = d.en;
  info.name.textContent = d.ko;
  info.desc.textContent = d.desc;
  info.facts.innerHTML  = Object.keys(d.facts).map(function(k){
    return '<div><dt>' + k + '</dt><dd>' + d.facts[k] + '</dd></div>';
  }).join('');
  info.box.hidden = false;
  if (window.SFX) SFX.play('open');
}
function focusOn(obj){
  focusTarget = obj === sun ? null : obj;
  obj.getWorldPosition(v);
  const r = obj.geometry.parameters.radius || 5;
  const dir = new THREE.Vector3().subVectors(camera.position, v).normalize();
  const want = v.clone().add(dir.multiplyScalar(Math.max(r * 9, 10))).add(new THREE.Vector3(0, r * 2.2, 0));
  camera.position.copy(want);
  controls.target.copy(v);
}

function wire(){
  addEventListener('resize', onResize);

  // 클릭: 드래그와 구분하기 위해 움직임이 작을 때만 선택
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x:e.clientX, y:e.clientY }; });
  canvas.addEventListener('pointerup', function(e){
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    const obj = pickAt(e);
    if (obj){ showInfo(obj); focusOn(obj); }
  });
  canvas.addEventListener('pointermove', function(e){
    canvas.style.cursor = pickAt(e) ? 'pointer' : 'grab';
  });

  document.getElementById('infoX').addEventListener('click', function(){
    info.box.hidden = true; focusTarget = null;
  });

  const playBtn = document.getElementById('playBtn');
  playBtn.addEventListener('click', function(){
    running = !running;
    playBtn.textContent = running ? '❚❚ 멈춤' : '▶ 재생';
    playBtn.setAttribute('aria-pressed', running ? 'true' : 'false');
  });

  const sp = document.getElementById('speed'), spVal = document.getElementById('speedVal');
  sp.addEventListener('input', function(){
    speed = Number(sp.value);
    spVal.textContent = speed.toFixed(1) + '×';
  });

  document.querySelectorAll('.p-chip').forEach(function(chip){
    chip.addEventListener('click', function(){
      const on = chip.classList.toggle('on');
      const what = chip.dataset.toggle;
      if (what === 'orbits') orbitLines.forEach(l => l.visible = on);
      if (what === 'belt')   belt.visible = on;
      if (what === 'labels') labelBox.hidden = !on;
    });
  });

  const sel = document.getElementById('goto');
  sel.insertAdjacentHTML('beforeend',
    '<option value="sun">태양</option>' +
    DATA.map(p => '<option value="' + p.id + '">' + p.ko + '</option>').join(''));
  sel.addEventListener('change', function(){
    if (!sel.value) return;
    const obj = sel.value === 'sun' ? sun : planets.find(p => p.data.id === sel.value).mesh;
    showInfo(obj); focusOn(obj);
    sel.value = '';
  });

  // 안내 문구는 잠시 뒤 흐려집니다
  setTimeout(function(){ const h = document.getElementById('hint'); if (h) h.classList.add('fade'); }, 6000);
}

/* ── 시작 ──────────────────────────────────────────────── */
try {
  build();
  collectLabels();
  wire();
  onResize();
  animate();
  msgBox.hidden = true;
} catch (err){
  console.error(err);
  msgBox.innerHTML = '<p>3D 화면을 불러오지 못했습니다.<br>' +
    '브라우저가 WebGL을 지원하지 않거나 꺼져 있을 수 있어요.<br>' +
    '<a href="solar.html">태양계 카드 페이지</a>에서 같은 내용을 볼 수 있습니다.</p>';
}
