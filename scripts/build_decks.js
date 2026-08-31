#!/usr/bin/env node
/* Build six static 200-card decks from the original 500 cards plus new content. */

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dataDir = path.join(root, "data");
const sourcePath = path.join(dataDir, "cards.json");
const legacyPath = path.join(dataDir, "legacy", "cards-500.json");

const ENGLISH_REPAIRS = {
  A04: "What can we say to be polite?",
  A08: "Which part of the body can listen to music?",
  A12: "What can we say to check on a friend?",
  A15: "What can we say when we want a turn?",
  A23: "What picture could you draw in the air?",
  A28: "Can you point to an item with a warm color?",
  A29: "Can you draw two different shapes?",
  A37: "Can you copy this body movement?",
  A45: "What can you say when you need grown-up help?",
  B29: "Which color could come next in this pattern?",
  B38: "Can you show one side of your body?"
};

const ANIMAL_BEHAVIOR_EN = {
  "發出 moo 聲": "say moo",
  "發出 meow 聲": "say meow",
  "發出 woof 聲": "say woof",
  "在水裡游": "swim in water",
  "飛到巢裡": "fly to a nest",
  "在水中游": "swim in water",
  "跳過草地": "hop across grass",
  "跳到池塘邊": "jump near a pond",
  "拜訪花朵": "visit flowers",
  "用翅膀飛": "fly with wings",
  "背著硬殼": "carry a hard shell",
  "用鼻子喝水": "drink with its trunk",
  "伸長脖子吃葉子": "reach leaves with a long neck",
  "在冷水裡游": "swim in cold water",
  "爬上樹": "climb a tree",
  "在草地上跑": "run across grass",
  "慢慢爬": "move slowly",
  "在夜裡看東西": "see at night",
  "在海裡游": "swim in the sea",
  "搬小食物": "carry tiny food"
};

const EVERYDAY_ACTION_EN = {
  "刷牙": "brush our teeth",
  "遮雨": "keep us dry in the rain",
  "裝水": "hold water",
  "舀食物": "scoop food",
  "擦乾手": "dry our hands",
  "保暖": "keep us warm",
  "裝東西": "carry our things",
  "關好袋子": "close a bag",
  "看時間": "tell the time",
  "讓頭休息": "rest our head",
  "蓋住身體": "cover our body",
  "叉起食物": "pick up food",
  "洗手": "wash our hands",
  "擦鼻子": "wipe our nose",
  "裝湯": "hold soup",
  "照亮桌面": "light up a table",
  "打開鎖": "open a lock",
  "裝玩具": "hold toys",
  "保護衣服": "protect our clothes",
  "遮住陽光": "block the sunlight"
};

const BODY_ACTION_EN = {
  "看見顏色": "see colors",
  "聽見聲音": "hear sounds",
  "聞到氣味": "smell things",
  "嚐到味道": "taste food",
  "拿住東西": "hold things",
  "幫助走路": "help us walk",
  "彎曲腿": "bend our legs",
  "彎曲手臂": "bend our arms",
  "指出方向": "point the way",
  "咀嚼食物": "chew food",
  "保護頭部": "protect our head",
  "感覺觸碰": "feel a touch",
  "跳動": "beat",
  "幫助呼吸": "help us breathe",
  "背著小包": "carry a small bag",
  "說話": "talk",
  "轉動頭部": "turn our head",
  "消化食物": "digest food",
  "幫助平衡": "help us balance",
  "露出笑容": "show a smile"
};

const NATURE_ACTION_EN = {
  "照亮白天": "light up the daytime",
  "陪伴夜晚": "be with us at night",
  "帶來陰影": "make a shadow",
  "弄濕地面": "make the ground wet",
  "吹動葉子": "move the leaves",
  "出現很多顏色": "show many colors",
  "跟著光線出現": "appear with light",
  "映出天空": "reflect the sky",
  "長成植物": "grow into a plant",
  "吸引昆蟲": "attract insects",
  "讓空氣變冷": "make the air cold",
  "發出很大的聲音": "make a loud sound",
  "發出明亮的光": "make a bright light",
  "流動前進": "flow along",
  "推動海浪": "push the waves",
  "高高站著": "stand tall",
  "讓根固定": "hold roots in place",
  "摸起來硬硬的": "feel hard",
  "可能變換顏色": "possibly change color",
  "讓遠處看不清楚": "make faraway things hard to see"
};

function repairOriginalCard(card) {
  let promptEn = ENGLISH_REPAIRS[card.id] || card.prompt_en;
  const animalMatch = /^哪一種動物會(.+?)？$/.exec(card.prompt_zh);
  const itemMatch = /^哪一樣東西可以(.+?)？$/.exec(card.prompt_zh);
  const bodyMatch = /^我們用哪裡來(.+?)？$/.exec(card.prompt_zh);
  const natureMatch = /^什麼會(.+?)？$/.exec(card.prompt_zh);

  if (animalMatch && ANIMAL_BEHAVIOR_EN[animalMatch[1]]) {
    promptEn = `Which animal can ${ANIMAL_BEHAVIOR_EN[animalMatch[1]]}?`;
  } else if (itemMatch && EVERYDAY_ACTION_EN[itemMatch[1]]) {
    promptEn = `What can we use to ${EVERYDAY_ACTION_EN[itemMatch[1]]}?`;
  } else if (bodyMatch && BODY_ACTION_EN[bodyMatch[1]]) {
    promptEn = `Which body part helps us ${BODY_ACTION_EN[bodyMatch[1]]}?`;
  } else if (natureMatch && NATURE_ACTION_EN[natureMatch[1]]) {
    promptEn = `What can ${NATURE_ACTION_EN[natureMatch[1]]}?`;
  } else if (/^為什麼我們會用.+來(.+?)？$/.test(card.prompt_zh)) {
    const action = /^為什麼我們會用.+來(.+?)？$/.exec(card.prompt_zh)[1];
    promptEn = `Why do we use this item to ${EVERYDAY_ACTION_EN[action] || action}?`;
  } else if (/^為什麼.+可以(.+?)？$/.test(card.prompt_zh)) {
    const action = /^為什麼.+可以(.+?)？$/.exec(card.prompt_zh)[1];
    promptEn = `Why can this body part ${BODY_ACTION_EN[action] || action}?`;
  } else if (/^當你覺得.+，可以怎麼做？$/.test(card.prompt_zh)) {
    promptEn = "What can you do when you feel this way?";
  } else if (/^如果朋友覺得.+，你可以怎麼陪伴？$/.test(card.prompt_zh)) {
    promptEn = "How can you comfort a friend who feels this way?";
  } else if (/^為什麼.+需要(.+?)？$/.test(card.prompt_zh)) {
    const behavior = /^為什麼.+需要(.+?)？$/.exec(card.prompt_zh)[1];
    promptEn = `Why might an animal need to ${ANIMAL_BEHAVIOR_EN[behavior] || behavior}?`;
  } else if (/^你怎麼知道.+正在(.+?)？$/.test(card.prompt_zh)) {
    promptEn = "What clues show that something in nature is changing?";
  } else if (/^哪一個是.+？它有什麼特徵？$/.test(card.prompt_zh)) {
    promptEn = "Which one matches the shape or color? What do you notice?";
  } else if (/^你可以用.+找到或創作什麼？$/.test(card.prompt_zh)) {
    promptEn = "What can you find or create with this shape or color?";
  } else if (/^請數一數：.+。$/.test(card.prompt_zh)) {
    promptEn = "Can you count the objects?";
  } else if (/^如果.+再增加一個，會變成什麼？$/.test(card.prompt_zh)) {
    promptEn = "What number comes next if we add one more?";
  } else if (/^什麼東西在.+？$/.test(card.prompt_zh)) {
    promptEn = "Where is the object?";
  } else if (/^你能用「.+」說一句話嗎？$/.test(card.prompt_zh)) {
    promptEn = "Can you say where the object is?";
  } else if (/^遇到.+，我們要怎麼做？$/.test(card.prompt_zh)) {
    promptEn = "What should we do in this safety situation?";
  } else if (/^為什麼遇到.+不能自己處理？$/.test(card.prompt_zh)) {
    promptEn = "Why should we ask an adult for help in this situation?";
  } else if (/^如果.+，你會怎麼用它？$/.test(card.prompt_zh)) {
    promptEn = "What could you do in this pretend situation?";
  } else if (/^請為「.+」的故事加上兩個細節。$/.test(card.prompt_zh)) {
    promptEn = "What two details could you add to this story?";
  }

  const promptZh = /^什麼東西在.+？$/.test(card.prompt_zh) ? "這個東西在哪裡？" : card.prompt_zh;
  return { ...card, prompt_zh: promptZh, prompt_en: promptEn };
}

const THEME_SPECS = [
  {
    theme: "生活日常",
    items: [
      { zh: "牙刷", en: "a toothbrush", actionZh: "刷牙", actionEn: "brush our teeth", clueZh: "每天早晚幫忙清潔牙齒", clueEn: "helps clean our teeth", placeZh: "浴室", placeEn: "the bathroom", compareZh: "細長", compareEn: "long and thin", talkZh: "刷牙時間", talkEn: "toothbrushing time", distractor: "湯匙", distractorEn: "a spoon" },
      { zh: "小毛巾", en: "a small towel", actionZh: "擦乾小手", actionEn: "dry our hands", clueZh: "柔軟，可以吸走水分", clueEn: "soft and good at soaking up water", placeZh: "洗手台旁", placeEn: "beside the sink", compareZh: "柔軟", compareEn: "soft", talkZh: "洗完手的時候", talkEn: "after washing hands", distractor: "積木", distractorEn: "a block" },
      { zh: "餐盤", en: "a plate", actionZh: "放食物", actionEn: "hold food", clueZh: "吃飯時把食物放在上面", clueEn: "holds food at mealtime", placeZh: "餐桌上", placeEn: "on the table", compareZh: "平平的", compareEn: "flat", talkZh: "吃飯時間", talkEn: "mealtime", distractor: "枕頭", distractorEn: "a pillow" },
      { zh: "鞋子", en: "shoes", actionZh: "保護腳走路", actionEn: "protect our feet while walking", clueZh: "出門走路時穿在腳上", clueEn: "we wear them on our feet outside", placeZh: "腳上", placeEn: "on our feet", compareZh: "成對", compareEn: "a matching pair", talkZh: "出門前", talkEn: "before going out", distractor: "帽子", distractorEn: "a hat" },
      { zh: "枕頭", en: "a pillow", actionZh: "讓頭休息", actionEn: "rest our head", clueZh: "睡覺時讓頭躺得舒服", clueEn: "makes our head comfortable during sleep", placeZh: "床上", placeEn: "on the bed", compareZh: "蓬鬆", compareEn: "fluffy", talkZh: "睡覺時間", talkEn: "bedtime", distractor: "雨傘", distractorEn: "an umbrella" }
    ]
  },
  {
    theme: "身體感官",
    items: [
      { zh: "眼睛", en: "eyes", actionZh: "看見東西", actionEn: "see things", clueZh: "臉上用來看顏色和形狀的部位", clueEn: "the part of the face that sees colors and shapes", placeZh: "臉上", placeEn: "on the face", compareZh: "一對", compareEn: "a pair", talkZh: "看圖畫的時候", talkEn: "when looking at a picture", distractor: "耳朵", distractorEn: "ears" },
      { zh: "耳朵", en: "ears", actionZh: "聽見聲音", actionEn: "hear sounds", clueZh: "臉的兩側用來聽聲音的部位", clueEn: "the parts on the sides of the head that hear sounds", placeZh: "頭的兩側", placeEn: "on the sides of the head", compareZh: "一對", compareEn: "a pair", talkZh: "聽故事的時候", talkEn: "when listening to a story", distractor: "眼睛", distractorEn: "eyes" },
      { zh: "鼻子", en: "a nose", actionZh: "聞到味道", actionEn: "smell things", clueZh: "臉中央可以聞味道的部位", clueEn: "the part in the middle of the face that smells", placeZh: "臉中央", placeEn: "in the middle of the face", compareZh: "突出", compareEn: "pointed", talkZh: "聞花香的時候", talkEn: "when smelling a flower", distractor: "手掌", distractorEn: "a palm" },
      { zh: "手", en: "hands", actionZh: "拿住東西", actionEn: "hold things", clueZh: "可以拿、摸和揮手的部位", clueEn: "the parts that hold, touch, and wave", placeZh: "手臂末端", placeEn: "at the ends of the arms", compareZh: "靈活", compareEn: "flexible", talkZh: "做手工的時候", talkEn: "when making something", distractor: "膝蓋", distractorEn: "knees" },
      { zh: "腳", en: "feet", actionZh: "走路和跑步", actionEn: "walk and run", clueZh: "身體下方用來站立和移動的部位", clueEn: "the parts below the body that stand and move", placeZh: "腿的下方", placeEn: "below the legs", compareZh: "穩穩的", compareEn: "steady", talkZh: "跑跑跳跳的時候", talkEn: "when running and jumping", distractor: "手肘", distractorEn: "elbows" }
    ]
  },
  {
    theme: "情緒朋友",
    items: [
      { zh: "開心", en: "happy", actionZh: "分享好心情", actionEn: "share a good feeling", clueZh: "遇到喜歡的事會笑一笑", clueEn: "a feeling that may bring a smile", placeZh: "心裡", placeEn: "in our heart", compareZh: "明亮", compareEn: "bright", talkZh: "和喜歡的人一起玩時", talkEn: "when playing with someone we like", distractor: "生氣", distractorEn: "angry" },
      { zh: "難過", en: "sad", actionZh: "找人陪伴", actionEn: "look for comfort", clueZh: "眼淚可能出現，需要溫柔陪伴", clueEn: "a feeling that may bring tears and need comfort", placeZh: "心裡", placeEn: "in our heart", compareZh: "低低的", compareEn: "low", talkZh: "失去喜歡的東西時", talkEn: "when something special is lost", distractor: "開心", distractorEn: "happy" },
      { zh: "生氣", en: "angry", actionZh: "先停下來深呼吸", actionEn: "pause and take a deep breath", clueZh: "身體熱熱的，眉頭可能皺起來", clueEn: "a feeling that may make the body hot and the eyebrows tight", placeZh: "心裡", placeEn: "in our heart", compareZh: "強烈", compareEn: "strong", talkZh: "事情不如意時", talkEn: "when something does not go our way", distractor: "平靜", distractorEn: "calm" },
      { zh: "緊張", en: "nervous", actionZh: "慢慢說出感受", actionEn: "slowly name the feeling", clueZh: "第一次嘗試時，心跳可能變快", clueEn: "a feeling that may make the heart beat faster before a new try", placeZh: "心裡", placeEn: "in our heart", compareZh: "不安", compareEn: "uneasy", talkZh: "第一次做新事情時", talkEn: "before trying something new", distractor: "平靜", distractorEn: "calm" },
      { zh: "平靜", en: "calm", actionZh: "安靜休息", actionEn: "rest quietly", clueZh: "呼吸慢慢的，身體感覺舒服", clueEn: "a feeling with slow breathing and a comfortable body", placeZh: "心裡", placeEn: "in our heart", compareZh: "安穩", compareEn: "peaceful", talkZh: "聽輕柔音樂時", talkEn: "when listening to gentle music", distractor: "緊張", distractorEn: "nervous" }
    ]
  },
  {
    theme: "動物觀察",
    items: [
      { zh: "貓", en: "a cat", actionZh: "喵喵叫", actionEn: "make a meow", clueZh: "有鬍鬚，喜歡輕輕走路的動物", clueEn: "an animal with whiskers that can walk quietly", placeZh: "家裡或戶外", placeEn: "at home or outdoors", compareZh: "輕巧", compareEn: "light", talkZh: "看見柔軟的毛時", talkEn: "when seeing soft fur", distractor: "魚", distractorEn: "a fish" },
      { zh: "狗", en: "a dog", actionZh: "汪汪叫", actionEn: "make a woof", clueZh: "會搖尾巴，喜歡和人一起玩的動物", clueEn: "an animal that may wag its tail and play with people", placeZh: "家裡或公園", placeEn: "at home or in a park", compareZh: "活潑", compareEn: "playful", talkZh: "在公園散步時", talkEn: "when walking in a park", distractor: "鳥", distractorEn: "a bird" },
      { zh: "鳥", en: "a bird", actionZh: "拍拍翅膀", actionEn: "flap its wings", clueZh: "有羽毛和翅膀的動物", clueEn: "an animal with feathers and wings", placeZh: "樹上或天空", placeEn: "in a tree or in the sky", compareZh: "輕盈", compareEn: "light", talkZh: "聽見啾啾聲時", talkEn: "when hearing a chirp", distractor: "兔子", distractorEn: "a rabbit" },
      { zh: "魚", en: "a fish", actionZh: "在水裡游泳", actionEn: "swim in water", clueZh: "住在水裡，用鰭移動的動物", clueEn: "an animal that lives in water and moves with fins", placeZh: "水裡", placeEn: "in water", compareZh: "滑溜", compareEn: "smooth", talkZh: "觀察水族箱時", talkEn: "when looking at an aquarium", distractor: "貓", distractorEn: "a cat" },
      { zh: "兔子", en: "a rabbit", actionZh: "跳一跳", actionEn: "hop", clueZh: "有長耳朵，喜歡跳躍的動物", clueEn: "an animal with long ears that likes to hop", placeZh: "草地或家裡", placeEn: "on grass or at home", compareZh: "柔軟", compareEn: "soft", talkZh: "看見長耳朵時", talkEn: "when seeing long ears", distractor: "狗", distractorEn: "a dog" }
    ]
  },
  {
    theme: "自然天氣",
    items: [
      { zh: "太陽", en: "the sun", actionZh: "照亮白天", actionEn: "light up the day", clueZh: "白天在天空中發光發熱", clueEn: "shines and warms us in the daytime", placeZh: "天空", placeEn: "in the sky", compareZh: "明亮", compareEn: "bright", talkZh: "晴天出門時", talkEn: "when going out on a sunny day", distractor: "月亮", distractorEn: "the moon" },
      { zh: "雨滴", en: "a raindrop", actionZh: "從雲裡落下", actionEn: "fall from a cloud", clueZh: "下雨時從天空落下的小水珠", clueEn: "a small drop of water that falls from the sky", placeZh: "雨傘外面或地面", placeEn: "outside an umbrella or on the ground", compareZh: "圓圓的", compareEn: "round", talkZh: "聽見滴答聲時", talkEn: "when hearing a drip", distractor: "雪花", distractorEn: "a snowflake" },
      { zh: "風", en: "the wind", actionZh: "吹動葉子", actionEn: "move the leaves", clueZh: "看不見，但可以讓頭髮和樹葉動起來", clueEn: "cannot be seen, but can move hair and leaves", placeZh: "空氣中", placeEn: "in the air", compareZh: "輕輕的", compareEn: "gentle", talkZh: "風箏飛起來時", talkEn: "when a kite flies", distractor: "雨滴", distractorEn: "a raindrop" },
      { zh: "雲", en: "a cloud", actionZh: "飄在天空", actionEn: "float in the sky", clueZh: "天空中白白或灰灰的一團", clueEn: "a white or gray shape floating in the sky", placeZh: "天空", placeEn: "in the sky", compareZh: "蓬鬆", compareEn: "fluffy", talkZh: "躺著看天空時", talkEn: "when lying down to watch the sky", distractor: "太陽", distractorEn: "the sun" },
      { zh: "彩虹", en: "a rainbow", actionZh: "出現多種顏色", actionEn: "show many colors", clueZh: "雨後天空中彎彎的彩色弧線", clueEn: "a curved line of colors that may appear after rain", placeZh: "天空", placeEn: "in the sky", compareZh: "多彩", compareEn: "colorful", talkZh: "雨後放晴時", talkEn: "when the sky clears after rain", distractor: "雲", distractorEn: "a cloud" }
    ]
  },
  {
    theme: "顏色形狀",
    items: [
      { zh: "紅色", en: "red", actionZh: "找像蘋果的顏色", actionEn: "find an apple-like color", clueZh: "像蘋果或草莓的顏色", clueEn: "a color like an apple or a strawberry", placeZh: "色彩裡", placeEn: "among colors", compareZh: "醒目", compareEn: "bold", talkZh: "看到熟透的水果時", talkEn: "when seeing ripe fruit", distractor: "藍色", distractorEn: "blue" },
      { zh: "藍色", en: "blue", actionZh: "找像天空的顏色", actionEn: "find a sky-like color", clueZh: "像天空或海水的顏色", clueEn: "a color like the sky or the sea", placeZh: "色彩裡", placeEn: "among colors", compareZh: "清涼", compareEn: "cool", talkZh: "看到晴朗天空時", talkEn: "when seeing a clear sky", distractor: "黃色", distractorEn: "yellow" },
      { zh: "黃色", en: "yellow", actionZh: "找像香蕉的顏色", actionEn: "find a banana-like color", clueZh: "像香蕉或小鴨子的顏色", clueEn: "a color like a banana or a duckling", placeZh: "色彩裡", placeEn: "among colors", compareZh: "明亮", compareEn: "bright", talkZh: "看到香蕉時", talkEn: "when seeing a banana", distractor: "紅色", distractorEn: "red" },
      { zh: "圓形", en: "a circle", actionZh: "沿著圓弧畫一圈", actionEn: "trace around the curve", clueZh: "沒有角，像球或車輪的形狀", clueEn: "a shape with no corners, like a ball or wheel", placeZh: "圖形裡", placeEn: "among shapes", compareZh: "沒有角", compareEn: "without corners", talkZh: "看見車輪時", talkEn: "when seeing a wheel", distractor: "三角形", distractorEn: "a triangle" },
      { zh: "三角形", en: "a triangle", actionZh: "數一數角", actionEn: "count its corners", clueZh: "有三個角的形狀", clueEn: "a shape with three corners", placeZh: "圖形裡", placeEn: "among shapes", compareZh: "有三個角", compareEn: "with three corners", talkZh: "看見屋頂時", talkEn: "when seeing a roof", distractor: "圓形", distractorEn: "a circle" }
    ]
  },
  {
    theme: "數量分類",
    items: [
      { zh: "一顆蘋果", en: "one apple", actionZh: "數出一個", actionEn: "count one", clueZh: "只有一個的水果", clueEn: "one piece of fruit", placeZh: "水果籃裡", placeEn: "in a fruit basket", compareZh: "少", compareEn: "fewer", talkZh: "準備點心時", talkEn: "when preparing a snack", distractor: "兩顆蘋果", distractorEn: "two apples" },
      { zh: "兩塊積木", en: "two blocks", actionZh: "數出兩個", actionEn: "count two", clueZh: "可以疊在一起的兩個玩具", clueEn: "two toys that can be stacked", placeZh: "玩具盒裡", placeEn: "in a toy box", compareZh: "一對", compareEn: "a pair", talkZh: "蓋房子時", talkEn: "when building a house", distractor: "一塊積木", distractorEn: "one block" },
      { zh: "三顆球", en: "three balls", actionZh: "數出三個", actionEn: "count three", clueZh: "一起放在地上的三個圓球", clueEn: "three round balls on the floor", placeZh: "遊戲區裡", placeEn: "in the play area", compareZh: "比較多", compareEn: "more", talkZh: "準備遊戲時", talkEn: "when preparing a game", distractor: "一顆球", distractorEn: "one ball" },
      { zh: "大盒子", en: "a big box", actionZh: "放進較大的物品", actionEn: "put in a larger item", clueZh: "可以裝比較多東西的容器", clueEn: "a container that can hold more things", placeZh: "收納區", placeEn: "in the storage area", compareZh: "大", compareEn: "big", talkZh: "整理玩具時", talkEn: "when tidying toys", distractor: "小盒子", distractorEn: "a small box" },
      { zh: "小盒子", en: "a small box", actionZh: "放進較小的物品", actionEn: "put in a smaller item", clueZh: "適合裝小東西的容器", clueEn: "a container for small things", placeZh: "收納區", placeEn: "in the storage area", compareZh: "小", compareEn: "small", talkZh: "收好小玩具時", talkEn: "when putting away small toys", distractor: "大盒子", distractorEn: "a big box" }
    ]
  },
  {
    theme: "位置順序",
    items: [
      { zh: "盒子裡", en: "inside the box", actionZh: "找到藏起來的玩具", actionEn: "find a hidden toy", clueZh: "物品被容器包住的位置", clueEn: "a place surrounded by a container", placeZh: "容器內", placeEn: "inside a container", compareZh: "被包住", compareEn: "covered", talkZh: "打開收納盒時", talkEn: "when opening a storage box", distractor: "盒子外" },
      { zh: "桌子下", en: "under the table", actionZh: "找到低低的地方", actionEn: "find a low place", clueZh: "比桌面更低、在桌腳附近的位置", clueEn: "a place lower than the tabletop near the legs", placeZh: "桌子下面", placeEn: "below the table", compareZh: "低", compareEn: "low", talkZh: "玩具滾過去時", talkEn: "when a toy rolls away", distractor: "桌子上" },
      { zh: "椅子旁", en: "beside the chair", actionZh: "找到靠近椅子的地方", actionEn: "find a place near a chair", clueZh: "就在椅子側邊的位置", clueEn: "a place at the side of a chair", placeZh: "椅子側邊", placeEn: "beside the chair", compareZh: "靠近", compareEn: "near", talkZh: "坐下來以前", talkEn: "before sitting down", distractor: "椅子上" },
      { zh: "第一個", en: "the first one", actionZh: "先找到隊伍的開頭", actionEn: "find the beginning of a line", clueZh: "排隊時最前面的位置", clueEn: "the place at the front of a line", placeZh: "隊伍最前面", placeEn: "at the front of a line", compareZh: "最先", compareEn: "earliest", talkZh: "排隊輪流時", talkEn: "when taking turns in line", distractor: "最後一個" },
      { zh: "最後一個", en: "the last one", actionZh: "找到隊伍的結尾", actionEn: "find the end of a line", clueZh: "排隊時最尾巴的位置", clueEn: "the place at the end of a line", placeZh: "隊伍最後面", placeEn: "at the end of a line", compareZh: "最晚", compareEn: "latest", talkZh: "數完隊伍時", talkEn: "after counting a line", distractor: "第一個" }
    ]
  },
  {
    theme: "安全健康",
    items: [
      { zh: "肥皂", en: "soap", actionZh: "洗掉手上的髒東西", actionEn: "wash dirt from our hands", clueZh: "洗手時和水一起使用的清潔用品", clueEn: "a cleaning item used with water for handwashing", placeZh: "洗手台旁", placeEn: "beside the sink", compareZh: "滑滑的", compareEn: "slippery", talkZh: "回家洗手時", talkEn: "when washing hands after coming home", distractor: "蠟筆", distractorEn: "a crayon" },
      { zh: "安全帽", en: "a helmet", actionZh: "保護頭部", actionEn: "protect our head", clueZh: "騎車或滑步車時戴在頭上的保護用品", clueEn: "protective gear worn on the head when riding", placeZh: "頭上", placeEn: "on the head", compareZh: "堅固", compareEn: "strong", talkZh: "騎車以前", talkEn: "before riding", distractor: "圍巾", distractorEn: "a scarf" },
      { zh: "熱湯", en: "hot soup", actionZh: "先等它變涼", actionEn: "wait for it to cool", clueZh: "剛煮好、可能會燙嘴巴的食物", clueEn: "food that may burn our mouth when just cooked", placeZh: "餐桌上", placeEn: "on the table", compareZh: "燙", compareEn: "hot", talkZh: "吃飯以前", talkEn: "before eating", distractor: "冰水", distractorEn: "ice water" },
      { zh: "斑馬線", en: "a crosswalk", actionZh: "安全走到馬路另一邊", actionEn: "cross the street safely", clueZh: "過馬路時可以走的白色線條", clueEn: "the white lines where people cross a street", placeZh: "馬路上", placeEn: "on the street", compareZh: "清楚", compareEn: "clear", talkZh: "過馬路時", talkEn: "when crossing a street", distractor: "停車格", distractorEn: "a parking space" },
      { zh: "手肘", en: "an elbow", actionZh: "遮住咳嗽或打噴嚏", actionEn: "cover a cough or sneeze", clueZh: "手臂彎曲的地方，可以用來遮住口鼻附近", clueEn: "the bend in the arm that can cover a cough or sneeze", placeZh: "手臂中間", placeEn: "in the middle of the arm", compareZh: "彎彎的", compareEn: "bent", talkZh: "想咳嗽時", talkEn: "when needing to cough", distractor: "膝蓋", distractorEn: "a knee" }
    ]
  },
  {
    theme: "想像表達",
    items: [
      { zh: "火箭", en: "a rocket", actionZh: "飛向太空", actionEn: "fly into space", clueZh: "可以載人離開地面、往天空飛的交通工具", clueEn: "a vehicle that can carry people from the ground into space", placeZh: "想像的天空", placeEn: "an imaginary sky", compareZh: "高高的", compareEn: "high", talkZh: "想去太空時", talkEn: "when imagining a trip to space", distractor: "潛水艇", distractorEn: "a submarine" },
      { zh: "雲朵", en: "a cloud", actionZh: "變成有趣的形狀", actionEn: "turn into a fun shape", clueZh: "抬頭看時，可以想像成動物或城堡的白色形狀", clueEn: "a white shape that can look like an animal or castle", placeZh: "想像的天空", placeEn: "an imaginary sky", compareZh: "柔軟", compareEn: "soft", talkZh: "抬頭看天空時", talkEn: "when looking up at the sky", distractor: "山" },
      { zh: "月亮", en: "the moon", actionZh: "在夜空中發光", actionEn: "shine in the night sky", clueZh: "晚上天空中圓圓或彎彎的亮光", clueEn: "a round or curved light in the night sky", placeZh: "想像的夜空", placeEn: "an imaginary night sky", compareZh: "安靜", compareEn: "quiet", talkZh: "睡覺前看夜空時", talkEn: "when looking at the night sky before bed", distractor: "太陽" },
      { zh: "寶箱", en: "a treasure chest", actionZh: "收藏特別的東西", actionEn: "keep something special", clueZh: "故事裡可以裝秘密或寶物的箱子", clueEn: "a box in stories that can hold secrets or treasure", placeZh: "想像的島上", placeEn: "on an imaginary island", compareZh: "神秘", compareEn: "mysterious", talkZh: "找到秘密地圖時", talkEn: "when finding a secret map", distractor: "書包" },
      { zh: "小龍", en: "a little dragon", actionZh: "用想像力說故事", actionEn: "tell a story with imagination", clueZh: "故事裡可能會噴火或交朋友的角色", clueEn: "a story character that may breathe fire or make friends", placeZh: "想像的城堡", placeEn: "an imaginary castle", compareZh: "勇敢", compareEn: "brave", talkZh: "編故事的時候", talkEn: "when making up a story", distractor: "小兔子" }
    ]
  }
];

const TEMPLATES = [
  {
    type: "point",
    build: (item, age) => age === "3-4"
      ? [`哪一樣可以${item.actionZh}？`, `Which thing helps us ${item.actionEn}?`]
      : [`看看提示：${item.clueZh}。你覺得是哪一樣？`, `Which thing matches this clue: ${item.clueEn}?`]
  },
  {
    type: "choose",
    build: (item, age) => age === "3-4"
      ? [`${item.zh}和${item.distractor}，哪一個可以${item.actionZh}？`, `Which one can we use to ${item.actionEn}?`]
      : [`如果要${item.actionZh}，你會在${item.zh}和${item.distractor}中選哪一個？`, `If we want to ${item.actionEn}, which one would you choose?`]
  },
  {
    type: "sort",
    build: (item, age) => age === "3-4"
      ? [`${item.zh}要放在哪裡？`, `Where does ${item.en} belong?`]
      : [`想一想：${item.zh}放在什麼地方最方便？`, `Where would ${item.en} be easiest to use?`]
  },
  {
    type: "act",
    build: (item, age) => age === "3-4"
      ? [`請做做看：怎麼${item.actionZh}？`, `Can you show how to ${item.actionEn}?`]
      : [`不用真的拿東西，請用動作演示如何${item.actionZh}。`, `Use pretend actions to show how to ${item.actionEn}.`]
  },
  {
    type: "talk",
    build: (item, age) => age === "3-4"
      ? [`看到${item.zh}，你會想到什麼時候？`, `When do you think of ${item.en}?`]
      : [`請說說看，${item.zh}和你的生活有什麼關係？`, `How does ${item.en} connect with your life?`]
  },
  {
    type: "compare",
    build: (item, age) => age === "3-4"
      ? [`和${item.distractor}比一比，哪一個比較${item.compareZh}？`, `Which one is more ${item.compareEn}?`]
      : [`比較${item.zh}和${item.distractor}，你觀察到哪一個比較${item.compareZh}？`, `Compare the two. Which one seems more ${item.compareEn}?`]
  },
  {
    type: "imagine",
    build: (item, age) => age === "3-4"
      ? [`如果${item.zh}會說話，你想對它說什麼？`, `If ${item.en} could talk, what would you say?`]
      : [`想像${item.zh}有一個小任務，你會請它做什麼？`, `Imagine ${item.en} has a small job. What would you ask it to do?`]
  }
];

function readOriginalCards() {
  const readablePath = fs.existsSync(sourcePath) ? sourcePath : legacyPath;
  const cards = JSON.parse(fs.readFileSync(readablePath, "utf8")).map(repairOriginalCard);
  if (!Array.isArray(cards) || cards.length !== 500) throw new Error("原始資料必須正好包含 500 張卡片。");
  return cards;
}

function buildNewCards(age) {
  const cards = [];
  for (const theme of THEME_SPECS) {
    for (const item of theme.items) {
      for (const template of TEMPLATES) {
        let [promptZh, promptEn] = template.build(item, age);
        if (theme.theme === "位置順序" && template.type === "sort") {
          promptZh = `玩具要放在哪裡，才會${item.compareZh === "被包住" ? "被盒子圍住" : item.compareZh === "低" ? "比桌面低" : item.compareZh === "靠近" ? "在椅子旁邊" : item.compareZh === "最先" ? "排在隊伍開頭" : "排在隊伍結尾"}？`;
          promptEn = item.compareEn === "covered"
            ? "Which place keeps a toy surrounded by a box?"
            : item.compareEn === "low"
              ? "Which place is lower than the tabletop?"
              : item.compareEn === "near"
                ? "Which place is next to a chair?"
                : item.compareEn === "earliest"
                  ? "Which place starts a line?"
                  : "Which place ends a line?";
        }
        const openAnswer = template.type === "imagine";
        cards.push({
          id: `N${age.replace("-", "")}-${String(cards.length + 1).padStart(3, "0")}`,
          age,
          theme: theme.theme,
          type: template.type,
          prompt_zh: promptZh,
          prompt_en: promptEn,
          answer_zh: openAnswer ? "孩子的想法都可以。" : template.type === "sort" ? `${item.placeZh}。` : template.type === "talk" ? `${item.talkZh}等。` : `${item.zh}。`,
          answer_en: openAnswer ? "Any idea is welcome." : template.type === "sort" ? `${item.placeEn}.` : template.type === "talk" ? `For example, ${item.talkEn}.` : `${item.en}.`,
          parent_tip: openAnswer ? `鼓勵孩子自由想像，不必追求固定答案；可以追問：「還有別的可能嗎？」` : `請讓孩子先回答，再用實物、動作或圖畫把「${item.zh}」和生活經驗連起來。`,
          illustration: `${theme.theme}主題的${item.zh}與簡單生活情境，原創扁平圖示風格`
        });
      }
    }
  }
  if (cards.length !== 350) throw new Error(`${age} 新題數量錯誤：${cards.length}。`);
  return cards;
}

function buildDecks(originalCards) {
  const ages = ["3-4", "4-5"];
  const deckDir = path.join(dataDir, "decks");
  fs.mkdirSync(path.join(dataDir, "legacy"), { recursive: true });
  fs.mkdirSync(deckDir, { recursive: true });
  const manifest = { version: 1, deckSize: 200, decks: [] };

  for (const age of ages) {
    const ageCards = originalCards.filter((card) => card.age === age).concat(buildNewCards(age));
    if (ageCards.length !== 600) throw new Error(`${age} 應有 600 張，實際是 ${ageCards.length} 張。`);
    for (let deckIndex = 0; deckIndex < 3; deckIndex += 1) {
      const deckNumber = String(deckIndex + 1).padStart(2, "0");
      const deckId = `${age.replace("-", "")}-${deckNumber}`;
      const file = `decks/age-${age}-${deckNumber}.json`;
      const deckCards = ageCards.slice(deckIndex * 200, (deckIndex + 1) * 200).map((card, cardIndex) => ({
        ...card,
        deck_id: deckId,
        deck_order: cardIndex + 1
      }));
      fs.writeFileSync(path.join(dataDir, file), `${JSON.stringify(deckCards, null, 2)}\n`);
      manifest.decks.push({
        id: deckId,
        age,
        name: `第 ${deckIndex + 1} 組｜${age === "3-4" ? "小小發現" : "勇敢探索"}`,
        file,
        count: deckCards.length
      });
    }
  }

  fs.writeFileSync(path.join(dataDir, "decks.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  if (fs.existsSync(sourcePath) && !fs.existsSync(legacyPath)) fs.renameSync(sourcePath, legacyPath);
  return manifest;
}

const originalCards = readOriginalCards();
const manifest = buildDecks(originalCards);
// Keep a 500-card compatibility response for browsers still running the pre-deck app.
fs.writeFileSync(sourcePath, `${JSON.stringify(originalCards, null, 2)}\n`);
console.log(`Built ${manifest.decks.length} decks, ${manifest.decks.reduce((sum, deck) => sum + deck.count, 0)} cards total.`);
