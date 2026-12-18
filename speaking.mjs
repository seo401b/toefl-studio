export const sets = [
  {
    place: "Campus library tour",
    topic: "Study habits",
    repeat: [
      "Welcome to our campus library.",
      "You can return books at this desk.",
      "The computers near the windows are available to everyone.",
      "Please keep your student card with you at all times.",
      "If you need a quiet place to study, try the third floor.",
      "Group study rooms can be reserved online up to a week in advance.",
      "Before you leave the building, remember to collect any documents you sent to the printer.",
    ],
    interview: [
      "Thank you for participating in our study on learning habits. Where do you usually study, and what is that place like?",
      "Some students study at the same time each day. Others study whenever they have a free moment. Which approach works better for you, and why?",
      "Think about a time when you had to learn something difficult. What did you do to make the material easier to understand?",
      "Some universities are replacing quiet study areas with spaces for collaboration. Do you think this change will benefit most students? Why or why not?",
    ],
  },
  {
    place: "Student recreation center",
    topic: "Everyday exercise",
    repeat: [
      "The main gym is downstairs.",
      "Show your membership card at the entrance.",
      "Clean towels are available next to the lockers.",
      "You can borrow a basketball from the front desk.",
      "Our fitness classes are free for students who register in advance.",
      "If a class is already full, you can put your name on the waiting list.",
      "For your own safety, please ask a staff member for help before using unfamiliar equipment.",
    ],
    interview: [
      "We are interviewing people about physical activity. Can you describe a typical day and tell me when you are most active?",
      "Would you rather exercise on your own or join a group activity? What makes that option appealing to you?",
      "Many people find it difficult to stay active when they are busy. What is one practical change that might help them?",
      "Some cities are considering converting parking lots into public sports facilities. Do you think the advantages would outweigh the disadvantages? Explain your view.",
    ],
  },
  {
    place: "Community garden volunteer briefing",
    topic: "Volunteering",
    repeat: [
      "Thanks for joining us today.",
      "Your gloves are on the table.",
      "Please leave your bags inside the small shed.",
      "The plants by the fence need water every morning.",
      "When you finish planting, write the date on each wooden label.",
      "All the vegetables that we collect today will go to the neighborhood food bank.",
      "If you would like to volunteer again next month, please sign up before leaving the garden.",
    ],
    interview: [
      "We are researching community involvement. Tell me about a time when you helped another person or someone helped you.",
      "Would you prefer to volunteer for a single large event or spend an hour each week helping a local organization? Why?",
      "Some volunteers stop participating after just a few weeks. What could an organization do to encourage them to stay involved?",
      "Do you think high schools should require community service before graduation, even if some students have jobs after school? Explain your opinion.",
    ],
  },
];
export function questions(s, mode) {
  return [
    ...s.repeat.map((question, i) => ({
      question,
      type: "repeat",
      limit: [8, 8, 10, 10, 10, 12, 12][i],
      number: i + 1,
    })),
    ...s.interview.map((question, i) => ({
      question,
      type: "interview",
      limit: 45,
      number: i + 1,
    })),
  ].filter(
    (q) =>
      mode === "all" ||
      mode === q.type ||
      (mode === "mini" &&
        (q.type === "repeat"
          ? [1, 4, 7].includes(q.number)
          : [1, 4].includes(q.number))),
  );
}
export function wav(samples) {
  const bytes = new Uint8Array(44 + samples.length * 2),
    v = new DataView(bytes.buffer);
  const word = (i, s) => bytes.set(new TextEncoder().encode(s), i);
  const u = (i, n) => v.setUint32(i, n, true);
  word(0, "RIFF");
  u(4, bytes.length - 8);
  word(8, "WAVEfmt ");
  u(16, 16);
  u(20, 65537);
  u(24, 16000);
  u(28, 32000);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  word(36, "data");
  u(40, bytes.length - 44);
  samples.forEach((s, i) =>
    v.setInt16(
      44 + i * 2,
      Math.round(Math.max(-1, Math.min(1, s)) * 32767),
      true,
    ),
  );
  return bytes;
}
export async function convert(blob, limit) {
  const context = new AudioContext();
  try {
    const input = await context.decodeAudioData(await blob.arrayBuffer());
    const seconds = Math.min(limit, input.duration);
    const off = new OfflineAudioContext(1, Math.ceil(seconds * 16000), 16000);
    const src = off.createBufferSource();
    src.buffer = input;
    src.connect(off.destination);
    src.start();
    const samples = (await off.startRendering()).getChannelData(0);
    const levels = [];
    for (let i = 0; i < samples.length; i += 1600) {
      const part = samples.subarray(i, i + 1600);
      levels.push(Math.sqrt(part.reduce((s, x) => s + x * x, 0) / part.length));
    }
    return {
      blob: new Blob([wav(samples)], { type: "audio/wav" }),
      levels,
      seconds,
    };
  } finally {
    await context.close();
  }
}
export function encode(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
export async function speak(
  text,
  tone = text.endsWith("?") ? "interview" : "repeat",
  voice = "marin",
) {
  const { during } = await import("./studytime.mjs");
  if (window.studio?.ready) {
    const { spoken, say } = await import("./sound");
    try {
      return await spoken.play(null, 1, null, say(text, tone, voice));
    } catch {}
  }
  const finish = during("media");
  return new Promise((ok, fail) => {
    if (!window.speechSynthesis)
      return fail(Error("영어 음성 재생을 지원하는 브라우저가 필요합니다."));
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = tone === "interview" ? 1.02 : 0.96;
    u.pitch = text.endsWith("?") ? 1.08 : 1;
    const pool = speechSynthesis
      .getVoices()
      .filter((v) => v.lang.startsWith("en") && v.localService);
    if (pool.length) u.voice = pool[voice === "echo" ? 1 % pool.length : 0];
    const timeout = setTimeout(
      () => fail(Error("음성 재생 시간 초과 · 다시 시도하세요.")),
      35000,
    );
    u.onend = () => {
      clearTimeout(timeout);
      ok();
    };
    u.onerror = () => {
      clearTimeout(timeout);
      fail(
        Error("영어 음성을 재생할 수 없습니다. 기기의 영어 음성을 확인하세요."),
      );
    };
    speechSynthesis.speak(u);
  }).finally(finish);
}
