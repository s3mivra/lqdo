// LQDO opening scene: the product (syrup bottle or 1 kg powder pouch) beside the drink it makes.
// Both stand on one floor under one light. The glass is the reference and holds still;
// flavor changes swap only the pack and recolor the drink.
// Listens for `lqdo:flavor` ({ color, drink, fill, name, pack }) from the page script.
// The starting pack comes from the host element's data-pack attribute.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const host = document.querySelector('.scene');
const canvas = document.getElementById('scene3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Resolves any CSS colour (oklch included) to a THREE.Color via a 1px canvas. */
const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function cssColor(value) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

const toV2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));

/** Piecewise-linear radius lookup on a lathe outline. */
const radiusOn = (outline) => (y) => {
  for (let i = 1; i < outline.length; i++) {
    const [x0, y0] = outline[i - 1], [x1, y1] = outline[i];
    if (y >= y0 && y <= y1 && y1 !== y0) return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
  }
  return outline.at(-1)[0];
};

/** A wobbling liquid surface disc; returns the mesh and an update(t) function. */
function liquidSurface(material) {
  const geo = new THREE.CircleGeometry(1, 64);
  geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const mesh = new THREE.Mesh(geo, material);
  const update = (t, amp = 1) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], z = base[i * 3 + 2];
      pos.array[i * 3 + 1] = (Math.sin(x * 4 + t * 2.6) * 0.025 + Math.cos(z * 5 - t * 2.1) * 0.02) * amp;
    }
    pos.needsUpdate = true;
  };
  return { mesh, update };
}

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    host.classList.add('no-3d'); // No WebGL: show the photo instead.
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // keep the photographed syrup colours
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  // Tall softboxes: they paint the long vertical highlights that make glass read as glass.
  const softbox = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 14, 14) });
  for (const [x, z, ry] of [[-4.6, 2.2, Math.PI / 2.6], [4.4, 1.6, -Math.PI / 2.3]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 9), softbox);
    panel.position.set(x, 2, z);
    panel.rotation.y = ry;
    room.add(panel);
  }
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();

  // Studio three-point lighting. A lower environment level leaves room for contrast,
  // so the syrup reads as deep colour rather than flat, evenly lit paint.
  scene.environmentIntensity = 0.55;
  // Key: warm, high, front-left. Casts the one shadow onto the shared floor.
  const key = new THREE.DirectionalLight(0xfff1e0, 3.1);
  key.position.set(-2.6, 9, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4; key.shadow.camera.right = 4;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -2;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.02;
  // Fill: cool and soft from the right, so the shadow side keeps detail without going grey.
  const fill = new THREE.DirectionalLight(0xe4ecff, 0.7);
  fill.position.set(5, 3, 4);
  // Rims: behind and to each side. They draw bright edges down the glass and light the
  // syrup from behind, which is what makes coloured liquid glow.
  const rimL = new THREE.DirectionalLight(0xffffff, 2.2);
  rimL.position.set(-5, 4, -6);
  const rimR = new THREE.DirectionalLight(0xffffff, 1.8);
  rimR.position.set(5, 5, -5);
  // Sky/ground bounce: a touch of the floor colour from below.
  const bounce = new THREE.HemisphereLight(0xffffff, 0xf3e6dc, 0.35);
  scene.add(key, fill, rimL, rimR, bounce);

  // Shared floor: receives shadow only, so the page colour shows through.
  // The shadow is tinted by the syrup (set per flavor below), never neutral grey.
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.2, color: 0x3a1018 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Everything sits in `set`, so layout can move the pair as one.
  const set = new THREE.Group();
  scene.add(set);

  // ---------------- Bottle ----------------
  // Liquido 100 cl bottle: tall round body, short rounded shoulder, long neck.
  // Traced from the product photo: px -> units with body radius 129 px = 0.64, base at y 1258 px.
  const PX = 0.64 / 129, BASE = 1258;
  const traced = [ // [half-width px, photo y px]
    [118, 1258], [126, 1254], [129, 1240], [129, 327], [128.5, 318], [127.5, 312], [125.5, 309], [120, 303],
    [115.5, 300], [108.5, 297], [100.5, 294], [93, 291], [82.5, 288], [76, 285], [72.5, 282], [71, 279],
    [68, 270], [63.5, 255], [63.5, 149], [64, 140], [65.5, 134], [62, 131],
  ];
  const outline = [[0, 0], ...traced.map(([hw, y]) => [+(hw * PX).toFixed(4), +((BASE - y) * PX).toFixed(4)])];
  const NECK_TOP = (BASE - 131) * PX;   // 5.59
  const LIQUID_MAX = (BASE - 292) * PX; // syrup stops at the shoulder; the neck shows clear glass
  const radiusAt = radiusOn(outline);
  const productPivot = new THREE.Group();
  // The pouch is wider than the bottle: it stands further from the glass so they never touch,
  // even mid-spin, and the whole set shifts left to stay centred.
  const WIDE = host.dataset.pack === 'pouch';
  productPivot.position.x = WIDE ? 1.8 : 0.75;
  set.position.x = WIDE ? -0.45 : 0;
  set.add(productPivot);

  const bottle = new THREE.Group();
  bottle.name = 'bottle';
  productPivot.add(bottle);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.1, clearcoat: 1,
    clearcoatRoughness: 0.03, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide,
  });
  // Fresnel: clear face-on, brighter and more opaque toward the silhouette, like real glass.
  glassMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float glassFr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);
      diffuseColor.a = mix(0.03, 0.42, glassFr * glassFr);
      outgoingLight = mix(outgoingLight, vec3(0.97, 0.99, 1.0), glassFr * 0.12);
      #include <opaque_fragment>`);
  };
  glassMat.customProgramCacheKey = () => 'fresnel-glass';
  // Closed wall profile: outer surface up to the lip, back down the inside, onto a thick punted base.
  const WALL = 0.035, FLOOR = 0.2;
  const inner = outline.slice(1).filter(([, y]) => y > FLOOR).map(([x, y]) => [x - WALL, y]).reverse();
  const glassProfile = [...outline, ...inner, [outline.at(-6)[0] - WALL, FLOOR], [0.3, FLOOR], [0, FLOOR - 0.05]];
  const bottleGlass = new THREE.Mesh(new THREE.LatheGeometry(toV2(glassProfile), 128), glassMat);
  // The thick base: a solid glass puck that catches the syrup colour from above.
  const baseMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 2, depthWrite: false });
  const glassBase = new THREE.Mesh(new THREE.LatheGeometry(toV2([[0, 0.01], [outline[1][0] - 0.02, 0.01], [outline[2][0] - 0.02, 0.03], [outline[3][0] - 0.02, FLOOR - 0.02], [0.3, FLOOR - 0.02], [0, FLOOR - 0.06]]), 96), baseMat);
  glassBase.renderOrder = 1;
  bottleGlass.renderOrder = 2;
  bottleGlass.castShadow = true;

  const inset = 0.06;
  const liquidPts = [[0, FLOOR - 0.04], [0.3, FLOOR + 0.01], [outline[3][0] - inset, FLOOR + 0.03], ...outline.filter(([, y]) => y > FLOOR + 0.02 && y < LIQUID_MAX + 0.05).map(([x, y]) => [x - inset, y])];
  const bottlePlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.5);
  const syrupMat = new THREE.MeshPhysicalMaterial({ color: 0xff5a36, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: 0.9, sheen: 0.4, sheenRoughness: 0.5, clippingPlanes: [bottlePlane], side: THREE.DoubleSide });
  const syrup = new THREE.Mesh(new THREE.LatheGeometry(toV2(liquidPts), 96), syrupMat);
  syrup.castShadow = true;
  const syrupTopMat = new THREE.MeshPhysicalMaterial({ color: 0xff5a36, roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide });
  const syrupTop = liquidSurface(syrupTopMat);

  const cream = new THREE.Color(0xf6efe4);
  // Black screw cap with grip ribs, as on the real bottle.
  const capMat = new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, roughness: 0.42, clearcoat: 0.3 });
  const capGeo = new THREE.LatheGeometry(toV2([[0, 0], [0.352, 0], [0.362, 0.03], [0.362, 0.42], [0.34, 0.47], [0.29, 0.5], [0.15, 0.525], [0, 0.53]]), 96);
  {
    const p = capGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), rr = Math.hypot(x, z);
      if (rr > 0.355 && p.getY(i) > 0.03 && p.getY(i) < 0.42) { const k = 1 + Math.cos(a * 36) * 0.012; p.setX(i, x * k); p.setZ(i, z * k); }
    }
    capGeo.computeVertexNormals();
  }
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = NECK_TOP - 0.03;
  cap.castShadow = true;
  // Coloured tamper strip running down the neck.
  const stripMat = new THREE.MeshStandardMaterial({ color: 0xd81b45, roughness: 0.5 });
  const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.322, 0.322, 0.7, 24, 1, true, -0.1, 0.2), stripMat);
  strip.position.y = (BASE - 215) * PX; // tamper strip from the cap down the neck

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 720; labelCanvas.height = 1280;
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.55, transparent: true, alphaTest: 0.4 });
  const LABEL_ARC = Math.asin(106 / 129); // label half-width on the photo / body radius
  // Printed labels, unwrapped from the product photo. The canvas label is the fallback until they load.
  const photoLabels = {};
  const texLoader = new THREE.TextureLoader();
  const useLabel = (src) => {
    if (!src) return;
    const apply = (t) => { if (labelMat.userData.src === src) { labelMat.map = t; labelMat.needsUpdate = true; if (!running) frame(performance.now()); } };
    labelMat.userData.src = src;
    if (photoLabels[src]) return apply(photoLabels[src]);
    texLoader.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); photoLabels[src] = t; apply(t); });
  };
  const bottleLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.645, 0.645, (1116 - 334) * PX, 128, 1, true, -LABEL_ARC, LABEL_ARC * 2), labelMat);
  bottleLabel.position.y = (BASE - (334 + 1116) / 2) * PX;
  // Label artwork, after the printed Liquido labels: vertical condensed flavor name,
  // three claim badges, the monogram and a chevron band.
  const logo = new Image();
  logo.src = 'img/logo-mark.png';
  const tinted = (img, color, w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    return c;
  };
  let labelSpec = { title: 'RASPBERRY SYRUP', badges: ['REAL\nFRUIT', 'NO ARTIFICIAL\nCOLORS', 'MIXES\nEASILY'], color: '#c8143f' };
  const drawLabel = (spec = labelSpec) => {
    labelSpec = spec;
    const W = 720, H = 1280, c = labelCanvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#fbfaf7'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.035)';
    for (let x = 0; x < W; x += 8) c.fillRect(x, 0, 2, H);
    // Frame with clipped top corners.
    c.strokeStyle = spec.color; c.lineWidth = 6;
    c.beginPath(); c.moveTo(60, 40); c.lineTo(W - 60, 40); c.lineTo(W - 30, 70); c.lineTo(W - 30, 1060);
    c.moveTo(30, 1060); c.lineTo(30, 70); c.lineTo(60, 40); c.stroke();
    // Flavor name, vertical, reading bottom to top.
    c.save();
    c.translate(250, 720); c.rotate(-Math.PI / 2);
    c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let size = 170;
    do { c.font = `700 ${size}px Oswald, "Arial Narrow", sans-serif`; size -= 4; } while (c.measureText(spec.title).width > 600 && size > 60);
    c.fillText(spec.title, 30, 0);
    c.restore();
    c.fillStyle = spec.color; c.fillRect(398, 130, 4, 560);
    // Badges.
    spec.badges.forEach((t, i) => {
      const cy = 210 + i * 200;
      c.fillStyle = spec.color; c.beginPath(); c.arc(530, cy, 84, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '600 28px Oswald, sans-serif';
      const lines = t.split('\n');
      lines.forEach((ln, j) => c.fillText(ln, 530, cy + 10 + (j - (lines.length - 1) / 2) * 32));
    });
    // Monogram + wordmark.
    if (logo.complete && logo.naturalWidth) c.drawImage(tinted(logo, spec.color, 150, 234), W / 2 - 75, 760);
    c.fillStyle = spec.color; c.textAlign = 'center'; c.font = '500 46px Figtree, sans-serif';
    c.letterSpacing = '14px'; c.fillText('LIQUIDO', W / 2 + 7, 1048); c.letterSpacing = '0px';
    // Chevron band.
    c.fillStyle = spec.color;
    c.beginPath(); c.moveTo(30, 1110); c.lineTo(W / 2, 1075); c.lineTo(W - 30, 1110); c.lineTo(W - 30, H); c.lineTo(30, H); c.fill();
    c.fillStyle = '#fff'; c.font = '600 40px Figtree, sans-serif'; c.letterSpacing = '3px';
    c.fillText('CRAFTED IN THE', W / 2, 1160); c.fillText('PHILIPPINES', W / 2, 1206); c.fillText('100 CL', W / 2, 1254);
    c.letterSpacing = '0px';
    labelTex.needsUpdate = true;
  };
  logo.onload = () => drawLabel();

  const BUBBLES = 18;
  const bubbleMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.1 }), BUBBLES);
  const bubbles = Array.from({ length: BUBBLES }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() * 0.6, y: Math.random() * 2, v: 0.004 + Math.random() * 0.01, s: 0.015 + Math.random() * 0.03 }));
  const dummy = new THREE.Object3D();

  bottle.add(glassBase, syrup, syrupTop.mesh, bubbleMesh, bottleLabel, bottleGlass, strip, cap);

  // ---------------- Powder pouch (1 kg stand-up pouch) ----------------
  // A box whose vertices are pinched into a pouch: a round gusset at the bottom, flattening
  // to a heat-sealed strip at the top, with the side seams squeezed thin.
  const pouch = new THREE.Group();
  pouch.name = 'powderPouch';
  pouch.visible = false;
  productPivot.add(pouch);
  const P_W = 3.0, P_H = 4.7, P_D = 1.55, SEAL = 0.035;
  const pouchGeo = new THREE.BoxGeometry(P_W, P_H, P_D, 48, 72, 8);
  pouchGeo.translate(0, P_H / 2, 0);
  {
    const pos = pouchGeo.attributes.position;
    const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const u = x / (P_W / 2), v = y / P_H;
      const body = 1 - smooth(0.42, 0.9, v);             // full at the gusset, flat at the seal
      const side = Math.sqrt(Math.max(0, 1 - u ** 6));    // pillow toward the side seams
      const crinkle = Math.sin(v * 23 + u * 4) * Math.cos(u * 9) * 0.01 * body;
      const half = Math.max(SEAL, (P_D / 2) * body * side) + crinkle;
      pos.setZ(i, Math.sign(z || 1) * half);
      // The filled body pulls the side seams in a little.
      pos.setX(i, x * (1 - 0.05 * body * (1 - Math.abs(v - 0.3))));
    }
    pouchGeo.computeVertexNormals();
  }
  const pouchCanvas = document.createElement('canvas');
  pouchCanvas.width = 900; pouchCanvas.height = 1410;
  const pouchTex = new THREE.CanvasTexture(pouchCanvas);
  pouchTex.colorSpace = THREE.SRGBColorSpace;
  pouchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const pouchFace = new THREE.MeshPhysicalMaterial({ map: pouchTex, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.25, envMapIntensity: 0.8 });
  const pouchSide = new THREE.MeshPhysicalMaterial({ color: 0xc8143f, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.25 });
  const pouchMesh = new THREE.Mesh(pouchGeo, [pouchSide, pouchSide, pouchSide, pouchSide, pouchFace, pouchFace]);
  pouchMesh.castShadow = true;
  pouch.add(pouchMesh);

  // Pouch artwork in the same system as the bottle label: flavor color all over, a white
  // label panel with the monogram, the condensed flavor name and the chevron band.
  let pouchSpec = { name: 'Raspberry', color: '#c8143f' };
  let pouchColor = cssColor(pouchSpec.color);
  const drawPouch = (spec = pouchSpec) => {
    pouchSpec = spec;
    pouchColor = cssColor(spec.color);
    const W = pouchCanvas.width, H = pouchCanvas.height, c = pouchCanvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = spec.color; c.fillRect(0, 0, W, H);
    const sheen = c.createLinearGradient(0, 0, W, 0);
    sheen.addColorStop(0, 'rgba(0,0,0,.18)'); sheen.addColorStop(0.35, 'rgba(255,255,255,.08)'); sheen.addColorStop(1, 'rgba(0,0,0,.2)');
    c.fillStyle = sheen; c.fillRect(0, 0, W, H);
    // Heat seal: fine ribs across the top, then the zip line.
    c.fillStyle = 'rgba(0,0,0,.14)';
    for (let y = 18; y < 110; y += 9) c.fillRect(0, y, W, 3);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 170, W, 5);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 176, W, 4);
    // Label panel.
    const px = 150, pw = W - 300, top = 270, bottom = 1240;
    c.fillStyle = '#fbfaf7';
    c.beginPath(); c.moveTo(px + 30, top); c.lineTo(px + pw - 30, top); c.lineTo(px + pw, top + 30); c.lineTo(px + pw, bottom);
    c.lineTo(px + pw / 2, bottom + 50); c.lineTo(px, bottom); c.lineTo(px, top + 30); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.03)';
    for (let x = px; x < px + pw; x += 8) c.fillRect(x, top, 2, bottom - top);
    if (logo.complete && logo.naturalWidth) c.drawImage(tinted(logo, spec.color, 110, 172), W / 2 - 55, top + 50);
    c.textAlign = 'center'; c.fillStyle = spec.color;
    c.font = '600 44px Figtree, sans-serif'; c.letterSpacing = '14px'; c.fillText('LQDO', W / 2 + 7, top + 275); c.letterSpacing = '0px';
    c.fillStyle = '#111';
    let size = 150;
    const title = spec.name.toUpperCase();
    do { c.font = `700 ${size}px Oswald, "Arial Narrow", sans-serif`; size -= 4; } while (c.measureText(title).width > pw - 70 && size > 60);
    c.fillText(title, W / 2, top + 470);
    c.font = '600 56px Oswald, "Arial Narrow", sans-serif'; c.letterSpacing = '6px';
    c.fillText('DRINK POWDER', W / 2 + 3, top + 550); c.letterSpacing = '0px';
    c.fillStyle = spec.color; c.fillRect(W / 2 - 90, top + 600, 180, 5);
    // Chevron band with origin and net weight.
    c.beginPath(); c.moveTo(px, bottom - 210); c.lineTo(px + pw / 2, bottom - 250); c.lineTo(px + pw, bottom - 210);
    c.lineTo(px + pw, bottom); c.lineTo(px + pw / 2, bottom + 50); c.lineTo(px, bottom); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.font = '600 36px Figtree, sans-serif'; c.letterSpacing = '3px';
    c.fillText('CRAFTED IN THE', W / 2, bottom - 140); c.fillText('PHILIPPINES', W / 2, bottom - 95);
    c.font = '700 44px Figtree, sans-serif'; c.fillText('NET WT 1 KG', W / 2, bottom - 25);
    c.letterSpacing = '0px';
    pouchTex.needsUpdate = true;
  };
  const redrawPouch = () => drawPouch();
  logo.addEventListener('load', redrawPouch);
  document.fonts?.ready.then(redrawPouch);
  const packs = { bottle, pouch };
  const showPack = (p) => { for (const [k, g] of Object.entries(packs)) g.visible = k === p; };

  // ---------------- Reference: the drink in a tumbler ----------------
  const drinkPivot = new THREE.Group();
  drinkPivot.position.set(-0.95, 0, 0.55);
  set.add(drinkPivot);
  const cup = [[0, 0], [0.62, 0], [0.66, 0.03], [0.7, 0.12], [0.82, 1.85], [0.84, 1.9], [0.8, 1.9], [0.78, 1.86], [0.66, 0.2], [0.0, 0.2]];
  const cupGlass = new THREE.Mesh(new THREE.LatheGeometry(toV2(cup), 96), glassMat);
  cupGlass.renderOrder = 2;
  cupGlass.castShadow = true;
  const cupInner = radiusOn([[0.64, 0.2], [0.77, 1.86]]);
  const DRINK_TOP = 1.55;
  const drinkMat = new THREE.MeshPhysicalMaterial({ color: 0xf2b8a0, roughness: 0.3, clearcoat: 0.4, envMapIntensity: 0.6, transparent: true, opacity: 0.94 });
  const drink = new THREE.Mesh(new THREE.LatheGeometry(toV2([[0, 0.21], [0.635, 0.21], [cupInner(DRINK_TOP), DRINK_TOP], [0, DRINK_TOP]]), 96), drinkMat);
  drink.castShadow = true;
  // Syrup settling at the bottom, the reason the drink has colour.
  const settleMat = new THREE.MeshPhysicalMaterial({ color: 0xff5a36, roughness: 0.2, transparent: true, opacity: 0.85 });
  const settle = new THREE.Mesh(new THREE.LatheGeometry(toV2([[0, 0.215], [0.637, 0.215], [cupInner(0.55), 0.55], [0, 0.55]]), 96), settleMat);
  const drinkTopMat = new THREE.MeshPhysicalMaterial({ color: 0xf2b8a0, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide });
  const drinkTop = liquidSurface(drinkTopMat);
  drinkTop.mesh.position.y = DRINK_TOP;
  drinkTop.mesh.scale.setScalar(cupInner(DRINK_TOP));
  // Ice: rounded cubes floating at the top.
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false });
  const iceGeo = new THREE.BoxGeometry(0.34, 0.3, 0.34, 3, 3, 3);
  {
    const p = iceGeo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.normalize().multiplyScalar(0.17).lerp(new THREE.Vector3().fromBufferAttribute(p, i), 0.55); p.setXYZ(i, v.x, v.y, v.z); }
    iceGeo.computeVertexNormals();
  }
  const ice = [[-0.25, 0.1, 0.2, 0.4], [0.28, -0.05, -0.15, 1.1], [0.05, 0.05, -0.35, 2.3], [-0.1, 0.2, 0.0, 0.7]].map(([x, dy, z, r]) => {
    const m = new THREE.Mesh(iceGeo, iceMat);
    m.position.set(x, DRINK_TOP + dy, z);
    m.rotation.set(r, r * 0.7, r * 0.3);
    m.userData.base = m.position.y;
    m.renderOrder = 3;
    return m;
  });
  drinkPivot.add(drink, settle, drinkTop.mesh, ...ice, cupGlass);

  // ---------------- Evening mode ----------------
  // On a dark ground the tinted shadow has to be deeper to read, the room light drops,
  // and the rims carry more of the shape: a bar-counter look.
  let evening = false;
  const setEvening = (on) => {
    evening = on;
    floorMat.opacity = on ? 0.55 : 0.2;
    scene.environmentIntensity = on ? 0.38 : 0.55;
    key.intensity = on ? 2.6 : 3.1;
    rimL.intensity = on ? 3.2 : 2.2;
    rimR.intensity = on ? 2.6 : 1.8;
    bounce.intensity = on ? 0.15 : 0.35;
  };
  setEvening(document.documentElement.dataset.theme === 'evening');
  addEventListener('lqdo:theme', (e) => { setEvening(!!e.detail.evening); if (!running) frame(performance.now()); });

  // ---------------- State ----------------
  const state = {
    pack: host.dataset.pack || 'bottle', packTarget: host.dataset.pack || 'bottle', swap: 1,
    fill: 0.99, fillTarget: 0.99,
    color: cssColor('#da1221'), colorTarget: null,
    drink: cssColor('#f08aa0'), drinkTarget: null,
    slosh: 0, sloshV: 0,
  };
  state.colorTarget = state.color.clone();
  state.drinkTarget = state.drink.clone();
  drawLabel();
  useLabel('img/label-raspberry.webp');
  showPack(state.pack);
  drawPouch();

  addEventListener('lqdo:flavor', (e) => {
    const { color, drink: drinkColor, fill: f, label, pack = 'bottle', name, field } = e.detail;
    state.colorTarget = cssColor(color);
    state.drinkTarget = cssColor(drinkColor);
    state.fillTarget = THREE.MathUtils.clamp(f, 0.2, 0.97);
    state.sloshV += 0.09;
    if (pack !== state.packTarget) { state.packTarget = pack; state.swap = reduce ? 1 : -1; }
    if (reduce) { state.pack = pack; showPack(pack); }
    if (name) drawPouch({ name, color: field || color });
    if (label) drawLabel(label);
    useLabel(e.detail.labelImg);
    if (!running) frame(performance.now()); // reduced motion: draw the new still
  });

  // ---------------- Drag turns the product; the glass stays still ----------------
  // velY is in rad/s so the spin feels the same at any frame rate.
  let rotY = -0.15, velY = 0, dragging = false, lastX = 0, lastT = 0, lastMove = 0;
  const MAX_SPIN = 28;
  const wake = () => { if (!running) frame(performance.now()); };
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastT = e.timeStamp; velY = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dt = Math.max(1, e.timeStamp - lastT) / 1000;
    lastX = e.clientX; lastT = e.timeStamp; lastMove = performance.now();
    const turn = dx * 0.012;
    rotY += turn;
    // Smooth the release speed so one jittery event cannot fling it.
    velY = THREE.MathUtils.clamp(velY * 0.6 + (turn / dt) * 0.4, -MAX_SPIN, MAX_SPIN);
    state.sloshV += dx * 0.0006;
    wake();
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false; canvas.style.cursor = '';
    if (e.timeStamp - lastT > 80) velY = 0; // held still before letting go: no flick
    lastMove = performance.now();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  // Double-click or Enter gives it a full spin; arrow keys nudge it.
  const flick = (dir = 1) => { velY = dir * 16; lastMove = performance.now(); state.sloshV += dir * 0.02; wake(); };
  canvas.addEventListener('dblclick', () => flick(1));
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D LQDO bottle beside a drink made with it. Drag, double-click or use the arrow keys to spin the bottle.');
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); flick(e.key === 'ArrowRight' ? 0.5 : -0.5); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flick(1); }
  });

  // ---------------- Layout: frame the pair for the space it has ----------------
  const target = new THREE.Vector3();
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit a 5.2 x 4.2 world box (the pair plus floor margin) inside the view.
    // Portrait screens frame tighter: the product fills the height and the glass may sit
    // partly out of frame, instead of both shrinking to fit the narrow width.
    const narrow = camera.aspect < 0.95;
    const fitW = WIDE ? (narrow ? 5.6 : 7) : (narrow ? 3.9 : 5.4);
    const cx = narrow ? (WIDE ? 0.55 : 0.05) : 0;
    const fitH = Math.max(narrow ? 6.6 : 6.9, fitW / camera.aspect);
    const dist = fitH / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(cx, 2.95 + dist * 0.1, dist);
    target.set(cx, 2.95, 0);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    if (!running) frame(performance.now());
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // ---------------- Loop: only while on screen ----------------
  let visible = true, running = false, raf = 0, prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    const t = now / 1000;
    const k = reduce ? 1 : Math.min(1, dt * 4);

    state.fill += (state.fillTarget - state.fill) * (reduce ? 1 : Math.min(1, dt * 3));
    state.color.lerp(state.colorTarget, k);
    state.drink.lerp(state.drinkTarget, k);
    syrupMat.color.copy(state.color).multiplyScalar(0.78);
    baseMat.color.copy(state.color).lerp(new THREE.Color(1, 1, 1), 0.55);
    syrupMat.emissive.copy(state.color).multiplyScalar(0.12); // light passing through the syrup
    syrupMat.sheenColor.copy(state.color).offsetHSL(0, 0, 0.15);
    floorMat.color.copy(state.color).multiplyScalar(evening ? 0.06 : 0.25);
    stripMat.color.copy(state.color);
    syrupTopMat.color.copy(state.color).offsetHSL(0, 0, 0.04);
    pouchSide.color.copy(pouchColor).multiplyScalar(0.9);
    settleMat.color.copy(state.color);
    drinkMat.color.copy(state.drink);
    drinkTopMat.color.copy(state.drink).offsetHSL(0, 0, 0.03);

    state.sloshV += -state.slosh * 18 * dt;
    state.sloshV *= Math.pow(0.12, dt);
    state.slosh += state.sloshV * dt * 10;

    // Pack swap: -1..0 squashes the old pack into the floor, 0..1 springs the new one up.
    if (state.swap < 1) {
      state.swap = Math.min(1, state.swap + dt * 3.2);
      if (state.swap >= 0 && state.pack !== state.packTarget) {
        state.pack = state.packTarget;
        showPack(state.pack);
      }
    }
    const s = state.swap;
    const sy = s < 0 ? Math.max(0.001, 1 - (1 + s) ** 2) : Math.max(0.001, (1 + Math.sin(s * Math.PI * 2.5) * (1 - s) * 0.18) * Math.min(1, s * 4));
    const sx = s < 0 ? 1 + (1 + s) * 0.25 : 1 - Math.sin(s * Math.PI * 2.5) * (1 - s) * 0.08;
    productPivot.scale.set(sx, sy, sx);

    if (!dragging) {
      velY *= Math.pow(0.3, dt); // long, glassy coast after a flick
      if (Math.abs(velY) < 0.02) velY = 0;
      rotY += velY * dt;
      state.sloshV += velY * dt * 0.0015;
      if (!reduce && now - lastMove > 1500) rotY += dt * 0.15;
    }
    productPivot.rotation.y = rotY;

    const levelY = FLOOR + state.fill * (LIQUID_MAX - FLOOR);
    bottlePlane.constant = levelY * sy;
    syrupTop.mesh.position.y = levelY;
    syrupTop.mesh.scale.setScalar(Math.max(0.05, radiusAt(levelY) - inset));
    syrupTop.mesh.rotation.x = reduce ? 0 : state.slosh * 0.6;

    if (!reduce) {
      syrupTop.update(t);
      drinkTop.update(t * 0.6, 0.4);
      ice.forEach((m, i) => { m.position.y = m.userData.base + Math.sin(t * 1.3 + i * 1.7) * 0.02; });
      for (let i = 0; i < BUBBLES; i++) {
        const b = bubbles[i];
        b.y += b.v;
        if (b.y > levelY - 0.05) { b.y = 0.1; b.a = Math.random() * Math.PI * 2; b.r = Math.random() * 0.6; }
        dummy.position.set(Math.cos(b.a) * b.r + Math.sin(t * 3 + i) * 0.03, b.y, Math.sin(b.a) * b.r);
        dummy.scale.setScalar(b.s);
        dummy.updateMatrix();
        bubbleMesh.setMatrixAt(i, dummy.matrix);
      }
      bubbleMesh.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  function loop() {
    if (running || reduce) return;
    running = true;
    const step = (now) => {
      if (!visible || document.hidden) { running = false; return; }
      frame(now);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); });
  io.observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); running = false; host.classList.replace('is-3d', 'no-3d'); });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  resize();
  frame(performance.now());
  host.classList.remove('no-3d');
  host.classList.add('is-3d');
  loop();
}

if (host && canvas) init();
