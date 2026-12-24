// Numeric track IDs reuse the bundled MP3s and their line timings.
// Question IDs live in a separate namespace so earlier answers remain valid.
export const studioListening = [];
function question(track, line, key, prompt, choices, why) {
  studioListening.push([track, prompt, choices.split("|"), key, why, line]);
}
function response(track, key, choices, why) {
  question(track, 0, key, "Choose the best response.", choices, why);
}
response(
  0,
  2,
  "I borrowed them last week.|The due date is on the cover.|Not at all. Is the return slot open?|The class has moved upstairs.",
  "Would you mind에 Not at all로 수락한 뒤 반납함을 확인합니다.",
);
response(
  1,
  0,
  "They're still deciding whether to give us another week.|The course lasts a whole semester.|I filled out the longer form.|The office is at the end of the hall.",
  "연장 여부가 아직 결정되지 않았다는 답입니다. 수업 기간과 등록 마감일을 구별하세요.",
);
response(
  2,
  3,
  "She studies electronic devices.|The report is about the new policy.|The printer is on the second floor.|She did, but only for the first draft.",
  "앞의 말을 확인한 뒤 초안에만 해당한다는 조건을 붙입니다.",
);
response(
  3,
  1,
  "Just outside the main doors.|Twice an hour during the week.|It takes about ten minutes to get there.|The last stop is the stadium.",
  "How often은 빈도를 묻습니다. 이동 시간이나 정류장 위치가 아닙니다.",
);
response(
  4,
  1,
  "Six people signed up.|That leaves us half an hour before the hall closes.|The ticket was six dollars.|We met at the rehearsal yesterday.",
  "6시부터 참석할 수 있다는 제약에 남은 연습 시간으로 반응합니다.",
);
response(
  5,
  3,
  "The posters arrived yesterday.|Both charts use the same data source.|I printed two copies of each.|Use the one with larger labels so people can read it.",
  "어느 것을 고를지 묻는 말에 선택 기준과 구체적인 결정을 함께 제시합니다.",
);
response(
  6,
  0,
  "Let's do it now while there are still rooms left.|Lunch is included in the price.|The reserve books are downstairs.|My class meets in that room.",
  "Why don't we는 제안입니다. 지금 예약하자는 말이 자연스럽게 이어집니다.",
);
response(
  7,
  2,
  "I used mine to enter the gym.|It expires in September.|Try the office across from admissions.|The photograph has to be recent.",
  "Where와 replaced를 함께 듣고 재발급을 받을 장소를 고릅니다.",
);
response(
  8,
  3,
  "The reception starts at seven.|We invited the entire department.|They went out by email.|That was my job. Did someone get left out?",
  "supposed to는 맡은 책임을 묻습니다. 발송 수단만으로는 누가 맡았는지 알 수 없습니다.",
);
response(
  9,
  1,
  "The exhibit is on the second floor.|Normally it is, but today's a special opening.|I bought the poster at the gift shop.|It takes an hour to see everything.",
  "기존 예상이 맞다고 인정하면서 오늘만 다른 이유를 설명합니다.",
);
response(
  10,
  0,
  "It does, but only at the staffed register.|I took my lunch outside.|The meal costs less with a student ID.|The cash machine is out of paper.",
  "does가 takes cash를 대신합니다. 직원이 있는 계산대라는 조건을 덧붙입니다.",
);
response(
  11,
  2,
  "The workshop meets on Fridays.|I paid my tuition online.|It is for students in our department.|The instructor will bring the tools.",
  "It is는 비용이 포함된다는 뜻이고 for students가 적용 범위를 한정합니다.",
);
response(
  12,
  3,
  "The order arrived in two boxes.|The meeting was on the top floor.|I printed the repair schedule last week.|I'll call maintenance and see when they can fix it.",
  "out of order는 고장 난 상태입니다. 유지보수 담당자에게 연락하는 대응이 맞습니다.",
);
response(
  13,
  0,
  "You go ahead. I need to connect my laptop.|Your slides look fine to me.|I presented the same topic last year.|The first chapter is quite short.",
  "You go ahead로 상대방에게 먼저 발표하라고 합니다.",
);
response(
  14,
  1,
  "Near the west entrance.|As soon as the paving is finished.|There should be space for twenty bikes.|I locked mine to the railing.",
  "as soon as로 설치 시점을 공사 완료와 연결합니다.",
);
const q = question;
q(
  15,
  1,
  1,
  "What did the help desk suggest about the printer?",
  "It needs a new map file.|It may not be usable soon.|It has been moved to the library.|It is reserved for another group.",
  "수리에 몇 시간이 걸릴 수 있어 바로 쓰기 어렵습니다.",
);
q(
  15,
  4,
  3,
  "What precaution does the person suggesting the link offer to take?",
  "Call the driver again|Test the signal at the lake|Charge the students' phones|Carry a printed backup",
  "링크를 제안한 사람이 비상용 종이 지도도 가져오겠다고 합니다.",
);
q(
  15,
  6,
  0,
  "Which part of the original meeting arrangement still applies?",
  "The nine o'clock start|The library location|The plan to meet indoors|The stop at the help desk",
  "The time is the same은 앞서 말한 9시를 가리킵니다.",
);
q(
  16,
  0,
  2,
  "Why is the student requesting a change?",
  "A course was canceled.|An instructor is traveling.|A work schedule overlaps with class.|A laboratory has moved.",
  "오후 실습과 새 직장의 근무 시간이 겹칩니다. 교수의 출장은 승인 방식과 관련됩니다.",
);
q(
  16,
  5,
  0,
  "Who should send the confirmation directly to the staff member?",
  "The student's instructor|The student's employer|The departing student|The conference organizer",
  "ask her에서 her는 학회에 간 담당 교수입니다.",
);
q(
  16,
  5,
  2,
  "What should the student do while waiting for a decision?",
  "Attend the evening lab immediately|Skip the next session|Continue going to the afternoon lab|Visit the morning lab each day",
  "current section은 처음에 말한 오후 실습입니다. 자리를 보류한 것이 변경 승인은 아닙니다.",
);
q(
  17,
  2,
  3,
  "What change in organization does the listener propose?",
  "Put the images in reverse order.|Replace the photos with a timeline.|Combine all the text into one opening paragraph.|Distribute the explanation among the images.",
  "긴 서론 대신 각 사진 아래에 설명을 나눠 적자는 제안입니다.",
);
q(
  17,
  4,
  1,
  "What do the photographs document?",
  "The production of a journal|Changes in a neighborhood|The opening of a bookstore|An editor's daily routine",
  "사진 자체가 지역의 변화를 보여준다는 말이 제안을 뒷받침합니다.",
);
q(
  17,
  6,
  2,
  "Why does the listener mention a bookstore?",
  "To offer a place to display the photos|To suggest a source of reference books|To explain a limit on time available to help|To identify a possible publisher",
  "오후 근무가 있어 점심 전까지 보내 달라는 조건을 설명합니다.",
);
q(
  18,
  1,
  0,
  "What possibility does the staff member consider first?",
  "Only the camera screen is faulty.|The computer has damaged the files.|The memory card is missing.|The student has used the wrong charger.",
  "처음에는 화면 자체의 문제일 수 있다고 봅니다. 컴퓨터 확인 후 이 가설은 약해집니다.",
);
q(
  18,
  2,
  3,
  "Why would a lengthy repair be inconvenient?",
  "A class assignment is due today.|The staff member is leaving on Monday.|A computer is being replaced.|The borrower needs equipment for an upcoming event.",
  "이번 주말 결혼식에서 쓸 카메라가 필요합니다.",
);
q(
  18,
  5,
  1,
  "What must be brought back on Monday?",
  "Two memory cards|Two charging devices|A repair receipt|A printed photograph",
  "마지막 당부인 both chargers에 주목하세요. 메모리 카드는 공용입니다.",
);
q(
  19,
  2,
  2,
  "Who may use the loading area at 8:30 in the morning?",
  "Visitors with tickets|All delivery drivers|Employees entering the building|Visitors meeting a contractor",
  "직원에게만 오전 9시 전 출입을 허용합니다.",
);
q(
  19,
  3,
  0,
  "What should someone expecting a delivery do today?",
  "Contact reception to change the time|Collect the shipment at the east doors|Ask the painters to accept it|Wait until the work is finished",
  "배송 예약자는 오늘 프런트에 전화해 시간을 조정해야 합니다.",
);
q(
  20,
  4,
  3,
  "Why are audience members asked to leave an item at home?",
  "It would block the lawn entrance.|It could get wet during the concert.|It would make tickets more expensive.|It might harm the indoor surface.",
  "외부 가구가 체육관 바닥을 손상할 수 있어 접이식 의자를 제한합니다.",
);
q(
  20,
  2,
  1,
  "Which two details are explicitly unchanged?",
  "The venue and the weather forecast|The ticket price and door opening time|The volunteer shift and seating plan|The concert date and outdoor location",
  "가격은 original price, 입장은 at seven as planned라고 합니다.",
);
q(
  21,
  0,
  1,
  "Which information belongs on each sample?",
  "The course name and shelf number|A group identifier and the date|The instructor's name and the temperature|A building number and class time",
  "group number와 today's date가 모두 필요합니다.",
);
q(
  21,
  4,
  2,
  "Why is the chemistry department mentioned?",
  "It supplied the labels.|It will repair the refrigerator.|It has an alternative place to freeze samples.|It is borrowing the upper shelves.",
  "실험실 냉동고 수리 중이라 냉동이 필요한 시료를 화학과로 옮깁니다.",
);
q(
  22,
  0,
  0,
  "What can students do beginning Tuesday?",
  "Collect a previously ordered gown|Submit an online request for a fitting|Reserve a room for graduation|Return all borrowed clothing",
  "온라인으로 이미 주문한 가운을 화요일부터 찾아갈 수 있습니다.",
);
q(
  22,
  3,
  3,
  "What is available beside the distribution desk?",
  "A place to take an ID photo|A station for online orders|A list of authorized friends|A space for checking how a gown fits",
  "pickup counter 옆 fitting room에서 입어 볼 수 있습니다.",
);
q(
  23,
  2,
  2,
  "What motivates the animal's original behavior?",
  "Finding better soil|Avoiding other birds|Securing food for a later season|Creating shade for a nest",
  "동물의 목적은 겨울 준비이며 숲의 확장은 부수적 결과입니다.",
);
q(
  23,
  6,
  0,
  "Why does the lecturer mention a rock?",
  "To give an example of an unsuitable site|To identify a place birds revisit frequently|To describe a way to mark seeds|To show what protects young roots",
  "잊힌 씨앗이라도 발아에 부적합한 장소에 놓일 수 있습니다.",
);
q(
  23,
  8,
  3,
  "What is likely in a year with very few nuts?",
  "Birds stop storing food.|Seedlings grow faster in the shade.|Birds bury seeds only near rocks.|A high proportion of stored nuts is retrieved.",
  "nearly all은 저장한 것 중 회수한 비율이 높다는 뜻입니다.",
);
q(
  23,
  11,
  1,
  "What difficulty does the tracking method help researchers avoid?",
  "Distinguishing nuts from rocks|Keeping a bird in sight throughout its movements|Measuring light under the parent tree|Estimating the length of winter",
  "개별 새를 계속 따라가야 하는 부담을 줄입니다.",
);
q(
  24,
  2,
  3,
  "What assumption does the lecturer challenge at the beginning?",
  "Traffic is heavier at night.|Residents prefer wide streets.|Noise meters are difficult to operate.|A narrow line of trees necessarily lowers recorded noise.",
  "얇은 가로수 줄이 측정 소음을 반드시 줄인다는 가정을 반박합니다.",
);
q(
  24,
  5,
  1,
  "How could a solid screen have an effect similar to one discussed for trees?",
  "By attracting more traffic|By making the noise source less noticeable|By recording changes in volume|By imitating the sound of leaves",
  "소리의 원인이 보이지 않으면 덜 의식할 수 있습니다.",
);
q(
  24,
  8,
  0,
  "What does the speaker mean by saying that sounds can “mask” traffic?",
  "They can make vehicle noise harder to notice.|They can make cars move more slowly.|They can reveal where cars are located.|They can eliminate sound energy from engines.",
  "mask는 다른 소리가 차 소리를 부분적으로 가린다는 뜻입니다.",
);
q(
  24,
  10,
  2,
  "Which observation would be consistent with the fountain example?",
  "A meter stops working near water.|People leave when water starts flowing.|Visitors feel calmer despite a higher sound reading.|Visitors hear less because the square is empty.",
  "소리 에너지가 늘어도 더 평온하게 느낄 수 있다는 역설입니다.",
);
q(
  25,
  1,
  1,
  "What shift in archaeological interest does the opening illustrate?",
  "From villages to cities|From exceptional objects to ordinary remains|From trade to religious ceremonies|From excavations to written histories",
  "화려한 유물과 깨진 생활 도기를 대비합니다.",
);
q(
  25,
  7,
  3,
  "Why might researchers collect material along riverbanks?",
  "To date a flood|To estimate the village population|To locate a transportation route|To obtain local material for comparison",
  "강가 표본은 파편의 원료 산지를 비교할 기준이 됩니다.",
);
q(
  25,
  9,
  0,
  "What uncertainty can remain after the clay source is identified?",
  "Where the vessel was actually made|Whether the object contains clay|How many minerals exist in the region|Whether pots were used in the village",
  "원료만 운반했을 수도 있으므로 원료 산지와 제작지를 구분해야 합니다.",
);
q(
  25,
  10,
  2,
  "Which discovery would best support the idea that imported clay was shaped locally?",
  "Similar decorative patterns in distant villages|More clay beside a distant river|Defective vessels beside a firing oven in the village|A finished pot in a merchant's home",
  "마을 가마 옆의 소성 실패품은 현지 제작 과정에서 남은 직접적인 단서입니다.",
);
