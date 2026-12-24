// 마을 한가운데 큰 크리스마스 트리. 장식 하나가 소원 편지 하나예요.
import * as THREE from "./three.min.js";
import { glowTexture, part, rand, selfLit, smooth } from "./village.js";

export const SLOTS = 240; // shortcut: 최근 소원 240개만 걸려요. 더 많이 걸려면 트리를 키우거나 쪽을 나누기
export const TREE_H = 17;
const LOW = 1.7, TOP = 15.6, GOLDEN = Math.PI * (3 - Math.sqrt(5));
// 아래로 갈수록 넓고, 층마다 가지가 조금씩 튀어나와요
const radiusAt = (y) => {
  const k = (y - LOW) / (TOP - LOW), tier = ((1 - k) * 6.5) % 1;
  return (0.25 + 5.6 * (1 - k)) * (0.86 + tier * 0.2);
};
// 넓은 아래쪽에 더 많이 놓이게 높이를 골라요
const heightOf = (u, lo, hi) => { const top = (TOP - lo) / (TOP - LOW), end = (TOP - hi) / (TOP - LOW); return TOP - Math.sqrt(top * top + (end * end - top * top) * u) * (TOP - LOW); };

const BALLS = [0xd8263c, 0xf2b233, 0x2f7fe0, 0xf06fa0, 0x8d5bd6, 0xf4f1ea, 0x19a38a, 0xff7a3c];
const LIGHTS = [0xffc861, 0xffe2a0, 0xffb84a, 0xffd98a, 0xffc861, 0xffe9bd, 0xff8a5a];

function starShape(outer, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? inner : outer, a = (i / 10) * Math.PI * 2 + Math.PI / 2; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
const puffy = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: depth * 0.4, bevelThickness: depth * 0.5, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -depth / 2);
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.36); s.bezierCurveTo(-0.5, 0, -0.36, 0.4, -0.13, 0.34); s.bezierCurveTo(-0.05, 0.32, 0, 0.26, 0, 0.18);
  s.bezierCurveTo(0, 0.26, 0.05, 0.32, 0.13, 0.34); s.bezierCurveTo(0.36, 0.4, 0.5, 0, 0, -0.36);
  return s;
}
const cap = (y) => part(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), 0xe9b949, [0, y, 0]);
const SHAPES = [
  () => [part(new THREE.SphereGeometry(0.4, 22, 16), 0xffffff, [0, 0, 0]), cap(0.43)],
  () => [part(puffy(starShape(0.42, 0.2), 0.16), 0xffffff, [0, 0, 0]), cap(0.5)],
  () => [part(puffy(heartShape(), 0.18), 0xffffff, [0, 0, 0]), cap(0.34)],
  () => [part(new THREE.LatheGeometry([[0, 0.38], [0.14, 0.36], [0.22, 0.1], [0.28, -0.16], [0.4, -0.3], [0.36, -0.33], [0, -0.3]].map((p) => new THREE.Vector2(...p)), 20), 0xffffff, [0, 0, 0]), part(new THREE.SphereGeometry(0.1, 10, 8), 0xe9b949, [0, -0.38, 0]), cap(0.42)],
];
const hash = (id) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };

export function createTree(scene) {
  const group = new THREE.Group(); scene.add(group);
  const O = new THREE.Object3D(), C = new THREE.Color(), glow = glowTexture();
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const shiny = selfLit(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0x999999 }), 0.35);
  const add = (mesh, shadow = true) => { mesh.castShadow = shadow; mesh.receiveShadow = shadow; group.add(mesh); return mesh; };

  // 기둥과 속
  add(new THREE.Mesh(THREE.mergeGeometries([
    part(new THREE.CylinderGeometry(0.8, 1.05, 3, 12), 0x5b4034, [0, 1.1, 0]),
    part(new THREE.ConeGeometry(4.9, 13.6, 20), 0x123c2c, [0, 8.5, 0]),
    part(new THREE.CylinderGeometry(6.1, 6.4, 0.3, 40), 0xf6f9ff, [0, 0.12, 0]),
  ]), solid));

  // 가지 1,300개. 여섯에 하나쯤 눈이 쌓였어요
  const twig = THREE.mergeGeometries([
    part(new THREE.ConeGeometry(0.46, 2.1, 5, 1, true), 0xffffff, [0, 0, 0]),
    part(new THREE.ConeGeometry(0.3, 1.1, 5, 1, true), 0xffffff, [0, 0.42, 0.14]),
  ]);
  { // 위쪽 덧댄 가지는 더 밝게
    const c = twig.attributes.color, half = c.count / 2;
    for (let i = 0; i < c.count; i++) i < half ? c.setXYZ(i, 0.55, 0.55, 0.55) : c.setXYZ(i, 1, 1, 1);
  }
  const N = 1300, twigs = add(new THREE.InstancedMesh(twig, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), N));
  const up = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(), roll = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    const y = heightOf((i + 0.5) / N, LOW, TOP), a = i * GOLDEN, r = radiusAt(y), s = 0.55 + 0.75 * (1 - (y - LOW) / (TOP - LOW)) + rand(i) * 0.15;
    out.set(Math.cos(a), -0.42 + rand(i + 60) * 0.3, Math.sin(a)).normalize();
    O.position.set(Math.cos(a) * Math.max(0, r - 0.8 * s), y, Math.sin(a) * Math.max(0, r - 0.8 * s));
    O.quaternion.setFromUnitVectors(up, out); O.scale.set(s, s, s); O.updateMatrix(); twigs.setMatrixAt(i, O.matrix);
    twigs.setColorAt(i, rand(i + 77) < 0.1 ? C.setHSL(0.55, 0.35, 0.86) : C.setHSL(0.37 + rand(i + 9) * 0.05, 0.62, 0.15 + rand(i + 30) * 0.13));
  }

  // 금구슬 줄과 빨간 리본 줄
  const spiral = (k, turns, off) => { const y = 14.7 - k * 12.6, a = k * turns * Math.PI * 2 + off, r = radiusAt(y) + 0.12; return [Math.cos(a) * r, y - Math.abs(Math.sin(k * turns * 9)) * 0.35, Math.sin(a) * r]; };
  const BEADS = 620, beads = add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshPhongMaterial({ color: 0xf6c453, shininess: 120, specular: 0xffffff, emissive: 0x6b4308 }), BEADS), false);
  for (let i = 0; i < BEADS; i++) { O.position.set(...spiral(Math.sqrt((i + 1) / BEADS), 6, 0)); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); beads.setMatrixAt(i, O.matrix); }
  const ribbon = new THREE.CatmullRomCurve3(Array.from({ length: 220 }, (_, i) => new THREE.Vector3(...spiral(Math.sqrt((i + 1) / 220), 5, 2.2))));
  add(new THREE.Mesh(new THREE.TubeGeometry(ribbon, 700, 0.1, 5), new THREE.MeshPhongMaterial({ color: 0xc81f38, shininess: 80, emissive: 0x3a0610 })), false);

  // 반짝이는 전구
  const BULBS = 800, pos = new Float32Array(BULBS * 3), base = new Float32Array(BULBS * 3), now = new THREE.BufferAttribute(new Float32Array(BULBS * 3), 3);
  for (let i = 0; i < BULBS; i++) {
    const y = heightOf((i + 0.5) / BULBS, LOW + 0.2, TOP - 0.2), a = i * GOLDEN + 1.3, r = radiusAt(y) + 0.22;
    pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); C.set(LIGHTS[i % LIGHTS.length]); base.set([C.r, C.g, C.b], i * 3);
  }
  const bulbs = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setAttribute("color", now),
    new THREE.PointsMaterial({ map: glow, size: 1.25, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  bulbs.frustumCulled = false; group.add(bulbs);

  // 꼭대기 별
  const star = add(new THREE.Mesh(part(puffy(starShape(1.35, 0.62), 0.4), 0xffd45e, [0, 0, 0]), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff, emissive: 0xb87a12 })), false);
  star.position.y = TREE_H - 0.6;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffd98a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  halo.position.y = TREE_H - 0.6; group.add(halo);

  // 전구 불빛이 번져서 트리 전체가 따뜻해 보여요
  const aura = halo.clone(); aura.material = halo.material.clone(); aura.material.color.set(0xffa94d); aura.position.y = 7; aura.scale.set(25, 27, 1); group.add(aura);

  // 둘레 선물 상자와 따뜻한 빛
  const boxes = [];
  for (let i = 0; i < 26; i++) {
    const a = i * GOLDEN, r = 4.3 + rand(i + 11) * 1.5, w = 0.7 + rand(i) * 0.6, h = 0.5 + rand(i + 5) * 0.6, x = Math.cos(a) * r, z = Math.sin(a) * r, rot = [0, rand(i + 2) * 3, 0];
    const rib = i % 2 ? 0xfff3d6 : 0xf2b233;
    boxes.push(part(new THREE.BoxGeometry(w, h, w), BALLS[i % BALLS.length], [x, 0.27 + h / 2, z], rot), part(new THREE.BoxGeometry(w * 1.03, h * 1.03, 0.14), rib, [x, 0.27 + h / 2, z], rot),
      part(new THREE.BoxGeometry(0.14, h * 1.03, w * 1.03), rib, [x, 0.27 + h / 2, z], rot), part(new THREE.TorusKnotGeometry(0.13, 0.045, 32, 5, 2, 3), rib, [x, 0.37 + h, z], rot));
  }
  add(new THREE.Mesh(THREE.mergeGeometries(boxes), solid));
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: 0xffa95c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pool.position.y = 0.45; group.add(pool);
  const lamp = new THREE.PointLight(0xffb469, 0, 30, 1.4); lamp.position.set(0, 5, 9.5); group.add(lamp);

  // 소원 장식
  const slots = Array.from({ length: SLOTS }, (_, i) => {
    const y = heightOf((i + 0.5) / SLOTS, 2.3, 14.2), a = i * GOLDEN + 0.6, r = radiusAt(y) + 0.5;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, a };
  });
  let shapes = [], hung = [], picked = null, dropId = null, dropAt = 0;
  // list는 오래된 순서. 같은 소원은 언제나 같은 자리, 모양, 색이에요
  function setWishes(list) {
    const used = new Set();
    hung = list.slice(-SLOTS).map((wish) => {
      const h = hash(wish.id); let k = h % SLOTS;
      while (used.has(k)) k = (k + 1) % SLOTS;
      used.add(k); return { wish, ...slots[k], shape: (h >>> 9) % SHAPES.length, color: BALLS[(h >>> 14) % BALLS.length] };
    });
    for (const m of shapes) { group.remove(m); m.dispose(); m.geometry.dispose(); }
    shapes = SHAPES.map((make, s) => {
      const mine = hung.filter((o) => o.shape === s), m = add(new THREE.InstancedMesh(THREE.mergeGeometries(make()), shiny, Math.max(1, mine.length)));
      m.count = mine.length; m.frustumCulled = false; m.userData.mine = mine;
      mine.forEach((o, i) => m.setColorAt(i, C.set(o.color)));
      return m;
    });
  }

  function update(t, dim) { // dim: 0 밤, 1 낮
    const size = 1.5 - 0.5 * (hung.length / SLOTS); // 많이 걸리면 조금 작게
    for (let i = 0; i < BULBS; i++) { const k = (0.45 + 0.55 * Math.sin(t * (1.2 + rand(i) * 1.8) + i * 2.4) ** 2) * (1 - dim * 0.45); now.setXYZ(i, base[i * 3] * k, base[i * 3 + 1] * k, base[i * 3 + 2] * k); }
    now.needsUpdate = true;
    star.rotation.y = t * 0.5;
    halo.scale.setScalar(8.5 + Math.sin(t * 1.6) * 0.8); halo.material.opacity = 0.85 - dim * 0.5;
    aura.material.opacity = 0.42 * (1 - dim);
    pool.material.opacity = 0.16 * (1 - dim); lamp.intensity = 13 * (1 - dim);
    for (const m of shapes) {
      m.userData.mine.forEach((o, i) => {
        const fall = o.wish.id === dropId ? 1 - smooth(0, 1.1, t - dropAt) : 0;
        O.position.set(o.x, o.y + fall * 7, o.z); O.rotation.set(0, Math.PI / 2 - o.a, Math.sin(t * 1.1 + o.a * 7) * 0.09);
        O.scale.setScalar((o.wish.id === picked ? 1.35 + Math.sin(t * 5) * 0.07 : 1) * size); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  }

  // 화면에서 누른 곳과 가장 가까운, 이쪽을 보는 장식
  const p = new THREE.Vector3();
  function pick(camera, px, py, w, h) {
    let best = null, near = 1;
    for (const o of hung) {
      if ((camera.position.x - o.x) * Math.cos(o.a) + (camera.position.z - o.z) * Math.sin(o.a) <= 0) continue;
      p.set(o.x, o.y, o.z).project(camera); if (p.z > 1) continue;
      const d = Math.hypot((p.x + 1) / 2 * w - px, (1 - p.y) / 2 * h - py) / Math.max(30, (0.6 * h) / camera.position.distanceTo(p.set(o.x, o.y, o.z))); if (d < near) { near = d; best = o; }
    }
    return best?.wish ?? null;
  }

  setWishes([]);
  return { group, setWishes, update, pick, spot: (id) => hung.find((o) => o.wish.id === id) ?? null, choose: (id) => { picked = id; }, drop: (id, t) => { dropId = id; dropAt = t; } };
}
