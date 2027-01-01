// 댓글로 신청한 고양이 목록(guests.json)을 읽어요. 잘못 적은 고양이는 빼고 이유를 알려요
export const MAX_GUESTS = 80;
export const PATTERNS = { "없음": undefined, "줄무늬": "tabby", "삼색": "calico", "얼룩": "patch", "이마 줄": "stripe", "별": "star", "얼굴 얼룩": "face", "말리노이즈": "malinois", "턱시도": "tux", "볼터치": "blush", "카레 콧등": "curry", "우유 입가": "milk", "온몸 줄무늬": "tiger", "빡빡머리": "buzz", "눈썹 점": "brow", "센 눈썹": "tough", "하트": "heart", "페르시안": "persian", "넥타이": "tie", "배": "belly", "원시인 옷": "cave", "코 점": "moon", "점박이": "dots", "볼 점": "mole", "삼색 코 점": "calicoNose", "무지개": "rainbow", "귀": "ears", "눈 하트": "eyeHeart", "고등어 삼색": "caliby", "복슬복슬": "fluffy", "코": "nose", "벵갈": "bengal", "헤드셋 턱시도": "mic", "갈색 고등어 삼색": "torbie", "반반": "half", "둥근 얼룩": "cheese", "삼색 얼룩": "calicoNose", "치즈 태비": "cheeseTabby", "턱과 배": "chin", "가르마": "parted", "이마 하얀 삼색": "blaze" };
export const ASKED = ["얼굴 얼룩", "말리노이즈", "턱시도", "볼터치", "카레 콧등", "우유 입가", "온몸 줄무늬", "빡빡머리", "눈썹 점", "센 눈썹", "하트", "페르시안", "넥타이", "배", "원시인 옷", "코 점", "점박이", "볼 점", "삼색 코 점", "무지개", "귀", "눈 하트", "고등어 삼색", "복슬복슬", "코", "벵갈", "헤드셋 턱시도", "갈색 고등어 삼색", "반반", "둥근 얼룩", "삼색 얼룩", "치즈 태비", "턱과 배", "가르마", "이마 하얀 삼색"]; // 댓글로 신청한 고양이만 써요
const HEX = /^#[0-9a-f]{6}$/i;
const num = (hex) => parseInt(hex.slice(1), 16);
const bright = (hex) => { const n = num(hex); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; };

function problem(g) {
  if (typeof g?.name !== "string" || !g.name.trim() || [...g.name.trim()].length > 10) return "name은 1자에서 10자까지예요";
  if (/@/.test(g.name)) return "name에 인스타 아이디를 넣지 않아요";
  if (!HEX.test(g.fur)) return 'fur는 "#ffffff"처럼 적어요';
  if (g.tail !== undefined && !HEX.test(g.tail)) return 'tail은 "#222222"처럼 적어요';
  if (g.tip !== undefined && !HEX.test(g.tip)) return 'tip은 "#4a2c1a"처럼 적어요';
  if (g.paws !== undefined && !HEX.test(g.paws)) return 'paws는 "#ffffff"처럼 적어요';
  if (g.pattern !== undefined && !Object.hasOwn(PATTERNS, g.pattern)) return `pattern은 ${Object.keys(PATTERNS).join(", ")} 중 하나예요`;
  if (g.resident !== undefined && typeof g.resident !== "boolean") return "resident는 true나 false예요";
  if (PATTERNS[g.pattern] && !["삼색", "삼색 얼룩", "무지개"].includes(g.pattern) && !HEX.test(g.patternColor)) return 'patternColor를 "#d9803f"처럼 적어요';
  if (g.camera !== undefined && typeof g.camera !== "boolean") return "camera는 true나 false예요";
  for (const k of ["pack", "punch", "ushanka", "churu", "short", "long", "bell", "boxers", "magic", "fox", "darkEyes", "soft", "tongue", "twinkle", "smile", "mug", "boots", "bowtie", "tree", "curl", "wings", "fold", "ask", "bread", "starBag", "bigEyes"]) if (g[k] !== undefined && typeof g[k] !== "boolean") return `${k}는 true나 false예요`;
  if (g.hat !== undefined && typeof g.hat !== "boolean") return "hat은 true나 false예요";
  if (g.scarf !== undefined && !HEX.test(g.scarf)) return 'scarf는 "#2f8a5a"처럼 적어요';
  if (g.eyes !== undefined && !(Array.isArray(g.eyes) && g.eyes.length === 2 && g.eyes.every((e) => HEX.test(e)))) return 'eyes는 ["#ef8a2c", "#a9d14b"]처럼 두 눈을 적어요';
  if (g.spot !== undefined && !(Array.isArray(g.spot) && g.spot.length === 3 && g.spot.every(Number.isFinite))) return "spot은 [x, z, 바라보는 방향]처럼 숫자 셋을 적어요";
  return null;
}

export function readGuests(raw) {
  const guests = [], errors = [];
  if (!Array.isArray(raw)) return { guests, errors: ["목록은 [ ]로 감싸요"] };
  raw.forEach((g, i) => {
    const p = problem(g) ?? (guests.length >= MAX_GUESTS ? `${MAX_GUESTS}마리까지예요` : null);
    if (p) { errors.push(`${i + 1}번째 고양이(${g?.name ?? "이름 없음"}): ${p}`); return; }
    const kind = PATTERNS[g.pattern];
    const name = g.name.trim(), same = guests.filter((o) => o.name === name).length;
    guests.push({ name, code: same ? `${name} ${same + 1}` : name, /* 링크용. 이름이 같아도 서로 구별해요 */ resident: g.resident === true, spot: g.spot, tree: g.tree === true, css: g.fur, look: {
      fur: num(g.fur), kind, tail: num(g.tail ?? g.fur), mark: kind && g.patternColor ? num(g.patternColor) : undefined,
      eyes: g.eyes?.map(num), scarf: g.scarf && num(g.scarf), camera: g.camera, pack: g.pack, punch: g.punch, ushanka: g.ushanka, churu: g.churu, short: g.short, long: g.long, bell: g.bell, boxers: g.boxers, magic: g.magic, fox: g.fox, darkEyes: g.darkEyes, soft: g.soft, tongue: g.tongue, twinkle: g.twinkle, smile: g.smile, mug: g.mug, boots: g.boots, bowtie: g.bowtie, curl: g.curl, wings: g.wings, fold: g.fold, ask: g.ask, bread: g.bread, starBag: g.starBag, bigEyes: g.bigEyes, tip: g.tip && num(g.tip), plush: true, paws: g.paws && num(g.paws), hat: g.hat, ink: bright(g.fur) < 90 ? 0xf4efe8 : undefined, // 어두운 고양이는 눈이 밝아야 보여요
    } });
  });
  guests.sort((a, b) => b.resident - a.resident); // 해돋이 때 주민이 의자에 먼저 앉아요
  return { guests, errors };
}
