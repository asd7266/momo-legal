// 내 고양이 만들기. 만든 고양이는 이 브라우저에만 저장하고, 내 화면에서만 걸어요
import { PATTERNS, readGuests } from "./guests.js";
import { catGeometry } from "./village.js";

const COLORS = { "하양": "#f7f4ee", "크림": "#ecd3a8", "치즈": "#eda766", "갈색": "#8f6243", "회색": "#8d9198", "까망": "#2b2a2c" };
const FIRST = { name: "", fur: "하양", pattern: "없음", patternColor: "치즈", tail: "하양" };
const $ = (id) => document.getElementById(id);

// 고른 값을 초대 고양이와 같은 모양으로 바꿔요. 못 쓰는 이름이면 null
export function toCat({ name, fur, pattern, patternColor, tail }) {
  return readGuests([{ name, fur: COLORS[fur], pattern, patternColor: COLORS[patternColor], tail: COLORS[tail] }]).guests[0] ?? null;
}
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
  choices("patterns", "pattern", Object.keys(PATTERNS), false);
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
    save(c); $("make").close(); enter(cat);
  });
  showMine();
}
