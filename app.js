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
  ? "話した言葉が文字で表示されます。表示されない場合は、録音を止めると理由を確認できます。"
  : "このブラウザは自動文字起こしに対応していません。録音だけでは文字になりません。";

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
    if (result.transcript) {
      $("request-text").value = result.transcript;
      $("record-status").textContent = "文字起こしができました。内容を確認してください。";
    } else if (!result.supported) {
      $("record-status").textContent = "このブラウザは自動文字起こしに非対応です。現在は録音のみで、文字変換はできません。";
    } else {
      const reason = {
        "network":"音声認識サービスに接続できません。ネット接続を確認してください。",
        "not-allowed":"マイクの許可が必要です。Chromeのサイト設定を確認してください。",
        "service-not-allowed":"端末の音声認識サービスが利用できません。",
        "no-speech":"声を検出できませんでした。マイクに近づいて、もう一度お試しください。",
        "audio-capture":"マイクを利用できません。"
      };
      $("record-status").textContent = reason[result.recognitionError] || "文字起こしできませんでした。もう一度お試しください。";
    }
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
