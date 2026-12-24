// 소원 편지 저장소. 공개된 마을은 서버에, 내 컴퓨터 시험은 이 브라우저에만 저장해요 (?live면 서버)
const API = "https://rtqthqglrotyqmjseuaz.supabase.co/functions/v1/wishes";
export const local = ["localhost", "127.0.0.1"].includes(location.hostname) && !new URLSearchParams(location.search).has("live");
export const MAX_BODY = 100, MAX_NAME = 10;

// 마을 고양이들의 소원. 방문자 소원 수에는 세지 않아요
export const CAT_WISHES = [
  ["momo", "이장 모모", "올해 못 한 일은 올해한테 맡기고, 우리 다 같이 해 보러 가게 해 주세요."],
  ["danpung", "단풍이", "귤 까 주는 사람이 많아지게 해 주세요."],
  ["gureum", "구름이", "다들 조금만 더 푹 잤으면 좋겠어요."],
  ["bomi", "봄이", "봄이 오면 제일 먼저 나한테 알려 주세요."],
  ["saechim", "새침이", "딱히 바라는 건 없는데. 네 소원이나 이루어지든가."],
  ["byeori", "별이", "소원 빌 별이 모자라지 않게 해 주세요."],
  ["hodu", "호두", "할 일을 다 못 해도 스스로를 너무 혼내지 않기를 바랍니다."],
  ["kkabul", "까불이", "트리에 올라가도 안 혼나게 해 주세요!"],
].map(([id, name, body]) => ({ id: `cat-${id}`, name, body, cat: true }));

export const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty; } catch { return empty; } };
export const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { console.error("이 브라우저에 저장하지 못했어요", e); } };
const keys = () => read("wishKeys", {});
export const isMine = (id) => id in keys();

export async function call(method, path = "", body) {
  let r;
  try {
    r = await fetch(API + path, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  } catch { throw new Error("인터넷 연결을 확인하고 다시 해 주세요."); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "지금은 연결이 어려워요. 조금 뒤에 다시 해 주세요.");
  return d;
}

// 오래된 순서로 돌려줘요
export async function loadWishes() {
  if (local) { const list = read("testWishes", []); return { list, total: list.length }; }
  const d = await call("GET");
  return { list: d.wishes.reverse(), total: d.total };
}
export async function addWish(name, body) {
  let made;
  if (local) {
    made = { wish: { id: crypto.randomUUID(), name, body, created_at: new Date().toISOString() }, key: "test" };
    write("testWishes", [...read("testWishes", []), made.wish]);
  } else made = await call("POST", "", { name, body });
  write("wishKeys", { ...keys(), [made.wish.id]: made.key });
  return made.wish;
}
export async function removeWish(id) {
  if (local) write("testWishes", read("testWishes", []).filter((w) => w.id !== id));
  else await call("POST", "/remove", { id, key: keys()[id] });
  const { [id]: _, ...rest } = keys(); write("wishKeys", rest);
}
export const reportWish = async (id) => { if (!local) await call("POST", "/report", { id }); };

// 방문 수 세기: 이 브라우저에서 하루 한 번. 주소에 ?nocount를 붙여 한 번 열면 그 브라우저는 계속 안 세요
export async function countVisit() {
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), last = read("visitDay", "");
  if (new URLSearchParams(location.search).has("nocount")) return write("visitDay", "never");
  if (local || last === "never" || last === day) return;
  try { await call("POST", "/visit"); write("visitDay", day); } catch (e) { console.error("방문 수를 못 셌어요", e); }
}
