// 내 고양이 만들기. 만든 고양이는 이 브라우저에만 저장하고, 내 화면과 내 링크를 연 친구 화면에만 보여요
import { ASKED, PATTERNS, readGuests } from "./guests.js";
import { catGeometry, COATS } from "./village.js";

const COLORS = { "하양": "#f7f4ee", "크림": "#ecd3a8", "치즈": "#eda766", "갈색": "#8f6243", "회색": "#8d9198", "까망": "#2b2a2c" };
const FIRST = { name: "", fur: "하양", pattern: "없음", patternColor: "치즈", tail: "하양" };
const $ = (id) => document.getElementById(id);

// 고른 값을 초대 고양이와 같은 모양으로 바꿔요. 못 쓰는 이름이면 null
export function toCat({ name, fur, pattern, patternColor, tail }) {
  return readGuests([{ name, fur: COLORS[fur], pattern, patternColor: COLORS[patternColor], tail: COLORS[tail] }]).guests[0] ?? null;
}
// 친구에게 보내는 링크의 # 뒤. 서버로는 가지 않아요. 보낸 링크가 살아 있게 COLORS와 PATTERNS는 순서를 바꾸지 말고 뒤에만 더해요
const LOOK = [["fur", COLORS], ["pattern", PATTERNS], ["patternColor", COLORS], ["tail", COLORS]];
export const toHash = (c) => `#cat=${LOOK.map(([k, list]) => Object.keys(list).indexOf(c[k])).join("")}-${encodeURIComponent(c.name.trim())}`;
// 있는 고양이를 고른 링크는 #cat=coat-아이디, #cat=guest-이름이에요. 이름표 단 고양이가 마을을 떠나도 링크는 열려요
export const BASIC = { momo: { name: "모모", fur: 0x6b6e73, mark: 0xfbfaf8, kind: "stripe" }, ...COATS };
export function fromHash(hash, guests = []) {
  const m = /^#cat=(coat|guest)-([^&]+)(&|$)/.exec(hash);
  if (!m) { const c = picks(hash); return c && toCat(c); }
  if (m[1] === "coat") return Object.hasOwn(BASIC, m[2]) ? { name: BASIC[m[2]].name, look: BASIC[m[2]] } : null;
  try { const name = decodeURIComponent(m[2]); return guests.find((g) => g.name === name) ?? toCat({ ...FIRST, name }); } catch { return null; } // 잘린 링크
}
function picks(hash) {
  const m = /^#cat=(\d{4})-([^&]+)(&|$)/.exec(hash); if (!m) return null; // & 뒤에는 우편함 번호가 올 수 있어요 (post.js)
  try {
    const c = Object.fromEntries(LOOK.map(([k, list], i) => [k, Object.keys(list)[m[1][i]]])); c.name = decodeURIComponent(m[2]);
    return Object.values(c).includes(undefined) ? null : c;
  } catch { return null; } // 잘린 링크
}
export const saveHash = (hash) => { const c = picks(hash); if (!c || !toCat(c)) return false; save(c); return true; };
export const myHash = () => { const c = load(); return c ? toHash(c) : ""; };

function load() {
  try { const c = JSON.parse(localStorage.getItem("myCat")); return c && toCat(c) ? c : null; } catch { return null; }
}
function save(c) {
  try { localStorage.setItem("myCat", JSON.stringify(c)); } catch (e) { console.error("이 브라우저에 저장하지 못했어요", e); }
}

function choices(box, key, names, swatch) {
  for (const n of names) {
    const l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
    i.type = "radio"; i.name = key; i.value = n; t.textContent = n; l.append(i);
    if (swatch) { const d = document.createElement("i"); d.style.background = COLORS[n]; l.append(d); }
    l.append(t); $(box).append(l);
  }
}

// portrait(geometry, canvas, view)로 사진을 찍고, 다 만들면 enter(cat)을 불러요
export function createMyCat(portrait, enter) {
  const form = $("make").querySelector("form"), pick = () => Object.fromEntries(new FormData(form));
  choices("furs", "fur", Object.keys(COLORS), true);
  choices("patterns", "pattern", Object.keys(PATTERNS).filter((n) => !ASKED.includes(n)), false);
  choices("marks", "patternColor", Object.keys(COLORS), true);
  choices("tails", "tail", Object.keys(COLORS), true);
  const shoot = (c, cv, view) => { const g = catGeometry(toCat({ ...c, name: "고양이" }).look); portrait(g, cv, view); g.dispose(); };
  const draw = () => {
    const c = pick();
    $("marks").hidden = c.pattern === "없음" || c.pattern === "삼색"; // 삼색은 색이 정해져 있어요
    shoot(c, $("front"), "front"); shoot(c, $("back"), "back");
  };
  function showMine() {
    const c = load(); if (!c) return;
    $("mineName").textContent = c.name.trim(); $("mineText").textContent = "내 고양이로 걷기";
    $("plus").hidden = true; $("mineFace").hidden = false; shoot(c, $("mineFace"), "face");
  }
  let tailTouched = false;
  $("mine").addEventListener("click", () => {
    const old = load(), c = old ?? FIRST; tailTouched = !!old;
    for (const [k, v] of Object.entries(c)) if (form.elements[k]) form.elements[k].value = v;
    $("nope").hidden = true; draw(); $("make").showModal();
  });
  form.addEventListener("input", (e) => {
    if (e.target.name === "tail") tailTouched = true;
    if (e.target.name === "fur" && !tailTouched) form.elements.tail.value = e.target.value; // 꼬리는 고르기 전까지 털색을 따라가요
    if (e.target.name === "name") $("nope").hidden = true; else draw();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const c = pick(), cat = toCat(c);
    if (!cat) { $("nope").hidden = false; form.elements.name.focus(); return; }
    save(c); showMine(); $("make").close(); enter(cat);
  });
  showMine();
}
