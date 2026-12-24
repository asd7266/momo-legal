// 마을 소리: 배경음악, 가까이 가면 커지는 소리(모닥불, 온천), 한 번 나는 소리(폭죽, 발소리, 종). 화면을 처음 누르면 저절로 켜져요.
const SEC = { music: 1440 / 21, fire: 20, wind: 12, spa: 12, slide: 6 }; // 이어지는 소리의 한 바퀴(초). 파일은 앞뒤로 0.25초씩 더 길어요
const ONCE = ["launch", "boom", "step1", "step2", "step3", "bell"];

// 가까울수록 1, r만큼 떨어지면 0
export const near = (d, r) => Math.max(0, 1 - d / r) ** 2;
// 이번 화면에서 막 0을 지났는지. age는 지금 나이, dt는 지난 화면부터 흐른 시간이에요
export const justNow = (age, dt) => age > 0 && age <= dt + 1e-6;

export function createSound(places) {
  const spot = (id) => places.find((p) => p.id === id), fire = spot("fire"), spa = spot("spa");
  let ctx = null, out = null, me = { x: 0, z: 0 }, walked = 0, foot = 0;
  const buffers = {}, loops = {};

  async function get(name) {
    const r = await fetch(`./sound/${name}.mp3`); if (!r.ok) throw new Error(`${name} ${r.status}`);
    const b = buffers[name] = await ctx.decodeAudioData(await r.arrayBuffer());
    if (!SEC[name]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + SEC[name]; g.gain.value = 0;
    s.connect(g).connect(out); s.start(0, 0.15); loops[name] = g.gain;
  }
  // 브라우저는 화면을 한 번 누르기 전에는 소리를 막아요. 그래서 첫 누름에 켜고, 전화가 왔다 가서 멈췄을 때도 다음 누름에 다시 켜요
  const wake = () => { if (ctx && !document.hidden && ctx.state !== "running") ctx.resume().catch(() => {}); };
  function start() {
    if (ctx) { wake(); return; }
    ctx = new (window.AudioContext ?? window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0;
    const limit = ctx.createDynamicsCompressor(); out.connect(limit).connect(ctx.destination); // 폭죽이 겹쳐도 소리가 깨지지 않게
    out.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4); wake();
    for (const name of [...ONCE, ...Object.keys(SEC)]) get(name).catch((e) => console.error("소리를 못 읽었어요", e));
  }
  for (const e of ["pointerup", "click"]) addEventListener(e, start); // click은 자판으로 들어온 사람
  document.addEventListener("visibilitychange", () => { if (document.hidden) ctx?.suspend(); else wake(); });
  // far: 0이면 바로 앞, 1이면 아주 멀리. 멀면 작고 둔하게 들려요
  function play(name, gain = 1, far = 0) {
    if (!buffers[name] || ctx.state !== "running") return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = buffers[name]; s.playbackRate.value = 0.92 + Math.random() * 0.16;
    f.type = "lowpass"; f.frequency.value = 16000 * 0.05 ** far; g.gain.value = gain * (1 - far * 0.8);
    s.connect(f).connect(g).connect(out); s.start();
  }
  return {
    play,
    // 마을 어딘가(x, z)에서 난 소리
    at(name, x, z, gain) { play(name, gain, Math.min(1, Math.hypot(x - me.x, z - me.z) / 60)); },
    update(dt, at, { night, walking, ice, sledding }) {
      me = at; if (!ctx) return;
      const warm = near(Math.hypot(at.x - fire.x, at.z - fire.z), 17), level = { music: 0.32 - warm * 0.16, fire: warm * 1.4, spa: near(Math.hypot(at.x - spa.x, at.z - spa.z), 15) * 0.6, wind: 0.05 + night * 0.1, slide: sledding ? 0.35 : ice && walking ? 0.12 : 0 };
      for (const [name, g] of Object.entries(loops)) g.setTargetAtTime(level[name], ctx.currentTime, 0.25);
      walked = walking && !ice ? walked + dt : 0.2; // 걷기 시작하면 곧바로 첫 발소리가 나요
      if (walked > 0.32) { walked = 0; foot = foot % 3 + 1; play(`step${foot}`, 0.16); }
    },
  };
}
