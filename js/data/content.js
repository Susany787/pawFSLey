import { img } from "./assets.js";

const s = (id, en, tl, emoji, exEn, exTl, video = null) => ({
  id,
  word: { en, tl },
  emoji,
  example: { en: exEn, tl: exTl },
  ...(video ? { video } : {}),
});

const alphabetLetters = [
  "A", "B", "C", "D", "E",
  "F", "G", "H", "I", "J",
  "K", "L", "M", "N", "Ñ", "NG", "O",
  "P", "Q", "R", "S", "T",
  "U", "V", "W", "X", "Y", "Z",
];

const alphabetSigns = alphabetLetters.map((letter, index) => {
  const number = String(index + 1).padStart(2, "0");

  return s(
    `letter-${letter.toLowerCase()}`,
    `Letter ${letter}`,
    `Titik ${letter}`,
    letter,
    `Practice fingerspelling the letter ${letter}.`,
    `Sanayin ang pagsenyas ng titik ${letter}.`,
    `./assets/videos/Level_01_Bahay/Educational_Video_1.2/L01_V02_${number}_${letter}.mp4`,
  );
});

const alphabetGroups = [
  { label: "A–E", start: 0, end: 4 },
  { label: "F–J", start: 5, end: 9 },
  { label: "K–O", start: 10, end: 16 },
  { label: "P–T", start: 17, end: 21 },
  { label: "U–Z", start: 22, end: 27 },
];

const comicStory = (levelId, pages) => {
  const folder = `./assets/comics/level-${String(levelId).padStart(2, "0")}`;

  return pages.map((page) => ({
    image: `${folder}/girl/${page}.png`,
    images: {
      girl: `${folder}/girl/${page}.png`,
      boy: `${folder}/boy/${page}.png`,
    },
    hasEmbeddedText: true,
    pov: { en: "", tl: "" },
    text: { en: "", tl: "" },
  }));
};

const schoolVideo = (group, filename) => `./assets/videos/Level_02_Paaralan/Educational_Video_2.${group}/${filename}.mp4`;

const schoolGreetings = [
  s("hi", "Hi", "Hi", "👋", "Hi, Leo!", "Hi, Leo!", schoolVideo(1, "L02_V01_01_HI")),
  s("hello", "Hello", "Hello", "👋", "Hello, Teacher Ana!", "Hello, Teacher Ana!", schoolVideo(1, "L02_V01_02_HELLO")),
  s("hi-hello", "Hi / Hello", "Hi / Hello", "🙋", "Hello, my friend!", "Hello, kaibigan!", schoolVideo(1, "L02_V01_03_HI_HELLO")),
  s("hi-all", "Hi all", "Kumusta sa lahat", "👋", "Hi, everyone!", "Kumusta sa lahat!", schoolVideo(1, "L02_V01_04_HI_ALL")),
  s("good-morning", "Good morning", "Magandang umaga", "🌅", "Good morning, Teacher!", "Magandang umaga, Guro!", schoolVideo(1, "L02_V01_05_GOOD_MORNING")),
  s("good-afternoon", "Good afternoon", "Magandang hapon", "☀️", "Good afternoon!", "Magandang hapon!", schoolVideo(1, "L02_V01_06_GOOD_AFTERNOON")),
  s("good-evening", "Good evening", "Magandang gabi", "🌆", "Good evening!", "Magandang gabi!", schoolVideo(1, "L02_V01_07_GOOD_EVENING")),
  s("good-night", "Good night", "Magandang gabi", "🌙", "Good night, Mama!", "Magandang gabi, Mama!", schoolVideo(1, "L02_V01_08_GOOD_NIGHT")),
  s("good-midnight", "Good midnight", "Magandang hatinggabi", "🕛", "Good midnight!", "Magandang hatinggabi!", schoolVideo(1, "L02_V01_09_GOOD_MIDNIGHT")),
  {
    ...s("how-are-you", "How are you?", "Kumusta ka?", "🤗", "How are you today?", "Kumusta ka ngayon?", schoolVideo(1, "L02_V01_10_HOW_ARE_YOU_1")),
    videos: [
      schoolVideo(1, "L02_V01_10_HOW_ARE_YOU_1"),
      schoolVideo(1, "L02_V01_10_HOW_ARE_YOU_2"),
    ],
  },
  s("fine", "Fine", "Mabuti", "😊", "I am fine!", "Mabuti naman ako!", schoolVideo(1, "L02_V01_11_FINE")),
  s("not-fine", "Not fine", "Hindi mabuti", "😟", "I am not fine.", "Hindi mabuti ang pakiramdam ko.", schoolVideo(1, "L02_V01_12_NOT_FINE")),
  s("ok", "OK", "Ayos", "👌", "I am OK!", "Ayos lang ako!", schoolVideo(1, "L02_V01_13_OK")),
  s("not-ok", "Not OK", "Hindi ayos", "😕", "I am not OK.", "Hindi ako ayos.", schoolVideo(1, "L02_V01_14_NOT_OK")),
  s("what-is-your-name", "What is your name?", "Ano ang pangalan mo?", "❓", "What is your name?", "Ano ang pangalan mo?", schoolVideo(1, "L02_V01_15_WHAT_IS_YOUR_NAME")),
  s("my-name-is", "My name is", "Ang pangalan ko ay", "🙂", "My name is {name}.", "Ang pangalan ko ay {name}.", schoolVideo(1, "L02_V01_16_MY_NAME_IS")),
];

const schoolPolite = [
  s("excuse-me", "Excuse me", "Excuse me", "🙋", "Excuse me, Teacher!", "Excuse me po, Guro!", schoolVideo(2, "L02_V02_01_EXCUSE_ME")),
  s("thank-you", "Thank you", "Salamat", "🙏", "Thank you for helping me!", "Salamat sa pagtulong sa akin!", schoolVideo(2, "L02_V02_02_SALAMAT")),
  s("where", "Where?", "Saan?", "📍", "Where is Parsley?", "Nasaan si Parsley?", schoolVideo(2, "L02_V02_03_SAAN")),
  s("teacher", "Teacher", "Guro", "👩‍🏫", "Thank you, Teacher!", "Salamat po, Guro!", schoolVideo(2, "L02_V02_04_GURO")),
];

const schoolResponses = [
  s("yes", "Yes", "Oo", "👍", "Yes, I understand!", "Oo, naiintindihan ko!", schoolVideo(3, "L02_V03_01_OO")),
  s("no", "No", "Hindi", "👎", "No, I haven't seen Parsley.", "Hindi ko pa nakita si Parsley.", schoolVideo(3, "L02_V03_02_HINDI")),
  s("take-care", "Take care", "Ingat", "💛", "Take care, {neighbor}!", "Ingat, {neighbor}!", schoolVideo(3, "L02_V03_03_INGAT")),
  s("yes-polite", "Yes (polite)", "Opo", "😊", "Yes, Teacher!", "Opo, Guro!", schoolVideo(3, "L02_V03_04_OPO")),
];

const schoolGreetingGroups = [
  { label: "Greetings", start: 0, end: 3 },
  { label: "Time Greetings", start: 4, end: 8 },
  { label: "Responses", start: 9, end: 13 },
  { label: "Introductions", start: 14, end: 15 },
];

export const LEVELS = [
  {
    id: 1,
    day: 1,
    place: { en: "Home", tl: "Bahay" },
    topic: { en: "Dog and the FSL Alphabet", tl: "Aso at Alpabetong FSL",},
    description: {
      en: "Meet your new neighbor's family, learn the sign for dog, and discover how to fingerspell Parsley's name using the FSL alphabet!",
      tl: "Kilalanin ang pamilya ng bago mong kapitbahay, alamin ang senyas para sa aso, at baybayin ang pangalan ni Parsley gamit ang alpabetong FSL!",
    },
    spine: "border-brand",
    cover: img.covers[0],
    scene: img.scenes[0],
    signs: [
      s("dog", "Dog", "Aso", "🐶", "Have you seen my dog?", "Nakita mo ba ang aso ko?", "./assets/videos/Level_01_Bahay/Educational_Video_1.1/L01_V01_01_ASO.mp4"),
      ...alphabetSigns,
    ],
    conversation: null,
    libraryGroups: [
      { label: "DOG", start: 0, end: 0 },
      ...alphabetGroups.map((group) => ({
        label: group.label,
        start: group.start + 1,
        end: group.end + 1,
      })),
    ],
    quizGroups: [
      {
        kind: "name-the-sign",
        signIds: ["dog"],
      },
      {
        kind: "sign-selection",
        signIds: alphabetSigns.slice(0, 5).map((sign) => sign.id),
      },
      {
        kind: "name-the-sign",
        signIds: alphabetSigns.slice(5, 10).map((sign) => sign.id),
      },
      {
        kind: "match-pairs",
        signIds: alphabetSigns.slice(10, 17).map((sign) => sign.id),
      },
      {
        kind: "sign-selection",
        signIds: alphabetSigns.slice(17, 22).map((sign) => sign.id),
      },
      {
        kind: "name-the-sign",
        signIds: alphabetSigns.slice(22, 28).map((sign) => sign.id),
      },
    ],
    flow: [
      {
        type: "story",
        slides: comicStory(1, ["p1-1", "p1-2", "p2-1"]),
      },
      {
        type: "lesson",
        signIds: ["dog"],
      },
      {
        type: "story",
        slides: comicStory(1, ["p2-2", "p3-1", "p3-2"]),
      },
      {
        type: "lesson",
        signIds: alphabetSigns.map((sign) => sign.id),
        groups: alphabetGroups,
      },
      {
        type: "story",
        slides: comicStory(1, ["p4-1", "p4-2"]),
      },
      {
        type: "quiz",
      },
      {
        type: "done",
      },
    ],
    story: [
      {
        image: img.storyArrival,
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "Christmas break has started, and your family just moved to a new neighborhood. Boxes everywhere!",
          tl: "Nagsimula na ang bakasyon sa Pasko, at lumipat ang pamilya mo sa bagong komunidad. Kahon kahit saan!",
        },
      },
      {
        image: img.storyMeetNeighbor,
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "Oh no — Parsley slipped out of the gate! Your neighbor {neighbor} runs over to help.",
          tl: "Naku — nakalabas si Parsley sa gate! Tumakbo ang kapitbahay mong si {neighbor} para tumulong.",
        },
      },
      {
        image: img.scenes[0],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"My cousin is Deaf, so I know some FSL! Let's learn a few signs first, then ask my classmates at school.\"",
          tl: "\"Bingi ang pinsan ko kaya marunong ako ng kaunting FSL! Matuto muna tayo ng ilang senyas, tapos magtanong tayo sa paaralan.\"",
        },
      },
    ],
    clue: null,
  },
  {
    id: 2,
    day: 1,
    place: { en: "School", tl: "Paaralan" },
    topic: { en: "Greetings and Polite Questions", tl: "Pagbati at Magalang na Pagtatanong" },
    description: {
      en: "Meet Teacher Ana, learn greetings, introduce yourself, and ask polite questions to help find Parsley!",
      tl: "Kilalanin si Teacher Ana, matutong bumati, magpakilala, at magtanong nang magalang upang mahanap si Parsley!",
    },
    spine: "border-teal",
    cover: img.covers[1],
    scene: img.scenes[1],
    signs: [
      ...schoolGreetings,
      ...schoolPolite,
      ...schoolResponses,
    ],
    conversation: {
      signIds: ["hello", "good-morning", "how-are-you"],
      meaning: { en: "Hello! Good morning! How are you?", tl: "Hello! Magandang umaga! Kumusta ka?" },
    },
    libraryGroups: [
      ...schoolGreetingGroups,
      { label: "Polite Questions", start: 16, end: 19 },
      { label: "Yes, No & Ingat", start: 20, end: 23 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: schoolGreetings.slice(0, 4).map((sign) => sign.id) },
      { kind: "sign-selection", signIds: schoolGreetings.slice(4, 9).map((sign) => sign.id) },
      { kind: "match-pairs", signIds: schoolGreetings.slice(9, 14).map((sign) => sign.id) },
      { kind: "name-the-sign", signIds: schoolGreetings.slice(14, 16).map((sign) => sign.id) },
      { kind: "match-pairs", signIds: schoolPolite.map((sign) => sign.id) },
      { kind: "sign-selection", signIds: ["yes", "no"] },
      { kind: "name-the-sign", signIds: ["take-care", "yes-polite"] },
      { kind: "build-conversation", signIds: ["hello", "good-morning", "how-are-you"] },
    ],
    flow: [
      { type: "story", slides: comicStory(2, ["p1-1", "p1-2"]) },
      { type: "lesson", signIds: schoolGreetings.map((sign) => sign.id), groups: schoolGreetingGroups },
      { type: "story", slides: comicStory(2, ["p2-1"]) },
      { type: "lesson", signIds: schoolPolite.map((sign) => sign.id) },
      { type: "story", slides: comicStory(2, ["p2-2"]) },
      { type: "lesson", signIds: schoolResponses.map((sign) => sign.id) },
      { type: "quiz" },
      { type: "clue" },
      { type: "done" },
    ],
    story: [
      {
        image: img.scenes[1],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "The school is decorated for Christmas. A girl named Ana waves at {neighbor}.",
          tl: "Puno ng dekorasyong pamasko ang paaralan. Kumaway kay {neighbor} ang batang si Ana.",
        },
      },
      {
        image: img.scenes[1],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"Ana is Deaf and uses FSL. Let's greet her properly so we can ask about Parsley!\"",
          tl: "\"Bingi si Ana at gumagamit ng FSL. Batiin natin siya nang maayos para matanong natin si Parsley!\"",
        },
      },
    ],
    clue: {
      video: "./assets/clues/level-02.mp4",
      helper: { en: "Clue from Teacher Ana", tl: "Clue mula kay Teacher Ana" },
      signed: {
        en: "Teacher Ana heard a dog barking somewhere behind the school. Look at her clue!",
        tl: "May narinig na tahol ng aso si Teacher Ana sa likod ng paaralan. Tingnan ang kanyang clue!",
      },
      hint: {
        en: "It's just behind the school. Children play there during recess.",
        tl: "Sa likod lang ng paaralan. Doon naglalaro ang mga bata tuwing recess.",
      },
      options: [3, 5, 8],
      answer: 3,
    },
  },
  {
    id: 3,
    day: 1,
    place: { en: "Playground", tl: "Palaruan" },
    topic: { en: "Feelings and Emotions", tl: "Damdamin at Emosyon" },
    description: {
      en: "Kids feel all kinds of things at the playground. Learn to sign how you feel!",
      tl: "Iba-iba ang nararamdaman ng mga bata sa palaruan. Alamin ang senyas ng damdamin!",
    },
    spine: "border-orange",
    cover: img.covers[2],
    scene: img.scenes[2],
    signs: [
      s("happy", "Happy", "Masaya", "😄", "I am happy to see you!", "Masaya akong makita ka!"),
      s("sad", "Sad", "Malungkot", "😢", "Ben is sad. He lost his ball.", "Malungkot si Ben. Nawala ang bola niya."),
      s("angry", "Angry", "Galit", "😠", "It's okay to feel angry sometimes.", "Okay lang magalit paminsan-minsan."),
      s("scared", "Scared", "Takot", "😨", "Parsley might be scared.", "Baka takot si Parsley."),
      s("tired", "Tired", "Pagod", "🥱", "I'm tired after running.", "Pagod ako pagkatapos tumakbo."),
    ],
    conversation: {
      signIds: ["sad", "scared", "happy"],
      meaning: { en: "I was sad and scared — now I'm happy!", tl: "Malungkot at takot ako kanina — masaya na ako ngayon!" },
    },
    story: [
      {
        image: img.scenes[2],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "At the playground, a boy named Ben is crying. He doesn't use spoken words — he points to pictures on his board.",
          tl: "Sa palaruan, umiiyak ang batang si Ben. Hindi siya nagsasalita — tinuturo niya ang mga larawan sa kanyang board.",
        },
      },
      {
        image: img.scenes[2],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"Everyone communicates differently. Let's learn feeling signs so we can understand each other better.\"",
          tl: "\"Iba-iba ang paraan ng pakikipag-usap ng bawat isa. Alamin natin ang senyas ng damdamin para mas magkaintindihan tayo.\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Ben", tl: "Clue mula kay Ben" },
      signed: {
        en: "Ben points to a bowl of rice and a spoon on his picture board, then points down the street.",
        tl: "Itinuro ni Ben ang larawan ng kanin at kutsara sa kanyang board, tapos itinuro ang daan.",
      },
      hint: { en: "Where can a hungry puppy smell yummy food?", tl: "Saan maaamoy ng gutom na tuta ang masarap na pagkain?" },
      options: [6, 4, 2],
      answer: 4,
    },
  },
  {
    id: 4,
    day: 2,
    place: { en: "Karinderya", tl: "Karinderya" },
    topic: { en: "Food, Drinks, and Dining", tl: "Pagkain, Inumin, at Kainan" },
    description: {
      en: "Aling Rosa, who is Deaf, runs the karinderya. Order your food in FSL!",
      tl: "Si Aling Rosa, isang Bingi, ang may-ari ng karinderya. Umorder gamit ang FSL!",
    },
    spine: "border-heart",
    cover: img.covers[3],
    scene: img.scenes[3],
    signs: [
      s("eat", "Eat", "Kain", "🍽️", "Let's eat lunch!", "Kain na tayo ng tanghalian!"),
      s("drink", "Drink", "Inom", "🥤", "I want to drink juice.", "Gusto kong uminom ng juice."),
      s("rice", "Rice", "Kanin", "🍚", "One cup of rice, please.", "Isang tasang kanin, pakiusap."),
      s("water", "Water", "Tubig", "💧", "May I have water?", "Puwede po ba ng tubig?"),
      s("delicious", "Delicious", "Masarap", "😋", "The adobo is delicious!", "Masarap ang adobo!"),
    ],
    conversation: {
      signIds: ["eat", "rice", "delicious"],
      meaning: { en: "Eat rice — delicious!", tl: "Kain ng kanin — masarap!" },
    },
    story: [
      {
        image: img.scenes[3],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "Day 2! The karinderya smells amazing. Aling Rosa smiles and signs her menu to customers.",
          tl: "Ikalawang araw! Ang bango ng karinderya. Ngumiti si Aling Rosa at isinenyas ang menu sa mga kostumer.",
        },
      },
      {
        image: img.scenes[3],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"Let's learn food signs so we can order — and ask if she saw a hungry puppy!\"",
          tl: "\"Alamin natin ang senyas ng pagkain para makaorder — at matanong kung may nakita siyang gutom na tuta!\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Aling Rosa", tl: "Clue mula kay Aling Rosa" },
      signed: {
        en: "Aling Rosa signs: \"A puppy ate some fish scraps, then ran toward the sand and waves!\"",
        tl: "Senyas ni Aling Rosa: \"May tutang kumain ng tirang isda, tapos tumakbo papunta sa buhangin at alon!\"",
      },
      hint: { en: "Sand, waves, and sun…", tl: "Buhangin, alon, at araw…" },
      options: [5, 7, 9],
      answer: 5,
    },
  },
  {
    id: 5,
    day: 2,
    place: { en: "Beach", tl: "Dalampasigan" },
    topic: { en: "Actions and Play", tl: "Kilos at Laro" },
    description: {
      en: "Meet Kai at the beach! Learn action signs like swim, play, and join.",
      tl: "Kilalanin si Kai sa dalampasigan! Alamin ang senyas ng kilos tulad ng langoy, laro, at sali.",
    },
    spine: "border-success",
    cover: img.covers[4],
    scene: img.scenes[4],
    signs: [
      s("swim", "Swim", "Langoy", "🏊", "Hi! I am going to swim in the water!", "Hi! Lalangoy ako sa tubig!"),
      s("play", "Play", "Laro", "⚽", "Let's play in the sand!", "Maglaro tayo sa buhangin!"),
      s("run", "Run", "Takbo", "🏃", "Parsley loves to run!", "Mahilig tumakbo si Parsley!"),
      s("join", "Join", "Sali", "🤝", "Can I join you?", "Puwede ba akong sumali?"),
      s("look", "Look", "Tingin", "👀", "Look! Footprints in the sand!", "Tingnan mo! May bakas sa buhangin!"),
    ],
    conversation: {
      signIds: ["join", "play", "swim"],
      meaning: { en: "Join us! Let's play and swim!", tl: "Sali ka! Maglaro at lumangoy tayo!" },
    },
    story: [
      {
        image: img.storyMeetNeighbor,
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "Parsley isn't here yet. Wait, {neighbor}'s friend is waving at us!",
          tl: "Wala pa rito si Parsley. Teka, kumakaway sa atin ang kaibigan ni {neighbor}!",
        },
      },
      {
        image: img.scenes[4],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"That's Kai! Kai is Deaf and loves the beach. Let's learn action signs so we can play together.\"",
          tl: "\"Si Kai 'yan! Bingi si Kai at mahilig sa dagat. Alamin natin ang senyas ng kilos para makapaglaro tayo.\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Kai", tl: "Clue mula kay Kai" },
      signed: {
        en: "Kai signs: \"Your dog followed a bus full of kids going to see lions and elephants!\"",
        tl: "Senyas ni Kai: \"Sumunod ang aso mo sa bus ng mga batang manonood ng leon at elepante!\"",
      },
      hint: { en: "Lions, elephants, giraffes…", tl: "Leon, elepante, dyirap…" },
      options: [8, 6, 3],
      answer: 6,
    },
  },
  {
    id: 6,
    day: 2,
    place: { en: "Zoo", tl: "Zoo" },
    topic: { en: "Animals", tl: "Mga Hayop" },
    description: {
      en: "Mang Tonyo the zookeeper signs with his Deaf daughter Lia. Learn animal signs!",
      tl: "Nagsesenyas ang zookeeper na si Mang Tonyo kasama ang anak niyang Bingi na si Lia. Alamin ang senyas ng hayop!",
    },
    spine: "border-sky",
    cover: img.covers[5],
    scene: img.scenes[5],
    signs: [
      s("dog", "Dog", "Aso", "🐶", "Have you seen my dog?", "Nakita mo ba ang aso ko?"),
      s("cat", "Cat", "Pusa", "🐱", "The cat is sleeping.", "Natutulog ang pusa."),
      s("bird", "Bird", "Ibon", "🐦", "The bird is singing.", "Kumakanta ang ibon."),
      s("monkey", "Monkey", "Unggoy", "🐒", "The monkey is swinging!", "Nagduduyan ang unggoy!"),
      s("elephant", "Elephant", "Elepante", "🐘", "The elephant is so big!", "Ang laki ng elepante!"),
    ],
    conversation: null,
    story: [
      {
        image: img.scenes[5],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "So many animals! Mang Tonyo is feeding the elephant while Lia signs to him.",
          tl: "Ang daming hayop! Pinapakain ni Mang Tonyo ang elepante habang nagsesenyas si Lia sa kanya.",
        },
      },
      {
        image: img.scenes[5],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"Let's learn animal signs — especially DOG!\"",
          tl: "\"Alamin natin ang senyas ng mga hayop — lalo na ang ASO!\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Lia", tl: "Clue mula kay Lia" },
      signed: {
        en: "Lia signs: \"A puppy jumped onto a truck full of hay. It's going to Lolo Noel's place!\"",
        tl: "Senyas ni Lia: \"Tumalon ang tuta sa trak na puno ng dayami. Papunta ito kina Lolo Noel!\"",
      },
      hint: { en: "Hay, carabao, and rice fields…", tl: "Dayami, kalabaw, at palayan…" },
      options: [7, 9, 4],
      answer: 7,
    },
  },
  {
    id: 7,
    day: 2,
    place: { en: "Lolo Noel's Farm", tl: "Bukid ni Lolo Noel" },
    topic: { en: "Life on the Farm", tl: "Buhay sa Bukid" },
    description: {
      en: "Lolo Noel doesn't speak — he writes and gestures. Help him on the farm and learn farm signs.",
      tl: "Hindi nagsasalita si Lolo Noel — sumusulat at kumukumpas siya. Tulungan siya sa bukid at alamin ang senyas.",
    },
    spine: "border-brown",
    cover: img.covers[6],
    scene: img.scenes[6],
    signs: [
      s("carabao", "Carabao", "Kalabaw", "🐃", "The carabao helps in the field.", "Tumutulong ang kalabaw sa bukid."),
      s("chicken", "Chicken", "Manok", "🐔", "The chickens are hungry.", "Gutom ang mga manok."),
      s("plant", "Plant", "Tanim", "🌱", "Let's plant seeds.", "Magtanim tayo ng buto."),
      s("rice-field", "Rice field", "Palayan", "🌾", "The rice field is golden.", "Ginintuan ang palayan."),
      s("help", "Help", "Tulong", "🆘", "Can I help you, Lolo?", "Puwede ba kitang tulungan, Lolo?"),
    ],
    conversation: {
      signIds: ["help", "plant", "rice-field"],
      meaning: { en: "Help plant the rice field!", tl: "Tumulong magtanim sa palayan!" },
    },
    story: [
      {
        image: img.scenes[6],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "Lolo Noel waves hello. He stopped speaking after an illness, so he carries a little notebook.",
          tl: "Kumaway si Lolo Noel. Hindi na siya nakapagsalita matapos magkasakit, kaya may dala siyang maliit na kuwaderno.",
        },
      },
      {
        image: img.scenes[6],
        pov: { en: "Lolo Noel writes", tl: "Isinulat ni Lolo Noel" },
        text: {
          en: "\"Help me first, little ones! Then I'll tell you what I saw.\"",
          tl: "\"Tulungan n'yo muna ako, mga bata! Tapos sasabihin ko ang nakita ko.\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Lolo Noel", tl: "Clue mula kay Lolo Noel" },
      signed: {
        en: "Lolo Noel draws a puppy with a hurt paw and a building with a red cross.",
        tl: "Gumuhit si Lolo Noel ng tutang may sugat sa paa at gusaling may pulang krus.",
      },
      hint: { en: "Where do you go when you're hurt or sick?", tl: "Saan ka pumupunta kapag may sugat o sakit?" },
      options: [8, 2, 10],
      answer: 8,
    },
  },
  {
    id: 8,
    day: 3,
    place: { en: "Clinic", tl: "Klinika" },
    topic: { en: "At the Clinic", tl: "Sa Klinika" },
    description: {
      en: "Nurse Joy learned FSL to help Deaf patients. Learn signs for when you're not feeling well.",
      tl: "Nag-aral ng FSL si Nurse Joy para makatulong sa mga pasyenteng Bingi. Alamin ang senyas kapag masama ang pakiramdam.",
    },
    spine: "border-sky",
    cover: img.covers[7],
    scene: img.scenes[7],
    signs: [
      s("doctor", "Doctor", "Doktor", "🩺", "The doctor will check you.", "Titingnan ka ng doktor."),
      s("nurse", "Nurse", "Nars", "👩‍⚕️", "The nurse is kind.", "Mabait ang nars."),
      s("sick", "Sick", "May sakit", "🤒", "I feel sick today.", "May sakit ako ngayon."),
      s("medicine", "Medicine", "Gamot", "💊", "Take your medicine.", "Inumin mo ang gamot mo."),
      s("hurt", "Hurt", "Masakit", "🤕", "My paw hurts!", "Masakit ang paa ko!"),
    ],
    conversation: {
      signIds: ["nurse", "hurt", "medicine"],
      meaning: { en: "Nurse, it hurts. Medicine, please.", tl: "Nars, masakit. Gamot po." },
    },
    story: [
      {
        image: img.scenes[7],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "Day 3! Nurse Joy is cleaning up. \"A puppy with a scratched paw came by this morning!\"",
          tl: "Ikatlong araw! Naglilinis si Nurse Joy. \"May tutang may galos sa paa na dumaan kaninang umaga!\"",
        },
      },
      {
        image: img.scenes[7],
        pov: { en: "Nurse Joy says", tl: "Sabi ni Nurse Joy" },
        text: {
          en: "\"Don't worry, it was a tiny scratch. Let me teach you some clinic signs first.\"",
          tl: "\"Huwag kayong mag-alala, maliit na galos lang. Turuan ko muna kayo ng ilang senyas sa klinika.\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Nurse Joy", tl: "Clue mula kay Nurse Joy" },
      signed: {
        en: "Nurse Joy signs: \"After I bandaged it, the puppy followed the parol lights to the town center.\"",
        tl: "Senyas ni Nurse Joy: \"Pagkatapos kong bendahan, sinundan ng tuta ang ilaw ng parol papunta sa bayan.\"",
      },
      hint: { en: "A gazebo, a fountain, and the church…", tl: "Gazebo, fountain, at simbahan…" },
      options: [9, 5, 1],
      answer: 9,
    },
  },
  {
    id: 9,
    day: 3,
    place: { en: "Town Plaza", tl: "Plasa ng Bayan" },
    topic: { en: "Christmas Celebrations", tl: "Pagdiriwang ng Pasko" },
    description: {
      en: "Mang Ben, a Deaf parol maker, is getting ready for the fiesta. Learn Christmas signs!",
      tl: "Naghahanda si Mang Ben, isang Bingi na gumagawa ng parol, para sa piyesta. Alamin ang senyas ng Pasko!",
    },
    spine: "border-danger",
    cover: img.covers[8],
    scene: img.scenes[8],
    signs: [
      s("merry-christmas", "Merry Christmas", "Maligayang Pasko", "🎄", "Merry Christmas, everyone!", "Maligayang Pasko sa lahat!"),
      s("parol", "Star lantern", "Parol", "⭐", "Look at the bright parol!", "Tingnan mo ang maliwanag na parol!"),
      s("gift", "Gift", "Regalo", "🎁", "This gift is for you.", "Para sa iyo ang regalong ito."),
      s("family", "Family", "Pamilya", "👨‍👩‍👧", "I love my family.", "Mahal ko ang pamilya ko."),
      s("celebrate", "Celebrate", "Pagdiriwang", "🎉", "Let's celebrate together!", "Magdiwang tayo nang sama-sama!"),
    ],
    conversation: {
      signIds: ["merry-christmas", "family", "gift"],
      meaning: { en: "Merry Christmas, family! A gift!", tl: "Maligayang Pasko, pamilya! May regalo!" },
    },
    story: [
      {
        image: img.scenes[8],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "The plaza is glowing with parols. Mang Ben is hanging the biggest one.",
          tl: "Nagniningning ang plasa sa mga parol. Isinasabit ni Mang Ben ang pinakamalaki.",
        },
      },
      {
        image: img.scenes[8],
        pov: { en: "{neighbor} says", tl: "Sabi ni {neighbor}" },
        text: {
          en: "\"Let's learn Christmas signs so we can greet Mang Ben and ask about Parsley!\"",
          tl: "\"Alamin natin ang senyas ng Pasko para mabati si Mang Ben at matanong tungkol kay Parsley!\"",
        },
      },
    ],
    clue: {
      helper: { en: "Clue from Mang Ben", tl: "Clue mula kay Mang Ben" },
      signed: {
        en: "Mang Ben signs: \"Everyone is gathering for the big Christmas fiesta tonight — I think your friend went there!\"",
        tl: "Senyas ni Mang Ben: \"Nagtitipon ang lahat para sa malaking piyesta ng Pasko ngayong gabi — baka nandoon ang kaibigan mo!\"",
      },
      hint: { en: "Lights, music, and a giant Christmas tree…", tl: "Ilaw, musika, at higanteng Christmas tree…" },
      options: [10, 6, 3],
      answer: 10,
    },
  },
  {
    id: 10,
    day: 3,
    place: { en: "Christmas Fiesta", tl: "Pasko Piyesta" },
    topic: { en: "The Big Reunion", tl: "Ang Malaking Pagkikita" },
    description: {
      en: "The final stop! Use everything you learned to follow the story at the fiesta.",
      tl: "Ang huling hintuan! Gamitin ang lahat ng natutunan mo para sundan ang kuwento sa piyesta.",
    },
    spine: "border-heart",
    cover: null,
    scene: img.scenes[8],
    signs: [],
    conversation: null,
    story: [
      {
        image: img.scenes[8],
        pov: { en: "{name}'s POV", tl: "POV ni {name}" },
        text: {
          en: "The fiesta is full of lights and music. Ana, Ben, Aling Rosa, Kai, Lia, Lolo Noel, Nurse Joy and Mang Ben are all here!",
          tl: "Puno ng ilaw at musika ang piyesta. Nandito sina Ana, Ben, Aling Rosa, Kai, Lia, Lolo Noel, Nurse Joy at Mang Ben!",
        },
      },
      {
        image: img.scenes[8],
        pov: { en: "Ana signs", tl: "Senyas ni Ana" },
        text: {
          en: "Ana signs LOOK and points to the stage — someone with floppy ears and a bandaged paw is wagging their tail!",
          tl: "Isinenyas ni Ana ang TINGIN at itinuro ang entablado — may kumakawag na buntot, may mahahabang tainga at bendang paa!",
        },
        showParsley: true,
      },
      {
        image: img.scenes[8],
        pov: { en: "Everyone signs", tl: "Senyas ng lahat" },
        text: {
          en: "PARSLEY! You hug your dog tight. Everyone signs together: \"MERRY CHRISTMAS, FRIEND!\"",
          tl: "PARSLEY! Niyakap mo nang mahigpit ang aso mo. Sabay-sabay na nagsenyas ang lahat: \"MALIGAYANG PASKO, KAIBIGAN!\"",
        },
        showParsley: true,
      },
    ],
    clue: null,
  },
];

export const ALL_SIGNS = LEVELS
  .flatMap((l) => l.signs)
  .filter((sign, index, signs) =>
    signs.findIndex((item) => item.id === sign.id) === index
  );
export const TOTAL_SIGNS = ALL_SIGNS.length;
export const LESSON_LEVELS = LEVELS.filter((l) => l.signs.length > 0);

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id);
}
export function getSign(id) {
  return ALL_SIGNS.find((s) => s.id === id);
}

export const BADGES = [
  ...LEVELS.map((l) => ({
    id: `level-${l.id}`,
    label: { en: `Level ${l.id}`, tl: `Antas ${l.id}` },
    kind: "level",
  })),
  { id: "found-parsley", label: { en: "Found Parsley", tl: "Nahanap si Parsley" }, kind: "reward", emoji: "🐶" },
  { id: "new-friends", label: { en: "New Friends", tl: "Bagong Kaibigan" }, kind: "reward", emoji: "🤝" },
  { id: "community", label: { en: "Community Connector", tl: "Kaugnay ng Komunidad" }, kind: "reward", emoji: "🏘️" },
];

export const PRACTICE_MODES = ["name-the-sign", "sign-selection", "match-pairs", "build-conversation"];
export const DAILY_QUEST_MODES = ["name-the-sign", "sign-selection", "match-pairs"];

export function neighborName(gender) {
  return gender === "girl" ? "Leo" : "Mia";
}

export function fill(text, vars) {
  return String(text ?? "")
    .replaceAll("{name}", vars.name)
    .replaceAll("{neighbor}", vars.neighbor);
}
