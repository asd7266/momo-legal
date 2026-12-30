// 이름표 단 고양이만 하는 손질: 둥근 귀, 앞에서도 보이는 꼬리, 코와 볼, 털실 목도리와 산타 모자, 댓글에 적힌 소품.
// 이름 없는 주민은 수가 많아서 가벼운 모양(village.js) 그대로예요
import * as THREE from "./three.min.js";
import { part } from "./village.js";

const ball = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
export const lum = (c) => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11);
export const mix = (a, b, k) => new THREE.Color(a).convertLinearToSRGB().lerp(new THREE.Color(b).convertLinearToSRGB(), k).convertSRGBToLinear().getHex();
const curve = (pts) => new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)));

// 굵기가 바뀌는 관. r(u)는 u(0~1) 자리의 반지름
function tube(path, r, seg = 24, rad = 12) {
  const g = new THREE.TubeGeometry(path, seg, 1, rad), v = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i < v.count; i++) { const u = Math.floor(i / (rad + 1)) / seg; path.getPointAt(u, c); const k = r(u, i % (rad + 1)); v.setXYZ(i, c.x + (v.getX(i) - c.x) * k, c.y + (v.getY(i) - c.y) * k, c.z + (v.getZ(i) - c.z) * k); }
  g.computeVertexNormals(); return g;
}

// 끝이 둥근 귀
const EAR = new THREE.SplineCurve([[0.245, -0.25], [0.2, -0.1], [0.135, 0.07], [0.075, 0.2], [0.035, 0.248], [0, 0.258]].map((v) => new THREE.Vector2(...v))).getPoints(9);
export const earGeo = (k = 1) => new THREE.LatheGeometry(EAR.map((v) => v.clone().multiplyScalar(k)), 16);
// 바깥 뒤쪽으로 동그랗게 말린 아메리칸컬 귀. 앞에서도 말린 끝이 보이게 살짝 돌려요
export const curlEar = (geo, s) => {
  const v = geo.attributes.position, R = 0.17;
  for (let i = 0; i < v.count; i++) { const t = v.getY(i) + 0.08; if (t > 0) { const a = t / R, z = v.getZ(i); v.setY(i, -0.08 + (R + z) * Math.sin(a)); v.setZ(i, (R + z) * Math.cos(a) - R); } }
  geo.scale(1, 1, 0.75).rotateY(s * -0.95); geo.computeVertexNormals(); return geo;
};
// 앞으로 접혀 끝이 아래로 내려온 귀
export const foldEar = () => {
  const geo = new THREE.LatheGeometry(new THREE.SplineCurve(EAR).getPoints(48), 24), v = geo.attributes.position, R = 0.075, max = 2.55;
  for (let i = 0; i < v.count; i++) { const t = v.getY(i) + 0.02, z = v.getZ(i) * (t > 0 ? 0.3 : 0.3 - t * 3); if (t > 0) { const a = Math.min(t / R, max), rest = t - a * R; v.setY(i, -0.02 + R * Math.sin(a) + rest * Math.cos(a) - z * Math.sin(a)); v.setZ(i, R * (1 - Math.cos(a)) + rest * Math.sin(a) + z * Math.cos(a)); } else v.setZ(i, z); }
  geo.computeVertexNormals(); return geo;
};
export const innerEar = (fur) => ((fur & 255) - (fur >> 16) > 80 ? mix(fur, 0xffffff, 0.35) : lum(fur) < 90 ? mix(fur, 0xb07a80, 0.5) : mix(fur, 0xf29aa2, 0.55)); // 파란 귀는 분홍을 섞으면 보라로 보여서 연한 파랑으로

// 몸 옆으로 나와서 앞에서도 보이는 꼬리. rings가 있으면 그 색 고리를 둘러요
export function tailParts({ tail, long, puff = 0, rings, tip }) {
  const path = curve(long ? [[0.02, 0.47, -0.16], [0.34, 0.42, -0.6], [0.66, 0.5, -0.56], [0.86, 0.72, -0.46], [0.8, 1.0, -0.42], [0.92, 1.24, -0.42]]
    : [[0.02, 0.47, -0.16], [0.32, 0.42, -0.58], [0.6, 0.5, -0.54], [0.74, 0.74, -0.46], [0.68, 0.96, -0.42]]);
  const r = (u) => ((0.078 + 0.022 * u) + puff * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.8))) * Math.sqrt(1 - Math.max(0, (u - 0.91) / 0.09) ** 2); // 끝은 둥글게
  const out = [part(tube(path, r, 34, 10), tail, [0, 0, 0])];
  if (rings !== undefined) for (const u of long ? [0.42, 0.53, 0.64, 0.75, 0.86] : [0.44, 0.58, 0.72, 0.86]) {
    const bit = curve([-0.03, -0.01, 0.01, 0.03].map((d) => path.getPointAt(Math.min(1, u + d)).toArray()));
    out.push(part(tube(bit, () => r(Math.min(u, 0.88)) + 0.006, 3), rings, [0, 0, 0]));
  }
  if (tip !== undefined) { // 꼬리 끝만 다른 색
    const end = curve(Array.from({ length: 9 }, (_, i) => path.getPointAt(0.7 + 0.3 * i / 8).toArray()));
    out.push(part(tube(end, (u) => r(0.7 + 0.3 * u) + 0.006, 20, 10), tip, [0, 0, 0]));
  }
  return out;
}

const slice = () => { const s = new THREE.Shape(); s.moveTo(-0.62, -0.56); s.lineTo(0.62, -0.56); s.quadraticCurveTo(0.72, -0.56, 0.72, -0.46); s.lineTo(0.72, 0.2); s.bezierCurveTo(0.98, 0.34, 0.9, 0.82, 0.56, 0.82); s.lineTo(-0.56, 0.82); s.bezierCurveTo(-0.9, 0.82, -0.98, 0.34, -0.72, 0.2); s.lineTo(-0.72, -0.46); s.quadraticCurveTo(-0.72, -0.56, -0.62, -0.56); return s; };
const puffyStar = (r) => { // 끝이 둥근 별 쿠션
  const at = (i, k = 1) => { const q = (i % 2 ? r * 0.58 : r) * k, a = Math.PI / 2 + (i * Math.PI) / 5; return [q * Math.cos(a), q * Math.sin(a)]; }, s = new THREE.Shape(), mid = (i) => at(i).map((v, k) => (v + at(i + 1)[k]) / 2);
  s.moveTo(...mid(9)); for (let i = 0; i < 10; i++) s.quadraticCurveTo(...at(i, i % 2 ? 0.96 : 1.12), ...mid(i));
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 6, curveSegments: 8 });
};
const star4 = (r) => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.3 : r, a = Math.PI / 2 + i * Math.PI / 4; s[i ? "lineTo" : "moveTo"](q * Math.cos(a), q * Math.sin(a)); } return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); };
// 리본 한쪽. 매듭 쪽은 좁고 바깥은 둥글게 부풀어요
export const loop = (side, len, r) => {
  const g = new THREE.SphereGeometry(1, 20, 14), v = g.attributes.position;
  for (let i = 0; i < v.count; i++) { const t = (v.getX(i) + 1) / 2, k = r * (0.45 + 0.75 * t); v.setXYZ(i, side * t * len, v.getY(i) * k, v.getZ(i) * k * 0.5); }
  if (side < 0) for (let i = 0, q = g.index; i < q.count; i += 3) { const a = q.getX(i); q.setX(i, q.getX(i + 1)); q.setX(i + 1, a); }
  g.computeVertexNormals(); return g;
};

// 갈색 고등어 삼색: 신청한 분의 고양이 사진을 보고 털색을 곡면에 바로 칠해요. az는 앞이 0인 좌우 방향, el은 높이
const soft01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function torbie(fur, mark, cheese) { // cheese: 콜라. 주황 얼룩과 콧등 얼룩이 없고, 이마 하얀 줄이 눈 사이까지만 와요
  const white = 0xfffaf2, orange = 0xe39a4c;
  const skin = (geo, at, size, look) => {
    geo = part(geo, fur, at, [0, 0, 0], size); const v = geo.attributes.position, c = geo.attributes.color, o = new THREE.Color(), d = new THREE.Vector3();
    for (let i = 0; i < v.count; i++) {
      d.set((v.getX(i) - at[0]) / size[0], (v.getY(i) - at[1]) / size[1], (v.getZ(i) - at[2]) / size[2]).normalize();
      const az = Math.atan2(d.x, d.z), el = Math.asin(d.y), fuzz = 0.02 * (Math.sin(az * 13 + el * 5) + Math.sin(el * 15 - az * 6)); // 털끝처럼 삐뚤빼뚤한 가장자리
      const spot = (a, e, r) => 1 - soft01(r - 0.07, r + 0.05, Math.hypot(Math.atan2(Math.sin(az - a), Math.cos(az - a)) * Math.cos(e), el - e) + fuzz);
      o.set(fur); look({ az, el, fuzz, spot, mix: (hex, k) => o.lerp(new THREE.Color(hex), k) }); c.setXYZ(i, o.r, o.g, o.b);
    }
    return geo;
  };
  const head = skin(new THREE.SphereGeometry(0.6, 128, 84), [0, 1.2, 0.02], [1.06, 0.93, 0.93], ({ az, el, fuzz, spot, mix }) => {
    const side = Math.abs(az);
    if (!cheese) mix(orange, Math.max(spot(0.42, 0.62, 0.34), spot(-0.62, 0.33, 0.16), spot(1.35, 0.1, 0.3), spot(2.5, 0.35, 0.42), spot(-2.2, -0.1, 0.4)));
    mix(mark, 0.85 * soft01(0.35, 0.6, Math.cos(az * 11) + fuzz * 4) * soft01(0.36, 0.5, el) * (1 - soft01(1.15, 1.4, el))); // 이마에서 뒤통수로 가는 줄
    mix(mark, 0.85 * soft01(0.95, 1.2, el + fuzz)); // 정수리
    for (const [e, w] of [[0.04, 0.04], [-0.16, 0.035]]) mix(mark, 0.8 * (1 - soft01(w, w + 0.04, Math.abs(el - e + 0.18 * (side - 0.6)) + fuzz)) * soft01(0.62, 0.74, side)); // 눈꼬리에서 볼로 가는 줄
    mix(white, 1 - soft01(-0.03, 0.05, el + 0.1 + 0.75 * Math.max(0, side - 0.62) + fuzz)); // 입가와 볼, 턱
    mix(white, (1 - soft01(0.075, 0.125, Math.abs(az - 0.05) + 0.07 * Math.max(0, el) + fuzz * 0.6)) * (1 - soft01(cheese ? 0.2 : 0.72, cheese ? 0.36 : 0.86, el))); // 이마 가운데 하얀 줄
    if (!cheese) mix(0xb98350, 0.9 * spot(-0.1, 0, 0.135)); // 콧등의 갈색 얼룩
  });
  const body = skin(new THREE.SphereGeometry(0.42, 72, 48), [0, 0.48, 0], [1, 1.1, 0.9], ({ az, el, fuzz, spot, mix }) => {
    const side = Math.abs(az);
    if (!cheese) mix(orange, Math.max(spot(1.35, 0.5, 0.34), spot(-1.45, -0.05, 0.36), spot(2.7, 0.15, 0.45), spot(-2.5, 0.65, 0.34), spot(1.9, -0.6, 0.35)));
    mix(mark, 0.85 * soft01(0.2, 0.55, Math.sin(el * 12 + 0.9 * Math.cos(az * 2) + fuzz * 14)) * soft01(0.9, 1.1, side));
    mix(white, Math.max(1 - soft01(0.84, 0.94, side + fuzz * 1.6), 1 - soft01(-1.0, -0.85, el))); // 가슴과 배
  });
  return [body, head];
}

// 반반: 털색 반쪽과 무늬 색 반쪽을 맞붙여요. 높이마다 조금씩 돌려서 경계가 자연스럽게 휘어요. 입가는 털색으로 남겨서 입이 보여요
export function half(fur, mark) {
  const side = (r, seg, color, at, size, bend) => {
    const g = new THREE.SphereGeometry(r, seg, seg * 2, color === mark ? Math.PI / 2 : Math.PI * 1.5, Math.PI), turn = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const v of [g.attributes.position, g.attributes.normal]) for (let i = 0; i < v.count; i++) { turn.fromBufferAttribute(v, i); const y = turn.y / turn.length(); turn.applyAxisAngle(up, bend * Math.sin(y * 3 + 0.6) + 0.025 * Math.sin(y * 13)); v.setXYZ(i, turn.x, turn.y, turn.z); }
    return part(g, color, at, [0, 0, 0], size);
  };
  const muzzle = new THREE.SphereGeometry(0.605, 48, 12, 0, Math.PI * 2, 0, 0.4).rotateX(Math.PI / 2 + 0.3);
  return [fur, mark].flatMap((c) => [side(0.42, 18, c, [0, 0.48, 0], [1, 1.1, 0.9], -0.16), side(0.6, 24, c, [0, 1.2, 0.02], [1.06, 0.93, 0.93], 0.1)]).concat(part(muzzle, fur, [0, 1.2, 0.02], [0, 0, 0], [1.06, 0.93, 0.93]));
}

// 얼굴과 발, 댓글에 적힌 소품. cap은 얼굴 곡면에 둥근 색을 붙여요
export function details(p, look, { cap, paw, fine, ink }) {
  const { fur, kind, eyes, tongue, twinkle, boots, bowtie, mug, smile, magic, wings, ask, bread, starBag, bigEyes } = look, dark = lum(fur) < 90;
  if (!fine && !["nose", "moon", "mic", "calicoNose"].includes(kind)) p.push(part(ball(0.036), dark ? 0x9a7378 : mix(0xe58f92, fur, 0.12), [0, 1.172, 0.582], [0, 0, 0], [1.3, 0.8, 0.6])); // 코
  if (!["blush", "milk", "persian", "mic"].includes(kind)) for (const s of [-1, 1]) cap(0.608, [s * 0.7, -0.17, 0.72, 0.125], [0, 1.2, 0.02], [1.06, 0.93, 0.93], kind === "half" && s > 0 ? mix(look.mark, 0xff7f90, 0.2) : mix(kind === "torbie" || kind === "cheeseTabby" ? 0xfffaf2 : fur, 0xff7f90, dark ? 0.13 : 0.27)); // 볼
  if (!eyes && !dark && !bigEyes) for (const s of [-1, 1]) if (!(s > 0 && ["face", "eyeHeart", "half"].includes(kind) && lum(look.mark) < 90)) p.push(part(ball(0.0165, 10), 0xffffff, [s * 0.211 - 0.012, 1.293, 0.571])); // 기본 눈의 반짝임
  if (!boots) for (const s of [-1, 1]) for (const x of [-0.045, 0.045]) p.push(part(new THREE.CapsuleGeometry(0.009, 0.045, 3, 6), lum(paw) < 90 ? mix(paw, 0xffffff, 0.3) : mix(paw, 0x5a3a2a, 0.35), [s * 0.19 + x, 0.125, 0.33], [-0.25, 0, 0])); // 발가락
  if (tongue) p.push(part(ball(0.056, 20), 0xf58a96, [0, 0.945, 0.548], [0.35, 0, 0], [1, 1.2, 0.45]), part(new THREE.CapsuleGeometry(0.005, 0.035, 3, 6), 0xd9687a, [0, 0.94, 0.571], [0.35, 0, 0])); // 메롱. 입 선보다 뒤에 있어야 선과 겹쳐 보이지 않아요
  if (twinkle) for (const s of [-1, 1]) p.push(part(star4(0.05), 0xffffff, [s * 0.229 - 0.024, 1.292, 0.578], [-0.05, s * 0.2, 0]), part(star4(0.06), 0xfff3c4, [s * 0.36, 1.42, 0.5], [-0.3, s * 0.5, 0])); // 반짝반짝한 눈
  if (smile) p.push(part(new THREE.SphereGeometry(0.098, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x7d2f38, [0, 1.112, 0.55], [0.12, 0, 0], [1.05, 0.95, 0.42]), part(ball(0.05), 0xf28a94, [0, 1.047, 0.573], [0, 0, 0], [1.05, 0.6, 0.5])); // 활짝 웃는 입
  if (boots) for (const s of [-1, 1]) p.push(part(ball(0.185, 20), paw, [s * 0.2, 0.13, 0.2], [0, 0, 0], [1, 0.72, 1.25]), part(new THREE.CylinderGeometry(0.165, 0.155, 0.22, 24), paw, [s * 0.21, 0.24, 0.19]), part(new THREE.TorusGeometry(0.16, 0.042, 12, 28), paw, [s * 0.21, 0.35, 0.19], [Math.PI / 2, 0, 0])); // 장화
  if (bowtie) { for (const s of [-1, 1]) p.push(part(loop(s, 0.19, 0.075), 0xb3243a, [0, 0.76, 0.42], [-0.15, 0, 0])); p.push(part(ball(0.042), 0x8c1a2e, [0, 0.76, 0.445])); }
  if (kind === "blush") { for (const s of [-1, 1]) p.push(part(loop(s, 0.25, 0.115), 0xf27f9b, [0.3, 1.7, 0.26], [0, 0, -0.3])); p.push(part(ball(0.058), 0xd9607c, [0.3, 1.7, 0.3])); } // 귀 옆 리본
  if (wings) for (const s of [-1, 1]) for (const [len, a, y] of [[0.98, 0.95, 0.68], [0.84, 1.28, 0.62], [0.64, 1.62, 0.56]]) for (const [color, rim, thick] of [[0xf08fb4, 0.035, 0.045], [0xffffff, 0, 0.075]])
    p.push(part(ball(1, 20), color, [s * (0.2 + (len / 2) * Math.sin(a)), y + (len / 2) * Math.cos(a), -0.3], [0, 0, -s * a], [0.13 + rim, len / 2 + 0.04 + rim, thick])); // 등의 하얀 날개. 눈밭과 밝은 털에 묻히지 않게 분홍 테두리를 둘러요
  if (bread) for (const [color, k, depth, z] of [[0xb8733a, 1, 0.12, -0.3], [0xfff0cc, 0.89, 0.15, -0.285]]) // 얼굴 둘레의 식빵 한 장. 갈색 테두리와 하얀 속살
    p.push(part(new THREE.ExtrudeGeometry(slice(), { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 14 }), color, [0, 1.27, z], [0, 0, 0], [k, k, 1]));
  if (starBag) { // 어깨에서 허리로 엇갈려 멘 별 가방
    const strap = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, x = -0.8 * Math.cos(a), y = 0.12 - 0.5 * Math.cos(a), z = Math.sin(a), k = 1.03 / Math.hypot(x / 0.42, y / 0.462, z / 0.378); return [x * k, 0.48 + y * k, z * k]; });
    p.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strap.map((v) => new THREE.Vector3(...v)), true), 72, 0.026, 8, true), 0x8a5a34, [0, 0, 0]));
    const at = [-0.19, 0.5, 0.4], tilt = [0, -0.3, 0.12]; // 다리가 움직이는 높이(0.42 아래)에 많이 걸치면 걸을 때 비틀려요
    p.push(part(puffyStar(0.165), 0xffcf3a, at, tilt));
    for (const s of [-1, 1]) p.push(part(ball(0.016, 10), 0x5a3a1c, [at[0] - 0.024 + s * 0.04, at[1] + 0.01, at[2] + 0.079 + s * 0.012])); // 가방의 까만 눈
  }
  if (ask) { // 배에 새긴 물음표와 머리 위에 뜬 물음표
    const belly = (u, v) => { const x = u * 0.4 - 0.13, y = 0.22 + v * 0.38; return [x, y, 0.378 * Math.sqrt(1 - (x / 0.42) ** 2 - ((y - 0.48) / 0.462) ** 2)]; };
    for (const [at, r] of [[belly, 0.031], [(u, v) => [u * 0.62, 1.86 + v * 0.58, 0.05], 0.05]]) {
      const arc = [170, 130, 90, 50, 10, -30, -62].map((d) => at(0.23 * Math.cos(d * Math.PI / 180), 0.74 + 0.23 * Math.sin(d * Math.PI / 180)));
      const line = [...arc, at(0.01, 0.42), at(0, 0.3)];
      p.push(part(tube(curve(line), () => r, 40), 0xf08a24, [0, 0, 0]), ...[line[0], line.at(-1), at(0, 0.07)].map((c, i) => part(ball(i < 2 ? r : r * 1.35), 0xf08a24, c)));
    }
  }
  if (mug) { // 이장님 드릴 따뜻한 차
    p.push(part(new THREE.CylinderGeometry(0.13, 0.115, 0.22, 26), 0xfbf4e6, [0, 0.58, 0.54]), part(new THREE.TorusGeometry(0.13, 0.014, 8, 28), 0xffffff, [0, 0.69, 0.54], [Math.PI / 2, 0, 0]), part(new THREE.CylinderGeometry(0.118, 0.118, 0.01, 24), 0xa5622f, [0, 0.685, 0.54]),
      part(new THREE.CylinderGeometry(0.1285, 0.1225, 0.045, 26), 0xb3243a, [0, 0.57, 0.5402]));
    for (const x of [-0.045, 0.045]) p.push(part(tube(curve([[x, 0.74, 0.56], [x + 0.025, 0.79, 0.57], [x - 0.02, 0.84, 0.585], [x + 0.01, 0.89, 0.6]]), (u) => 0.011 * Math.sin(Math.PI * (0.15 + u * 0.8)), 12, 6), 0xffffff, [0, 0, 0]));
  }
}

// 머리 밑과 발밑을 살짝 어둡게 해서 솜인형처럼 두께가 보이게 해요
export function shade(geo) {
  const v = geo.attributes.position, c = geo.attributes.color;
  for (let i = 0; i < v.count; i++) {
    const y = v.getY(i), front = v.getZ(i) > 0.5 ? 0.3 : 1, k = 1 - front * 0.2 * Math.exp(-(((y - 0.74) / 0.1) ** 2)) - 0.16 * Math.max(0, 1 - y / 0.14);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return geo;
}

const knit = (g, turns, depth, R) => { // 고리를 털실처럼 꼬아요
  const v = g.attributes.position;
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), a = Math.atan2(y, x), cx = Math.cos(a) * R, cy = Math.sin(a) * R, t = Math.atan2(z, Math.hypot(x, y) - R), k = 1 + depth * Math.sin(a * turns + t); v.setXYZ(i, cx + (x - cx) * k, cy + (y - cy) * k, z * k); }
  g.computeVertexNormals(); return g;
};
export const softScarf = (color) => {
  const light = lum(color) > 150 ? mix(color, 0x8a6a4a, 0.22) : mix(color, 0xffffff, 0.72), out = [part(knit(new THREE.TorusGeometry(0.37, 0.112, 12, 96), 14, 0.055, 0.37), color, [0, 0.8, 0.02], [Math.PI / 2, 0, 0], [1, 0.95, 1])];
  for (const [x, len, tilt, z] of [[0.13, 0.34, -0.06, 0.45], [0.25, 0.26, 0.2, 0.41]]) { // 앞으로 내린 두 가닥과 술
    const at = (y) => [x + Math.sin(tilt) * (0.79 - y), y, z + (0.79 - y) * 0.06];
    out.push(part(new THREE.CapsuleGeometry(0.075, len - 0.1, 6, 14), color, at(0.79 - len / 2), [-0.1, 0, tilt], [1, 1, 0.45]),
      part(new THREE.CylinderGeometry(0.079, 0.079, 0.04, 18), light, at(0.79 - len * 0.68), [-0.1, 0, tilt], [1, 1, 0.5]));
    for (const d of [-0.045, -0.015, 0.015, 0.045]) { const [fx, fy, fz] = at(0.79 - len - 0.02); out.push(part(new THREE.CapsuleGeometry(0.013, 0.05, 3, 6), light, [fx + d * Math.cos(tilt), fy, fz], [-0.1, 0, tilt])); }
  }
  return out;
};
const fluff = (g, amp, k = 21) => { // 솜털처럼 올록볼록
  const v = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), d = amp * (Math.sin(x * k + 1) + Math.sin(y * k + 2) + Math.sin(z * k)); v.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d); }
  g.computeVertexNormals(); return g;
};
export const softHat = () => { // 끝이 옆으로 접힌 산타 모자
  const path = curve([[0, 1.68, 0], [0.01, 1.9, -0.01], [0.07, 2.08, -0.01], [0.22, 2.17, 0], [0.38, 2.09, 0.03], [0.45, 1.97, 0.05]]);
  return [part(tube(path, (u) => 0.31 * (1 - u) ** 0.8 + 0.035, 20, 16), 0xcf2438, [0, 0, 0]),
    part(fluff(new THREE.TorusGeometry(0.3, 0.095, 12, 56), 0.0085), 0xfdfaf3, [0, 1.72, 0.005], [Math.PI / 2 - 0.05, 0, 0]),
    part(fluff(ball(0.115, 22), 0.007, 34), 0xfdfaf3, [0.46, 1.91, 0.06])];
};
