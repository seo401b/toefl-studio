export const oralForm = {
  place: "Community radio studio orientation",
  topic: "How people share local news",
  repeat: [
    "Welcome to the recording booth.",
    "Leave your bags on the shelf outside.",
    "These headphones let you hear the other speakers.",
    "Please move the microphone a little closer to your chair.",
    "When the red light comes on, wait for my signal.",
    "If you lose your place, pause briefly and start the sentence again.",
    "Before you leave, check that your name is spelled correctly on the list of guests.",
  ],
  interview: [
    "Thanks for taking part in our study of local news. Think of something you recently learned about your neighborhood or campus. How did you hear about it?",
    "Suppose two people give you different information about an event you plan to attend. What would you do to decide which information to trust?",
    "Some people prefer a short daily news summary. Others prefer a longer report once a week. Which would fit your routine better, and why?",
    "A town can fund either a local reporter or a website where residents post their own updates. Which investment would serve the community better? Explain your reasoning.",
  ],
};
export const sentenceForm = [
  [
    "Is the late train still running?",
    "I wonder",
    "whether|the last train|has|been|canceled",
    ".",
    "has it",
    "whether 뒤 간접의문문은 주어가 먼저입니다. 운행이 취소된 것이므로 현재완료 수동태를 씁니다.",
  ],
  [
    "Why didn't you take the earlier bus?",
    "By the time",
    "we reached|the stop,|it had|already left",
    ".",
    "it has",
    "버스가 떠난 시점이 정류장에 도착한 과거보다 앞서므로 had left를 씁니다.",
  ],
  [
    "Can everyone use the editing suite?",
    "Only students",
    "who have|completed|the training|can book|a session",
    ".",
    "which have",
    "students를 수식하는 관계절은 who로 시작합니다. 주절의 동사는 can book입니다.",
  ],
  [
    "What did the reviewers suggest?",
    "They recommended",
    "that|the introduction|be|shortened|by half",
    ".",
    "is being",
    "권고의 내용을 나타내는 that절에서 동사원형을 씁니다. 글이 줄어드는 대상이므로 be shortened입니다.",
  ],
  [
    "Was the room large enough?",
    "There were",
    "far fewer|seats|than|we had|expected",
    ".",
    "much less",
    "셀 수 있는 seats 앞에는 fewer를 쓰고 예상과 비교하는 than절이 뒤따릅니다.",
  ],
  [
    "How did you find the missing invoice?",
    "It was",
    "in the folder|that|you asked me|to look|through",
    ".",
    "looking",
    "ask someone to do 구조입니다. look through의 목적어인 folder가 관계절 앞으로 이동했습니다.",
  ],
  [
    "Why are you bringing a printed copy?",
    "The organizer",
    "asked us|not to|rely on|the wireless|connection",
    ".",
    "do not",
    "ask 뒤 목적어 us를 놓고 부정형 to부정사 not to rely on을 연결합니다.",
  ],
  [
    "Did anyone tell the visitors about the delay?",
    "The visitors",
    "should|have been|notified|of the delay",
    ".",
    "have being",
    "과거에 했어야 하는 조치는 should have 뒤에 과거분사를 씁니다. 통보받는 입장이라 been notified입니다.",
  ],
  [
    "Can I take this dictionary home?",
    "Reference books",
    "must remain|in the library|unless|a librarian|gives permission",
    ".",
    "will give",
    "unless가 이끄는 미래 조건절에는 현재형 gives를 씁니다.",
  ],
  [
    "How did the workshop help you?",
    "It taught me",
    "how to|turn|a rough|outline into|a convincing proposal",
    ".",
    "turning",
    "방법을 나타내는 how to 뒤에는 동사원형이 옵니다. turn A into B는 A를 B로 바꾸다입니다.",
  ],
];
export const writingForm = [
  {
    id: "studio-market-email",
    type: "email",
    title: "An alternative to a live demonstration",
    recipient: "Mina Patel, Community Fair Coordinator",
    subject: "Repair Café demonstration at Saturday’s fair",
    prompt:
      "You are coordinating a student repair café at a community fair on Saturday. The program advertises a live demonstration of how to repair a desk lamp. You have just learned that your outdoor table will have no access to electricity. The printed programs have already been distributed. Write an email to the fair coordinator, Mina Patel.",
    points: [
      "Explain how the lack of power affects the advertised activity.",
      "Describe an alternative that would still involve visitors.",
      "Ask the coordinator for specific help in communicating the change.",
    ],
    sample:
      "Dear Ms. Patel,\n\nI just learned that our outdoor table will have no power supply. We can still show visitors the parts of a desk lamp, but we won’t be able to switch it on to demonstrate that the repair worked. I’m concerned that people who saw the printed program will expect a live test.\n\nCould we turn the session into a diagnosis game? Visitors could examine three unplugged lamps, match each one to a description of a fault, and then watch a short video of the repaired lamps on my tablet.\n\nWould you be able to post a notice at the entrance directing visitors to the revised activity? I can send you the wording this afternoon.\n\nBest regards,\nJamie Chen",
  },
  {
    id: "studio-archive-discussion",
    type: "discussion",
    title: "Who decides what a city remembers?",
    prompt:
      "Professor Ellis • Our city library can digitize only a small fraction of its historical collection this year. Digitizing an item protects its contents and makes it available online. Should the library prioritize materials that people request most often or materials that are at greatest risk of being lost? Contribute a new reason or example to the discussion and support your position.",
    points: [
      "Maya • I would start with the most requested materials. Those are the ones teachers and students already use, and online access would save them repeated trips to the library.",
      "Jon • I would put fragile items first. If an old recording becomes impossible to play, no amount of future interest will bring the voices back.",
    ],
    sample:
      "I agree with Jon that the library should give priority to endangered material, partly because the request list may be a poor measure of public interest. People can only ask for items they know exist. For example, a teacher planning a lesson about a neighborhood might request a familiar newspaper every year without knowing that the library also holds interviews with families who lived there. Once those recordings are available online, the teacher could ask students to compare the newspaper’s account with residents’ memories. Maya is right that the library should consider classroom needs. I would invite teachers to help choose among equally fragile items and write short descriptions for the digital catalog. That would help the library preserve unique sources while making them easier to discover.",
  },
];
