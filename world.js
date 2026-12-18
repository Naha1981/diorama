import * as THREE from './vendor/three.module.min.js';

/* Diorama scene builder: turns a business into a small 3D world. */

const PALETTES = {
  grass: 0x9fbe7a,
  grassDark: 0x7fa25e,
  asphalt: 0xb3ada3,
  paving: 0xc9c2b6,
  path: 0xd9d2c4,
  wall: 0xf6f1e7,
  wall2: 0xefe6d6,
  roof: 0x9a5b45,
  roof2: 0x6d7b8d,
  wood: 0xb98b5f,
  trunk: 0x8a6a4c,
  leaf1: 0x6f9d5c,
  leaf2: 0x87b06a,
  water: 0x6fb6d6,
  glass: 0xcfe3ea,
  dark: 0x2b3038,
  white: 0xffffff,
  stone: 0xbdb6a8,
};

function hex(n) { return new THREE.Color(n); }

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.9,
    metalness: opts.metalness ?? 0.0,
    flatShading: !!opts.flat,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

function box(w, h, d, color, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || std(color, o));
  m.position.set(o.x || 0, (o.y || 0) + h / 2, o.z || 0);
  m.rotation.y = o.ry || 0;
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.receive !== false;
  return m;
}

function cyl(rt, rb, h, seg, color, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), o.mat || std(color, o));
  m.position.set(o.x || 0, (o.y || 0) + h / 2, o.z || 0);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function sphere(r, color, o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 16, o.segY || 12), o.mat || std(color, o));
  m.position.set(o.x || 0, o.y || 0, o.z || 0);
  m.castShadow = o.cast !== false;
  return m;
}

function plane(w, d, color, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), o.mat || std(color, o));
  m.rotation.x = -Math.PI / 2;
  m.position.set(o.x || 0, (o.y || 0) + 0.001, o.z || 0);
  m.receiveShadow = true;
  return m;
}

function gable(w, h, d, color, o = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.lineTo(-w / 2, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, o.mat || std(color, o));
  m.position.set(o.x || 0, o.y || 0, o.z || 0);
  m.rotation.y = o.ry || 0;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function tree(x, z, s = 1, sway = []) {
  const g = new THREE.Group();
  const trunk = cyl(0.16 * s, 0.22 * s, 1.5 * s, 7, PALETTES.trunk, { y: 0 });
  g.add(trunk);
  const leafMat = std(PALETTES.leaf1, { flat: true, roughness: 1 });
  const leafMat2 = std(PALETTES.leaf2, { flat: true, roughness: 1 });
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 * s, 0), leafMat);
  c1.position.y = 2.1 * s;
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 * s, 0), leafMat2);
  c2.position.set(0.5 * s, 1.75 * s, 0.35 * s);
  const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 * s, 0), leafMat2);
  c3.position.set(-0.55 * s, 1.9 * s, -0.3 * s);
  [c1, c2, c3].forEach((c) => { c.castShadow = true; g.add(c); });
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * Math.PI;
  sway.push(g);
  return g;
}

function car(x, z, ry, color) {
  const g = new THREE.Group();
  const body = box(3.0, 0.85, 1.5, color, { y: 0.42 });
  const cabin = box(1.6, 0.62, 1.36, 0xffffff, { y: 1.27, z: 0.02, mat: std(0xe8eef2, { roughness: 0.35 }) });
  g.add(body, cabin);
  const wheelMat = std(PALETTES.dark, { roughness: 0.8 });
  [[-0.95, 0.72], [0.95, 0.72], [-0.95, -0.72], [0.95, -0.72]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.38, wz);
    w.castShadow = true;
    g.add(w);
  });
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}

function nameTexture(text, bg, fg = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = 'rgba(255,255,255,0.16)';
  x.fillRect(0, c.height - 18, c.width, 18);
  x.fillStyle = fg;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let size = 132;
  const label = (text || 'Your business').slice(0, 34);
  x.font = `600 ${size}px Inter, "Helvetica Neue", Arial, sans-serif`;
  while (x.measureText(label).width > c.width - 90 && size > 40) {
    size -= 6;
    x.font = `600 ${size}px Inter, "Helvetica Neue", Arial, sans-serif`;
  }
  x.fillText(label, c.width / 2, c.height / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function signBoard(text, color, o = {}) {
  const g = new THREE.Group();
  const w = o.w || 5.2, h = o.h || 1.3;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.14),
    [std(0x2a2f36), std(0x2a2f36), std(0x2a2f36), std(0x2a2f36), std(0x2a2f36), std(0x2a2f36)]
  );
  board.castShadow = true;
  board.position.y = h / 2 + 0.9;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.97, h * 0.92),
    new THREE.MeshBasicMaterial({ map: nameTexture(text, color), toneMapped: false })
  );
  face.position.set(0, h / 2 + 0.9, 0.075);
  g.add(board, face);
  [-w / 2 + 0.4, w / 2 - 0.4].forEach((px) => {
    g.add(cyl(0.09, 0.09, 0.9, 8, 0x3a4048, { x: px, y: 0 }));
  });
  g.position.set(o.x || 0, 0, o.z || 0);
  g.rotation.y = o.ry || 0;
  return g;
}

function facadeSign(text, color, o = {}) {
  const w = o.w || 5.6, h = o.h || 1.15;
  const g = new THREE.Group();
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: nameTexture(text, color), toneMapped: false })
  );
  face.position.set(0, 0, 0.02);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.1), std(0x2a2f36));
  back.position.z = -0.04;
  back.castShadow = true;
  g.add(back, face);
  g.position.set(o.x || 0, o.y || 3.6, o.z || 0);
  return g;
}

function awning(w, color, o = {}) {
  const g = new THREE.Group();
  const mat = std(color, { roughness: 0.75 });
  const matW = std(0xf7f4ee, { roughness: 0.75 });
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w / stripes, 0.08, 1.1), i % 2 ? matW : mat);
    seg.position.set(-w / 2 + (w / stripes) * (i + 0.5), 0, 0.55);
    seg.rotation.x = -0.22;
    seg.castShadow = true;
    g.add(seg);
  }
  g.position.set(o.x || 0, o.y || 3.1, o.z || 0);
  return g;
}

function pool(x, z, w = 5, d = 3.2) {
  const g = new THREE.Group();
  g.add(plane(w + 0.7, d + 0.7, 0xe8e2d4, { y: 0.02 }));
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: PALETTES.water, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.92 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.06;
  g.add(water);
  g.position.set(x, 0, z);
  g.userData.water = water;
  return g;
}

/* ---------- world recipes ---------- */

function baseGround(kind) {
  const g = new THREE.Group();
  const top = kind === 'grass' ? PALETTES.grass : kind === 'asphalt' ? PALETTES.asphalt : PALETTES.paving;
  const side = kind === 'grass' ? PALETTES.grassDark : 0x9a948a;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 10.9, 1.1, 64), std(top, { roughness: 1 }));
  disc.position.y = -0.55;
  disc.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 10.5, 0.5, 64), std(side, { roughness: 1 }));
  rim.position.y = -1.25;
  rim.receiveShadow = true;
  g.add(disc, rim);
  return g;
}

function buildGuesthouse(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('grass'));
  // main building
  const main = new THREE.Group();
  main.add(box(9, 3.1, 6, PALETTES.wall, { z: -2 }));
  main.add(gable(9.6, 1.9, 6.6, PALETTES.roof, { y: 3.1, z: -2 }));
  // windows
  for (let i = -1; i <= 1; i++) {
    main.add(box(1.2, 1.2, 0.12, PALETTES.glass, { x: i * 2.6, y: 1.1, z: 1.02, mat: std(0x6f9db4, { roughness: 0.18, metalness: 0.45 }) }));
  }
  // door
  main.add(box(1.1, 2.1, 0.14, 0x6b4b38, { x: 0, y: 0, z: 1.03 }));
  // veranda posts + roof
  [-4.2, -1.4, 1.4, 4.2].forEach((x) => main.add(cyl(0.1, 0.1, 2.4, 8, PALETTES.wood, { x, y: 0, z: 1.9 })));
  main.add(box(9.2, 0.18, 2.6, PALETTES.roof2, { y: 2.45, z: 1.9 }));
  g.add(main);
  // second cottage
  const cot = new THREE.Group();
  cot.add(box(4.6, 2.5, 4, PALETTES.wall2, {}));
  cot.add(gable(5, 1.4, 4.4, PALETTES.roof, { y: 2.5 }));
  cot.add(box(0.9, 1.8, 0.12, 0x6b4b38, { z: 2.02 }));
  cot.position.set(-6.4, 0, 3.6);
  cot.rotation.y = 0.25;
  g.add(cot);
  // pool
  const p = pool(4.6, 5.4, 4.6, 3);
  g.add(p);
  // braai area
  const braai = new THREE.Group();
  braai.add(box(2.4, 0.9, 1.2, PALETTES.stone, {}));
  braai.add(box(2.0, 0.12, 0.9, 0x3a3a3a, { y: 0.92 }));
  braai.add(box(2.2, 0.5, 0.9, PALETTES.stone, { y: 1.05, x: 0.9 }));
  braai.position.set(-4.4, 0, 6.4);
  g.add(braai);
  // trees
  [[-9.6, -4.2, 1.15], [9.2, -5.4, 1.0], [-10.2, 4.6, 0.9], [10.4, 3.2, 1.1], [0.6, -7.6, 0.85]].forEach(([x, z, s]) => g.add(tree(x, z, s, acc.sway)));
  // path
  g.add(plane(2.2, 4.2, PALETTES.path, { z: 3.9, y: 0.01 }));
  g.add(signBoard(w.name, w.color, { x: 7.6, z: 6.2, ry: -0.5 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(-6.4, 3.9, 4.2), i: 0 },
    { p: new THREE.Vector3(4.6, 1.9, 5.4), i: 1 },
    { p: new THREE.Vector3(-3.6, 2.1, 6.6), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.4, 1);
  return g;
}

function buildSalon(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('paving'));
  const shop = new THREE.Group();
  shop.add(box(9.4, 3.4, 6, PALETTES.wall, {}));
  shop.add(box(9.6, 0.4, 6.2, w.color, { y: 3.4 }));
  shop.add(box(9.1, 0.12, 5.7, 0xeae3d5, { y: 3.8 }));
  // glass front
  shop.add(box(6.2, 2.2, 0.14, 0xbfd9e2, { y: 0.9, z: 3.02, mat: std(0x7fa8bd, { roughness: 0.15, metalness: 0.4 }) }));
  shop.add(box(1.1, 2.3, 0.16, 0x3c434b, { x: 3.6, y: 0, z: 3.02 }));
  g.add(shop);
  g.add(awning(7.2, w.color, { y: 3.15, z: 3.3 }));
  g.add(facadeSign(w.name, w.color, { y: 3.95, z: 3.06, w: 6.2, h: 0.9 }));
  // chairs inside silhouette
  [-1.8, 0, 1.8].forEach((x) => {
    const chair = new THREE.Group();
    chair.add(box(0.75, 0.12, 0.75, 0x2f343b, { y: 0.9 }));
    chair.add(cyl(0.07, 0.07, 0.9, 8, 0x9aa1a8, { y: 0 }));
    chair.add(box(0.6, 0.9, 0.1, 0x2f343b, { y: 1.0, z: -0.32 }));
    chair.position.set(x, 0, 1.5);
    g.add(chair);
  });
  // plants
  [[-4.4, 4.3], [4.4, 4.3]].forEach(([x, z]) => {
    const pot = cyl(0.34, 0.28, 0.6, 10, 0xd8cfc0, { x, z });
    const bush = sphere(0.6, PALETTES.leaf2, { x, y: 1.0, z, seg: 10, cast: true });
    g.add(pot, bush);
  });
  g.add(tree(-8.8, 5.6, 0.95, acc.sway));
  g.add(tree(9.4, -4.4, 0.85, acc.sway));
  g.add(signBoard(w.name, w.color, { x: -8.4, z: -2.2, ry: 0.9 }));
  g.add(plane(9, 5, PALETTES.path, { z: 6.2, y: 0.01 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(-1.8, 2.2, 2.4), i: 0 },
    { p: new THREE.Vector3(3.6, 2.9, 3.4), i: 1 },
    { p: new THREE.Vector3(0, 4.1, 3.6), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.6, 2);
  return g;
}

function buildRestaurant(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('paving'));
  const shop = new THREE.Group();
  shop.add(box(10, 3.2, 5.4, PALETTES.wall2, {}));
  shop.add(box(10.2, 0.28, 5.6, 0xd8d0c0, { y: 3.2 }));
  shop.add(box(10.4, 0.34, 0.16, w.color, { y: 3.35, z: 2.75 }));
  shop.add(box(10.4, 0.34, 0.16, w.color, { y: 3.35, z: -2.75 }));
  shop.add(box(5.4, 2.0, 0.14, 0xbfd9e2, { y: 0.9, z: 2.72, mat: std(0x7fa8bd, { roughness: 0.2, metalness: 0.4 }) }));
  shop.add(box(1.0, 2.2, 0.16, 0x3c434b, { x: -3.9, y: 0, z: 2.72 }));
  g.add(shop);
  g.add(awning(7.6, w.color, { y: 3.0, z: 3.0 }));
  g.add(facadeSign(w.name, w.color, { y: 3.55, z: 2.82, w: 6.4, h: 0.95 }));
  // tables with umbrellas
  const spots = [[-3.2, 5.2], [0, 5.6], [3.2, 5.2]];
  spots.forEach(([x, z], idx) => {
    const t = new THREE.Group();
    t.add(cyl(0.75, 0.75, 0.1, 16, 0xf2ece0, { y: 0.72 }));
    t.add(cyl(0.08, 0.08, 0.72, 8, 0x6b6b6b, { y: 0 }));
    if (idx !== 1) {
      t.add(cyl(0.06, 0.06, 2.4, 8, 0x8a8a8a, { y: 0.8 }));
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 8), std(w.color, { flat: true, roughness: 0.8 }));
      um.position.y = 3.05;
      um.castShadow = true;
      t.add(um);
    }
    t.position.set(x, 0, z);
    g.add(t);
  });
  // string lights
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false });
  for (let i = -4; i <= 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), lightMat);
    b.position.set(i * 0.95, 2.75 - Math.abs(i) * 0.05, 3.6);
    g.add(b);
  }
  g.add(tree(-9.4, 6.2, 1.0, acc.sway));
  g.add(tree(9.6, -3.8, 0.9, acc.sway));
  g.add(signBoard(w.name, w.color, { x: 8.2, z: 5.6, ry: -0.7 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(2.9, 2.4, 3.4), i: 0 },
    { p: new THREE.Vector3(0.4, 1.9, 5.6), i: 1 },
    { p: new THREE.Vector3(-3.9, 2.9, 3.4), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.5, 3);
  return g;
}

function buildGym(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('asphalt'));
  const hall = new THREE.Group();
  hall.add(box(12, 4.4, 7, 0xdfd9cf, {}));
  hall.add(box(12.4, 0.42, 7.4, w.color, { y: 4.4 }));
  hall.add(box(11.9, 0.12, 6.9, 0xe6e0d3, { y: 4.82 }));
  // window band
  hall.add(box(11, 1.1, 0.14, 0x9fc4d4, { y: 2.5, z: 3.52, mat: std(0x9fc4d4, { roughness: 0.15, metalness: 0.4 }) }));
  hall.add(box(2.4, 2.4, 0.16, 0x3c434b, { y: 0, z: 3.52 }));
  g.add(hall);
  g.add(facadeSign(w.name, w.color, { y: 4.0, z: 3.56, w: 7.2, h: 0.9 }));
  // equipment
  const rack = (x, z) => {
    const r = new THREE.Group();
    r.add(box(0.18, 2.2, 0.18, 0x3a4048, { x: -0.55 }));
    r.add(box(0.18, 2.2, 0.18, 0x3a4048, { x: 0.55 }));
    r.add(box(1.5, 0.14, 0.16, 0x3a4048, { y: 1.9 }));
    r.add(box(0.9, 0.12, 0.12, 0xb9bcc0, { y: 1.1 }));
    r.position.set(x, 0, z);
    return r;
  };
  g.add(rack(-2.6, 5.2), rack(0, 5.4), rack(2.6, 5.2));
  // treadmill
  const tread = (x, z) => {
    const t = new THREE.Group();
    t.add(box(1.9, 0.22, 0.8, 0x2f343b, { y: 0.12 }));
    t.add(box(0.16, 1.1, 0.8, 0x2f343b, { x: -0.9, y: 0.2 }));
    t.add(box(1.6, 0.06, 0.6, 0x54595f, { y: 0.26 }));
    t.position.set(x, 0, z);
    return t;
  };
  g.add(tread(5.2, 5.0), tread(5.2, 6.2));
  g.add(tree(-9.8, 5.4, 0.9, acc.sway));
  g.add(signBoard(w.name, w.color, { x: 0, z: 8.4, ry: 0 }));
  g.add(plane(12, 4, PALETTES.path, { z: 7.4, y: 0.01 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(0, 1.8, 4.2), i: 0 },
    { p: new THREE.Vector3(-1.3, 3.0, 5.3), i: 1 },
    { p: new THREE.Vector3(5.2, 2.0, 5.6), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 2, 3);
  return g;
}

function buildCarwash(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('asphalt'));
  // bays
  const bay = new THREE.Group();
  [-3.4, 0, 3.4].forEach((x) => {
    [-1.9, 1.9].forEach((z) => bay.add(cyl(0.12, 0.12, 3.0, 8, 0x8d9298, { x: x - 1.9, y: 0, z })));
    bay.add(box(4.0, 0.16, 4.2, w.color, { x: x, y: 3.0 }));
  });
  g.add(bay);
  g.add(car(-3.4, 0.2, 0, 0xdfe3e6));
  g.add(car(0.4, -0.2, 0.05, 0xc94f4f));
  // water tanks
  g.add(cyl(0.9, 0.9, 2.4, 14, 0xdfe7ec, { x: 7.6, z: -3.2 }));
  g.add(cyl(0.9, 0.9, 2.4, 14, 0xdfe7ec, { x: 9.4, z: -3.2 }));
  // office
  g.add(box(3.4, 2.4, 3, PALETTES.wall, { x: -7.6, z: -3.4 }));
  g.add(gable(3.8, 1.0, 3.4, PALETTES.roof2, { x: -7.6, z: -3.4, y: 2.4 }));
  g.add(tree(-9.6, 5.8, 0.85, acc.sway));
  g.add(signBoard(w.name, w.color, { x: 7.2, z: 5.4, ry: -0.7 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(-3.4, 3.6, 0), i: 0 },
    { p: new THREE.Vector3(0.4, 1.6, 0), i: 1 },
    { p: new THREE.Vector3(8.5, 3.2, -3.2), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.4, 0);
  return g;
}

function buildTour(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('grass'));
  // hills
  const hill = (x, z, r, h, c) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), std(c, { flat: true, roughness: 1 }));
    m.position.set(x, h / 2 - 0.2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  g.add(hill(-7.5, -6.5, 4.4, 5.2, 0x8aa06a));
  g.add(hill(-1.5, -8.4, 3.4, 3.6, 0x9bb07a));
  g.add(hill(6.5, -7.2, 3.8, 4.4, 0x83996a));
  // road
  const road = plane(3.2, 16, 0x8f8b84, { x: 2.2, z: 2.6, y: 0.02 });
  road.rotation.z = 0.18;
  g.add(road);
  // 4x4
  const truck = new THREE.Group();
  truck.add(box(3.6, 1.0, 1.7, 0xf0e9db, { y: 0.55 }));
  truck.add(box(1.9, 0.9, 1.6, 0xf0e9db, { y: 1.5, x: -0.4, mat: std(0xf0e9db, { roughness: 0.5 }) }));
  truck.add(box(1.2, 0.5, 1.5, 0x3c434b, { y: 1.9, x: 0.9 }));
  truck.position.set(2.4, 0, 1.4);
  truck.rotation.y = 0.25;
  g.add(truck);
  // deck
  const deck = new THREE.Group();
  deck.add(box(4.2, 0.24, 3.2, PALETTES.wood, { y: 1.0 }));
  [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]].forEach(([x, z]) => deck.add(cyl(0.1, 0.1, 1.0, 8, PALETTES.trunk, { x, y: 0, z })));
  deck.add(box(4.2, 0.1, 0.12, 0x9a8a72, { y: 1.9, z: 1.5 }));
  deck.position.set(-5.2, 0, 4.4);
  g.add(deck);
  [[-9.8, 1.2, 1.0], [8.8, 3.6, 1.1], [-3.4, 7.8, 0.8], [9.4, -2.2, 0.9]].forEach(([x, z, s]) => g.add(tree(x, z, s, acc.sway)));
  g.add(signBoard(w.name, w.color, { x: 5.6, z: 6.6, ry: -0.6 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(-7.5, 5.4, -6.5), i: 0 },
    { p: new THREE.Vector3(2.4, 2.6, 1.4), i: 1 },
    { p: new THREE.Vector3(-5.2, 2.6, 4.4), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.6, 1);
  return g;
}

function buildVenue(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('grass'));
  const hall = new THREE.Group();
  hall.add(box(10, 4.2, 7, PALETTES.wall, {}));
  hall.add(gable(10.8, 2.4, 7.6, PALETTES.roof, { y: 4.2 }));
  hall.add(box(2.6, 2.8, 0.2, 0x6b4b38, { y: 0, z: 3.52 }));
  hall.add(cyl(1.3, 1.3, 0.2, 20, 0xf0e6d2, { y: 2.9, z: 3.55 }));
  g.add(hall);
  // marquee tent
  const tent = new THREE.Group();
  tent.add(box(5, 0.12, 5, 0xf7f3ea, { y: 2.6 }));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.4, 4), std(w.color, { flat: true, roughness: 0.8 }));
  roof.position.y = 3.3;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  tent.add(roof);
  [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([x, z]) => tent.add(cyl(0.08, 0.08, 2.6, 8, 0xe3ddd0, { x, y: 0, z })));
  tent.position.set(-5.4, 0, 5.2);
  g.add(tent);
  g.add(car(5.6, 5.6, -0.4, 0x9aa6b2));
  g.add(car(8.2, 4.4, -0.4, 0x2f343b));
  [[-9.8, -3.2, 1.05], [9.6, -4.6, 0.95], [0.4, -7.8, 0.9]].forEach(([x, z, s]) => g.add(tree(x, z, s, acc.sway)));
  g.add(signBoard(w.name, w.color, { x: 0, z: 8.6, ry: 0 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(0, 4.6, 3.6), i: 0 },
    { p: new THREE.Vector3(-5.4, 3.8, 5.2), i: 1 },
    { p: new THREE.Vector3(6.9, 1.6, 5.0), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 2, 3);
  return g;
}

function buildShop(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('paving'));
  const kiosk = new THREE.Group();
  kiosk.add(box(6.4, 3.0, 4.6, PALETTES.wall, {}));
  kiosk.add(box(6.8, 0.32, 5.0, w.color, { y: 3.0 }));
  kiosk.add(box(6.4, 0.1, 4.6, 0xeae3d5, { y: 3.32 }));
  kiosk.add(box(4.2, 1.1, 0.14, 0xbfd9e2, { y: 1.3, z: 2.32, mat: std(0x7fa8bd, { roughness: 0.2, metalness: 0.4 }) }));
  kiosk.add(box(4.4, 0.16, 0.7, PALETTES.wood, { y: 1.05, z: 2.55 }));
  g.add(kiosk);
  g.add(awning(5.4, w.color, { y: 2.8, z: 2.5 }));
  g.add(facadeSign(w.name, w.color, { y: 3.6, z: 2.38, w: 5.2, h: 0.85 }));
  // crates and produce
  const crate = (x, z, c) => {
    const cr = new THREE.Group();
    cr.add(box(0.9, 0.45, 0.9, PALETTES.wood, {}));
    const pile = sphere(0.42, c, { y: 0.6, seg: 8 });
    cr.add(pile);
    cr.position.set(x, 0, z);
    return cr;
  };
  g.add(crate(4.6, 3.6, 0xd06a3f), crate(4.9, 4.7, 0x8fae4f), crate(-4.6, 3.9, 0xd9b24a));
  g.add(tree(-9.2, 5.2, 0.9, acc.sway));
  g.add(signBoard(w.name, w.color, { x: 7.4, z: -1.6, ry: 1.1 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(0, 3.6, 2.4), i: 0 },
    { p: new THREE.Vector3(0, 1.9, 2.6), i: 1 },
    { p: new THREE.Vector3(4.7, 1.2, 4.2), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.6, 2);
  return g;
}

function buildTrade(w, acc) {
  const g = new THREE.Group();
  g.add(baseGround('paving'));
  const shop = new THREE.Group();
  shop.add(box(8.6, 3.6, 6.2, 0xded7c9, {}));
  shop.add(box(9.0, 0.42, 6.6, w.color, { y: 3.6 }));
  shop.add(box(8.6, 0.12, 6.2, 0xe6e0d3, { y: 4.02 }));
  // roller door
  shop.add(box(3.6, 2.6, 0.16, 0x9aa0a6, { x: -1.6, y: 0, z: 3.16, mat: std(0xa8aeb4, { roughness: 0.55, metalness: 0.25 }) }));
  for (let i = 0; i < 6; i++) shop.add(box(3.4, 0.05, 0.05, 0x8a9096, { x: -1.6, y: 0.35 + i * 0.42, z: 3.26 }));
  // door + window
  shop.add(box(1.0, 2.2, 0.16, 0x3c434b, { x: 2.6, y: 0, z: 3.16 }));
  shop.add(box(1.8, 1.1, 0.14, 0xbfd9e2, { x: 1.1, y: 1.5, z: 3.16, mat: std(0x7fa8bd, { roughness: 0.2, metalness: 0.4 }) }));
  g.add(shop);
  g.add(facadeSign(w.name, w.color, { y: 4.05, z: 3.2, w: 5.4, h: 0.85 }));
  // workbench outside
  const bench = new THREE.Group();
  bench.add(box(3.0, 0.14, 0.9, PALETTES.wood, { y: 0.9 }));
  [[-1.3, 0], [1.3, 0]].forEach(([x]) => {
    bench.add(box(0.12, 0.9, 0.12, 0x5c5348, { x, z: -0.3 }));
    bench.add(box(0.12, 0.9, 0.12, 0x5c5348, { x, z: 0.3 }));
  });
  bench.add(box(0.6, 0.3, 0.4, 0x3a4048, { x: 0.7, y: 1.04 }));
  bench.position.set(5.8, 0, 1.6);
  bench.rotation.y = -0.5;
  g.add(bench);
  // pipe stack
  const pipes = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 10), std(0xd8d2c6, { roughness: 0.5 }));
    p.rotation.z = Math.PI / 2;
    p.position.set(0, 0.18 + i * 0.3, 0);
    p.castShadow = true;
    pipes.add(p);
  }
  pipes.position.set(5.2, 0, 4.6);
  g.add(pipes);
  // van
  const van = new THREE.Group();
  van.add(box(3.5, 1.7, 1.9, 0xf4f1e9, { x: 0.45, y: 0.55 }));
  van.add(box(1.5, 1.1, 1.86, 0xf4f1e9, { x: -1.85, y: 0.55, mat: std(0xf4f1e9, { roughness: 0.4 }) }));
  van.add(box(0.06, 0.62, 1.6, 0x3c434b, { x: -2.58, y: 0.95, mat: std(0x3c434b, { roughness: 0.2, metalness: 0.4 }) }));
  van.add(box(2.9, 0.34, 0.04, w.color, { x: 0.5, y: 1.0, z: 0.96 }));
  [[-1.5, 0.98], [1.35, 0.98], [-1.5, -0.98], [1.35, -0.98]].forEach(([x, z]) => {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), std(PALETTES.dark));
    wh.rotation.x = Math.PI / 2;
    wh.position.set(x, 0.42, z);
    wh.castShadow = true;
    van.add(wh);
  });
  van.position.set(-5.4, 0, 5.0);
  van.rotation.y = 0.35;
  g.add(van);
  g.add(tree(-9.6, -4.4, 0.9, acc.sway));
  g.add(signBoard(w.name, w.color, { x: 6.4, z: -3.6, ry: 1.1 }));
  g.add(plane(6.4, 3.4, PALETTES.path, { z: 4.6, x: -1.2, y: 0.01 }));
  acc.hotspots.push(
    { p: new THREE.Vector3(-1.6, 3.9, 3.4), i: 0 },
    { p: new THREE.Vector3(5.8, 2.6, 1.8), i: 1 },
    { p: new THREE.Vector3(-5.0, 2.8, 5.2), i: 2 }
  );
  acc.target = new THREE.Vector3(0, 1.7, 2);
  return g;
}

const RECIPES = {
  trade: buildTrade,
  guesthouse: buildGuesthouse,
  salon: buildSalon,
  restaurant: buildRestaurant,
  gym: buildGym,
  carwash: buildCarwash,
  tour: buildTour,
  venue: buildVenue,
  shop: buildShop,
};

const GROUND = { guesthouse: 'grass', salon: 'paving', restaurant: 'paving', gym: 'asphalt', carwash: 'asphalt', tour: 'grass', venue: 'grass', shop: 'paving', trade: 'paving' };

/* ---------- renderer + camera ---------- */

function norm(w) {
  const src = w || {};
  return {
    name: (src.n || src.name || 'Your business').toString().slice(0, 34),
    type: src.t || src.type || 'shop',
    color: src.k || src.color || '#1f5c43',
    dusk: !!(src.d ?? src.dusk),
  };
}

function markerTexture(color, label) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 160;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 160, 160);
  x.beginPath();
  x.arc(80, 80, 58, 0, Math.PI * 2);
  x.fillStyle = color;
  x.fill();
  x.lineWidth = 12;
  x.strokeStyle = 'rgba(255,255,255,0.95)';
  x.stroke();
  x.fillStyle = '#ffffff';
  x.font = '600 72px Inter, Arial, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(String(label), 80, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWorld(container, world, opts = {}) {
  const state = { disposed: false, raf: 0, theta: 0.62, phi: opts.phi || 0.94, zoom: 1, fit: 34, radius: 34, target: new THREE.Vector3(0, 1.8, 0), auto: true, idleAt: 0 };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 220);

  const acc = { sway: [], hotspots: [], target: new THREE.Vector3(0, 1.4, 0) };
  const root = new THREE.Group();
  scene.add(root);

  const skyDay = ['#dfeaf2', '#f4efe4'];
  const skyDusk = ['#3d4668', '#e5a97a'];

  function skyTexture(colors) {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    const x = c.getContext('2d');
    const grd = x.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, colors[0]);
    grd.addColorStop(1, colors[1]);
    x.fillStyle = grd;
    x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const hemi = new THREE.HemisphereLight(0xffffff, 0x8d8f7a, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.1);
  sun.position.set(12, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.55);
  fill.position.set(-14, 9, -10);
  scene.add(fill);

  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.85 });
  [[-9, 13, -12, 2.4], [7, 15, -16, 3.1], [14, 12.5, -6, 1.9]].forEach(([x, y, z, s]) => {
    const c = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(s * (0.7 + Math.random() * 0.5), 10, 8), cloudMat);
      m.position.set(i * s * 0.85 - s * 0.85, Math.random() * 0.5, Math.random() * 0.6);
      c.add(m);
    }
    c.position.set(x, y, z);
    clouds.add(c);
  });
  scene.add(clouds);

  const markers = new THREE.Group();
  scene.add(markers);

  let worldGroup = null;
  let hotMeshes = [];

  function clear() {
    if (worldGroup) {
      root.remove(worldGroup);
      worldGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
          else { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        }
      });
    }
    acc.sway.length = 0;
    acc.hotspots.length = 0;
    hotMeshes = [];
    while (markers.children.length) markers.remove(markers.children[0]);
  }

  function build(w) {
    clear();
    const dusk = !!w.dusk;
    scene.background = skyTexture(dusk ? skyDusk : skyDay);
    hemi.intensity = dusk ? 0.55 : 1.15;
    sun.intensity = dusk ? 1.0 : 2.1;
    sun.color.set(dusk ? 0xffc79a : 0xfff3dd);
    fill.intensity = dusk ? 0.35 : 0.55;
    scene.fog = new THREE.Fog(dusk ? 0x3d4668 : 0xe9e6dd, 46, 96);
    clouds.visible = !dusk;

    const recipe = RECIPES[w.type] || buildShop;
    const group = new THREE.Group();
    const built = recipe(w, acc);
    group.add(built);
    worldGroup = group;
    root.add(group);

    // hotspots
    const accentHex = w.color || '#2f6b4f';
    acc.hotspots.forEach((h, idx) => {
      if (idx > 2) return;
      const g = new THREE.Group();
      const tex = markerTexture(accentHex, idx + 1);
      const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }));
      pin.renderOrder = 10;
      pin.scale.set(1.9, 1.9, 1.9);
      pin.position.y = 0.35;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthTest: false, toneMapped: false }));
      stem.position.y = -0.45;
      stem.renderOrder = 9;
      g.add(pin, stem);
      g.position.copy(h.p);
      g.userData.index = h.i;
      markers.add(g);
      hotMeshes.push(g);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.copy(h.p);
      hit.userData.index = h.i;
      markers.add(hit);
      hotMeshes.push(hit);
    });

    state.target.copy(acc.target || new THREE.Vector3(0, 1.4, 0));
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const fov = aspect < 1 ? Math.min(74, 34 / aspect) : 34;
    camera.fov = fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const vTan = Math.tan((fov * Math.PI) / 360);
    const hTan = vTan * aspect;
    const reach = opts.reach || 12.6;
    state.fit = Math.max(reach / vTan, reach / hTan) * 1.02;
    state.radius = state.fit * state.zoom;
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);

  function placeCamera() {
    const s = new THREE.Spherical(state.radius, state.phi, state.theta);
    const p = new THREE.Vector3().setFromSpherical(s).add(state.target);
    camera.position.lerp(p, 0.18);
    camera.lookAt(state.target);
  }
  camera.position.set(0, 12, 26);
  camera.lookAt(state.target);

  // interaction
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  const el = renderer.domElement;
  function down(e) {
    dragging = true; moved = 0;
    lastX = e.clientX; lastY = e.clientY;
    state.idleAt = performance.now() + 3200;
  }
  function move(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    state.theta -= dx * 0.006;
    state.phi = Math.min(1.42, Math.max(0.35, state.phi - dy * 0.004));
  }
  function up(e) {
    if (dragging && moved < 6 && opts.onTap) {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const ray = new THREE.Raycaster();
      ray.setFromCamera({ x, y }, camera);
      const hits = ray.intersectObjects(hotMeshes.filter((m) => m.userData.index !== undefined && m.geometry && m.geometry.type === 'SphereGeometry'), false);
      if (hits.length) opts.onTap(hits[0].object.userData.index);
    }
    dragging = false;
    state.idleAt = performance.now() + 2600;
  }
  function wheel(e) {
    e.preventDefault();
    state.radius = Math.min(58, Math.max(12, state.radius + Math.sign(e.deltaY) * 1.6));
    state.zoom = state.radius / state.fit;
  }
  let pinch = 0;
  function touchStart(e) {
    if (e.touches.length === 2) {
      pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
  }
  function touchMove(e) {
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch) { state.radius = Math.min(58, Math.max(12, state.radius - (d - pinch) * 0.07)); state.zoom = state.radius / state.fit; }
      pinch = d;
      e.preventDefault();
    }
  }
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  el.addEventListener('wheel', wheel, { passive: false });
  el.addEventListener('touchstart', touchStart, { passive: true });
  el.addEventListener('touchmove', touchMove, { passive: false });

  let last = performance.now();
  function tick(now) {
    if (state.disposed) return;
    state.raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.auto && !dragging && now > state.idleAt) state.theta += dt * 0.09;
    acc.sway.forEach((t, i) => {
      t.rotation.z = Math.sin(now / 1400 + i) * 0.012;
    });
    clouds.children.forEach((c, i) => {
      c.position.x += dt * (0.12 + i * 0.03);
      if (c.position.x > 26) c.position.x = -26;
    });
    markers.children.forEach((m, i) => {
      if (m.isSprite) m.position.y = 0.35 + Math.sin(now / 620 + i) * 0.09;
    });
    placeCamera();
    renderer.render(scene, camera);
  }

  resize();
  build(norm(world));
  state.raf = requestAnimationFrame(tick);

  return {
    update(w) { build(norm(w)); },
    dispose() {
      state.disposed = true;
      cancelAnimationFrame(state.raf);
      ro.disconnect();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      clear();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    },
    zoom(f) { state.zoom = Math.min(1.7, Math.max(0.5, state.zoom * f)); state.radius = state.fit * state.zoom; },
    spin(d) { state.theta += d; },
  };
}
