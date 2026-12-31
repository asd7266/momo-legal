import * as THREE from "./three.min.js";
import { catGeometry, createVillage, COATS, TREE_R, WORLD_R, heightAt, smooth } from "./village.js";
import { createTree, TREE_H } from "./tree.js";
import { createXmas } from "./xmas.js";
import { createCozy, PLACES } from "./cozy.js";
import { readGuests } from "./guests.js";
import { createSound } from "./sound.js";
import { BASIC, createMyCat, fromHash, myHash } from "./mycat.js";
import { SUNRISE, clockText, gatherAt, nextSky, sunAt } from "./clock.js";
import { boxOf, createPost, takeKey } from "./post.js";
import { createAppSign } from "./app.js";
import { createPhoto } from "./photo.js";
import { createTogether, EVERY, MOODS, MOVES, roomOf, SAYS } from "./together.js";
import { addWish, CAT_WISHES, countVisit, isMine, loadWishes, MAX_BODY, read, removeWish, reportWish } from "./wishes.js";

const $ = (id) => document.getElementById(id);
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
// 시험용 주소 값은 내 컴퓨터에서만 들어요. 공개된 마을에서 주민 수를 꾸밀 수 없게요.
const q = local ? new URLSearchParams(location.search) : new URLSearchParams();
const film = q.has("film");
const start = q.has("at") ? Date.parse(q.get("at")) - Date.now() : 0;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!film) takeKey();

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: true, preserveDrawingBuffer: film });
} catch (e) {
  $("rule").textContent = "이 기기에서는 3D 마을을 열 수 없어요. 다른 브라우저로 열어 주세요.";
  $("coats").hidden = true; document.querySelector("#intro button").hidden = true;
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
// 주민 수. 마을 크기를 정하니 마을보다 먼저 읽고, 못 읽으면 처음 크기로 열어요
const town = await (async () => {
  if (q.has("count")) return { residents: Number(q.get("count")) };
  try {
    const r = await fetch("./village.json", { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    if (!Number.isInteger(d.residents) || d.residents < 0) throw new Error(`주민 수가 이상해요: ${d.residents}`);
    return d;
  } catch (e) { console.error("주민 수를 못 읽었어요", e); return null; }
})();
const village = createVillage({ tree: !film, places: film ? [] : PLACES, residents: film ? 0 : town?.residents }); // 릴스는 트리 없는 마을 그대로
const tree = film ? null : createTree(village.scene);
const xmas = film ? null : createXmas(village);
const sound = film ? null : createSound(PLACES);
const cozy = film ? null : createCozy(village, (...from) => sound.at(...from));
village.snow.visible = !calm;

let slow = false, lag = 0, tick = 0; // 느린 폰에서는 화면을 덜 촘촘하게 그려요
function resize() {
  renderer.setPixelRatio(film ? 1 : slow ? 1 : Math.min(devicePixelRatio, 2));
  const [w, h] = film ? [1080, 1920] : [innerWidth, innerHeight];
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 1 ? 58 : 45;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

// 주민 수 보여 주기
let asOf = "";
function showTown() {
  if (!town) { $("who").textContent = "주민 수를 불러오지 못했어요"; return; }
  village.setCount(town.residents);
  if (!town.asOf) return;
  const [, m, day] = town.asOf.split("-").map(Number);
  asOf = ` (${m}월 ${day}일 기준)`;
  $("who").textContent = `주민 ${town.residents.toLocaleString("ko-KR")}마리${asOf}`;
}

// 댓글로 초대한 고양이. 주민 수(팔로워 수)와 따로 세요
let guests = [];
try {
  const r = await fetch("./guests.json", { cache: "no-store", signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(r.status);
  const d = readGuests(await r.json()); guests = d.guests; for (const e of d.errors) console.error("초대 고양이 목록", e);
} catch (e) { console.error("초대 고양이를 못 읽었어요", e); }
// 링크로 부른 친구의 고양이. 들어서는 곳 바로 앞에서 기다려요
const boxId = boxOf(location.hash), own = boxId ? boxId === read("myBox", null)?.id : location.hash.split("&")[0] === myHash();
const called = film || own ? null : fromHash(location.hash, guests);
const everyone = guests; guests = guests.filter((g) => g !== called); // 이름표 단 고양이를 고른 우편함이면 그 고양이가 직접 나와서 기다려요
const friend = called && { ...called, spot: undefined, at: { x: 0.7, z: 12.4, rot: -0.85, y: 0 }, line: boxId ? "왔어? 우편함에 편지 하나만 넣어 줘." : "왔어? 기다리고 있었어." };
const company = () => friend ? [...guests, friend] : guests;
addEventListener("hashchange", () => location.reload());
function showGuests() {
  if (film) return;
  if (friend) { village.setGuests(company()); portrait(village.guests.at(-1).mesh.geometry, $("friendFace")); $("friendName").textContent = friend.name; $("friend").hidden = false; }
  if (!guests.length) return;
  const invited = guests.filter((g) => !g.resident).length;
  village.setGuests(company()); $("who").textContent = [$("who").textContent, invited && `초대 고양이 ${invited}마리`].filter(Boolean).join(", ");
  guests.forEach((g, i) => { const face = portrait(village.guests[i].mesh.geometry); faces.push([`#cat=guest-${encodeURIComponent(g.name)}`, g.name, face]); coatChoice("guests", `guest:${i}`, g.name, face); }); $("guests").hidden = false;
}

// 고를 고양이의 얼굴 사진. 마을 화면에 한 장씩 그린 다음 바로 옮겨 담아요
const SHOT = 256, studio = new THREE.Scene(), lens = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
const model = new THREE.Mesh(undefined, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
const lampA = new THREE.DirectionalLight(0xffeedd, 3.2), lampB = new THREE.DirectionalLight(0x9db8ff, 1.6);
lampA.position.set(-3, 4, 5); lampB.position.set(4, 3, -2);
studio.background = new THREE.Color(0x46507c); studio.add(model, lampA, lampB, new THREE.HemisphereLight(0xffffff, 0x8088aa, 2.1));
const VIEWS = { face: [1.7, 4.6, 1.38, -0.3], front: [1.5, 6.6, 1.0, -0.35], back: [1.5, 6.6, 1.0, Math.PI - 0.5],
  꾸벅: [1.7, 5.9, 1.05, -0.3, 0.45, 0, 0xe9ddca], 점프: [1.3, 6.5, 1.5, 0.35, -0.12, 0.45, 0xe9ddca], 빙글: [1.7, 6.2, 1.12, 2.5, 0, 0, 0xe9ddca], 하트: [1.7, 5.4, 1.3, -0.2, 0, 0, 0xe9ddca], mini: [1.7, 5.2, 1.45, -0.3, 0, 0, 0xe9ddca] }; // 카메라 높이, 거리, 보는 높이, 고양이 방향, 숙이기, 뛴 높이, 바탕색
function portrait(geometry, cv = document.createElement("canvas"), view = "face") {
  const [y, z, at, turn, tilt = 0, up = 0, back = 0x46507c] = VIEWS[view];
  cv.width = cv.height = SHOT; model.geometry = geometry; model.rotation.set(tilt, turn, 0); model.position.y = up; studio.background.set(back); lens.position.set(0, y, z); lens.lookAt(0, at, 0);
  renderer.setPixelRatio(1); renderer.setSize(SHOT, SHOT, false); renderer.render(studio, lens);
  cv.getContext("2d").drawImage(renderer.domElement, 0, 0); resize();
  return cv;
}
const faces = []; // 우편함에서 고를 고양이: [링크, 이름, 얼굴 사진]
function coatChoice(box, value, name, face) {
  const l = document.createElement("label"), i = document.createElement("input"), n = document.createElement("span");
  i.type = "radio"; i.name = "coat"; i.value = value; i.checked = value === "saechim"; n.textContent = name;
  l.append(i, face, n); $(box).append(l);
}
if (!film) for (const [id, c] of Object.entries(BASIC)) { const face = portrait(catGeometry(c)); faces.push([`#cat=coat-${id}`, c.name, face]); if (COATS[id]) coatChoice("coats", id, c.name, face); } // 모모는 이장이라 걷는 고양이에는 없어요

// 걷기
const me = { mesh: null, x: -1.2, z: 14, rot: Math.PI, goal: null, sitting: null }; // sitting: 앉은 자리
let yaw = 0, pitch = 0.6, dist = 13;
const keys = new Set();
const mark = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9, depthTest: false }));
mark.visible = false; village.scene.add(mark);

$("intro").addEventListener("submit", (e) => {
  e.preventDefault();
  const coat = new FormData(e.target).get("coat");
  const i = coat.startsWith("guest:") ? Number(coat.slice(6)) : -1;
  walkAs(i < 0 ? village.catMesh(coat) : village.takeGuest(i), i < 0 ? COATS[coat].name : guests[i].name, i < 0 ? `coat-${coat}` : `guest-${guests[i].name}`);
});
let asMine = false;
function walkAs(mesh, name, code) {
  me.x += Math.random() * 1.6 - 1.2; me.z += Math.random() * 4; // 같이 들어온 사람끼리 겹치지 않게
  me.mesh = mesh; me.name = name; me.face = portrait(mesh.geometry, undefined, "mini"); showPeople(visitors.size); together.start(code);
  for (const b of $("moves").children) portrait(mesh.geometry, b.querySelector("canvas"), b.textContent); // 몸짓 단추에 내 고양이가 그 몸짓을 하는 사진을 넣어요
  $("intro").hidden = true; $("bottom").hidden = $("sky").hidden = false; say(post.canWrite ? "빨간 우편함을 누르면 편지를 넣을 수 있어요." : "바닥을 누르면 걸어가요. 밀면 둘러봐요.");
}
const post = film ? null : createPost({ village, friend, faces, share, say: (t) => say(t), now: () => Date.now() + start });
const appSign = film ? null : createAppSign(village);
if (!film) createMyCat(portrait, (cat) => { village.setGuests([...company(), cat]); walkAs(village.takeGuest(company().length), cat.name, myHash().slice(5, 9)); asMine = true; post.made(); });

// 친구 부르기: 내가 만든 고양이로 걷고 있으면 링크에 담아 보내요
$("invite").addEventListener("click", () => share("고양이 마을", "", location.origin + location.pathname + inviteHash()));
const inviteHash = () => { const mine = asMine ? myHash() : "", room = together.room > 1 && `v=${together.room}`; return room ? `${mine ? `${mine}&` : "#"}${room}` : mine; }; // 사람이 많아 다른 방에 있으면 그 방으로 불러요
async function share(title, text, url) {
  if (navigator.share) {
    try { await navigator.share({ title, ...(text && { text }), url }); return; } catch (e) { if (e.name === "AbortError") return; } // 닫은 것은 그대로 두고, 못 보내면 복사해요
  }
  try { await navigator.clipboard.writeText(url); say("링크를 복사했어요."); alert("링크를 복사했어요. 붙여 넣어서 보내 주세요."); } catch { prompt("이 링크를 복사해 주세요", url); }
}

const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), fingers = new Map();
let moved = 0, pinch = 0;
const canvas = renderer.domElement;
canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); if (!fingers.size) moved = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
canvas.addEventListener("pointermove", (e) => {
  const p = fingers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p[0], dy = e.clientY - p[1];
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  moved += Math.abs(dx) + Math.abs(dy);
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoom((pinch - d) * 0.04); pinch = d; moved = 99;
  } else if (moved > 8 && orbit) { orbit.a -= dx * 0.007; orbit.y = Math.min(15, Math.max(3, orbit.y + dy * 0.03)); orbit.ask = false; }
  else if (moved > 8) { yaw -= dx * 0.006; pitch = Math.min(1.1, Math.max(0.12, pitch + dy * 0.004)); }
});
const zoom = (d) => { if (orbit) { orbit.d = Math.min(32, Math.max(9, orbit.d + d * 1.6)); return; } dist = Math.min(22, Math.max(6, dist + d)); };
const lift = (e) => { if (fingers.delete(e.pointerId) && e.type === "pointerup" && moved <= 8 && me.mesh) tap(e); };
canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift);
canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom(e.deltaY * 0.01); }, { passive: false });
addEventListener("keydown", (e) => { if (me.mesh && !orbit && !document.querySelector("dialog[open]") && /^(Arrow|Key[WASD]$)/.test(e.code)) { keys.add(e.code); e.preventDefault(); } });
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());

function tap(e) {
  const w = tree.pick(camera, e.clientX, e.clientY, innerWidth, innerHeight);
  if (w) openWish(w.id); else if (!orbit && post.mesh && hits(e, post.mesh)) post.tap(); else if (!orbit && hits(e, appSign.mesh)) appSign.open(); else if (!orbit) walkTo(e);
}
function hits(e, mesh) {
  ray.setFromCamera(pt.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  return ray.intersectObject(mesh)[0];
}
function walkTo(e) {
  const hit = hits(e, village.ground); if (!hit) return;
  standUp(); me.goal = { x: hit.point.x, z: hit.point.z };
  mark.position.set(hit.point.x, hit.point.y + 0.08, hit.point.z); mark.visible = true;
}

const hillSeat = (c) => ({ x: c.x, z: c.z, y: 0.52, rot: Math.PI, out: [c.x, c.z + 1.1], up: 1.4, pitch: 0.16, label: "의자에 앉기", ...(village.gathered && { pitch: 0.5, dist: 10, up: 0.6 }) }); // 다 모였을 때는 뒷줄 머리 위에서 봐요
function nearestSeat() {
  let best = null, near = Infinity;
  const look = (s, d) => { if (d < near) { near = d; best = s; } };
  village.chairs.forEach((c, i) => { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < 2.6 && !(village.gathered && i >= village.openChairs && i < village.openChairs + village.count)) look(hillSeat(c), d); }); // 주민이 앉은 의자는 빼요
  for (const s of cozy.seats) { if (s.move) s.move(last); const c = s.near ?? ((s.reach && s.view) || s); if (Math.hypot(c.x - me.x, c.z - me.z) < (s.near?.r ?? s.reach ?? 2.2)) look(s, Math.hypot(s.x - me.x, s.z - me.z)); }
  return best;
}
function standUp() {
  if (!me.sitting) return;
  [me.x, me.z] = me.sitting.out; me.sitting.end?.(); me.sitting = null; pitch = Math.max(pitch, 0.4); dist = 13;
}
$("sit").addEventListener("click", () => {
  if (me.sitting) { standUp(); return; }
  const s = nearestSeat(); if (s) sitOn(s);
});
function sitOn(s) {
  if (s.begin) { const t = calm ? 2 : last; s.begin(t, calm); s.move?.(t); }
  Object.assign(me, { x: s.x, z: s.z, rot: s.rot, sitting: s, goal: null }); mark.visible = false;
  yaw = s.view ? (s.move ? yaw : s.rot + 0.45) : s.rot + Math.PI; pitch = s.pitch ?? 0.34; if (s.dist) dist = s.dist; // 볼거리에서는 고양이 얼굴이 보이게 맞은편에서 봐요
}

// 구경하기: 고른 곳으로 바로 가요
function go(p, seat) {
  $("places").close(); $("fade").classList.add("on");
  setTimeout(() => {
    standUp(); if (orbit) { orbit = null; label("view", "트리 보기"); }
    const [x, z] = p.stand, rot = Math.atan2(p.x - x, p.z - z);
    Object.assign(me, { x, z, rot, goal: null }); mark.visible = false; yaw = rot + Math.PI; pitch = 0.42; dist = 13; eye.set(0, 0, 0); // 0이면 카메라가 바로 옮겨 가요
    if (seat) sitOn(seat);
    $("fade").classList.remove("on");
  }, calm ? 0 : 280);
}
// 해돋이 아침: 모두 언덕에 있을 때 비워 둔 맨 앞줄로 바로 가서 앉아요. 다른 사람이 앉은 자리는 피해요
$("hill").addEventListener("click", () => {
  const open = village.chairs.slice(0, village.openChairs), empty = open.filter((c) => [...visitors.values()].every((v) => Math.hypot(v.x - c.x, v.z - c.z) > 0.8)), from = empty.length ? empty : open;
  const c = from.sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[Math.floor(Math.random() * Math.min(4, from.length))]; // 가운데 가까운 네 자리 중 하나
  go({ x: c.x, z: c.z - 1, stand: [c.x, c.z] }, hillSeat(c));
});
const farFromHill = () => village.gathered && !!me.mesh && !orbit && !me.sitting && Math.hypot(me.x, me.z + 34) > 14;
for (const p of PLACES) {
  const b = document.createElement("button"), n = document.createElement("strong"), s = document.createElement("span");
  b.type = "button"; n.textContent = p.name; s.textContent = p.text; b.append(n, s); b.addEventListener("click", () => go(p)); $("list").append(b);
}
$("tour").addEventListener("click", () => $("places").showModal());
let here = "tree"; // 볼거리에 들어서면 한 번 알려 줘요
function enter() {
  const p = [...PLACES].reverse().find((q) => Math.hypot(q.x - me.x, q.z - me.z) < (q.r ? q.r + 1.6 : 15) || Math.hypot(q.stand[0] - me.x, q.stand[1] - me.z) < 1); // 트리 광장은 넓어서 맨 나중에 봐요
  if ((p?.id ?? "") === here) return;
  here = p?.id ?? ""; if (p?.r) say(`${p.name}. ${p.text}`);
}

function step(dt) {
  let dx = 0, dz = 0;
  const has = (...k) => k.some((c) => keys.has(c));
  const f = has("ArrowUp", "KeyW") - has("ArrowDown", "KeyS"), s = has("ArrowRight", "KeyD") - has("ArrowLeft", "KeyA");
  if (f || s) {
    dx = -Math.sin(yaw) * f + Math.cos(yaw) * s; dz = -Math.cos(yaw) * f - Math.sin(yaw) * s;
    me.goal = null;
  } else if (me.goal) { dx = me.goal.x - me.x; dz = me.goal.z - me.z; }
  const d = Math.hypot(dx, dz), go = Math.min(me.goal ? d : 1, (cozy.onIce(me.x, me.z) ? 8.5 : 5.2) * dt);
  if (d < 0.05) { me.goal = null; mark.visible = false; return false; }
  const ox = me.x, oz = me.z, to = me.goal; // to.side: 좁은 틈에 끼었을 때 돌아 나오는 쪽
  if (to) {
    if (d < (to.best ?? Infinity) - 0.3) { to.best = d; to.idle = 0; }
    else if ((to.idle += dt) > 8) { me.goal = null; mark.visible = false; return false; } // 갈 수 없는 곳이면 그만 걸어요
    if ((to.free = (to.free ?? 0) + dt) > 0.3) to.side = 0;
  }
  me.x += (dx / d) * go; me.z += (dz / d) * go;
  for (const o of village.obstacles) {
    const gap = Math.hypot(me.x - o.x, me.z - o.z), r = o.r + 0.5;
    if (gap < r) { // 옆으로 비켜 가기
      const near = Math.sign((me.x - o.x) * dz - (me.z - o.z) * dx) || 1; // 가려던 쪽에 가까운 옆
      if (to) { to.free = 0; if (!to.side && to.idle > 0.6) to.side = -near; }
      const px = (to?.side ? ox : me.x) - o.x, pz = (to?.side ? oz : me.z) - o.z, p = Math.hypot(px, pz) || 1, nx = px / p, nz = pz / p, slide = (to?.side || near * 0.7) * go;
      me.x = o.x + nx * r - nz * slide; me.z = o.z + nz * r + nx * slide;
      if (me.goal && Math.hypot(me.goal.x - o.x, me.goal.z - o.z) < r) { me.goal = null; mark.visible = false; }
    }
  }
  const out = Math.hypot(me.x, me.z);
  if (out > WORLD_R) { me.x *= WORLD_R / out; me.z *= WORLD_R / out; if (me.goal) { me.goal = null; mark.visible = false; } }
  const turn = Math.atan2(me.x - ox, me.z - oz) - me.rot;
  me.rot += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
  return true;
}

// 말풍선
const LINES = ["오늘 뭐 했어?", "소원 빌었어? 나는 빌었어.", "발 시리다. 그래도 좋다.", "여기 귤 있어.", "너도 이사 왔어?", "눈 밟는 소리 좋지?", "이장님이 의자를 잔뜩 놨더라.", "자려고 했는데 불 켜져 있길래."];
function momoLine() {
  if (village.gathered) return "새해다. 올해도 네 편이야.";
  return "왔구나! 트리에 소원 하나 걸고 가. 내가 잘 지키고 있을게.";
}
const head = new THREE.Vector3();
// 말풍선을 (x, z)에 선 고양이 머리 위에 놓아요. 화면 밖이면 가장자리에 붙이고(keep), 아니면 숨겨요
function place(el, x, z, up, keep) {
  head.set(x, heightAt(x, z) + up, z).project(camera);
  if (!keep) { const off = head.z > 1 || Math.abs(head.x) > 1.05 || Math.abs(head.y) > 1.05; if (el.hidden !== off) el.hidden = off; if (off) return; }
  const w = el.offsetWidth / 2 + 8, px = Math.min(innerWidth - w, Math.max(w, (head.x + 1) / 2 * innerWidth)), py = Math.max(110 + el.offsetHeight, (1 - head.y) / 2 * innerHeight);
  el.style.translate = `calc(${px}px - 50%) calc(${py}px - 100%)`; // transform이 아니라 translate라야 톡 튀는 움직임과 섞여요
}

// 같이 걷는 다른 사람들. 1.5초마다 온 자리까지 이어서 걸어요
const visitors = new Map(), FAR = 25, clockNow = () => performance.now() / 1000; // 화면 시계(last)는 뒤에 깔린 탭에서 멈춰요
function showPeople(n) {
  $("people").textContent = n ? `${n + 1}명이 같이 있어요` : "지금은 나 혼자예요"; $("real").hidden = !n; $("crowd").textContent = n + 1; $("crowd").hidden = !n;
  $("faces").replaceChildren(...[me, ...visitors.values()].slice(0, 5).map((w) => w.face).filter(Boolean)); // 여덟 명이면 줄이 넘쳐서 다섯까지
}
const together = film ? null : createTogether({
  guests: everyone, invited: roomOf(location.hash), count: showPeople,
  spot: () => ({ x: me.x, z: me.z, r: Math.atan2(Math.sin(me.rot), Math.cos(me.rot)), y: me.sitting?.y ?? 0 }),
  meet(id, cat, p) {
    if (!visitors.size) say("누가 왔어요. 초록 점이 있으면 진짜 사람이에요.");
    const v = village.addVisitor(cat); visitors.set(id, { ...v, face: portrait(v.mesh.geometry, undefined, "mini"), from: p, to: p, at: -99, x: p.x, z: p.z, y: p.y, rot: p.r });
  },
  hear(id, p) {
    const v = visitors.get(id), far = Math.hypot(p.x - v.x, p.z - v.z) > FAR; // 구경하기로 멀리 갔으면 바로 옮겨요
    Object.assign(v, { from: far ? p : { x: v.x, z: v.z, y: v.y }, to: p, at: clockNow() }); react(v, p);
  },
  leave(id) { const v = visitors.get(id); v.bubble?.remove(); village.takeOff(v); visitors.delete(id); },
});
const HEART = '<svg viewBox="0 0 24 24" role="img" aria-label="하트"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.600 2.500 5.700 4.700 3.500 7.400 3.500c1.900 0 3.600 1 4.600 2.700 1-1.700 2.700-2.700 4.600-2.700 2.700 0 4.900 2.200 4.900 5.100 0 3.400-2.500 6.900-9.500 11.900z"/></svg>';
function react(who, { say: s = null, move: m = null }) {
  if (m !== null && m !== 3 && !calm) who.act = { m, at: clockNow() };
  const text = s !== null ? SAYS[s] : m === null ? "" : m === 3 || calm ? ["안녕하세요", "폴짝", "빙글", "♥"][m] : ""; if (!text) return; // 움직임 줄이기를 켠 기기에는 몸짓을 글로 보여 줘요
  who.bubble?.remove(); const b = who.bubble = document.createElement("div"); b.className = `say${who === me ? " mine" : ""}${text === "♥" ? " heart" : ""}`;
  if (text === "♥") b.innerHTML = HEART; else b.textContent = text;
  $("bubbles").append(b); who.until = clockNow() + 5;
}
// 몸짓: 인사는 꾸벅, 점프는 두 번 폴짝, 빙글은 한 바퀴
function act(who, mesh, t) {
  const k = who.act && (t - who.act.at) / 1.2; if (!who.act) return; if (k >= 1) { who.act = null; return; }
  if (who.act.m === 0) mesh.matrix.multiply(slope.makeRotationX(Math.sin(k * Math.PI) * 0.5));
  else if (who.act.m === 1) mesh.matrix.elements[13] += Math.abs(Math.sin(k * Math.PI * 2)) * 0.9;
  else mesh.matrix.multiply(slope.makeRotationY(smooth(0, 1, k) * Math.PI * 2));
}
function bubble(who, up) {
  if (!who.bubble) return; if (clockNow() > who.until) { who.bubble.remove(); who.bubble = null; return; }
  if (orbit) who.bubble.hidden = true; else place(who.bubble, who.x, who.z, up);
}
function meetAll(t, dt) {
  for (const v of visitors.values()) {
    const k = Math.min(1, Math.max(0, t - v.at) / (EVERY + 0.15)), dx = v.to.x - v.from.x, dz = v.to.z - v.from.z, moving = k < 1 && Math.hypot(dx, dz) > 0.15 && !v.to.y;
    v.x = v.from.x + dx * k; v.z = v.from.z + dz * k; v.y = v.from.y + (v.to.y - v.from.y) * k;
    const turn = (moving ? Math.atan2(dx, dz) : v.to.r) - v.rot; v.rot += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    village.catMatrix(v.mesh.matrix, v.x, v.z, v.rot, t, 0, moving && !cozy.onIce(v.x, v.z), v.y); act(v, v.mesh, t); bubble(v, 3.1 + v.y);
    v.ring.position.set(v.x, heightAt(v.x, v.z) + 0.06, v.z); v.ring.visible = v.y < 0.1; // 앉거나 탈것에 타면 발밑이 땅이 아니라서 꺼요
  }
}
if (!film) {
  let quietUntil = 0;
  const open = (on) => { $("talk").hidden = !on; $("chat").setAttribute("aria-expanded", String(on)); };
  const choice = (box, key, i, text) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.addEventListener("click", () => {
    if (clockNow() < quietUntil) return; quietUntil = clockNow() + 1.5; // 도배 막기
    const news = { [key]: i }; together.tell(news); react(me, news); open(false);
  }); $(box).append(b); return b; };
  MOVES.forEach((text, i) => choice("moves", "move", i, text).prepend(document.createElement("canvas")));
  $("moves").lastElementChild.insertAdjacentHTML("beforeend", HEART.replace('role="img" aria-label="하트"', 'aria-hidden="true"'));
  const show = (mood) => { $("says").replaceChildren(); mood.says.forEach((i) => choice("says", "say", i, SAYS[i])); for (const b of $("moods").children) b.setAttribute("aria-pressed", String(b.textContent === mood.name)); };
  for (const mood of MOODS) { const b = document.createElement("button"); b.type = "button"; b.textContent = mood.name; b.addEventListener("click", () => show(mood)); $("moods").append(b); }
  show(MOODS[0]);
  $("chat").addEventListener("click", () => open(true)); $("hush").addEventListener("click", () => open(false)); canvas.addEventListener("pointerdown", () => open(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape") open(false); });
}
function talk() {
  const m = village.momo.userData.at;
  let best = { d: 2.8, text: "", x: 0, z: 0 };
  const dm = Math.hypot(m.x - me.x, m.z - me.z);
  if (dm < 3.4) best = { d: 0, text: momoLine(), x: m.x, z: m.z };
  [...village.cats, ...village.guests].forEach((c, i) => { if (!c.now) return; const d = Math.hypot(c.now.x - me.x, c.now.z - me.z); if (d < best.d) best = { d, text: c.line ?? LINES[i % LINES.length], ...c.now }; });
  const el = $("say"), off = !best.text || !!me.bubble; if (el.hidden !== off) el.hidden = off; // 내가 말하는 동안에는 주민 말풍선이 겹치지 않게 쉬어요
  if (off) return;
  if (el.textContent !== best.text) el.textContent = best.text;
  place(el, best.x, best.z, 2.7, true);
}

// 소원 트리
let orbit = null, wishes = [...CAT_WISHES], open = null;
let hintUntil = 0;
const say = (text) => { $("hint").textContent = text; hintUntil = performance.now() + 6000; };
const label = (id, text) => { $(id).querySelector("span").textContent = text; };
const showCount = (n) => label("next", n ? `소원 읽기 ${n.toLocaleString("ko-KR")}` : "소원 읽기");
let total = 0;
async function refresh() {
  try {
    const d = await loadWishes(); wishes = [...CAT_WISHES, ...d.list]; total = d.total; showCount(total);
  } catch (e) { console.error("소원을 못 불러왔어요", e); say("소원을 불러오지 못했어요. 조금 뒤에 다시 열어 주세요."); }
  tree?.setWishes(wishes);
}
function lookAtTree(spot) {
  orbit = spot ? { a: spot.a, y: spot.y, d: Math.hypot(spot.x, spot.z) + 9 } : { a: Math.atan2(me.z, me.x), y: 8.4, d: camera.aspect < 1 ? 27 : 23 };
  label("view", "걸어 다니기"); $("say").hidden = true; me.goal = null; mark.visible = false; keys.clear();
}
$("view").addEventListener("click", () => {
  if (orbit) { orbit = null; label("view", "트리 보기"); } else { lookAtTree(); say("장식을 누르면 소원이 열려요. 밀면 트리가 돌아가요."); }
});
function openWish(id) {
  const w = wishes.find((x) => x.id === id), spot = tree.spot(id); if (!w || !spot) return;
  open = id; tree.choose(id); lookAtTree(spot);
  $("letter").textContent = w.body; $("from").textContent = `${w.name || "이름 없는 집사"} 씀`;
  $("report").hidden = !!w.cat || isMine(id); $("remove").hidden = !isMine(id);
  if (!$("read").open) $("read").showModal();
}
const hanging = () => wishes.filter((w) => tree.spot(w.id));
const turnPage = (by) => { const list = hanging(), i = list.findIndex((w) => w.id === open); openWish(list[(i + by + list.length) % list.length].id); };
$("before").addEventListener("click", () => turnPage(1)); $("after").addEventListener("click", () => turnPage(-1)); // 다음은 더 오래된 소원
$("next").addEventListener("click", () => openWish(hanging().at(-1).id));
$("read").addEventListener("close", () => { tree.choose(null); if (orbit) orbit.d = Math.max(orbit.d, 19); });
for (const b of document.querySelectorAll("[data-close]")) b.addEventListener("click", () => b.closest("dialog").close());
function drop(id) { wishes = wishes.filter((w) => w.id !== id); tree.setWishes(wishes); $("read").close(); }
$("report").addEventListener("click", async (e) => {
  if (!confirm("이 소원을 신고할까요? 내 화면에서는 바로 사라져요.")) return;
  e.target.disabled = true;
  try { await reportWish(open); drop(open); say("신고했어요. 알려 줘서 고마워요."); } catch (err) { alert(err.message); }
  e.target.disabled = false;
});
$("remove").addEventListener("click", async (e) => {
  if (!confirm("내 소원을 지울까요? 되돌릴 수 없어요.")) return;
  e.target.disabled = true;
  try { await removeWish(open); drop(open); showCount(--total); say("소원을 지웠어요."); } catch (err) { alert(err.message); }
  e.target.disabled = false;
});
$("wish").addEventListener("click", () => { $("oops").hidden = true; $("write").showModal(); });
$("body").addEventListener("input", (e) => { $("count").textContent = `${e.target.value.length}/${MAX_BODY}`; });
$("write").querySelector("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("hang").disabled = true; $("oops").hidden = true;
  try {
    const w = await addWish($("name").value.trim(), $("body").value.trim());
    wishes.push(w); tree.setWishes(wishes); showCount(++total);
    e.target.reset(); $("count").textContent = `0/${MAX_BODY}`; $("write").close();
    lookAtTree(tree.spot(w.id)); tree.drop(w.id, performance.now() / 1000 + 0.5); sound.play("bell", 0.5); say("소원을 트리에 걸었어요.");
  } catch (err) { $("oops").textContent = err.message; $("oops").hidden = false; }
  $("hang").disabled = false;
});

// 하늘: 평소에는 지금 서울 하늘이고, 단추를 누르면 해가 움직여서 아침이나 밤으로 가요
let glide = { from: start, to: start, at: -1e9 }, away = false, skyLabel = "";
const shift = (ms) => glide.from + (glide.to - glide.from) * smooth(0, 7000, ms - glide.at);
$("sky").addEventListener("click", () => {
  const ms = performance.now(), from = shift(ms), t = Date.now() + from;
  let to = away ? start : nextSky(t, sunAt(t).alt > -3) - Date.now();
  while (to < from) to += 86400e3; // 해는 앞으로만 가요
  glide = { from, to, at: ms }; away = !away;
});

const eye = new THREE.Vector3(), look = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3(), V = new THREE.Vector3(), slope = new THREE.Matrix4();
// 고양이와 카메라 사이에 트리가 있으면 카메라를 당기면서 고양이 위로 올려요
const treeR = (y) => 7.4 * (1 - y / (TREE_H + 1));
function keepOutOfTree(from, to) {
  const y = heightAt(me.x, me.z) + 1.6;
  for (let k = 0.05; k <= 1; k += 0.05) {
    const x = me.x + (from.x - me.x) * k, z = me.z + (from.z - me.z) * k;
    if (Math.hypot(x, z) < treeR(y + (from.y - y) * k)) {
      const near = k - 0.05;
      from.set(me.x + (from.x - me.x) * near, y + (from.y - y) * near + (1 - near) * 5.5, me.z + (from.z - me.z) * near);
      to.lerp(V.set(me.x, y - 0.6, me.z), 1 - near); return;
    }
  }
}
// 사진: 지금 보는 쪽을 뒤에 두고, 고양이가 카메라를 봐요. 앉아 있으면 앉은 그대로 찍어요
const photoEye = new THREE.Vector3(), photoLook = new THREE.Vector3();
if (!film) createPhoto({ name: () => me.name, shoot(w, h) {
  const seat = me.sitting, y = heightAt(me.x, me.z) + (seat ? seat.y : 0), far = 7.6;
  photoLook.set(me.x, y + 1.8, me.z); photoEye.set(me.x + Math.sin(yaw) * far, y + 2.6, me.z + Math.cos(yaw) * far);
  photoEye.y = Math.max(photoEye.y, heightAt(photoEye.x, photoEye.z) + 0.8);
  if (!seat) village.catMatrix(me.mesh.matrix, me.x, me.z, yaw, 0, 0, false, 0);
  mark.visible = false; renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = 58; camera.updateProjectionMatrix(); camera.position.copy(photoEye); camera.lookAt(photoLook); camera.updateMatrixWorld();
  renderer.shadowMap.needsUpdate = true; renderer.render(village.scene, camera);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(renderer.domElement, 0, 0); // 화면 크기로 돌아가면 그림이 지워져서 옮겨 둬요
  resize(); return cv;
} });
let last = 0, clock = "";
function frame(ms) {
  const wait = ms - last * 1000; // 1초쯤 계속 30fps 아래면 느린 폰이에요
  lag = wait > 36 && wait < 250 ? lag + 1 : Math.max(0, lag - 1);
  if (!slow && lag > 30) { slow = true; resize(); }
  const t = ms / 1000, dt = Math.min(0.05, t - last); last = t;
  const now = Date.now() + start, sky = Date.now() + shift(ms), text = clockText(now);
  if (text !== clock) { clock = text; const left = text.split("해돋이까지 ")[1]; $("until").textContent = left ? "새해 첫 해돋이까지" : ""; $("clock").textContent = left ?? text; }
  const sun = sunAt(sky);
  village.setSun(sun, gatherAt(now));
  const go = away ? "지금 하늘로" : sun.alt > -3 ? "밤 보기" : "아침 보기";
  if (go !== skyLabel) { skyLabel = go; $("sky").title = go; $("sky").setAttribute("aria-label", go); }
  $("sky").classList.toggle("day", sun.alt > -3);
  if (hintUntil && ms > hintUntil) { hintUntil = 0; $("hint").textContent = ""; }
  const toHill = farFromHill();
  if ($("hill").hidden === toHill) { $("hill").hidden = !toHill; if (toHill) say(now < SUNRISE ? "다들 언덕에서 해를 기다리고 있어요." : "다들 언덕에서 해를 보고 있어요."); }
  let walking = false;
  if (me.mesh) {
    if (keys.size || me.sitting?.over?.(calm ? 2 : t)) standUp(); // 눈썰매는 다 내려가면 저절로 내려요
    walking = !orbit && !me.sitting && step(dt); const seat = me.sitting, at = seat?.view ?? me; // 볼거리에 앉으면 그곳을 가운데에 두고 봐요
    if (seat?.move) { seat.move(calm ? 2 : t); Object.assign(me, { x: seat.x, z: seat.z, rot: seat.rot }); }
    village.catMatrix(me.mesh.matrix, me.x, me.z, me.rot, t, 0, walking && !cozy.onIce(me.x, me.z), seat ? seat.y : 0); // 얼음 위에서는 미끄러져요
    act(me, me.mesh, t); together.tick();
    if (seat?.tilt) me.mesh.matrix.multiply(slope.makeRotationX(seat.tilt));
    if (seat?.chase) { const d = seat.rot + Math.PI - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3); } // 썰매 뒤를 따라가요
    if (!orbit) enter();
    const y = heightAt(at.x, at.z) + (seat?.air ? seat.y : 0), ahead = seat?.view ? 0 : 3.5, far = seat?.view ? Math.max(dist, camera.aspect < 1 ? 11 : 8) : dist;
    wantLook.set(at.x - Math.sin(yaw) * ahead, y + 1.5 + (seat ? seat.up ?? 0 : 0), at.z - Math.cos(yaw) * ahead); // 고양이보다 조금 앞을 봐요
    wantEye.set(at.x + Math.sin(yaw) * Math.cos(pitch) * far, y + 1.6 + Math.sin(pitch) * far, at.z + Math.cos(yaw) * Math.cos(pitch) * far);
    if (!orbit) keepOutOfTree(wantEye, wantLook);
    wantEye.y = Math.max(wantEye.y, heightAt(wantEye.x, wantEye.z) + 0.8);
    if (orbit) {
      const near = orbit.d < 16.5, low = $("read").open ? 2.6 : 0; // 편지가 열리면 장식이 그 위로 보이게
      wantLook.set(0, orbit.y - low, 0);
      wantEye.set(Math.cos(orbit.a) * orbit.d, orbit.y - low + (near ? 1 : 4.5), Math.sin(orbit.a) * orbit.d);
    }
    const can = seat ?? nearestSeat(), word = seat ? seat.leave ?? "일어나기" : can?.label;
    $("sit").hidden = !!orbit || !can; if (can && $("sit").textContent !== word) $("sit").textContent = word;
  } else {
    const a = calm ? 0.35 : 0.35 + Math.sin(t * 0.08) * 0.5;
    wantEye.set(Math.sin(a) * 37, 17, Math.cos(a) * 37); wantLook.set(0, camera.aspect < 1 ? 0.5 : 4, 0);
  }
  const k = last && eye.lengthSq() ? 1 - Math.exp(-dt * 5) : 1;
  eye.lerp(wantEye, k); look.lerp(wantLook, k);
  const gap = Math.hypot(eye.x, eye.z), r = treeR(eye.y); // 옮겨 가는 길에도 가지 속은 비켜 가요
  if (gap < r) { eye.x *= r / (gap || 1); eye.z *= r / (gap || 1); }
  camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld();
  village.update(calm ? 0 : t, me.mesh ? me : undefined);
  const day = smooth(-4, 6, sun.alt);
  tree.update(calm ? 2 : t, day); xmas.update(calm ? 2 : t, day); cozy.update(calm ? 2 : t, day, camera.position);
  sound.update(dt, me, { night: 1 - day, walking, ice: cozy.onIce(me.x, me.z), sledding: me.sitting?.spot === "sled" });
  meetAll(t, dt); if (me.mesh) { bubble(me, 3 + (me.sitting?.y ?? 0)); if (!orbit) talk(); }
  renderer.shadowMap.autoUpdate = !slow; renderer.shadowMap.needsUpdate = slow && ++tick % 3 === 0; // 느린 폰은 그림자를 세 번에 한 번만 그려요
  renderer.render(village.scene, camera);
  requestAnimationFrame(frame);
}

if (!film) countVisit();
showTown();
showGuests();
if (!film) await refresh();
if (local) Object.assign(window, { village, xmas, cozy, go, camera, renderer, me });
if (film) {
  // 릴스용: 화면 글과 자동 움직임 없이, 부른 순간만 그려요.
  for (const id of ["top", "intro", "bottom", "say", "sky"]) $(id).hidden = true;
  await document.fonts.load('62px "Do Hyeon"', "고양이마을주민0123456789").catch(() => {});
  village.setCount(village.count);
  // 장면 전체를 매번 받아서, 순서 없이 뽑아도 같은 그림이 나와요.
  const first = village.count;
  window.renderAt = (t, { from = [14, 27, 38], to = [0, -7, -4], fov = 58, count = first, arriveAt = null, lights = null, doors = {}, sky = 0, gather = false, chairs = village.chairs.length, momo = null, guests: invited = false } = {}) => {
    camera.position.set(...from); camera.lookAt(...to); camera.fov = fov; camera.updateProjectionMatrix();
    village.setSunrise(sky, gather);
    if (!!village.guests.length !== (invited && guests.length > 0)) village.setGuests(invited ? guests : []);
    village.setCount(0); if (arriveAt !== null) village.setCount(Math.max(0, count - 1)); // 마지막 한 마리만 걸어 나와요
    village.setCount(count, arriveAt);
    village.lightWindows(lights);
    for (const h of village.houses) village.setDoor(h.i, doors[h.i] ?? 0);
    village.setChairs(chairs); village.setMomo(momo);
    village.update(t); renderer.render(village.scene, camera);
  };
  window.renderAt(0);
} else requestAnimationFrame(frame);
