/**
 * M&N Card — Smart-Adaptive Level 2 Real-Time 3D WebGL + GSAP Showcase
 * File: js/shop.js (Native ES Module, dynamic import safety net)
 */

const SCENE_SLUGS = ['overview', 'features', 'nfc', 'order'];
const SCENE_LABELS = ['Overview', 'Features', 'NFC Tap', 'Order'];
const MESSENGER_BASE = 'https://m.me/61596858306428';
const WHEEL_COOLDOWN_MS = 750;
const SWIPE_THRESHOLD_PX = 48;
const AUTO_TOUR_MS = 6000;
const NFC_LOOP_MS = 4500;

/* --------------------------------------------------------------------------
   1. Smart-Adaptive 3-Tier Performance Detection
   -------------------------------------------------------------------------- */
function detectPerfTier() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
  const isInApp = /FBAN|FBAV|Instagram|Messenger/i.test(ua);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cores = Number(navigator.hardwareConcurrency) || 8;
  const memory = Number(navigator.deviceMemory) || 8;
  const saveData = Boolean(navigator.connection?.saveData);

  const reasons = [];
  if (reducedMotion) reasons.push('reduced-motion');

  let webglOk = false;
  if (!reducedMotion) {
    try {
      const probe = document.createElement('canvas');
      webglOk = Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
      if (!webglOk) reasons.push('no-webgl');
    } catch {
      reasons.push('webgl-probe-error');
    }
  }

  let tier = 'high';
  if (reducedMotion || !webglOk) {
    tier = 'fallback';
  } else if ((isMobile && !isIOS) || cores <= 4 || memory <= 4 || saveData || isInApp) {
    tier = 'lite';
    if (isMobile && !isIOS) reasons.push('non-ios-mobile');
    if (cores <= 4) reasons.push(`cores:${cores}`);
    if (memory <= 4) reasons.push(`mem:${memory}GB`);
    if (saveData) reasons.push('saveData');
    if (isInApp) reasons.push('in-app-browser');
  }

  const info = {
    tier,
    isIOS,
    isMobile,
    pixelRatio: tier === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.25),
    antialias: tier === 'high' ? true : memory > 3,
    starCount: tier === 'high' ? 1100 : 320,
    reasons,
  };
  window.PERF_TIER = info;
  document.body.dataset.perfTier = tier;
  return info;
}

/* --------------------------------------------------------------------------
   2. Procedural Canvas Fallback Textures (Zero Blank Planes Ever)
   -------------------------------------------------------------------------- */
function createRoundedRectShape(THREE, width, height, radius) {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function normalizeShapeUVs(geo, width, height) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, (pos.getX(i) + width / 2) / width, (pos.getY(i) + height / 2) / height);
  }
  uv.needsUpdate = true;
}

function buildFallbackCardCanvas(side) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 646;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1024, 646);
  grad.addColorStop(0, '#292934');
  grad.addColorStop(0.55, '#13131A');
  grad.addColorStop(1, '#09090E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 646);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';

  if (side === 'front') {
    ctx.font = '600 180px Georgia, serif';
    ctx.fillText('M&N', 512, 332);
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.fillText('M & N   C A R D', 512, 412);
    ctx.font = '500 18px Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(232,213,196,0.72)';
    ctx.fillText('THE MARK OF CONNECTION', 512, 560);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(392, 160, 240, 240);
    ctx.fillStyle = '#14141B';
    ctx.fillRect(412, 180, 60, 60);
    ctx.fillRect(552, 180, 60, 60);
    ctx.fillRect(412, 320, 60, 60);
    ctx.fillRect(500, 260, 44, 44);
    ctx.fillRect(546, 320, 64, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 26px Inter, system-ui, sans-serif';
    ctx.fillText('TAP OR SCAN', 512, 488);
  }
  return canvas;
}

function buildPhoneScreenCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#1D1829');
  bg.addColorStop(0.55, '#121118');
  bg.addColorStop(1, '#0B0B10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle Hero Card preview
  const banner = ctx.createLinearGradient(28, 70, 484, 290);
  banner.addColorStop(0, 'rgba(232, 213, 196, 0.34)');
  banner.addColorStop(1, 'rgba(124, 84, 186, 0.36)');
  ctx.fillStyle = banner;
  roundRect(ctx, 28, 76, 456, 200, 28);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, 28, 232, 456, 170, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px Inter, system-ui, sans-serif';
  ctx.fillText('M&N Card', 56, 298);
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '500 22px Inter, system-ui, sans-serif';
  ctx.fillText('@mncard', 56, 330);

  // Avatar circle
  ctx.beginPath();
  ctx.arc(416, 282, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#252332';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '600 26px Georgia, serif';
  ctx.fillText('MN', 416, 291);
  ctx.textAlign = 'left';

  // Micro-glass stat pills
  const pills = ['129 Visits', '11 Followers', '6 Likes'];
  let px = 52;
  pills.forEach((label) => {
    const w = label.length * 10 + 30;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, px, 352, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 15px Inter, system-ui, sans-serif';
    ctx.fillText(label, px + 14, 375);
    px += w + 10;
  });

  // Bento row: Flow's note + Memory Book
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, 28, 428, 250, 210, 28);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 600 24px Georgia, serif';
  ctx.fillText("Flow's note", 50, 474);
  ctx.fillStyle = 'rgba(232,213,196,0.9)';
  ctx.beginPath();
  ctx.arc(74, 580, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, 108, 574, 144, 10, 5);
  ctx.fill();

  const bookGrad = ctx.createLinearGradient(294, 428, 484, 638);
  bookGrad.addColorStop(0, '#322D40');
  bookGrad.addColorStop(1, '#1A1823');
  ctx.fillStyle = bookGrad;
  roundRect(ctx, 294, 428, 190, 210, 28);
  ctx.fill();
  ctx.fillStyle = '#E8D5C4';
  ctx.textAlign = 'center';
  ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.fillText('M&N DIARY', 389, 514);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('Memory Book', 389, 548);
  ctx.textAlign = 'left';

  // Social links rows
  const socials = ['Instagram', 'TikTok', 'Spotify', 'Game IDs'];
  socials.forEach((name, i) => {
    const sy = 668 + i * 74;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, 28, sy, 456, 58, 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(232,213,196,0.25)';
    roundRect(ctx, 44, sy + 13, 32, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.fillText(name, 92, sy + 36);
  });

  // Dynamic Island pill at top
  ctx.fillStyle = '#040407';
  roundRect(ctx, 194, 24, 124, 32, 16);
  ctx.fill();

  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* --------------------------------------------------------------------------
   3. Three.js Persistent Shared-Stage Builder
   -------------------------------------------------------------------------- */
async function initThreeStage(perf, onFallback) {
  const canvas = document.getElementById('shop-webgl');
  if (!canvas) return null;

  let THREE;
  let RoomEnvironment;
  try {
    THREE = await import('three');
    const envMod = await import('three/addons/environments/RoomEnvironment.js');
    RoomEnvironment = envMod.RoomEnvironment;
  } catch (err) {
    console.warn('[shop] Three.js failed to load; using CSS 3D fallback.', err);
    onFallback();
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: perf.antialias,
      alpha: true,
      powerPreference: perf.tier === 'high' ? 'high-performance' : 'low-power',
    });
  } catch (err) {
    console.warn('[shop] WebGL renderer unavailable; using CSS 3D fallback.', err);
    onFallback();
    return null;
  }

  renderer.setPixelRatio(perf.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    console.warn('[shop] WebGL context lost; switching to fallback tier.');
    onFallback();
  });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.15, 7.6);

  // Studio PMREM reflections via RoomEnvironment (keeps matte obsidian card luminous)
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose?.();
    pmrem.dispose();
  } catch {
    // Non-fatal fallback to direct light rig
  }

  // 3-Point + Dual Orbiting Rim Light Rig
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.8);
  keyLight.position.set(-3.2, 4.2, 5.2);
  scene.add(keyLight);

  const rimChampagne = new THREE.PointLight(0xd9b38c, 3.5, 22, 1.2);
  rimChampagne.position.set(-3.8, 1.4, -2.6);
  scene.add(rimChampagne);

  const rimViolet = new THREE.PointLight(0x8b6cff, 3.2, 22, 1.2);
  rimViolet.position.set(3.8, -0.8, -2.8);
  scene.add(rimViolet);

  /* Persistent 3D M&N Card (`cardGroup`) */
  const cardW = 3.172;
  const cardH = 2.0;
  const cardDepth = 0.055;
  const bevelThick = 0.012;
  const cardShape = createRoundedRectShape(THREE, cardW, cardH, 0.14);

  const bodyGeo = new THREE.ExtrudeGeometry(cardShape, {
    depth: cardDepth,
    bevelEnabled: true,
    bevelThickness: bevelThick,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 20,
  });
  bodyGeo.translate(0, 0, -cardDepth / 2);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2a2730,
    metalness: 0.88,
    roughness: 0.24,
  });

  const cardGroup = new THREE.Group();
  const cardBody = new THREE.Mesh(bodyGeo, bodyMat);
  cardGroup.add(cardBody);

  const faceZ = cardDepth / 2 + bevelThick + 0.0025;
  const frontGeo = new THREE.ShapeGeometry(cardShape, 20);
  normalizeShapeUVs(frontGeo, cardW, cardH);
  const backGeo = new THREE.ShapeGeometry(cardShape, 20);
  normalizeShapeUVs(backGeo, cardW, cardH);

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const makeFaceMaterial = (fallbackCanvas) => {
    const fallbackTex = new THREE.CanvasTexture(fallbackCanvas);
    fallbackTex.colorSpace = THREE.SRGBColorSpace;
    fallbackTex.anisotropy = maxAniso;
    return perf.tier === 'high'
      ? new THREE.MeshPhysicalMaterial({
        map: fallbackTex,
        roughness: 0.42,
        metalness: 0.12,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28,
      })
      : new THREE.MeshStandardMaterial({
        map: fallbackTex,
        roughness: 0.45,
        metalness: 0.15,
      });
  };

  const frontMat = makeFaceMaterial(buildFallbackCardCanvas('front'));
  const backMat = makeFaceMaterial(buildFallbackCardCanvas('back'));

  const texLoader = new THREE.TextureLoader();
  const loadFaceTexture = (url, mat) => {
    texLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.generateMipmaps = true;
        mat.map = tex;
        mat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback canvas texture cleanly
      },
    );
  };
  loadFaceTexture('assets/images/mn-card-front.jpg', frontMat);
  loadFaceTexture('assets/images/mn-card-back.jpg', backMat);

  const frontMesh = new THREE.Mesh(frontGeo, frontMat);
  frontMesh.position.z = faceZ;
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.position.z = -faceZ;
  backMesh.rotation.y = Math.PI;
  cardGroup.add(frontMesh, backMesh);
  cardGroup.renderOrder = 4;
  cardGroup.position.set(0, 0.5, 0);
  cardGroup.rotation.set(0.14, -0.22, 0.06);
  scene.add(cardGroup);

  /* Persistent 3D Smartphone (`phoneGroup`) — Brushed Silver-Titanium Rim + Self-Lit Screen */
  const phoneGroup = new THREE.Group();
  const phoneW = 1.48;
  const phoneH = 3.02;
  const phoneDepth = 0.11;
  const phoneShape = createRoundedRectShape(THREE, phoneW, phoneH, 0.22);
  const phoneGeo = new THREE.ExtrudeGeometry(phoneShape, {
    depth: phoneDepth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 20,
  });
  phoneGeo.translate(0, 0, -phoneDepth / 2);

  const phoneBody = new THREE.Mesh(
    phoneGeo,
    new THREE.MeshStandardMaterial({ color: 0x6a6e7e, metalness: 0.82, roughness: 0.25 }),
  );
  phoneGroup.add(phoneBody);

  const screenW = phoneW - 0.12;
  const screenH = phoneH - 0.12;
  const screenShape = createRoundedRectShape(THREE, screenW, screenH, 0.18);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 20);
  normalizeShapeUVs(screenGeo, screenW, screenH);
  const screenTex = new THREE.CanvasTexture(buildPhoneScreenCanvas());
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = maxAniso;

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.06,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = phoneDepth / 2 + 0.019;
  phoneGroup.add(screenMesh);

  phoneGroup.renderOrder = 2;
  phoneGroup.position.set(0, -6.5, -0.4);
  phoneGroup.scale.setScalar(0.7);
  phoneGroup.visible = false;
  scene.add(phoneGroup);

  /* Floating 3D Geometric Accents (`accentsGroup`) — STRICTLY BEHIND card & phone */
  const accentsGroup = new THREE.Group();
  accentsGroup.renderOrder = 1;
  accentsGroup.position.set(0, 0.35, -1.85);

  const cubeGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  const cubeMat = perf.tier === 'high'
    ? new THREE.MeshPhysicalMaterial({
      color: 0xe8dff5,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      iridescence: 0.85,
      opacity: 0.42,
      transparent: true,
    })
    : new THREE.MeshStandardMaterial({
      color: 0xe8dff5,
      roughness: 0.22,
      metalness: 0.25,
      opacity: 0.36,
      transparent: true,
    });
  const crystalCube = new THREE.Mesh(cubeGeo, cubeMat);
  crystalCube.position.set(2.55, 1.32, -0.35);
  accentsGroup.add(crystalCube);

  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0xe6d2be,
    metalness: 0.92,
    roughness: 0.14,
  });
  // Strictly outside card silhouette (r >= 2.55) and local z <= 0
  const spheres = [
    { r: 0.18, x: -2.72, y: 1.12, z: -0.2 },
    { r: 0.12, x: -2.58, y: -1.08, z: -0.35 },
    { r: 0.10, x: 2.62, y: -0.92, z: -0.28 },
    { r: 0.08, x: 1.55, y: 2.08, z: -0.55 },
  ].map((s) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s.r, 24, 24), sphereMat);
    m.position.set(s.x, s.y, s.z);
    accentsGroup.add(m);
    return { mesh: m, baseY: s.y, phase: Math.random() * Math.PI * 2 };
  });

  const torusGeo = new THREE.TorusGeometry(2.65, 0.014, 12, perf.tier === 'high' ? 120 : 64);
  const torusMat = new THREE.MeshBasicMaterial({
    color: 0xe8d5c4,
    transparent: true,
    opacity: 0.30,
  });
  const orbitTorus = new THREE.Mesh(torusGeo, torusMat);
  // Subtle tilt keeps entire torus strictly behind cardGroup.z - 0.9
  orbitTorus.rotation.set(0.32, 0.08, -0.22);
  accentsGroup.add(orbitTorus);
  scene.add(accentsGroup);

  /* 3D Concentric NFC Signal Ripple Rings (Scene 3 — behind card edge) */
  const nfcRipplesGroup = new THREE.Group();
  nfcRipplesGroup.renderOrder = 3;
  const nfcRipples = [0, 1, 2].map(() => {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xf4e3cf,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 48), rMat);
    nfcRipplesGroup.add(ring);
    return ring;
  });
  nfcRipplesGroup.position.set(0.15, 0.62, 0.28);
  scene.add(nfcRipplesGroup);

  /* Deep Background Cosmic Starfield (STRICTLY z between -14 and -3.5) */
  const starPositions = new Float32Array(perf.starCount * 3);
  for (let i = 0; i < perf.starCount; i += 1) {
    starPositions[i * 3] = (Math.random() - 0.5) * 34;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 22;
    starPositions[i * 3 + 2] = -3.5 - Math.random() * 10.5;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf3ecff,
    size: perf.tier === 'high' ? 0.055 : 0.068,
    transparent: true,
    opacity: 0.78,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  starField.renderOrder = 0;
  scene.add(starField);

  /* Aspect-Aware Responsive Camera & Layout Metrics */
  const getCameraZ = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / Math.max(1, h);
    if (w >= 900) return 7.4;
    return Math.min(11.6, Math.max(8.4, 4.9 / Math.max(0.44, aspect)));
  };

  const getVisibleWidth = () => {
    const fovRad = (camera.fov * Math.PI) / 180;
    return 2 * Math.tan(fovRad / 2) * camera.position.z * camera.aspect;
  };

  const getSceneLayout = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isMob = w < 900;
    const isShort = h < 740;
    const visW = getVisibleWidth();
    // Safe left-column X for Scene 4 so card clears left nav rail cleanly
    const orderCardX = isMob ? 0 : -Math.max(1.55, Math.min(1.98, visW * 0.21));
    const orderCardScale = isMob ? 0.68 : (w < 1220 ? 0.80 : 0.86);
    const orderCardY = isMob ? 1.88 : (isShort ? 0.42 : 0.52);

    return {
      isMob,
      heroCardY: isMob ? 0.55 : (isShort ? 0.42 : 0.50),
      heroCardScale: isMob ? 0.78 : (isShort ? 0.86 : 0.92),
      featPhoneY: isMob ? 0.55 : (isShort ? 0.42 : 0.48),
      featPhoneScale: isMob ? 0.88 : (isShort ? 0.94 : 1.02),
      nfcPhoneX: isMob ? -0.44 : -0.78,
      nfcPhoneY: isMob ? 0.48 : 0.45,
      nfcPhoneScale: isMob ? 0.80 : 1.0,
      nfcCardX: isMob ? 0.54 : 0.92,
      nfcCardY: isMob ? 0.46 : 0.48,
      nfcCardZ: isMob ? 0.44 : 0.48,
      nfcCardScale: isMob ? 0.58 : 0.72,
      nfcRippleX: isMob ? 0.12 : 0.15,
      nfcRippleY: 0.62,
      nfcRippleZ: 0.26,
      orderCardX,
      orderCardY,
      orderCardScale,
    };
  };

  const applyResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.position.z = getCameraZ();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  applyResize();

  // State shared with animation loop
  const runtime = {
    sceneIndex: 0,
    pointerX: 0,
    pointerY: 0,
    cardBaseY: 0.5,
    cardBaseRotX: 0.14,
    cardBaseRotY: -0.22,
    cardBaseRotZ: 0.06,
    cardFloatEnabled: true,
  };

  let lastTime = performance.now();
  let elapsed = 0;
  let rafId = null;

  const tick = (now) => {
    if (document.hidden) {
      rafId = null;
      return;
    }
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    // Gentle orbiting rim lights
    rimChampagne.position.x = -3.8 + Math.sin(elapsed * 0.45) * 1.1;
    rimChampagne.position.y = 1.4 + Math.cos(elapsed * 0.35) * 0.6;
    rimViolet.position.x = 3.8 + Math.cos(elapsed * 0.4) * 1.1;
    rimViolet.position.y = -0.8 + Math.sin(elapsed * 0.32) * 0.6;

    // Floating crystal cube & spheres (strictly behind card/phone)
    crystalCube.rotation.x = elapsed * 0.28;
    crystalCube.rotation.y = elapsed * 0.42;
    orbitTorus.rotation.z = -0.22 + Math.sin(elapsed * 0.25) * 0.05;
    spheres.forEach((s) => {
      s.mesh.position.y = s.baseY + Math.sin(elapsed * 0.8 + s.phase) * 0.12;
    });

    // Subtle deep-star drift + gentle parallax (stays strictly behind z = -3.0)
    starField.rotation.y = elapsed * 0.008 + runtime.pointerX * 0.015;
    starField.rotation.x = runtime.pointerY * 0.012;

    // Scene 1 hover bob + pointer parallax tilt
    if (runtime.sceneIndex === 0 && runtime.cardFloatEnabled) {
      cardGroup.position.y = runtime.cardBaseY + Math.sin(elapsed * 1.25) * 0.10;
      const targetRX = runtime.cardBaseRotX + runtime.pointerY * 0.22;
      const targetRY = runtime.cardBaseRotY + runtime.pointerX * 0.25;
      cardGroup.rotation.x += (targetRX - cardGroup.rotation.x) * Math.min(1, dt * 6);
      cardGroup.rotation.y += (targetRY - cardGroup.rotation.y) * Math.min(1, dt * 6);
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  window.addEventListener('resize', applyResize);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  });

  return {
    THREE,
    scene,
    camera,
    cardGroup,
    phoneGroup,
    accentsGroup,
    torusMat,
    nfcRipples,
    nfcRipplesGroup,
    screenMat,
    runtime,
    applyResize,
    getSceneLayout,
  };
}

/* --------------------------------------------------------------------------
   4. Main Controller (Works Across High, Lite, AND Fallback Tiers)
   -------------------------------------------------------------------------- */
const perf = detectPerfTier();

const scenes = Array.from(document.querySelectorAll('.shop-scene'));
const railLinks = Array.from(document.querySelectorAll('.rail-link'));
const dots = Array.from(document.querySelectorAll('.shop-dot'));
const orderFab = document.getElementById('order-now-fab');
const warpRing = document.getElementById('shop-warp-ring');
const liveRegion = document.getElementById('shop-live-region');

const menuBtn = document.getElementById('shop-menu-btn');
const menuPanel = document.getElementById('shop-menu-panel');
const menuBackdrop = document.getElementById('shop-menu-backdrop');
const autoTourBtn = document.getElementById('auto-tour-btn');
const autoTourBadge = document.getElementById('auto-tour-badge');

const nfcStage = document.getElementById('nfc-stage');
const replayTapBtn = document.getElementById('replay-tap-btn');
const flipTrigger = document.getElementById('flip-card-trigger');
const flipPill = document.getElementById('flip-card-pill');
const flipInner = document.getElementById('flip-card-inner');
const flipLabel = document.getElementById('flip-card-label');

const orderForm = document.getElementById('order-form');
const orderName = document.getElementById('order-name');
const orderNameError = document.getElementById('order-name-error');
const orderQty = document.getElementById('order-qty');
const qtyMinusBtn = document.getElementById('qty-minus-btn');
const qtyPlusBtn = document.getElementById('qty-plus-btn');
const orderHandle = document.getElementById('order-handle');

const toastEl = document.getElementById('shop-toast');
const toastText = document.getElementById('shop-toast-text');

let stage3d = null;
let currentIndex = 0;
let lastWheelTime = 0;
let autoTourTimer = null;
let isAutoTourOn = false;
let activeSceneTl = null;
let nfcLoopTl = null;
let nfcLoopTimer = null;
let nfcContactTimer = null;
let toastTimer = null;
let isFlipped = false;

// Fallback image error listener
document.querySelectorAll('[data-fallback-container]').forEach((box) => {
  const img = box.querySelector('img');
  if (!img) return;
  const markBroken = () => box.classList.add('is-broken');
  const markOk = () => box.classList.remove('is-broken');
  img.addEventListener('error', markBroken);
  img.addEventListener('load', () => { if (img.naturalWidth > 0) markOk(); else markBroken(); });
  if (img.complete && img.naturalWidth === 0) markBroken();
});

const gsapRef = () => window.gsap || null;

const showToast = (msg, durationMs = 4200) => {
  if (!toastEl || !toastText) return;
  window.clearTimeout(toastTimer);
  toastText.textContent = msg;
  toastEl.hidden = false;
  toastTimer = window.setTimeout(() => { toastEl.hidden = true; }, durationMs);
};

const setMenuOpen = (open) => {
  const next = Boolean(open);
  menuBtn?.setAttribute('aria-expanded', String(next));
  if (menuPanel) menuPanel.hidden = !next;
  if (menuBackdrop) menuBackdrop.hidden = !next;
};

const stopAutoTour = () => {
  isAutoTourOn = false;
  window.clearInterval(autoTourTimer);
  autoTourTimer = null;
  autoTourBtn?.setAttribute('aria-pressed', 'false');
  if (autoTourBadge) autoTourBadge.textContent = 'Off';
};

const startAutoTour = () => {
  stopAutoTour();
  isAutoTourOn = true;
  autoTourBtn?.setAttribute('aria-pressed', 'true');
  if (autoTourBadge) autoTourBadge.textContent = 'On';
  autoTourTimer = window.setInterval(() => {
    if (currentIndex >= scenes.length - 1) {
      stopAutoTour();
      return;
    }
    goToScene(currentIndex + 1, { fromAutoTour: true });
  }, AUTO_TOUR_MS);
};

const triggerWarpRing = () => {
  if (!warpRing || perf.tier === 'fallback') return;
  warpRing.classList.remove('is-pulsing');
  void warpRing.offsetWidth;
  warpRing.classList.add('is-pulsing');
};

const stopNfcLoop = () => {
  window.clearTimeout(nfcLoopTimer);
  window.clearTimeout(nfcContactTimer);
  nfcLoopTimer = null;
  nfcContactTimer = null;
  if (nfcLoopTl) {
    nfcLoopTl.kill();
    nfcLoopTl = null;
  }
  nfcStage?.classList.remove('is-contact');
  if (stage3d) {
    stage3d.nfcRipples.forEach((r) => {
      r.scale.setScalar(0.35);
      r.material.opacity = 0;
    });
  }
};

const killAllStageTweens = () => {
  if (activeSceneTl) {
    activeSceneTl.kill();
    activeSceneTl = null;
  }
  if (nfcLoopTl) {
    nfcLoopTl.kill();
    nfcLoopTl = null;
  }
  const g = gsapRef();
  if (!stage3d || !g) return;
  const { cardGroup, phoneGroup, accentsGroup, torusMat, nfcRipples, screenMat } = stage3d;
  g.killTweensOf([
    cardGroup.position,
    cardGroup.rotation,
    cardGroup.scale,
    phoneGroup.position,
    phoneGroup.rotation,
    phoneGroup.scale,
    accentsGroup.position,
    accentsGroup.rotation,
    accentsGroup.scale,
    torusMat,
    screenMat,
    ...nfcRipples.map((r) => r.scale),
    ...nfcRipples.map((r) => r.material),
  ]);
};

const playNfcTapSequence = () => {
  if (!nfcStage) return;
  stopNfcLoop();

  const g = gsapRef();
  if (stage3d && g) {
    const { cardGroup, phoneGroup, nfcRipples, nfcRipplesGroup, screenMat, getSceneLayout } = stage3d;
    const L = getSceneLayout();

    // Ensure smartphone is unmistakably visible on left-center beside the tapping card
    phoneGroup.visible = true;
    cardGroup.visible = true;
    nfcRipplesGroup.position.set(L.nfcRippleX, L.nfcRippleY, L.nfcRippleZ);

    g.killTweensOf([
      cardGroup.position,
      cardGroup.rotation,
      cardGroup.scale,
      ...nfcRipples.map((r) => r.scale),
      ...nfcRipples.map((r) => r.material),
    ]);

    cardGroup.position.set(L.isMob ? 3.8 : 4.8, L.nfcCardY + 0.14, L.nfcCardZ + 0.18);
    cardGroup.rotation.set(0.06, 0.92, -0.16);
    cardGroup.scale.setScalar(L.nfcCardScale);

    const tl = g.timeline();
    nfcLoopTl = tl;

    tl.to(cardGroup.position, {
      x: L.nfcCardX,
      y: L.nfcCardY,
      z: L.nfcCardZ,
      duration: 0.78,
      ease: 'power3.inOut',
    }, 0.08);
    tl.to(cardGroup.rotation, {
      x: 0.06,
      y: -0.22,
      z: -0.10,
      duration: 0.78,
      ease: 'power3.inOut',
    }, 0.08);

    tl.call(() => {
      if (currentIndex !== 2) return;
      nfcStage.classList.add('is-contact');
      g.fromTo(phoneGroup.position, { z: -0.12 }, { z: 0, duration: 0.34, ease: 'back.out(2)' });
      g.fromTo(screenMat, { emissiveIntensity: 1.35 }, { emissiveIntensity: 0.85, duration: 0.85, ease: 'power2.out' });
      nfcRipples.forEach((ring, i) => {
        g.fromTo(ring.scale, { x: 0.35, y: 0.35 }, { x: 3.0, y: 3.0, duration: 1.15, delay: i * 0.16, ease: 'power2.out' });
        g.fromTo(ring.material, { opacity: 0.85 }, { opacity: 0, duration: 1.15, delay: i * 0.16, ease: 'power2.out' });
      });
    }, null, 0.84);

    tl.to(cardGroup.position, {
      x: L.isMob ? 3.5 : 4.3,
      y: L.nfcCardY + 0.18,
      z: L.nfcCardZ + 0.28,
      duration: 0.72,
      ease: 'power2.inOut',
    }, 3.15);
    tl.call(() => nfcStage.classList.remove('is-contact'), null, 3.2);

    if (perf.tier !== 'fallback') {
      nfcLoopTimer = window.setTimeout(() => {
        if (currentIndex === 2 && !document.hidden) playNfcTapSequence();
      }, NFC_LOOP_MS);
    }
  } else {
    nfcContactTimer = window.setTimeout(() => {
      nfcStage.classList.add('is-contact');
    }, 220);
  }
};

const startNfcLoop = () => {
  playNfcTapSequence();
};

const animateScene3D = (nextIdx, wrapped) => {
  if (!stage3d) return;
  const { cardGroup, phoneGroup, accentsGroup, torusMat, runtime, getSceneLayout } = stage3d;
  const g = gsapRef();
  const L = getSceneLayout();

  runtime.sceneIndex = nextIdx;
  runtime.cardFloatEnabled = nextIdx === 0;

  if (!g) return;

  const tl = g.timeline();
  activeSceneTl = tl;

  if (nextIdx === 0) {
    runtime.cardBaseY = L.heroCardY;
    runtime.cardBaseRotX = 0.14;
    runtime.cardBaseRotY = -0.22;
    runtime.cardBaseRotZ = 0.06;

    cardGroup.visible = true;
    tl.to(cardGroup.position, { x: 0, y: L.heroCardY, z: 0, duration: wrapped ? 1.0 : 0.85, ease: 'power3.inOut' }, 0);
    tl.to(cardGroup.rotation, {
      x: 0.14,
      y: wrapped ? -0.22 + Math.PI * 2 : -0.22,
      z: 0.06,
      duration: wrapped ? 1.0 : 0.85,
      ease: 'power3.inOut',
      onComplete: () => { cardGroup.rotation.y = -0.22; },
    }, 0);
    tl.to(cardGroup.scale, { x: L.heroCardScale, y: L.heroCardScale, z: L.heroCardScale, duration: 0.8, ease: 'power3.out' }, 0);

    tl.to(phoneGroup.position, { x: 0, y: -6.8, z: -0.6, duration: 0.72, ease: 'power3.in' }, 0);
    tl.to(phoneGroup.scale, { x: 0.7, y: 0.7, z: 0.7, duration: 0.72 }, 0);
    tl.call(() => { if (currentIndex === 0) phoneGroup.visible = false; }, null, 0.72);

    tl.to(accentsGroup.position, { x: 0, y: 0.35, z: -1.85, duration: 0.85, ease: 'expo.out' }, 0);
    tl.to(accentsGroup.scale, { x: 1, y: 1, z: 1, duration: 0.85, ease: 'expo.out' }, 0);
    tl.to(torusMat, { opacity: 0.30, duration: 0.7 }, 0);
  } else if (nextIdx === 1) {
    // Explicitly show smartphone BEFORE animating in (fixes reverse-swipe disappearing phone)
    phoneGroup.visible = true;
    cardGroup.visible = true;

    tl.to(cardGroup.position, { x: 0, y: 6.2, z: -0.8, duration: 0.8, ease: 'power3.inOut' }, 0);
    tl.to(cardGroup.rotation, { x: -0.55, y: 0.7, z: 0.16, duration: 0.8, ease: 'power3.inOut' }, 0);

    tl.to(phoneGroup.position, { x: 0, y: L.featPhoneY, z: 0, duration: 0.9, ease: 'back.out(1.15)' }, 0);
    tl.to(phoneGroup.rotation, { x: 0.06, y: -0.22, z: 0, duration: 0.85, ease: 'power3.out' }, 0);
    tl.to(phoneGroup.scale, { x: L.featPhoneScale, y: L.featPhoneScale, z: L.featPhoneScale, duration: 0.85, ease: 'back.out(1.15)' }, 0);

    tl.to(accentsGroup.position, { x: 0, y: 0.3, z: -2.2, duration: 0.75 }, 0);
    tl.to(accentsGroup.scale, { x: 0.75, y: 0.75, z: 0.75, duration: 0.75 }, 0);
    tl.to(torusMat, { opacity: 0.20, duration: 0.6 }, 0);
  } else if (nextIdx === 2) {
    // Side-by-side Scene 3 composition: smartphone clearly visible left-center
    phoneGroup.visible = true;
    cardGroup.visible = true;

    tl.to(phoneGroup.position, { x: L.nfcPhoneX, y: L.nfcPhoneY, z: 0, duration: 0.8, ease: 'power3.inOut' }, 0);
    tl.to(phoneGroup.rotation, { x: 0.04, y: 0.24, z: 0, duration: 0.8, ease: 'power3.inOut' }, 0);
    tl.to(phoneGroup.scale, { x: L.nfcPhoneScale, y: L.nfcPhoneScale, z: L.nfcPhoneScale, duration: 0.8 }, 0);

    tl.to(accentsGroup.position, { x: 0, y: 0.3, z: -2.8, duration: 0.6 }, 0);
    tl.to(accentsGroup.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.55 }, 0);
    tl.to(torusMat, { opacity: 0, duration: 0.4 }, 0);
  } else if (nextIdx === 3) {
    cardGroup.visible = true;
    const baseAngle = L.isMob ? 0.1 : 0.24;
    const targetRotY = isFlipped ? Math.PI + baseAngle : baseAngle;

    tl.to(phoneGroup.position, { x: 0, y: -7.0, z: -0.9, duration: 0.72, ease: 'power3.in' }, 0);
    tl.call(() => { if (currentIndex === 3) phoneGroup.visible = false; }, null, 0.72);

    tl.to(cardGroup.position, { x: L.orderCardX, y: L.orderCardY, z: 0.2, duration: 0.88, ease: 'power3.inOut' }, 0);
    tl.to(cardGroup.rotation, { x: 0.06, y: targetRotY, z: 0, duration: 0.88, ease: 'power3.inOut' }, 0);
    tl.to(cardGroup.scale, { x: L.orderCardScale, y: L.orderCardScale, z: L.orderCardScale, duration: 0.85, ease: 'power3.out' }, 0);

    // Push accents deeply behind and soften ring opacity so Order card is 100% unobstructed
    tl.to(accentsGroup.position, { x: L.orderCardX * 0.45, y: 0.2, z: -2.6, duration: 0.85, ease: 'power3.out' }, 0);
    tl.to(accentsGroup.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 0.85 }, 0);
    tl.to(torusMat, { opacity: 0.16, duration: 0.6 }, 0);
  }
};

const goToScene = (targetIdx, { updateHash = true, fromAutoTour = false } = {}) => {
  const max = scenes.length - 1;
  let next = targetIdx;
  const wrapped = (currentIndex === max && next === 0) || (currentIndex === 0 && next === max);
  if (next > max) next = 0;
  if (next < 0) next = max;

  if (!fromAutoTour && isAutoTourOn) stopAutoTour();
  if (wrapped) triggerWarpRing();

  // Deterministic teardown BEFORE starting any new transition
  stopNfcLoop();
  killAllStageTweens();

  // Reset card flip cleanly whenever leaving Scene 4
  if (next !== 3 && isFlipped) {
    isFlipped = false;
    flipTrigger?.setAttribute('aria-pressed', 'false');
    flipPill?.setAttribute('aria-pressed', 'false');
    if (flipLabel) flipLabel.textContent = 'Flip Card';
    flipInner?.classList.remove('is-flipped');
  }

  currentIndex = next;
  scenes.forEach((sec, idx) => {
    const active = idx === currentIndex;
    sec.classList.toggle('is-active', active);
    sec.setAttribute('aria-hidden', String(!active));
  });

  railLinks.forEach((btn, idx) => {
    const active = idx === currentIndex;
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });

  dots.forEach((dot, idx) => {
    const active = idx === currentIndex;
    dot.classList.toggle('is-active', active);
    dot.setAttribute('aria-selected', String(active));
  });

  orderFab?.classList.toggle('is-hidden', currentIndex === 3);

  const g = gsapRef();
  const activeCopy = scenes[currentIndex]?.querySelector('.scene-copy');
  if (activeCopy && g && perf.tier !== 'fallback') {
    g.fromTo(activeCopy, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, delay: 0.12, ease: 'expo.out' });
  }

  if (liveRegion) {
    liveRegion.textContent = `Scene ${currentIndex + 1} of ${scenes.length}: ${SCENE_LABELS[currentIndex]}`;
  }

  animateScene3D(currentIndex, wrapped);

  if (currentIndex === 2) startNfcLoop();
  if (currentIndex === 3) stopAutoTour();

  if (updateHash) {
    try {
      window.history.replaceState(null, '', `#${SCENE_SLUGS[currentIndex]}`);
    } catch {
      // Ignore restricted history APIs
    }
  }
};

// Flip Card (Both 3D WebGL & CSS Fallback)
const toggleFlip = () => {
  isFlipped = !isFlipped;
  flipTrigger?.setAttribute('aria-pressed', String(isFlipped));
  flipPill?.setAttribute('aria-pressed', String(isFlipped));
  if (flipLabel) flipLabel.textContent = isFlipped ? 'Show Front' : 'Flip Card';
  flipInner?.classList.toggle('is-flipped', isFlipped);

  const g = gsapRef();
  if (stage3d && g) {
    const baseAngle = window.innerWidth < 900 ? 0.1 : 0.28;
    const targetY = isFlipped ? Math.PI + baseAngle : baseAngle;
    g.to(stage3d.cardGroup.rotation, { y: targetY, duration: 0.85, ease: 'power3.inOut' });
  }
};

flipTrigger?.addEventListener('click', toggleFlip);
flipPill?.addEventListener('click', toggleFlip);

// Controls wiring
menuBtn?.addEventListener('click', () => setMenuOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
menuBackdrop?.addEventListener('click', () => setMenuOpen(false));
autoTourBtn?.addEventListener('click', () => (isAutoTourOn ? stopAutoTour() : startAutoTour()));

document.querySelectorAll('[data-goto-scene]').forEach((el) => {
  el.addEventListener('click', () => {
    setMenuOpen(false);
    goToScene(Number.parseInt(el.dataset.gotoScene || '0', 10));
  });
});

document.getElementById('brand-home-btn')?.addEventListener('click', () => {
  setMenuOpen(false);
  goToScene(0);
});

replayTapBtn?.addEventListener('click', (e) => { e.stopPropagation(); startNfcLoop(); });
nfcStage?.addEventListener('click', () => startNfcLoop());
nfcStage?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startNfcLoop(); }
});

// Feature tile tap tooltips (mobile friendly)
const featureTiles = Array.from(document.querySelectorAll('.feature-tile'));
featureTiles.forEach((tile) => {
  tile.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasOpen = tile.classList.contains('is-tip-open');
    featureTiles.forEach((t) => t.classList.remove('is-tip-open'));
    if (!wasOpen) tile.classList.add('is-tip-open');
  });
});
document.addEventListener('click', () => featureTiles.forEach((t) => t.classList.remove('is-tip-open')));

// Scene 1 mouse/pointer 3D tilt parallax
window.addEventListener('pointermove', (e) => {
  if (!stage3d || perf.tier === 'fallback') return;
  stage3d.runtime.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  stage3d.runtime.pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
}, { passive: true });

// Throttled wheel navigation
window.addEventListener('wheel', (e) => {
  if (menuPanel && !menuPanel.hidden) return;
  const orderSec = scenes[3];
  if (currentIndex === 3 && orderSec && orderSec.scrollHeight > orderSec.clientHeight + 8) {
    const atTop = orderSec.scrollTop <= 2;
    const atBottom = orderSec.scrollTop + orderSec.clientHeight >= orderSec.scrollHeight - 2;
    if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) return;
  }
  const now = Date.now();
  if (now - lastWheelTime < WHEEL_COOLDOWN_MS || Math.abs(e.deltaY) < 18) return;
  lastWheelTime = now;
  goToScene(e.deltaY > 0 ? currentIndex + 1 : currentIndex - 1);
}, { passive: true });

// Keyboard navigation
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuPanel && !menuPanel.hidden) { setMenuOpen(false); return; }
  const tag = (document.activeElement?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); goToScene(currentIndex + 1); }
  else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); goToScene(currentIndex - 1); }
  else if (['1', '2', '3', '4'].includes(e.key)) goToScene(Number.parseInt(e.key, 10) - 1);
});

// Touch swipe navigation (>= 48px, ignored inside form controls / Scene 4 scroll)
let touchStartY = 0;
let touchStartX = 0;
let touchAllowed = false;
window.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) return;
  if (e.target.closest?.('input, textarea, select, button, a, .shop-menu-panel')) { touchAllowed = false; return; }
  const orderSec = scenes[3];
  if (currentIndex === 3 && orderSec && orderSec.scrollHeight > orderSec.clientHeight + 8) { touchAllowed = false; return; }
  touchAllowed = true;
  touchStartY = e.touches[0].clientY;
  touchStartX = e.touches[0].clientX;
}, { passive: true });
window.addEventListener('touchend', (e) => {
  if (!touchAllowed || !e.changedTouches.length) return;
  touchAllowed = false;
  const dy = touchStartY - e.changedTouches[0].clientY;
  const dx = touchStartX - e.changedTouches[0].clientX;
  if (Math.abs(dy) >= SWIPE_THRESHOLD_PX && Math.abs(dy) > Math.abs(dx)) {
    goToScene(dy > 0 ? currentIndex + 1 : currentIndex - 1);
  }
}, { passive: true });

// Keep Scene 4 mobile card gracefully synced when scrolling the Order panel
scenes[3]?.addEventListener('scroll', () => {
  if (!stage3d || currentIndex !== 3 || window.innerWidth >= 900) return;
  const L = stage3d.getSceneLayout();
  const offset = scenes[3].scrollTop * 0.009;
  stage3d.cardGroup.position.y = L.orderCardY + offset;
}, { passive: true });

// Quantity stepper & Messenger Order handoff
const clampQty = (raw) => {
  const n = Number.parseInt(String(raw || '1'), 10);
  return Number.isFinite(n) ? Math.min(50, Math.max(1, n)) : 1;
};
qtyMinusBtn?.addEventListener('click', () => { if (orderQty) orderQty.value = String(clampQty((Number(orderQty.value) || 1) - 1)); });
qtyPlusBtn?.addEventListener('click', () => { if (orderQty) orderQty.value = String(clampQty((Number(orderQty.value) || 1) + 1)); });
orderQty?.addEventListener('blur', () => { orderQty.value = String(clampQty(orderQty.value)); });
orderName?.addEventListener('input', () => {
  if (orderNameError) { orderNameError.hidden = true; orderNameError.textContent = ''; }
});

orderForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = (orderName?.value || '').trim().slice(0, 50);
  if (!name) {
    if (orderNameError) { orderNameError.textContent = 'Please enter your name before ordering.'; orderNameError.hidden = false; }
    orderName?.focus();
    return;
  }
  const qty = clampQty(orderQty?.value);
  if (orderQty) orderQty.value = String(qty);
  const handleRaw = (orderHandle?.value || '').trim().slice(0, 24);
  const handleLine = handleRaw ? (handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`) : 'Decide later';

  const message =
    `Hi M&N Card! I'd like to order:\n` +
    `• Name: ${name}\n` +
    `• Quantity: ${qty}x M&N Card (Matte Obsidian NFC + QR)\n` +
    `• Preferred @Handle: ${handleLine}`;

  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(message);
  } catch {
    // Non-fatal clipboard fallback
  }

  showToast("Order details copied! Paste in Messenger if it doesn't auto-fill.");
  window.open(`${MESSENGER_BASE}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
});

// Boot WebGL stage (if High or Lite) + navigate to initial hash scene
const initialHash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
const initialIdx = SCENE_SLUGS.indexOf(initialHash);
const startIdx = initialIdx >= 0 ? initialIdx : 0;

const switchToFallback = () => {
  perf.tier = 'fallback';
  window.PERF_TIER = perf;
  document.body.dataset.perfTier = 'fallback';
  stage3d = null;
};

if (perf.tier !== 'fallback') {
  stage3d = await initThreeStage(perf, switchToFallback);
}
goToScene(startIdx, { updateHash: false });
window.addEventListener('resize', () => {
  if (stage3d) {
    stage3d.applyResize();
    animateScene3D(currentIndex, false);
  }
});
