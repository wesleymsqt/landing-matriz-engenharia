/* =========================================================
   Cena 3D do hero: a marca da Matriz (os colchetes com os dois
   raios) em metal vermelho, com arcos elétricos no vão entre
   as peças e trilhas de circuito no chão levando pulsos de
   energia para fora, como uma subestação vista de cima.
   Tudo procedural (sem GLB).
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const COLORS = {
  red: '#a8000c',
  hot: '#ff3a44',
  core: '#ffe3e4',
};

/* ---------- Aleatório determinístico (a cena é sempre igual) ---------- */
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Marca: mesmo desenho do logo SVG (caixa de 750) ---------- */
// Metade esquerda: colchete "[" que vira o raio de baixo. A direita é a mesma peça girada 180°.
const HALF = [[58, 80], [88, 48], [218, 48], [170, 98], [106, 98], [106, 640], [284, 462], [165, 462], [215, 412], [468, 196], [268, 412], [412, 412], [362, 462], [112, 712], [84, 712], [58, 686]];
const S = 1 / 300; // 750 px → 2,5 unidades
const toV = ([x, y]) => new THREE.Vector2((x - 375) * S, -(y - 380) * S);
// Pontas finas dos raios: é entre elas que o arco elétrico salta
const ARC_A = toV([262, 584]);
const ARC_B = toV([488, 176]);

function radialTexture(size, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMarkScene(canvas, { isMobile = false, lowPower = false, reducedMotion = false } = {}) {
  const lite = isMobile || lowPower;
  const rand = mulberry32(20221);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const target = new THREE.Vector3();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const textures = [];
  const M = {};

  /* ---------- Luzes ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 4, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0xff4050, 18, 14, 1.6);
  rim.position.set(2.5, 1.5, 2.5);
  scene.add(rim);
  const arcLight = new THREE.PointLight(0xffb0b4, 0, 8, 1.8);
  arcLight.position.set(0, 0, 1);
  scene.add(arcLight);

  /* ---------- Marca extrudada ---------- */
  const holder = new THREE.Group();
  scene.add(holder);
  const mark = new THREE.Group();
  holder.add(mark);

  const DEPTH = 0.26;
  const shape = new THREE.Shape(HALF.map(toV));
  const markGeo = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.022,
    bevelSegments: lite ? 1 : 3,
    curveSegments: 1,
  });
  markGeo.translate(0, 0, -DEPTH / 2);
  markGeo.computeVertexNormals();

  M.mark = lite
    ? new THREE.MeshStandardMaterial({ color: COLORS.red, metalness: 0.6, roughness: 0.3, emissive: '#ff1020', emissiveIntensity: 0.06 })
    : new THREE.MeshPhysicalMaterial({ color: COLORS.red, metalness: 0.55, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, emissive: '#ff1020', emissiveIntensity: 0.06 });

  const halves = [0, 1].map((i) => {
    const m = new THREE.Mesh(markGeo, M.mark);
    if (i === 1) m.rotation.z = Math.PI; // peça direita = esquerda girada 180°
    mark.add(m);
    return m;
  });

  // Contorno em néon na face da frente de cada peça
  const outlineMat = new LineMaterial({
    color: COLORS.hot, linewidth: lite ? 1.5 : 2, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  M.outline = outlineMat;
  const outlinePts = [];
  const zFront = DEPTH / 2 + 0.031;
  [...HALF, HALF[0]].forEach((p) => { const v = toV(p); outlinePts.push(v.x, v.y, zFront); });
  const outlineGeo = new LineGeometry();
  outlineGeo.setPositions(outlinePts);
  halves.forEach((h) => {
    const l = new Line2(outlineGeo, outlineMat);
    l.computeLineDistances();
    h.add(l);
  });

  // Halo vermelho atrás da marca
  const haloTex = radialTexture(256, [[0, 'rgba(255,60,70,0.9)'], [0.25, 'rgba(220,20,32,0.45)'], [0.6, 'rgba(150,0,10,0.12)'], [1, 'rgba(120,0,8,0)']]);
  textures.push(haloTex);
  M.halo = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M.halo);
  halo.scale.setScalar(6.5);
  halo.position.z = -1.2;
  holder.add(halo);

  /* ---------- Arco elétrico entre as pontas dos raios ---------- */
  const ARC_N = lite ? 18 : 28;
  const arcGeo = new LineGeometry();
  const arcGeo2 = new LineGeometry();
  const arcArr = new Float32Array(ARC_N * 3);
  const arcArr2 = new Float32Array(Math.round(ARC_N * 0.45) * 3);
  arcGeo.setPositions(arcArr);
  arcGeo2.setPositions(arcArr2);
  M.arcCore = new LineMaterial({ color: COLORS.core, linewidth: 2.2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  M.arcGlow = new LineMaterial({ color: COLORS.hot, linewidth: 9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const arcGroup = new THREE.Group();
  arcGroup.position.z = zFront + 0.06;
  [arcGeo, arcGeo2].forEach((g) => {
    arcGroup.add(new Line2(g, M.arcGlow));
    arcGroup.add(new Line2(g, M.arcCore));
  });
  mark.add(arcGroup);

  const arcDir = new THREE.Vector2().subVectors(ARC_B, ARC_A);
  const arcNormal = new THREE.Vector2(-arcDir.y, arcDir.x).normalize();
  function jaggedArc(arr, from, to, n, amp) {
    const d = new THREE.Vector2().subVectors(to, from);
    const nrm = new THREE.Vector2(-d.y, d.x).normalize();
    let off = 0;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const env = Math.sin(t * Math.PI);
      off = off * 0.45 + (Math.random() - 0.5) * amp;
      arr[i * 3] = from.x + d.x * t + nrm.x * off * env;
      arr[i * 3 + 1] = from.y + d.y * t + nrm.y * off * env;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.05 * env;
    }
  }
  const branchFrom = new THREE.Vector2();
  const branchTo = new THREE.Vector2();
  function regenArc() {
    jaggedArc(arcArr, ARC_A, ARC_B, ARC_N, 0.34);
    // galho curto saindo de um ponto do arco principal
    const k = 3 + Math.floor(Math.random() * (ARC_N - 8));
    branchFrom.set(arcArr[k * 3], arcArr[k * 3 + 1]);
    const side = Math.random() > 0.5 ? 1 : -1;
    branchTo.copy(branchFrom).addScaledVector(arcDir, 0.12 + Math.random() * 0.12).addScaledVector(arcNormal, side * (0.25 + Math.random() * 0.25));
    jaggedArc(arcArr2, branchFrom, branchTo, arcArr2.length / 3, 0.16);
    arcGeo.setPositions(arcArr);
    arcGeo2.setPositions(arcArr2);
  }
  regenArc();

  const arc = { life: 0, power: 0, nextAt: 1.6, regenIn: 0 };
  function fireArc(power = 1) {
    arc.life = 0.22 + power * 0.18;
    arc.power = power;
    arc.regenIn = 0;
  }

  /* ---------- Trilhas de circuito no chão ---------- */
  const FLOOR_Y = -1.75;
  const traceCount = lite ? 46 : 92;
  const positions = [];
  const dists = [];
  const seeds = [];
  const pads = [];
  const DIRS = [];
  for (let i = 0; i < 8; i++) DIRS.push([Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
  for (let t = 0; t < traceCount; t++) {
    // Cada trilha nasce perto da marca e corre para fora, com curvas de 45°
    const a0 = rand() * Math.PI * 2;
    const r0 = 0.9 + rand() * 1.6;
    let x = Math.cos(a0) * r0;
    let z = Math.sin(a0) * r0 * 0.8;
    let dir = Math.round(((Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
    let dist = 0;
    const seed = rand();
    const segs = 3 + Math.floor(rand() * 4);
    pads.push(x, FLOOR_Y, z, 0.6);
    for (let s = 0; s < segs; s++) {
      if (s > 0) {
        const turn = rand();
        if (turn < 0.3) dir = (dir + 1) % 8;
        else if (turn < 0.6) dir = (dir + 7) % 8;
      }
      const len = 0.6 + rand() * 2.4;
      const nx = x + DIRS[dir][0] * len;
      const nz = z + DIRS[dir][1] * len;
      positions.push(x, FLOOR_Y, z, nx, FLOOR_Y, nz);
      dists.push(dist, dist + len);
      seeds.push(seed, seed);
      dist += len;
      x = nx; z = nz;
    }
    pads.push(x, FLOOR_Y, z, 1);
  }
  const traceGeo = new THREE.BufferGeometry();
  traceGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  traceGeo.setAttribute('aDist', new THREE.Float32BufferAttribute(dists, 1));
  traceGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  const uniforms = {
    uTime: { value: 0 },
    uSpeed: { value: 1 },
    uBase: { value: new THREE.Color('#b0303a') },
    uHot: { value: new THREE.Color(COLORS.hot) },
  };
  M.traces = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aDist; attribute float aSeed;
      varying float vDist; varying float vSeed; varying vec3 vPos;
      void main() {
        vDist = aDist; vSeed = aSeed; vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; uniform float uSpeed; uniform vec3 uBase; uniform vec3 uHot;
      varying float vDist; varying float vSeed; varying vec3 vPos;
      void main() {
        float fade = smoothstep(13.0, 2.5, length(vPos.xz * vec2(0.8, 1.0)));
        float cycle = 9.0 + vSeed * 6.0;
        float head = mod(uTime * (1.1 + vSeed * 0.9) * uSpeed + vSeed * 37.0, cycle);
        float d = head - vDist;
        float pulse = d > 0.0 ? exp(-d * 2.2) : 0.0;
        vec3 col = uBase + uHot * pulse * 1.8 + vec3(1.0) * pow(pulse, 6.0) * 0.8;
        float alpha = (0.55 + pulse) * fade;
        gl_FragColor = vec4(col * alpha, alpha);
      }`,
  });
  const traces = new THREE.LineSegments(traceGeo, M.traces);
  scene.add(traces);

  // Ilhas (pads) nas pontas das trilhas
  const padGeo = new THREE.BufferGeometry();
  const padPos = [];
  const padSize = [];
  for (let i = 0; i < pads.length; i += 4) { padPos.push(pads[i], pads[i + 1], pads[i + 2]); padSize.push(pads[i + 3]); }
  padGeo.setAttribute('position', new THREE.Float32BufferAttribute(padPos, 3));
  padGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(padSize, 1));
  M.pads = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: renderer.getPixelRatio() }, uHot: uniforms.uHot },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSize; uniform float uPx; varying float vFade;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFade = smoothstep(13.0, 2.5, length(position.xz));
        gl_PointSize = aSize * 34.0 * uPx / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uHot; varying float vFade;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float ring = smoothstep(0.5, 0.4, r) * smoothstep(0.18, 0.28, r);
        float dot = smoothstep(0.16, 0.08, r);
        float a = (ring * 0.55 + dot * 0.9) * vFade;
        gl_FragColor = vec4(uHot * a, a);
      }`,
  });
  scene.add(new THREE.Points(padGeo, M.pads));

  // Brilho no chão, logo abaixo da marca
  const poolTex = radialTexture(256, [[0, 'rgba(255,50,60,0.55)'], [0.4, 'rgba(180,10,20,0.18)'], [1, 'rgba(120,0,8,0)']]);
  textures.push(poolTex);
  M.pool = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M.pool);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = FLOOR_Y + 0.01;
  pool.scale.set(7, 5, 1);
  scene.add(pool);

  /* ---------- Faíscas subindo ---------- */
  const sparkCount = reducedMotion ? 0 : lite ? 50 : 130;
  const sparkPos = new Float32Array(Math.max(1, sparkCount) * 3);
  const sparkState = [];
  for (let i = 0; i < sparkCount; i++) {
    const s = { x: (rand() - 0.5) * 7, y: FLOOR_Y + rand() * 5, z: (rand() - 0.5) * 4 - 0.5, vy: 0.12 + rand() * 0.3, ph: rand() * 6.28 };
    sparkState.push(s);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkSeed = new Float32Array(Math.max(1, sparkCount));
  for (let i = 0; i < sparkCount; i++) sparkSeed[i] = rand();
  sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(sparkSeed, 1));
  M.sparks = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uPx: { value: renderer.getPixelRatio() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vA = 0.35 + 0.65 * abs(sin(uTime * (2.0 + aSeed * 5.0) + aSeed * 40.0));
        gl_PointSize = (4.0 + aSeed * 6.0) * uPx / -mv.z * 2.2;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, r) * vA;
        gl_FragColor = vec4(vec3(1.0, 0.42, 0.42) * a, a);
      }`,
  });
  const sparks = new THREE.Points(sparkGeo, M.sparks);
  sparks.visible = sparkCount > 0;
  scene.add(sparks);
  function placeSparks(dt, boost) {
    for (let i = 0; i < sparkCount; i++) {
      const s = sparkState[i];
      s.y += s.vy * dt * (1 + boost * 2.5);
      s.ph += dt;
      if (s.y > FLOOR_Y + 5.2) { s.y = FLOOR_Y; s.x = (Math.random() - 0.5) * 7; }
      sparkPos[i * 3] = s.x + Math.sin(s.ph * 0.8) * 0.12;
      sparkPos[i * 3 + 1] = s.y;
      sparkPos[i * 3 + 2] = s.z;
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }
  placeSparks(0, 0);

  /* ---------- Câmera e composição ---------- */
  const rig = { intro: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let scrollP = 0;
  let distScale = 1;
  let viewW = 1;
  let viewH = 1;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    viewW = w; viewH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (camera.aspect >= 1.05) {
      // Desktop: marca à direita, texto à esquerda
      camera.setViewOffset(w, h, -w * 0.21, 0, w, h);
      distScale = 1;
    } else {
      // Celular: marca embaixo do texto
      camera.setViewOffset(w, h, 0, -h * (camera.aspect < 0.8 ? 0.31 : 0.18), w, h);
      distScale = Math.min(2.3, 1.0 / camera.aspect);
    }
    camera.updateProjectionMatrix();
    [M.outline, M.arcCore, M.arcGlow].forEach((m) => m.resolution.set(w, h));
  }
  resize();

  function updateCamera(time) {
    pointer.sx += (pointer.x - pointer.sx) * 0.06;
    pointer.sy += (pointer.y - pointer.sy) * 0.06;
    const dist = (8.6 + rig.intro * 2.5 - scrollP * 1.2) * distScale;
    const yaw = 0.06 + pointer.sx * 0.08;
    const h = 0.9 + pointer.sy * 0.35 + scrollP * 1.4;
    camera.position.set(Math.sin(yaw) * dist, h, Math.cos(yaw) * dist);
    target.set(0, -0.05 + scrollP * 0.4, 0);
    camera.lookAt(target);

    const idle = reducedMotion ? 0 : Math.sin(time * 0.55) * 0.07;
    holder.rotation.y = pointer.sx * 0.45 + idle - 0.18 + scrollP * 1.1;
    holder.rotation.x = -pointer.sy * 0.18 + scrollP * 0.25;
    holder.position.y = 0.15 + scrollP * 0.6 + (reducedMotion ? 0 : Math.sin(time * 0.9) * 0.05);

    // Intro: as duas peças entram por lados opostos e se encaixam
    const k = rig.intro;
    halves[0].position.set(-k * 2.4, -k * 1.2, -k * 1.5);
    halves[1].position.set(k * 2.4, k * 1.2, -k * 1.5);
    halves[0].rotation.y = -k * 1.2;
    halves[1].rotation.y = k * 1.2;
    mark.scale.setScalar(1 - k * 0.15);

    rim.position.set(2.6 + pointer.sx * 2.5, 1.4 + pointer.sy * 1.5, 2.4);
  }

  /* ---------- Loop (chamado pelo ticker do GSAP) ---------- */
  let elapsed = 0;
  let prevIntro = 0;
  function render(dt = 1 / 60) {
    elapsed += dt;
    uniforms.uTime.value = reducedMotion ? 3.2 : elapsed;
    uniforms.uSpeed.value = 1 + scrollP * 3;

    if (!reducedMotion) {
      placeSparks(dt, scrollP);
      // Quando as peças terminam de se encaixar, um arco forte
      if (prevIntro > 0.04 && rig.intro <= 0.04) fireArc(1.4);
      prevIntro = rig.intro;
      if (rig.intro < 0.04) {
        arc.nextAt -= dt * (1 + scrollP * 2);
        if (arc.nextAt <= 0) { fireArc(0.6 + Math.random() * 0.5); arc.nextAt = 1.6 + Math.random() * 2.8; }
      }
      if (arc.life > 0) {
        arc.life -= dt;
        arc.regenIn -= dt;
        if (arc.regenIn <= 0) { regenArc(); arc.regenIn = 0.045; }
      }
    }
    const on = reducedMotion ? 0.7 : Math.max(0, Math.min(1, arc.life / 0.12)) * (0.75 + Math.random() * 0.25);
    const p = reducedMotion ? 0.8 : arc.power;
    M.arcCore.opacity = on;
    M.arcGlow.opacity = on * 0.45;
    arcLight.intensity = on * 14 * p;
    M.mark.emissiveIntensity = 0.06 + on * 0.25 * p;
    M.halo.opacity = 0.7 + on * 0.3;
    M.outline.opacity = (0.55 + on * 0.45) * (1 - rig.intro);

    updateCamera(elapsed);
    renderer.render(scene, camera);
  }

  /* ---------- Limpeza ---------- */
  function dispose() {
    scene.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
    Object.values(M).forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    scene.environment?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return {
    rig,
    render,
    resize,
    dispose,
    fireArc,
    setPointer(x, y) { pointer.x = x; pointer.y = y; },
    setScroll(p) { scrollP = p; },
    get size() { return { w: viewW, h: viewH }; },
  };
}
