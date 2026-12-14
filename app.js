const screens = ["home-screen", "compose-screen", "review-screen", "done-screen"];
const $ = id => document.getElementById(id);
let recording = false;
let audioBackup = null;

function showScreen(id) {
  screens.forEach(screen => $(screen).classList.toggle("active", screen === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function setRecordUI(active) {
  recording = active;
  $("record-button").classList.toggle("recording", active);
  $("record-button").setAttribute("aria-pressed", String(active));
  $("record-button-label").textContent = active ? "録音を止める" : "録音する";
}

$("speech-support-note").textContent = VoiceInput.supported()
  ? "このブラウザは音声の文字起こしに対応している可能性があります。"
  : "このブラウザでは自動文字起こしに対応していない場合があります。録音して、あとで文字起こし機能を追加できます。";

$("start-button").addEventListener("click", () => showScreen("compose-screen"));
$("photo-only-button").addEventListener("click", () => showScreen("compose-screen"));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showScreen(button.dataset.go)));

$("record-button").addEventListener("click", async () => {
  if (!recording) {
    try {
      $("record-status").textContent = "マイクを準備しています…";
      await VoiceInput.start({
        onText: text => { $("request-text").value = text; },
        onStatus: text => { $("record-status").textContent = text; }
      });
      setRecordUI(true);
    } catch (error) {
      $("record-status").textContent = error.message;
      alert(error.message);
    }
  } else {
    const result = await VoiceInput.stop();
    audioBackup = result.audioBlob;
    if (result.transcript) $("request-text").value = result.transcript;
    setRecordUI(false);
    $("record-status").textContent = "録音を止めました。文字を確認してください。";
  }
});

$("review-button").addEventListener("click", () => {
  $("review-text").textContent = $("request-text").value.trim() || "（文字の入力はありません。写真だけ送る内容です）";
  $("review-photos").innerHTML = "";
  PhotoInput.renderReview($("review-photos"));
  showScreen("review-screen");
});
$("edit-button").addEventListener("click", () => showScreen("compose-screen"));
$("send-button").addEventListener("click", () => {
  // MVP段階では誤送信防止のため、外部送信せず試作モードであることを明示します。
  const payload = {
    text: $("request-text").value.trim(),
    photoCount: PhotoInput.getFiles().length,
    createdAt: new Date().toISOString()
  };
  console.log("試作データ（外部送信なし）:", payload);
  $("done-message").textContent = "試作モードのため、LINEには送信していません。入力内容はこの画面を閉じると消えます。";
  showScreen("done-screen");
});
$("new-request-button").addEventListener("click", () => {
  $("request-text").value = "";
  $("record-status").textContent = "録音していません";
  audioBackup = null;
  PhotoInput.clear();
  setRecordUI(false);
  showScreen("home-screen");
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(err => console.warn("Service Worker:", err));
  });
}
