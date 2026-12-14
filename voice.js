/* 音声入力。対応ブラウザでは音声認識、録音ファイルも同時に試します。 */
window.VoiceInput = (() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let recorder = null;
  let chunks = [];
  let stream = null;
  let finalTranscript = "";
  let onText = () => {};
  let onStatus = () => {};

  function supported() { return !!SpeechRecognition; }

  async function start(callbacks = {}) {
    onText = callbacks.onText || (() => {});
    onStatus = callbacks.onStatus || (() => {});
    finalTranscript = "";
    if (SpeechRecognition) {
      recognition = new SpeechRecognition();
      recognition.lang = "ja-JP";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalTranscript += text;
          else interim += text;
        }
        onText(finalTranscript + interim);
      };
      recognition.onerror = (event) => onStatus("音声認識：" + event.error + "（録音は続けられます）");
      try { recognition.start(); } catch (_) {}
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(t => MediaRecorder.isTypeSupported(t));
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks = [];
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.start();
      onStatus("録音中です。話し終わったら「録音を止める」を押してください。");
    } catch (error) {
      if (recognition) { try { recognition.stop(); } catch (_) {} }
      throw new Error("マイクを使用できません。ブラウザのマイク許可を確認してください。");
    }
  }

  async function stop() {
    if (recognition) { try { recognition.stop(); } catch (_) {} recognition = null; }
    let audioBlob = null;
    if (recorder && recorder.state !== "inactive") {
      audioBlob = await new Promise(resolve => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }));
        recorder.stop();
      });
    }
    if (stream) stream.getTracks().forEach(track => track.stop());
    recorder = null; stream = null;
    return { transcript: finalTranscript, audioBlob };
  }

  return { supported, start, stop };
})();
