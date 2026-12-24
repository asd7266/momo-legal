// 크리스마스 마을 꾸미기: 가로등, 전구 줄, 화단, 모닥불, 장터, 하늘을 나는 썰매. 릴스 화면에는 쓰지 않아요.
import * as THREE from "./three.min.js";
import { catGeometry, glowTexture, heightAt, HAT, MOMO, COATS, part, rand, selfLit } from "./village.js";

const WARM = 0xffc46b, PARTY = [0xffd27a, 0xff5a4a, 0xffd27a, 0x6fe08a, 0xffd27a, 0x5ab4ff, 0xffd27a, 0xff7ac0];
const LAMP_H = 3.5;

export function createXmas(village) {
  const { scene, obstacles, houses } = village;
  const O = new THREE.Object3D(), C = new THREE.Color(), glow = glowTexture();
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const add = (geo, mat = solid) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = mat === solid; scene.add(m); return m; };
  const free = (x, z, pad) => obstacles.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + pad);
  const still = [], bright = [], bulbs = []; // 물건, 빛나는 물건, 전구 [x, y, z, 색, 크기]

  // 트리 둘레 화단: 돌담에 눈이 쌓이고 촛불이 놓였어요
  const ring = new THREE.LatheGeometry([[6.35, 0], [6.95, 0], [6.95, 0.5], [6.35, 0.5]].map((p) => new THREE.Vector2(...p)), 64);
  still.push(part(ring, 0x8d6f63, [0, 0, 0]), part(new THREE.TorusGeometry(6.65, 0.3, 8, 64), 0xf4f7ff, [0, 0.52, 0], [Math.PI / 2, 0, 0], [1, 1, 0.5]));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, x = Math.cos(a) * 6.65, z = Math.sin(a) * 6.65;
    bright.push(part(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8), 0xffe2a6, [x, 0.8, z])); bulbs.push([x, 1.05, z, WARM, 1.5]);
  }

  // 가로등: 광장을 빙 두르고 큰길 양쪽에
  const lamps = [];
  const lamp = (x, z) => { if (!free(x, z, 0.25)) return null; const l = { x, z, y: heightAt(x, z) }; lamps.push(l); obstacles.push({ x, z, r: 0.35 }); return l; };
  const round = Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) / 10) * Math.PI * 2; return lamp(Math.cos(a) * 10.3, Math.sin(a) * 10.3); });
  const street = [16, 22, 28, 34, -14, -19].map((z) => [lamp(-3.1, z), lamp(3.1, z)]);
  for (const { x, y, z } of lamps) {
    still.push(part(new THREE.CylinderGeometry(0.07, 0.1, LAMP_H - 0.5, 8), 0x2a2733, [x, y + (LAMP_H - 0.5) / 2, z]), part(new THREE.CylinderGeometry(0.2, 0.28, 0.35, 8), 0x2a2733, [x, y + 0.17, z]),
      part(new THREE.CylinderGeometry(0.26, 0.17, 0.08, 6), 0x2a2733, [x, y + LAMP_H - 0.46, z]), part(new THREE.ConeGeometry(0.36, 0.3, 6), 0x2a2733, [x, y + LAMP_H + 0.22, z]), part(new THREE.ConeGeometry(0.31, 0.2, 6), 0xf4f7ff, [x, y + LAMP_H + 0.34, z]),
      part(new THREE.TorusGeometry(0.2, 0.07, 6, 14), 0x2f7a4f, [x, y + 2.35, z + 0.1]), part(new THREE.SphereGeometry(0.09, 8, 6), 0xd8263c, [x, y + 2.16, z + 0.17]));
    bright.push(part(new THREE.CylinderGeometry(0.24, 0.16, 0.5, 6), 0xffe0a0, [x, y + LAMP_H - 0.18, z])); bulbs.push([x, y + LAMP_H - 0.15, z, WARM, 4.2]);
  }

  // 가로등 사이에 늘어진 색색 전구 줄
  const wires = [];
  function string(a, b) {
    if (!a || !b) return;
    const n = Math.max(6, Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 0.55)), at = (k) => [a.x + (b.x - a.x) * k, a.y + LAMP_H - 0.05 + (b.y - a.y) * k - Math.sin(k * Math.PI) * 0.75, a.z + (b.z - a.z) * k];
    for (let i = 0; i < n; i++) {
      wires.push(...at(i / n), ...at((i + 1) / n));
      if (i) { const p = at(i / n); p[1] -= 0.1; const c = PARTY[i % PARTY.length]; bright.push(part(new THREE.SphereGeometry(0.085, 8, 6), c, p)); bulbs.push([...p, c, 0.95]); }
    }
  }
  round.forEach((l, i) => string(l, round[(i + 1) % round.length]));
  street.forEach(([a, b], i) => { string(a, b); const next = street[i + 1]; if (next && Math.abs((next[0]?.z ?? 99) - (a?.z ?? -99)) < 7) { string(a, next[0]); string(b, next[1]); } });
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: 0x1d2030 })));

  // 지붕 끝에도 전구
  for (const h of houses) {
    const c = Math.cos(h.rot), s = Math.sin(h.rot);
    for (let i = 0; i <= 10; i++) {
      const u = i / 5 - 1, x = u * 2.12, y = 2.32 + (1 - Math.abs(u)) * 1.8, z = 1.98;
      bulbs.push([h.x + (x * c + z * s) * h.s, h.y + y * h.s, h.z + (-x * s + z * c) * h.s, h.i % 3 ? WARM : PARTY[i % PARTY.length], 0.8]);
    }
  }

  // 장터: 큰길 옆에 빈자리가 있는 만큼
  const stalls = [];
  const goods = [["귤", 0xff8a2b, 0xd8263c], ["코코아", 0x7a4a33, 0x2f7a4f], ["붕어빵", 0xd99a4e, 0xd8263c], ["털실", 0xf06fa0, 0x3c6fc4]];
  for (let z = 14; z < 40 && stalls.length < goods.length; z += 0.5) for (const side of [-1, 1]) {
    const x = side * 5.3;
    if (stalls.length < goods.length && free(x, z, 1.75)) { stalls.push({ x, z }); obstacles.push({ x, z, r: 1.6 }); }
  }
  stalls.forEach(({ x, z }, i) => {
    const [name, item, stripe] = goods[i], y = heightAt(x, z), p = [], b = [];
    p.push(part(new THREE.BoxGeometry(2.6, 0.95, 1), 0x8a5a3c, [0, 0.48, 0.35]), part(new THREE.BoxGeometry(2.8, 0.1, 1.2), 0xb98355, [0, 0.98, 0.35]), part(new THREE.BoxGeometry(2.6, 2.3, 0.1), 0x6b4632, [0, 1.15, -0.8]));
    for (const s of [-1, 1]) p.push(part(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), 0xf4ead8, [s * 1.3, 1.3, 0.85]));
    for (let k = 0; k < 8; k++) p.push(part(new THREE.BoxGeometry(0.36, 0.08, 2.1), k % 2 ? 0xfff6e4 : stripe, [-1.26 + k * 0.36, 2.6, 0.1], [0.2, 0, 0]));
    p.push(part(new THREE.BoxGeometry(2.7, 0.1, 1.1), 0xf4f7ff, [0, 2.78, -0.45], [0.2, 0, 0]));
    for (let k = 0; k < 14; k++) p.push(part(new THREE.SphereGeometry(0.15, 10, 8), item, [-1 + (k % 7) * 0.33, 1.15 + (k > 6 ? 0.16 : 0), 0.15 + (k > 6 ? 0.12 : 0) + (k % 2) * 0.2]));
    b.push(part(new THREE.SphereGeometry(0.13, 10, 8), 0xffe0a0, [0, 2.15, 0.3]));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), x > 0 ? -Math.PI / 2 : Math.PI / 2), new THREE.Vector3(1, 1, 1));
    still.push(THREE.mergeGeometries(p).applyMatrix4(m)); bright.push(THREE.mergeGeometries(b).applyMatrix4(m));
    const at = (v) => new THREE.Vector3(...v).applyMatrix4(m).toArray();
    bulbs.push([...at([0, 2.15, 0.3]), WARM, 3]);
    for (let k = 0; k < 8; k++) bulbs.push([...at([-1.3 + k * 0.37, 2.36, 1.15]), PARTY[k], 0.9]);
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 96;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const draw = () => { const g = cv.getContext("2d"); g.fillStyle = "#fff6e4"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#7a2a22"; g.textAlign = "center"; g.font = '64px "Do Hyeon", sans-serif'; g.fillText(name, 128, 70); tex.needsUpdate = true; };
    draw(); document.fonts?.load('64px "Do Hyeon"', name).then(draw).catch(() => {});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(0, 0.5, 0.87); face.applyMatrix4(m); scene.add(face);
  });

  // 모닥불과 통나무 의자
  let fire = null;
  for (let k = 0; k < 400 && !fire; k++) { const r = 10 + k * 0.06, a = 2.2 + k * 0.7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0 && Math.abs(x) > 5 && free(x, z, 2.1)) fire = { x, y: heightAt(x, z), z }; }
  const flames = [];
  let fireLight = null;
  if (fire) {
    obstacles.push({ x: fire.x, z: fire.z, r: 1 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; still.push(part(new THREE.DodecahedronGeometry(0.2), 0x77738a, [fire.x + Math.cos(a) * 0.72, fire.y + 0.1, fire.z + Math.sin(a) * 0.72])); }
    for (let i = 0; i < 4; i++) still.push(part(new THREE.CylinderGeometry(0.09, 0.11, 1.1, 7), 0x5b3a28, [fire.x, fire.y + 0.25, fire.z], [1.15, (i * Math.PI) / 4, 0]));
    for (let i = 0; i < 4; i++) { const a = i * (Math.PI / 2) + 0.4, x = fire.x + Math.cos(a) * 1.9, z = fire.z + Math.sin(a) * 1.9; still.push(part(new THREE.CylinderGeometry(0.24, 0.24, 1.4, 10), 0x7a5138, [x, fire.y + 0.22, z], [Math.PI / 2, 0, -a]), part(new THREE.CapsuleGeometry(0.17, 1.05, 4, 8), 0xf4f7ff, [x, fire.y + 0.38, z], [Math.PI / 2, 0, -a], [1, 1, 0.55])); }
    for (const [r, h, c] of [[0.42, 1.25, 0xff6a1f], [0.3, 0.95, 0xffa52e], [0.17, 0.6, 0xffe9a0]]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.88 }));
      f.position.set(fire.x, fire.y + 0.15, fire.z); flames.push(f); scene.add(f);
    }
    fireLight = new THREE.PointLight(0xff8a3c, 0, 13, 1.5); fireLight.position.set(fire.x, fire.y + 1.6, fire.z); scene.add(fireLight);
    bulbs.push([fire.x, fire.y + 0.8, fire.z, 0xff8a3c, 5.5]);
  }

  add(THREE.mergeGeometries(still)); add(THREE.mergeGeometries(bright.map((g) => (g.index ? g.toNonIndexed() : g))), lit);

  // 전구 빛 번짐과 눈 위에 고인 빛
  const size = new THREE.Float32BufferAttribute(bulbs.map((b) => b[4]), 1), color = new Float32Array(bulbs.length * 3);
  bulbs.forEach((b, i) => { C.set(b[3]); color.set([C.r, C.g, C.b], i * 3); });
  const haloMat = new THREE.PointsMaterial({ map: glow, size: 1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  haloMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("uniform float size;", "uniform float size; attribute float big;").replace("gl_PointSize = size;", "gl_PointSize = size * big;"); };
  const halos = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(bulbs.flatMap((b) => b.slice(0, 3)), 3)).setAttribute("color", new THREE.BufferAttribute(color, 3)).setAttribute("big", size), haloMat);
  halos.frustumCulled = false; scene.add(halos);
  const spots = [...lamps.map((l) => [l.x, l.z, 8]), ...stalls.map((s) => [s.x * 0.75, s.z, 7]), ...(fire ? [[fire.x, fire.z, 9]] : [])];
  const poolMat = new THREE.MeshBasicMaterial({ map: glow, color: 0xffa24f, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, spots.length);
  spots.forEach(([x, z, w], i) => { O.position.set(x, heightAt(x, z) + 0.12, z); O.rotation.set(0, 0, 0); O.scale.set(w, 1, w); O.updateMatrix(); pools.setMatrixAt(i, O.matrix); });
  scene.add(pools);

  // 집집마다 트리까지 이어진 발자국
  const steps = [];
  for (const h of houses) {
    const dx = -h.door.x, dz = -h.door.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    for (let s = 0.4, i = 0; s < d - 7.6; s += 0.62, i++) {
      const wob = Math.sin(s * 0.7 + h.i) * 0.5 + (i % 2 ? 0.17 : -0.17), x = h.door.x + (dx * s) / d + Math.cos(a) * wob, z = h.door.z + (dz * s) / d - Math.sin(a) * wob;
      if (free(x, z, 0)) steps.push([x, z, a]);
    }
  }
  const prints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2).scale(1, 1, 1.35), new THREE.MeshBasicMaterial({ color: 0x33406e, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), steps.length);
  steps.forEach(([x, z, a], i) => { O.position.set(x, heightAt(x, z) + 0.035, z); O.rotation.set(0, a, 0); O.scale.setScalar(1); O.updateMatrix(); prints.setMatrixAt(i, O.matrix); });
  scene.add(prints);

  // 모모가 모는 썰매. 고양이 셋이 끌어요
  const sleigh = new THREE.Group(), shine = selfLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 0.55);
  const body = [part(new THREE.BoxGeometry(1.7, 0.75, 2.3), 0xc81f38, [0, 0.75, 0]), part(new THREE.BoxGeometry(1.7, 1.1, 0.25), 0xc81f38, [0, 1.5, -1.05], [-0.2, 0, 0]), part(new THREE.BoxGeometry(1.8, 0.1, 2.4), 0xf6c453, [0, 1.15, 0]), part(new THREE.SphereGeometry(0.65, 14, 10), 0x7a5138, [0, 1.6, -1.7])];
  for (const s of [-1, 1]) body.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.12, -1.6], [0, 0.05, 0], [0, 0.1, 1.5], [0, 0.6, 2.1], [0, 1, 1.9]].map((p) => new THREE.Vector3(...p))), 24, 0.07, 6), 0xf6c453, [s * 0.7, 0, 0]));
  for (const s of [-1, 1]) body.push(part(new THREE.CylinderGeometry(0.03, 0.03, 8.4, 5), 0xf6c453, [s * 0.35, 0.9, 5.6], [Math.PI / 2, 0, 0]));
  sleigh.add(new THREE.Mesh(THREE.mergeGeometries([...body.map((g) => (g.index ? g.toNonIndexed() : g)), catGeometry({ ...MOMO, ears: true }).translate(0, 0.9, 0), ...HAT().map((g) => g.translate(0, 0.9, 0))]), shine));
  const pullers = ["danpung", "gureum", "kkabul"].map((id, i) => { const m = new THREE.Mesh(THREE.mergeGeometries([catGeometry(COATS[id]), ...HAT()]), shine); m.position.z = 3.8 + i * 2.6; sleigh.add(m); return m; });
  const TRAIL = 70, trail = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3)), new THREE.PointsMaterial({ map: glow, color: 0xffdf9a, size: 1.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  trail.frustumCulled = false; scene.add(sleigh, trail);
  const path = (t) => { const a = t * 0.13; return [Math.sin(a) * 30, 23 + Math.sin(a * 3) * 2, Math.cos(a) * 30 - 6]; };

  function update(t, dim) { // dim: 0 밤, 1 낮
    haloMat.opacity = 0.95 - dim * 0.7; poolMat.opacity = 0.42 * (1 - dim); prints.material.opacity = 0.3 - dim * 0.12;
    const flick = 0.86 + Math.sin(t * 11) * 0.07 + Math.sin(t * 17.3) * 0.07;
    flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i * 2) * 0.08, flick + Math.sin(t * 13 + i) * 0.12, 1); f.rotation.y = t * (1 + i); });
    if (fireLight) fireLight.intensity = 9 * flick * (1 - dim * 0.8);
    const p = path(t), q = path(t + 0.2); sleigh.position.set(...p); sleigh.lookAt(...q);
    pullers.forEach((m, i) => { m.position.y = Math.abs(Math.sin(t * 7 + i)) * 0.35; });
    const a = trail.geometry.attributes.position;
    for (let i = 0; i < TRAIL; i++) { const b = path(t - 0.5 - i * 0.045); a.setXYZ(i, b[0] + (rand(i) - 0.5) * (0.5 + i * 0.025), b[1] + 0.5 - i * 0.02 + (rand(i + 90) - 0.5) * 0.9, b[2] + (rand(i + 40) - 0.5) * (0.5 + i * 0.025)); }
    a.needsUpdate = true;
  }
  update(0, 0);
  return { update, fire, stalls, lamps, sleigh };
}
