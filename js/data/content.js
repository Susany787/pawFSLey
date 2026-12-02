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

const playgroundVideo = (group, filename) => `./assets/videos/Level_03_Palaruan/Educational_Video_3.${group}/${filename}.mp4`;

const playgroundPlay = [
  s("play", "Play", "Laro", "⚽", "Let's play!", "Laro tayo!", playgroundVideo(1, "L03_V01_01_LARO")),
  s("wait", "Wait a moment", "Sandali", "✋", "Wait a moment!", "Sandali lang!", playgroundVideo(1, "L03_V01_02_SANDALI")),
  s("help", "Help", "Tulong", "🤝", "I need help.", "Kailangan ko ng tulong.", playgroundVideo(1, "L03_V01_03_TULONG")),
  s("can-you-help-me", "Can you help me?", "Pwede mo ba akong tulungan?", "🙋", "Can you help me draw?", "Pwede mo ba akong tulungan sa pagguhit?", playgroundVideo(1, "L03_V01_04_PWEDE_MO_BA_AKONG_TULUNGAN")),
];

const playgroundFeelings = [
  s("happy", "Happy", "Masaya", "😊", "I am happy!", "Masaya ako!", playgroundVideo(2, "L03_V02_01_MASAYA")),
  s("sad", "Sad", "Malungkot", "😢", "Tala is sad.", "Malungkot si Tala.", playgroundVideo(2, "L03_V02_02_MALUNGKOT")),
  s("angry", "Angry", "Galit", "😠", "I am angry.", "Galit ako.", playgroundVideo(2, "L03_V02_03_GALIT")),
  s("crying", "Crying", "Umiiyak", "😭", "Tala is crying.", "Umiiyak si Tala.", playgroundVideo(2, "L03_V02_04_UMIIYAK")),
];

const playgroundFriendship = [
  s("are-you-okay", "Are you okay?", "Ayos ka lang ba?", "🥺", "Are you okay?", "Ayos ka lang ba?", playgroundVideo(3, "L03_V03_01_KAMUSTA_KA_NA")),
  s("friend", "Friend", "Kaibigan", "🫂", "Tala is my friend.", "Kaibigan ko si Tala.", playgroundVideo(3, "L03_V03_02_KAIBIGAN")),
  s("sorry", "Sorry", "Pasensya na", "😔", "I'm sorry.", "Pasensya na.", playgroundVideo(3, "L03_V03_03_SORRY")),
];

const foodVideo = (group, filename) => `./assets/videos/Level_04_Karinderya/Educational_Video_4.${group}/${filename}.mp4`;

const foodSigns = [
  s("hungry", "Hungry", "Gutom", "😋", "Are you hungry?", "Gutom ka ba?", foodVideo(1, "L04_V01_01_GUTOM")),
  {
    ...s("i-am-hungry", "I am hungry", "Gutom ako", "🍽️", "I am hungry!", "Gutom ako!", foodVideo(1, "L04_V01_02_GUTOM_AKO_1")),
    videos: [
      foodVideo(1, "L04_V01_02_GUTOM_AKO_1"),
      foodVideo(1, "L04_V01_02_GUTOM_AKO_2"),
    ],
  },
  s("eat", "Eat", "Kumain", "🍴", "Let's eat!", "Kumain tayo!", foodVideo(1, "L04_V01_03_KUMAIN")),
  s("do-you-want-to-eat", "Do you want to eat?", "Gusto mo kumain?", "🍛", "Do you want to eat?", "Gusto mo kumain?", foodVideo(1, "L04_V01_04_GUSTO_MO_KUMAIN")),
  s("food", "Food", "Pagkain", "🍲", "There is a lot of food.", "Maraming pagkain.", foodVideo(1, "L04_V01_05_PAGKAIN")),
  s("rice", "Rice", "Kanin", "🍚", "I want rice.", "Gusto ko ng kanin.", foodVideo(1, "L04_V01_06_KANIN")),
  s("viand", "Viand", "Ulam", "🍗", "The viand looks delicious!", "Mukhang masarap ang ulam!", foodVideo(1, "L04_V01_07_ULAM")),
];

const utensilSigns = [
  s("plate", "Plate", "Plato", "🍽️", "Here is your plate.", "Heto ang plato mo.", foodVideo(2, "L04_V02_01_PLATO")),
  s("spoon", "Spoon", "Kutsara", "🥄", "I need a spoon.", "Kailangan ko ng kutsara.", foodVideo(2, "L04_V02_02_KUTSARA")),
  s("fork", "Fork", "Tinidor", "🍴", "Here is your fork.", "Heto ang tinidor mo.", foodVideo(2, "L04_V02_03_TINIDOR")),
];

const drinkSigns = [
  s("beverage", "Beverage", "Inumin", "🥤", "What drink do you want?", "Anong inumin ang gusto mo?", foodVideo(3, "L04_V03_01_INUMIN")),
  s("drink-water", "Drink water", "Uminom ng tubig", "💧", "Let's drink water.", "Uminom tayo ng tubig.", foodVideo(3, "L04_V03_02_UMINOM_NG_TUBIG")),
  s("drink-milk", "Drink milk", "Uminom ng gatas", "🥛", "I drink milk every morning.", "Umiinom ako ng gatas tuwing umaga.", foodVideo(3, "L04_V03_03_UMINOM_NG_GATAS")),
  s("coffee", "Coffee", "Kape", "☕", "There is coffee on the table.", "May kape sa mesa.", foodVideo(3, "L04_V03_04_KAPE")),
  s("juice", "Juice", "Dyus", "🧃", "I want juice.", "Gusto ko ng dyus.", foodVideo(3, "L04_V03_05_DYUS")),
];

const weatherVideo = (group, filename) => `./assets/videos/Level_05_Dalampasigan/Educational_Video_5.${group}/${filename}.mp4`;

const weatherSigns = [
  {
    ...s("weather", "Weather", "Panahon", "🌤️", "The weather is nice today.", "Maganda ang panahon ngayon.", weatherVideo(1, "L05_V01_01_PANAHON_1")),
    videos: [
      weatherVideo(1, "L05_V01_01_PANAHON_1"),
      weatherVideo(1, "L05_V01_01_PANAHON_2"),
    ],
  },
  s("how-is-the-weather", "How is the weather today?", "Kamusta ang panahon ngayon?", "🌦️", "How is the weather today?", "Kamusta ang panahon ngayon?", weatherVideo(1, "L05_V01_02_KAMUSTA_ANG_PANAHON_NGAYON")),
  s("sunny", "Sunny", "Maaraw na", "☀️", "It is sunny today.", "Maaraw ngayon.", weatherVideo(1, "L05_V01_03_MAARAW_NA")),
  s("hot", "Hot", "Mainit", "🥵", "It is hot today!", "Mainit ngayon!", weatherVideo(1, "L05_V01_04_MAINIT")),
  s("humid", "Humid", "Maalinsangan", "💦", "The weather is humid.", "Maalinsangan ang panahon.", weatherVideo(1, "L05_V01_05_MAALINSANGAN")),
];

const weatherDescriptionSigns = [
  s("cloud", "Cloud", "Ulap", "☁️", "Look at the clouds!", "Tingnan mo ang mga ulap!", weatherVideo(2, "L05_V02_01_ULAP")),
  s("cold", "Cold", "Malamig", "🥶", "The wind is cold.", "Malamig ang hangin.", weatherVideo(2, "L05_V02_02_MALAMIG")),
  s("overcast", "Overcast", "Makulimlim", "🌥️", "The sky is overcast.", "Makulimlim ang langit.", weatherVideo(2, "L05_V02_03_MAKULIMLIM")),
  s("wind", "Wind", "Hangin", "💨", "The wind is strong.", "Malakas ang hangin.", weatherVideo(2, "L05_V02_04_HANGIN")),
  {
    ...s("rain", "Rain", "Ulan", "🌧️", "Here comes the rain!", "Heto na ang ulan!", weatherVideo(2, "L05_V02_05_ULAN_1")),
    videos: [
      weatherVideo(2, "L05_V02_05_ULAN_1"),
      weatherVideo(2, "L05_V02_05_ULAN_2"),
    ],
  },
  s("rainbow", "Rainbow", "Bahaghari", "🌈", "Look at the beautiful rainbow!", "Tingnan mo ang magandang bahaghari!", weatherVideo(2, "L05_V02_06_BAHAGHARI")),
];

const zooVideo = (group, filename) => `./assets/videos/Level_06_Zoo/Educational_Video_6.${group}/${filename}.mp4`;

const zooAnimalSigns = [
  s("animal", "Animal", "Hayop", "🐾", "There are many animals here!", "Ang daming hayop dito!", zooVideo(1, "L06_V01_01_HAYOP")),
  s("bird", "Bird", "Ibon", "🐦", "The bird is flying.", "Lumilipad ang ibon.", zooVideo(1, "L06_V01_02_IBON")),
  s("crocodile", "Crocodile", "Buwaya", "🐊", "Look at the crocodile!", "Tingnan mo ang buwaya!", zooVideo(1, "L06_V01_03_BUWAYA")),
  s("zebra", "Zebra", "Sebra", "🦓", "The zebra has stripes.", "May mga guhit ang sebra.", zooVideo(1, "L06_V01_04_SEBRA")),
  s("turtle", "Turtle", "Pagong", "🐢", "The turtle moves slowly.", "Mabagal gumalaw ang pagong.", zooVideo(1, "L06_V01_05_PAGONG")),
  s("monkey", "Monkey", "Unggoy", "🐒", "The monkey is climbing.", "Umaakyat ang unggoy.", zooVideo(1, "L06_V01_06_UNGGOY")),
];

const moreAnimalSigns = [
  s("lion", "Lion", "Leon", "🦁", "The lion is resting.", "Nagpapahinga ang leon.", zooVideo(2, "L06_V02_01_LEON")),
  s("giraffe", "Giraffe", "Dyirap", "🦒", "The giraffe has a long neck.", "Mahaba ang leeg ng dyirap.", zooVideo(2, "L06_V02_02_DYIRAP")),
  s("elephant", "Elephant", "Elepante", "🐘", "The elephant is big!", "Malaki ang elepante!", zooVideo(2, "L06_V02_03_ELEPANTE")),
  s("snake", "Snake", "Ahas", "🐍", "There is a snake.", "May ahas doon.", zooVideo(2, "L06_V02_04_AHAS")),
  s("fish", "Fish", "Isda", "🐟", "The fish is swimming.", "Lumalangoy ang isda.", zooVideo(2, "L06_V02_05_ISDA")),
];

const farmVideo = (group, filename) => `./assets/videos/Level_07_Bukid/Educational_Video_7.${group}/${filename}.mp4`;

const farmFruits = [
  {
    ...s("mango", "Mango", "Mangga", "🥭", "I like mangoes.", "Gusto ko ng mangga.", farmVideo(1, "L07_V01_01_MANGGA_1")),
    videos: [farmVideo(1, "L07_V01_01_MANGGA_1"), farmVideo(1, "L07_V01_01_MANGGA_2")],
  },
  s("apple", "Apple", "Mansanas", "🍎", "I want an apple.", "Gusto ko ng mansanas.", farmVideo(1, "L07_V01_02_MANSANAS")),
  {
    ...s("coconut", "Coconut", "Niyog", "🥥", "There is a coconut.", "May niyog.", farmVideo(1, "L07_V01_03_NIYOG_1")),
    videos: [farmVideo(1, "L07_V01_03_NIYOG_1"), farmVideo(1, "L07_V01_03_NIYOG_2")],
  },
  {
    ...s("orange", "Orange", "Orange", "🍊", "The orange is sweet.", "Matamis ang orange.", farmVideo(1, "L07_V01_04_ORANGE_1")),
    videos: [farmVideo(1, "L07_V01_04_ORANGE_1"), farmVideo(1, "L07_V01_04_ORANGE_2")],
  },
  s("watermelon", "Watermelon", "Pakwan", "🍉", "I eat watermelon.", "Kumakain ako ng pakwan.", farmVideo(1, "L07_V01_05_PAKWAN")),
  s("papaya", "Papaya", "Papaya", "🟠", "There is a papaya.", "May papaya.", farmVideo(1, "L07_V01_06_PAPAYA")),
  {
    ...s("pineapple", "Pineapple", "Pinya", "🍍", "I like pineapple.", "Gusto ko ng pinya.", farmVideo(1, "L07_V01_07_PINYA_1")),
    videos: [farmVideo(1, "L07_V01_07_PINYA_1"), farmVideo(1, "L07_V01_07_PINYA_2")],
  },
  s("banana", "Banana", "Saging", "🍌", "I eat a banana.", "Kumakain ako ng saging.", farmVideo(1, "L07_V01_08_SAGING")),
  {
    ...s("grapes", "Grapes", "Ubas", "🍇", "The grapes are sweet.", "Matamis ang ubas.", farmVideo(1, "L07_V01_09_UBAS_1")),
    videos: [farmVideo(1, "L07_V01_09_UBAS_1"), farmVideo(1, "L07_V01_09_UBAS_2")],
  },
];

const farmVegetables = [
  s("garlic", "Garlic", "Bawang", "🧄", "We use garlic for cooking.", "Gumagamit tayo ng bawang sa pagluluto.", farmVideo(1, "L07_V01_10_BAWANG")),
  s("tomato", "Tomato", "Kamatis", "🍅", "The tomato is red.", "Pula ang kamatis.", farmVideo(1, "L07_V01_11_KAMATIS")),
  s("carrot", "Carrot", "Karot", "🥕", "I like carrots.", "Gusto ko ng karot.", farmVideo(1, "L07_V01_12_KAROT")),
  s("winter-melon", "Winter Melon", "Kundol", "🌱", "There is winter melon on the farm.", "May kundol sa bukid.", farmVideo(1, "L07_V01_13_KUNDOL")),
  s("moringa", "Moringa", "Malunggay", "🌿", "We cook moringa leaves.", "Nagluluto tayo ng malunggay.", farmVideo(1, "L07_V01_14_MALUNGGAY")),
  s("lima-beans", "Lima Beans", "Patani", "🫘", "There are lima beans.", "May patani.", farmVideo(1, "L07_V01_15_PATANI")),
  s("sponge-gourd", "Sponge Gourd", "Patola", "🥒", "We cook sponge gourd.", "Nagluluto tayo ng patola.", farmVideo(1, "L07_V01_16_PATOLA")),
  s("onion", "Onion", "Sibuyas", "🧅", "We need an onion.", "Kailangan natin ng sibuyas.", farmVideo(1, "L07_V01_17_SIBUYAS")),
  s("jicama", "Jicama", "Singkamas", "🌱", "I eat jicama.", "Kumakain ako ng singkamas.", farmVideo(1, "L07_V01_18_SINGKAMAS")),
  s("string-beans", "String Beans", "Sitaw", "🫛", "There are string beans.", "May sitaw.", farmVideo(1, "L07_V01_19_SITAW")),
  s("eggplant", "Eggplant", "Talong", "🍆", "The eggplant is purple.", "Kulay lila ang talong.", farmVideo(1, "L07_V01_20_TALONG")),
];

const farmAnimals = [
  s("cow", "Cow", "Baka", "🐄", "The cow eats grass.", "Kumakain ng damo ang baka.", farmVideo(2, "L07_V02_01_BAKA")),
  s("horse", "Horse", "Kabayo", "🐎", "The horse runs.", "Tumatakbo ang kabayo.", farmVideo(2, "L07_V02_02_KABAYO")),
  s("carabao", "Carabao", "Kalabaw", "🐃", "There is a carabao on the farm.", "May kalabaw sa bukid.", farmVideo(2, "L07_V02_03_KALABAW")),
  s("goat", "Goat", "Kambing", "🐐", "The goat eats leaves.", "Kumakain ng dahon ang kambing.", farmVideo(2, "L07_V02_04_KAMBING")),
  s("lamb", "Lamb", "Kordero", "🐑", "The lamb is small.", "Maliit ang kordero.", farmVideo(2, "L07_V02_05_KORDERO")),
  s("chicken", "Chicken", "Manok", "🐔", "The chicken eats grains.", "Kumakain ng butil ang manok.", farmVideo(2, "L07_V02_06_MANOK")),
  s("sheep", "Sheep", "Tupa", "🐏", "There is a sheep.", "May tupa.", farmVideo(2, "L07_V02_07_TUPA")),
];

const farmProduceGroups = [
  { label: "Fruits 1", start: 0, end: 4 },
  { label: "Fruits 2", start: 5, end: 8 },
  { label: "Vegetables 1", start: 9, end: 14 },
  { label: "Vegetables 2", start: 15, end: 19 },
];

const clinicVideo = (group, filename) => `./assets/videos/Level_08_Klinika/Educational_Video_8.${group}/${filename}.mp4`;

const clinicEmergencies = [
  s("clinic", "Clinic", "Klinika", "🏥", "Let's go to the clinic.", "Pumunta tayo sa klinika.", clinicVideo(1, "L08_V01_01_KLINIKA")),
  s("hospital", "Hospital", "Ospital", "🏥", "The hospital is nearby.", "Malapit ang ospital.", clinicVideo(1, "L08_V01_02_OSPITAL")),
  s("pharmacy", "Pharmacy", "Botika", "💊", "We went to the pharmacy.", "Pumunta kami sa botika.", clinicVideo(1, "L08_V01_03_BOTIKA")),
  s("ambulance", "Ambulance", "Ambulansya", "🚑", "The ambulance has arrived.", "Dumating na ang ambulansya.", clinicVideo(1, "L08_V01_04_AMBULANSYA")),
  s("accident", "Accident", "Aksidente", "⚠️", "There was an accident.", "May nangyaring aksidente.", clinicVideo(1, "L08_V01_05_AKSIDENTE")),
  s("injured", "Injured", "Nasaktan", "🩹", "Someone got hurt.", "May nasaktan.", clinicVideo(1, "L08_V01_05_NASAKTAN")),
];

const clinicSymptoms = [
  s("fever", "Fever", "Lagnat", "🤒", "I have a fever.", "May lagnat ako.", clinicVideo(2, "L08_V02_01_LAGNAT")),
  s("headache", "Headache", "Sakit ng ulo", "🤕", "I have a headache.", "Masakit ang ulo ko.", clinicVideo(2, "L08_V02_02_SAKIT_NG_ULO")),
  s("cough", "Cough", "Ubo", "😷", "I have a cough.", "May ubo ako.", clinicVideo(2, "L08_V02_03_UBO")),
  s("cold", "Cold", "Sipon", "🤧", "I have a cold.", "May sipon ako.", clinicVideo(2, "L08_V02_04_SIPON")),
  s("sore-throat", "Sore throat", "Masakit na lalamunan", "😣", "My throat hurts.", "Masakit ang lalamunan ko.", clinicVideo(2, "L08_V02_05_MASAKIT_NA_LALAMUNAN")),
  s("flu", "Flu", "Trangkaso", "🤒", "My friend has the flu.", "May trangkaso ang kaibigan ko.", clinicVideo(2, "L08_V02_06_TRANGKASO")),
  s("asthma", "Asthma", "Hika", "🫁", "My friend has asthma.", "May hika ang kaibigan ko.", clinicVideo(2, "L08_V02_07_HIKA")),
  s("allergy", "Allergy", "Allergy", "🤧", "I have an allergy.", "May allergy ako.", clinicVideo(2, "L08_V02_08_ALLERGY")),
];

const clinicTreatment = [
  s("medicine", "Medicine", "Mga gamot", "💊", "These are medicines.", "Mga gamot ang mga ito.", clinicVideo(3, "L08_V03_01_MGA_GAMOT")),
  s("prescription", "Prescription", "Reseta", "📋", "The doctor gave a prescription.", "Nagbigay ng reseta ang doktor.", clinicVideo(3, "L08_V03_02_RESETA")),
  s("injection", "Injection", "Iniksyon / Turok", "💉", "The nurse prepared an injection.", "Naghanda ang nurse ng iniksyon.", clinicVideo(3, "L08_V03_03_TUROK")),
  s("thermometer", "Thermometer", "Termometro", "🌡️", "This is a thermometer.", "Ito ay termometro.", clinicVideo(3, "L08_V03_04_TERMOMETRO")),
];

const plazaVideo = (filename) => `./assets/videos/Level_09_Plasa/${filename}.mp4`;

const plazaChristmas = [
  s("merry-christmas", "Merry Christmas", "Maligayang Pasko", "🎄", "Merry Christmas to everyone!", "Maligayang Pasko sa lahat!", plazaVideo("L09_V01_01_MALIGAYANG_PASKO")),
  {
    ...s("peace", "Peace", "Kapayapaan", "🕊️", "Let us share peace.", "Magbahagi tayo ng kapayapaan.", plazaVideo("L09_V01_02_KAPAYAPAAN_1")),
    videos: [plazaVideo("L09_V01_02_KAPAYAPAAN_1"), plazaVideo("L09_V01_02_KAPAYAPAAN_2")],
  },
  s("love", "Love", "Pag-ibig", "❤️", "Christmas is a time for love.", "Ang Pasko ay panahon ng pag-ibig.", plazaVideo("L09_V01_03_PAG_IBIG")),
  s("decoration", "Decoration", "Dekorasyon", "🎀", "Let's arrange the decorations.", "Ayusin natin ang mga dekorasyon.", plazaVideo("L09_V01_04_DEKORASYON")),
  s("christmas-tree", "Christmas Tree", "Christmas Tree", "🎄", "Let's decorate the Christmas tree.", "Palamutian natin ang Christmas tree.", plazaVideo("L09_V01_05_CHRISTMAS_TREE")),
  s("family", "Family", "Pamilya", "👨‍👩‍👧‍👦", "I celebrate Christmas with my family.", "Ipinagdiriwang ko ang Pasko kasama ang pamilya ko.", plazaVideo("L09_V01_06_PAMILYA")),
  s("dinner", "Dinner", "Hapunan", "🍽️", "Let's eat dinner together.", "Sabay-sabay tayong maghapunan.", plazaVideo("L09_V01_07_HAPUNAN")),
  s("star", "Star", "Bituin", "⭐", "The star is beautiful.", "Maganda ang bituin.", plazaVideo("L09_V01_08_BITUIN")),
  s("gift", "Gift", "Regalo", "🎁", "This gift is for you.", "Para sa iyo ang regalong ito.", plazaVideo("L09_V01_09_REGALO")),
  s("gift-exchange", "Gift Exchange", "Palitan ng Regalo", "🎁", "Let's have a gift exchange.", "Magkaroon tayo ng palitan ng regalo.", plazaVideo("L09_V01_10_PALITAN_NG_REGALO")),
  s("christmas-carols", "Christmas Carols", "Mga Awit ng Pasko", "🎶", "We enjoy Christmas carols.", "Masaya kaming nakikinig sa mga awit ng Pasko.", plazaVideo("L09_V01_11_MGA_AWIT_NG_PASKO")),
  s("christmas-light-show", "Christmas Light Show", "Christmas Light Show", "✨", "Let's watch the Christmas light show.", "Panoorin natin ang Christmas light show.", plazaVideo("L09_V01_12_CHRISTMAS_LIGHT_SHOW")),
  s("noche-buena", "Noche Buena", "Noche Buena", "🍲", "Our family celebrates Noche Buena.", "Nagsasalo-salo ang aming pamilya sa Noche Buena.", plazaVideo("L09_V01_13_NOCHE_BUENA")),
];

const plazaGroups = [
  { label: "Christmas & Values", start: 0, end: 3 },
  { label: "Family & Decorations", start: 4, end: 7 },
  { label: "Christmas Traditions", start: 8, end: 12 },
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
    topic: { en: "Play, Feelings, and Friendship", tl: "Laro, Damdamin, at Pakikipagkaibigan" },
    description: {
      en: "Meet Tala, play together, learn to express feelings, and discover the importance of friendship.",
      tl: "Kilalanin si Tala, maglaro, matutong magpahayag ng damdamin, at tuklasin ang kahalagahan ng pagkakaibigan.",
    },
    spine: "border-orange",
    cover: img.covers[2],
    scene: img.scenes[2],
    signs: [...playgroundPlay, ...playgroundFeelings, ...playgroundFriendship],
    conversation: {
      signIds: ["are-you-okay", "sorry"],
      meaning: {
        en: "Are you okay? I'm sorry.",
        tl: "Ayos ka lang ba? Pasensya na.",
      },
    },
    libraryGroups: [
      { label: "Play & Help", start: 0, end: 3 },
      { label: "Feelings", start: 4, end: 7 },
      { label: "Friendship", start: 8, end: 10 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: ["play", "wait"] },
      { kind: "sign-selection", signIds: ["help", "can-you-help-me"] },
      { kind: "match-pairs", signIds: playgroundFeelings.map(sign => sign.id) },
      { kind: "sign-selection", signIds: playgroundFeelings.map(sign => sign.id) },
      { kind: "name-the-sign", signIds: playgroundFriendship.map(sign => sign.id) },
      { kind: "build-conversation", signIds: ["are-you-okay", "sorry"] },
    ],
    flow: [
      { type: "story", slides: comicStory(3, ["p1"]) },
      { type: "lesson", signIds: playgroundPlay.map(sign => sign.id) },
      { type: "story", slides: comicStory(3, ["p2"]) },
      { type: "lesson", signIds: playgroundFeelings.map(sign => sign.id) },
      { type: "story", slides: comicStory(3, ["p3-1"]) },
      { type: "lesson", signIds: playgroundFriendship.map(sign => sign.id) },
      { type: "story", slides: comicStory(3, ["p3-2"]) },
      { type: "quiz" },
      { type: "story", slides: comicStory(3, ["p5-1"]) },
      { type: "clue" },
      { type: "story", slides: comicStory(3, ["p5-2"]) },
      { type: "done" },
    ],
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
      video: "./assets/clues/level-03.mp4",
      helper: { en: "Clue from Tala", tl: "Clue mula kay Tala" },
      signed: {
        en: "Tala saw a hungry dog wandering near a small eatery. Look at her clue!",
        tl: "May nakitang gutom na asong gumagala si Tala malapit sa karinderya. Tingnan ang kanyang clue!",
      },
      hint: {
        en: "People eat their lunch here.",
        tl: "Dito kumakain ang mga tao tuwing tanghali.",
      },
      options: [4, 6, 8],
      answer: 4,
    },
  },
  {
    id: 4,
    day: 2,
    place: { en: "Karinderya", tl: "Karinderya" },
    topic: { en: "Food, Drinks, and Dining", tl: "Pagkain, Inumin, at Hapag-Kainan" },
    description: {
      en: "Meet Mang Nestor and learn how to order food and drinks using FSL.",
      tl: "Kilalanin si Mang Nestor at matutong umorder ng pagkain at inumin gamit ang FSL.",
    },
    spine: "border-heart",
    cover: img.covers[3],
    scene: img.scenes[3],
    signs: [...foodSigns, ...utensilSigns, ...drinkSigns],
    conversation: {
      signIds: ["i-am-hungry", "rice", "viand"],
      meaning: {
        en: "I am hungry! Rice and viand, please.",
        tl: "Gutom ako! Kanin at ulam.",
      },
    },
    libraryGroups: [
      { label: "Food & Hunger", start: 0, end: 6 },
      { label: "Dining Utensils", start: 7, end: 9 },
      { label: "Drinks", start: 10, end: 14 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: ["hungry", "i-am-hungry"] },
      { kind: "sign-selection", signIds: ["eat", "do-you-want-to-eat"] },
      { kind: "match-pairs", signIds: ["food", "rice", "viand"] },
      { kind: "sign-selection", signIds: utensilSigns.map(sign => sign.id) },
      { kind: "name-the-sign", signIds: ["beverage", "drink-water", "drink-milk"] },
      { kind: "sign-selection", signIds: ["coffee", "juice"] },
      { kind: "build-conversation", signIds: ["i-am-hungry", "rice", "viand"] },
    ],
    flow: [
      { type: "story", slides: comicStory(4, ["p1"]) },
      { type: "lesson", signIds: foodSigns.map(sign => sign.id) },
      { type: "story", slides: comicStory(4, ["p2-1"]) },
      { type: "lesson", signIds: utensilSigns.map(sign => sign.id) },
      { type: "story", slides: comicStory(4, ["p2-2"]) },
      { type: "lesson", signIds: drinkSigns.map(sign => sign.id) },
      { type: "quiz" },
      { type: "story", slides: comicStory(4, ["p3-1", "p3-2"]) },
      { type: "done" },
    ],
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
    clue: null,
  },
  {
    id: 5,
    day: 2,
    place: { en: "Beach", tl: "Dalampasigan" },
    topic: { en: "Weather and Temperature", tl: "Panahon at Temperatura" },
    description: {
      en: "Meet Nico at the beach and learn how to describe the weather using FSL.",
      tl: "Kilalanin si Nico sa dalampasigan at matutong ilarawan ang panahon gamit ang FSL.",
    },
    spine: "border-success",
    cover: img.covers[4],
    scene: img.scenes[4],
    signs: [...weatherSigns, ...weatherDescriptionSigns],
    conversation: {
      signIds: ["how-is-the-weather", "sunny", "hot"],
      meaning: {
        en: "How is the weather today? It's sunny and hot.",
        tl: "Kamusta ang panahon ngayon? Maaraw at mainit.",
      },
    },
    libraryGroups: [
      { label: "Weather", start: 0, end: 4 },
      { label: "Weather & Temperature", start: 5, end: 10 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: ["weather", "how-is-the-weather"] },
      { kind: "sign-selection", signIds: ["sunny", "hot", "humid"] },
      { kind: "match-pairs", signIds: ["cloud", "cold", "wind", "rainbow"] },
      { kind: "name-the-sign", signIds: ["overcast", "rain"] },
      { kind: "sign-selection", signIds: weatherDescriptionSigns.map(sign => sign.id) },
      { kind: "build-conversation", signIds: ["how-is-the-weather", "sunny", "hot"] },
    ],
    flow: [
      { type: "story", slides: comicStory(5, ["p1-1", "p1-2"]) },
      { type: "lesson", signIds: weatherSigns.map(sign => sign.id) },
      { type: "story", slides: comicStory(5, ["p2-1", "p2-2"]) },
      { type: "lesson", signIds: weatherDescriptionSigns.map(sign => sign.id) },
      { type: "quiz" },
      { type: "story", slides: comicStory(5, ["p3-1", "p3-2"]) },
      { type: "done" },
    ],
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
    clue: null,
  },
  {
    id: 6,
    day: 2,
    place: { en: "Zoo", tl: "Zoo" },
    topic: { en: "Animals at the Zoo", tl: "Mga Hayop sa Zoo" },
    description: {
      en: "Explore the zoo and learn the FSL signs for different animals.",
      tl: "Maglibot sa zoo at matutuhan ang iba't ibang senyas para sa mga hayop.",
    },
    spine: "border-sky",
    cover: img.covers[5],
    scene: img.scenes[5],
    signs: [...zooAnimalSigns, ...moreAnimalSigns],
    conversation: null,
    libraryGroups: [
      { label: "Zoo Animals", start: 0, end: 5 },
      { label: "More Animals", start: 6, end: 10 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: ["animal", "bird"] },
      { kind: "match-pairs", signIds: ["crocodile", "zebra", "turtle", "monkey"] },
      { kind: "sign-selection", signIds: zooAnimalSigns.map(sign => sign.id) },
      { kind: "name-the-sign", signIds: ["lion", "giraffe", "elephant"] },
      { kind: "sign-selection", signIds: ["snake", "fish"] },
      { kind: "match-pairs", signIds: moreAnimalSigns.map(sign => sign.id) },
    ],
    flow: [
      { type: "story", slides: comicStory(6, ["p1"]) },
      { type: "lesson", signIds: zooAnimalSigns.map(sign => sign.id) },
      { type: "story", slides: comicStory(6, ["p2"]) },
      { type: "lesson", signIds: moreAnimalSigns.map(sign => sign.id) },
      { type: "quiz" },
      { type: "story", slides: comicStory(6, ["p3-1", "p3-2"]) },
      { type: "done" },
    ],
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
    clue: null,
  },
  {
    id: 7,
    day: 2,
    place: { en: "Lolo Noel's Farm", tl: "Bukid ni Lolo Noel" },
    topic: { en: "Fruits, Vegetables, and Farm Animals", tl: "Mga Prutas, Gulay, at Alagang Hayop" },
    description: {
      en: "Help Lolo Noel on his farm while learning signs for fruits, vegetables, and farm animals.",
      tl: "Tulungan si Lolo Noel sa kanyang bukid habang natututuhan ang mga senyas para sa prutas, gulay, at alagang hayop.",
    },
    spine: "border-brown",
    cover: img.covers[6],
    scene: img.scenes[6],
    signs: [...farmFruits, ...farmVegetables, ...farmAnimals],
    conversation: null,
    libraryGroups: [
      ...farmProduceGroups,
      { label: "Farm Animals 1", start: 20, end: 23 },
      { label: "Farm Animals 2", start: 24, end: 26 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: farmFruits.slice(0, 5).map(sign => sign.id) },
      { kind: "sign-selection", signIds: farmFruits.slice(5).map(sign => sign.id) },
      { kind: "match-pairs", signIds: farmFruits.map(sign => sign.id) },
      { kind: "name-the-sign", signIds: farmVegetables.slice(0, 6).map(sign => sign.id) },
      { kind: "sign-selection", signIds: farmVegetables.slice(6).map(sign => sign.id) },
      { kind: "match-pairs", signIds: farmVegetables.map(sign => sign.id) },
      { kind: "name-the-sign", signIds: farmAnimals.slice(0, 4).map(sign => sign.id) },
      { kind: "sign-selection", signIds: farmAnimals.slice(4).map(sign => sign.id) },
    ],
    flow: [
      { type: "story", slides: comicStory(7, ["p1-1", "p1-2", "p1-3", "p2-1", "p2-2"]) },
      { type: "lesson", signIds: [...farmFruits, ...farmVegetables].map(sign => sign.id), groups: farmProduceGroups },
      { type: "story", slides: comicStory(7, ["p3-1", "p3-2"]) },
      { type: "lesson", signIds: farmAnimals.map(sign => sign.id), groups: [
        { label: "Farm Animals 1", start: 0, end: 3 },
        { label: "Farm Animals 2", start: 4, end: 6 },
      ] },
      { type: "quiz" },
      { type: "story", slides: comicStory(7, ["p4-1", "p4-2", "p4-3"]) },
      { type: "done" },
    ],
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
    clue: null,
  },
  {
    id: 8,
    day: 3,
    place: { en: "Clinic", tl: "Klinika" },
    topic: { en: "Health and Medical Signs", tl: "Mga Senyas tungkol sa Kalusugan" },
    description: {
      en: "Visit the clinic, learn medical and health-related FSL signs, and discover how to communicate when someone needs help.",
      tl: "Bumisita sa klinika, matuto ng mga senyas tungkol sa kalusugan, at alamin kung paano makipag-ugnayan kapag may nangangailangan ng tulong.",
    },
    spine: "border-sky",
    cover: img.covers[7],
    scene: img.scenes[7],
    signs: [...clinicEmergencies, ...clinicSymptoms, ...clinicTreatment],
    conversation: null,
    libraryGroups: [
      { label: "Places & Emergencies", start: 0, end: 5 },
      { label: "Symptoms & Illnesses", start: 6, end: 13 },
      { label: "Treatment & Medical Tools", start: 14, end: 17 },
    ],
    quizGroups: [
      { kind: "name-the-sign", signIds: clinicEmergencies.slice(0, 4).map(sign => sign.id) },
      { kind: "sign-selection", signIds: clinicEmergencies.slice(4).map(sign => sign.id) },
      { kind: "match-pairs", signIds: clinicSymptoms.slice(0, 4).map(sign => sign.id) },
      { kind: "name-the-sign", signIds: clinicSymptoms.slice(4).map(sign => sign.id) },
      { kind: "sign-selection", signIds: clinicSymptoms.map(sign => sign.id) },
      { kind: "match-pairs", signIds: clinicTreatment.map(sign => sign.id) },
      { kind: "name-the-sign", signIds: clinicTreatment.map(sign => sign.id) },
    ],
    flow: [
      { type: "story", slides: comicStory(8, ["p1-1", "p1-2"]) },
      { type: "lesson", signIds: clinicEmergencies.map(sign => sign.id) },
      { type: "story", slides: comicStory(8, ["p2"]) },
      { type: "lesson", signIds: clinicSymptoms.map(sign => sign.id) },
      { type: "story", slides: comicStory(8, ["p3"]) },
      { type: "lesson", signIds: clinicTreatment.map(sign => sign.id) },
      { type: "quiz" },
      { type: "story", slides: comicStory(8, ["p4-1", "p4-2"]) },
      { type: "done" },
    ],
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
    clue: null,
  },
  {
    id: 9,
    day: 3,
    topic: { en: "Christmas and Community Celebrations", tl: "Pasko at mga Pagdiriwang sa Komunidad" },
    topic: { en: "Christmas Celebrations", tl: "Pagdiriwang ng Pasko" },
    description: {
      en: "Help prepare the town plaza for Christmas, learn festive FSL signs, and discover a new trail leading to Parsley.",
      tl: "Tumulong sa paghahanda ng plasa para sa Pasko, matuto ng mga bagong senyas sa FSL, at sundan ang mga bakas patungo kay Parsley.",
    },
    spine: "border-danger",
    cover: img.covers[8],
    scene: img.scenes[8],
    signs: plazaChristmas,
    conversation: null,
    libraryGroups: plazaGroups,
    quizGroups: [
      { kind: "name-the-sign", signIds: ["merry-christmas", "peace", "love"] },
      { kind: "sign-selection", signIds: ["decoration", "christmas-tree", "star"] },
      { kind: "match-pairs", signIds: ["decoration", "christmas-tree", "family", "star"] },
      { kind: "name-the-sign", signIds: ["family", "dinner", "noche-buena"] },
      { kind: "sign-selection", signIds: ["gift", "gift-exchange", "christmas-carols"] },
      { kind: "name-the-sign", signIds: ["christmas-carols", "christmas-light-show", "noche-buena"] },
    ],
    flow: [
      { type: "story", slides: comicStory(9, ["p1-1", "p1-2", "p2"]) },
      { type: "lesson", signIds: plazaChristmas.map(sign => sign.id), groups: plazaGroups },
      { type: "story", slides: comicStory(9, ["p3-1"]) },
      { type: "quiz" },
      { type: "story", slides: comicStory(9, ["p3-2", "p3-3"]) },
      { type: "done" },
    ],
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
    clue: null,
  },
  {
    id: 10,
    day: 3,
    place: { en: "Christmas Fiesta", tl: "Pasko Piyesta" },
    topic: { en: "The Reunion", tl: "Ang Muling Pagkikita" },
    description: { 
      en: "Find Parsley and celebrate Christmas with the friends you met throughout your journey.", 
      tl: "Muling makita si Parsley at ipagdiwang ang Pasko kasama ang mga kaibigang nakilala sa paglalakbay." 
    },
    spine: "border-heart",
    cover: null,
    scene: img.scenes[8],
    signs: [],
    conversation: null,
    flow: [
      { type: "story", slides: comicStory(10, ["p1-1", "p1-2", "p2-1", "p3-1", "p3-2", "p4-1", "p4-2", "p4-3"]) },
      { type: "done" },
    ],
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
