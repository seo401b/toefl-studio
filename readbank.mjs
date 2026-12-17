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
