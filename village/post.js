// 내 고양이 우편함: 링크를 받은 친구들이 편지를 넣고, 주인은 1월 1일 해돋이에 열어요.
// 고양이 이름과 생김새는 링크에만 있어요. 서버에는 우편함 번호와 편지만 가요
import * as THREE from "./three.min.js";
import { heightAt, part } from "./village.js";
import { SUNRISE } from "./clock.js";
import { call, local, read, write } from "./wishes.js";
import { fromHash, myHash, saveHash } from "./mycat.js";

// 새해 첫 달에 우편함을 열면 맨 위에 보이는 이장님 편지. 화면에만 있고 서버에는 없어요. 편지 수에도 넣지 않아요
const MAYOR = `새해 첫 편지는 내가 쓰고 싶었어.

작년에 힘든 날도 있었을 텐데, 여기까지 오느라 고생했어. 올해는 잘하려고 너무 애쓰지 마. 밥 잘 먹고 잠 잘 자면 그걸로 됐어.

심심하면 또 와. 불 켜 놓을게.`;
const MAYOR_UNTIL = SUNRISE + 31 * 864e5;

const $ = (id) => document.getElementById(id);
const UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
export const boxOf = (hash) => new RegExp(`&box=(${UUID})$`).exec(hash)?.[1] ?? null;
// 주인 링크: 다른 휴대폰이나 브라우저에서도 내 우편함을 열 수 있어요
export const keyOf = (hash) => { const m = new RegExp(`^(#cat=[^&]+)&mybox=(${UUID})&key=(${UUID})$`).exec(hash); return m && { cat: m[1], id: m[2], key: m[3] }; };

// 서버와 이야기하기. 내 컴퓨터 시험은 이 브라우저에만 저장해요
const store = {
  async make() { if (!local) return call("POST", "/box", {}); const b = { id: crypto.randomUUID(), key: crypto.randomUUID() }; write(`testBox:${b.id}`, []); return b; },
  async put(box, name, body) {
    if (!local) return call("POST", "/box/letter", { box, name, body });
    const list = read(`testBox:${box}`, null); if (!list) throw new Error("주인이 없앤 우편함이에요.");
    write(`testBox:${box}`, [...list, { id: crypto.randomUUID(), name, body, created_at: new Date().toISOString() }]);
  },
  async open({ id, key }, now) {
    if (!local) return call("POST", "/box/read", { box: id, key });
    const list = read(`testBox:${id}`, []); return { count: list.length, letters: now >= SUNRISE ? list : null };
  },
  async drop({ id: box, key }, id, report) { if (local) write(`testBox:${box}`, read(`testBox:${box}`, []).filter((l) => l.id !== id)); else await call("POST", "/box/drop", { box, key, id, report }); },
  async close({ id, key }) { if (local) localStorage.removeItem(`testBox:${id}`); else await call("POST", "/box/close", { box: id, key }); },
};

// 트리 앞 빨간 고양이 우편함
function model({ x, z }) {
  const RED = 0xc92f45, CREAM = 0xfff6e4, INK = 0x2a2733, SNOW = 0xf4f7ff, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const p = [part(box(0.22, 1, 0.22), 0x7a5138, [0, 0.5, 0]), part(box(1.15, 0.8, 0.9), RED, [0, 1.35, 0]), part(new THREE.CylinderGeometry(0.575, 0.575, 0.9, 20, 1, false, 0, Math.PI), RED, [0, 1.75, 0], [0, Math.PI / 2, Math.PI / 2]),
    part(box(0.72, 0.09, 0.04), INK, [0, 1.3, 0.46]), part(box(0.5, 0.34, 0.03), CREAM, [0.08, 1.4, 0.45], [0, 0, 0.12]), part(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), SNOW, [0, 2.22, 0], [0, 0, 0], [0.9, 0.35, 0.85])];
  for (const s of [-1, 1]) p.push(part(new THREE.ConeGeometry(0.2, 0.4, 4), RED, [s * 0.36, 2.35, 0.3], [0, Math.PI / 4, s * -0.2], [1, 1, 0.6]), part(new THREE.SphereGeometry(0.06, 8, 8), INK, [s * 0.22, 1.92, 0.45]));
  const m = new THREE.Mesh(THREE.mergeGeometries(p.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  m.position.set(x, heightAt(x, z), z); m.castShadow = m.receiveShadow = true; return m;
}

// friend: 링크로 부른 친구 고양이. faces: 고를 수 있는 고양이 [링크, 이름, 얼굴 사진]. share(제목, 글, 주소)로 보내고, now()는 마을 시각이에요
export function createPost({ village, friend, faces, share, say, now }) {
  const mine = () => read("myBox", null), to = friend && boxOf(location.hash);
  const at = { x: 2.3, z: 12.6 }; let mesh = null, wanting = false;
  function stand() {
    if (mesh || !(to || mine())) return;
    mesh = model(at); village.scene.add(mesh); village.obstacles.push({ ...at, r: 0.6 });
  }
  const opened = () => now() >= SUNRISE;
  const link = (tail) => location.origin + location.pathname + (read("boxCat", null) ?? myHash()) + tail; // boxCat이 없으면 전에 만든 우편함이에요
  const oops = (id, e) => { $(id).textContent = e.message; $(id).hidden = false; };

  // 주인 쪽
  function letterCard(l, box) {
    const li = document.createElement("li"), p = document.createElement("p"), foot = document.createElement("div"), who = document.createElement("span");
    p.textContent = l.body; who.textContent = `${l.name || "이름 없는 친구"} 씀`; foot.append(who);
    for (const [word, report, ask] of [["신고", true, "이 편지를 신고할까요? 내 우편함에서 사라지고, 마을 운영자가 확인해요."], ["지우기", false, "이 편지를 지울까요? 되돌릴 수 없어요."]]) {
      const b = document.createElement("button"); b.type = "button"; b.className = "tiny"; b.textContent = word; foot.append(b);
      b.addEventListener("click", async () => { if (!confirm(ask)) return; b.disabled = true; try { await store.drop(box, l.id, report); li.remove(); } catch (e) { b.disabled = false; alert(e.message); } });
    }
    li.append(p, foot); return li;
  }
  function mayorCard() {
    const li = document.createElement("li"), p = document.createElement("p"), foot = document.createElement("div"), who = document.createElement("span");
    p.textContent = MAYOR; who.textContent = "이장 모모가 우편함 주인 모두에게"; foot.style.minHeight = "44px"; foot.append(who); li.append(p, foot); return li;
  }
  function catChoice([value, name, face], i) {
    const l = document.createElement("label"), r = document.createElement("input"), cv = document.createElement("canvas"), n = document.createElement("span");
    r.type = "radio"; r.name = "boxCat"; r.value = value; r.checked = !i; n.textContent = name;
    cv.width = cv.height = face.width; cv.getContext("2d").drawImage(face, 0, 0); l.append(r, cv, n); return l;
  }
  function pickCats() {
    const own = myHash(), named = faces.filter(([v]) => v.startsWith("#cat=guest-"));
    $("boxBasic").replaceChildren(...[...(own ? [[own, $("mineName").textContent, $("mineFace")]] : []), ...faces.filter((f) => !named.includes(f))].map(catChoice));
    $("boxNamed").replaceChildren(...named.map((f) => catChoice(f, 1))); $("boxNamedPart").hidden = !named.length; $("boxOwn").hidden = !!own;
  }
  async function show() {
    const box = mine();
    $("boxNew").hidden = !!box; $("boxMine").hidden = !box; $("boxOops").hidden = true; $("letters").replaceChildren();
    if (!box) pickCats();
    if (!$("box").open) $("box").showModal();
    if (!box) return;
    $("boxCount").textContent = "편지를 세고 있어요";
    try {
      const d = await store.open(box, now());
      const mayor = d.letters && now() < MAYOR_UNTIL;
      $("boxCount").textContent = d.count ? `편지 ${d.count}통이 왔어요` : mayor ? "이장님 편지가 와 있어요" : "아직 편지가 없어요";
      $("boxWhen").textContent = d.letters ? "해가 떠서 우편함이 열렸어요." : "1월 1일 아침 7시 47분, 해돋이에 열려요. 그 전에는 나도 못 읽어요.";
      if (d.letters) $("letters").replaceChildren(...(mayor ? [mayorCard()] : []), ...d.letters.map((l) => letterCard(l, box)));
    } catch (e) { $("boxCount").textContent = "우편함을 못 열었어요"; oops("boxOops", e); }
  }
  $("mybox").addEventListener("click", show); $("boxStart").addEventListener("click", show);
  $("boxOwn").addEventListener("click", () => { $("box").close(); wanting = true; $("mine").click(); }); // 고양이를 만들고 이어서 열어요
  $("make").addEventListener("close", () => { wanting = false; });
  $("boxMake").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true; $("boxOops").hidden = true;
    const cat = document.querySelector("[name=boxCat]:checked").value;
    try { write("myBox", await store.make()); write("boxCat", cat); if (!mine()) throw new Error("이 브라우저에는 우편함 열쇠를 저장할 수 없어요. 다른 브라우저에서 열어 주세요."); stand(); await show(); } catch (err) { oops("boxOops", err); }
    b.disabled = false;
  });
  $("boxShare").addEventListener("click", () => share("내 우편함에 편지 써 줘", opened() ? "고양이 마을에 내 우편함이 있어." : "1월 1일 해돋이에 한꺼번에 열어 볼 거야.", link(`&box=${mine().id}`)));
  $("boxKey").addEventListener("click", () => { const { id, key } = mine(); share("내 우편함 열쇠 (나만 보기)", "", link(`&mybox=${id}&key=${key}`)); });
  $("boxClose").addEventListener("click", async () => {
    if (!confirm("우편함과 받은 편지를 모두 없앨까요? 되돌릴 수 없어요.")) return;
    try { await store.close(mine()); localStorage.removeItem("myBox"); localStorage.removeItem("boxCat"); $("box").close(); say("우편함을 없앴어요."); } catch (e) { oops("boxOops", e); }
  });

  // 친구 쪽
  function writeTo() {
    if (!to) return show();
    $("postTitle").textContent = `${friend.name}에게 편지`; $("postForm").hidden = false; $("postDone").hidden = $("postOops").hidden = true;
    $("post").showModal();
  }
  if (to) { $("friendText").textContent = opened() ? "우편함에 편지를 넣어 주세요" : "편지는 1월 1일 해돋이에 열어 봐요"; $("friendPost").hidden = false; $("friendPost").addEventListener("click", writeTo); }
  $("postBody").addEventListener("input", (e) => { $("postLength").textContent = `${e.target.value.length}/200`; });
  $("postForm").addEventListener("submit", async (e) => {
    e.preventDefault(); $("postSend").disabled = true; $("postOops").hidden = true;
    try {
      await store.put(to, $("postName").value.trim(), $("postBody").value.trim());
      e.target.reset(); $("postLength").textContent = "0/200"; $("postForm").hidden = true; $("postDone").hidden = false;
      $("postWhen").textContent = opened() ? `${friend.name}의 우편함에 잘 들어갔어요.` : `${friend.name}의 우편함에 잘 들어갔어요. 1월 1일 아침 7시 47분에 열려요.`;
      $("postMine").textContent = mine() ? "내 우편함 보기" : "나도 우편함 만들기";
    } catch (err) { oops("postOops", err); }
    $("postSend").disabled = false;
  });
  $("postMine").addEventListener("click", () => { $("post").close(); show(); });

  stand();
  return {
    get mesh() { return mesh; }, tap: writeTo, canWrite: !!to,
    // 고양이를 다 만들었을 때: 우편함을 열려던 참이면 이어서 열어요
    made() { if (wanting) { wanting = false; show(); } },
  };
}

// 주인 링크로 들어오면 열쇠와 고양이를 이 브라우저에 옮기고, 주소에서 열쇠를 지워요
export function takeKey() {
  const k = keyOf(location.hash); if (!k) return false;
  const old = read("myBox", null);
  if (old && old.id !== k.id && !confirm("이 브라우저에 있던 우편함 대신 링크의 우편함을 열까요? 있던 우편함은 열쇠 링크가 없으면 다시 못 열어요.")) { history.replaceState(null, "", location.pathname + location.search); return false; }
  if (fromHash(k.cat)) { saveHash(k.cat); write("boxCat", k.cat); write("myBox", { id: k.id, key: k.key }); } // saveHash는 직접 만든 고양이만 저장해요
  history.replaceState(null, "", location.pathname + location.search); return true;
}
