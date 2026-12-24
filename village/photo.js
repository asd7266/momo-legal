// 사진 찍기: 지금 서 있는 곳에서 내 고양이가 카메라를 보고 찍혀요. 스토리 크기(1080x1920)예요
const $ = (id) => document.getElementById(id), W = 1080, H = 1920;

// shoot(w, h)는 마을을 그 크기로 그린 캔버스를, name()은 고양이 이름을 줘요
export function createPhoto({ shoot, name }) {
  let file = null, url = "";
  $("snap").addEventListener("click", async () => {
    await document.fonts.load('700 100px "Gowun Batang"', name() + "고양이 마을").catch(() => {});
    const cv = document.createElement("canvas"), x = cv.getContext("2d"); cv.width = W; cv.height = H;
    x.drawImage(shoot(W, H), 0, 0, W, H);
    const shade = x.createLinearGradient(0, H - 620, 0, H); shade.addColorStop(0, "rgba(11,17,40,0)"); shade.addColorStop(1, "rgba(11,17,40,.86)");
    x.fillStyle = shade; x.fillRect(0, H - 620, W, 620);
    x.textAlign = "center"; x.fillStyle = "#f8f3e8";
    x.font = '700 108px "Gowun Batang", serif'; x.fillText(name(), W / 2, H - 330, W - 160); // 스토리 아래쪽 단추에 가리지 않는 높이
    x.font = "500 40px -apple-system, sans-serif"; x.fillText("고양이 마을에서 · @maeumkkuk", W / 2, H - 250, W - 160);
    const blob = await new Promise((done) => cv.toBlob(done, "image/jpeg", 0.92));
    file = new File([blob], "고양이마을.jpg", { type: "image/jpeg" });
    URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
    $("photoImage").src = url; $("photoShare").hidden = !navigator.canShare?.({ files: [file] });
    $("photoSave").href = url; $("photo").showModal();
  });
  $("photoShare").addEventListener("click", async () => {
    try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== "AbortError") { console.error("사진을 못 보냈어요", e); $("photoShare").hidden = true; } } // 못 보내는 앱에서는 사진을 길게 눌러 저장해요
  });
}
