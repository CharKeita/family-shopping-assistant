/* ブラウザ音声認識とマイク録音。文字起こし非対応時は明確に案内します。 */
window.VoiceInput = (() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null, recorder = null, chunks = [], stream = null;
  let finalTranscript = "", onText = () => {}, onStatus = () => {};
  let recognitionError = "", recognitionEnded = true;
  function supported() { return !!SpeechRecognition; }
  async function start(callbacks = {}) {
    onText = callbacks.onText || (() => {});
    onStatus = callbacks.onStatus || (() => {});
    finalTranscript = ""; recognitionError = ""; recognitionEnded = true;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("このブラウザではマイク録音に対応していません。Chromeを最新版にしてお試しください。");
    if (SpeechRecognition) {
      recognition = new SpeechRecognition();
      recognition.lang = "ja-JP"; recognition.continuous = true; recognition.interimResults = true;
      recognition.onstart = () => { recognitionEnded = false; onStatus("音声認識を開始しました。ゆっくり、はっきり話してください。"); };
      recognition.onresult = event => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const spoken = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalTranscript += spoken; else interim += spoken;
        }
        onText(finalTranscript + interim);
      };
      recognition.onerror = event => {
        recognitionError = event.error || "unknown";
        const messages = {
          "not-allowed":"マイクが許可されていません。Chromeのサイト設定でマイクを許可してください。",
          "service-not-allowed":"端末の音声認識サービスが利用できません。",
          "network":"音声認識サービスに接続できません。インターネット接続を確認してください。",
          "no-speech":"声を検出できませんでした。マイクに近づいて、もう一度お話しください。",
          "audio-capture":"マイクを利用できません。ほかのアプリが使用中でないか確認してください。",
          "language-not-supported":"日本語の音声認識に対応していません。"
        };
        onStatus(messages[recognitionError] || ("音声認識エラー：" + recognitionError));
      };
      recognition.onend = () => {
        recognitionEnded = true;
        if (!recognitionError) onStatus(finalTranscript ? "文字起こしができました。内容を確認してください。" : "音声認識が終了しました。文字が出ない場合は、もう一度お試しください。");
      };
      try { recognition.start(); } catch (_) { recognition = null; recognitionError = "start-failed"; onStatus("音声認識を開始できませんでした。ページを再読み込みしてお試しください。"); }
    } else onStatus("このブラウザは自動文字起こしに非対応です。録音はできますが、文字には変換されません。");
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio:true});
      const mime = ["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(t => MediaRecorder.isTypeSupported(t));
      recorder = new MediaRecorder(stream, mime ? {mimeType:mime} : undefined);
      chunks = []; recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; recorder.start();
      if (SpeechRecognition && !recognitionError) onStatus("録音中です。話すと文字がここに表示されます。");
    } catch (_) {
      if (recognition) { try { recognition.stop(); } catch (_) {} }
      throw new Error("マイクを使用できません。Chromeのサイト設定でマイクを許可してください。");
    }
  }
  async function stop() {
    if (recognition && !recognitionEnded) {
      const current = recognition;
      const ended = new Promise(resolve => { const oldEnd = current.onend; current.onend = event => { if (oldEnd) oldEnd.call(current,event); resolve(); }; });
      try { current.stop(); } catch (_) {}
      await Promise.race([ended,new Promise(resolve => setTimeout(resolve,1800))]);
    }
    recognition = null;
    let audioBlob = null;
    if (recorder && recorder.state !== "inactive") audioBlob = await new Promise(resolve => {
      recorder.onstop = () => resolve(new Blob(chunks,{type:recorder.mimeType || "audio/webm"})); recorder.stop();
    });
    if (stream) stream.getTracks().forEach(track => track.stop());
    recorder = null; stream = null;
    return {transcript:finalTranscript,audioBlob,recognitionError,supported:supported()};
  }
  return {supported,start,stop};
})();
