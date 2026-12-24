import { studioReading } from "./studioReading.mjs";
export const readingForm = studioReading(words, read);
export const names = [
  "Complete the Words",
  "Read in Daily Life",
  "Read an Academic Passage",
];
function words(title, text, notes) {
  return { kind: 0, title, text, notes: notes.split("|") };
}
function read(kind, title, text, raw) {
  return {
    kind,
    title,
    text,
    questions: raw.map((row) => {
      const [skill, prompt, options, key, quote, why] = row.split("|");
      return {
        skill,
        prompt,
        options: options.split("/"),
        key: Number(key),
        quote,
        why,
      };
    }),
  };
}
export const bank = [
  [
    words(
      "Weather and sunlight",
      "Weather develops through several processes in the atmosphere. First, the sun heats land and water surfaces, causing air to warm and rise. As this air moves upward, it cools. Water vapor can then form tiny drops of liquid. When enough of these drops gather together, clouds appear. Winds carry the clouds to other places, where the conditions may be right for rain.",
      "sun 앞의 정관사|태양이 데우므로 단수 동사|땅과 물을 연결|육지와 수면을 가리키는 복수 명사|데워져 상승하는 공기|to 다음 따뜻해진다는 동사|warm과 병렬인 동사 원형|앞의 공기를 다시 가리키는 지시사|air에 맞춘 단수 동사|air를 받는 대명사",
    ),
    read(
      1,
      "Read an email.",
      `Subject: Changes to evening support

Dear residents,

Starting Monday, the housing office will close at 6 p.m. instead of 8 p.m. Staff will continue to answer calls during office hours. For routine questions after closing, please email our team. A staff member will respond the following morning.

If you are locked out of your room, call campus security at any hour. Please do not request a replacement key by email.

Best regards,
Maya Chen
Housing Services`,
      [
        "세부 정보|How can residents ask a routine question after 6 p.m.?|Call the housing office/Visit the front desk/Contact campus security/Send an email|3|For routine questions after closing, please email our team.|일반 문의는 이메일입니다. 보안실 연락은 방에 들어갈 수 없는 경우에 해당합니다.",
        "예외 조건|What should a resident do if locked out at midnight?|Wait until morning/Phone campus security/Email a key request/Visit the housing office|1|call campus security at any hour|any hour에는 자정도 포함됩니다. 일반 문의와 긴급 상황을 구분하세요.",
      ],
    ),
    read(
      2,
      "Why Cities Stay Warm at Night",
      `On a summer evening, people walking from a city center into the surrounding countryside may notice a drop in temperature. The difference often becomes more pronounced after sunset, even though neither location is receiving direct sunlight. Researchers call this pattern the urban heat island effect.

One explanation involves the materials used in construction. During the day, brick walls and paved streets absorb energy from the sun. They release that energy gradually after dark. In addition, closely spaced buildings limit the amount of sky visible from the street. Some of the energy leaving one building is therefore intercepted by another rather than escaping directly into the sky.

Vegetation also plays a role. When water evaporates from leaves, the process uses energy that would otherwise warm the surrounding air. A neighborhood with many trees can consequently remain cooler than a nearby commercial district. However, during a long dry period, trees may conserve water by reducing the amount they release.

These observations help explain why planting trees alone may not produce the same results in every city. Local planners also need to consider the availability of water, the layout of streets, and the materials used on roofs and sidewalks.`,
      [
        "주제|What is the passage mainly about?|The history of urban construction/Factors that influence temperatures in cities/Methods of predicting summer rainfall/The economic value of city parks|1|Vegetation also plays a role.|건축 재료, 건물 배치, 식생 모두 도시 기온을 설명하는 요인입니다.",
        "문맥 어휘|The word “pronounced” is closest in meaning to|noticeable/temporary/predictable/unusual|0|more pronounced after sunset|해가 진 뒤 온도 차가 더 두드러진다는 뜻입니다.",
        "세부 정보|Why are brick walls mentioned?|They block traffic noise./They prevent water loss./They store heat and release it later./They let air move freely.|2|They release that energy gradually after dark.|They는 앞 문장의 벽과 포장도로를 가리킵니다.",
        "추론|What can be inferred about a prolonged drought?|Trees may provide less cooling through evaporation./Buildings will stop absorbing sunlight./Streets will become wider./Trees will release more water.|0|trees may conserve water by reducing the amount they release|방출하는 물이 줄면 증발로 얻는 냉각 효과도 약해질 수 있습니다.",
        "글의 목적|Why does the author discuss local planners?|To introduce a new cause of drought/To argue that all cities need identical policies/To reject the use of trees/To show how the findings affect practical decisions|3|Local planners also need to consider|앞서 설명한 원리를 실제 도시 계획에 적용합니다.",
      ],
    ),
  ],
  [
    words(
      "The work of bees",
      "Many plants depend on insects for reproduction. When bees visit flowers, they collect nectar and carry pollen from one plant to another. This process helps plants produce seeds. Some farmers place beehives near their fields during the flowering season. The insects gain access to food, while the farmers benefit from the movement of pollen among their crops.",
      "꽃을 방문하는 복수 주어|여러 꽃을 가리키는 복수형|꿀을 모은다는 동사|두 동작을 연결하는 접속사|꽃가루를 뜻하는 명사|다른 식물과 대비되는 수사|from과 짝인 전치사|앞 과정을 가리키는 지시사|단수 주어 process에 맞춘 동사|help A 다음 씨앗을 생산한다는 동사",
    ),
    read(
      1,
      "Read a notice.",
      `Bicycle Workshop • Saturday, April 12

Due to the forecast of heavy rain, the workshop will take place in the east garage rather than in the courtyard. The start time remains 10 a.m.

Tools will be provided. Participants should bring their own bicycles. If you need to borrow one, contact the organizer by Thursday evening. A limited number will be available.

The workshop is free, but everyone must register in advance.`,
      [
        "변경 사항|What has changed about the workshop?|The date/The location/The starting time/The registration fee|1|in the east garage rather than in the courtyard|rather than 뒤는 원래 장소입니다. 시간은 그대로입니다.",
        "지시어|What does “one” refer to?|A tool/A ticket/A bicycle/A garage|2|Participants should bring their own bicycles.|앞 문장에서 가져와야 한다고 한 자전거를 받습니다.",
      ],
    ),
    read(
      2,
      "How Seeds Reach Islands",
      `A newly formed volcanic island may be separated from the nearest forest by hundreds of kilometers of open water. Yet plants eventually appear on many such islands. To understand how this happens, biologists distinguish between two challenges: reaching an island and becoming established there.

Some seeds are light enough to travel long distances on air currents. Others can float for weeks without losing their ability to develop into plants. For these travelers, a tough outer covering can prevent salt water from damaging the living tissue inside. The direction of ocean currents, however, can make a distant island easier to reach than a closer one.

Birds provide another means of transport. A bird may eat a fruit on the mainland and later deposit its seeds on an island. Seeds can also attach to feathers or become trapped in mud on a bird’s feet. These routes allow even plants without floating seeds to cross the ocean.

Arrival is only the first step. A seed that lands on bare rock may find little moisture or soil. As earlier arrivals gradually change the surface, conditions can become suitable for species that previously failed to survive. The order in which plants appear thus reflects more than their capacity for travel.`,
      [
        "주제|Which two processes shape the plant life of a new island?|Erosion and volcanic activity/Flowering and fruit production/Transportation and successful growth/Bird migration and nesting|2|reaching an island and becoming established there|첫 문단에서 이동과 정착을 구분합니다.",
        "세부 정보|What is the benefit of a tough seed covering?|It protects the interior from salt water./It attracts birds./It changes the current./It creates soil.|0|prevent salt water from damaging the living tissue|prevent A from doing은 A가 어떤 일을 하지 못하게 막는다는 뜻입니다.",
        "추론|Why might a seed reach a distant island before a nearby one?|It grows faster in deep water./It needs no outer covering./Nearby islands have no trees./Currents may carry it in that direction.|3|The direction of ocean currents|직선거리 외에 해류의 방향도 영향을 줍니다.",
        "문맥 어휘|The word “deposit” is closest in meaning to|consume/leave/protect/collect|1|later deposit its seeds on an island|새가 씨앗을 섬에 남기는 상황입니다.",
        "글의 목적|Why mention bare rock?|To show how birds identify islands/To explain how wind carries seeds/To illustrate an obstacle after arrival/To compare types of volcanic eruptions|2|may find little moisture or soil|도착하더라도 수분과 흙이 부족해 정착하지 못하는 사례입니다.",
      ],
    ),
  ],
  [
    words(
      "Maps and scale",
      "Every map presents a simplified picture of a place. Because space is limited, map makers must choose which features to include and which details to leave out. Their choices depend on the purpose of the map. A visitor walking through a city may need street names and landmarks. A pilot flying over the same city may instead need information about elevation and nearby airports.",
      "공간을 뜻하는 명사|공간이 제한된 상태|지도를 만드는 사람들|must 다음 동사 원형|포함할 지형이나 특징|to 다음 동사 원형|두 간접의문문을 연결하는 의문사|details 뒤의 부정사 표지|leave out은 생략하다|결정이나 선택을 뜻하는 복수 명사",
    ),
    read(
      1,
      "Read a message exchange.",
      `10:05  Priya
The printer on our floor is out of paper. Can you bring some from the supply room before our meeting?

10:08  Owen
I can, but the room is locked until noon. Do you need the handouts for the eleven o’clock session?

10:10  Priya
Yes. I’ll send everyone a digital copy instead. Please still pick up the paper later so we can print the posters this afternoon.

10:11  Owen
Will do. I’ll go right after lunch.`,
      [
        "추론|Why will Priya distribute a digital copy?|The posters are unfinished./The meeting has been canceled./The supply room opens too late./Owen has lost the files.|2|the room is locked until noon|회의는 11시인데 비품실은 정오까지 잠겨 있습니다.",
        "화행|What does Owen agree to do after lunch?|Collect paper/Send the handouts/Unlock the meeting room/Design new posters|0|Please still pick up the paper later|Will do는 바로 앞의 부탁을 받아들인다는 표현입니다.",
      ],
    ),
    read(
      2,
      "Remembering by Testing",
      `Students often prepare for an examination by reading the same material several times. Repeated reading can make a passage feel familiar. That feeling, however, may lead students to overestimate how much they will remember when the passage is no longer in front of them.

In a typical experiment on learning, two groups first read a short text. One group then studies the text again, while the other puts it aside and writes down as much as possible from memory. When both groups take a test almost immediately, the students who read twice may perform just as well as the others. After a delay of several days, however, the group that practiced recalling the text often remembers more.

One explanation is that the effort of retrieving information makes it easier to access on a later occasion. Another is that attempting to recall a passage reveals gaps in understanding. A student who cannot explain a particular connection knows where to concentrate during the next study session.

The value of this approach does not depend on receiving a grade. Even a brief attempt to summarize a chapter with the book closed can provide an opportunity for retrieval. Checking the summary against the chapter afterward can also help prevent mistakes from becoming permanent.`,
      [
        "주제|What is the main purpose of the passage?|To argue against reading books/To describe how exams are graded/To explain why textbooks feel familiar/To examine the benefits of practicing recall|3|the group that practiced recalling the text often remembers more|실험, 원리, 활용법을 통해 회상 연습의 장점을 설명합니다.",
        "문맥 어휘|The word “overestimate” means to|judge too quickly/think something is greater than it is/forget completely/measure accurately|1|That feeling, however, may lead students to overestimate|익숙하다는 느낌 때문에 기억량을 실제보다 크게 평가합니다.",
        "세부 정보|When does the recall group often show an advantage?|Before reading the passage/During the second reading/Several days later/Only after receiving grades|2|After a delay of several days|즉시 검사와 지연 검사의 결과를 구분하세요.",
        "문단 기능|What does the third paragraph do?|It offers reasons for the experimental result./It lists flaws in the experiment./It describes the selection of participants./It defines a grading system.|0|One explanation is that the effort of retrieving information|One explanation과 Another가 두 원인을 제시합니다.",
        "추론|What would the author most likely recommend after writing a summary from memory?|Reading only the summary/Avoiding the textbook for a month/Asking for a formal grade/Comparing it with the original text|3|Checking the summary against the chapter afterward|원문 대조를 통해 잘못 기억한 내용을 수정할 수 있습니다.",
      ],
    ),
  ],
];

export function gaps(p) {
  const start = p.text.indexOf(".") + 1;
  const tokens = [...p.text.slice(start).matchAll(/[a-z]+/gi)];
  return p.notes.map((why, i) => {
    const t = tokens[2 * i + 1],
      word = t[0],
      prefix = word.slice(0, Math.floor(word.length / 2));
    return {
      word,
      prefix,
      tail: word.slice(prefix.length),
      why,
      pos: start + t.index,
      skill: "문맥·철자",
    };
  });
}
export const items = (p) => p.focus ?? (p.kind === 0 ? gaps(p) : p.questions);
export function isRight(p, i, v) {
  const q = items(p)[i];
  return p.kind === 0
    ? q.tail.toLowerCase() === String(v).toLowerCase()
    : v === q.key;
}
export function valid(p) {
  try {
    return (
      !!p.title &&
      p.text.length > 120 &&
      items(p).length === [10, 2, 5][p.kind] &&
      items(p).every(
        (q) =>
          q.why &&
          (p.kind === 0
            ? q.prefix.length && q.tail.length
            : q.prompt &&
              q.quote &&
              p.text.includes(q.quote) &&
              q.options.length === 4 &&
              new Set(q.options).size === 4 &&
              q.options[q.key]),
      )
    );
  } catch {
    return false;
  }
}
export const additional = [
  read(
    1,
    "Read a campus announcement.",
    `Equipment loans • Media Center

From May 1, cameras may be borrowed for three days instead of two. The new limit applies to loans that begin on or after May 1, even if you reserved the camera earlier. Microphones are still due the next day.

To extend a loan, visit the desk with the equipment before it is due. We can approve an extension only if nobody has reserved the item. Please do not use the return box for cameras.`,
    [
      "세부 정보|A student books a camera on April 27 and picks it up on May 2. How long is the loan?|One day/Two days/Three days/Until May 3|2|The new limit applies to loans that begin on or after May 1, even if you reserved the camera earlier.|예약일이 아니라 대여 시작일을 기준으로 삼습니다. 5월 2일에 빌리면 새 규정이 적용됩니다.",
      "예외 조건|What would prevent an extension even if the borrower brings the camera in on time?|A reservation by another user/A booking made in April/The lack of a microphone/The closure of the return box|0|We can approve an extension only if nobody has reserved the item.|only if는 필수 조건입니다. 기한 안에 방문해도 다음 예약이 있으면 연장할 수 없습니다.",
    ],
  ),
  read(
    1,
    "Read a message thread.",
    `9:10 Sam   The visiting speaker's train is delayed. Can we move the lecture to 4? The room is free until 6.

9:13 Inez   The student volunteers have class at 4. What if we keep the 3 o'clock start and run the group activity first? That should give her an extra half hour.

9:15 Sam   Good idea. I'll change the slides. Could you meet her at the station instead of setting up the chairs? I'll ask Luis to handle those.

9:17 Inez   Sure. Send me the train number.`,
    [
      "추론|When is the speaker now expected to begin speaking?|At 3:00/At 3:30/At 4:00/At 6:00|1|keep the 3 o'clock start and run the group activity first? That should give her an extra half hour.|활동은 3시에 시작하지만 연사는 조별 활동이 끝나는 30분 뒤에 발언할 수 있습니다.",
      "지시어|What does Sam refer to by “those”?|The slides/The volunteers/The train tickets/The chairs|3|instead of setting up the chairs? I'll ask Luis to handle those.|Inez가 역에 가는 동안 Luis에게 대신 맡길 일은 의자 배치입니다.",
    ],
  ),
  read(
    2,
    "Reconstructing a River's Past",
    `A river may look permanent on a map, yet its channel can shift across a valley over time. To understand where a river once flowed, researchers often begin with aerial photographs. A curved line of darker vegetation may indicate an abandoned bend. The fine material that accumulated in the bend can retain water long after the river has moved away, allowing plants to stay green during dry periods.

Such a pattern is a clue, not proof. A buried irrigation ditch may also support a narrow band of healthy plants. Researchers therefore collect samples of sediment along a line crossing the suspected channel. If they find coarse gravel beneath a layer of fine mud, they have evidence that fast water once flowed there and was later replaced by quieter conditions. Samples from outside the bend provide a point of comparison.

Even this evidence does not establish exactly when the change occurred. To narrow the range of possible dates, scientists may examine leaves preserved in the lowest layer of mud. A leaf that fell into the bend soon after the current slowed can help date the transition. A much older leaf washed in from upstream, however, could make the change appear earlier than it actually was.`,
    [
      "주제|What is the passage mainly about?|Why irrigation systems fail/How scientists investigate former river channels/How plants protect riverbanks/Why modern maps exclude small rivers|1|To understand where a river once flowed, researchers often begin with aerial photographs.|첫 문단의 위치 추적부터 마지막의 시기 추정까지 포괄하는 답을 고릅니다. 관개 수로는 반례입니다.",
      "문맥 어휘|The word “retain” is closest in meaning to|release/locate/hold/filter|2|retain water long after the river has moved away|강이 떠난 뒤에도 식물이 푸른 이유는 물을 머금기 때문입니다.",
      "글의 목적|Why does the author mention an irrigation ditch?|To explain how gravel forms/To show that farmers avoid valleys/To identify the age of a bend/To offer another explanation for a visible pattern|3|A buried irrigation ditch may also support a narrow band of healthy plants.|also 앞의 주장을 확인하세요. 짙은 식생을 만드는 원인이 하나가 아님을 보여 줍니다.",
      "세부 정보|What does fine mud above coarse gravel suggest?|Water movement became slower/The river became wider/A drought destroyed the plants/The samples were collected upstream|0|fast water once flowed there and was later replaced by quieter conditions|아래 자갈이 과거의 빠른 흐름, 위 진흙이 이후의 느린 흐름을 나타냅니다.",
      "추론|Which leaf would be most useful for dating the change?|One that drifted for years/One above the highest mud layer/One deposited locally just as the current slowed/One from a nearby ditch|2|A leaf that fell into the bend soon after the current slowed can help date the transition.|잎이 떨어진 시점과 유속이 변한 시점이 가까워야 합니다. 오래된 잎은 시기를 앞당겨 보이게 합니다.",
    ],
  ),
];
export function fullSet(index = 0) {
  const sets = bank.map((_, i) => bank[(index + i) % bank.length]);
  const [a, b, c] = sets;
  return [
    a[0],
    a[1],
    additional[0],
    a[2],
    b[2],
    b[0],
    b[1],
    c[1],
    additional[1],
    c[2],
    additional[2],
  ];
}
export const clockText = (s) =>
  [Math.floor(s / 60), s % 60].map((x) => String(x).padStart(2, "0")).join(":");
export const targets = (ps) =>
  ps.map((p) =>
    ps.length === 11 ? [120, 96, 270][p.kind] : [120, 120, 360][p.kind],
  );
export function focusSet(run) {
  return run.ps.flatMap((p, j) => {
    const focus = items(p).filter(
      (q, i) =>
        run.flags?.[j + "-" + i] || !isRight(p, i, run.answers[j + "-" + i]),
    );
    return focus.length ? [{ ...p, focus }] : [];
  });
}

additional.push(
  read(
    1,
    "Read a volunteer bulletin.",
    `Community garden • Weekend shifts

The morning team has finished planting, so we no longer need volunteers at eight on Saturday. If you signed up for that shift, you can join the afternoon team at two without registering again. Please bring gloves. Tools will be provided.

Sunday's seed exchange is still scheduled for ten. Anyone may attend, but only registered garden members may take seeds home. Visitors can sign up for membership at the gate.`,
    [
      "세부 정보|What should a Saturday morning volunteer do to help that day?|Register online again/Bring tools for planting/Arrive at two with gloves/Wait for a confirmation email|2|you can join the afternoon team at two without registering again. Please bring gloves.|기존 신청자는 재등록 없이 오후에 가면 됩니다. 장갑은 직접 준비합니다.",
      "예외 조건|What must a visitor do to take seeds home on Sunday?|Join the garden/Work a Saturday shift/Bring seeds to exchange/Arrive before eight|0|only registered garden members may take seeds home|행사 참석과 씨앗 반출의 조건은 다릅니다. 반출은 회원에게만 허용됩니다.",
    ],
  ),
  read(
    2,
    "How Museum Lighting Affects Color",
    `A blue fabric displayed in a museum can look unusually dull under one lamp and brilliant under another. The fabric itself need not have changed. We see light that a surface reflects, and a surface can reflect only the wavelengths present in the light that reaches it. A lamp that produces little blue light can therefore make blue cloth appear dark even if the room seems bright.

This observation complicates the work of conservators, who must also limit the damage that light can cause over time. Some dyes gradually fade when exposed to light. Turning up a lamp to make a display easier to see may shorten the period during which a fragile object can safely remain on view.

One approach is to illuminate an exhibit only when a visitor is nearby. A sensor activates the lights as someone approaches and switches them off when the visitor leaves. In a quiet gallery this arrangement can substantially reduce exposure without changing what each visitor sees. In a crowded gallery, however, a continuous stream of visitors may keep the lights on all day. There, rotating sensitive objects out of the exhibition may be more effective.`,
    [
      "주제|What is the main concern of the passage?|How museums determine the age of cloth/How lighting affects both viewing and preservation/How visitors choose among galleries/How to remove dye from textiles|1|conservators, who must also limit the damage that light can cause over time|첫 문단의 색 인식과 뒤의 보존 문제를 함께 담은 선택지입니다.",
      "세부 정보|Why might blue fabric appear dark in a bright room?|The fabric absorbs every wavelength/The display case blocks air/The gallery is crowded/The lamp emits little blue light|3|A lamp that produces little blue light can therefore make blue cloth appear dark|방의 전체 밝기와 파란빛의 양을 구분하세요.",
      "문맥 어휘|The word “fragile” is closest in meaning to|easily damaged/recently acquired/brightly colored/difficult to identify|0|shorten the period during which a fragile object can safely remain on view|안전하게 전시할 수 있는 기간이 짧아진다는 문맥이 손상되기 쉬운 성질을 가리킵니다.",
      "추론|Where would a motion sensor most reduce light exposure?|At a permanently staffed counter/In a gallery with long intervals between visitors/In a room with visitors throughout the day/In a space lit entirely by sunlight|1|In a quiet gallery this arrangement can substantially reduce exposure|관람객이 없는 시간이 길수록 조명이 꺼지는 시간도 길어집니다.",
      "글의 목적|Why does the author describe a crowded gallery?|To challenge the value of textiles/To explain why colors vary/To illustrate a limit of one solution/To recommend a larger exhibition space|2|a continuous stream of visitors may keep the lights on all day|사람이 계속 오면 센서로 노출 시간을 줄이기 어렵다는 한계를 보여 줍니다.",
    ],
  ),
);

export function focusWord(p, q) {
  const term =
    q.prompt.match(/[“"‘']([^”"’']{1,65})[”"’']/)?.[1] ??
    q.prompt.match(/(?:the word|the phrase)\s+([a-z-]+)/i)?.[1];
  if (!term) return null;
  const lower = p.text.toLowerCase(),
    needle = term.trim().toLowerCase();
  if (!needle) return null;
  let best = -1,
    dist = Infinity;
  for (
    let start = 0;
    (start = lower.indexOf(needle, start)) !== -1;
    start += needle.length
  ) {
    if (
      /[a-z]/i.test(lower[start - 1] || "") ||
      /[a-z]/i.test(lower[start + needle.length] || "")
    )
      continue;
    const gap = Math.abs(start - p.text.indexOf(q.quote));
    if (gap < dist) {
      best = start;
      dist = gap;
    }
  }
  return best < 0 ? null : [best, best + needle.length];
}

additional.push(
  words(
    "How dunes move",
    "Sand dunes can travel slowly across a desert. When the wind blows over loose sand, it lifts small grains from the ground and carries them up the gentle slope of the dune. At the crest, wind speed drops and grains fall down the steeper side. Each grain travels only a short distance, but the combined effect of many such movements gradually shifts the entire dune. Plants can slow this process by holding sand in place.",
    "wind 앞 정관사|단수 주어 wind의 동사|모래의 느슨한 상태|wind를 받는 대명사|작은 크기를 뜻하는 형용사|출발점을 나타내는 전치사|지면을 뜻하는 명사|lifts와 병렬인 단수 동사|위쪽을 나타내는 전치사|완만한 경사를 나타내는 형용사",
  ),
  words(
    "Ice on lakes",
    "Lakes usually freeze from the surface downward. During cold nights the water near the surface loses heat and becomes cooler than the water below it. As the temperature falls, the upper layer eventually freezes. Ice is less dense than liquid water, so the new layer stays on top. It also limits further heat loss. This allows fish and other organisms to survive beneath the ice through much of the winter.",
    "추운 밤을 수식하는 형용사|water 앞 정관사|표면 가까이를 뜻하는 전치사|수면을 뜻하는 명사|열을 뜻하는 명사|단수 주어 water에 맞춘 동사|비교급과 연결되는 접속사|비교 대상인 물|표면의 물을 가리키는 대명사|temperature를 한정하는 관사",
  ),
  words(
    "Why writers revise",
    "Early drafts rarely capture every part of an argument. Skilled writers often read their work aloud because they can hear problems that are difficult to notice on the page. An awkward transition, for instance, may become obvious when a reader pauses unexpectedly. Hearing the passage also helps a writer decide whether a sentence contains too many separate ideas. In some cases, dividing that sentence into two shorter ones makes the argument clearer.",
    "글을 쓰는 사람들의 복수형|주어 writers의 현재형 동사|자신의 글을 뜻하는 명사|이유를 이끄는 접속사|가능을 나타내는 조동사|발견하는 문제들의 복수형|선행사 problems에 맞는 복수 동사|형용사 difficult 뒤의 부정사 표지|종이 위를 뜻하는 전치사|글이 적힌 면을 가리키는 명사",
  ),
  words(
    "Exploring the ocean floor",
    "Detailed maps of the ocean floor depend on sound. Research ships send short pulses of sound toward the bottom and record the time each signal takes to return. Since sound travels at a known speed under specific conditions, scientists can estimate the depth of the water. Repeating this measurement along many paths reveals underwater mountains and valleys. Changes in water temperature must be considered because they can affect the speed of sound.",
    "연구선의 복수형|음파 길이를 나타내는 형용사|pulses와 sound를 연결|바닥을 향하는 방향|해저를 뜻하는 명사|send와 병렬인 동사|기록하는 시간|each 뒤 단수 명사|takes 뒤의 부정사 표지|원인을 설명하는 접속사",
  ),
  read(
    1,
    "Read an email.",
    `Subject: Return of submitted artwork

Dear exhibitors,

The student exhibition closes this Thursday. Please pick up your work between noon and four on Friday. We have to clear the gallery that afternoon, so anything left at four will be moved to the art office in Building C. Large framed pieces are an exception. They will remain in the gallery until the movers arrive Monday morning.

Bring your exhibition receipt. If you have lost it, a student ID is also acceptable.

Lena Park
Gallery Assistant`,
    [
      "예외 조건|Where will a large framed painting most likely be on Saturday?|In Building C/In the gallery/At the owner's home/In the moving truck|1|They will remain in the gallery until the movers arrive Monday morning.|금요일 이동 규칙에서 대형 액자 작품은 제외됩니다.",
      "지시어|What does “it” refer to?|A student ID/The exhibition/A receipt/A painting|2|Bring your exhibition receipt. If you have lost it|분실했을 때 학생증으로 대신하는 것은 수령증입니다.",
    ],
  ),
  read(
    1,
    "Read a text exchange.",
    `May 8

Rosa 11:12   The community center wants our estimate by noon. Have you priced the refreshments?
Ben 11:14   Yes, but the bakery needs a final head count before it can give us a discount. I used the regular price for now.
Rosa 11:15   That's fine. I'd rather ask for a little extra money than run short.
Ben 11:17   I'll send you the file now. Can you forward it? My phone doesn't have the center's address.
Rosa 11:18   Sure. I'll copy you on the email.`,
    [
      "추론|Why does Rosa accept Ben's estimate?|She expects fewer guests./The bakery refused a discount./The event is canceled./She wants to avoid underestimating costs.|3|I'd rather ask for a little extra money than run short.|예산이 모자라기보다 여유 있게 신청하겠다는 의미입니다.",
      "세부 정보|What will Rosa do next?|Send the estimate to the center/Count the guests/Contact a second bakery/Change the regular price|0|Can you forward it?|Ben이 주소가 없어 전달을 요청하고 Rosa가 수락했습니다.",
    ],
  ),
  read(
    1,
    "Read a schedule update.",
    `Westside Fitness • Pool maintenance

From March 3 through March 7, the indoor pool will open at noon rather than at six in the morning. Evening hours will not change. Anyone enrolled in a morning swimming class may attend the corresponding session at our Hill Street branch at no extra cost. This offer does not extend to individual practice.

Members who prefer to wait may request a credit for missed classes. Requests must reach the front desk by March 10.`,
    [
      "글의 목적|Why was this update issued?|To advertise a swimming competition/To introduce a new membership fee/To explain temporary changes to pool access/To close the Hill Street branch|2|the indoor pool will open at noon rather than at six in the morning|정비 기간 동안 운영 시간과 수업 대처 방법을 공지합니다.",
      "지시어|What does “This offer” refer to?|Free admission for guests/A free alternative class at another branch/Extra individual practice time/A permanent membership upgrade|1|may attend the corresponding session at our Hill Street branch at no extra cost|앞 문장의 무료 대체 수업을 가리킵니다.",
    ],
  ),
  read(
    1,
    "Read a review.",
    `★★★★★　Harbor Bike Tours
Reviewed by N. Willis

I was worried about the hills, but our guide chose a route that followed the waterfront almost the entire way. We stopped frequently to hear stories about the old warehouses. The tour includes a snack, though I would bring water if I went again. The only drinking fountain on the route was out of service. Book an early departure if you want photographs of the market before the crowds arrive.`,
    [
      "세부 정보|What did the reviewer appreciate about the route?|It avoided most hills./It passed several fountains./It included a boat ride./It ended at a hotel.|0|our guide chose a route that followed the waterfront almost the entire way|첫 문장의 걱정을 but 뒤의 해안 경로가 해소합니다.",
      "추론|Who would benefit most from an early start?|A visitor who wants a longer route/A visitor who needs to rent a bike/A visitor looking for free snacks/A visitor who wants pictures with few people|3|before the crowds arrive|사람들이 몰리기 전이라 한적한 시장을 찍을 수 있습니다.",
    ],
  ),
  read(
    1,
    "Read an email.",
    `Subject: Research placement

Hello Tori,

Thank you for applying to help with our survey of neighborhood parks. All field positions have been filled. However, we could use someone to enter the information that field workers collect. This work can be done from home after a brief training session in our office. The hours are flexible, but each week's entries must be complete by Thursday evening.

Please let me know by tomorrow if you would like me to reserve a place for you in training.

Jerome`,
    [
      "글의 목적|Why is Jerome writing?|To reschedule a park visit/To ask Tori to train new staff/To offer Tori a different role/To report survey results|2|we could use someone to enter the information that field workers collect|현장 업무는 마감됐지만 자료 입력을 제안합니다.",
      "예외 조건|Which task requires Tori to visit the office?|Entering survey data/Completing training/Sending a reply/Preparing weekly reports|1|after a brief training session in our office|입력은 재택이지만 교육만 사무실에서 진행됩니다.",
    ],
  ),
  read(
    1,
    "Read a notice.",
    `Mailroom • Package pickup

A delivery alert from a shipping company does not mean your package is ready for pickup. Our staff must scan each item and assign it a shelf number. Wait for a second message from the mailroom before coming downstairs. Please show the code in that message at the counter.

Packages not collected within five business days are transferred to central storage. A small handling fee applies there, except when the delay is due to a documented illness.`,
    [
      "세부 정보|When should residents go to the counter?|When a seller confirms an order/After receiving the mailroom message/When the truck arrives/After five business days|1|Wait for a second message from the mailroom before coming downstairs.|배송 회사의 알림과 우편실 수령 가능 메시지를 구분합니다.",
      "지시어|What place does “there” refer to?|A delivery truck/A shipping company/The counter/Central storage|3|transferred to central storage|미수령 물품이 이동한 중앙 보관소가 수수료 부과 장소입니다.",
    ],
  ),
  read(
    1,
    "Read an online listing.",
    `Used folding table • $35

The top has a few paint marks, but both legs lock securely. The table folds flat and fits in a small car. I can deliver within three miles of campus for an additional five dollars, provided you take it before Saturday. After that, my car will be in the shop. If you can pick it up yourself, I can hold it until Wednesday with a ten-dollar deposit. The deposit goes toward the purchase price.`,
    [
      "세부 정보|How much would a buyer pay in total for delivery two miles from campus on Friday?|35 dollars/45 dollars/40 dollars/50 dollars|2|for an additional five dollars|토요일 전 배송 조건이 충족되므로 가격 35달러에 5달러를 더합니다.",
      "문맥 어휘|The word “hold” is closest in meaning to|reserve/carry/repair/fold|0|I can hold it until Wednesday with a ten-dollar deposit|계약금을 내면 수요일까지 다른 사람에게 팔지 않고 예약해 둔다는 뜻입니다.",
    ],
  ),
  read(
    1,
    "Read a message exchange.",
    `Ari 2:30   Our poster is too wide for the boards at the conference. The printer can shrink it, but that would make the labels hard to read.
June 2:32   What if we take out the map on the right and put a link to it below the title?
Ari 2:33   That would save just enough space. Do you still have the original file?
June 2:35   Yes. I'll upload the map now. Can you get the revised poster to the printer by four?
Ari 2:36   Absolutely.`,
    [
      "추론|Why does June suggest a link?|To reduce the poster's width without shrinking the labels/To avoid paying for printing/To locate the conference building/To make a second poster|0|take out the map on the right and put a link to it below the title|지도를 링크로 대체하면 본문의 크기를 유지하면서 폭을 줄일 수 있습니다.",
      "세부 정보|What will Ari do?|Replace the conference boards/Upload the map/Send the updated poster to the printer/Change the printing deadline|2|Can you get the revised poster to the printer by four?|June의 요청에 Ari가 Absolutely라고 답합니다.",
    ],
  ),
  read(
    1,
    "Read a campus newsletter.",
    `Green Week • Repair Café

Don't throw away a broken desk lamp or a torn backpack just yet. On Tuesday, volunteer repairers will show you how to fix small household items in the engineering courtyard. We provide basic tools and instruction at no charge. If an item needs a replacement part, you will need to purchase it yourself.

Appointments are recommended. Walk-in visitors may be accommodated if a registered participant fails to appear within ten minutes of the scheduled time.`,
    [
      "세부 정보|What must visitors pay for themselves?|Instruction/Use of basic tools/An appointment/A new part|3|If an item needs a replacement part, you will need to purchase it yourself.|기본 공구와 지도는 무료지만 부품은 별도입니다.",
      "문맥 어휘|The word “accommodated” is closest in meaning to|housed/served/charged/invited|1|Walk-in visitors may be accommodated if a registered participant fails to appear|예약자가 나타나지 않을 때 현장 방문자를 받아 줄 수 있다는 뜻입니다.",
    ],
  ),
  read(
    1,
    "Read an email.",
    `Subject: Orientation materials

Dear volunteers,

The file I sent yesterday lists last year's meeting rooms. Please discard the first page and use the attached map instead. The remaining pages are accurate, including the emergency contact list. If you have already printed the packet, you can pick up a copy of the new map at the welcome desk on Monday.

Team leaders should arrive fifteen minutes early to help direct visitors to the correct rooms.

Thank you,
Alison`,
    [
      "글의 목적|Why did Alison send this email?|To change the emergency numbers/To correct part of a document/To cancel orientation/To recruit more team leaders|1|Please discard the first page and use the attached map instead.|첫 페이지의 방 정보만 수정합니다.",
      "세부 정보|What are team leaders expected to do?|Print the entire packet/Update contact details/Design a new map/Help visitors find their rooms|3|help direct visitors to the correct rooms|일찍 와야 하는 목적을 나타내는 to help 뒤가 근거입니다.",
    ],
  ),
  read(
    2,
    "The Value of a Missing Page",
    `When historians study early printed books, a damaged copy can sometimes be more informative than a perfect one. A missing illustration, for example, may indicate that a reader valued the image enough to remove it and display it separately. A dark stain near a recipe may suggest that a book was actually used in a kitchen rather than simply stored on a shelf.

Such marks are difficult to interpret in isolation. A page may have been lost during a repair, and a stain might have appeared centuries after publication. Researchers therefore examine several copies of the same edition. If the same illustration is absent from many otherwise complete copies, accidental damage becomes a less convincing explanation. Even then, another possibility remains. The printer may have run out of illustrations before all the books were assembled.

To investigate this possibility, scholars look at the binding. An illustration removed by a reader may leave a narrow strip of paper near the center of the book. If no trace of the page survives and the stitching is undisturbed, the image may never have been inserted. Physical evidence thus helps researchers distinguish decisions made by readers from decisions made during production.`,
    [
      "주제|What does the passage mainly discuss?|The cost of printing recipes/How readers repaired books/The use of physical clues to interpret a book's history/Why printing methods improved|2|Physical evidence thus helps researchers distinguish decisions made by readers from decisions made during production.|독자의 사용 흔적과 제작 과정의 차이를 물리적 단서로 추론합니다.",
      "추론|Why might a historian value a stained recipe page?|It may reveal how a book was used./It identifies the printer./It proves the recipe was successful./It shows when the book was printed.|0|a book was actually used in a kitchen|얼룩은 실제 사용 가능성을 보여 주지만 조리의 성공 여부까지 증명하지는 않습니다.",
      "문맥 어휘|The phrase “in isolation” is closest in meaning to|without permission/during repairs/after publication/without other evidence|3|Researchers therefore examine several copies of the same edition.|여러 권을 비교한다는 다음 내용을 통해 다른 증거 없이 해석하는 상황임을 알 수 있습니다.",
      "세부 정보|What production problem might explain repeated omissions?|Broken shelves/A shortage of illustrations/A change in paper color/A delay in binding repairs|1|The printer may have run out of illustrations|run out of는 재고가 떨어졌다는 뜻입니다.",
      "지시어|What does “this possibility” refer to?|A book was used for cooking./The stain was added later./A picture was omitted during production./A reader repaired a damaged cover.|2|The printer may have run out of illustrations before all the books were assembled.|바로 앞에서 추가한 제작 중 그림 누락 가능성을 받습니다.",
    ],
  ),
  read(
    2,
    "How Reefs Modify Waves",
    `Coastal communities sometimes rely on offshore reefs to reduce wave damage. As a wave travels from deep water toward the shallow top of a reef, its lower portion begins to slow down. The upper portion continues forward and the wave may break, losing part of its energy before it reaches the beach.

The depth of the water above the reef influences how much protection it provides. At high tide, smaller waves may pass over a reef without breaking. The shape of the reef also matters. A broad, rough surface creates friction as water moves across it. A smooth surface at the same depth may allow more energy to reach the shore.

These differences complicate efforts to restore damaged reefs. A project that increases the area occupied by living coral may benefit fish but offer little additional protection if the new coral grows far below the surface. Engineers and biologists therefore sometimes measure waves on both sides of a restored section. By comparing the incoming waves with those that continue toward land, they can estimate how much energy is lost. Repeating these measurements at several stages of the tide gives a more useful picture than a single observation on a calm afternoon.`,
    [
      "주제|What is the passage mainly about?|Factors affecting the protection reefs provide/How fish locate coral/The origin of ocean tides/Why all beaches are shrinking|0|The depth of the water above the reef influences how much protection it provides.|수심, 지형과 파랑의 관계를 살핀 글입니다.",
      "세부 정보|What happens to the lower part of a wave near a shallow reef?|It becomes warmer./It moves faster./It slows down./It changes direction completely.|2|its lower portion begins to slow down|upper portion과 lower portion을 구분합니다.",
      "문맥 어휘|The word “broad” is closest in meaning to|deep/narrow/uneven/wide|3|A broad, rough surface creates friction|표면의 너비를 나타내며 표면의 거친 정도는 rough가 설명합니다.",
      "추론|Why might new coral fail to reduce wave damage?|It attracts too many fish./It is too deep to cause waves to break./It raises sea level./It is measured at low tide.|1|if the new coral grows far below the surface|깊은 곳에서는 파도가 부서지지 않고 지나갈 수 있습니다.",
      "글의 목적|Why take measurements on both sides of a reef?|To measure the energy lost across it/To count fish species/To determine the age of coral/To measure beach width|0|they can estimate how much energy is lost|통과 전후를 비교해 에너지 감소량을 구합니다.",
    ],
  ),
  read(
    2,
    "Learning to Read a Map",
    `A young child may recognize a building in a photograph but fail to identify it on a map. Photographs usually preserve many visible features of objects. Maps, in contrast, replace those features with symbols and often present a view from directly above. Understanding a map requires the reader to connect this unfamiliar view with the world experienced at ground level.

One way to introduce this connection is to have children build a model of their classroom. They can first view the model from the side, where the arrangement of familiar objects is easy to recognize. They then look down on the model and draw the shapes they see. A rectangular tabletop becomes a simple outline. Moving a chair in the model and updating the drawing helps demonstrate that positions on paper correspond to positions in a space.

A second challenge arises when the paper is turned around. A desk that appears on the left side of a drawing may now be on the right. Some teachers ask students to rotate the drawing until its doorway lines up with the real door. This strategy reduces the need to imagine a rotation and allows students to concentrate on the relationships among objects.`,
    [
      "주제|What is the primary focus of the passage?|The history of classroom furniture/The benefits of photography/The cost of school materials/How children learn to relate maps to real spaces|3|Understanding a map requires the reader to connect this unfamiliar view with the world experienced at ground level.|지도와 실제 공간의 대응을 익히는 방법입니다.",
      "지시어|What does “those features” refer to?|Printed labels/Visible characteristics of objects/Measurements of distance/Children's drawings|1|Photographs usually preserve many visible features of objects.|앞 문장에서 사진에 보존되는 외형적 특징을 받습니다.",
      "세부 정보|What do children do after viewing the model from the side?|Measure the door/Remove the tables/Draw what they see from above/Photograph the outside of the school|2|They then look down on the model and draw the shapes they see.|then이 다음 단계를 알려 줍니다.",
      "문맥 어휘|The word “correspond” is closest in meaning to|match/move/object/respond verbally|0|positions on paper correspond to positions in a space|종이 위의 위치와 실제 위치가 대응한다는 의미입니다.",
      "추론|Why align the drawing with the real door?|To make the drawing larger/To simplify mental rotation/To correct the scale/To distinguish colors|1|reduces the need to imagine a rotation|종이를 직접 돌리면 머릿속으로 회전할 필요가 줄어듭니다.",
    ],
  ),
  read(
    2,
    "Trade at Seasonal Markets",
    `Before permanent shops became common in some rural regions, merchants often traveled between settlements according to a fixed calendar. One village might hold a market on the first day of a cycle, another on the second, and a third on the fourth. The missing day was not necessarily a sign of weak demand. It could reflect the time needed to cross a mountain pass or travel along a rough road.

A coordinated schedule offered advantages to both sellers and buyers. By visiting several villages, a specialist could reach enough customers to earn a living even if no single village could support a permanent shop. For residents, the regular arrival of merchants reduced the uncertainty involved in traveling to buy particular goods.

Market days also served purposes unrelated to trade. People from surrounding farms exchanged news, arranged work, and met relatives. In some places, these activities helped a market survive the arrival of permanent shops. Although residents could buy household supplies on any day, they continued to visit on the traditional market day. Counting only the goods sold at stalls would therefore underestimate the importance of the gathering to the community.`,
    [
      "주제|What is the main idea?|Mountain roads were too unsafe for trade./Scheduled markets met both economic and social needs./Specialist shops eliminated markets immediately./Villagers preferred goods from distant cities.|1|Market days also served purposes unrelated to trade.|also가 상업적 기능에 사회적 기능을 더합니다.",
      "추론|What might a gap in the market calendar suggest?|Merchants needed time to travel./Customers had no money./All goods had been sold./Shops were open every day.|0|the time needed to cross a mountain pass|수요 감소 외에 이동 시간이 원인일 수 있습니다.",
      "문맥 어휘|The word “support” is closest in meaning to|recommend/carry/repair/sustain financially|3|a specialist could reach enough customers to earn a living|고객 수와 수입을 통해 경제적으로 유지한다는 뜻을 파악합니다.",
      "세부 정보|What did residents do in addition to buying goods?|Build new roads/Print calendars/Arrange work/Move shops|2|exchanged news, arranged work, and met relatives|병렬 나열에서 직접 확인됩니다.",
      "글의 목적|Why does the author mention counting goods at stalls?|To describe a tax system/To illustrate the limits of a sales measure/To calculate travel costs/To argue that prices were high|1|Counting only the goods sold at stalls would therefore underestimate the importance|판매량에는 만남과 정보 교환의 가치가 포함되지 않습니다.",
    ],
  ),
  read(
    2,
    "The Price of a Long Migration",
    `Some migratory birds make long flights without stopping to feed. Before departure, they store energy in the form of fat. Fat is particularly useful because a small amount of it contains considerable energy. Carrying extra fuel, however, has a cost. A heavier bird must use more energy to stay in the air, and it may be less able to escape a predator during takeoff.

The ideal amount of fuel therefore depends partly on the route. Where feeding sites are abundant and reliable, a bird may benefit from carrying a relatively light load and stopping frequently. Before crossing a large body of water, the same bird may accumulate substantially more fat. The extra weight is a disadvantage during flight, but running out of fuel far from land presents a much greater risk.

Weather can alter these calculations. A strong wind from behind reduces the time required to cover a given distance. Birds that wait for such conditions may complete a crossing with smaller reserves. Waiting is not always possible, however. If food at the departure site becomes scarce, a bird may lose energy while it waits for favorable winds.`,
    [
      "주제|What is the passage mainly about?|How birds learn new songs/Why all birds avoid water/Factors influencing the fuel birds carry/The origin of bird predators|2|The ideal amount of fuel therefore depends partly on the route.|경로와 날씨에 따라 적절한 에너지 비축량이 달라집니다.",
      "세부 정보|What disadvantage is associated with added fat?|It can make escape more difficult./It prevents birds from storing energy./It damages feathers./It makes food harder to locate.|0|less able to escape a predator during takeoff|무거워지면 이륙할 때 포식자를 피하기 어려울 수 있습니다.",
      "문맥 어휘|The word “accumulate” is closest in meaning to|avoid/measure/break down/build up|3|the same bird may accumulate substantially more fat|바다를 건너기 전 지방을 더 많이 축적합니다.",
      "지시어|What does “such conditions” refer to?|Frequent stops/Wind blowing from behind/Food shortages/A longer route|1|A strong wind from behind reduces the time required|비행 시간을 줄여 주는 뒤쪽 바람입니다.",
      "추론|When could waiting for a helpful wind be costly?|When food is running low/When feeding sites are close/When the route is familiar/When the bird has already arrived|0|a bird may lose energy while it waits for favorable winds|먹이가 부족하다면 기다리는 동안 비축량을 잃습니다.",
    ],
  ),
  read(
    2,
    "Why Some Caves Preserve Pollen",
    `Pollen grains have outer walls that can survive long after the plants that produced them have disappeared. By identifying pollen in layers of sediment, researchers can investigate changes in vegetation. Lakes are common sources of such evidence, but caves can provide useful records in dry regions where lakes are scarce.

Interpreting a cave record requires attention to how pollen entered the cave. Wind may carry grains from widely distributed plants through an open entrance. Insects, in contrast, may bring in pollen from just a few kinds of flowers. Animals that use dry grasses to build nests can introduce large quantities of pollen from a small patch of ground. A sudden increase in grass pollen might therefore indicate a new nest rather than a change in the regional climate.

To assess these possibilities, researchers collect modern samples from the floor near the entrance and from chambers farther inside. They also examine the plants currently growing outside. If samples near the entrance resemble the surrounding vegetation more closely than samples near nests do, researchers have a reason to favor the entrance deposits when reconstructing past landscapes. Even so, they must consider whether the shape of the entrance has changed over time.`,
    [
      "주제|What is the author primarily concerned with?|How caves form in dry environments/Which flowers insects prefer/Why animals abandon nests/How scientists interpret pollen found in caves|3|Interpreting a cave record requires attention to how pollen entered the cave.|핵심은 동굴 꽃가루의 유입 경로와 기록 해석입니다.",
      "세부 정보|Why can caves be useful in dry regions?|Lakes may be uncommon./All pollen is carried by water./Caves contain no animals./Plants grow faster underground.|0|dry regions where lakes are scarce|호수 자료가 부족한 환경에서 동굴이 대안입니다.",
      "추론|What might an increase in grass pollen represent?|A larger lake/A change in nesting activity/A lack of wind/The disappearance of insects|1|a new nest rather than a change in the regional climate|둥지 재료가 국지적으로 꽃가루를 증가시킬 수 있습니다.",
      "문맥 어휘|The word “resemble” is closest in meaning to|replace/cover/be similar to/come before|2|resemble the surrounding vegetation more closely|동굴 시료와 주변 식생의 유사성을 비교합니다.",
      "글의 목적|Why do researchers examine plants outside the cave?|To select seeds for planting/To estimate cave temperature/To date individual nests/To check how well cave samples reflect local vegetation|3|They also examine the plants currently growing outside.|현대의 실제 식생과 대조해 시료의 대표성을 판단합니다.",
    ],
  ),
  read(
    2,
    "Testing a New Bus Route",
    `A transport agency that wants to improve access to a hospital might introduce an express bus. After several months, officials could count the passengers using the new service. A high number might seem to demonstrate success. Yet many of these passengers may have switched from an existing bus that follows a similar route. If the purpose was to attract people who previously drove, the number of express bus passengers alone would be an inadequate measure.

One alternative is to ask riders how they made the journey before the service began. A survey can reveal whether the new bus has replaced car trips. It can also identify people who previously avoided visiting the hospital because the journey was difficult. These passengers represent an improvement in access even though their use of the bus has not reduced car traffic.

A further issue is the timing of the evaluation. People may need several weeks to discover the service and change their routines. On the other hand, an introductory period of free travel may temporarily increase demand. Comparing travel patterns both before and after regular fares take effect can help officials distinguish a lasting change from a short response to a special offer.`,
    [
      "주제|What does the passage explain?|How to design a hospital building/Why a new bus service needs several measures of success/How to calculate the cost of a car/Why fares should always be eliminated|1|the number of express bus passengers alone would be an inadequate measure|탑승 인원뿐 아니라 이전 교통수단, 접근성과 관찰 시점도 중요합니다.",
      "지시어|Who are “these passengers” in the first paragraph?|People riding the new express bus/Hospital employees only/People who always drive/Passengers waiting at a railway station|0|the passengers using the new service|첫 문단이라는 위치 단서에 주의하세요. 신규 노선 이용자들입니다.",
      "문맥 어휘|The word “inadequate” is closest in meaning to|expensive/precise/immediate/insufficient|3|the number of express bus passengers alone would be an inadequate measure|단일 지표만으로 충분하지 않다는 뜻입니다.",
      "추론|Which person illustrates better access without a reduction in driving?|A former driver who now takes the bus/A passenger who switches buses/A person who now makes a previously avoided trip/A driver who continues to drive|2|people who previously avoided visiting the hospital|기존에 방문을 못 했으므로 이용 기회가 늘어도 자동차 이동량은 줄지 않습니다.",
      "세부 정보|What could produce a temporary rise in ridership?|An initial period without fares/Reduced hospital hours/A change in the hospital location/A survey of drivers|0|an introductory period of free travel may temporarily increase demand|한시적인 무료 승차가 수요를 일시적으로 높일 수 있습니다.",
    ],
  ),
  read(
    2,
    "The Acoustics of Small Theaters",
    `A listener in a theater hears sound that travels directly from the stage as well as sound reflected from walls and ceilings. When a reflection reaches the listener shortly after the direct sound, the two may be perceived as a single, stronger sound. Later reflections can be troublesome, especially during spoken performances. A syllable that remains audible for too long may interfere with the next one.

Designers can shorten the duration of reflected sound by adding materials that absorb sound energy. Heavy curtains are often used for this purpose. Covering every surface with absorbent material, however, may make a room feel acoustically lifeless. Musicians sometimes prefer a setting in which notes blend slightly rather than stopping abruptly.

A theater used for both lectures and musical performances must accommodate these different preferences. Some small theaters have movable panels with a hard surface on one side and an absorbent surface on the other. Staff can turn the panels to expose the appropriate side. They may also adjust the room differently for a rehearsal and a public performance, because the audience itself absorbs sound. A setting chosen in an empty room may therefore produce unexpected results once the seats are occupied.`,
    [
      "주제|What is the main purpose of the passage?|To trace the history of theater curtains/To compare ticket prices/To explain how theaters manage sound reflections/To describe how musicians learn notes|2|A theater used for both lectures and musical performances must accommodate these different preferences.|소리의 반사가 공연에 미치는 영향과 조절 방법이 핵심입니다.",
      "세부 정보|Why can late reflections cause problems during a lecture?|They reduce the size of the stage./They may mask the next syllable./They damage the ceiling./They make the speaker talk faster.|1|A syllable that remains audible for too long may interfere with the next one.|이전 소리가 오래 남으면 다음 음절을 방해합니다.",
      "지시어|What does “this purpose” refer to?|Reducing the duration of reflected sound/Increasing the number of seats/Separating performers/Blocking light from the stage|0|shorten the duration of reflected sound|커튼을 쓰는 목적을 앞 문장의 동사구에서 찾습니다.",
      "문맥 어휘|The word “abruptly” is closest in meaning to|quietly/repeatedly/gradually/suddenly|3|notes blend slightly rather than stopping abruptly|소리가 섞이는 현상과 대조되는 갑작스러운 중단입니다.",
      "추론|Why might a room require changes when spectators arrive?|The theater becomes larger./The stage moves forward./People absorb some of the sound./Panels can no longer be moved.|2|the audience itself absorbs sound|관객이 들어오면 흡음량이 달라집니다.",
    ],
  ),
);
