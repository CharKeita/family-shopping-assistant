const screens = ["home-screen", "compose-screen", "review-screen", "done-screen"];
const $ = id => document.getElementById(id);

function showScreen(id) {
  screens.forEach(screen => $(screen).classList.toggle("active", screen === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("start-button").addEventListener("click", () => showScreen("compose-screen"));
document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showScreen(button.dataset.go));
});

$("review-button").addEventListener("click", () => {
  if (!PhotoInput.getFiles().length) {
    alert("先に写真を撮るか、写真を選んでください。");
    return;
  }
  $("review-photos").innerHTML = "";
  PhotoInput.renderReview($("review-photos"));
  $("empty-photo-message").hidden = true;
  showScreen("review-screen");
});

$("edit-button").addEventListener("click", () => showScreen("compose-screen"));

$("send-button").addEventListener("click", () => {
  const payload = { photoCount: PhotoInput.getFiles().length, createdAt: new Date().toISOString() };
  console.log("試作データ（外部送信なし）:", payload);
  $("done-message").textContent = "試作モードのため、LINEにはまだ送信していません。写真はこの画面を閉じると消えます。";
  showScreen("done-screen");
});

$("new-request-button").addEventListener("click", () => {
  PhotoInput.clear();
  $("empty-photo-message").hidden = false;
  showScreen("home-screen");
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(err => console.warn("Service Worker:", err));
  });
}
