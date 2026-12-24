// Keep the original bank indices stable for saved attempts.
export function studioReading(words, read) {
  return [
    words(
      "The work of a film editor",
      "A film editor can change the meaning of a scene without changing a single frame. When viewers see two images in quick succession, they often assume that the events shown are related. An editor can use this tendency to suggest a connection that never existed during filming. For example, an actor looking off screen may appear to be watching a distant storm, even if the clouds were filmed months later in another country.",
      "관객을 나타내는 복수 명사|이미지의 수를 나타내는 수사|어떤 방식으로 이어지는지 나타내는 전치사|연속이라는 뜻의 명사|빈도를 나타내는 부사|assume의 목적절을 이끄는 접속사|화면에 나타난 사건들|복수 주어 events의 동사|editor 앞 부정관사|가능성을 나타내는 조동사",
    ),
    words(
      "A second life for paper",
      "Recycling paper begins with separating the fibers in used sheets. At the mill, workers mix old paper with warm water until the sheets break apart into individual fibers. Screens then remove pieces of plastic and other unwanted material from the mixture. Because fibers tend to shorten each time they are processed, mills may blend recycled pulp with longer fibers to produce stronger paper.",
      "특정 공장을 가리키는 관사|공장에서 일하는 사람들|재활용할 종이의 상태|혼합 상대를 나타내는 전치사|따뜻한 물|sheets 앞 관사|break apart는 분해되다의 첫 단어|변화 결과를 나타내는 전치사|낱낱의 섬유들|순서를 나타내는 부사",
    ),
    read(
      1,
      "Equipment desk • Weekend loans",
      `From: Media Services
Subject: Your Friday pickup

Your recorder is reserved until 4 p.m. Friday. At that time we release unclaimed units to people on the waiting list. Reply by noon Friday if you need us to hold yours until the desk closes at six. A reply extends the pickup window only. All weekend loans are still due by 10 a.m. Monday, even if your class meets later that day.`,
      [
        "세부 정보|A student can arrive only at five on Friday. What should the student do?|Join the waiting list at four/Request a hold by midday/Return the unit on Friday/Ask the instructor for permission|1|Reply by noon Friday if you need us to hold yours|정오까지 요청하면 오후 6시까지 보관합니다. 4시는 일반 예약이 풀리는 시각입니다.",
        "추론|What remains unchanged when a hold is extended?|The number of units available at four/The student's place on the waiting list/The time the class meets on Friday/The deadline for bringing the recorder back|3|A reply extends the pickup window only.|연장은 수령에만 적용되므로 반납은 여전히 월요일 오전 10시까지입니다.",
      ],
    ),
    read(
      1,
      "Garden volunteers • Group chat",
      `Nia, 8:10 — The soil delivery is running late. Could you start on the signs instead?
Luis, 8:13 — The wooden ones? I left the paint in the locked shed.
Nia, 8:15 — I meant the paper labels for the seed trays. Everything you need is on the greenhouse table.
Luis, 8:16 — Got it. I'll leave the last row blank until Jo confirms which seeds we ordered.`,
      [
        "화자 의도|Why does Luis mention the shed?|He thinks he lacks access to a necessary supply./He wants Nia to store the soil there./He is offering to unlock it for Jo./He has finished painting the signs.|0|I left the paint in the locked shed.|나무 표지판 작업으로 이해해 필요한 페인트를 꺼낼 수 없다고 말합니다.",
        "추론|What information is Luis waiting for?|Where the paper is kept/When the soil will arrive/What to write on some labels/How many trays will fit on the table|2|until Jo confirms which seeds we ordered|주문한 씨앗 종류를 알아야 마지막 줄의 이름표를 완성할 수 있습니다.",
      ],
    ),
    read(
      1,
      "River ferry • Service update",
      `On Saturday, the 9:00 and 9:30 crossings will depart from Pier C while workers inspect Pier A. Starting at 10:00, boats will use Pier A again. The ticket booth at Pier A will remain open throughout the inspection. Allow ten minutes to walk from the booth to Pier C. Mobile tickets are accepted at either pier.`,
      [
        "정보 통합|A traveler with a mobile ticket arrives at 9:20 for the 9:30 boat. Where should the traveler go directly?|The ticket booth/Pier A for boarding/The inspection office/Pier C for boarding|3|the 9:00 and 9:30 crossings will depart from Pier C|9시 30분 배는 C에서 출발하며 모바일 승차권이 있어 매표소에 들를 필요가 없습니다.",
        "문맥 어휘|What does “throughout” indicate about the booth?|It moves with the workers./It stays open for the entire inspection./It opens after the first crossing./It sells tickets for both days.|1|remain open throughout the inspection|throughout은 점검이 진행되는 내내라는 뜻입니다.",
      ],
    ),
    read(
      1,
      "Writing center • Appointment receipt",
      `Your appointment with Rae is confirmed for Wednesday at 2:30. Upload up to three pages by Tuesday evening if you would like written comments before the session. If you miss that deadline, bring a copy and read it with Rae during your appointment. Please cancel online if you cannot attend. Simply removing the event from your personal calendar does not release the time slot.`,
      [
        "추론|What happens if a student finishes a draft on Wednesday morning?|The session moves online./Rae cancels the appointment./The draft can still be discussed at the session./Written comments are guaranteed by 2:30.|2|bring a copy and read it with Rae during your appointment|화요일 마감은 사전 서면 피드백에만 해당합니다.",
        "목적|Why is a personal calendar mentioned?|To distinguish deleting a reminder from canceling a booking/To explain how Rae shares comments/To encourage students to set an alarm/To show where to upload a draft|0|does not release the time slot|개인 일정에서 지워도 센터 예약은 남으므로 온라인 취소가 필요합니다.",
      ],
    ),
    read(
      1,
      "Market hall • Vendor notice",
      `We have received more applications for indoor tables than we can accommodate. Vendors who need electricity will have priority indoors. All remaining indoor spaces will be assigned by lottery on May 8. If you are assigned an outdoor space, we will refund the difference in fees automatically. Please contact us only if you wish to withdraw altogether.`,
      [
        "세부 정보|Which vendors are considered first for indoor tables?|Those who applied earliest/Those whose equipment requires power/Those who paid the outdoor fee/Those returning from last year|1|Vendors who need electricity will have priority indoors.|명시된 우선 조건은 전기 사용 여부입니다. 나머지 자리만 추첨합니다.",
        "추론|What should a vendor do to accept an outdoor space at the lower price?|Enter another lottery/Submit a refund form/Pay a second fee/Wait for the price adjustment|3|refund the difference in fees automatically|차액은 자동 반환됩니다. 신청 자체를 철회할 때만 연락합니다.",
      ],
    ),
    read(
      2,
      "Which flowers bloom first?",
      `A museum collection of pressed plants can serve as a calendar. A specimen bearing open flowers shows that a species was in bloom at a particular place on the date recorded by the collector. By comparing specimens collected decades apart, researchers can ask whether flowering has shifted earlier in the year.

The earliest specimen from each year might seem especially useful. Yet imagine that one collector visited a meadow twice in April while another returned every morning. Even if the flowers opened on exactly the same date in both years, the second collector would be more likely to find the first blossoms. An apparent advance could therefore reflect a change in effort.

One research team addressed this problem by drawing the same number of records at random from each period. It repeated the draw many times to see how strongly the result depended on the particular records selected. This procedure reduced the advantage of periods with large collections. It could not, however, compensate for a shift from collecting in cool mountain valleys to collecting on warmer coastal plains. The team therefore compared records from similar locations separately.`,
      [
        "주제|What is the passage mainly about?|How collectors preserve the color of flowers/Why mountain plants flower less frequently/How collecting practices can affect evidence of flowering dates/Why museums prefer specimens with unopened flowers|2|An apparent advance could therefore reflect a change in effort.|방문 빈도와 채집 지역이 개화 추세를 왜곡할 수 있어 각각 보정합니다.",
        "추론|What can a single flowering specimen establish with the most confidence?|The species was flowering locally on the recorded day./The first flower opened on the collection date./The species bloomed earlier than usual./The entire meadow was in bloom.|0|was in bloom at a particular place on the date recorded|채집 당일 핀 꽃이 있었다는 증거입니다. 최초 개화일인지는 알 수 없습니다.",
        "문단 기능|Why does the author compare two visitors to a meadow?|To recommend collecting every morning/To explain why plants were pressed in April/To show that visiting can disturb plants/To isolate the effect of observation frequency|3|Even if the flowers opened on exactly the same date in both years|실제 개화일을 같게 두고 방문 횟수만 달리한 예입니다.",
        "세부 정보|Why did the team repeat the random draw?|To find new collecting sites/To test whether the choice of records affected the conclusion/To increase the number of available specimens/To determine the age of each plant|1|how strongly the result depended on the particular records selected|표본을 바꿔도 같은 결론이 나오는지 확인합니다.",
        "적용|Which comparison addresses both concerns raised in the passage?|All coastal records against all mountain records/The first record from each year regardless of location/Equal samples from the same valley in two periods/Every recent record against a small older sample|2|compared records from similar locations separately|같은 지역과 같은 표본 수를 함께 맞춰야 두 편향을 줄입니다.",
      ],
    ),
    read(
      2,
      "The value of an empty shelf",
      `A grocery manager must decide how much bread to order before knowing how many customers will arrive. Sales records seem to offer a straightforward guide. If the store sold forty loaves on each of the past five Fridays, why order more than forty this Friday?

The answer depends on what was left at closing time. On a day when bread remained on the shelf, sales may provide a reasonable estimate of demand at the posted price. On a day when the last loaf disappeared at noon, the register tells a less complete story. Customers who wanted bread later may have left without making a purchase. Economists describe observations like these as censored because the quantity available places a ceiling on the quantity observed.

One store began recording the time at which each variety sold out. For several weeks it also increased deliveries on randomly selected Fridays. Loaf sales rose on those days, but total bakery revenue increased only slightly. Some shoppers who bought the extra loaves would otherwise have chosen rolls. Counting bread sales alone thus overstated the benefit to the bakery department as a whole.`,
      [
        "주제|Which statement best captures the argument?|Regular deliveries prevent unsold goods./Sales figures can conceal unmet demand and shifts among products./Customers prefer rolls when bread prices rise./Stores should base orders on average Friday sales.|1|Counting bread sales alone thus overstated the benefit|품절은 수요를 작게 보이게 하고 대체 구매는 부서 전체의 이득을 크게 보이게 합니다.",
        "문맥 어휘|What does “ceiling” mean in the passage?|A storage space/A minimum price/A sales target/An upper limit|3|the quantity available places a ceiling on the quantity observed|관찰 가능한 판매량은 재고보다 많을 수 없으므로 상한을 뜻합니다.",
        "추론|Which Friday gives the weakest evidence that demand was exactly forty loaves?|All forty loaves sold by noon./Forty sold and eight remained./Forty sold and two were discarded at closing./Forty sold from a delivery of sixty.|0|Customers who wanted bread later may have left|정오에 소진되면 이후 구매하려던 사람의 수가 기록되지 않습니다.",
        "실험 설계|Why increase deliveries on selected Fridays?|To train cashiers to record closing times/To measure how long bread stays fresh/To observe purchases when the usual supply constraint is relaxed/To encourage customers to switch to rolls|2|it also increased deliveries on randomly selected Fridays|재고 제한을 완화해 기존에 놓친 구매가 있었는지 관찰합니다.",
        "적용|What would help assess the effect on the entire department?|The average weight of each loaf/The change in combined revenue from bread and rolls/The shelf number of each variety/The number of cash registers in use|1|would otherwise have chosen rolls|빵 사이의 대체 효과를 반영하려면 두 품목의 매출을 함께 비교해야 합니다.",
      ],
    ),

    read(
      2,
      "Learning a route in reverse",
      `Someone who walks from a station to a hotel without difficulty may still get lost on the return trip. One explanation lies in the way a route is learned. A traveler may remember a sequence of actions tied to particular views, such as turning left when a clock tower appears above a row of shops. Approaching from the other direction, the traveler may see only the blank wall behind the shops.

In a virtual town, students followed a marked path through several intersections. Half were asked to describe what they saw as they approached each turn. The rest paused for the same amount of time but looked back along the street they had just traveled. Both groups later followed the original route equally well without the markings. On the return journey, however, students who had looked back made fewer errors.

The result need not imply that these students had formed a detailed mental map. They might simply have acquired a second set of useful views. Asking them to find a shortcut between two familiar streets would help distinguish knowledge of spatial relationships from recognition of a practiced sequence.`,
      [
        "문단 기능|What does the clock tower illustrate?|A cue that may work in only one direction/A landmark that makes a town easy to map/A way to estimate walking distance/A building that students were asked to draw|0|the traveler may see only the blank wall behind the shops|반대편에서는 시계탑이 가려져 같은 단서를 쓰기 어렵습니다.",
        "실험 설계|What did the researchers hold constant across groups?|The direction of each student's gaze/The number of mistakes on the return trip/The time spent at each pause/The descriptions students gave|2|paused for the same amount of time|멈춘 시간은 같게 하고 어디를 보았는지를 달리했습니다.",
        "세부 정보|When did the groups perform similarly?|When describing the tower/When retracing their steps/When taking a shortcut/When traveling forward without markings|3|Both groups later followed the original route equally well without the markings.|표시를 없앤 원래 방향에서는 차이가 없었습니다.",
        "문맥 어휘|What does “acquired” most nearly mean?|Drawn/Gained/Corrected/Discarded|1|acquired a second set of useful views|뒤돌아보며 다른 방향의 시각 정보를 얻었다는 뜻입니다.",
        "추론|Why would finding a shortcut be informative?|It would eliminate the need to remember streets./It would recreate the original markings./It could require connecting places in an unfamiliar order./It could show how fast students read signs.|2|distinguish knowledge of spatial relationships from recognition of a practiced sequence|지름길은 익힌 순서를 재생하는 것 이상으로 장소 사이 관계를 이해해야 찾을 수 있습니다.",
      ],
    ),
    read(
      2,
      "The hidden cost of a shared tool",
      `In a workshop where several craftspeople use the same cutting machine, it seems economical to keep the machine busy all day. Managers sometimes schedule appointments so that one job begins the moment the previous one is expected to end. Such a timetable works well when every task takes precisely as long as predicted.

Real jobs vary. A sheet of wood may need an extra cut, or a blade may require adjustment. If a morning job runs ten minutes late, every later appointment can inherit the delay. A shorter job might erase it, but only if that job occurs after the delay. Ten unused minutes at opening time cannot be saved for an afternoon breakdown.

One workshop tried leaving a brief interval open before each major delivery deadline. Machine use fell slightly, yet more orders were ready for collection on time. The intervals also gave workers a chance to make minor adjustments before problems became serious. The manager did not conclude that longer gaps would always be better. Beyond a certain point, the loss of working time would outweigh the delays avoided.`,
      [
        "주제|What is the central point of the passage?|Shared machines require frequent replacement./Leaving some time unscheduled can improve reliability./Long jobs should always be scheduled first./Delivery dates rarely affect workshop decisions.|1|Machine use fell slightly, yet more orders were ready for collection on time.|사용률은 조금 낮아져도 납기 준수가 개선되는 사례입니다.",
        "문맥 어휘|What does “inherit” mean in this context?|Be affected by something passed along/Be given legal ownership of something/Calculate something in advance/Prevent something from occurring|0|every later appointment can inherit the delay|앞 작업의 지연이 뒤 작업에 그대로 이어집니다.",
        "추론|Why might two jobs of equal and opposite timing errors still cause a delay?|The machine cannot cut two types of wood./The shorter job may require an extra blade./An early finish automatically cancels the next job./The shorter job may come before the longer one.|3|only if that job occurs after the delay|먼저 남은 시간을 나중에 생긴 지연에 쓸 수는 없습니다.",
        "세부 정보|What additional use did workers find for the intervals?|Taking orders from new customers/Measuring the size of each delivery/Making small changes to the equipment/Training customers to operate the machine|2|make minor adjustments before problems became serious|문제가 커지기 전 장비를 미세 조정할 시간이 생겼습니다.",
        "추론|Which finding would support the manager's final concern?|Workers prefer to collect orders in person./Doubling the gaps reduces output without improving punctuality./Blade adjustments take less time than expected./Several morning jobs finish on schedule.|1|the loss of working time would outweigh the delays avoided|여유 시간을 늘려도 납기가 개선되지 않고 생산량만 줄면 비용이 편익을 넘어섭니다.",
      ],
    ),
  ];
}
