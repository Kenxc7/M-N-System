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

function buildGlassReflectionCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  const grad = ctx.createLinearGradient(-40, -20, 280, 390);
  grad.addColorStop(0.0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.24, 'rgba(255,255,255,0.22)');
  grad.addColorStop(0.32, 'rgba(255,255,255,0.88)');
  grad.addColorStop(0.39, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.54, 'rgba(255,255,255,0)');
  grad.addColorStop(0.68, 'rgba(255,244,234,0.24)');
  grad.addColorStop(0.76, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const edge = ctx.createRadialGradient(54, 42, 12, 128, 120, 260);
  edge.addColorStop(0, 'rgba(255,255,255,0.28)');
  edge.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 256, 512);
  return canvas;
}

function drawCoverImageToPhoneCanvas(img) {
  const W = 1024;
  const H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  roundRect(ctx, 0, 0, W, H, 134);
  ctx.clip();

  const iw = img.naturalWidth || img.width || W;
  const ih = img.naturalHeight || img.height || H;
  const targetRatio = W / H;
  const imgRatio = iw / Math.max(1, ih);

  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  return canvas;
}

function buildPhoneScreenCanvas() {
  const W = 1024;
  const H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Midnight Velvet obsidian-plum base
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1D162B');
  bg.addColorStop(0.45, '#12101A');
  bg.addColorStop(1, '#09090F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient background aura orbs
  const aura1 = ctx.createRadialGradient(180, 260, 40, 180, 260, 520);
  aura1.addColorStop(0, 'rgba(232, 198, 168, 0.22)');
  aura1.addColorStop(1, 'rgba(232, 198, 168, 0)');
  ctx.fillStyle = aura1;
  ctx.fillRect(0, 0, W, 900);

  const aura2 = ctx.createRadialGradient(880, 520, 40, 880, 520, 540);
  aura2.addColorStop(0, 'rgba(139, 108, 255, 0.24)');
  aura2.addColorStop(1, 'rgba(139, 108, 255, 0)');
  ctx.fillStyle = aura2;
  ctx.fillRect(0, 0, W, 1100);

  // ── 1. iOS-Style Status Bar (center left clear for 3D Dynamic Island) ──
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 32px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('9:41', 82, 66);

  // Cellular signal bars
  const barHeights = [10, 15, 21, 26];
  barHeights.forEach((bh, i) => {
    roundRect(ctx, 816 + i * 11, 78 - bh, 7, bh, 2);
    ctx.fillStyle = i < 4 ? '#FFFFFF' : 'rgba(255,255,255,0.35)';
    ctx.fill();
  });

  // Wi-Fi arcs
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  [21, 13, 6].forEach((r) => {
    ctx.beginPath();
    ctx.arc(886, 74, r, Math.PI * 1.24, Math.PI * 1.76);
    ctx.stroke();
  });
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(886, 74, 3, 0, Math.PI * 2);
  ctx.fill();

  // Battery icon
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2.6;
  roundRect(ctx, 916, 54, 46, 24, 6);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 920, 58, 34, 16, 3.5);
  ctx.fill();
  roundRect(ctx, 965, 61, 4, 10, 2);
  ctx.fill();
  ctx.textBaseline = 'alphabetic';

  // ── 2. Hero Card (Feathered Atmospheric Banner + Profile + Micro-Glass Pills) ──
  const hx = 44;
  const hy = 128;
  const hw = 936;
  const hh = 548;
  ctx.save();
  roundRect(ctx, hx, hy, hw, hh, 48);
  ctx.clip();

  // Card velvet base
  ctx.fillStyle = '#181523';
  ctx.fillRect(hx, hy, hw, hh);

  // Feathered cosmic banner wash (zero hard horizontal band)
  const bGrad = ctx.createLinearGradient(hx, hy, hx + hw, hy + 380);
  bGrad.addColorStop(0, '#5B3F46');
  bGrad.addColorStop(0.42, '#4A3163');
  bGrad.addColorStop(1, '#22214A');
  ctx.fillStyle = bGrad;
  ctx.fillRect(hx, hy, hw, 420);

  // Soft bokeh orbs inside banner
  [
    { x: 220, y: 205, r: 210, c: 'rgba(244, 209, 174, 0.42)' },
    { x: 640, y: 175, r: 240, c: 'rgba(176, 132, 255, 0.36)' },
    { x: 860, y: 280, r: 170, c: 'rgba(255, 162, 186, 0.24)' },
  ].forEach((b) => {
    const g = ctx.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(24,21,35,0)');
    ctx.fillStyle = g;
    ctx.fillRect(hx, hy, hw, 420);
  });

  // Seamless vertical mist fade down into Hero Card body
  const mist = ctx.createLinearGradient(0, hy + 120, 0, hy + 430);
  mist.addColorStop(0, 'rgba(24, 21, 35, 0)');
  mist.addColorStop(0.65, 'rgba(24, 21, 35, 0.72)');
  mist.addColorStop(1, 'rgba(24, 21, 35, 1)');
  ctx.fillStyle = mist;
  ctx.fillRect(hx, hy + 120, hw, 320);

  // Top-right frosted "Change" pill
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, hx + hw - 170, hy + 28, 138, 48, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Mini camera glyph
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  roundRect(ctx, hx + hw - 144, hy + 43, 24, 18, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx + hw - 132, hy + 52, 4.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 20px Inter, -apple-system, sans-serif';
  ctx.fillText('Change', hx + hw - 110, hy + 59);

  // Identity (Left)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('M&N Card', hx + 44, hy + 312);
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '500 31px Inter, -apple-system, sans-serif';
  ctx.fillText('@mncard', hx + 46, hy + 358);

  // Avatar (Right) with crisp white ring & tiny camera badge
  const acx = hx + hw - 116;
  const acy = hy + 306;
  const avGrad = ctx.createLinearGradient(acx - 76, acy - 76, acx + 76, acy + 76);
  avGrad.addColorStop(0, '#3C3152');
  avGrad.addColorStop(1, '#191522');
  ctx.beginPath();
  ctx.arc(acx, acy, 76, 0, Math.PI * 2);
  ctx.fillStyle = avGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  // Subtle silhouette arc + monogram
  ctx.fillStyle = '#F7EFE6';
  ctx.textAlign = 'center';
  ctx.font = '600 46px "Playfair Display", Georgia, serif';
  ctx.fillText('MN', acx, acy + 16);
  ctx.textAlign = 'left';

  // Camera quick-edit badge
  ctx.beginPath();
  ctx.arc(acx + 54, acy + 52, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#252132';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.2;
  roundRect(ctx, acx + 44, acy + 45, 20, 14, 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(acx + 54, acy + 52, 3.6, 0, Math.PI * 2);
  ctx.stroke();

  // Hairline divider
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx + 40, hy + 418);
  ctx.lineTo(hx + hw - 40, hy + 418);
  ctx.stroke();

  // 3 Micro-Glass Stat Pills
  const py = hy + 444;
  const ph = 66;
  const drawStatPill = (x, w, fill, border, drawIcon, num, label, numColor, labelColor) => {
    ctx.fillStyle = fill;
    roundRect(ctx, x, py, w, ph, ph / 2);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawIcon(x + 26, py + ph / 2);
    ctx.font = '700 25px Inter, -apple-system, sans-serif';
    ctx.fillStyle = numColor;
    ctx.fillText(num, x + 52, py + 41);
    const nw = ctx.measureText(num).width;
    ctx.font = '500 23px Inter, -apple-system, sans-serif';
    ctx.fillStyle = labelColor;
    ctx.fillText(label, x + 59 + nw, py + 41);
  };

  // Visits pill (neutral + eye icon)
  drawStatPill(
    hx + 40,
    208,
    'rgba(255,255,255,0.08)',
    'rgba(255,255,255,0.15)',
    (ix, iy) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ix - 13, iy);
      ctx.quadraticCurveTo(ix, iy - 12, ix + 13, iy);
      ctx.quadraticCurveTo(ix, iy + 12, ix - 13, iy);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix, iy, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    },
    '129',
    'Visits',
    '#FFFFFF',
    'rgba(255,255,255,0.72)',
  );

  // Followers pill (warm bronze wash + user-check icon)
  drawStatPill(
    hx + 266,
    238,
    'rgba(217, 179, 140, 0.19)',
    'rgba(217, 179, 140, 0.45)',
    (ix, iy) => {
      ctx.strokeStyle = '#E8D5C4';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ix - 3, iy - 6, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix - 3, iy + 12, 11, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ix + 6, iy + 1);
      ctx.lineTo(ix + 10, iy + 5);
      ctx.lineTo(ix + 16, iy - 3);
      ctx.stroke();
    },
    '11',
    'Followers',
    '#F5E2CC',
    'rgba(245,226,204,0.86)',
  );

  // Likes pill (soft rose-blush wash + filled heart)
  drawStatPill(
    hx + 522,
    182,
    'rgba(251, 113, 133, 0.18)',
    'rgba(251, 113, 133, 0.45)',
    (ix, iy) => {
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.moveTo(ix, iy + 10);
      ctx.bezierCurveTo(ix - 15, iy - 1, ix - 14, iy - 14, ix, iy - 5);
      ctx.bezierCurveTo(ix + 14, iy - 14, ix + 15, iy - 1, ix, iy + 10);
      ctx.fill();
    },
    '6',
    'Likes',
    '#FFE4E8',
    'rgba(255,228,232,0.86)',
  );

  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  roundRect(ctx, hx, hy, hw, hh, 48);
  ctx.stroke();

  // ── 3. Row 2 Bento Split: Flow's note & Memory Book ──
  const r2y = 716;
  const r2h = 434;

  // Left: Flow's note
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, 44, r2y, 536, r2h, 44);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 600 44px "Playfair Display", Georgia, serif';
  ctx.fillText("Flow's note", 82, r2y + 78);

  // Subtle pencil icon top-right
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(520, r2y + 74);
  ctx.lineTo(542, r2y + 52);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = '400 28px Inter, -apple-system, sans-serif';
  ctx.fillText('welcome to my digital', 82, r2y + 138);
  ctx.fillText('tambayan.', 82, r2y + 178);

  // Hashtag pills
  ['#music', '#vibes'].forEach((tag, idx) => {
    const tx = 82 + idx * 142;
    const tw = idx === 0 ? 124 : 114;
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    roundRect(ctx, tx, r2y + 214, tw, 46, 23);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(232,213,196,0.92)';
    ctx.font = '500 22px Inter, -apple-system, sans-serif';
    ctx.fillText(tag, tx + 22, r2y + 245);
  });

  // Mini dark music strip with real vertical waveform bars
  const mx = 74;
  const my = r2y + 296;
  const mw = 476;
  const mh = 104;
  ctx.fillStyle = 'rgba(7, 7, 13, 0.72)';
  roundRect(ctx, mx, my, mw, mh, 30);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Play circle
  ctx.beginPath();
  ctx.arc(mx + 56, my + 52, 31, 0, Math.PI * 2);
  ctx.fillStyle = '#E8D5C4';
  ctx.fill();
  ctx.fillStyle = '#16131C';
  ctx.beginPath();
  ctx.moveTo(mx + 48, my + 39);
  ctx.lineTo(mx + 70, my + 52);
  ctx.lineTo(mx + 48, my + 65);
  ctx.closePath();
  ctx.fill();

  // Crisp 24-bar audio waveform
  const wave = [14, 24, 34, 20, 44, 52, 28, 38, 56, 32, 46, 22, 40, 50, 34, 18, 36, 48, 28, 34, 22, 16, 26, 14];
  wave.forEach((h, i) => {
    const bx = mx + 112 + i * 12;
    const by = my + 52 - h / 2;
    roundRect(ctx, bx, by, 6, h, 3);
    ctx.fillStyle = i < 11 ? '#E8D5C4' : 'rgba(255,255,255,0.28)';
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 18px Inter, -apple-system, sans-serif';
  ctx.fillText('2:14', mx + mw - 66, my + 59);

  // Right: Memory Book card
  const bkx = 608;
  const bkw = 372;
  const bookGrad = ctx.createLinearGradient(bkx, r2y, bkx + bkw, r2y + r2h);
  bookGrad.addColorStop(0, '#322C46');
  bookGrad.addColorStop(1, '#181523');
  ctx.fillStyle = bookGrad;
  roundRect(ctx, bkx, r2y, bkw, r2h, 44);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 30px "Playfair Display", Georgia, serif';
  ctx.fillText('Memory Book', bkx + 32, r2y + 62);

  // "3P" pill badge
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, bkx + bkw - 82, r2y + 34, 52, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#E8D5C4';
  ctx.font = '700 18px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('3P', bkx + bkw - 56, r2y + 57);
  ctx.textAlign = 'left';

  // Miniature 3D matte-black hardcover diary graphic
  ctx.save();
  ctx.translate(bkx + bkw / 2 + 4, r2y + 258);
  ctx.rotate(-0.08);
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  roundRect(ctx, -104, -124, 218, 258, 20);
  ctx.fill();
  // Cover
  const dGrad = ctx.createLinearGradient(-112, -132, 108, 126);
  dGrad.addColorStop(0, '#2B2A34');
  dGrad.addColorStop(0.5, '#131319');
  dGrad.addColorStop(1, '#09090D');
  ctx.fillStyle = dGrad;
  roundRect(ctx, -110, -130, 214, 256, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,213,196,0.30)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Spine crease + champagne elastic strap
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(-84, -130, 6, 256);
  ctx.fillStyle = 'rgba(232,213,196,0.58)';
  ctx.fillRect(66, -130, 12, 256);
  // Cover embossed title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 44px "Playfair Display", Georgia, serif';
  ctx.fillText('M&N', -8, -16);
  ctx.fillStyle = '#E8D5C4';
  ctx.font = '600 19px Inter, -apple-system, sans-serif';
  ctx.fillText('M&N DIARY', -8, 26);
  ctx.restore();
  ctx.textAlign = 'left';

  // ── 4. Row 3: Socials & Game IDs (Real Colored Brand Badges) ──
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 28px Inter, -apple-system, sans-serif';
  ctx.fillText('Socials & Game IDs', 56, 1214);

  const drawTile = (x, y, w, h, title, sub, badgeRenderer) => {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, w, h, 34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.11)';
    ctx.lineWidth = 2;
    ctx.stroke();

    badgeRenderer(x + 28, y + 32, 84);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px Inter, -apple-system, sans-serif';
    ctx.fillText(title, x + 134, y + 66);
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '500 22px Inter, -apple-system, sans-serif';
    ctx.fillText(sub, x + 134, y + 102);
  };

  // Instagram (pink-orange gradient + camera mark)
  drawTile(44, 1244, 454, 148, 'Instagram', 'M&N Card', (bx, by, bs) => {
    const g = ctx.createLinearGradient(bx, by + bs, bx + bs, by);
    g.addColorStop(0, '#FEDA75');
    g.addColorStop(0.32, '#FA7E1E');
    g.addColorStop(0.65, '#D62976');
    g.addColorStop(1, '#4F5BD5');
    ctx.fillStyle = g;
    roundRect(ctx, bx, by, bs, bs, 22);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    roundRect(ctx, bx + 19, by + 19, bs - 38, bs - 38, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + bs / 2, by + bs / 2, 11.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bx + bs - 28, by + 28, 3.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // TikTok (dark badge + cyan/rose offset musical note)
  drawTile(526, 1244, 454, 148, 'TikTok', 'M&N Card', (bx, by, bs) => {
    ctx.fillStyle = '#0D0D12';
    roundRect(ctx, bx, by, bs, bs, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const drawNote = (ox, oy, col) => {
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + 47 + ox, by + 22 + oy);
      ctx.lineTo(bx + 47 + ox, by + 56 + oy);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + 36 + ox, by + 56 + oy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + 47 + ox, by + 24 + oy);
      ctx.quadraticCurveTo(bx + 56 + ox, by + 36 + oy, bx + 66 + ox, by + 35 + oy);
      ctx.stroke();
    };
    drawNote(-3, -2, '#25F4EE');
    drawNote(3, 2, '#FE2C55');
    drawNote(0, 0, '#FFFFFF');
  });

  // Spotify (#1DB954 green badge + soundwaves)
  drawTile(44, 1416, 454, 148, 'Spotify', 'M&N Card', (bx, by, bs) => {
    ctx.fillStyle = '#1DB954';
    roundRect(ctx, bx, by, bs, bs, 22);
    ctx.fill();
    ctx.strokeStyle = '#0A1A10';
    ctx.lineCap = 'round';
    [
      { cy: 62, r: 34, w: 6.5 },
      { cy: 66, r: 24, w: 5.5 },
      { cy: 70, r: 15, w: 4.8 },
    ].forEach((arc) => {
      ctx.lineWidth = arc.w;
      ctx.beginPath();
      ctx.arc(bx + bs / 2, by + arc.cy, arc.r, Math.PI * 1.22, Math.PI * 1.78);
      ctx.stroke();
    });
  });

  // Game IDs (warm gold/indigo gamepad badge)
  drawTile(526, 1416, 454, 148, 'Game IDs', 'MLBB • 482910384', (bx, by, bs) => {
    const g = ctx.createLinearGradient(bx, by, bx + bs, by + bs);
    g.addColorStop(0, '#6B55E8');
    g.addColorStop(1, '#D9A76A');
    ctx.fillStyle = g;
    roundRect(ctx, bx, by, bs, bs, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, bx + 16, by + 27, bs - 32, 30, 14);
    ctx.fill();
    ctx.fillStyle = '#332968';
    ctx.fillRect(bx + 26, by + 39, 14, 5);
    ctx.fillRect(bx + 30.5, by + 34.5, 5, 14);
    ctx.beginPath();
    ctx.arc(bx + 54, by + 39, 3.3, 0, Math.PI * 2);
    ctx.arc(bx + 60, by + 45, 3.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // ── 5. Favorite Moments Preview Strip ──
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 28px Inter, -apple-system, sans-serif';
  ctx.fillText('Favorite Moments', 56, 1618);

  const moments = [
    { c1: '#F4A261', c2: '#6D3B5E', cap: 'Golden hour' },
    { c1: '#4860C8', c2: '#1C1638', cap: 'Night walk' },
    { c1: '#6AA183', c2: '#23362F', cap: 'Matcha run' },
  ];
  moments.forEach((m, i) => {
    const mxp = 44 + i * 320;
    const myp = 1648;
    const mwP = 296;
    const mhP = 188;
    ctx.save();
    roundRect(ctx, mxp, myp, mwP, mhP, 30);
    ctx.clip();
    const mg = ctx.createLinearGradient(mxp, myp, mxp + mwP, myp + mhP);
    mg.addColorStop(0, m.c1);
    mg.addColorStop(1, m.c2);
    ctx.fillStyle = mg;
    ctx.fillRect(mxp, myp, mwP, mhP);
    const orb = ctx.createRadialGradient(mxp + 90, myp + 58, 8, mxp + 90, myp + 58, 120);
    orb.addColorStop(0, 'rgba(255,255,255,0.34)');
    orb.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(mxp, myp, mwP, mhP);
    const fade = ctx.createLinearGradient(0, myp + 95, 0, myp + mhP);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = fade;
    ctx.fillRect(mxp, myp + 95, mwP, 95);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 22px Inter, -apple-system, sans-serif';
    ctx.fillText(m.cap, mxp + 20, myp + mhP - 22);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    roundRect(ctx, mxp, myp, mwP, mhP, 30);
    ctx.stroke();
  });

  // ── 6. Bottom Floating Glass Dock & Home Indicator ──
  const dx = 132;
  const dy = 1872;
  const dw = 760;
  const dh = 98;
  ctx.fillStyle = 'rgba(26, 24, 38, 0.78)';
  roundRect(ctx, dx, dy, dw, dh, dh / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const dockXs = [232, 372, 512, 652, 792];
  // Active pill highlight under Home icon
  ctx.fillStyle = 'rgba(232,213,196,0.22)';
  ctx.beginPath();
  ctx.arc(dockXs[0], dy + 49, 32, 0, Math.PI * 2);
  ctx.fill();

  dockXs.forEach((ix, idx) => {
    const iy = dy + 49;
    ctx.strokeStyle = idx === 0 ? '#E8D5C4' : 'rgba(255,255,255,0.70)';
    ctx.fillStyle = idx === 0 ? '#E8D5C4' : 'rgba(255,255,255,0.70)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (idx === 0) {
      // Home
      ctx.beginPath();
      ctx.moveTo(ix - 17, iy - 1);
      ctx.lineTo(ix, iy - 16);
      ctx.lineTo(ix + 17, iy - 1);
      ctx.stroke();
      roundRect(ctx, ix - 11, iy - 1, 22, 17, 3);
      ctx.stroke();
    } else if (idx === 1) {
      // Music note
      ctx.beginPath();
      ctx.moveTo(ix - 4, iy + 12);
      ctx.lineTo(ix - 4, iy - 14);
      ctx.lineTo(ix + 12, iy - 18);
      ctx.lineTo(ix + 12, iy + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix - 10, iy + 12, 6, 0, Math.PI * 2);
      ctx.arc(ix + 6, iy + 8, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (idx === 2) {
      // Book
      roundRect(ctx, ix - 14, iy - 15, 28, 30, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ix - 5, iy - 15);
      ctx.lineTo(ix - 5, iy + 15);
      ctx.stroke();
    } else if (idx === 3) {
      // Camera
      roundRect(ctx, ix - 16, iy - 11, 32, 24, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix, iy + 1, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Gamepad
      roundRect(ctx, ix - 18, iy - 10, 36, 22, 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ix - 10, iy + 1);
      ctx.lineTo(ix - 4, iy + 1);
      ctx.moveTo(ix - 7, iy - 2);
      ctx.lineTo(ix - 7, iy + 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ix + 7, iy - 1, 2.2, 0, Math.PI * 2);
      ctx.arc(ix + 11, iy + 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Home indicator bar
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  roundRect(ctx, 342, 2004, 340, 11, 5.5);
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

  /* Persistent 3D Smartphone (`phoneGroup`) — Brushed-Titanium Flagship (< 4,000 tris) */
  const phoneGroup = new THREE.Group();
  const phoneW = 1.46;
  const phoneH = 3.00;
  const phoneDepth = 0.082;
  const phoneBevelThick = 0.014;
  const phoneBevelSize = 0.012;
  const phoneOuterZ = phoneDepth / 2 + phoneBevelThick;
  const phoneRailX = phoneW / 2 + phoneBevelSize;

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x3a3d48,
    metalness: 0.90,
    roughness: 0.24,
  });

  const phoneShape = createRoundedRectShape(THREE, phoneW, phoneH, 0.24);
  const phoneGeo = new THREE.ExtrudeGeometry(phoneShape, {
    depth: phoneDepth,
    bevelEnabled: true,
    bevelThickness: phoneBevelThick,
    bevelSize: phoneBevelSize,
    bevelSegments: 4,
    curveSegments: 16,
  });
  phoneGeo.translate(0, 0, -phoneDepth / 2);
  phoneGroup.add(new THREE.Mesh(phoneGeo, titaniumMat));

  // Subtle darker metallic hairline antenna breaks flush along side rails
  const antennaMat = new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    metalness: 0.35,
    roughness: 0.55,
  });
  const antennaGeo = new THREE.BoxGeometry(0.008, 0.016, phoneDepth + 0.006);
  [
    [-phoneRailX, 1.12],
    [phoneRailX, 1.12],
    [-phoneRailX, -1.12],
    [phoneRailX, -1.12],
  ].forEach(([ax, ay]) => {
    const band = new THREE.Mesh(antennaGeo, antennaMat);
    band.position.set(ax, ay, 0);
    phoneGroup.add(band);
  });

  // Physical 3D side hardware buttons (pill-shaped strips protruding ~0.015)
  const addSideButton = (x, y, height) => {
    const btnShape = createRoundedRectShape(THREE, 0.036, height, 0.016);
    const btnGeo = new THREE.ExtrudeGeometry(btnShape, {
      depth: 0.022,
      bevelEnabled: false,
      curveSegments: 4,
    });
    btnGeo.translate(0, 0, -0.011);
    btnGeo.rotateY(Math.PI / 2);
    const btn = new THREE.Mesh(btnGeo, titaniumMat);
    btn.position.set(x, y, 0);
    phoneGroup.add(btn);
  };
  addSideButton(phoneRailX + 0.004, 0.42, 0.34); // Power / Side button (right)
  addSideButton(-phoneRailX - 0.004, 0.80, 0.11); // Action button (left)
  addSideButton(-phoneRailX - 0.004, 0.48, 0.21); // Volume Up
  addSideButton(-phoneRailX - 0.004, 0.20, 0.21); // Volume Down

  // Glossy pitch-black front glass faceplate (razor-thin ~0.03 titanium rim left visible)
  const bezelW = phoneW - 0.048;
  const bezelH = phoneH - 0.048;
  const bezelShape = createRoundedRectShape(THREE, bezelW, bezelH, 0.216);
  const bezelGeo = new THREE.ShapeGeometry(bezelShape, 16);
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x050508,
    roughness: 0.08,
    metalness: 0.15,
  });
  const frontBezel = new THREE.Mesh(bezelGeo, bezelMat);
  frontBezel.position.z = phoneOuterZ + 0.0015;
  phoneGroup.add(frontBezel);

  // Inset crisp OLED screen plane with explicitly normalized UVs (0..1)
  const screenW = bezelW - 0.088;
  const screenH = bezelH - 0.088;
  const screenShape = createRoundedRectShape(THREE, screenW, screenH, 0.174);
  const screenGeo = new THREE.ShapeGeometry(screenShape, 16);
  normalizeShapeUVs(screenGeo, screenW, screenH);

  const configureScreenTexture = (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return tex;
  };

  let screenTex = configureScreenTexture(new THREE.CanvasTexture(buildPhoneScreenCanvas()));

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.88,
    roughness: 0.16,
    metalness: 0.05,
  });
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = phoneOuterZ + 0.0035;
  phoneGroup.add(screenMesh);

  // Optional real screenshot override (assets/images/mn-phone-screen.jpg)
  texLoader.load(
    'assets/images/mn-phone-screen.jpg',
    (rawTex) => {
      const coveredCanvas = drawCoverImageToPhoneCanvas(rawTex.image);
      const nextTex = configureScreenTexture(new THREE.CanvasTexture(coveredCanvas));
      screenMat.map = nextTex;
      screenMat.emissiveMap = nextTex;
      screenMat.needsUpdate = true;
      screenTex.dispose();
      rawTex.dispose();
      screenTex = nextTex;
    },
    undefined,
    () => {
      // Keep 1024x2048 procedural Retina UI cleanly when no screenshot file exists
    },
  );

  // Refined 3D Dynamic Island pill + subtle front camera lens glint
  const islandShape = createRoundedRectShape(THREE, 0.34, 0.082, 0.041);
  const islandGeo = new THREE.ShapeGeometry(islandShape, 10);
  const islandMesh = new THREE.Mesh(
    islandGeo,
    new THREE.MeshBasicMaterial({ color: 0x030306 }),
  );
  islandMesh.position.set(0, screenH / 2 - 0.086, phoneOuterZ + 0.0052);
  phoneGroup.add(islandMesh);

  const frontLensRing = new THREE.Mesh(
    new THREE.CircleGeometry(0.020, 16),
    new THREE.MeshStandardMaterial({ color: 0x161822, metalness: 0.85, roughness: 0.2 }),
  );
  frontLensRing.position.set(0.105, screenH / 2 - 0.086, phoneOuterZ + 0.0058);
  phoneGroup.add(frontLensRing);

  const frontLensGlint = new THREE.Mesh(
    new THREE.CircleGeometry(0.011, 14),
    new THREE.MeshBasicMaterial({ color: 0x2c3c6e }),
  );
  frontLensGlint.position.set(0.105, screenH / 2 - 0.086, phoneOuterZ + 0.0063);
  phoneGroup.add(frontLensGlint);

  // Subtle coated-glass specular reflection layer ("high" tier only; skipped on "lite")
  if (perf.tier === 'high') {
    const sheenShape = createRoundedRectShape(THREE, screenW, screenH, 0.174);
    const sheenGeo = new THREE.ShapeGeometry(sheenShape, 12);
    normalizeShapeUVs(sheenGeo, screenW, screenH);
    const sheenTex = new THREE.CanvasTexture(buildGlassReflectionCanvas());
    sheenTex.colorSpace = THREE.SRGBColorSpace;
    const sheenMesh = new THREE.Mesh(
      sheenGeo,
      new THREE.MeshBasicMaterial({
        map: sheenTex,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sheenMesh.position.z = phoneOuterZ + 0.0075;
    phoneGroup.add(sheenMesh);
  }

  // Minimalist matte-glass rear panel & camera island (authentic depth on tilt)
  const backPanelShape = createRoundedRectShape(THREE, phoneW - 0.056, phoneH - 0.056, 0.212);
  const backPanelGeo = new THREE.ShapeGeometry(backPanelShape, 12);
  const backPanel = new THREE.Mesh(
    backPanelGeo,
    new THREE.MeshStandardMaterial({ color: 0x16171d, metalness: 0.28, roughness: 0.58 }),
  );
  backPanel.position.z = -phoneOuterZ - 0.0015;
  backPanel.rotation.y = Math.PI;
  phoneGroup.add(backPanel);

  const camIslandX = 0.34;
  const camIslandY = 1.06;
  const camIslandShape = createRoundedRectShape(THREE, 0.54, 0.56, 0.13);
  const camIslandGeo = new THREE.ExtrudeGeometry(camIslandShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 6,
  });
  const camIsland = new THREE.Mesh(
    camIslandGeo,
    new THREE.MeshStandardMaterial({ color: 0x101116, metalness: 0.45, roughness: 0.18 }),
  );
  camIsland.position.set(camIslandX, camIslandY, -phoneOuterZ - 0.025);
  phoneGroup.add(camIsland);

  const lensRingGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.018, 16);
  lensRingGeo.rotateX(Math.PI / 2);
  const lensGlassGeo = new THREE.CircleGeometry(0.072, 16);
  const lensGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1020,
    metalness: 0.85,
    roughness: 0.06,
  });
  [
    [0.115, 0.12],
    [0.115, -0.12],
    [-0.105, 0],
  ].forEach(([lx, ly]) => {
    const ring = new THREE.Mesh(lensRingGeo, titaniumMat);
    ring.position.set(camIslandX + lx, camIslandY + ly, -phoneOuterZ - 0.036);
    phoneGroup.add(ring);

    const glass = new THREE.Mesh(lensGlassGeo, lensGlassMat);
    glass.position.set(camIslandX + lx, camIslandY + ly, -phoneOuterZ - 0.0455);
    glass.rotation.y = Math.PI;
    phoneGroup.add(glass);
  });

  const flashDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.032, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4e3cf, roughness: 0.35, metalness: 0.1 }),
  );
  flashDot.position.set(camIslandX - 0.105, camIslandY + 0.155, -phoneOuterZ - 0.034);
  flashDot.rotation.y = Math.PI;
  phoneGroup.add(flashDot);

  const lidarDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.028, 12),
    new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: 0.7, metalness: 0.2 }),
  );
  lidarDot.position.set(camIslandX - 0.105, camIslandY - 0.155, -phoneOuterZ - 0.034);
  lidarDot.rotation.y = Math.PI;
  phoneGroup.add(lidarDot);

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
    const fovRad = (camera.fov * Math.PI) / 180;

    // Safe left-column X for Scene 4 desktop so card clears left nav rail cleanly
    const orderCardX = isMob ? 0 : -Math.max(1.55, Math.min(1.98, visW * 0.21));
    const orderCardZ = 0.2;
    const orderDist = Math.max(1, camera.position.z - orderCardZ);
    const orderHalfH = Math.tan(fovRad / 2) * orderDist;

    // Mobile Scene 4: project card directly into the upper `.order-card-spacer` window
    const orderSpacerH = isMob ? Math.min(240, Math.max(190, h * 0.28)) : 0;
    const orderHeaderPad = isMob ? 64 : 0;
    const spacerMidPx = orderHeaderPad + orderSpacerH / 2;
    const spacerNdcY = 1 - (2 * spacerMidPx) / Math.max(1, h);
    const mobOrderCardY = camera.position.y + spacerNdcY * orderHalfH;
    const mobOrderCardScale = w <= 375 ? 0.56 : (h < 780 ? 0.58 : 0.62);

    const orderCardScale = isMob ? mobOrderCardScale : (w < 1220 ? 0.80 : 0.86);
    const orderCardY = isMob ? mobOrderCardY : (isShort ? 0.42 : 0.52);

    return {
      isMob,
      orderHalfH,
      orderSpacerH,
      heroCardY: isMob ? 0.55 : (isShort ? 0.42 : 0.50),
      heroCardScale: isMob ? 0.70 : (isShort ? 0.86 : 0.92),
      featPhoneY: isMob ? 0.55 : (isShort ? 0.42 : 0.48),
      featPhoneScale: isMob ? 0.76 : (isShort ? 0.94 : 1.02),
      nfcPhoneX: isMob ? -0.38 : -0.78,
      nfcPhoneY: isMob ? 0.52 : 0.45,
      nfcPhoneScale: isMob ? 0.72 : 1.0,
      nfcCardX: isMob ? 0.48 : 0.92,
      nfcCardY: isMob ? 0.48 : 0.48,
      nfcCardZ: isMob ? 0.44 : 0.48,
      nfcCardScale: isMob ? 0.54 : 0.72,
      nfcRippleX: isMob ? 0.12 : 0.15,
      nfcRippleY: 0.62,
      nfcRippleZ: 0.26,
      orderCardX,
      orderCardY,
      orderCardZ,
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
const bottomBar = document.getElementById('shop-bottom-bar');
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
    accentsGroup.visible = true;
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
    accentsGroup.visible = true;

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
    accentsGroup.visible = true;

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

    tl.to(cardGroup.position, { x: L.orderCardX, y: L.orderCardY, z: L.orderCardZ, duration: 0.88, ease: 'power3.inOut' }, 0);
    tl.to(cardGroup.rotation, { x: 0.06, y: targetRotY, z: 0, duration: 0.88, ease: 'power3.inOut' }, 0);
    tl.to(cardGroup.scale, { x: L.orderCardScale, y: L.orderCardScale, z: L.orderCardScale, duration: 0.85, ease: 'power3.out' }, 0);

    if (L.isMob) {
      // Hide floating spheres/torus completely on mobile Scene 4 (zero stray peek behind panel)
      tl.to(torusMat, { opacity: 0, duration: 0.35 }, 0);
      tl.to(accentsGroup.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.4 }, 0);
      tl.call(() => { if (currentIndex === 3 && window.innerWidth < 900) accentsGroup.visible = false; }, null, 0.4);
    } else {
      accentsGroup.visible = true;
      tl.to(accentsGroup.position, { x: L.orderCardX * 0.45, y: 0.2, z: -2.6, duration: 0.85, ease: 'power3.out' }, 0);
      tl.to(accentsGroup.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 0.85 }, 0);
      tl.to(torusMat, { opacity: 0.16, duration: 0.6 }, 0);
    }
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
  bottomBar?.classList.toggle('is-order-scene', currentIndex === 3);
  if (currentIndex === 3 && scenes[3]) scenes[3].scrollTop = 0;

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
    const baseAngle = window.innerWidth < 900 ? 0.1 : 0.24;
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

// Touch swipe navigation (>= 48px; scroll-safe in mobile Scene 4)
let touchStartY = 0;
let touchStartX = 0;
let touchAllowed = false;
window.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) return;
  if (e.target.closest?.('.order-panel, input, textarea, select, button, a, .shop-menu-panel')) {
    touchAllowed = false;
    return;
  }
  const orderSec = scenes[3];
  if (currentIndex === 3 && orderSec && orderSec.scrollTop > 2) {
    touchAllowed = false;
    return;
  }
  touchAllowed = true;
  touchStartY = e.touches[0].clientY;
  touchStartX = e.touches[0].clientX;
}, { passive: true });
window.addEventListener('touchend', (e) => {
  if (!touchAllowed || !e.changedTouches.length) return;
  touchAllowed = false;
  const dy = touchStartY - e.changedTouches[0].clientY;
  const dx = touchStartX - e.changedTouches[0].clientX;
  if (Math.abs(dy) <= Math.abs(dx)) return;

  if (currentIndex === 3) {
    const orderSec = scenes[3];
    // Only go back to Scene 3 on a deliberate downward swipe from the very top of Scene 4
    if (dy <= -60 && (!orderSec || orderSec.scrollTop <= 2)) {
      goToScene(2);
    }
    return;
  }

  if (Math.abs(dy) >= SWIPE_THRESHOLD_PX) {
    goToScene(dy > 0 ? currentIndex + 1 : currentIndex - 1);
  }
}, { passive: true });

// Keep Scene 4 mobile 3D card synced 1:1 with Order panel scrolling & hidden once past spacer
scenes[3]?.addEventListener('scroll', () => {
  if (!stage3d || currentIndex !== 3 || window.innerWidth >= 900) return;
  const L = stage3d.getSceneLayout();
  const scrollPx = scenes[3].scrollTop;
  const worldShift = (scrollPx / Math.max(1, window.innerHeight)) * 2 * L.orderHalfH;
  stage3d.cardGroup.position.y = L.orderCardY + worldShift;
  stage3d.cardGroup.visible = scrollPx < L.orderSpacerH + 80;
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
