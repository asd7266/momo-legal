// 마을 볼거리: 모닥불 쉼터, 회전목마, 얼음 연못, 온천, 눈고양이 마당, 별 보는 자리와 작은 장식. 릴스 화면에는 쓰지 않아요.
import * as THREE from "./three.min.js";
import { glowTexture, heightAt, part, rand, smooth } from "./village.js";
import { addHalos, addPools } from "./xmas.js";
import { addPlay } from "./play.js";

const TAU = Math.PI * 2, WARM = 0xffc46b, SNOW = 0xf4f7ff, WOOD = 0x7a5138, DARK = 0x2a2733, GOLD = 0xf6c453;
const PARTY = [0xffd27a, 0xff5a4a, 0x6fe08a, 0x5ab4ff, 0xff7ac0];

// r은 평평하게 고르는 땅의 크기예요. village.js가 땅을 만들기 전에 받아 가요
export const PLACES = [
  { id: "tree", name: "트리 광장", text: "소원 편지가 걸린 큰 트리와 장난감 기차", x: 0, z: 0, stand: [-1.2, 13.5] },
  { id: "fire", name: "모닥불 쉼터", text: "앉아서 몸을 녹이는 곳", x: -7.6, z: 25.2, r: 4.6, stand: [-8.8, 29] },
  { id: "ride", name: "물고기 회전목마", text: "물고기를 타고 빙글빙글", x: 8, z: 34.6, r: 4, stand: [11.9, 38.1] },
  { id: "pond", name: "얼음 연못", text: "미끄러져 다니고 얼음낚시도 해요", x: -14, z: 37, r: 6.2, stand: [-12, 43.1] },
  { id: "spa", name: "눈밭 온천", text: "유자를 띄운 따뜻한 물", x: -31, z: 20, r: 4.2, stand: [-35.4, 23.2] },
  { id: "snowcats", name: "눈고양이 마당", text: "눈고양이 가족과 이글루", x: 26, z: 27, r: 4.6, stand: [23.7, 31] },
  { id: "stars", name: "별 보는 자리", text: "담요에 앉아 오로라 보기", x: 8, z: -13, r: 3.4, stand: [7.5, -15.5] },
  { id: "wheel", name: "고양이 대관람차", text: "높은 곳에서 마을을 한눈에", x: 39, z: 4, r: 5, stand: [33.3, 5] },
  { id: "sled", name: "눈썰매 언덕", text: "탑에서 들판까지 쭉 내려가요", x: 9, z: -40, r: 2, stand: [12.6, -38.6] },
  { id: "tower", name: "캣타워 전망대", text: "꼭대기에 앉아 마을 내려다보기", x: -27, z: 32, r: 3.8, stand: [-23.6, 28.5] },
  { id: "boom", name: "폭죽 놀이터", text: "고양이 얼굴 폭죽을 쏘아 올려요", x: -39, z: -9, r: 3.2, stand: [-42, -8.4] },
];
const place = (id) => PLACES.find((p) => p.id === id);

export function createCozy(village, hear = () => {}) { // hear(소리 이름, x, z, 크기)
  const { scene, obstacles, houses, quiet } = village, glow = glowTexture();
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const still = [], bright = [], bulbs = [], pools = [], seats = [], moving = []; // moving: (t, dim) => 움직임
  const flat = (list) => THREE.mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
  const mesh = (list, mat = solid) => { const m = new THREE.Mesh(flat(list), mat); m.castShadow = m.receiveShadow = mat === solid; return m; };
  const add = (list, mat) => { const m = mesh(list, mat); scene.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, s = 10) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), tube = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
  const free = (x, z, pad) => obstacles.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + pad) && quiet.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + pad);
  for (const p of PLACES) if (p.r) quiet.push({ x: p.x, z: p.z, r: p.r });
  quiet.push({ x: 8, z: -8.6, r: 1.8 }); // 별 보는 자리의 카메라가 서는 곳
  const block = (x, z, r) => obstacles.push({ x, z, r });

  // 한 자리의 물건을 그 자리 기준으로 놓아요
  function yard({ x, z }) {
    const y = heightAt(x, z), move = (g) => g.translate(x, y, z);
    return { x, y, z, put: (...g) => still.push(...g.map(move)), glow: (...g) => bright.push(...g.map(move)), bulb: (px, py, pz, c = WARM, s = 1.5) => bulbs.push([x + px, y + py, z + pz, c, s]), block: (px, pz, r) => block(x + px, z + pz, r) };
  }
  // 늘어진 전구 줄. a, b는 [x, y, z]
  const wires = [];
  function string(o, a, b, sag = 0.5, big = 0.95) {
    const n = Math.max(4, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 0.5)), at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k];
    for (let i = 0; i < n; i++) {
      for (const k of [i, i + 1]) { const p = at(k / n); wires.push(o.x + p[0], o.y + p[1], o.z + p[2]); }
      if (i) { const p = at(i / n); o.glow(part(ball(0.08, 7), WARM, [p[0], p[1] - 0.08, p[2]])); o.bulb(p[0], p[1] - 0.08, p[2], WARM, big); }
    }
  }
  // 바닥에 놓는 등불
  function lantern(o, x, z, y = 0, color = 0xffe0a0) {
    o.put(part(box(0.34, 0.06, 0.34), DARK, [x, y + 0.03, z]), part(new THREE.ConeGeometry(0.27, 0.2, 4), DARK, [x, y + 0.58, z], [0, Math.PI / 4, 0]));
    o.glow(part(box(0.24, 0.42, 0.24), color, [x, y + 0.27, z])); o.bulb(x, y + 0.3, z, WARM, 2);
  }
  function label(text, w, h, bg, ink, px = 64) {
    const cv = document.createElement("canvas"); cv.width = Math.round((w / h) * 96); cv.height = 96;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const draw = () => { const g = cv.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, cv.width, 96); g.fillStyle = ink; g.textAlign = "center"; g.font = `${px}px "Do Hyeon", sans-serif`; g.fillText(text, cv.width / 2, 48 + px * 0.36, cv.width - 20); tex.needsUpdate = true; };
    draw(); document.fonts?.load(`${px}px "Do Hyeon"`, text).then(draw).catch(() => {});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); scene.add(m); return m;
  }
  // 피어오르는 것(연기, 김, 불티): 점마다 [x, y, z, 높이, 크기, 빠르기]
  function rising(list, color, alpha, additive = false) {
    const n = list.length, pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), col = new THREE.BufferAttribute(new Float32Array(n * 4), 4), big = new THREE.BufferAttribute(new Float32Array(n), 1), c = new THREE.Color(color);
    const pts = addHalos(scene, glow, new THREE.BufferGeometry().setAttribute("position", pos).setAttribute("color", col).setAttribute("big", big), additive ? THREE.AdditiveBlending : THREE.NormalBlending);
    return (t, fade = 1) => {
      list.forEach(([x, y, z, h, s, v], i) => {
        const k = (t * v + rand(i + 31)) % 1, w = k * h * 0.22;
        pos.setXYZ(i, x + Math.sin(t * 0.7 + i * 2.1) * w + k * h * 0.12, y + k * h, z + Math.cos(t * 0.6 + i * 1.7) * w);
        col.setXYZW(i, c.r, c.g, c.b, alpha * fade * smooth(0, 0.15, k) * (1 - smooth(0.45, 1, k)));
        big.setX(i, s * (additive ? 1 : 0.5 + k * 1.3));
      });
      pos.needsUpdate = col.needsUpdate = big.needsUpdate = true; pts.visible = true;
    };
  }

  // ── 모닥불 쉼터
  {
    const o = yard(place("fire")), RED = 0xb8323f;
    o.put(part(tube(3.75, 3.9, 0.08, 40), 0x8b7268, [0, 0, 0]), part(tube(1.35, 1.4, 0.1, 24), 0x4a3c3c, [0, 0.01, 0]));
    for (let i = 0; i < 30; i++) { const a = rand(i + 11) * TAU, r = 1.7 + rand(i + 47) * 1.75; o.put(part(tube(0.2 + rand(i) * 0.14, 0.24 + rand(i) * 0.14, 0.05, 7), [0xa28b80, 0x79645e, 0x94807a][i % 3], [Math.cos(a) * r, 0.045, Math.sin(a) * r], [0, i, 0])); }
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; o.put(part(new THREE.DodecahedronGeometry(0.27), i % 2 ? 0x77738a : 0x625e74, [Math.cos(a) * 1.02, 0.16, Math.sin(a) * 1.02], [i, i * 2, 0])); }
    for (let i = 0; i < 5; i++) o.put(part(tube(0.1, 0.13, 1.45), 0x5b3a28, [0, 0.33, 0], [1.1, (i * Math.PI) / 2.5, 0]));
    o.glow(part(ball(0.4), 0xff7a2a, [0, 0.14, 0], [0, 0, 0], [1.3, 0.4, 1.3])); o.block(0, 0, 1.2);
    // 삼발이에 건 주전자
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; o.put(part(tube(0.035, 0.045, 2.75, 6).translate(0, -1.375, 0), 0x4a3b36, [0, 2.6, 0], [0.42 * Math.sin(a), 0, 0.42 * Math.cos(a)])); }
    o.put(part(tube(0.015, 0.015, 0.75, 4), DARK, [0, 2.2, 0]), part(ball(0.3, 14), 0x3f4657, [0, 1.62, 0], [0, 0, 0], [1, 0.8, 1]), part(new THREE.TorusGeometry(0.24, 0.025, 6, 14, Math.PI), DARK, [0, 1.72, 0]), part(tube(0.04, 0.08, 0.34, 7), 0x3f4657, [0.34, 1.68, 0], [0, 0, -0.9]), part(ball(0.06, 7), GOLD, [0, 1.88, 0]));
    // 담요를 깐 통나무 의자 셋. 한 의자에 둘씩 앉아요
    [1.75, Math.PI, 4.53].forEach((a, k) => {
      const c = Math.cos(a), s = Math.sin(a), rot = Math.atan2(-c, -s), turn = new THREE.Matrix4().makeRotationY(rot).setPosition(c * 2.75, 0, s * 2.75), blanket = [RED, 0x2f6a5a, 0x3a5a94][k];
      const b = [part(tube(0.3, 0.3, 2.7, 12), WOOD, [0, 0.3, 0], [0, 0, Math.PI / 2]), part(box(2.6, 0.1, 0.62), 0xb98355, [0, 0.55, 0]), part(box(2.6, 0.5, 0.1), 0xb98355, [0, 0.95, -0.42], [-0.18, 0, 0]), part(box(2.1, 0.05, 0.7), blanket, [0, 0.62, 0.02]), part(box(2.1, 0.36, 0.05), blanket, [0, 0.44, 0.37])];
      for (let i = 0; i < 6; i++) b.push(part(box(0.07, 0.06, 0.71), 0xf4ead8, [-0.9 + i * 0.36, 0.622, 0.025]), part(box(0.07, 0.36, 0.06), 0xf4ead8, [-0.9 + i * 0.36, 0.44, 0.372]));
      for (const x of [-1, 1]) {
        b.push(part(tube(0.31, 0.31, 0.05, 12), 0xd9b183, [x * 1.36, 0.3, 0], [0, 0, Math.PI / 2]), part(box(0.5, 0.4, 0.16), x > 0 ? GOLD : 0xf4ead8, [x * 1.02, 0.86, -0.25], [-0.25, 0, x * 0.1]));
        const p = new THREE.Vector3(x * 0.6, 0, 0.06).applyMatrix4(turn), out = new THREE.Vector3(x * 0.6, 0, 0.95).applyMatrix4(turn);
        seats.push({ x: o.x + p.x, z: o.z + p.z, y: 0.62, rot, out: [o.x + out.x, o.z + out.z], view: { x: o.x, z: o.z }, label: "모닥불 앞에 앉기", spot: "fire" });
      }
      o.put(...b.map((g) => g.applyMatrix4(turn))); for (const x of [-0.8, 0, 0.8]) { const p = new THREE.Vector3(x, 0, -0.1).applyMatrix4(turn); o.block(p.x, p.z, 0.15); }
    });
    // 전구를 두른 기둥
    const posts = Array.from({ length: 7 }, (_, i) => { const a = 0.62 + (i / 6) * (TAU - 1.24); return [Math.cos(a) * 4.05, 3.1, Math.sin(a) * 4.05]; });
    for (const [x, y, z] of posts) { o.put(part(tube(0.07, 0.1, y, 7), 0x6b4632, [x, y / 2, z]), part(ball(0.17, 9), SNOW, [x, y + 0.04, z], [0, 0, 0], [1, 0.6, 1])); o.block(x, z, 0.12); }
    for (let i = 0; i < 6; i++) string(o, posts[i], posts[i + 1], 0.45);
    for (const i of [0, 2, 4, 6]) string(o, posts[i], [0, 3.55, 0], 0.35, 0.8);
    o.put(part(tube(0.05, 0.05, 0.12, 6), DARK, [0, 3.55, 0]));
    // 머그잔을 올린 그루터기, 마시멜로 꼬치, 장작
    for (const [x, z, k] of [[1.95, 1.75, 0], [1.95, -1.75, 1]]) {
      o.put(part(tube(0.4, 0.46, 0.5, 12), WOOD, [x, 0.28, z]), part(tube(0.39, 0.39, 0.03, 12), 0xd9b183, [x, 0.54, z])); o.block(x, z, 0.2);
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + k; o.put(part(tube(0.085, 0.075, 0.17, 10), [RED, 0xf4ead8, 0x2f6a5a][i], [x + Math.cos(a) * 0.2, 0.64, z + Math.sin(a) * 0.2]), part(tube(0.07, 0.07, 0.02, 10), 0x5b3322, [x + Math.cos(a) * 0.2, 0.725, z + Math.sin(a) * 0.2])); }
    }
    for (const a of [0.35, -0.3, 2.45, 3.85]) { const c = Math.cos(a), s = Math.sin(a); o.put(part(tube(0.018, 0.018, 1.3, 5), 0xb98355, [c * 1.25, 0.55, s * 1.25], [s * -0.9, 0, c * 0.9])); for (const q of [0, 0.13]) o.put(part(tube(0.07, 0.07, 0.11, 8), q ? 0xffe9d0 : 0xe9b98a, [c * (0.76 + q), 0.93 - q * 0.8, s * (0.76 + q)], [s * -0.9, 0, c * 0.9])); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) o.put(part(tube(0.15, 0.15, 0.9, 8), i % 2 ? 0x8a5f42 : WOOD, [-3.1 + r * 0.1, 0.18 + r * 0.26, 2.75], [Math.PI / 2, 0, 0]).translate((i + r / 2) * 0.31, 0, 0));
    lantern(o, 3.35, 2.35); lantern(o, 3.35, -2.35);
    pools.push([o.x, o.z, 13], [o.x, o.z, 7]);
    // 불꽃, 불빛, 불티, 주전자 김
    const flames = [[0.5, 1.5, 0xff5a1a, 0, 0], [0.36, 1.2, 0xff8f2a, 0.12, 0.08], [0.3, 1.05, 0xffa93a, -0.18, 0.02], [0.24, 0.85, 0xffcf5c, 0.05, -0.14], [0.16, 0.6, 0xfff0b8, 0, 0]].map(([r, h, c, x, z]) => {
      const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10, 3).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.86 })); f.position.set(o.x + x, o.y + 0.2, o.z + z); scene.add(f); return f;
    });
    const light = new THREE.PointLight(0xff8a3c, 0, 17, 1.4); light.position.set(o.x, o.y + 1.9, o.z); scene.add(light); o.bulb(0, 0.9, 0, 0xff8a3c, 7);
    const sparks = rising(Array.from({ length: 26 }, (_, i) => [o.x + (rand(i) - 0.5) * 0.6, o.y + 0.7, o.z + (rand(i + 9) - 0.5) * 0.6, 3 + rand(i + 5) * 2.5, 0.3 + rand(i + 3) * 0.3, 0.28 + rand(i + 1) * 0.3]), 0xffb04a, 1, true);
    const steam = rising(Array.from({ length: 5 }, (_, i) => [o.x + 0.5, o.y + 1.85, o.z, 1.3, 1, 0.3]), 0xffffff, 0.5);
    moving.push((t, dim) => {
      const flick = 0.88 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17.3) * 0.06;
      flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i * 2) * 0.09, flick + Math.sin(t * (12 + i) + i) * 0.13, 1); f.rotation.set(Math.sin(t * 5 + i) * 0.06, t * (1 + i * 0.4), Math.cos(t * 6 + i) * 0.06); });
      light.intensity = 16 * flick * (1 - dim * 0.8); sparks(t, 1 - dim * 0.5); steam(t);
    });
  }

  // ── 물고기 회전목마
  {
    const o = yard(place("ride")), R = 3.3, TOP = 3.95, N = 6, SPIN = 0.34; o.block(0, 0, R + 0.1);
    o.put(part(tube(R + 0.15, R + 0.35, 0.22, 36), 0xf4ead8, [0, 0.11, 0]), part(new THREE.TorusGeometry(R + 0.2, 0.06, 6, 40), GOLD, [0, 0.22, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 16; i++) { // 줄무늬 지붕
      const g = new THREE.ConeGeometry(R + 0.45, 1.5, 2, 1, true, (i / 16) * TAU, TAU / 16); o.put(part(g, i % 2 ? 0xfff6e4 : 0xc92f45, [0, TOP + 0.75, 0]));
      const a = ((i + 0.5) / 16) * TAU; o.put(part(new THREE.CircleGeometry(0.72, 12, Math.PI, Math.PI), i % 2 ? 0xc92f45 : 0xfff6e4, [Math.sin(a) * (R + 0.42), TOP + 0.02, Math.cos(a) * (R + 0.42)], [0, a, 0], [1, 0.55, 1]));
      o.glow(part(ball(0.09, 7), PARTY[i % 5], [Math.sin(a) * (R + 0.5), TOP + 0.12, Math.cos(a) * (R + 0.5)])); o.bulb(Math.sin(a) * (R + 0.5), TOP + 0.12, Math.cos(a) * (R + 0.5), PARTY[i % 5], 1.2);
    }
    o.put(part(new THREE.ConeGeometry(1.5, 0.62, 16), SNOW, [0, TOP + 1.24, 0])); o.glow(part(new THREE.OctahedronGeometry(0.34), 0xffe28a, [0, TOP + 1.95, 0], [0, 0, 0], [1, 1.4, 0.6])); o.bulb(0, TOP + 1.95, 0, WARM, 3.4); o.bulb(0, 2.7, 0, WARM, 4.5);
    const deck = [part(tube(R, R, 0.1, 36), 0xc98f5c, [0, 0.28, 0]), part(tube(0.62, 0.62, TOP - 0.2, 8), 0xf4ead8, [0, TOP / 2 + 0.2, 0]), part(tube(0.72, 0.72, 0.14, 16), GOLD, [0, 0.42, 0]), part(tube(0.72, 0.72, 0.14, 16), GOLD, [0, TOP - 0.15, 0])], lamps = [];
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; lamps.push(part(box(0.34, 1.7, 0.03), i % 2 ? 0xffe0a0 : 0xffb9a0, [Math.sin(a) * 0.6, 2.1, Math.cos(a) * 0.6], [0, a, 0])); }
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU; deck.push(part(tube(0.045, 0.045, TOP - 0.3, 8), GOLD, [Math.cos(a) * 2.2, TOP / 2 + 0.15, Math.sin(a) * 2.2 ])); }
    const spin = new THREE.Group(); spin.position.set(o.x, o.y, o.z); spin.add(mesh(deck), mesh(lamps, lit)); scene.add(spin);
    const fish = new THREE.InstancedMesh(flat([
      part(ball(0.5, 18), 0xffffff, [0, 0, 0.05], [0, 0, 0], [0.7, 0.85, 1.5]), part(new THREE.ConeGeometry(0.42, 0.62, 10), 0xffffff, [0, 0.08, -0.95], [Math.PI / 2, 0, 0], [0.35, 1, 1.15]), part(new THREE.ConeGeometry(0.26, 0.5, 8), 0xffffff, [0, 0.48, 0.32], [-0.5, 0, 0], [0.4, 1, 1]),
      part(box(0.62, 0.1, 0.62), 0xb8323f, [0, 0.41, -0.08]), part(new THREE.TorusGeometry(0.1, 0.03, 6, 10, Math.PI), 0x3a2c2c, [0, -0.02, 0.79], [0, 0, Math.PI]),
      ...[-1, 1].flatMap((s) => [part(ball(0.11, 10), 0xffffff, [s * 0.26, 0.13, 0.52]), part(ball(0.06, 8), 0x1f1c1a, [s * 0.33, 0.14, 0.56]), part(new THREE.ConeGeometry(0.16, 0.4, 7), 0xffffff, [s * 0.4, -0.12, 0.02], [0.3, 0, s * 2.0], [1, 1, 0.4])]),
    ]), solid, N); fish.castShadow = true; fish.frustumCulled = false; scene.add(fish);
    [0xff9a5c, 0x6fb7ff, 0xffd257, 0xff8fb8, 0x7fd8a8, 0xb79cff].forEach((c, i) => fish.setColorAt(i, new THREE.Color(c)));
    const O = new THREE.Object3D(), at = (i, t) => { const a = (i / N) * TAU + t * SPIN; return { x: o.x + Math.cos(a) * 2.2, z: o.z + Math.sin(a) * 2.2, y: o.y + 1.15 + Math.sin(t * 1.5 + i * 2.1) * 0.24, rot: -a }; };
    for (let i = 0; i < N; i++) seats.push({ x: o.x, z: o.z, y: 0, rot: 0, out: [o.x - R - 1, o.z], view: { x: o.x, z: o.z }, dist: 12, reach: R + 2.6, label: "회전목마 타기", leave: "내리기", spot: "ride", move(t) { const p = at(i, t); this.x = p.x; this.z = p.z; this.rot = p.rot; this.y = p.y + 0.42 - heightAt(p.x, p.z); } });
    pools.push([o.x, o.z, 12]);
    moving.push((t) => { spin.rotation.y = -t * SPIN; for (let i = 0; i < N; i++) { const p = at(i, t); O.position.set(p.x, p.y, p.z); O.rotation.set(Math.sin(t * 1.5 + i * 2.1 + 1.2) * 0.12, p.rot, 0); O.updateMatrix(); fish.setMatrixAt(i, O.matrix); } fish.instanceMatrix.needsUpdate = true; });
  }

  // ── 얼음 연못
  const pond = place("pond"), ICE = 5.1;
  {
    const o = yard(pond), cv = document.createElement("canvas"); cv.width = cv.height = 512;
    const g = cv.getContext("2d"), sky = g.createRadialGradient(256, 256, 40, 256, 256, 256); sky.addColorStop(0, "#8fc0e6"); sky.addColorStop(0.75, "#a9d2ee"); sky.addColorStop(1, "#e6f3ff"); g.fillStyle = sky; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(255,255,255,.75)"; g.lineCap = "round"; // 스케이트 자국
    for (let i = 0; i < 26; i++) { g.lineWidth = 1 + rand(i) * 1.8; g.beginPath(); g.ellipse(110 + rand(i + 20) * 290, 110 + rand(i + 40) * 290, 30 + rand(i + 60) * 90, 18 + rand(i + 80) * 50, rand(i + 5) * 3, 0, 2.4 + rand(i + 6) * 3.4); g.stroke(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const ice = new THREE.Mesh(new THREE.CircleGeometry(ICE, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.12, metalness: 0.15 })); ice.position.set(o.x, o.y + 0.04, o.z); ice.receiveShadow = true; scene.add(ice);
    for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU, s = 0.42 + rand(i + 3) * 0.35; o.put(part(ball(s, 9), SNOW, [Math.cos(a) * (ICE + 0.25), 0, Math.sin(a) * (ICE + 0.25)], [0, a, 0], [1.2, 0.55, 1])); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.4; lantern(o, Math.cos(a) * (ICE + 0.75), Math.sin(a) * (ICE + 0.75), 0.12); }
    pools.push([o.x, o.z, 13]);
    // 얼음낚시: 구멍, 낚싯대, 양동이. 가끔 물고기가 튀어 올라요
    const hx = -2.2, hz = -1.7;
    o.put(part(tube(0.62, 0.62, 0.03, 20), 0x17304e, [hx, 0.055, hz]), part(new THREE.TorusGeometry(0.64, 0.09, 6, 20), 0xeaf5ff, [hx, 0.07, hz], [Math.PI / 2, 0, 0]), part(tube(0.36, 0.42, 0.42, 12), 0xc92f45, [hx, 0.25, hz - 1.5]), part(tube(0.35, 0.35, 0.05, 12), 0xf4ead8, [hx, 0.48, hz - 1.5]), part(tube(0.24, 0.19, 0.42, 12), 0x5b87b5, [hx + 1.05, 0.25, hz - 1.0]), part(tube(0.02, 0.035, 1.9, 5), 0xb98355, [hx + 0.42, 0.85, hz - 0.62], [0.95, 0, 0]), part(tube(0.006, 0.006, 1.2, 3), 0xffffff, [hx + 0.42, 0.72, hz + 0.13]));
    for (const [a, c] of [[0.3, 0xff9a5c], [-0.35, 0x9fc3e6]]) o.put(part(new THREE.ConeGeometry(0.13, 0.3, 4), c, [hx + 1.05 + a * 0.3, 0.56, hz - 1.0], [0, 0, Math.PI + a]));
    seats.push({ x: o.x + hx, z: o.z + hz - 1.45, y: 0.5, rot: 0, out: [o.x + hx - 1.2, o.z + hz - 1.4], view: { x: o.x + hx, z: o.z + hz }, dist: 9, label: "얼음낚시 하기", spot: "pond" });
    const jumper = add([part(ball(0.2, 10), 0xff9a5c, [0, 0, 0], [0, 0, 0], [0.6, 0.8, 1.5]), part(new THREE.ConeGeometry(0.17, 0.26, 6), 0xff9a5c, [0, 0, -0.38], [Math.PI / 2, 0, 0], [0.4, 1, 1])]);
    moving.push((t) => { const k = (t % 6) / 1.3; jumper.visible = k < 1; jumper.position.set(o.x + hx, o.y + Math.sin(k * Math.PI) * 1.7, o.z + hz + (k - 0.5) * 0.5); jumper.rotation.x = -1.3 + k * 2.6; });
  }

  // ── 눈밭 온천
  {
    const o = yard(place("spa")), R = 2.5; o.block(0, 0, R + 0.35);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 17; i++) { const a = ((i + ring / 2) / 17) * TAU, s = 0.42 + rand(i + ring * 40) * 0.2, r = R + ring * 0.45; o.put(part(new THREE.DodecahedronGeometry(s), [0x6f6b7c, 0x837e8f, 0x5d5a6b][i % 3], [Math.cos(a) * r, 0.2 - ring * 0.12, Math.sin(a) * r], [i, a, 0], [1.1, 0.95, 1.1])); if (ring && i % 2) o.put(part(ball(0.34, 9), SNOW, [Math.cos(a) * r, 0.42, Math.sin(a) * r], [0, 0, 0], [1.1, 0.4, 1.1])); }
    const water = new THREE.Mesh(new THREE.CircleGeometry(R + 0.1, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4fb3b8, emissive: 0x1d5a66, roughness: 0.15 })); water.position.set(o.x, o.y + 0.42, o.z); water.receiveShadow = true; scene.add(water);
    const yuzu = add(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = 0.35 + rand(i + 4) * 0.9; return part(ball(0.13, 9), i % 3 ? 0xffd23f : 0xffb52e, [Math.cos(a) * r, 0, Math.sin(a) * r]); })); yuzu.position.set(o.x, o.y + 0.45, o.z);
    const duck = add([part(ball(0.19, 10), 0xffdf5a, [0, 0.1, 0], [0, 0, 0], [0.9, 0.75, 1.2]), part(ball(0.12, 9), 0xffdf5a, [0, 0.3, 0.13]), part(new THREE.ConeGeometry(0.05, 0.12, 6), 0xff8a2b, [0, 0.29, 0.28], [Math.PI / 2, 0, 0])]);
    // 대나무 물길, 나무 바가지, 수건
    o.put(part(tube(0.11, 0.11, 1.7, 9), 0x7fa35a, [-0.2, 1.0, -R - 0.15], [Math.PI / 2 + 0.22, 0, 0]), part(tube(0.09, 0.11, 1.2, 9), 0x6a8c4a, [-0.2, 0.6, -R - 0.75]), part(tube(0.05, 0.07, 0.6, 7), 0xc9f0f2, [-0.2, 0.62, -R + 0.68]),
      part(tube(0.26, 0.22, 0.24, 14), 0xd9a566, [R + 0.75, 0.2, 1.2]), part(tube(0.22, 0.22, 0.02, 14), 0x4fb3b8, [R + 0.75, 0.3, 1.2]), part(box(0.8, 0.45, 0.5), 0xb98355, [R + 0.9, 0.22, -0.4]), part(box(0.5, 0.14, 0.34), 0xf7f1e9, [R + 0.8, 0.52, -0.4]), part(box(0.5, 0.12, 0.34), 0xf0a7b8, [R + 0.82, 0.64, -0.4]));
    for (const s of [-1, 1]) { o.put(part(tube(0.1, 0.12, 3, 8), 0x6b4632, [s * 1.35, 1.5, R + 1.5])); o.block(s * 1.35, R + 1.5, 0.2); o.glow(part(ball(0.27, 12), 0xff7a55, [s * 1.35, 2.2, R + 1.78], [0, 0, 0], [1, 1.25, 1])); o.bulb(s * 1.35, 2.2, R + 1.8, 0xff7a4a, 2.6); }
    o.put(part(box(3.6, 0.18, 0.24), 0x6b4632, [0, 2.95, R + 1.5]), part(box(3.9, 0.12, 0.5), SNOW, [0, 3.1, R + 1.5]));
    for (const s of [1, -1]) { const cloth = label("온천", 2, 0.8, "#2c4a7c", "#fff6e4", 62); cloth.position.set(o.x, o.y + 2.46, o.z + R + 1.5 + s * 0.01); cloth.rotation.y = s > 0 ? 0 : Math.PI; }
    lantern(o, -R - 0.9, 1.3); lantern(o, R + 0.7, -1.7); pools.push([o.x, o.z, 11]);
    for (const a of [-2.5, -1.57, -0.64, 3.0]) { const x = o.x + Math.cos(a) * 1.65, z = o.z + Math.sin(a) * 1.65; seats.push({ x, z, y: -0.18, rot: Math.atan2(o.x - x, o.z - z), out: [o.x + R + 1.5, o.z + 2.4], view: { x: o.x, z: o.z }, dist: 9.5, pitch: 0.42, reach: R + 3.6, label: "온천에 들어가기", leave: "나오기", spot: "spa" }); }
    const steam = rising(Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(rand(i + 8)) * R; return [o.x + Math.cos(a) * r, o.y + 0.5, o.z + Math.sin(a) * r, 2.6 + rand(i) * 1.2, 3.4, 0.1 + rand(i + 2) * 0.08]; }), 0xffffff, 0.42);
    moving.push((t) => { steam(t); yuzu.position.y = o.y + 0.45 + Math.sin(t * 1.3) * 0.03; yuzu.rotation.y = Math.sin(t * 0.15) * 0.8; duck.position.set(o.x + Math.cos(t * 0.25) * 0.95, o.y + 0.44 + Math.sin(t * 1.7) * 0.03, o.z + Math.sin(t * 0.25) * 0.95); duck.rotation.y = -t * 0.25; });
  }

  // ── 눈고양이 가족과 이글루
  {
    const o = yard(place("snowcats"));
    const snowcat = (x, z, s, rot, scarf, hat) => {
      const p = [part(ball(0.75, 16), 0xf6f9ff, [0, 0.62, 0], [0, 0, 0], [1, 0.9, 1]), part(ball(0.56, 16), 0xf6f9ff, [0, 1.62, 0]), part(new THREE.TorusGeometry(0.46, 0.12, 8, 18), scarf, [0, 1.2, 0], [Math.PI / 2, 0, 0]), part(box(0.2, 0.55, 0.1), scarf, [0.25, 0.92, 0.6], [-0.2, 0, 0.12]), part(new THREE.ConeGeometry(0.075, 0.34, 7), 0xff8a2b, [0, 1.58, 0.68], [Math.PI / 2, 0, 0]), part(new THREE.CapsuleGeometry(0.1, 0.6, 4, 8), 0xf6f9ff, [0.35, 0.55, -0.75], [-0.6, 0, -0.5])];
      for (const k of [-1, 1]) { p.push(part(new THREE.ConeGeometry(0.21, 0.42, 8), 0xf6f9ff, [k * 0.32, 2.14, 0], [0, 0, k * -0.3]), part(ball(0.065, 7), 0x2a2733, [k * 0.2, 1.74, 0.5]), part(tube(0.025, 0.035, 0.75, 5), 0x5b3a28, [k * 0.95, 1.0, 0.05], [0, 0, k * -1.05])); for (const w of [-0.12, 0.12]) p.push(part(tube(0.008, 0.008, 0.36, 3), 0x5b3a28, [k * 0.4, 1.52 + w * 0.5, 0.5], [0, k * 0.5, Math.PI / 2 + w * k])); }
      for (let i = 0; i < 3; i++) p.push(part(ball(0.05, 6), 0x2a2733, [0, 0.45 + i * 0.22, 0.73 - i * i * 0.025]));
      if (hat) p.push(part(tube(0.17, 0.17, 0.3, 14), hat, [0.03, 2.34, 0], [0, 0, -0.12]), part(tube(0.27, 0.27, 0.04, 14), hat, [0, 2.19, 0], [0, 0, -0.12]), part(tube(0.176, 0.176, 0.07, 14), 0xd8263c, [0.01, 2.25, 0], [0, 0, -0.12]));
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, s, s)); o.put(...p.map((g) => g.applyMatrix4(m))); o.block(x, z, 0.75 * s);
    };
    snowcat(-2.4, -1.2, 1.3, -0.8, 0xd8263c, 0x2c2a38); snowcat(0.3, 2.6, 1.05, -0.9, 0x3c6fc4); snowcat(1.7, 3.3, 0.62, -0.9, 0xf2b233);
    // 이글루: 눈 벽돌을 층층이
    const ix = 1.7, iz = -1.7, R = 2.1, face = Math.atan2(-1, 1.1); o.block(ix, iz, R + 0.2);
    for (let row = 0; row < 6; row++) { const a = (row + 0.5) * (Math.PI / 12), r = Math.cos(a) * R, y = Math.sin(a) * R, n = Math.max(5, Math.round(15 * Math.cos(a))); for (let i = 0; i < n; i++) { const b = ((i + (row % 2) / 2) / n) * TAU; o.put(part(box((TAU * r) / n - 0.05, 0.52, 0.34), (i + row) % 3 ? 0xf1f6ff : 0xdbe6f8, [ix + Math.sin(b) * r, y, iz + Math.cos(b) * r], [0, 0, 0]).translate(-ix - Math.sin(b) * r, -y, -iz - Math.cos(b) * r).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-a, b, 0, "YXZ"))).translate(ix + Math.sin(b) * r, y, iz + Math.cos(b) * r)); } }
    o.glow(part(ball(R - 0.2, 14), 0xffc67a, [ix, 0, iz]));
    const fx = Math.sin(face), fz = Math.cos(face); o.put(part(new THREE.TorusGeometry(0.78, 0.24, 8, 14, Math.PI), 0xf1f6ff, [ix + fx * (R + 0.45), 0, iz + fz * (R + 0.45)], [0, face, 0]), part(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 14, 1, true, Math.PI / 2, Math.PI), 0xdbe6f8, [0, 0, 0], [Math.PI / 2, 0, 0]).applyMatrix4(new THREE.Matrix4().makeRotationY(face).setPosition(ix + fx * R, 0, iz + fz * R)));
    o.glow(part(new THREE.CircleGeometry(0.74, 18, 0, Math.PI), 0xffb35a, [ix + fx * (R + 0.35), 0, iz + fz * (R + 0.35)], [0, face, 0])); o.bulb(ix + fx * (R + 0.7), 0.5, iz + fz * (R + 0.7), WARM, 3); pools.push([o.x + ix + fx * (R + 1.2), o.z + iz + fz * (R + 1.2), 6]);
    // 눈덩이 더미와 썰매
    for (const [x, y, z] of [[2.6, 0.22, 2.3], [3.05, 0.22, 2.2], [2.8, 0.22, 2.7], [2.82, 0.58, 2.42]]) o.put(part(ball(0.25, 10), 0xf6f9ff, [x, y, z]));
    o.put(part(box(0.75, 0.07, 1.6), 0xc92f45, [-2.6, 0.34, 1.9], [0, 0.7, 0]), ...[-1, 1].map((s) => part(tube(0.035, 0.035, 1.8, 5), GOLD, [s * 0.3, 0.1, 0], [Math.PI / 2, 0, 0]).applyMatrix4(new THREE.Matrix4().makeRotationY(0.7).setPosition(-2.6, 0, 1.9))));
    lantern(o, -3.6, 0.3); lantern(o, -0.9, 3.4); pools.push([o.x - 1, o.z + 1.4, 9]);
  }

  // ── 별 보는 자리
  {
    const o = yard(place("stars"));
    o.put(part(box(3.6, 0.07, 2.4), 0x34508a, [0, 0.04, 0])); for (let i = 0; i < 7; i++) o.put(part(box(0.12, 0.075, 2.4), 0xf4ead8, [-1.5 + i * 0.5, 0.041, 0])); for (let i = 0; i < 4; i++) o.put(part(box(3.6, 0.078, 0.1), 0xb8323f, [0, 0.042, -0.9 + i * 0.6]));
    for (const x of [-0.85, 0.55]) { o.put(part(tube(0.5, 0.55, 0.22, 16), x < 0 ? GOLD : 0xd98aa6, [x, 0.18, 0.1])); seats.push({ x: o.x + x, z: o.z + 0.1, y: 0.28, rot: Math.PI, out: [o.x + x, o.z + 1.9], up: 5, pitch: 0.05, dist: 5, reach: 3.4, label: "앉아서 하늘 보기", spot: "stars" }); }
    // 망원경
    const m = new THREE.Matrix4().makeRotationY(Math.PI + 0.35).setPosition(1.9, 0, -0.9);
    const p = [part(tube(0.15, 0.11, 1.5, 14), 0xf4ead8, [0, 1.62, 0.1], [1.0, 0, 0]), part(tube(0.18, 0.18, 0.2, 14), GOLD, [0, 1.98, 0.66], [1.0, 0, 0]), part(tube(0.07, 0.07, 0.3, 10), DARK, [0, 1.18, -0.6], [1.0, 0, 0])];
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; p.push(part(tube(0.03, 0.04, 1.6, 6).translate(0, -0.8, 0), 0x6b4632, [0, 1.55, 0], [0.38 * Math.cos(a), 0, 0.38 * Math.sin(a)])); }
    o.put(...p.map((g) => g.applyMatrix4(m))); o.block(1.9, -0.9, 0.4);
    lantern(o, -1.95, -0.8); o.put(part(tube(0.09, 0.08, 0.18, 10), 0xb8323f, [-0.15, 0.17, 0.3])); pools.push([o.x, o.z, 6]);
  }

  addPlay({ scene, quiet, glow, place, yard, lantern, string, mesh, add, box, ball, tube, seats, pools, moving, lit, flat, hear });

  // ── 마을 문
  {
    const o = yard({ x: 0, z: 40 });
    for (const s of [-1, 1]) { o.put(part(tube(0.24, 0.3, 4.4, 10), 0x6b4632, [s * 3.3, 2.2, 0]), part(ball(0.62, 10), SNOW, [s * 3.3, 0.05, 0], [0, 0, 0], [1, 0.5, 1]), part(new THREE.TorusGeometry(0.42, 0.13, 8, 18), 0x2f7a4f, [s * 3.3, 2.6, 0.32]), part(ball(0.13, 8), 0xd8263c, [s * 3.3, 2.2, 0.42])); o.block(s * 3.3, 0, 0.4);
      o.put(part(new THREE.ConeGeometry(0.62, 1.05, 4), 0x6b6e73, [s * 1.5, 5.75, 0], [0, Math.PI / 4, 0], [1, 1, 0.45]), part(new THREE.ConeGeometry(0.36, 0.66, 4), 0xf0a7b8, [s * 1.5, 5.62, 0.12], [0, Math.PI / 4, 0], [1, 1, 0.45])); o.glow(part(ball(0.2, 10), 0xffe0a0, [s * 2.45, 3.75, 0])); o.bulb(s * 2.45, 3.75, 0, WARM, 3.4); }
    o.put(part(box(7.4, 0.3, 0.4), 0x6b4632, [0, 4.25, 0]), part(box(5, 1.1, 0.24), 0xa8744a, [0, 4.8, 0]), part(box(5.3, 0.16, 0.42), SNOW, [0, 5.4, 0]));
    for (let i = 0; i <= 14; i++) { const x = -3.5 + i * 0.5; o.glow(part(ball(0.08, 7), PARTY[i % 5], [x, 4.05, 0.2])); o.bulb(x, 4.05, 0.2, PARTY[i % 5], 0.95); }
    for (const [text, s] of [["고양이 마을", 1], ["또 놀러 와", -1]]) { const f = label(text, 4.6, 0.86, "#a8744a", "#fff6e4", 70); f.position.set(0, o.y + 4.82, 40 + s * 0.13); f.rotation.y = s > 0 ? 0 : Math.PI; }
    pools.push([0, 40, 9]);
  }

  // ── 광장의 길잡이 표지판
  {
    const o = yard({ x: -3.4, z: 10.2 }), list = PLACES.filter((p) => p.r), H = 80, top = 0.5 + (list.length - 1) * 0.43; o.block(0, 0, 0.3);
    o.put(part(tube(0.09, 0.12, top + 0.3, 8), 0x6b4632, [0, top / 2 + 0.15, 0]), part(ball(0.2, 9), SNOW, [0, top + 0.32, 0], [0, 0, 0], [1, 0.6, 1]));
    const cv = document.createElement("canvas"), tex = new THREE.CanvasTexture(cv), faces = []; cv.width = 512; cv.height = H * list.length; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const draw = () => { const g = cv.getContext("2d"); g.fillStyle = "#b98355"; g.fillRect(0, 0, 512, cv.height); g.fillStyle = "#fff6e4"; g.textAlign = "center"; g.font = '58px "Do Hyeon", sans-serif'; list.forEach((p, i) => g.fillText(p.name, 256, i * H + 60, 480)); tex.needsUpdate = true; };
    draw(); document.fonts?.load('58px "Do Hyeon"', list.map((p) => p.name).join("")).then(draw).catch(() => {});
    list.forEach((p, i) => {
      const y = top - i * 0.43, dx = p.x - o.x, dz = p.z - o.z, turn = new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(0, y, 0); // 판의 +x가 그곳을 가리켜요
      o.put(...[part(box(1.9, 0.36, 0.08), 0xb98355, [0.75, 0, 0]), part(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 3), 0xb98355, [1.76, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 1]).translate(0, 0, 0), part(box(1.95, 0.05, 0.14), SNOW, [0.75, 0.2, 0])].map((g) => g.applyMatrix4(turn)));
      for (const s of [1, -1]) { const f = new THREE.PlaneGeometry(1.8, 0.3), uv = f.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / list.length); if (s < 0) f.rotateY(Math.PI); faces.push(f.translate(0.75, 0, s * 0.046).applyMatrix4(turn).translate(o.x, o.y, o.z)); }
    });
    scene.add(new THREE.Mesh(THREE.mergeGeometries(faces), new THREE.MeshBasicMaterial({ map: tex })));
  }

  // ── 트리를 도는 장난감 기차
  {
    obstacles.push({ x: 0, z: 0, r: 7.45 });
    for (const r of [7.12, 7.36]) still.push(part(new THREE.TorusGeometry(r, 0.022, 4, 90), 0x8a8fa3, [0, 0.07, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; still.push(part(box(0.4, 0.04, 0.09), 0x6b4632, [Math.cos(a) * 7.24, 0.04, Math.sin(a) * 7.24], [0, -a, 0])); }
    const wheels = () => [-1, 1].flatMap((s) => [-0.2, 0.2].map((z) => part(tube(0.09, 0.09, 0.05, 9), DARK, [s * 0.14, 0.16, z], [0, 0, Math.PI / 2])));
    const engine = [...wheels(), part(box(0.32, 0.1, 0.72), DARK, [0, 0.24, 0]), part(tube(0.15, 0.15, 0.46, 12), 0xc92f45, [0, 0.42, 0.14], [Math.PI / 2, 0, 0]), part(box(0.34, 0.42, 0.26), 0x2f7a4f, [0, 0.48, -0.22]), part(box(0.42, 0.06, 0.36), GOLD, [0, 0.72, -0.22]), part(tube(0.07, 0.05, 0.22, 9), GOLD, [0, 0.64, 0.26]), part(ball(0.055, 7), 0xffe9a0, [0, 0.46, 0.39])];
    const car = (c, load) => [...wheels(), part(box(0.34, 0.2, 0.56), c, [0, 0.32, 0]), ...load];
    const gift = (c, x, z) => [part(box(0.2, 0.2, 0.2), c, [x, 0.52, z]), part(box(0.21, 0.21, 0.05), 0xfff6e4, [x, 0.52, z])];
    const cars = [engine, car(0x3c6fc4, [...gift(0xd8263c, 0, 0.12), ...gift(0xf2b233, 0, -0.13)]), car(0xf2b233, [0, 1, 2].map((i) => part(ball(0.11, 9), [0xf06fa0, 0x6fb7ff, 0x7fd8a8][i], [0, 0.5, -0.17 + i * 0.17]))), car(0x2f7a4f, gift(0x9a6fd0, 0, 0)), car(0xc92f45, [part(ball(0.17, 10), 0xf4ead8, [0, 0.5, 0.02]), part(new THREE.ConeGeometry(0.07, 0.14, 7), 0xf4ead8, [-0.08, 0.66, 0.02]), part(new THREE.ConeGeometry(0.07, 0.14, 7), 0xf4ead8, [0.08, 0.66, 0.02])])].map((g) => add(g));
    moving.push((t) => cars.forEach((m, i) => { const a = t * 0.16 - i * 0.098; m.position.set(Math.cos(a) * 7.24, Math.sin(t * 14 + i) * 0.006, Math.sin(a) * 7.24); m.rotation.y = -a; }));
  }

  // ── 집: 문에 리스, 마당에 작은 살림. 창문 불은 주민이 온 집만 켜져야 해서 등불은 달지 않아요
  const smoke = [];
  for (const h of houses) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(h.x, h.y, h.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.rot), new THREE.Vector3(h.s, h.s, h.s));
    const p = [part(new THREE.TorusGeometry(0.2, 0.07, 6, 14), 0x2f7a4f, [0.75, 1.2, 1.76]), part(ball(0.06, 6), 0xd8263c, [0.75, 1.02, 1.83]), part(box(1.2, 0.05, 0.75), 0x7a5a48, [0.75, 0.06, 2.15])];
    const x = -0.9;
    if (h.i % 4 === 0) for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) p.push(part(tube(0.12, 0.12, 0.7, 7), i % 2 ? 0x8a5f42 : WOOD, [x - 0.4 + (i + r / 2) * 0.25, 0.14 + r * 0.21, 2.15], [Math.PI / 2, 0, 0]));
    else if (h.i % 4 === 1) for (const s of [0, 1]) p.push(part(tube(0.2, 0.15, 0.3, 10), 0xb0563f, [x + s * 0.7, 0.18, 2.15]), part(new THREE.ConeGeometry(0.3, 0.75, 8), 0x3d6b5a, [x + s * 0.7, 0.7, 2.15]), part(ball(0.09, 7), GOLD, [x + s * 0.7, 1.1, 2.15]));
    else if (h.i % 4 === 2) for (const [dx, w, c, r] of [[-0.35, 0.42, 0x3c6fc4, 0xfff6e4], [0.15, 0.55, 0xd8263c, GOLD], [0.62, 0.34, 0x7fbf8a, 0xd8263c]]) p.push(part(box(w, w, w), c, [x + dx, w / 2 + 0.03, 2.15]), part(box(w + 0.02, w + 0.02, 0.09), r, [x + dx, w / 2 + 0.03, 2.15]), part(box(0.09, w + 0.02, w + 0.02), r, [x + dx, w / 2 + 0.03, 2.15]));
    else p.push(part(ball(0.33, 11), 0xf6f9ff, [x, 0.28, 2.2]), part(ball(0.22, 11), 0xf6f9ff, [x, 0.72, 2.2]), part(new THREE.ConeGeometry(0.08, 0.17, 6), 0xf6f9ff, [x - 0.12, 0.95, 2.2]), part(new THREE.ConeGeometry(0.08, 0.17, 6), 0xf6f9ff, [x + 0.12, 0.95, 2.2]), part(new THREE.ConeGeometry(0.03, 0.14, 5), 0xff8a2b, [x, 0.7, 2.46], [Math.PI / 2, 0, 0]));
    still.push(...p.map((g) => g.applyMatrix4(m)));
    const c = new THREE.Vector3(1, 4.6, -0.6).applyMatrix4(m); for (let i = 0; i < 5; i++) smoke.push([c.x, c.y, c.z, 3.8, 2.5, 0.09 + rand(h.i) * 0.03]);
  }
  const puff = rising(smoke, 0xe8ecff, 0.42); moving.push((t) => puff(t));

  // ── 눈 덮인 열매 덤불
  const bush = [part(ball(0.5, 9), 0x3f6b55, [0, 0.3, 0], [0, 0, 0], [1.1, 0.8, 1]), part(ball(0.36, 9), 0x4a7a60, [0.42, 0.24, 0.12]), part(ball(0.42, 9), SNOW, [-0.02, 0.5, 0], [0, 0, 0], [1.05, 0.5, 0.95])];
  for (let i = 0; i < 10; i++) { const a = rand(i + 70) * TAU; bush.push(part(ball(0.055, 6), 0xd8263c, [Math.cos(a) * 0.5, 0.2 + rand(i + 12) * 0.25, Math.sin(a) * 0.46])); }
  const shrubs = []; for (let i = 0; i < 500 && shrubs.length < 70; i++) { const a = rand(i + 1500) * TAU, r = 12 + rand(i + 2500) * 32, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 4.6 && free(x, z, 0.7) && shrubs.every((s) => Math.hypot(s[0] - x, s[1] - z) > 1.8)) shrubs.push([x, z]); }
  const shrubMesh = new THREE.InstancedMesh(flat(bush), solid, shrubs.length), O = new THREE.Object3D();
  shrubs.forEach(([x, z], i) => { O.position.set(x, heightAt(x, z), z); O.rotation.set(0, i, 0); O.scale.setScalar(0.7 + rand(i + 33) * 0.6); O.updateMatrix(); shrubMesh.setMatrixAt(i, O.matrix); });
  shrubMesh.receiveShadow = true; scene.add(shrubMesh);

  // ── 오로라와 하늘로 올라가는 풍등
  const veil = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader: "uniform float t; varying vec2 v; void main(){ v=uv; vec3 p=position; p.z+=sin(p.x*.045+t*.12)*13.+sin(p.x*.11-t*.17)*4.; p.y+=sin(p.x*.03+t*.09)*5.; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }",
    fragmentShader: `uniform float t,k; varying vec2 v; void main(){ float ray=.55+.25*sin(v.x*70.+t*.5)+.2*sin(v.x*173.-t*.8);
      float a=smoothstep(0.,.08,v.y)*pow(1.-v.y,1.7)*ray*smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x);
      vec3 c=mix(vec3(.18,.95,.6),vec3(.5,.35,1.),smoothstep(.05,.75,v.y+.15*sin(v.x*9.+t*.2))); gl_FragColor=vec4(c*a*k*.62,1.); }` });
  for (const [y, z, w, h, r] of [[34, -150, 250, 52, 0.1], [46, -172, 230, 46, -0.25]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 90, 1).translate(0, h / 2, 0), veil); m.position.set(0, y, z); m.rotation.y = r; m.frustumCulled = false; scene.add(m); }
  const SKY = 26, lamps = new THREE.InstancedMesh(flat([part(tube(0.42, 0.3, 0.8, 10), 0xffa94d, [0, 0, 0]), part(ball(0.42, 10), 0xffc676, [0, 0.38, 0], [0, 0, 0], [1, 0.45, 1]), part(tube(0.2, 0.2, 0.05, 8), 0xfff0b8, [0, -0.42, 0])]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), SKY);
  lamps.frustumCulled = false; scene.add(lamps);
  moving.push((t, dim) => {
    veil.uniforms.t.value = t; veil.uniforms.k.value = 1 - dim; lamps.visible = dim < 0.7;
    for (let i = 0; i < SKY; i++) {
      const k = (t * 0.011 + rand(i + 400)) % 1, a = rand(i + 420) * TAU, r = 20 + rand(i + 440) * 26 + k * 12;
      O.position.set(Math.cos(a) * r + Math.sin(t * 0.2 + i) * 1.5, 7 + k * 46, Math.sin(a) * r - 10 + Math.cos(t * 0.17 + i) * 1.5); O.rotation.set(Math.sin(t * 0.8 + i) * 0.08, i, Math.cos(t * 0.7 + i) * 0.08);
      O.scale.setScalar(Math.max(0.001, smooth(0, 0.06, k) * (1 - smooth(0.85, 1, k)) * (1 - dim))); O.updateMatrix(); lamps.setMatrixAt(i, O.matrix);
    }
    lamps.instanceMatrix.needsUpdate = true;
  });

  add(still); add(bright, lit);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: 0x1d2030 })));
  const halos = addHalos(scene, glow, bulbs), puddles = addPools(scene, glow, pools);

  function update(t, dim, eye) { // dim: 0 밤, 1 낮. eye: 카메라 자리
    halos.material.opacity = 0.95 - dim * 0.7; puddles.material.opacity = 0.42 * (1 - dim);
    for (const f of moving) f(t, dim, eye);
  }
  update(0, 0);
  return { update, seats, onIce: (x, z) => Math.hypot(x - pond.x, z - pond.z) < ICE - 0.2 };
}
