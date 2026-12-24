// 탈거리와 폭죽: 대관람차, 눈썰매, 캣타워 전망대, 폭죽 놀이터. cozy.js가 자리와 도구를 넘겨줘요. 릴스 화면에는 쓰지 않아요.
import * as THREE from "./three.min.js";
import { heightAt, part, rand, selfLit, smooth } from "./village.js";
import { addHalos } from "./xmas.js";
import { justNow } from "./sound.js";

const TAU = Math.PI * 2, WARM = 0xffc46b, SNOW = 0xf4f7ff, WOOD = 0x7a5138, CREAM = 0xf4ead8, RED = 0xc92f45, GOLD = 0xf6c453, INK = 0x2a2733, PINK = 0xf0a7b8;
const PARTY = [0xffd27a, 0xff5a4a, 0x6fe08a, 0x5ab4ff, 0xff7ac0];

// ── 눈썰매 길. 언덕 꼭대기 탑에서 서쪽 들판까지 내려가요
export const RIDE = 11; // 내려가는 데 걸리는 초
const run = new THREE.CatmullRomCurve3([[8, -40.5], [0, -43], [-10, -42], [-18, -36], [-21, -30.5], [-27, -27.5], [-34, -29]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const hop = (k, at) => Math.exp(-(((k - at) / 0.03) ** 2));
const lift = (k) => 0.12 + 3.6 * (1 - smooth(0.03, 0.22, k)) + 0.7 * (hop(k, 0.56) + hop(k, 0.74)); // 땅에서 뜬 높이: 탑, 둔덕 두 개
const point = (k) => { const p = run.getPointAt(k); p.y = heightAt(p.x, p.z) + lift(k); return p; };
export function sledAt(age) {
  const u = Math.min(1, Math.max(0, age / RIDE)), k = u * 0.4 + smooth(0, 1, u) * 0.6, p = point(k), a = point(Math.min(k, 0.99)), b = point(Math.min(k, 0.99) + 0.01);
  return { x: p.x, y: p.y, z: p.z, rot: Math.atan2(b.x - a.x, b.z - a.z), tilt: -Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) };
}

// ── 폭죽 모양. 가운데에서 퍼져 나갈 방향들이에요
const arc = (n, f) => Array.from({ length: n }, (_, i) => f(i / n, i));
const line = (n, a, b) => arc(n, (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0]);
const SHAPES = [
  arc(110, (k, i) => { const y = 1 - 2 * k, r = Math.sqrt(1 - y * y), a = i * 2.4; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), // 둥근 꽃
  [...arc(46, (k) => { const a = 2.2 + k * (TAU - 1.26); return [Math.cos(a) * 0.9, Math.sin(a) * 0.76, 0]; }), ...line(8, [-0.53, 0.61], [-0.2, 0.74]), ...line(8, [0.2, 0.74], [0.53, 0.61]),
    ...[-1, 1].flatMap((s) => [...line(9, [s * 0.86, 0.2], [s * 0.74, 1.15]), ...line(9, [s * 0.74, 1.15], [s * 0.24, 0.74]), ...arc(6, (k) => [s * 0.36 + Math.cos(k * TAU) * 0.06, 0.08 + Math.sin(k * TAU) * 0.11, 0]), ...line(6, [0, -0.2], [s * 0.2, -0.32]), ...line(5, [s * 0.55, -0.12], [s * 1.15, -0.06]), ...line(5, [s * 0.55, -0.25], [s * 1.12, -0.36])])], // 고양이 얼굴
  arc(80, (k) => { const a = k * TAU; return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16, 0]; }), // 하트
  [...arc(50, (k) => [Math.cos(k * TAU) * 0.8 - 0.2, Math.sin(k * TAU) * 0.48, 0]), ...line(10, [0.6, 0], [1.1, 0.45]), ...line(10, [0.6, 0], [1.1, -0.45]), ...line(10, [1.1, 0.45], [1.1, -0.45]), ...arc(6, (k) => [-0.62 + Math.cos(k * TAU) * 0.05, 0.12 + Math.sin(k * TAU) * 0.05, 0])], // 물고기
];

export function addPlay({ scene, quiet, glow, place, yard, lantern, string, mesh, add, box, ball, tube, seats, pools, moving, lit, flat, hear }) {
  const thick = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), O = new THREE.Object3D(), soft = selfLit(thick.clone(), 0.3); // 밤에도 색이 보이게
  const show = (o, list, m) => { const g = add(list.map((g) => g.applyMatrix4(m).translate(o.x, o.y, o.z)), soft); g.castShadow = g.receiveShadow = true; };
  const cone = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s), ring = (r, w, s = 24) => new THREE.TorusGeometry(r, w, 8, s);

  // ── 고양이 대관람차
  {
    const o = yard(place("wheel")), R = 5.2, H = 8.1, N = 8, SPIN = 0.16, face = Math.atan2(-o.x, -o.z), c = Math.cos(face), s = Math.sin(face);
    const turn = new THREE.Matrix4().makeRotationY(face), at = (x, z) => [x * c + z * s, -x * s + z * c]; // 앞(+z)이 마을을 봐요
    const base = [part(tube(3.4, 3.6, 0.25, 36), CREAM, [0, 0.12, 0]), part(ring(3.5, 0.07, 40), GOLD, [0, 0.25, 0], [Math.PI / 2, 0, 0])];
    for (const z of [-1.75, 1.75]) {
      for (const x of [-1, 1]) base.push(part(tube(0.13, 0.18, Math.hypot(H, 2.9), 10), CREAM, [x * 1.45, H / 2, z], [0, 0, x * Math.atan2(2.9, H)]));
      base.push(part(box(2.4, 0.16, 0.16), CREAM, [0, 3.2, z]));
    }
    base.push(part(tube(0.22, 0.22, 4, 14), GOLD, [0, H, 0], [Math.PI / 2, 0, 0]));
    // 가운데 고양이 얼굴
    base.push(part(ball(0.85, 22), CREAM, [0, H, 1.95], [0, 0, 0], [1.12, 0.95, 0.45]));
    for (const k of [-1, 1]) base.push(part(cone(0.34, 0.62), CREAM, [k * 0.55, H + 0.82, 1.95], [0, 0, k * -0.35], [1, 1, 0.6]), part(new THREE.CapsuleGeometry(0.06, 0.12, 4, 8), INK, [k * 0.32, H + 0.08, 2.32]), part(ball(0.12, 10), PINK, [k * 0.55, H - 0.15, 2.27], [0, 0, 0], [1, 0.6, 0.3]), part(new THREE.TorusGeometry(0.09, 0.025, 6, 10, Math.PI), INK, [k * 0.09, H - 0.12, 2.34], [0, 0, Math.PI]));
    show(o, base, turn); o.block(0, 0, 3.4);
    for (const x of [-2.6, 2.6]) lantern(o, ...at(x, 3.9));
    const frame = [], lamps = [], halos = [];
    for (const z of [-1.25, 1.25]) {
      frame.push(part(ring(R, 0.09, 56), RED, [0, 0, z]), part(ring(R * 0.55, 0.05, 40), GOLD, [0, 0, z]));
      for (let i = 0; i < N; i++) { const a = (i / N) * TAU; frame.push(part(box(R, 0.1, 0.08), CREAM, [Math.cos(a) * R / 2, Math.sin(a) * R / 2, z], [0, 0, a])); }
      for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, p = [Math.cos(a) * R, Math.sin(a) * R, z * 1.12]; lamps.push(part(ball(0.09, 7), PARTY[i % 5], p)); halos.push([...p, PARTY[i % 5], 1.4]); }
    }
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU; frame.push(part(tube(0.05, 0.05, 2.5, 7), GOLD, [Math.cos(a) * R, Math.sin(a) * R, 0], [Math.PI / 2, 0, 0])); }
    const spin = new THREE.Group(); spin.position.set(o.x, o.y + H, o.z); spin.rotation.order = "YXZ"; spin.rotation.y = face; spin.add(mesh(frame, soft), mesh(lamps, lit), addHalos(scene, glow, halos)); scene.add(spin);
    // 지붕이 고양이 얼굴인 칸
    const cabin = [part(new THREE.SphereGeometry(0.98, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), 0xffffff, [0, -1.45, 0], [0, 0, 0], [1, 0.9, 1]), part(tube(0.72, 0.72, 0.06, 18), CREAM, [0, -2.05, 0]), part(ring(0.98, 0.07), 0xfff6e4, [0, -1.45, 0], [Math.PI / 2, 0, 0]),
      part(new THREE.SphereGeometry(1.05, 22, 9, 0, TAU, 0, Math.PI / 2), 0xffffff, [0, -0.1, 0], [0, 0, 0], [1, 0.85, 1])];
    for (const k of [-1, 1]) cabin.push(part(tube(0.04, 0.04, 1.4, 6), 0xfff6e4, [k * 0.97, -0.77, 0]), part(cone(0.32, 0.58), 0xffffff, [k * 0.58, 0.72, 0], [0, 0, k * -0.4], [1, 1, 0.65]), part(cone(0.19, 0.36), PINK, [k * 0.57, 0.69, 0.12], [0, 0, k * -0.4], [1, 1, 0.6]),
      part(new THREE.CapsuleGeometry(0.055, 0.1, 4, 8), INK, [k * 0.32, 0.28, 0.9], [-0.4, k * 0.3, 0]), part(new THREE.TorusGeometry(0.07, 0.022, 6, 10, Math.PI), INK, [k * 0.07, 0.12, 1.02], [0, 0, Math.PI]));
    const cabins = new THREE.InstancedMesh(flat(cabin), soft, N); cabins.castShadow = true; cabins.frustumCulled = false; scene.add(cabins);
    [0xffa56b, 0x8fc4ff, 0xffe08a, 0xff9fc2, 0x93dfb5, 0xc3adff, 0xfff1dc, 0x9a9aa6].forEach((k, i) => cabins.setColorAt(i, new THREE.Color(k)));
    const angle = (i, t) => (i / N) * TAU + t * SPIN, where = (i, t) => { const [x, z] = at(Math.cos(angle(i, t)) * R, 0); return { x: o.x + x, y: o.y + H + Math.sin(angle(i, t)) * R, z: o.z + z }; };
    const [ex, ez] = at(0, 4.8), out = [o.x + ex, o.z + ez]; let mine = null;
    seats.push({ x: o.x, z: o.z, y: 0, rot: face, out, near: { x: o.x, z: o.z, r: 6.4 }, dist: 9, air: true, label: "대관람차 타기", leave: "내리기", spot: "wheel",
      begin(t) { mine = 0; for (let i = 1; i < N; i++) if (Math.sin(angle(i, t)) < Math.sin(angle(mine, t))) mine = i; }, end() { mine = null; }, // 가장 낮은 칸에 타요
      move(t) { if (mine === null) return Object.assign(this, { x: o.x, z: o.z }); const p = where(mine, t); Object.assign(this, { x: p.x, z: p.z, y: p.y - 2.02 - heightAt(p.x, p.z) }); } });
    pools.push([o.x, o.z, 15]);
    moving.push((t, dim) => {
      spin.rotation.z = t * SPIN; spin.children[2].material.opacity = 0.95 - dim * 0.7;
      for (let i = 0; i < N; i++) { const p = where(i, t); O.position.set(p.x, p.y, p.z); O.rotation.set(0, face, Math.sin(t * 1.1 + i * 2) * 0.04, "YXZ"); O.updateMatrix(); cabins.setMatrixAt(i, O.matrix); }
      cabins.instanceMatrix.needsUpdate = true;
    });
  }

  // ── 눈썰매
  {
    const o = yard(place("sled")), N = 110, pts = Array.from({ length: N + 1 }, (_, i) => point(i / N)), sides = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z); return [(b.z - a.z) / d, -(b.x - a.x) / d]; });
    const strip = (a, b, color) => { // 길을 따라 이어 붙인 띠. a, b는 [옆으로, 위로]
      const pos = [], idx = []; pts.forEach((p, i) => { for (const [w, h] of [a, b]) pos.push(p.x + sides[i][0] * w, p.y + h, p.z + sides[i][1] * w); if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); });
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return part(g, color, [0, 0, 0]);
    };
    const track = [strip([-0.8, 0], [0.8, 0], 0xa9d2ee)];
    for (const s of [-1, 1]) track.push(strip([s * 0.8, 0], [s * 1.05, 0.42], SNOW), strip([s * 1.05, 0.42], [s * 1.35, 0.36], SNOW), strip([s * 1.35, 0.36], [s * 1.6, -0.35], 0xdbe6f8));
    add(track, thick);
    pts.forEach((p, i) => {
      if (i % 5 === 0) quiet.push({ x: p.x, z: p.z, r: 1.6 }); // 산책하는 주민은 길을 비켜 가요
      const [sx, sz] = sides[i], high = p.y - heightAt(p.x, p.z);
      if (i % 5 === 0 && high > 0.8) for (const s of [-1, 1]) for (let k = 0; k * 0.4 < high; k++) o.put(part(tube(0.1, 0.1, 0.4, 8), k % 2 ? RED : 0xfff6e4, [p.x + sx * s * 1.1 - o.x, heightAt(p.x, p.z) - o.y + 0.1 + k * 0.4, p.z + sz * s * 1.1 - o.z])); // 지팡이 사탕 기둥
      if (i % 9 === 4) { const s = i % 2 ? 1 : -1, x = p.x + sx * s * 1.9, z = p.z + sz * s * 1.9; lantern(o, x - o.x, z - o.z, heightAt(x, z) - o.y); }
    });
    // 출발 탑: 고양이 귀가 달린 문, 계단
    const p = pts[0], x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, m = new THREE.Matrix4().makeRotationY(sledAt(0).rot).setPosition(x, y, z), top = [part(box(2.9, 0.16, 2.2), 0xb98355, [0, -0.1, -0.7])];
    for (const s of [-1, 1]) {
      top.push(part(tube(0.12, 0.14, y + 2.7, 8), WOOD, [s * 1.45, (2.7 - y) / 2, 0.3]), part(tube(0.12, 0.14, y + 0.9, 8), WOOD, [s * 1.35, (0.9 - y) / 2, -1.7]), part(box(0.1, 0.1, 2), 0xb98355, [s * 1.4, 0.75, -0.7]));
      top.push(part(cone(0.5, 0.9, 4), 0xe9a25e, [s * 0.95, 3.4, 0.3], [0, Math.PI / 4, 0], [1, 1, 0.5]), part(cone(0.28, 0.52, 4), PINK, [s * 0.95, 3.3, 0.45], [0, Math.PI / 4, 0], [1, 1, 0.5]), ...[0.5, 0.1].flatMap((f) => [part(ball(0.11, 10), INK, [s * 0.6, 2.72, f], [0, 0, 0], [0.8, 1.2, 0.5]), part(new THREE.TorusGeometry(0.1, 0.028, 6, 10, Math.PI), INK, [s * 0.1, 2.55, f], [0, 0, Math.PI])])); // 얼굴은 앞뒤에
    }
    top.push(part(box(3.3, 0.85, 0.36), 0xe9a25e, [0, 2.65, 0.3]), part(box(3.4, 0.12, 0.5), SNOW, [0, 3.1, 0.3]));
    for (let i = 0; i < 9; i++) top.push(part(box(1.5, 0.1, 0.36), 0xb98355, [0, -0.3 - (i * y) / 9.5, -2 - i * 0.24]));
    show(o, top, m); o.block(x, z, 1.9);
    // 도착: 폭신한 눈 더미와 깃발
    const e = pts[N], [sx, sz] = sides[N];
    for (let i = 0; i < 7; i++) { const w = (i - 3) * 0.55; o.put(part(ball(0.5 + rand(i) * 0.2, 11), SNOW, [e.x - sz * -1.7 + sx * w - o.x, heightAt(e.x, e.z) + 0.15 - o.y, e.z + sx * -1.7 + sz * w - o.z])); }
    const flags = [-1, 1].map((s) => { const x = e.x + sx * s * 1.9, z = e.z + sz * s * 1.9, y = heightAt(x, z) - o.y; o.put(part(tube(0.06, 0.08, 2.8, 7), 0xfff6e4, [x - o.x, y + 1.4, z - o.z]), part(ball(0.14, 8), GOLD, [x - o.x, y + 2.85, z - o.z])); return [x - o.x, y + 2.7, z - o.z]; });
    string(o, flags[0], flags[1], 0.35, 1.2);
    pools.push([p.x, p.z, 9], [e.x, e.z, 9]);
    // 썰매
    const parts = [part(box(1, 0.1, 1.7), RED, [0, 0.24, 0]), part(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 20, 1, false, -Math.PI / 2, Math.PI), RED, [0, 0.24, 0.85]), part(box(0.8, 0.08, 0.9), CREAM, [0, 0.32, -0.25]), part(ball(0.36, 14), 0xffb46b, [0, 0.42, 1.12], [0, 0, 0], [1.1, 0.9, 0.7])];
    for (const s of [-1, 1]) parts.push(part(tube(0.045, 0.045, 2.1, 6), GOLD, [s * 0.38, 0.06, 0.05], [Math.PI / 2, 0, 0]), part(tube(0.035, 0.035, 0.24, 5), GOLD, [s * 0.38, 0.15, 0.6]), part(tube(0.035, 0.035, 0.24, 5), GOLD, [s * 0.38, 0.15, -0.6]), part(cone(0.13, 0.26), 0xffb46b, [s * 0.23, 0.78, 1.12], [0, 0, s * -0.3], [1, 1, 0.6]), part(ball(0.04, 7), INK, [s * 0.13, 0.48, 1.36]));
    const car = add(parts, soft); car.rotation.order = "YXZ"; let from = null;
    const now = (t) => sledAt(from === null ? 0 : t - from);
    seats.push({ x: p.x, z: p.z, y: 0, rot: 0, tilt: 0, near: { x: p.x, z: p.z, r: 5.4 }, dist: 7.5, pitch: 0.34, air: true, chase: true, label: "눈썰매 타기", leave: "내리기", spot: "sled",
      get out() { const a = from === null ? 0 : this.rot; return [this.x + Math.cos(a) * 2.2, this.z - Math.sin(a) * 2.2]; },
      begin(t, calm) { from = calm ? t - RIDE : t; }, over: (t) => t - from > RIDE + 0.7, end() { from = null; }, // 움직임 줄이기를 켠 기기는 바로 도착해요
      move(t) { const q = now(t); Object.assign(this, { x: q.x, z: q.z, rot: q.rot, tilt: q.tilt, y: q.y + 0.3 - heightAt(q.x, q.z) }); } });
    moving.push((t) => { const q = now(t); car.position.set(q.x, q.y, q.z); car.rotation.set(q.tilt, q.rot, 0); });
  }

  // ── 캣타워 전망대
  {
    const o = yard(place("tower")), TOP = 6.2, rot = Math.atan2(-o.x, -o.z), turn = new THREE.Matrix4().makeRotationY(rot), p = [];
    const post = (x, z, y, h) => { for (let i = 0; i * 0.2 < h; i++) p.push(part(tube(0.24, 0.24, 0.2, 12), i % 2 ? 0xe3c08c : 0xc99f66, [x, y + 0.1 + i * 0.2, z])); }; // 스크래처 끈
    const deck = (x, z, y, r, c) => p.push(part(tube(r, r, 0.24, 28), c, [x, y, z]), part(ring(r, 0.13, 28), CREAM, [x, y, z], [Math.PI / 2, 0, 0]));
    deck(0, 0, 0.14, 2.7, 0xd98aa6); post(-1.3, -0.6, 0.2, TOP - 0.3); post(1.3, -0.6, 0.2, 3.8); post(0.2, 1.2, 0.2, 1.9);
    deck(0.3, 1.1, 2.2, 1.1, 0x8fc4ff); deck(1.2, -0.5, 4.1, 1.3, 0x93dfb5); deck(-0.9, -0.4, TOP, 1.5, 0xffb46b);
    for (const k of [-1, 1]) p.push(part(cone(0.42, 0.8), 0xffb46b, [-0.9 + k * 0.85, TOP + 0.45, -1.5], [-0.15, 0, k * -0.25], [1, 1, 0.5]), part(cone(0.24, 0.46), PINK, [-0.9 + k * 0.85, TOP + 0.4, -1.4], [-0.15, 0, k * -0.25], [1, 1, 0.5])); // 꼭대기 귀
    p.push(part(box(1.6, 1.3, 1.5), CREAM, [1.25, 0.9, -0.7]), part(tube(0.46, 0.46, 0.05, 22), INK, [1.25, 0.9, 0.06], [Math.PI / 2, 0, 0]), part(ring(0.48, 0.06), RED, [1.25, 0.9, 0.07])); // 숨숨집
    for (const [x, y, z, r] of [[0.3, 2.36, 1.1, 0.7], [1.2, 4.26, -0.5, 0.85]]) p.push(part(ball(r, 14), 0xfff6e4, [x, y, z], [0, 0, 0], [1, 0.22, 1]));
    // 커다란 털실 뭉치
    for (const [x, z, r, c] of [[-2.2, 2.5, 0.85, 0xf06fa0], [-3.2, 1.3, 0.55, 0x5ab4ff], [2.9, 1.7, 0.6, GOLD]]) {
      p.push(part(ball(r, 18), c, [x, r * 0.92, z])); for (let i = 0; i < 6; i++) p.push(part(ring(r * 0.99, 0.035, 26), i % 2 ? c : 0xfff6e4, [x, r * 0.92, z], [i * 0.5, i * 0.7, 0])); const [bx, bz] = new THREE.Vector3(x, 0, z).applyMatrix4(turn).toArray().filter((_, i) => i !== 1); o.block(bx, bz, r);
    }
    p.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-2.9, 0.06, 2.8], [-1.8, 0.06, 3.7], [-0.4, 0.06, 3.1], [0.9, 0.06, 3.9]].map((v) => new THREE.Vector3(...v))), 30, 0.05, 5), 0xf06fa0, [0, 0, 0]));
    show(o, p, turn); o.block(0, 0, 2.6);
    const at = (x, z) => [o.x + x * Math.cos(rot) + z * Math.sin(rot), o.z - x * Math.sin(rot) + z * Math.cos(rot)], [x, z] = at(-0.9, -0.3), [tx, tz] = at(1.9, 0.5);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, [bx, bz] = at(-0.9 + Math.cos(a) * 1.6, -0.4 + Math.sin(a) * 1.6); o.glow(part(ball(0.08, 7), PARTY[i % 5], [bx - o.x, TOP + 0.1, bz - o.z])); o.bulb(bx - o.x, TOP + 0.1, bz - o.z, PARTY[i % 5], 1.2); }
    seats.push({ x, z, y: TOP + 0.12, rot, out: at(0, 4.9), near: { x: o.x, z: o.z, r: 5.4 }, dist: 9, air: true, label: "꼭대기에 올라가기", leave: "내려오기", spot: "tower" });
    // 대롱대롱 생쥐 장난감
    const mouse = add([part(tube(0.012, 0.012, 1.5, 4), CREAM, [0, -0.75, 0]), part(ball(0.2, 12), 0xb9b6c6, [0, -1.6, 0], [0, 0, 0], [0.8, 1.2, 0.8]), part(tube(0.02, 0.02, 0.5, 4), PINK, [0, -2.05, 0]), ...[-1, 1].map((s) => part(ball(0.09, 8), PINK, [s * 0.14, -1.42, 0]))]); mouse.position.set(tx, o.y + 4, tz);
    lantern(o, ...at(-2.6, -1.6).map((v, i) => v - (i ? o.z : o.x))); pools.push([o.x, o.z, 11]);
    moving.push((t) => mouse.rotation.set(Math.sin(t * 1.6) * 0.35, 0, Math.cos(t * 1.3) * 0.2));
  }

  // ── 폭죽 놀이터
  {
    const o = yard(place("boom")), rot = Math.atan2(-o.x, -o.z), turn = new THREE.Matrix4().makeRotationY(rot), p = [], at = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(turn);
    p.push(part(box(4, 0.3, 1.1), WOOD, [0, 0.15, 1.4]));
    for (let i = 0; i < 5; i++) { // 고양이 발사대
      const x = -1.6 + i * 0.8, c = [0xffa56b, 0x8fc4ff, GOLD, 0xff9fc2, 0x93dfb5][i];
      p.push(part(tube(0.27, 0.27, 1, 16), c, [x, 0.8, 1.4]), part(ring(0.27, 0.05, 18), 0xfff6e4, [x, 1.3, 1.4], [Math.PI / 2, 0, 0]), part(tube(0.24, 0.24, 0.02, 14), INK, [x, 1.31, 1.4]));
      for (const s of [-1, 1]) p.push(part(cone(0.1, 0.22), c, [x + s * 0.18, 1.43, 1.4], [0, 0, s * -0.2], [1, 1, 0.6]), part(ball(0.04, 7), INK, [x + s * 0.1, 0.95, 1.15]));
    }
    p.push(part(box(2, 0.14, 0.6), 0xb98355, [0, 0.5, -0.9]), ...[-0.8, 0.8].map((x) => part(box(0.14, 0.5, 0.5), WOOD, [x, 0.25, -0.9]))); // 구경하는 긴 의자
    for (const [x, z, w, c] of [[2.4, 0.3, 0.7, 0x3c6fc4], [2.9, -0.4, 0.5, RED], [-2.5, 0.2, 0.6, 0x2f7a4f]]) p.push(part(box(w, w, w), c, [x, w / 2, z]), part(box(w + 0.02, w + 0.02, 0.12), GOLD, [x, w / 2, z]), part(box(0.12, w + 0.02, w + 0.02), GOLD, [x, w / 2, z]));
    show(o, p, turn);
    for (const x of [-1.5, 0, 1.5]) { const v = at(x, 1.4); o.block(v.x, v.z, 0.6); }
    for (const x of [-2.6, 2.6]) { const v = at(x, 1.6); lantern(o, v.x, v.z); }
    pools.push([o.x, o.z, 9]);
    const a = at(0, -0.85), b = at(0, -2.6), gun = at(0, 1.4); let fired = null;
    seats.push({ x: o.x + a.x, z: o.z + a.z, y: 0.52, rot, out: [o.x + b.x, o.z + b.z], near: { x: o.x, z: o.z, r: 4 }, up: 5, pitch: 0.05, dist: 3.2, label: "폭죽 쏘기", leave: "일어나기", spot: "boom", begin(t, calm) { fired = calm ? t - 5 : t; }, end() { fired = null; } });

    // 불꽃 점들. 지금 터진 것만 앞에서부터 채워 그려요
    const MAX = 4000, pos = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3), col = new THREE.BufferAttribute(new Float32Array(MAX * 4), 4), big = new THREE.BufferAttribute(new Float32Array(MAX), 1), C = new THREE.Color();
    const sparks = addHalos(scene, glow, new THREE.BufferGeometry().setAttribute("position", pos).setAttribute("color", col).setAttribute("big", big)); sparks.material.fog = false;
    let n = 0;
    const dot = (x, y, z, alpha, size) => { if (n >= MAX) return; pos.setXYZ(n, x, y, z); col.setXYZW(n, C.r, C.g, C.b, alpha); big.setX(n++, size); };
    const UP = 1.2, LIFE = 3.2;
    let step = 0, before = 0; // 지난 화면부터 흐른 시간. 소리를 한 번씩만 내는 데 써요
    function shot(id, age, to, start, eye, bright, loud = 1) {
      if (age < 0 || age > UP + LIFE) return;
      if (justNow(age, step)) hear("launch", start[0], start[2], 0.35 * bright * loud); else if (justNow(age - UP, step)) hear("boom", to[0], to[2], 0.9 * bright * loud);
      const shape = SHAPES[id % SHAPES.length], a = PARTY[Math.floor(rand(id + 7) * 5)], b = PARTY[Math.floor(rand(id + 77) * 5)];
      if (age < UP) { C.set(WARM); for (let i = 0; i < 14; i++) { const k = Math.max(0, age / UP - i * 0.018), e = 1 - (1 - k) ** 2; dot(start[0] + (to[0] - start[0]) * k, start[1] + (to[1] - start[1]) * e, start[2] + (to[2] - start[2]) * k, bright * (1 - i / 14), 1.1 - i * 0.05); } return; }
      const s = age - UP, size = (7 + rand(id + 3) * 2.5) * (1 - Math.exp(-3.2 * s)), yaw = Math.atan2(eye.x - to[0], eye.z - to[2]), c = Math.cos(yaw), w = Math.sin(yaw), fade = bright * (1 - smooth(1.1, LIFE, s));
      if (s < 0.3) { C.set(0xffffff); dot(...to, bright * (1 - s / 0.3) * 0.7, 9); }
      shape.forEach(([x, y, z], i) => { // 그림 모양은 보는 사람 쪽을 향해요
        C.set(shape === SHAPES[0] && i % 3 === 0 ? b : a);
        for (let k = 0; k < 2; k++) { const r = size * (1 - k * 0.07), fall = 0.55 * s * s * (1 - k * 0.1); dot(to[0] + (x * c + z * w) * r, to[1] + y * r - fall, to[2] + (-x * w + z * c) * r, fade * (k ? 0.5 : 0.85 + 0.15 * Math.sin(s * 9 + i * 2.3)), k ? 1.3 : 2.1); }
      });
    }
    moving.push((t, dim, eye) => {
      n = 0; step = t - before; before = t; if (step > 0.5) step = 0; // 다른 앱에 다녀오면 밀린 소리는 건너뛰어요
      if (eye && dim < 0.9) for (let i = 0; i < 3; i++) { // 밤에는 마을 둘레에서 가끔 저절로 터져요
        const k = t / 10 + i / 3, id = Math.floor(k) * 3 + i, g = rand(id + 11) * TAU, r = 38 + rand(id + 21) * 14, x = Math.cos(g) * r, z = Math.sin(g) * r;
        shot(id, (k % 1) * 10, [x, 15 + rand(id + 31) * 8, z], [x, 0, z], eye, 1 - dim, 0.4); // 저절로 터지는 폭죽은 멀리서 작게 들려요
      }
      if (eye && fired !== null) { const k = (t - fired) % 19; for (let i = 0; i < 18; i++) { const g = [-11, 10, 0, -15, 15, -5, 6][i % 7], y = [25, 31, 37, 34, 26, 30, 24][i % 7], z = at(g, 36 + rand(i + 541) * 8); // 그림이 겹치지 않게 자리를 돌아가며 써요
        shot(i + 1, k - i * 0.8, [o.x + z.x, y, o.z + z.z], [o.x + gun.x, o.y + 1.3, o.z + gun.z], eye, 1); } }
      sparks.geometry.setDrawRange(0, n); pos.needsUpdate = col.needsUpdate = big.needsUpdate = true;
    });
  }
}
