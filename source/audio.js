let recorder, stream, clip, extra;
function halt() {
  if (recorder?.state === "recording") recorder.stop();
  stream?.getTracks().forEach((t) => t.stop());
}
window.addEventListener("pagehide", halt);
async function recordAudio(b) {
  if (recorder?.state === "recording") {
    halt();
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!b.isConnected) {
      halt();
      return;
    }
    const chunks = [],
      r = (recorder = new MediaRecorder(stream)),
      player = $("playback");
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => {
      URL.revokeObjectURL(clip);
      player.src = clip = URL.createObjectURL(
        new Blob(chunks, { type: r.mimeType }),
      );
      player.hidden = false;
      b.textContent = "다시 녹음";
    };
    r.start();
    b.textContent = "녹음 종료";
    resetTimer();
    startTimer();
    const watch = setInterval(() => {
      if (r.state === "inactive" || !b.isConnected || !running) {
        clearInterval(watch);
        if (r === recorder) halt();
      }
    }, 200);
  } catch {
    halt();
    notify("마이크 권한과 브라우저 지원을 확인하세요.");
  }
}
async function coach(fresh) {
  const box = $("coach"),
    answer = $("transcript").value.trim(),
    c = cards[state.current];
  if (!fresh && !answer)
    return notify("받아쓰기 또는 직접 입력한 발화 내용이 필요합니다.");
  box.textContent = "분석 중…";
  try {
    const question =
      state.stage === 3 ? c.transfer[state.session.variant][0] : c.question;
    const { result: r } = await parent.studio.ask(fresh ? "talk" : "speech", {
      question: fresh ? question : box.dataset.question || question,
      answer: fresh ? "" : answer,
      structure: frameRows[state.current].map((x) => x[0]),
    });
    if (fresh) {
      box.dataset.question = r.question;
      box.textContent = r.question;
      say(r.question);
      const details = document.createElement("details");
      details.innerHTML = "<summary>예시 답변</summary>";
      details.append(r.sample);
      box.append(details);
    } else {
      box.textContent = [
        box.dataset.question || question,
        r.feedback,
        r.corrected,
        r.example,
      ].join("\n\n");
      state.lastFeedback = box.textContent;
      save();
    }
  } catch (e) {
    box.textContent = e.message;
  }
}
