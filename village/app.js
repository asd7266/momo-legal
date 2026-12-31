// 마음꾹 앱 출시를 알리는 표지판. 누르면 앱 소개 창이 열려요
// 앱이 나오면 여기 SOON과 index.html의 #app 창에 있는 "곧 나와요"와 단추 링크를 앱스토어로 바꿔요
import * as THREE from "./three.min.js";
import { heightAt, part } from "./village.js";

const SOON = "곧 나와요!", AT = { x: 0.95, z: 15.2 };

export function createAppSign(village) {
  const WOOD = 0x6b4632, FACE = 0xfff6e4, LILAC = 0xb294c7, SNOW = 0xf4f7ff, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const p = [...[-0.8, 0.8].map((x) => part(box(0.14, 1.3, 0.14), WOOD, [x, 0.6, -0.1])), part(box(2.3, 1.25, 0.14), LILAC, [0, 1.6, 0]), part(box(2.14, 1.09, 0.03), FACE, [0, 1.6, 0.07]),
    ...[-1, 1].flatMap((s) => [part(new THREE.ConeGeometry(0.3, 0.5, 4), LILAC, [s * 0.78, 2.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.45]), part(new THREE.SphereGeometry(0.14, 10, 6), SNOW, [s * 0.4, 2.24, 0], [0, 0, 0], [1.8, 0.5, 0.9])])];
  const mesh = new THREE.Mesh(THREE.mergeGeometries(p.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  mesh.position.set(AT.x, heightAt(AT.x, AT.z), AT.z); mesh.rotation.y = -0.12; mesh.castShadow = mesh.receiveShadow = true;
  const cv = document.createElement("canvas"), tex = new THREE.CanvasTexture(cv); cv.width = 512; cv.height = 256; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const lines = [["일기에 답장하는 고양이", 44, 62, "#75555c"], ["마음꾹", 104, 156, "#3a2b31"], [`일기 앱 ${SOON}`, 52, 224, "#8c2338"]];
  // 밤에도 읽히게 판까지 빛나요
  const draw = () => { const g = cv.getContext("2d"); g.fillStyle = "#fff6e4"; g.fillRect(0, 0, 512, 256); g.textAlign = "center"; for (const [text, size, y, color] of lines) { g.font = `${size}px "Do Hyeon", sans-serif`; g.fillStyle = color; g.fillText(text, 256, y, 490); } tex.needsUpdate = true; };
  draw(); document.fonts?.load('58px "Do Hyeon"', lines.map((l) => l[0]).join("")).then(draw).catch(() => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.05), new THREE.MeshBasicMaterial({ map: tex })); face.position.set(0, 1.6, 0.09); mesh.add(face);
  village.scene.add(mesh); village.obstacles.push({ ...AT, r: 1.1 });
  const open = () => document.getElementById("app").showModal();
  document.getElementById("appInfo").addEventListener("click", open);
  return { mesh, open };
}
