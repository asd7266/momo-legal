// 같이 걷기: 지금 마을에 들어와 있는 다른 사람의 고양이가 보이고, 정해진 말과 몸짓으로 이야기해요.
// 직접 쓴 글과 직접 지은 이름은 보내지 않아요. 서버(Supabase Realtime)는 전하기만 하고 저장하지 않아요
import { local } from "./wishes.js";
import { fromHash } from "./mycat.js";
import { COATS } from "./village.js";

// 보낸 숫자가 그대로 뜻이 돼요. 순서를 바꾸지 말고 뒤에만 더해요
export const SAYS = ["안녕!", "반가워", "어디서 왔어?", "같이 다니자", "따라와!", "온천 갈래?", "썰매 타자", "대관람차 타자", "눈싸움 하자", "폭죽 보러 가자", "사진 찍자", "여기 예쁘다", "너 귀엽다", "고마워", "미안!", "좋아!", "아니야", "잠깐만", "새해 복 많이 받아", "또 봐!"];
export const MOODS = [ // 화면에 나누어 보여 줄 묶음. 숫자는 SAYS의 자리
  { name: "인사", says: [0, 1, 2, 18, 19] }, { name: "놀자", says: [3, 4, 5, 6, 7, 8, 9, 10] }, { name: "대답", says: [11, 12, 13, 14, 15, 16, 17] },
];
export const MOVES = ["꾸벅", "점프", "빙글", "하트"];
export const CAP = 8, EVERY = 1.5; // 한 마을에 모이는 사람 수, 위치를 보내는 간격(초). 무료 서버는 1초에 100통, 한 달에 200만 통까지라 늘리기 전에 요금제를 봐요
const ROOMS = 4, BEAT = 20, GONE = 50, IDLE = 300, STRANGER = "놀러 온 고양이";
const HOST = "wss://rtqthqglrotyqmjseuaz.supabase.co/realtime/v1/websocket", KEY = "sb_publishable_FCNzRhYtfUG-7i3S6LAhuw_ELMkY244"; // 공개해도 되는 열쇠예요

// 받은 고양이 표시를 모습으로 바꿔요. 이름은 우리 목록에 있는 것만 보여 줘요
export function catOf(code, guests) {
  if (typeof code !== "string") return null;
  if (/^\d{4}$/.test(code)) return fromHash(`#cat=${code}-${encodeURIComponent(STRANGER)}`);
  if (code.startsWith("coat-")) { const id = code.slice(5); return Object.hasOwn(COATS, id) ? { name: COATS[id].name, look: COATS[id] } : null; }
  return code.startsWith("guest-") ? guests.find((g) => (g.code ?? g.name) === code.slice(6)) ?? null : null;
}
// 누구나 아무 값이나 보낼 수 있으니 받은 것은 모두 확인해요
const num = (v, max) => Number.isFinite(v) && Math.abs(v) <= max, pick = (v, list) => (Number.isInteger(v) && v >= 0 && v < list.length ? v : null);
export function readNews(p) {
  if (typeof p?.i !== "string" || !/^[0-9a-f-]{36}$/.test(p.i)) return null;
  if (p.k === "ask" || p.k === "bye") return { i: p.i, k: p.k };
  if (p.k === "count") return pick(p.n, { length: 100 }) === null ? null : { i: p.i, k: "count", n: p.n };
  if (p.k !== "at" || typeof p.c !== "string" || p.c.length > 30 || !num(p.x, 200) || !num(p.z, 200) || !num(p.r, 100) || !num(p.y, 40)) return null;
  return { i: p.i, k: "at", c: p.c, x: p.x, z: p.z, r: p.r, y: p.y, hi: p.hi === true, say: pick(p.say, SAYS), move: pick(p.move, MOVES) };
}
export const roomOf = (hash) => { const n = Number(/[#&]v=(\d{1,2})$/.exec(hash)?.[1]); return n >= 1 && n <= ROOMS ? n : null; };

// 방 하나에 이어요. 내 컴퓨터 시험은 같은 브라우저의 탭끼리만 이어져요 (?live면 서버의 시험용 방)
function connect(room, got, lost) {
  const name = `village-${room}`;
  if (local) {
    const ch = new BroadcastChannel(name); ch.onmessage = (e) => got(e.data);
    return { ready: Promise.resolve(), send: (p) => ch.postMessage(p), close: () => ch.close() };
  }
  const test = ["localhost", "127.0.0.1"].includes(location.hostname), topic = `realtime:${test ? "test-" : ""}${name}`, ws = new WebSocket(`${HOST}?apikey=${KEY}&vsn=1.0.0`);
  let ref = 0, beat, done = false, ok, no; const ready = new Promise((a, b) => { ok = a; no = b; });
  const push = (event, payload, to = topic) => { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: to, event, payload, ref: String(++ref), join_ref: "1" })); };
  const end = (tell) => { if (done) return; done = true; clearInterval(beat); clearTimeout(late); ws.close(); no(new Error("연결이 끊겼어요")); if (tell) lost(); };
  const late = setTimeout(() => end(true), 10000);
  ws.onopen = () => { push("phx_join", { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }); beat = setInterval(() => push("heartbeat", {}, "phoenix"), 25000); };
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.topic !== topic) return;
    if (m.event === "broadcast") got(m.payload?.payload);
    else if (m.event === "phx_reply" && m.ref === "1") { if (m.payload?.status === "ok") { clearTimeout(late); ok(); } else end(true); }
    else if (m.event === "phx_error" || m.event === "phx_close") end(true);
  };
  ws.onclose = ws.onerror = () => end(true);
  return { ready, send: (p) => push("broadcast", { type: "broadcast", event: "cat", payload: p }), close: () => end(false) };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// spot(): 지금 내 자리 { x, z, r, y }. meet(id, cat, news), hear(id, news), leave(id), count(사람 수)로 화면에 알려요
export function createTogether({ guests, spot, meet, hear, leave, count, invited = null }) {
  const id = crypto.randomUUID(), seen = new Map(); // 다른 사람 id → 마지막으로 들은 때
  let code = "", line = null, room = 0, turn = 0, sent = {}, sentAt = -99, busy = -99, fails = 0, retry = 0, answer = 0, told = null, since = 0;
  const now = () => performance.now() / 1000, here = () => { const s = spot(); return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Math.round(v * 100) / 100])); };
  const drop = (who) => { if (seen.delete(who)) { leave(who); count(seen.size); } };
  function post(more = {}) { if (!room) return; sent = here(); sentAt = now(); line.send({ i: id, k: "at", c: code, ...sent, ...more }); }
  function got(raw) {
    const p = readNews(raw); if (!p || p.i === id) return;
    if (p.k === "bye") return drop(p.i);
    if (p.k === "count") { clearTimeout(answer); told?.(p.n); return; }
    if (!room) return; // 아직 들어갈 방을 고르는 중이에요
    if (p.k === "ask") { clearTimeout(answer); answer = setTimeout(() => line?.send({ i: id, k: "count", n: seen.size + 1 }), Math.random() * 800 + (now() - since < 3 ? 850 : 0)); return; } // 먼저 답한 한 명만 알려 줘요. 막 들어온 사람은 아직 다 못 봐서 나중에 답해요
    if (!seen.has(p.i)) {
      const cat = seen.size < CAP * 2 && catOf(p.c, guests); if (!cat) return;
      meet(p.i, cat, p); seen.set(p.i, now()); count(seen.size);
    }
    seen.set(p.i, now()); hear(p.i, p);
    if (p.hi) setTimeout(post, Math.random() * 2500); // 새로 온 사람에게 내 자리를 알려 줘요
  }
  function off(say = true) { turn++; if (room && say) line.send({ i: id, k: "bye" }); line?.close(); line = null; room = 0; clearTimeout(answer); clearTimeout(retry); for (const who of [...seen.keys()]) drop(who); }
  async function on() {
    off(); const mine = turn, lost = () => { if (mine !== turn) return; off(false); if (++fails <= 4) retry = setTimeout(on, 5000 * 3 ** (fails - 1)); };
    const order = [...new Set([invited, ...Array.from({ length: ROOMS }, (_, i) => i + 1)].filter(Boolean))];
    for (const r of order) {
      const l = line = connect(r, (p) => { if (line === l) got(p); }, lost);
      try { await l.ready; } catch { return; }
      if (mine !== turn) return;
      const n = await new Promise((ok) => { told = ok; l.send({ i: id, k: "ask" }); setTimeout(ok, 1800, 0); }); told = null;
      if (mine !== turn) return;
      if (n < (r === invited ? CAP * 2 - 2 : CAP) && !(r === invited && r > 1 && !n)) { room = r; since = now(); fails = 0; post({ hi: true }); return; } // 부른 친구가 이미 떠났으면 사람 많은 방부터 찾아요
      line = null; l.close(); await wait(200); if (mine !== turn) return;
    }
  }
  addEventListener("pagehide", () => off());
  let hide = 0; document.addEventListener("visibilitychange", () => { clearTimeout(hide); if (document.hidden) hide = setTimeout(off, 30000); else if (code && !line) { busy = now(); fails = 0; on(); } });
  return {
    get room() { return room; },
    start(c) { code = c; busy = now(); on(); },
    // 매 화면 불러요. 움직였을 때만 보내고, 가만히 있으면 가끔 아직 있다고 알려요
    tick() {
      if (!code || document.hidden) return;
      const t = now(), s = here(), still = sent.x !== undefined && Math.hypot(s.x - sent.x, s.z - sent.z) < 0.05 && Math.abs(s.y - sent.y) < 0.05 && Math.abs(s.r - sent.r) < 0.05;
      if (!still) { busy = t; if (!line && fails === 0) { sent = s; on(); } }
      if (!room) return;
      if (t - busy > IDLE) { off(); return; } // 5분 동안 가만히 있으면 잠깐 나가고, 움직이면 다시 들어와요
      if (t - sentAt > (still || !seen.size ? BEAT : EVERY)) post();
      for (const [who, at] of seen) if (t - at > GONE) drop(who);
    },
    tell(more) { busy = now(); if (!line && code) on(); post(more); },
  };
}
