// 2027년 1월 1일 서울 해돋이 (오전 7시 47분)
export const SUNRISE = Date.parse("2027-01-01T07:47:00+09:00");

export function clockText(now) {
  const s = Math.ceil((SUNRISE - now) / 1000);
  if (s <= 0) return "해가 떴어요";
  const p = (n) => String(n).padStart(2, "0"), d = Math.floor(s / 86400);
  return `해돋이까지 ${d ? `${d}일 ` : ""}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

// 1월 1일 해 뜨기 30분 전부터 낮 12시까지 주민이 언덕에 모여요
export const gatherAt = (now) => now >= SUNRISE - 30 * 60e3 && now < Date.parse("2027-01-01T12:00:00+09:00");

// 서울에서 본 해의 높이(도)와, 해가 도는 길 위의 자리. turn은 해돋이 0, 해넘이 π, 다시 해돋이 2π
const RAD = Math.PI / 180, LAT = 37.5665 * RAD, LON = 126.978;
export function sunAt(now) {
  const d = now / 86400e3 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * RAD, tilt = 23.439 * RAD;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const dec = Math.asin(Math.sin(tilt) * Math.sin(l)), ra = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)) / RAD;
  const h = (((((18.697374558 + 24.06570982441908 * d) * 15 + LON - ra) % 360) + 540) % 360 - 180) * RAD; // 정오 0, 오전은 음수
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h)) / RAD;
  const half = Math.acos(-Math.tan(LAT) * Math.tan(dec)), up = h + half;
  const turn = up >= 0 && up <= 2 * half ? (Math.PI * up) / (2 * half) : Math.PI * (1 + (((up - 2 * half) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI - 2 * half));
  return { alt, turn };
}

// from 뒤에 처음으로 낮(또는 밤)이 한창인 때. 하늘 바꾸기 단추가 여기까지 해를 움직여요
export function nextSky(from, night) {
  for (let t = from; ; t += 5 * 60e3) {
    const { alt, turn } = sunAt(t);
    if (night ? alt < -12 : alt > 9 && turn < Math.PI / 2) return t;
  }
}
