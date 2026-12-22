const actions = [
  "Check the schedule",
  "Return your books",
  "Meet the guide",
  "Pick up your badge",
  "Sign the form",
  "Call the office",
  "Save your work",
  "Choose a partner",
  "Print your ticket",
  "Read the instructions",
  "Reserve a seat",
  "Check your email",
  "Collect your belongings",
  "Turn off your phone",
  "Confirm your appointment",
  "Ask for directions",
  "Review your notes",
  "Find your classroom",
  "Order your lunch",
  "Submit your application",
  "Register for the workshop",
  "Pack your equipment",
  "Contact your instructor",
  "Visit the information desk",
];
const endings = [
  [
    "before noon",
    "by Friday",
    "this afternoon",
    "after breakfast",
    "before class",
    "today",
    "tomorrow morning",
    "after lunch",
    "this week",
    "by ten",
    "on Monday",
    "before dinner",
  ],
  [
    "before you leave the building",
    "as soon as you arrive",
    "at the end of the day",
    "before the next session begins",
    "during the first break",
    "when you get to campus",
    "before you head to the auditorium",
    "by the end of this week",
    "after the morning lecture",
    "while you still have time",
    "before the office closes",
    "on your way to the library",
  ],
  [
    "before the volunteers start setting up for the evening reception",
    "as soon as you receive a reminder from the program coordinator",
    "before you join the rest of the group in the courtyard",
    "while the other participants are getting ready for the tour",
    "after the instructor explains how the new registration system works",
    "before you board the shuttle that takes students to the conference",
    "once the last speaker has finished answering questions from the audience",
    "during the short break between the lecture and the afternoon workshop",
    "before the staff members leave for their annual planning meeting",
    "when you return to campus after the long holiday weekend",
    "before heading over to the student center for the opening ceremony",
    "after you find out whether the afternoon session has been canceled",
  ],
];
const starts = [
  [
    "The film starts",
    "The tour starts",
    "The bus leaves",
    "The doors open",
    "The museum closes",
    "The class meets",
    "The cafe opens",
    "The show begins",
  ],
  [
    "The new study room will open",
    "The campus shuttle will leave",
    "The final rehearsal will begin",
    "The information desk will close",
    "The first group will meet",
    "The next tour will start",
    "The results will be posted",
    "The equipment will be delivered",
  ],
  [
    "The new reading room on the second floor will open",
    "The shuttle that stops outside the main library will leave",
    "The workshop originally scheduled for next week will begin",
    "The students who signed up for the tour will meet",
    "The results of the student council election will be announced",
    "The equipment we ordered for the science department will arrive",
    "The last train to the city center will depart",
    "The exhibition featuring work by local artists will open",
  ],
];
const times = [
  "at nine",
  "at noon",
  "in ten minutes",
  "at three thirty",
  "at half past two",
  "at four",
  "at eleven",
  "at six fifteen",
];
export function bank(level) {
  return [
    ...actions.flatMap((a) => endings[level].map((b) => a + " " + b + ".")),
    ...starts[level].flatMap((a) => times.map((b) => a + " " + b + ".")),
  ];
}
const clean = (w) => w.toLowerCase().replace(/[.?!,]/g, "");
export const hints = {
  time: [
    "시간과 숫자",
    "시각이나 수량을 듣고 숫자를 기억하는 동안 다음 소리를 놓쳤을 수 있어요. 시간 표현을 한 덩어리로 따라 해 보세요.",
  ],
  weak: [
    "짧은 기능어",
    "관사나 전치사가 약하게 들려 빠졌을 수 있어요. 앞뒤 단어에 붙여 말해 보세요.",
  ],
  long: [
    "긴 단어",
    "강세가 약한 음절을 놓쳤을 수 있어요. 강세를 짚고 단어 전체를 반복해 보세요.",
  ],
  tail: [
    "문장 뒷부분",
    "앞부분을 기억하느라 끝부분을 놓쳤을 수 있어요. 마지막 구절부터 거꾸로 늘려 보세요.",
  ],
  word: [
    "핵심 단어",
    "소리와 단어를 바로 연결하기 어려웠을 수 있어요. 표시한 단어를 앞뒤 표현과 함께 다시 들어 보세요.",
  ],
};
function type(w, i, n) {
  if (
    /^(nine|noon|ten|minutes|three|thirty|half|past|two|four|eleven|six|fifteen|monday|friday|morning|afternoon|today|tomorrow)$/.test(
      w,
    )
  )
    return "time";
  if (
    /^(a|an|the|to|in|at|by|for|of|on|and|from|your|you|will|be|as|has|are|have|is|that)$/.test(
      w,
    )
  )
    return "weak";
  if (w.length >= 8) return "long";
  return i >= n * 0.65 ? "tail" : "word";
}
function tokens(line) {
  const words = line.split(" ").map(clean);
  return words.map((w, i) => ({ w, key: type(w, i, words.length) }));
}
export function analyze(rows) {
  const groups = {};
  for (const { line, miss } of rows) {
    const words = tokens(line);
    for (const i of miss) {
      const { key, w } = words[i];
      (groups[key] ??= []).push(w);
    }
  }
  return Object.entries(groups)
    .map(([key, words]) => ({ key, words }))
    .sort((a, b) => b.words.length - a.words.length);
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function makeSet(level, history = {}) {
  const seen = history.seen || [];
  const pool = shuffle(bank(level)).sort(
    (a, b) => seen.indexOf(a) - seen.indexOf(b),
  );
  const picked = [];
  const diverse = (line) =>
    !picked.some(
      (x) =>
        x.split(" ").slice(0, 2).join(" ") ===
        line.split(" ").slice(0, 2).join(" "),
    );
  const targets = history.targets || [];
  for (let i = 0; targets.length && i < 3; i++) {
    const { words, key } = targets[i % targets.length];
    const candidates = pool.filter(
      (x) => !seen.slice(-10).includes(x) && diverse(x),
    );
    const match =
      candidates.find((x) => tokens(x).some((t) => words.includes(t.w))) ||
      candidates.find((x) => tokens(x).some((t) => t.key === key));
    if (match) picked.push(match);
  }
  const count = picked.length;
  for (const line of pool) {
    if (picked.length === 10) break;
    if (
      diverse(line) &&
      !seen.slice(-10).includes(line) &&
      !picked.some(
        (x) =>
          x.split(" ").slice(-2).join(" ") ===
          line.split(" ").slice(-2).join(" "),
      )
    )
      picked.push(line);
  }
  for (const line of pool) {
    if (picked.length === 10) break;
    if (diverse(line) && !seen.slice(-10).includes(line)) picked.push(line);
  }
  return { lines: shuffle(picked), count };
}
