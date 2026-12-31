// 고양이 마을 3D 장면. 웹앱(main.js)과 릴스가 같이 써요.
// 모든 움직임은 시간 t(초)만으로 정해져서, 같은 t면 언제나 같은 그림이 나와요.
import * as THREE from "./three.min.js";
import { curlEar, details, earGeo, foldEar, innerEar, loop, lum, mix, shade, softHat, softScarf, tailParts, half, torbie } from "./plush.js";

export const COATS = {
  danpung: { name: "단풍이", fur: 0xf0b27c, mark: 0xd9803f, kind: "tabby" },
  gureum: { name: "구름이", fur: 0xf6f4f0 },
  bomi: { name: "봄이", fur: 0xf7f1e9, kind: "calico" },
  saechim: { name: "깜이", fur: 0x3a3633, ink: 0xf4efe8 },
  byeori: { name: "별이", fur: 0xcfd2ea, mark: 0xffe9a8, kind: "star" },
  hodu: { name: "호두", fur: 0xb0845c },
  kkabul: { name: "시루", fur: 0xc9c8ce, mark: 0x9a99a3, kind: "tabby" },
};
const COAT_IDS = Object.keys(COATS);
export const MOMO = { fur: 0x6b6e73, mark: 0xfbfaf8, kind: "stripe", sash: true, ears: false };

const HILL = { x: 0, z: -34, r: 18, h: 6 };
const BASE_R = 46, GROW_AT = [50, 100, 200, 400]; // 주민이 이 수가 될 때마다 바깥에 집이 한 바퀴 늘어요
// shortcut: 400마리 뒤로는 더 넓어지지 않아요. 주민이 천 마리에 가까워지면 GROW_AT에 숫자를 더하기
export const worldFor = (residents) => { const n = GROW_AT.filter((g) => residents >= g).length; return n ? BASE_R + 2 + n * 8 : BASE_R; };
export let WORLD_R = BASE_R; // 마을을 만들 때 주민 수로 정해요
const CHAIR_ROWS = 4, CHAIR_COLS = 10;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export const rand = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const flats = []; // 볼거리 자리는 땅을 평평하게 골라요. 릴스에서는 비어 있어요
export function heightAt(x, z) {
  let y = landAt(x, z);
  for (const f of flats) y = f.y + (y - f.y) * smooth(f.r + 0.8, f.r + 4, Math.hypot(x - f.x, z - f.z));
  return y;
}
function landAt(x, z) {
  const d = Math.hypot(x - HILL.x, z - HILL.z);
  const r = Math.hypot(x, z);
  const bumps = (Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.09 + 2)) * 0.35 * smooth(9, 26, r);
  return HILL.h * (1 - smooth(4, HILL.r, d)) + bumps;
}

function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}
export const part = (geo, color, pos, rot = [0, 0, 0], scale = [1, 1, 1]) =>
  paint(geo, color).applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));

const FACE_SPOTS = [[0.42, 0.24, 0.86, 0.4], [0.62, 0.7, 0.35, 0.45], [0.3, 0.66, 0.68, 0.22], [-0.38, 0.72, 0.58, 0.21], [-0.55, 0.62, 0.56, 0.15], [-0.66, -0.28, 0.7, 0.17], [-0.52, -0.4, 0.75, 0.12]]; // 얼굴에서의 방향과 크기
const MALINOIS_SPOTS = [[-0.36, 0.5, 0.8, 0.12], [0.36, 0.5, 0.8, 0.12]]; // 눈썹 점
// 발이 y=0, 앞이 +z, 키 약 1.9
const BLUSH_SPOTS = [[-0.68, -0.1, 0.72, 0.14], [0.68, -0.1, 0.72, 0.14]]; // 볼
const CURRY_SPOTS = [[-0.68, 0.7, 0.4, 0.56], [0.68, 0.7, 0.4, 0.58]]; // 양쪽 머리
const MILK_SPOTS = [[0, -0.24, 0.97, 0.27], [-0.13, -0.2, 0.97, 0.2], [0.13, -0.2, 0.97, 0.2], [-0.56, 0.76, 0.42, 0.5], [0.85, -0.5, 0.25, 0.4], [0.5, 0.5, -0.8, 0.55]]; // 우유 묻은 입가, 이마 한쪽, 볼 아래, 뒤
const BUZZ_SPOTS = [[0, 0.985, -0.17, 1.12]]; // 짧게 깎은 머리. 이마 위부터 뒤통수까지
const MILK_BODY = [[0.12, -0.15, 1, 0.62], [-0.9, 0.2, -0.4, 0.5]]; // 배와 등 옆
const CURRY_BODY = [[0.3, 0.3, -0.9, 0.75], [-0.72, -0.2, 0.68, 0.42]]; // 등과 옆구리
const DOT_SPOTS = [[0.12, 0.86, 0.5, 0.13], [-0.5, 0.62, 0.6, 0.1], [0.78, 0.02, 0.6, 0.1], [-0.72, -0.3, 0.62, 0.12], [0.6, 0.6, -0.5, 0.15], [-0.3, 0.3, -0.9, 0.14]]; // 드문드문 하얀 점
const DOT_BODY = [[0.35, 0.1, 0.93, 0.17], [-0.3, -0.25, 0.92, 0.14], [-0.8, 0.2, -0.5, 0.2], [0.5, 0, -0.85, 0.18]];
const CALICO = [[[-0.62, 0.74, 0.28, 0.52], 0xe3a167], [[0.62, 0.72, 0.3, 0.5], 0x3a3532], [[-0.2, 0.2, -0.95, 0.6], 0xe3a167]], CALICO_BODY = [[[0.75, 0, 0.6, 0.5], 0xe3a167], [[-0.85, 0.1, -0.2, 0.6], 0x3a3532]]; // 주황과 검정 얼룩
// 먼치킨: 다리와 몸통을 낮추고 머리는 그대로 내려요
const squat = (geo) => { const v = geo.attributes.position; for (let i = 0; i < v.count; i++) { const y = v.getY(i); v.setY(i, y < 0.2 ? y : y < 0.8 ? 0.2 + (y - 0.2) * 0.55 : y - 0.27); } return geo; };
// 길쭉한 고양이: 몸통만 위로 늘리고 머리는 그대로 올려요
const LONGER = 0.36, stretch = (geo) => { const v = geo.attributes.position; for (let i = 0; i < v.count; i++) { const y = v.getY(i); v.setY(i, y < 0.2 ? y : y < 0.65 ? 0.2 + (y - 0.2) * (1 + LONGER / 0.45) : y + LONGER); } return geo; };
const BENGAL_HEAD = [[-0.85, 0.1, 0.25, 0.17], [0.85, 0.1, 0.25, 0.17], [-0.8, 0.55, -0.1, 0.17], [0.8, 0.55, -0.1, 0.17], [-0.75, -0.05, -0.5, 0.18], [0.75, -0.05, -0.5, 0.18], [-0.35, 0.45, -0.85, 0.18], [0.35, 0.4, -0.85, 0.18], [0, -0.05, -1, 0.18]]; // 얼굴 앞은 비워 둬요
const BENGAL_BODY = [[-0.4, 0.25, 0.85, 0.2], [0.35, 0.1, 0.9, 0.2], [0, 0.55, 0.85, 0.17], [-0.95, 0.3, 0.25, 0.21], [0.95, 0.25, 0.2, 0.21], [-0.75, 0.35, -0.65, 0.21], [0.8, 0.4, -0.6, 0.21], [-0.2, 0.45, -0.9, 0.21], [-0.45, 0, -0.9, 0.2]];
// 무지개: 털색인 곳만 귀 끝의 빨강부터 발의 보라까지 높이에 따라 물들여요
const RAINBOW = [0xb58cf0, 0x7fa4ff, 0x6fd8e0, 0x86dc8a, 0xffe06b, 0xffb066, 0xff8590].map((c) => new THREE.Color(c));
const rainbow = (geo, fur) => {
  const v = geo.attributes.position, c = geo.attributes.color, f = new THREE.Color(fur), o = new THREE.Color();
  for (let i = 0; i < v.count; i++) {
    if (Math.abs(c.getX(i) - f.r) + Math.abs(c.getY(i) - f.g) + Math.abs(c.getZ(i) - f.b) > 0.01) continue;
    const h = Math.min(5.999, Math.max(0, (v.getY(i) / 1.95) * 6)), k = Math.floor(h);
    o.lerpColors(RAINBOW[k], RAINBOW[k + 1], h - k); c.setXYZ(i, o.r, o.g, o.b);
  }
  return geo;
};
export function catGeometry({ fur, ink = 0x1f1c1a, mark, kind, sash, ears = true, tail = fur, eyes, camera, pack, punch, ushanka, churu, bell, boxers, long, magic, fox, darkEyes, paws, soft, mug, smile, curl, fold, plush, bigEyes, tip, ...more }) { // plush: 이름표 단 고양이의 손질 (plush.js)
  const ball = (r, s = 20) => new THREE.SphereGeometry(r, plush && s > 24 ? 34 : plush && s > 19 ? 28 : s, plush && s > 24 ? 24 : plush && s > 19 ? 18 : Math.round(s * 0.7));
  const ear = (side) => (kind === "torbie" ? (side < 0 ? 0x7a5c42 : 0xb98149) : kind === "blaze" ? (side < 0 ? 0xe39a4a : mark) : kind === "calico" || kind === "calicoNose" || kind === "caliby" ? (side < 0 ? 0xe3a167 : 0x4a4440) : kind === "curry" || kind === "ears" || kind === "parted" ? mark : kind === "persian" ? 0x6b4429 : (kind === "patch" || kind === "face" || kind === "half" || kind === "cheese") && side > 0 ? mark : fur);
  const paw = paws ?? (kind === "malinois" || kind === "milk" || kind === "persian" ? mark : fur);
  const fine = kind === "curry" || kind === "milk" || kind === "persian" || (eyes && !kind); // 코와 ㅅ자 입, 귀 안쪽까지 그리는 고양이. 호떡은 코와 입술이 카레색이에요
  const p = [
    part(ball(0.42), fur, [0, 0.48, 0], [0, 0, 0], [1, 1.1, 0.9]),
    part(ball(0.6, 26), fur, [0, 1.2, 0.02], [0, 0, 0], [1.06, 0.93, 0.93]),
    ...(plush ? tailParts({ tip, tail: kind === "persian" ? 0x6b4429 : tail, long, puff: kind === "persian" || kind === "fluffy" ? 0.075 : soft ? 0.045 : 0, rings: kind === "tiger" || kind === "caliby" || kind === "bengal" || kind === "torbie" || kind === "cheeseTabby" ? mark : undefined })
      : [part(long ? new THREE.CapsuleGeometry(0.075, 1, 4, 8, 14).translate(0, 0.275, 0) : new THREE.CapsuleGeometry(0.075, 0.45, 4, 8), tail, [0.12, 0.5, -0.5], [-0.7, 0, -0.35])]),
    ...(smile ? [] : fine ? [-1, 1].map((s) => part(new THREE.TorusGeometry(0.05, kind === "curry" ? 0.021 : 0.014, 6, 12, Math.PI * 0.85), kind === "curry" ? 0xe8980f : ink, [s * 0.049, 1.115, 0.578], [0.1, s * 0.08, Math.PI * (s < 0 ? 1.05 : 1.1)]))
      : kind === "mic" ? [-1, 1].map((s) => part(new THREE.TorusGeometry(0.066, 0.02, 8, 16, Math.PI), 0x1f1c1a, [s * 0.066, 1.1, 0.592], [0.08, s * 0.1, Math.PI])) // 3을 눕힌 모양 입
      : [part(new THREE.TorusGeometry(0.1, 0.024, 6, 12, Math.PI * 0.8), ink, [0, 1.09, 0.565], [-0.12, 0, Math.PI * 1.1])]),
  ];
  if (["torbie", "cheeseTabby", "half"].includes(kind)) p.splice(0, 2, ...(kind === "half" ? half : torbie)(fur, mark, kind === "cheeseTabby")); // 몸과 머리를 칠한 것으로 바꿔요
  if (fox) for (const s of [-1, 1]) p.push( // 크고 뾰족한 여우 귀
    part(new THREE.ConeGeometry(0.27, 0.86, 24), fur, [s * 0.4, 1.9, 0], [0, 0, s * -0.3], [1, 1, 0.6]), part(new THREE.ConeGeometry(0.175, 0.62, 24), 0xfff6e6, [s * 0.385, 1.86, 0.085], [0, 0, s * -0.3], [1, 1, 0.55]));
  else if (ears) for (const s of [-1, 1]) p.push(part(curl ? curlEar(earGeo(), s) : fold && s > 0 ? foldEar() : plush ? earGeo() : new THREE.ConeGeometry(0.24, 0.5, 14), fold && s > 0 ? mix(ear(s), 0xffffff, 0.2) : ear(s), [s * (ushanka ? 0.41 : 0.36), ushanka ? 1.95 : 1.76, 0], [0, 0, s * -0.34], [1, 1, 0.7]));
  for (const s of [-1, 1]) p.push(
    part(ball(punch && s > 0 ? 0.15 : 0.13, 12), paw, punch && s > 0 ? [0.5, 0.86, 0.5] : camera || pack || mug ? [s * 0.25, 0.56, 0.44] : [s * 0.38, 0.62, 0.2]),
    part(ball(0.16, 12), paw, [s * 0.19, 0.12, 0.14], [0, 0, 0], [1, 0.75, 1.25]),
    ...(eyes ? [] : bigEyes ? [part(ball(0.122, 22), 0x1f1c1a, [s * 0.225, 1.25, 0.505], [-0.05, s * 0.38, 0], [1, 1.12, 0.6]), part(ball(0.036, 12), 0xffffff, [s * 0.229 - 0.036, 1.305, 0.558]), part(ball(0.018, 10), 0xffffff, [s * 0.229 + 0.036, 1.205, s > 0 ? 0.562 : 0.577])] // 큰 눈망울
      : [part(new THREE.CapsuleGeometry(0.042, 0.075, 4, 8), (kind === "face" || kind === "eyeHeart" || kind === "half") && s > 0 && lum(mark) < 90 ? 0xf4efe8 : ink, [s * 0.21, 1.25, 0.548], [-0.05, s * 0.35, 0], [1, 1, 0.6])]),
  );
  if (eyes) eyes.forEach((c, i) => { const s = i ? 1 : -1; p.push( // 눈동자 색. 화면에서 왼쪽, 오른쪽 차례예요
    ...(kind === "blush" ? [part(ball(0.1, 16), c, [s * 0.21, 1.25, 0.515], [-0.05, s * 0.35, 0], [1, 1.3, 0.6]), part(ball(0.032, 10), 0xffffff, [s * 0.215 - 0.025, 1.3, 0.572])] // 큰 눈의 반짝임
      : darkEyes ? [part(ball(0.125, 22), 0x1f1c1a, [s * 0.225, 1.25, 0.5], [-0.05, s * 0.38, 0], [1, 1.12, 0.6]), part(ball(0.098, 20), c, [s * 0.229, 1.25, 0.528], [-0.05, s * 0.38, 0], [1, 1.12, 0.6]), // 역안: 흰자가 까맣고 눈동자가 커요
        part(ball(0.066, 16), 0x1f1c1a, [s * 0.233, 1.25, 0.559], [-0.05, s * 0.38, 0], [1, 1.12, 0.6]), part(ball(0.028, 10), 0xffffff, [s * 0.233 - 0.034, 1.295, 0.585]), part(ball(0.014, 8), 0xffffff, [s * 0.233 + 0.03, 1.212, 0.588])]
      : fine || plush ? [part(ball(0.108, 18), c, [s * 0.225, 1.25, 0.505], [-0.05, s * 0.38, 0], [1, 1.12, 0.6]), part(ball(0.08, 16), 0x1f1c1a, [s * 0.229, 1.252, 0.533], [-0.05, s * 0.38, 0], [1, 1.12, 0.6]),
        part(ball(0.026, 10), 0xffffff, [s * 0.229 - 0.026, 1.295, 0.58]), part(ball(0.013, 8), 0xffffff, [s * 0.229 + 0.026, 1.215, 0.583])]
      : [part(ball(0.09, 16), c, [s * 0.21, 1.25, 0.522], [-0.05, s * 0.35, 0], [1, 1.2, 0.6]), // 색은 가장자리에만. 까만 눈동자가 작으면 무서워 보여요
        part(ball(0.06, 14), 0x1f1c1a, [s * 0.217, 1.262, 0.552], [-0.05, s * 0.35, 0], [1, 1.2, 0.6]), part(ball(0.021, 8), 0xffffff, [s * 0.217 - 0.022, 1.3, 0.588])])); });
  if (kind === "blush" && !plush) { // 귀 옆 리본
    for (const s of [-1, 1]) p.push(part(new THREE.ConeGeometry(0.13, 0.22, 12), 0xf27f9b, [0.3 + s * 0.12, 1.7, 0.27], [0, 0, s * Math.PI / 2 - 0.3], [1, 1, 0.5]));
    p.push(part(ball(0.065, 12), 0xe0607f, [0.3, 1.7, 0.29]));
  }
  if (kind === "tux" || kind === "moon" || kind === "mic") { // 목부터 가슴까지 하얀 털
    const bib = new THREE.SphereGeometry(0.432, 24, 10, 0, Math.PI * 2, 0, 0.85).rotateX(1.3);
    p.push(part(bib, mark, [0, 0.48, 0], [0, 0, 0], [1, 1.1, 0.9]));
  }
  const stripe = (x, len, w) => part(new THREE.TorusGeometry(0.575, w, 6, 12, len), mark, [x, 1.2, 0.02], [0, -Math.PI / 2, 0.75], [1, 0.97, 1]);
  if (kind === "stripe") p.push(part(new THREE.TorusGeometry(0.545, 0.07, 8, 18, 1.15), mark, [0, 1.2, 0.02], [0, -Math.PI / 2, 0.6], [1, 0.97, 1]));
  if (kind === "tabby" || kind === "heart") p.push(stripe(0, 1.1, 0.035), stripe(-0.16, 1.0, 0.03), stripe(0.16, 1.0, 0.03));
  const band = (r, len) => { // 끝으로 갈수록 가늘어지는 띠
    const g = new THREE.TorusGeometry(r, 0.042, 8, 24, len), v = g.attributes.position;
    for (let i = 0; i < v.count; i++) { const u = (i % 25) / 24, k = Math.sqrt(Math.sin(Math.PI * u)), x = Math.cos(u * len) * r, y = Math.sin(u * len) * r; v.setXYZ(i, x + (v.getX(i) - x) * k, y + (v.getY(i) - y) * k, v.getZ(i) * k); }
    return g;
  };
  if (kind === "tiger" || kind === "caliby") { // 볼, 등과 옆구리, 꼬리까지 감는 줄무늬
    for (const [x, r, len] of [[0, 0.536, 2.1], [-0.2, 0.508, 1.8], [0.2, 0.508, 1.8]]) p.push(part(band(r, len), mark, [x, 1.2, 0.02], [0, -Math.PI / 2, 0.62], [1, 1, 1])); // 이마부터 뒤통수까지
    const ring = (r, y, from, len, scale) => p.push(part(band(r - 0.022, len).rotateZ(from).rotateX(Math.PI / 2), mark, [0, y, scale[2] === 0.93 ? 0.02 : 0], [0, 0, 0], scale));
    for (const [y, len] of [[1.2, 0.75], [1.04, 0.65]]) for (const from of [-0.05, Math.PI + 0.05 - len]) ring(0.6 * Math.sqrt(1 - ((y - 1.2) / 0.558) ** 2), y, from, len, [1.06, 1, 0.93]);
    for (const [y, more] of [[0.32, 0.45], [0.48, 0.6], [0.64, 0.4]]) ring(0.42 * Math.sqrt(1 - ((y - 0.48) / 0.462) ** 2), y, Math.PI - more, Math.PI + more * 2, [1, 1, 0.9]);
    if (!plush) for (const y of [-0.02, 0.12, 0.25]) p.push(part(new THREE.TorusGeometry(0.072, 0.018, 6, 14).rotateX(Math.PI / 2).translate(0, y, 0), mark, [0.12, 0.5, -0.5], [-0.7, 0, -0.35]));
  }
  if (camera) p.push( // 두 발로 든 카메라
    part(new THREE.BoxGeometry(0.4, 0.25, 0.14), 0x2f3036, [0, 0.6, 0.53]), part(new THREE.BoxGeometry(0.402, 0.07, 0.142), 0xd9dade, [0, 0.7, 0.53]),
    part(new THREE.BoxGeometry(0.14, 0.07, 0.11), 0x2f3036, [0, 0.755, 0.53]), part(ball(0.026, 8), 0xe0453c, [0.14, 0.745, 0.53]),
    part(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 20), 0xd9dade, [0, 0.58, 0.62], [Math.PI / 2, 0, 0]), part(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 20), 0x2a4a78, [0, 0.58, 0.675], [Math.PI / 2, 0, 0]),
    part(ball(0.02, 8), 0xffffff, [-0.028, 0.61, 0.685]));
  if (punch) { // 앞으로 뻗은 냥냥펀치. 발바닥 젤리가 보여요
    p.push(part(new THREE.CapsuleGeometry(0.095, 0.24, 4, 10), fur, [0.42, 0.74, 0.31], [0.95, 0, -0.35]), part(ball(0.06, 12), 0xf29aae, [0.505, 0.845, 0.625], [0, 0, 0], [1.1, 0.85, 0.5]));
    for (const x of [-0.07, 0, 0.07]) p.push(part(ball(0.028, 8), 0xf29aae, [0.505 + x, x ? 0.915 : 0.935, 0.618], [0, 0, 0], [1, 1, 0.6]));
  }
  if (ushanka) { // 귀덮개가 달린 러시아 털모자
    p.push(part(new THREE.SphereGeometry(0.47, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x5a3d2a, [0, 1.6, 0], [0, 0, 0], [1.08, 0.8, 0.98]),
      part(new THREE.TorusGeometry(0.44, 0.11, 12, 32), 0xb8946c, [0, 1.6, 0.01], [Math.PI / 2, 0, 0], [1.12, 1, 1]), part(ball(0.2, 18), 0xb8946c, [0, 1.76, 0.41], [-0.2, 0, 0], [1.75, 1.15, 0.5]));
    for (const s of [-1, 1]) p.push(part(new THREE.CapsuleGeometry(0.16, 0.34, 6, 14), 0xb8946c, [s * 0.61, 1.26, 0.04], [0, 0, s * -0.04], [0.65, 1, 1.25]));
  }
  if (churu) p.push( // 입에 문 츄르
    part(new THREE.BoxGeometry(0.11, 0.34, 0.035), 0xf7c948, [0.17, 1.0, 0.655], [-0.15, 0.2, 1.05]), part(new THREE.BoxGeometry(0.114, 0.13, 0.039), 0xe8604c, [0.17, 1.0, 0.655], [-0.15, 0.2, 1.05]),
    part(ball(0.036, 10), 0xd98a5f, [0.012, 1.085, 0.642]));
  if (pack) p.push( // 두 발로 든 우유팩
    part(new THREE.BoxGeometry(0.26, 0.3, 0.2), 0xfbfaf8, [0, 0.58, 0.53]), part(new THREE.BoxGeometry(0.264, 0.1, 0.204), 0x4aa3df, [0, 0.55, 0.53]),
    part(new THREE.CylinderGeometry(0.02, 0.184, 0.13, 4, 1).rotateY(Math.PI / 4), 0x4aa3df, [0, 0.795, 0.53], [0, 0, 0], [1, 1, 0.77]), part(new THREE.BoxGeometry(0.2, 0.06, 0.025), 0xfbfaf8, [0, 0.875, 0.53]));
  if (kind === "star" && plush) { // 신청 고양이는 뾰족한 별
    const h = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.052 : 0.105, a = Math.PI / 2 + i * Math.PI / 5; return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)); }));
    p.push(part(new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), mark, [0, 1.53, 0.455], [-0.62, 0, 0]));
  } else if (kind === "star") p.push(part(new THREE.OctahedronGeometry(0.1), mark, [0, 1.52, 0.44], [-0.6, 0, 0], [1, 1.3, 0.5]));
  const spots = { face: FACE_SPOTS, malinois: MALINOIS_SPOTS, blush: BLUSH_SPOTS, curry: CURRY_SPOTS, milk: MILK_SPOTS, buzz: BUZZ_SPOTS, brow: MALINOIS_SPOTS, dots: DOT_SPOTS }[kind] ?? [];
  const cap = (r, [x, y, z, size], pos, scale, color = mark) => {
    const spot = new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, size);
    spot.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize()));
    p.push(part(spot, color, pos, [0, 0, 0], scale));
  };
  for (const s of spots) cap(0.613, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93]); // 얼굴의 둥근 얼룩. 진도리는 얼룩 속 눈을 밝게 그려요
  if (kind === "curry" || kind === "milk") {
    for (const s of kind === "milk" ? MILK_BODY : CURRY_BODY) cap(0.43, s, [0, 0.48, 0], [1, 1.1, 0.9]);
    const line = (x, r, len) => part(new THREE.TorusGeometry(r, 0.02, 6, 12, len), 0xd68a1c, [x, 1.2, 0.02], [0, -Math.PI / 2, 0.8], [1, 1, 1]);
    for (const s of kind === "curry" ? [-1, 1] : (fur >> 8 & 255) > 128 ? [1] : []) p.push(line(s * 0.22, 0.523, 0.42), line(s * 0.34, 0.472, 0.36)); // 치즈 줄무늬. 갈색처럼 어두운 털에는 안 그려요
  }
  if (fine) {
    p.push(part(ball(kind ? 0.046 : 0.036, 12), kind === "curry" ? 0xe8980f : kind ? 0xe08a80 : 0x6b5558, [0, 1.17, 0.592], [0, 0, 0], [1.2, 0.75, 0.6])); // 코
    if (!fox && !plush) for (const s of [-1, 1]) p.push(part(new THREE.ConeGeometry(0.15, 0.34, 12), kind ? 0xf6c3b4 : 0x6b5558, [s * 0.35, 1.76, 0.085], [0, 0, s * -0.34], [1, 1, 0.7])); // 귀 안쪽
  }
  if (kind === "heart") { // 배의 하얀 하트
    const h = new THREE.Shape(); h.moveTo(0, -0.15); h.bezierCurveTo(-0.3, 0.05, -0.13, 0.22, 0, 0.09); h.bezierCurveTo(0.13, 0.22, 0.3, 0.05, 0, -0.15);
    p.push(part(new THREE.ExtrudeGeometry(h, { depth: 0.05, bevelEnabled: false }), 0xffffff, [0, 0.52, 0.345], [-0.08, 0, 0], [1.15, 1.15, 1]));
  }
  if (kind === "persian") { // 연한 갈색, 진한 갈색, 하양이 섞인 긴 털. 볼과 가슴, 꼬리가 복슬복슬해요
    for (const s of MILK_SPOTS) cap(0.613, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93]);
    for (const s of [[0.62, 0.75, 0.25, 0.5], [-0.75, 0.55, -0.35, 0.6]]) cap(0.609, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93], 0x6b4429);
    cap(0.43, [-0.6, 0.1, -0.75, 0.8], [0, 0.48, 0], [1, 1.1, 0.9], 0x6b4429);
    for (const s of [-1, 1]) for (const [x, y, r] of [[0.53, 1.06, 0.16], [0.44, 0.9, 0.15]]) p.push(part(ball(r, 16), fur, [s * x, y, 0.12]));
    for (const [x, y, z, r] of [[-0.2, 0.7, 0.26, 0.15], [0.2, 0.7, 0.26, 0.15], [-0.09, 0.62, 0.32, 0.15], [0.09, 0.62, 0.32, 0.15], [0, 0.52, 0.31, 0.13]]) p.push(part(ball(r, 16), mark, [x, y, z], [0, 0, 0], [1, 1, 0.75]));
    if (!plush) p.push(part(ball(0.17, 14), 0x6b4429, [0.2, 0.72, -0.66], [-0.7, 0, -0.35], [1, 1.7, 1]));
  }
  if (kind === "fluffy" || soft) { // 온몸이 구름처럼 뭉실한 긴 털. 얼굴 앞은 매끈하게 남겨요
    const cloud = (r, n, amp, face) => {
      const geo = new THREE.SphereGeometry(r, face ? 44 : 30, face ? 30 : 20), v = geo.attributes.position, d = new THREE.Vector3(), size = 2.5 / Math.sqrt(n);
      const tufts = Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(q * Math.cos(a), y, q * Math.sin(a)); });
      for (let i = 0; i < v.count; i++) {
        d.fromBufferAttribute(v, i).normalize();
        const near = Math.min(...tufts.map((q) => q.angleTo(d))) / size, bump = Math.sqrt(Math.max(0, 1 - near * near));
        const bare = face ? THREE.MathUtils.smoothstep(d.z - Math.max(0, d.y) * 0.25, plush ? 0.3 : 0.45, plush ? 0.75 : 0.68) : 0;
        d.multiplyScalar(r * (plush ? 1 + amp * bump * (1 - bare) - bare * 0.01 : 1 + amp * bump - bare * (amp + 0.08))); v.setXYZ(i, d.x, d.y, d.z);
      }
      geo.computeVertexNormals(); return geo;
    };
    p.push(part(cloud(0.6, 60, 0.14, true), fur, [0, 1.2, 0.02], [0, 0, 0], [1.06, 0.93, 0.93]),
      part(cloud(0.42, 44, 0.16), fur, [0, 0.48, 0], [0, 0, 0], [1, 1.1, 0.9]),
      part(cloud(0.24, 26, 0.2), soft ? mix(fur, 0xffffff, 0.5) : mark, [0, 0.68, 0.24], [0.2, 0, 0], [1.15, 0.85, 0.8]));
    if (!plush) p.push(part(cloud(0.2, 26, 0.2), tail, [0.19, 0.66, -0.63], [-0.7, 0, -0.35], [1, 1.6, 1]));
  }
  if (kind === "bengal") { // 벵갈: 속이 연한 표범 무늬와 꼬리 고리
    for (const [x, r] of [[0, 0.54], [-0.13, 0.528], [0.13, 0.528]]) p.push(part(band(r, 1.3), mark, [x, 1.2, 0.02], [0, -Math.PI / 2, x ? 0.42 : 0.46]));
    for (const [x, y, z, size] of BENGAL_HEAD) { cap(0.611, [x, y, z, size], [0, 1.2, 0.02], [1.06, 0.93, 0.93]); cap(0.616, [x, y, z, size * 0.5], [0, 1.2, 0.02], [1.06, 0.93, 0.93], 0xb87333); }
    for (const [x, y, z, size] of BENGAL_BODY) { cap(0.428, [x, y, z, size], [0, 0.48, 0], [1, 1.1, 0.9]); cap(0.433, [x, y, z, size * 0.5], [0, 0.48, 0], [1, 1.1, 0.9], 0xb87333); }
    if (!plush) for (const y of long ? [0.05, 0.2, 0.35, 0.5, 0.65] : [-0.02, 0.12, 0.25]) p.push(part(new THREE.TorusGeometry(0.072, 0.02, 6, 14).rotateX(Math.PI / 2).translate(0, y, 0), mark, [0.12, 0.5, -0.5], [-0.7, 0, -0.35]));
  }
  if (bell) p.push( // 방울 달린 노란 목걸이
    part(new THREE.TorusGeometry(0.36, 0.045, 10, 36), 0xffd23f, [0, 0.76, 0.02], [Math.PI / 2 + 0.12, 0, 0], [1.05, 1, 1]),
    part(ball(0.085, 16), 0xf2b01e, [0, 0.7, 0.42]), part(new THREE.TorusGeometry(0.084, 0.01, 6, 20), 0xb97f10, [0, 0.7, 0.42], [Math.PI / 2, 0, 0]), part(ball(0.02, 8), 0x5b3a10, [0, 0.665, 0.495]));
  if (boxers) { // 하얀 고무줄과 단추가 달린 파란 사각팬티. 허리에서 한 벌이었다가 아래에서 두 다리로 갈라져요
    const at = (t, a, out = 0) => { // t: 허리 0, 밑단 1. a: 바깥쪽이 0, 앞이 90도
      const k = smooth(0.5, 1, t), c = Math.cos(a), z = Math.sin(a), mix = THREE.MathUtils.lerp;
      return [mix((0.44 + out) * Math.max(0, c), 0.24 + (0.22 + out) * c, k), mix(0.44, 0.12, t), mix((0.4 + out) * z, (0.325 + out) * z, k)];
    };
    const cloth = (s, from, to, out) => {
      const N = 40, R = 16, pos = [], idx = [];
      for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) { const [x, y, z] = at(from + (to - from) * i / R, j / N * Math.PI * 2, out); pos.push(s * x, y, z); }
      for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j, d = q + N + 1; idx.push(...(s > 0 ? [q, q + 1, d, q + 1, d + 1, d] : [q, d, q + 1, q + 1, d, d + 1])); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const tall = long ? 0.56 : 1, dot = (s, t, a) => { const [x, y, z] = at(t, a); p.push(part(ball(0.034, 12), 0xffffff, [s * x, y, z], [0, Math.atan2(s * Math.cos(a), Math.sin(a)), 0], [1, t < 0.75 ? tall : 1, 0.25])); };
    p.push(part(new THREE.SphereGeometry(0.428, 28, 10, 0, Math.PI * 2, 1.7, 0.75), 0x3f78c8, [0, 0.48, 0], [0, 0, 0], [1, 1.1, 0.9]),
      part(new THREE.TorusGeometry(0.436, 0.03, 10, 40), 0xffffff, [0, 0.44, 0], [Math.PI / 2, 0, 0], [1, 0.91, tall]));
    for (const s of [-1, 1]) {
      p.push(part(cloth(s, 0, 1, 0), 0x4a86d8, [0, 0, 0]), part(cloth(s, 0.93, 1, 0.008), 0xffffff, [0, 0, 0]));
      for (const [t, a] of [[0.3, 0.95], [0.62, 1.2], [0.28, 0.1], [0.68, 0.45], [0.7, -0.3], [0.32, -0.75], [0.66, -1.15]]) dot(s, t, a);
    }
    p.push(part(ball(0.026, 12), 0xffd23f, [0, 0.35, 0.405], [0, 0, 0], [1, tall, 0.4])); // 단추
  }
  if (kind === "mic") { // 하얀 입가에 헤드셋 마이크 같은 검은 무늬가 있는 턱시도
    for (const s of [[0, -0.3, 0.95, 0.4], [-0.32, -0.45, 0.83, 0.38], [0.32, -0.45, 0.83, 0.38]]) cap(0.613, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93]);
    const on = (az, el) => new THREE.Vector3(0.624 * Math.sin(az) * Math.cos(el), 1.2 + 0.547 * Math.sin(el), 0.02 + 0.547 * Math.cos(az) * Math.cos(el));
    const path = new THREE.CatmullRomCurve3([on(0.86, -0.2), on(0.68, -0.35), on(0.42, -0.46), on(0.12, -0.47)]);
    p.push(part(new THREE.TubeGeometry(path, 28, 0.034, 10), fur, [0, 0, 0]), part(ball(0.062, 16), fur, on(0.06, -0.47).toArray(), [0.45, 0, 0], [1.5, 0.95, 0.6]), part(ball(0.036, 12), 0xf0a3a0, [0, 1.17, 0.592], [0, 0, 0], [1.25, 0.8, 0.6]));
  }
  if (magic) { // 마법소녀: 이마의 별 머리띠, 귀 옆 리본, 짧은 망토, 프릴 치마, 별 요술봉
    const pink = 0xf58fb8, gold = 0xffcf4a, star = (r, ...at) => {
      const h = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.5 : r, a = Math.PI / 2 + i * Math.PI / 5; h[i ? "lineTo" : "moveTo"](q * Math.cos(a), q * Math.sin(a)); } h.closePath();
      return part(new THREE.ExtrudeGeometry(h, { depth: r * 0.25, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 3 }), gold, ...at);
    };
    const bow = (x, y, z, k, rot = 0) => { for (const s of [-1, 1]) p.push(part(loop(s, 0.25 * k, 0.12 * k), pink, [x, y, z], [0, 0, rot])); };
    const wrap = (from, len, rows) => new THREE.LatheGeometry(rows.map((v) => new THREE.Vector2(...v)), 60, from, len); // 앞뒤가 다 있는 얇은 천
    p.push(part(new THREE.TorusGeometry(0.575, 0.024, 8, 40, Math.PI - 0.7).rotateZ(0.35), gold, [0, 1.2, 0.03], [0.62, 0, 0], [1.06, 1, 1]), star(0.1, [0, 1.655, 0.36], [-0.5, 0, 0]));
    for (const s of [-1, 1]) { bow(s * 0.44, 1.66, 0.2, 1, s * -0.45); p.push(part(ball(0.055, 14), gold, [s * 0.44, 1.66, 0.25])); }
    p.push(part(wrap(Math.PI - 1.75, 3.5, [[0.54, 0.57], [0.47, 0.7], [0.39, 0.84], [0.36, 0.84], [0.44, 0.69], [0.51, 0.57], [0.54, 0.57]]), pink, [0, 0, 0]));
    const frill = (rows, waves, color) => { const g = wrap(0, Math.PI * 2, rows), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i), k = 1 + 0.06 * Math.sin(Math.atan2(z, x) * waves) * (0.44 - v.getY(i)) / 0.2; v.setX(i, x * k); v.setZ(i, z * k); } g.computeVertexNormals(); p.push(part(g, color, [0, 0, 0])); };
    frill([[0.6, 0.2], [0.53, 0.3], [0.43, 0.44], [0.4, 0.44], [0.57, 0.2], [0.6, 0.2]], 12, 0xffffff);
    frill([[0.58, 0.25], [0.52, 0.34], [0.435, 0.46], [0.4, 0.46], [0.55, 0.25], [0.58, 0.25]], 12, pink);
    bow(0, 0.76, 0.5, 1.15); p.push(star(0.075, [0, 0.76, 0.53], [0, 0, 0]));
    p.push(part(new THREE.CapsuleGeometry(0.026, 0.5, 4, 10), 0xffffff, [0.63, 0.78, 0.32], [0, 0, -0.62]), star(0.15, [0.82, 1.05, 0.3], [0, 0, -0.35]), part(ball(0.04, 12), pink, [0.76, 0.96, 0.33]));
  }
  if (kind === "dots") for (const s of DOT_BODY) cap(0.428, s, [0, 0.48, 0], [1, 1.1, 0.9]);
  if (kind === "chin") { cap(0.613, [0, -0.62, 0.78, 0.5], [0, 1.2, 0.02], [1.06, 0.93, 0.93]); cap(0.43, [0, -0.05, 1, 0.72], [0, 0.48, 0], [1, 1.1, 0.9]); } // 턱과 배만 다른 색
  if (kind === "parted") for (const at of [[0.5, 0.78, 0.36, 0.64], [-0.78, 0.55, 0.28, 0.58], [0.7, 0.45, -0.5, 0.85], [-0.85, 0.3, -0.4, 0.7]]) cap(0.611, at, [0, 1.2, 0.02], [1.06, 0.93, 0.93]); // 앞머리를 옆으로 가른 것 같은 이마 무늬
  if (kind === "belly") cap(0.43, [0, -0.05, 1, 0.72], [0, 0.48, 0], [1, 1.1, 0.9]);
  if (kind === "nose") p.push(part(ball(0.055, 14), mark, [0, 1.175, 0.582], [0, 0, 0], [1.25, 0.85, 0.6])); // 코 색만
  if (kind === "moon") p.push(part(ball(0.055, 14), mark, [0, 1.175, 0.578], [0, 0, 0], [1.1, 0.9, 0.6])); // 코의 하얀 점
  if (kind === "cave") { // 한쪽 어깨에 걸친 헐렁한 원시인 옷과 청진기. 블린은 의사예요
    const robe = new THREE.CylinderGeometry(0.42, 0.56, 0.5, 40, 6, true), v = robe.attributes.position;
    for (let i = 0; i < v.count; i++) { const t = 0.5 - v.getY(i) / 0.5, k = i % 41; v.setY(i, v.getY(i) + (1 - t) * v.getX(i) * 0.38 + (t > 0.99 && k % 4 === 0 ? 0.1 : 0)); } // 위는 비스듬히, 밑단은 들쭉날쭉
    p.push(part(robe, mark, [0, 0.45, 0.01], [0, 0, 0], [1, 1, 0.95]));
    p.push(part(new THREE.TorusGeometry(0.3, 0.025, 8, 28), 0x2f3036, [0, 0.72, 0.09], [Math.PI / 2 + 0.45, 0, 0], [1, 1.15, 1]),
      part(new THREE.CapsuleGeometry(0.022, 0.16, 4, 8), 0x2f3036, [0, 0.5, 0.5], [-0.15, 0, 0]), part(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 20), 0xd9dade, [0, 0.38, 0.535], [Math.PI / 2 - 0.1, 0, 0]));
  }
  if (kind === "eyeHeart") { // 한쪽 눈을 감싸는 하트. 얼굴 곡면에 붙여요
    const h = new THREE.RingGeometry(0, 1, 48, 8), v = h.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const r = Math.hypot(v.getX(i), v.getY(i)) * 0.0125, a = Math.PI / 2 - Math.atan2(v.getY(i), v.getX(i));
      const x = 0.22 + r * 16 * Math.sin(a) ** 3, y = 1.275 + r * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      v.setXYZ(i, x, y, 0.02 + 0.565 * Math.sqrt(1 - (x / 0.643) ** 2 - ((y - 1.2) / 0.565) ** 2));
    }
    h.computeVertexNormals(); p.push(part(h, mark, [0, 0, 0]));
  }
  if (kind === "mole") cap(0.617, [0.5, -0.2, 0.84, 0.065], [0, 1.2, 0.02], [1.06, 0.93, 0.93]); // 볼의 점
  if (kind === "cheese") { for (const [s] of CALICO) cap(0.61, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93]); for (const [s] of CALICO_BODY) cap(0.428, s, [0, 0.48, 0], [1, 1.1, 0.9]); } // 하얀 털에 한 가지 색 둥근 얼룩
  if (kind === "calicoNose" || kind === "caliby") { // 삼색 얼룩
    for (const [s, c] of CALICO) cap(0.61, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93], c);
    for (const [s, c] of CALICO_BODY) cap(0.428, s, [0, 0.48, 0], [1, 1.1, 0.9], c);
    if (kind === "calicoNose") p.push(part(ball(0.05, 14), 0xf0a3a0, [0, 1.175, 0.582], [0, 0, 0], [1.2, 0.8, 0.6]), ...(mark === undefined ? [] : [part(ball(0.024, 10), mark, [0.024, 1.185, 0.608])]));
  }
  if (kind === "blaze") { // 갈색 머리에 이마 가운데만 하얀 삼색. 몸은 주황과 갈색 얼룩
    const o = 0xe39a4a;
    for (const [s, c] of [[[-0.62, 0.5, 0.6, 0.58], mark], [[0.62, 0.5, 0.6, 0.58], mark], [[0, 0.3, -0.95, 1.05], mark], [[-0.62, 0.8, 0.12, 0.36], o]]) cap(c === o ? 0.614 : 0.61, s, [0, 1.2, 0.02], [1.06, 0.93, 0.93], c);
    for (const [s, c] of [[[0.75, 0, 0.6, 0.45], o], [[-0.85, 0.1, -0.2, 0.55], mark], [[0.4, 0.3, -0.85, 0.5], o]]) cap(0.428, s, [0, 0.48, 0], [1, 1.1, 0.9], c);
    p.push(part(ball(0.05, 14), 0xf0a3a0, [0, 1.175, 0.582], [0, 0, 0], [1.2, 0.8, 0.6]));
  }
  if (kind === "tie") { // 목의 넥타이 모양 하얀 털
    const flat = (pts) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((v) => new THREE.Vector2(...v))), { depth: 0.05, bevelEnabled: false });
    p.push(part(flat([[-0.08, 0.06], [0.08, 0.06], [0.045, -0.05], [-0.045, -0.05]]), mark, [0, 0.7, 0.33], [-0.3, 0, 0]),
      part(flat([[-0.04, 0], [0.04, 0], [0.095, -0.27], [0, -0.37], [-0.095, -0.27]]), mark, [0, 0.645, 0.345], [-0.08, 0, 0]));
  }
  if (kind === "tough") { // 치켜뜬 눈썹과 볼의 반창고. 꼬양이는 성격이 깡패예요
    for (const s of [-1, 1]) p.push(part(new THREE.CapsuleGeometry(0.03, 0.15, 4, 8), mark, [s * 0.21, 1.4, 0.515], [-0.25, s * 0.35, s * -1.2], [1, 1, 0.7]));
    for (const r of [0.8, -0.8]) p.push(part(new THREE.BoxGeometry(0.17, 0.055, 0.03), 0xf6dfb8, [0.41, 1.07, 0.435], [0.2, 0.75, r]));
  }
  if (kind === "malinois") {
    p.push(part(ball(0.3), mark, [0, 0.5, 0.17], [0, 0, 0], [0.95, 1.15, 0.8])); // 가슴
    for (const s of [-1, 1]) p.push(part(new THREE.ConeGeometry(0.15, 0.34, 12), mark, [s * 0.35, 1.76, 0.085], [0, 0, s * -0.34], [1, 1, 0.7])); // 귀 안쪽
  }
  if (kind === "patch") p.push(part(new THREE.SphereGeometry(0.607, 18, 12, 1.7, 1.25, 0.2, 1.15), mark, [0, 1.2, 0.02], [0, 0, 0], [1.06, 0.93, 0.93])); // 머리 한쪽 얼룩
  if (kind === "patch") p.push( // 등과 배 옆 얼룩
    part(new THREE.SphereGeometry(0.427, 16, 10, 4.1, 1.5, 0.7, 1.1), mark, [0, 0.48, 0], [0, 0, 0], [1, 1.1, 0.9]),
    part(new THREE.SphereGeometry(0.427, 16, 10, 0.2, 0.9, 1, 0.9), mark, [0, 0.48, 0], [0, 0, 0], [1, 1.1, 0.9]));
  if (sash) p.push(part(new THREE.TorusGeometry(0.44, 0.055, 6, 26), 0xf4ead8, [0, 0.52, 0], [Math.PI / 2, 0.75, 0], [1, 0.92, 1.6]));
  if (plush) {
    if (!fox && !(kind === "malinois")) for (const s of fold ? [-1] : [-1, 1]) p.push(curl ? part(curlEar(earGeo(0.64).translate(0, 0, 0.117), s), innerEar(ear(s)), [s * 0.36, 1.76, 0], [0, 0, s * -0.34], [1, 1, 0.7]) : part(earGeo(0.64), innerEar(ear(s)), [s * (ushanka ? 0.4 : 0.352), ushanka ? 1.94 : 1.75, 0.082], [0, 0, s * -0.34], [1, 1, 0.7])); // 귀 안쪽
    details(p, { fur, mark, kind, eyes, bigEyes, mug, smile, magic, ...more }, { cap, paw, fine, ink });
  }
  const cat = THREE.mergeGeometries(p), dyed = kind === "rainbow" ? rainbow(cat, fur) : cat;
  return plush ? shade(dyed) : dyed;
}

// 크리스마스 옷: 산타 모자와 목도리
export const HAT = () => [
  part(new THREE.ConeGeometry(0.29, 0.62, 16), 0xd8263c, [0.04, 2.0, 0], [0, 0, -0.16]),
  part(new THREE.TorusGeometry(0.28, 0.08, 8, 20), 0xfbfaf8, [0, 1.74, 0], [Math.PI / 2, 0, 0]),
  part(new THREE.SphereGeometry(0.1, 10, 8), 0xfbfaf8, [0.1, 2.32, 0]),
];
const SCARVES = [0xd8263c, 0x2f8a5a, 0x3c6fc4, 0xf2b233];
// 이름표 단 고양이 한 마리를 옷까지 입혀요. i는 목도리 색 차례
export const dressed = (look, i, festive = true) => {
  const g = !festive ? catGeometry(look) : THREE.mergeGeometries([catGeometry(look), ...(look.hat ? (look.plush ? softHat : HAT)() : []), ...(!look.magic && (look.scarf !== undefined || !look.hat) ? (look.plush ? softScarf : SCARF)(look.scarf ?? SCARVES[i % 4]) : [])]);
  return look.short ? squat(g) : look.long ? stretch(g) : g;
};
const SCARF = (color) => [
  part(new THREE.TorusGeometry(0.37, 0.095, 8, 22), color, [0, 0.82, 0.02], [Math.PI / 2, 0, 0], [1, 0.95, 1]),
  part(new THREE.BoxGeometry(0.17, 0.42, 0.07), color, [0.17, 0.6, 0.42], [-0.15, 0, 0.1]),
];

function houseParts(h) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(h.x, h.y, h.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.rot), new THREE.Vector3(h.s, h.s, h.s));
  const wall = [0x8a5a3c, 0xd8c3a0, 0x6f7a8c, 0xa56b4a][h.i % 4];
  const roof = new THREE.Shape([[-2.15, 0], [2.15, 0], [2.05, 0.3], [0.18, 1.9], [-0.18, 1.9], [-2.05, 0.3]].map((v) => new THREE.Vector2(...v)));
  const g = THREE.mergeGeometries([
    part(new THREE.BoxGeometry(3.4, 3, 3.2), wall, [0, 0.9, 0]),
    part(new THREE.ExtrudeGeometry(roof, { depth: 3.6, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }), 0xf3f7ff, [0, 2.3, -1.8]),
    part(new THREE.BoxGeometry(0.55, 1.2, 0.55), 0x7c6a63, [1, 3.9, -0.6]),
    part(new THREE.BoxGeometry(0.72, 0.2, 0.72), 0xf3f7ff, [1, 4.55, -0.6]),
    part(new THREE.BoxGeometry(1.24, 1.12, 0.1), 0xf4ead8, [-0.75, 1.3, 1.6]),
    part(new THREE.BoxGeometry(1.4, 0.16, 0.35), 0xf3f7ff, [-0.75, 0.72, 1.72]),
  ]);
  return g.applyMatrix4(m);
}

export const glowTexture = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

// 어두운 밤에도 제 색이 보이게 자기 색으로 은은하게 빛나는 재질
export const selfLit = (mat, k) => { mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`); }; return mat; };

// tree: 한가운데를 큰 트리 자리로 비우고, 표지판과 모모를 그 앞으로 옮겨요. 릴스는 tree 없이 써요
export const TREE_R = 7;

// 발걸음: 낮은 곳만 앞뒤로 움직여요. gait = (걸음 위상, 걷는 중이면 1). 땅을 딛는 발은 몸이 나아가는 만큼 뒤로 가서 미끄러져 보이지 않아요
const STEP = 0.2, pace = (seed) => 0.65 + seed * 0.3, stepRate = (seed) => (pace(seed) * Math.PI) / (2 * STEP), RUN = 13;
function walkingMat() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), gait = { value: new THREE.Vector2() };
  mat.userData.gait = gait.value;
  mat.onBeforeCompile = (s) => {
    s.uniforms.gait1 = gait;
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5) * 0.45; // 가장자리가 솜털처럼 보송하게\n#include <opaque_fragment>`);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      #ifdef USE_INSTANCING
        attribute vec2 gait;
      #else
        uniform vec2 gait1;
      #endif`).replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 g = gait;
      #else
        vec2 g = gait1;
      #endif
      float low = g.y * (1.0 - smoothstep(0.12, 0.42, position.y)), side = smoothstep(-0.08, 0.08, position.x) * 2.0 - 1.0;
      transformed.z -= low * side * cos(g.x) * ${STEP.toFixed(2)};
      transformed.y += low * max(0.0, side * sin(g.x)) * 0.13;`);
  };
  return mat;
}

// 눈 위의 발자국. 발바닥 그림만큼 땅 색을 빼서 눌린 눈처럼 보이고, 시간이 지나면 눈에 덮여 옅어져요
const PRINTS = 5000, PRINT_LIFE = 18; // shortcut: 5000개까지 남겨요. 걷는 고양이가 130마리를 넘으면 오래된 것부터 일찍 지워지니 늘리기
export const printFade = (age) => 1 - smooth(PRINT_LIFE * 0.4, PRINT_LIFE, age);
function createPrints(scene) {
  const cv = document.createElement("canvas"), c = cv.getContext("2d"); cv.width = cv.height = 64;
  c.fillRect(0, 0, 64, 64); c.fillStyle = "#fff"; c.filter = "blur(1px)";
  for (const [x, y, w, h] of [[32, 42, 15, 12], [13, 26, 6, 8], [26, 15, 6, 8], [39, 15, 6, 8], [51, 26, 6, 8]]) { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fill(); }
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(cv), blending: THREE.SubtractiveBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }), PRINTS);
  const born = new Float32Array(PRINTS), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color();
  mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh);
  let next = 0, faded = 0;
  const shade = (i, k) => mesh.setColorAt(i, C.setRGB(0.2 * k, 0.15 * k, 0.07 * k)); // 붉은빛을 더 빼서 푸른 그늘처럼
  return {
    add(x, z, rot, t) {
      const e = 0.2, y = heightAt(x, z);
      Y.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); // 비탈에 맞춰 눕혀요
      X.set(Math.cos(rot), 0, -Math.sin(rot)); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z);
      mesh.setMatrixAt(next, M.makeBasis(X, Y, Z).setPosition(x, y + 0.06, z)); shade(next, 1); born[next] = t;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      next = (next + 1) % PRINTS; mesh.count = Math.max(mesh.count, next || PRINTS);
    },
    fade(t) {
      if (!mesh.count || t - faded < 0.25) return; faded = t;
      for (let i = 0; i < mesh.count; i++) shade(i, printFade(t - born[i]));
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

// 산책: 막히지 않는 곧은 길을 골라 걷고, 닿으면 바로 다음 길을 골라요. 이미 안에 들어와 있는 자리는 막힌 것으로 치지 않아요
const PAD = 0.55, roamR = () => WORLD_R - 3, TREE_WALK_R = 15, WIDE_WALK_R = 36, SPOT_WALK_R = 4.5; // 이름표 단 고양이는 wide면 집과 볼거리 사이까지, 아니면 트리 둘레에서, spot이 있으면 그 자리 근처에서만 걸어요
export const pathClear = (a, b, blocks) => blocks.every((o) => {
  const dx = b.x - a.x, dz = b.z - a.z, k = Math.min(1, Math.max(0, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * k - o.x, a.z + dz * k - o.z) > o.r + PAD || Math.hypot(a.x - o.x, a.z - o.z) < o.r + PAD;
});
export function strollByTree(c, dt, blocks, cats) {
  const others = cats.filter((o) => o !== c);
  if (c.goal) { // 바로 앞에 다른 고양이가 있으면 길을 바꿔요
    const a = Math.atan2(c.goal.x - c.x, c.goal.z - c.z), ahead = Math.min(1.2, Math.hypot(c.goal.x - c.x, c.goal.z - c.z));
    if (!pathClear(c, { x: c.x + Math.sin(a) * ahead, z: c.z + Math.cos(a) * ahead }, others)) c.goal = null;
  }
  return roam(c, dt, [...blocks, ...others], c.spot ? SPOT_WALK_R : c.wide ? WIDE_WALK_R : TREE_WALK_R, c.spot);
}
export function roam(c, dt, blocks, reach = roamR(), [hx, hz] = [0, 0]) {
  for (let i = 0; !c.goal && i < 12; i++) {
    const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * Math.min(18, reach * 1.2), to = { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d };
    if (Math.hypot(to.x - hx, to.z - hz) < reach && blocks.every((o) => Math.hypot(to.x - o.x, to.z - o.z) > o.r + PAD) && pathClear(c, to, blocks)) c.goal = to;
  }
  if (!c.goal) return false;
  const dx = c.goal.x - c.x, dz = c.goal.z - c.z, d = Math.hypot(dx, dz), turn = Math.atan2(dx, dz) - c.rot, go = Math.min(d, pace(c.seed) * dt * Math.max(0, Math.cos(turn))); // 몸을 돌린 만큼만 나아가요
  if (d < 0.05) { c.goal = null; return true; }
  c.x += (dx / d) * go; c.z += (dz / d) * go;
  c.rot += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 3);
  return true;
}
export function createVillage({ tree: festive = false, places = [], residents: people = 0 } = {}) {
  WORLD_R = worldFor(people); const wide = WORLD_R / BASE_R; // 1이면 처음 크기
  for (const p of places) if (p.r) flats.push({ ...p, y: landAt(p.x, p.z) });
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x24345c, 45, 125 * wide);
  const vertexMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const catMat = () => (festive ? walkingMat() : vertexMat); // 릴스의 고양이는 예전처럼 통통 걸어요
  const add = (geo, mat = vertexMat, cast = true) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
  };

  // 하늘
  const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: 0 }, n: { value: 0 }, g: { value: new THREE.Vector2(0, -1) } },
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform float s, n; uniform vec2 g; varying vec3 d;
      void main(){ vec3 v=normalize(d); float h=clamp(v.y*1.6+.08,0.,1.); float east=pow(clamp(${festive ? "dot(v.xz,g)" : "-v.z"}*.5+.5,0.,1.),3.);
        vec3 night=mix(${festive ? "vec3(.045,.04,.13),vec3(.006,.008,.045)" : "vec3(.11,.17,.36),vec3(.018,.035,.12)"},h);
        night+=vec3(.42,.2,.16)*east*pow(1.-h,5.)*.55;
        vec3 day=mix(vec3(1.,.66,.42),vec3(.36,.58,.86),smoothstep(0.,.55,h));
        day=mix(day,vec3(.72,.8,.93),(1.-east)*.55);
        vec3 noon=mix(vec3(.72,.85,.97),vec3(.2,.46,.86),smoothstep(0.,.6,h));
        gl_FragColor=vec4(${festive ? "mix(mix(night,day,s),noon,n)" : "mix(night,day,s)"},1.);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);

  const starPos = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) {
    const a = rand(i) * Math.PI * 2, y = 0.12 + rand(i + 900) * 0.88, r = Math.sqrt(1 - y * y);
    starPos.set([Math.cos(a) * r * 220, y * 220, Math.sin(a) * r * 220], i * 3);
  }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(starPos, 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, fog: false }));
  scene.add(stars);

  const glow = glowTexture();
  const sun = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ color: 0xfff1c9, fog: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffb36b, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  halo.scale.setScalar(95); scene.add(sun, halo);

  // 빛
  const hemi = new THREE.HemisphereLight(0x9db8ff, 0x3a4468, 1.5);
  const key = new THREE.DirectionalLight(0xbdd0ff, 1.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, { left: -WORLD_R - 2, right: WORLD_R + 2, top: WORLD_R + 2, bottom: -WORLD_R - 2, near: 1, far: 150 * wide });
  scene.add(hemi, key, key.target);

  // 눈밭
  const g = new THREE.PlaneGeometry(260, 260, 160, 160).rotateX(-Math.PI / 2);
  for (let i = 0, p = g.attributes.position; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const ground = add(g, new THREE.MeshStandardMaterial({ color: 0xe9f0ff, roughness: 0.95 }), false);

  // 산: 해가 뜨는 쪽(-z)은 가운데를 비워요
  const peaks = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = (92 + rand(i + 40) * 22) * wide;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z < 0 && Math.abs(x) < 24) continue;
    const h = 16 + rand(i + 70) * 20;
    if (festive && z > 0 && Math.abs(x) < 24) continue; // 해가 지는 쪽은 비워요
    peaks.push(part(new THREE.ConeGeometry(h * 0.95, h, 7), 0xb9c8ea, [x, h / 2 - 3, z], [0, rand(i) * 3, 0]));
  }
  add(THREE.mergeGeometries(peaks), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), false);

  // 집: 광장에서 가까운 순서로 불이 켜져요
  const houses = [];
  const rings = [[14, 9, 0.35], [22, 14, 0.1], [30, 19, 0.2]];
  for (let r = 51; r < WORLD_R; r += 8) rings.push([r, Math.round(r / 2), rand(r)]);
  for (const [r, n, off] of rings) for (let k = 0; k < n; k++) {
    const a = ((k + off) / n) * Math.PI * 2, rr = r + (rand(k + r) - 0.5) * 2.2;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (Math.abs(x) < 6 || Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 1) continue;
    if (r > 50 && z < -30 && Math.abs(x) < 26) continue; // 해 뜨는 쪽 언덕 너머는 비워요
    const i = houses.length;
    houses.push({ i, x, z, y: heightAt(x, z), rot: Math.atan2(-x, -z) + (rand(i + 5) - 0.5) * 0.5, s: 0.95 + rand(i + 9) * 0.3 });
  }
  add(THREE.mergeGeometries(houses.map(houseParts)));
  const at = (h, x, z) => { // 집 앞을 기준으로 한 자리
    const c = Math.cos(h.rot), s = Math.sin(h.rot);
    return { x: h.x + (x * c + z * s) * h.s, z: h.z + (-x * s + z * c) * h.s };
  };
  const windows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.88), new THREE.MeshBasicMaterial({ color: 0xffffff }), houses.length);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glow, color: 0xff9d45, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), houses.length);
  // 문짝은 경첩이 x=0이고, 문 뒤 안쪽은 불이 켜지면 밝아요
  const doors = new THREE.InstancedMesh(THREE.mergeGeometries([
    part(new THREE.BoxGeometry(0.95, 1.65, 0.1), 0x5a3a2a, [0.475, 0.82, 0]), part(new THREE.SphereGeometry(0.06, 8, 6), 0xe8c777, [0.8, 0.8, 0.08]),
  ]), vertexMat, houses.length);
  const rooms = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.93, 1.63), new THREE.MeshBasicMaterial({ color: 0xffffff }), houses.length);
  doors.castShadow = doors.receiveShadow = true;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  for (const h of houses) {
    const w = at(h, -0.75, 1.67), l = at(h, -0.2, 3.3);
    windows.setMatrixAt(h.i, M.compose(V.set(w.x, h.y + 1.3 * h.s, w.z), Q.setFromAxisAngle(UP, h.rot), S.setScalar(h.s)));
    pools.setMatrixAt(h.i, M.compose(V.set(l.x, heightAt(l.x, l.z) + 0.14, l.z), Q.identity(), S.setScalar(1)));
    const r = at(h, 0.75, 1.615);
    rooms.setMatrixAt(h.i, M.compose(V.set(r.x, h.y + 0.82 * h.s, r.z), Q.setFromAxisAngle(UP, h.rot), S.setScalar(h.s)));
    h.door = at(h, 0.75, 1.9);
    setDoor(h.i, 0);
  }
  scene.add(windows, pools, doors, rooms);
  // 0 = 닫힘, 1 = 활짝
  function setDoor(i, open) {
    const h = houses[i], p = at(h, 0.275, 1.68);
    doors.setMatrixAt(i, M.compose(V.set(p.x, h.y, p.z), Q.setFromAxisAngle(UP, h.rot - Math.min(1, Math.max(0, open)) * 1.9), S.setScalar(h.s)));
    doors.instanceMatrix.needsUpdate = true;
  }

  // 나무
  const trees = [];
  for (let i = 0; trees.length < 90 && i < 600; i++) {
    const a = rand(i + 200) * Math.PI * 2, r = 17 + rand(i + 800) * 44, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 9 && z < 14 || Math.abs(x) < 5 || Math.hypot(x - HILL.x, z - HILL.z) < 15) continue;
    if (houses.some((h) => Math.hypot(h.x - x, h.z - z) < 4.2) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.4)) continue;
    trees.push({ x, z, s: 0.8 + rand(i) * 0.8 });
  }
  for (let i = 0; wide > 1 && i < WORLD_R * 5; i++) { // 넓어진 만큼 바깥에 더 심어요
    const a = rand(i + 6200) * Math.PI * 2, r = 46 + rand(i + 6800) * (WORLD_R - 30), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 6 || z < -30 && Math.abs(x) < 18 || places.some((p) => p.r && Math.hypot(p.x - x, p.z - z) < p.r + 3)) continue;
    if (houses.some((h) => Math.hypot(h.x - x, h.z - z) < 4.2) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 3.4)) continue;
    trees.push({ x, z, s: 0.8 + rand(i + 6200) * 0.8 });
  }
  const tree = THREE.mergeGeometries([
    part(new THREE.CylinderGeometry(0.2, 0.26, 0.9, 7), 0x5b4034, [0, 0.4, 0]),
    ...[[1.45, 1.9, 1.5], [1.15, 1.6, 2.6], [0.8, 1.4, 3.6]].flatMap(([r, h, y]) => [
      part(new THREE.ConeGeometry(r, h, 9), 0x3d6b5a, [0, y, 0]), part(new THREE.ConeGeometry(r * 0.78, h * 0.72, 9), 0xeef4ff, [0, y + h * 0.17, 0])]),
  ]);
  const treeMesh = new THREE.InstancedMesh(tree, vertexMat, trees.length);
  trees.forEach((t, i) => treeMesh.setMatrixAt(i, M.compose(V.set(t.x, heightAt(t.x, t.z), t.z), Q.setFromAxisAngle(UP, i), S.setScalar(t.s))));
  treeMesh.castShadow = treeMesh.receiveShadow = true; scene.add(treeMesh);

  // 언덕 위 빈 의자
  const chairs = [];
  for (let r = 0; r < CHAIR_ROWS; r++) for (let c = 0; c < CHAIR_COLS; c++) {
    const x = (c - (CHAIR_COLS - 1) / 2) * 1.6, z = HILL.z - 2.4 + r * 1.9;
    chairs.push({ x, z, y: heightAt(x, z) });
  }
  const chair = THREE.mergeGeometries([
    part(new THREE.BoxGeometry(0.95, 0.12, 0.85), 0xb98355, [0, 0.5, 0]),
    part(new THREE.BoxGeometry(0.95, 0.75, 0.1), 0xb98355, [0, 0.92, 0.4]),
    ...[-0.38, 0.38].flatMap((x) => [-0.32, 0.36].map((z) => part(new THREE.BoxGeometry(0.1, 0.5, 0.1), 0x8a5a3c, [x, 0.25, z]))),
  ]);
  const chairMesh = new THREE.InstancedMesh(chair, vertexMat, chairs.length);
  // 놓인 의자 수. 2.5면 세 번째 의자가 내려오는 중이에요
  function setChairs(n) {
    chairs.forEach((c, i) => {
      const k = smooth(0, 1, n - i);
      chairMesh.setMatrixAt(i, M.compose(V.set(c.x, c.y + (1 - k) * 0.9, c.z), Q.identity(), S.setScalar(Math.max(0.0001, Math.min(1, k * 2)))));
    });
    chairMesh.instanceMatrix.needsUpdate = true;
  }
  setChairs(chairs.length);
  chairMesh.castShadow = chairMesh.receiveShadow = true; scene.add(chairMesh);

  // 표지판
  const sign = festive ? { x: 3.4, z: 9.4 } : { x: 2.7, z: -1.4 };
  add(THREE.mergeGeometries([
    part(new THREE.BoxGeometry(0.2, 2.2, 0.2), 0x6b4632, [sign.x - 1.1, 1, sign.z - 0.15]), part(new THREE.BoxGeometry(0.2, 2.2, 0.2), 0x6b4632, [sign.x + 1.1, 1, sign.z - 0.15]),
    part(new THREE.BoxGeometry(3, 1.5, 0.18), 0xa8744a, [sign.x, 2, sign.z]), part(new THREE.BoxGeometry(3.2, 0.2, 0.36), 0xf3f7ff, [sign.x, 2.82, sign.z]),
  ]));
  const board = document.createElement("canvas"); board.width = 560; board.height = 270;
  const boardTex = new THREE.CanvasTexture(board); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = 4;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.35), new THREE.MeshBasicMaterial({ map: boardTex, transparent: true }));
  boardFace.position.set(sign.x, 2, sign.z + 0.1); scene.add(boardFace);

  // 이장 모모와 주민
  const momo = add(catGeometry(MOMO));
  const momoEars = [-1, 1].map((s) => { // 귀 밑동을 축으로 움직여요
    const e = new THREE.Mesh(part(new THREE.ConeGeometry(0.24, 0.5, 14), MOMO.fur, [0, 0.25, 0], [0, 0, 0], [1, 1, 0.7]), vertexMat);
    e.position.set(s * 0.277, 1.524, 0); e.castShadow = true; momo.add(e); return e;
  });
  if (festive) { const hat = new THREE.Mesh(THREE.mergeGeometries(HAT()), vertexMat); hat.castShadow = true; momo.add(hat); }
  const momoChair = new THREE.Mesh(chair, vertexMat);
  momoChair.position.set(0, 0.35, 0.85); momoChair.scale.setScalar(0.85); momoChair.castShadow = true; momo.add(momoChair);
  let momoPose = null; // 릴스에서만 정해요. null이면 스스로 서 있어요
  const residents = Object.fromEntries(COAT_IDS.map((id) => [id, null]));
  const coatGeo = Object.fromEntries(COAT_IDS.map((id, i) => [id, !festive ? catGeometry(COATS[id]) : THREE.mergeGeometries([catGeometry(COATS[id]), ...(i % 2 ? HAT() : SCARF(SCARVES[i / 2]))])]));
  const addCat = (geo) => { const m = add(geo, catMat()); m.matrixAutoUpdate = false; m.matrix.gait = m.material.userData.gait; return m; }, residentMat = catMat();
  let guests = []; // 이름표 단 고양이. resident면 주민 한 마리를 대신하고, 아니면 주민 수에 세지 않아요
  let cats = [], blocks = [], before = 0, count = 0, sunrise = 0, gathered = false;

  const obstacles = [...houses.map((h) => ({ x: h.x, z: h.z, r: 2.75 * h.s })), ...trees.map((t) => ({ x: t.x, z: t.z, r: 0.6 * t.s })), { x: sign.x, z: sign.z, r: 1.5 }];
  if (festive) obstacles.push({ x: 0, z: 0, r: TREE_R }, { x: 0.4, z: 9.6, r: 0.7 });
  const quiet = []; // 주민이 서지 않게 비워 두는 볼거리 자리
  const free = (x, z, pad) => [obstacles, quiet].every((list) => list.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + pad));

  function plazaSpots(n) {
    // shortcut: 5천 마리쯤부터는 고양이가 겹쳐 보여요. 그만큼 늘면 마을을 넓히기
    for (let gap = 1.35; ; gap *= 0.85) {
      const out = [];
      for (let k = 0; out.length < n; k++) {
        const r = 4 + gap * Math.sqrt(k), a = k * GOLDEN;
        if (r > WORLD_R - 2) break;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const inTheWay = (Math.abs(x) < 1.6 && z > 3 && z < 13) || Math.hypot(x - HILL.x, z - HILL.z) < 9;
        if (!inTheWay && free(x, z, 0.75)) out.push({ x, z, rot: Math.atan2(-x, -z) + (rand(k + 3) - 0.5) * 1.6, y: 0 });
      }
      if (out.length === n) return out;
    }
  }
  // 산책하는 고양이가 처음 서는 자리. 주민은 마을 전체에, 이름표 단 고양이는 inner와 reach 사이에 흩어져요
  function roamSpots(n, reach = roamR(), inner = 0) {
    const out = [];
    for (let k = 0; out.length < n; k++) {
      const a = rand(k + 3000 + inner) * Math.PI * 2, r = Math.sqrt(rand(k + 9000 + inner)) * reach, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (r >= inner && Math.hypot(x - HILL.x, z - HILL.z) > 9.7 && free(x, z, 0.75)) out.push({ x, z, rot: rand(k) * Math.PI * 2, y: 0 });
    }
    return out;
  }
  // 신청한 고양이가 처음 서는 트리 둘레. 여기서부터 걸어 다녀요. 첫 고양이는 들어서는 곳에서 맞고, 나머지는 둘레로 흩어져요. 새 고양이가 와도 있던 고양이 자리는 그대로예요
  function treeSpots(n) {
    const keep = [[-1.2, 14, 1.7], [0.7, 12.4, 1.7], [0.4, 9.6, 2.8], [-3.4, 10.2, 2.4]]; // 들어서는 곳, 친구 자리, 모모, 이정표
    for (const g of guests) if (g.spot) keep.push([g.spot[0], g.spot[1], 2.8]);
    const out = [{ x: 1.4, z: 14.2, rot: -0.5, y: 0 }];
    for (let k = 0; out.length < n; k++) {
      const a = 5.6 + k * 2.4, r = 8.8 + rand(k + 500) * (5.5 + k * 0.05), x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (free(x, z, 0.6) && pathClear({ x, z }, { x: Math.sin(a) * 8.3, z: Math.cos(a) * 8.3 }, [...obstacles, ...quiet]) && keep.every(([kx, kz, d]) => Math.hypot(kx - x, kz - z) > d) && out.every((o) => Math.hypot(o.x - x, o.z - z) > 2.8)) out.push({ x, z, rot: a + (rand(k + 900) - 0.5) * 1.2, y: 0 });
    }
    return out.slice(0, n);
  }
  const openChairs = festive ? CHAIR_COLS : 0; // 해돋이 때 맨 앞줄은 놀러 온 사람 자리로 비워 둬요
  function hillSpots(n) {
    const out = chairs.slice(openChairs, openChairs + n).map((c) => ({ x: c.x, z: c.z, rot: Math.PI, y: 0.52 })), seated = out.length;
    for (let gap = 1.45; out.length < n; gap *= 0.85) {
      out.length = seated;
      for (let row = 0; out.length < n; row++) {
        const z = HILL.z + 5.6 + row * gap, cols = 11 + row;
        if (z > WORLD_R - 4) break;
        for (let c = 0; c < cols && out.length < n; c++) {
          const x = (c - (cols - 1) / 2) * gap;
          if (Math.hypot(x, z) < WORLD_R && Math.hypot(x, z) > 2 && free(x, z, 0.7)) out.push({ x, z, rot: Math.PI, y: 0 });
        }
      }
    }
    return out;
  }

  function layout() {
    const plain = Math.max(0, count - guests.filter((g) => g.resident).length); // 이름표 없는 주민
    const walks = festive && !gathered; // 릴스 화면의 주민은 예전처럼 광장에 서 있어요
    const wide = guests.filter((g) => g.wide).length, near = walks && treeSpots(guests.length - wide), away = walks && roamSpots(wide, WIDE_WALK_R, TREE_WALK_R + 1);
    const spots = walks ? [...roamSpots(plain), ...guests.map((g) => (g.wide ? away : near).shift())] : (gathered ? hillSpots : plazaSpots)(plain + guests.length);
    const far = (p) => Math.hypot(p.x, 14 - p.z); // 들어서는 곳까지
    if (guests.length && !gathered && !walks) spots.sort((a, b) => far(b) - far(a)); // 이름표 단 고양이는 들어서는 곳 가까이에서 맞아 줘요
    guests.forEach((g, i) => { const p = spots[plain + i], on = walks && g.walks && { x: g.x, z: g.z, rot: g.rot }; Object.assign(g, { y: 0 }, p, !gathered && !walks && { rot: Math.atan2(-p.x, 14 - p.z) }, walks && g.spot && { x: g.spot[0], z: g.spot[1], rot: g.spot[2] }, on, g.at, { walks: walks && !g.at, goal: null, r: 0.6 }); }); // spot: 처음 서고 그 근처에서 걷는 자리, on: 걷던 자리, at: 언제나 서는 자리
    blocks = [...obstacles, ...quiet, { x: HILL.x, z: HILL.z, r: 9 }];
    cats = spots.slice(0, plain).map((p, i) => ({ ...p, coat: COAT_IDS[(i * 3 + Math.floor(rand(i) * 2)) % COAT_IDS.length], from: houses[i % houses.length].door, arrive: cats[i]?.arrive ?? -99, seed: rand(i + 50), ...(walks && { walks, ...(cats[i]?.walks && { x: cats[i].x, z: cats[i].z, rot: cats[i].rot }) }) })); // 걷던 주민은 걷던 자리에서 이어 가요
    for (const id of COAT_IDS) {
      const list = cats.filter((c) => c.coat === id);
      if (residents[id]) { scene.remove(residents[id]); residents[id].dispose(); residents[id] = null; }
      if (!list.length) continue;
      const m = residents[id] = new THREE.InstancedMesh(coatGeo[id], residentMat, list.length);
      if (festive) coatGeo[id].setAttribute("gait", new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2));
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.list = list; scene.add(m);
    }
  }
  // 초대 고양이의 머리 위 이름표
  function nameTag(name, visitor = false) { // visitor: 지금 들어와 있는 다른 사람. 밝은 이름표와 초록 점으로 주민과 구별해요
    const cv = document.createElement("canvas"), tex = new THREE.CanvasTexture(cv), tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    const g = cv.getContext("2d"), font = '52px "Do Hyeon", sans-serif';
    tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; cv.width = 640; cv.height = 80;
    const draw = () => {
      g.clearRect(0, 0, 640, 80); g.font = font; const dot = visitor ? 34 : 0, w = Math.min(600 - dot, g.measureText(name).width) + 44 + dot;
      g.fillStyle = visitor ? "rgba(255,246,228,.95)" : "rgba(20,19,58,.86)"; g.beginPath(); g.roundRect(320 - w / 2, 4, w, 72, 36); g.fill();
      g.fillStyle = visitor ? "#8c2338" : "#fff6e4"; g.textAlign = "center"; g.fillText(name, 320 + dot / 2, 59, 600 - dot);
      if (dot) { g.fillStyle = "#1fa35c"; g.beginPath(); g.arc(320 - w / 2 + 36, 40, 12, 0, Math.PI * 2); g.fill(); } tex.needsUpdate = true;
    };
    draw(); document.fonts?.load(font, name).then(draw).catch(() => {});
    tag.scale.set(3.6, 0.45, 1); tag.position.y = 2.35; return tag;
  }
  // 다른 사람 고양이 발밑의 초록 빛. 자리는 main.js가 고양이와 같이 옮겨요
  let ringMat; const ringGeo = new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2);
  function addRing() {
    if (!ringMat) {
      const cv = document.createElement("canvas"), x = cv.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); cv.width = cv.height = 128;
      for (const [k, a] of [[0, 0.3], [0.55, 0.24], [0.74, 0.55], [0.8, 0.5], [1, 0]]) g.addColorStop(k, `rgba(70,214,130,${a})`);
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
      ringMat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    }
    const ring = new THREE.Mesh(ringGeo, ringMat); scene.add(ring); return ring;
  }
  function takeOff({ mesh, tag, ring }) { scene.remove(mesh); if (ring) scene.remove(ring); mesh.geometry.dispose(); if (festive) mesh.material.dispose(); tag.material.map.dispose(); tag.material.dispose(); }
  function dress(name, look, i, visitor) {
    const mesh = addCat(dressed(look, i, festive)), tag = nameTag(name, visitor);
    if ((festive && look.hat) || look.ask) tag.position.y = 2.75; // 모자 방울이나 물음표를 가리지 않게
    if (look.long) tag.position.y += LONGER;
    mesh.add(tag); return { mesh, tag };
  }
  function setGuests(list) {
    guests.forEach(takeOff);
    guests = list.map(({ name, look, at, spot, tree, line, resident }, i) => {
      const { mesh, tag } = dress(name, look, i);
      return { name, at, spot, wide: !(tree || spot || at), line, resident, mesh, tag, seed: rand(i + 700), taken: false };
    });
    layout();
  }
  function drawBoard() {
    const x = board.getContext("2d"); x.clearRect(0, 0, 560, 270);
    x.textAlign = "center"; x.fillStyle = "#fff6e4";
    x.font = '62px "Do Hyeon", sans-serif'; x.fillText("고양이 마을", 280, 98);
    x.font = '96px "Do Hyeon", sans-serif'; x.fillText(`주민 ${count.toLocaleString("ko-KR")}`, 280, 212, 520);
    boardTex.needsUpdate = true;
  }
  // 켤 집 번호. null이면 주민 수만큼 가까운 집부터 켜요
  function lightWindows(list = null) {
    houses.forEach((h) => {
      const on = list ? list.includes(h.i) : h.i < count;
      rooms.setColorAt(h.i, C.set(on ? 0xffb14e : 0x10172c));
      windows.setColorAt(h.i, C.set(on ? 0xffc065 : 0x1b2440));
      pools.setColorAt(h.i, C.set(on ? 0xffffff : 0x000000));
    });
    windows.instanceColor.needsUpdate = pools.instanceColor.needsUpdate = rooms.instanceColor.needsUpdate = true;
  }

  // 주민 수를 바꿔요. t를 주면 새 주민은 그때 집에서 걸어 나와요.
  function setCount(n, t = null) {
    if (!Number.isInteger(n) || n < 0) throw new Error(`주민 수가 이상해요: ${n}`);
    const old = count; count = n; layout();
    if (t !== null) for (let i = old; i < cats.length; i++) cats[i].arrive = t + Math.min(6, (i - old) * 0.35);
    drawBoard(); lightWindows();
  }

  // 0 = 밤, 1 = 해가 다 뜬 아침
  function setSunrise(v, gather = v > 0) {
    sunrise = Math.min(1, Math.max(0, v));
    if (gather !== gathered) { gathered = gather; layout(); }
    const e = smooth(0, 1, sunrise);
    sky.material.uniforms.s.value = e;
    stars.material.opacity = 1 - smooth(0, 0.5, sunrise);
    sun.position.set(0, -16 + sunrise * 36, -170); sun.visible = sunrise > 0;
    halo.position.set(0, sun.position.y, -190); halo.material.opacity = smooth(0, 0.35, sunrise) * 0.9;
    hemi.color.set(0x9db8ff).lerp(C.set(0xffe6d0), e); hemi.groundColor.set(0x3a4468).lerp(C.set(0xb9a8b8), e); hemi.intensity = 1.5 + e * 0.5;
    key.color.set(0xbdd0ff).lerp(C.set(0xffc58f), e); key.intensity = 1.6 + e * 1.2;
    key.position.set(-28 * (1 - e), 48 - e * 22, 30 - e * 85);
    scene.fog.color.set(0x24345c).lerp(C.set(0xe9b99a), e);
    pools.material.opacity = 0.55 * (1 - e);
  }

  // 진짜 해의 자리로 하늘을 바꿔요. alt는 해의 높이(도), turn은 해돋이 0(-z), 해넘이 π(+z)
  const dir = new THREE.Vector3(), WHITE = new THREE.Color(0xffffff);
  function setSun({ alt, turn }, gather = false) {
    setSunrise((alt + 7) / 16, gather);
    const e = smooth(0, 1, sunrise), n = smooth(5, 20, alt), a = (alt * Math.PI) / 180;
    // 밤은 남보라색으로 어둡게 해서 등불이 돋보이게
    const d = 1 - e; hemi.color.lerp(C.set(0x8a86e8), d * 0.7); hemi.groundColor.lerp(C.set(0x2c2a5c), d); hemi.intensity -= d * 0.72;
    key.color.lerp(C.set(0xa9a4ff), d); key.intensity -= d * 0.75; scene.fog.color.lerp(C.set(0x1d1f4a), d);
    dir.set(Math.sin(turn) * Math.cos(a), Math.sin(a), -Math.cos(turn) * Math.cos(a));
    sky.material.uniforms.n.value = n; sky.material.uniforms.g.value.set(Math.sin(turn), -Math.cos(turn));
    sun.position.copy(dir).multiplyScalar(175); sun.lookAt(0, 0, 0); sun.visible = alt > -5;
    halo.position.copy(dir).multiplyScalar(195); halo.material.opacity *= 1 - n * 0.55;
    key.position.set(-28, 48, 30).lerp(V.set(dir.x * 75, Math.max(16, dir.y * 75), dir.z * 75), e).multiplyScalar(wide);
    key.color.lerp(WHITE, n * 0.8);
    hemi.color.lerp(C.set(0xdcebff), n); hemi.groundColor.lerp(C.set(0xc4cfe4), n);
    scene.fog.color.lerp(C.set(0xbfd6f0), n);
  }

  // 눈
  const SNOW = 900, snowBase = new Float32Array(SNOW * 3).map((_, i) => rand(i + 5000));
  const snowGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(SNOW * 3), 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: glow, color: 0xffffff, size: 0.32, transparent: true, depthWrite: false, opacity: 0.9 }));
  snow.frustumCulled = false; scene.add(snow);

  const prints = festive && createPrints(scene), ice = places.find((p) => p.id === "pond");
  function leavePrint(who, x, z, rot, t, phase) { // phase가 반 바퀴 돌 때마다 발 하나가 앞에 닿아요
    const side = phase < Math.PI ? -1 : 1, was = who.foot; who.foot = side;
    if (!was || was === side || (ice && Math.hypot(x - ice.x, z - ice.z) < ice.r)) return;
    prints.add(x + Math.cos(rot) * side * 0.17 + Math.sin(rot) * STEP, z - Math.sin(rot) * side * 0.17 + Math.cos(rot) * STEP, rot, t);
  }
  const gaitAt = (t, seed, moving) => (t * (moving === true ? RUN : moving) + seed) % (Math.PI * 2); // moving은 걸음 빠르기. true면 뛰어요
  function pose(t, seed, moving) {
    const hop = moving && !festive ? Math.abs(Math.sin(t * 9 + seed)) : 0, breathe = Math.sin(t * 2.2 + seed * 20) * 0.018;
    return { lift: hop * 0.22, sx: 1 - hop * 0.04 - breathe, sy: 1 + hop * 0.06 + breathe, lean: !moving ? 0 : festive ? Math.sin(gaitAt(t, seed, moving)) * 0.025 : Math.sin(t * 9 + seed) * 0.07 };
  }
  const E = new THREE.Euler(); M.gait = new THREE.Vector2();
  function catMatrix(out, x, z, rot, t, seed, moving, extraY = 0, who = out) { // who: 어느 발이 닿았는지 기억하는 고양이
    if (prints) { if (moving && !extraY) leavePrint(who, x, z, rot, t, gaitAt(t, seed, moving)); else who.foot = 0; }
    const p = pose(t, seed, moving); out.gait?.set(moving ? gaitAt(t, seed, moving) : 0, moving ? 1 : 0);
    return out.compose(V.set(x, heightAt(x, z) + p.lift + extraY, z), Q.setFromEuler(E.set(0, rot, p.lean)), S.set(p.sx, p.sy, p.sx));
  }

  function update(t, center = { x: 0, z: 0 }) {
    momo.matrixAutoUpdate = false;
    const m = momoPose ?? (gathered ? { x: 0, z: HILL.z - 4.6, rot: Math.PI } : { x: festive ? 0.4 : -0.4, z: festive ? 9.6 : -1, rot: 0.1 + Math.sin(t * 0.5) * 0.25 });
    const { walk = false, sit = false, bow = 0, ears = 0, carry = false } = m;
    catMatrix(momo.matrix, m.x, m.z, m.rot, t, 0.3, walk, sit ? 0.52 : 0); momo.matrix.multiply(M.makeRotationX(bow * 0.45)); momo.matrix.scale(S.setScalar(1.18)); momo.userData.at = m;
    momoEars.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = s * (-0.34 + ears * 0.26); e.scale.set(1, 1 + ears * 0.28, 1); });
    momoChair.visible = carry;
    const dt = Math.min(0.1, Math.max(0, t - before)); before = t; // 움직임 줄이기를 켠 기기는 t가 늘 0이라 가만히 서 있어요
    const company = guests.filter((g) => !g.taken), walkBlocks = [...blocks, ...company]; // 이름표 단 고양이도 걸어서 자리가 계속 바뀌어요
    for (const id of COAT_IDS) {
      const mesh = residents[id]; if (!mesh) continue;
      mesh.userData.list.forEach((c, i) => {
        const k = Math.min(1, (t - c.arrive) / 2.6);
        let x = c.x, z = c.z, rot = c.rot, moving = false;
        if (k < 1) {
          const f = Math.max(0, k); x = c.from.x + (c.x - c.from.x) * f; z = c.from.z + (c.z - c.from.z) * f;
          rot = Math.atan2(c.x - c.from.x, c.z - c.from.z); moving = f > 0;
        } else if (c.walks) {
          moving = dt > 0 && roam(c, dt, walkBlocks) && stepRate(c.seed); ({ x, z, rot } = c);
        } else if (!gathered && c.seed < 0.35) { // 몇 마리는 제자리 근처를 맴돌아요
          const w = t * 0.7 + c.seed * 40; x += Math.sin(w) * 0.4; z += Math.cos(w) * 0.4; rot = w + Math.PI / 2; moving = true;
        } else if (!gathered) rot += Math.sin(t * 0.6 + c.seed * 30) * 0.35;
        catMatrix(M, x, z, rot, t, c.seed * 6, moving, k < 1 ? 0 : c.y, c);
        if (k < 1) M.scale(S.setScalar(Math.max(0.0001, smooth(0, 0.15, k)))); // 문에서 쏙 나와요
        c.now = { x, z }; mesh.setMatrixAt(i, M); mesh.geometry.attributes.gait?.setXY(i, M.gait.x, M.gait.y);
      });
      mesh.instanceMatrix.needsUpdate = true; if (festive) mesh.geometry.attributes.gait.needsUpdate = true;
    }
    for (const g of company) {
      const moving = g.walks && dt > 0 && strollByTree(g, dt, blocks, company) && stepRate(g.seed);
      catMatrix(g.mesh.matrix, g.x, g.z, g.rot + (gathered || g.walks ? 0 : Math.sin(t * 0.6 + g.seed * 30) * 0.35), t, g.seed * 6, moving, g.y); g.now = { x: g.x, z: g.z };
    }
    if (prints) prints.fade(t);
    const a = snowGeo.attributes.position;
    for (let i = 0; i < SNOW; i++) {
      const sp = 1.1 + snowBase[i * 3] * 1.1;
      a.setXYZ(i, center.x + (snowBase[i * 3] - 0.5) * 60 + Math.sin(t * 0.6 + i) * 0.7, 24 - ((snowBase[i * 3 + 1] * 24 + t * sp) % 24), center.z + (snowBase[i * 3 + 2] - 0.5) * 60);
    }
    a.needsUpdate = true;
  }

  setSunrise(0); setCount(0); update(0);
  document.fonts?.load('62px "Do Hyeon"', "고양이마을주민0").then(drawBoard).catch(() => {});

  return {
    setDoor, setChairs, lightWindows, setMomo: (p) => { momoPose = p; }, houses,
    setSun, scene, ground, chairs, openChairs, sign, obstacles, quiet, momo, setCount, setSunrise, update, catMatrix,
    snow, catMesh: (id) => addCat(coatGeo[id]),
    addVisitor: ({ name, look }) => ({ ...dress(name, look, 0, true), ring: addRing() }), takeOff,
    setGuests, takeGuest: (i) => { guests[i].taken = true; guests[i].now = null; return guests[i].mesh; }, get guests() { return guests; },
    get cats() { return cats; }, get count() { return count; }, get sunrise() { return sunrise; }, get gathered() { return gathered; },
  };
}
