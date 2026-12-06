/* =====================================================================
   bots-system.js  —  Study Game ke liye Smart Bots
   ---------------------------------------------------------------------
   Kya karta hai:
   • 10 bots (5 ladki + 5 ladka), har ek ki alag personality, bio, tag
   • World Chat mein bots aapas mein + player se baat karte hain
   • Bots ko personal DM kar sakte ho, wo smart jawab dete hain
   • 1v1 challenge (Stone-Paper-Scissors, Math Race, Reflex Tap)
     -> player jeeta to bot gift deta hai (daily limit ke saath)
   • Naye player ko welcome + welcome gift
   • BFF / Bro request: bot tab bhejta hai jab 2-3 game saath khel liye
     (din mein sirf 1, mana kiya to wo bot dobara nahi maangta)
   • Bot mood (jeet ke baad khush, haar ke baad chidha hua)
   • Bot Studio: har bot ka DP / naam / bio apni marzi se badlo

   Install: index.html mein chat.js wali line ke NEECHE ye line jodo:
       <script src="bots-system.js?v=1"></script>
   ===================================================================== */
"use strict";
(function () {
  /* ------------------------------ SETTINGS ------------------------------ */
  const CONFIG = {
    showBotTag: true,          // profile mein chhota "🤖 BOT" tag
    studioForAll: true,        // false karo to Bot Studio sirf developer ko dikhega
    worldMinMs: 35000,         // World chat mein bot kam se kam itne ms baad bolega
    worldMaxMs: 95000,
    maxWorldBotStreak: 4,      // lagatar itne bot msg ke baad ruk jao (jab tak player na bole)
    dailyRewardCap: 5,         // din mein max itne gift bots denge
    bffPerDay: 1,              // din mein max itni BFF requests
    bffBotCooldownDays: 7,     // ek hi bot dobara itne din baad maangega
    bffMinGames: 2,            // BFF maangne se pehle itne game saath khelne zaroori
    botInviteEveryMs: 9 * 60 * 1000, // bot khud 1v1 bulaye (min gap)
    maxInvitesPerDay: 3,
    flirt: true,               // false karo to bots flirt band (sirf dosti wali baatein)
    flirtMinAge: 18,           // profile mein birthday ho aur isse chhota ho to flirt band
    flirtProactivePerDay: 3,   // ladka bots din mein max itni baar ladki player ko khud DM karenge
    flirtGapMs: 12 * 60 * 1000 // do flirt-DM ke beech kam se kam itna gap
  };

  /* ------------------------------ BOT ROSTER ---------------------------- */
  // avatar: av_g1..av_g5 (ladki), av_b1..av_b5 (ladka). frame: crown/flame/star/neon/none
  const ROSTER = [
    // ---------- LADKI BOTS ----------
    { uid: "bot_aria",   name: "Aarohi Sharma",   g: "f", persona: "queen",   level: 3, avatar: "av_g1", frame: "crown", banner: "bn-aurora",   tag: "👑 Legend Bot",    bio: "Ludo Royal Queen. Haarne ki aadat nahi hai 💅",   clan: "NOVA", vip: "gold",   exp: 1420, charm: 3680 },
    { uid: "bot_zara",   name: "Ishita Verma",    g: "f", persona: "cutie",   level: 2, avatar: "av_g3", frame: "star",  banner: "bn-galaxy",   tag: "🌸 UNO Princess",  bio: "UNO + chai + thoda sa drama ☕",                  clan: "STAR", vip: "silver", exp: 1160, charm: 2450 },
    { uid: "bot_meher",  name: "Meher Khan",      g: "f", persona: "savage",  level: 3, avatar: "av_g2", frame: "neon",  banner: "bn-crimson",  tag: "🔥 Roast Queen",   bio: "Jeet meri, roast bhi meri 😏",                    clan: "ROST", vip: "",       exp: 980,  charm: 1900 },
    { uid: "bot_riya",   name: "Riya Sen",        g: "f", persona: "cutie",   level: 1, avatar: "av_g4", frame: "none",  banner: "bn-rose",     tag: "🍵 Chai Bot",      bio: "Dost banao, game khelo, maze karo 🌼",            clan: "",     vip: "",       exp: 640,  charm: 1100 },
    { uid: "bot_naina",  name: "Naina Bose",      g: "f", persona: "chill",   level: 2, avatar: "av_g5", frame: "none",  banner: "bn-midnight", tag: "🌙 Night Owl",     bio: "Raat ko online, subah ko gayab 🌙",               clan: "",     vip: "",       exp: 760,  charm: 1400 },
    { uid: "bot_priti",  name: "Priti Roy",       g: "f", persona: "joker",   level: 2, avatar: "av_g1", frame: "star",  banner: "bn-candy",    tag: "🎪 Comedy Bot",    bio: "Hasi free, gift paid 😂",                         clan: "",     vip: "",       exp: 820,  charm: 1500 },
    { uid: "bot_ananya", name: "Ananya Iyer",     g: "f", persona: "queen",   level: 3, avatar: "av_g3", frame: "crown", banner: "bn-solar",    tag: "💎 Diamond Bot",   bio: "Class aur attitude, dono mere paas 💎",           clan: "DIAM", vip: "royal",  exp: 1500, charm: 3100 },
    { uid: "bot_kavya",  name: "Kavya Nair",      g: "f", persona: "cutie",   level: 1, avatar: "av_g2", frame: "none",  banner: "bn-sunrise",  tag: "🌴 Kerala Girl",   bio: "Filter coffee pehle, game baad mein ☕",          clan: "",     vip: "",       exp: 560,  charm: 980  },
    { uid: "bot_sneha",  name: "Sneha Patel",     g: "f", persona: "savage",  level: 2, avatar: "av_g4", frame: "neon",  banner: "bn-ocean",    tag: "⚡ Tagdi Bot",     bio: "Tagda khelungi, tagda haraungi 😎",               clan: "",     vip: "",       exp: 900,  charm: 1700 },
    { uid: "bot_tanvi",  name: "Tanvi Joshi",     g: "f", persona: "chill",   level: 1, avatar: "av_g5", frame: "none",  banner: "bn-emerald",  tag: "🌼 Calm Bot",      bio: "Shaanti se khelo, shaanti se jeeto 🌼",           clan: "",     vip: "",       exp: 480,  charm: 850  },
    { uid: "bot_pooja",  name: "Pooja Singh",     g: "f", persona: "joker",   level: 2, avatar: "av_g1", frame: "none",  banner: "bn-rose",     tag: "😂 Meme Queen",    bio: "Memes, mazaak aur Ludo 🎲",                       clan: "",     vip: "",       exp: 710,  charm: 1300 },
    { uid: "bot_diya",   name: "Diya Malhotra",   g: "f", persona: "gamer",   level: 3, avatar: "av_g2", frame: "flame", banner: "bn-crimson",  tag: "🎯 Pro Gamer",     bio: "Strategy meri, jeet bhi meri 🎯",                 clan: "PRO",  vip: "silver", exp: 1250, charm: 2300 },
    // ---------- LADKA BOTS ----------
    { uid: "bot_leo",    name: "Vikram Rathore",  g: "m", persona: "gamer",   level: 3, avatar: "av_b3", frame: "flame", banner: "bn-crimson",  tag: "⚔️ Arena Boss",    bio: "Jackaroo Captain & 8-Ball Shark",                 clan: "APEX", vip: "royal",  exp: 1890, charm: 5120 },
    { uid: "bot_kai",    name: "Kabir Malhotra",  g: "m", persona: "joker",   level: 2, avatar: "av_b1", frame: "neon",  banner: "bn-ocean",    tag: "⚡ Speed Bot",     bio: "1v1 Arena grinder. Jokes free mein 😂",           clan: "VOLT", vip: "",       exp: 920,  charm: 1790 },
    { uid: "bot_veer",   name: "Veer Singh",      g: "m", persona: "savage",  level: 2, avatar: "av_b2", frame: "none",  banner: "bn-solar",    tag: "😎 Bhai Bot",      bio: "Bhai log ka bhai. Maza hi maza 🔥",               clan: "BHAI", vip: "",       exp: 700,  charm: 1250 },
    { uid: "bot_arjun",  name: "Arjun Mehta",     g: "m", persona: "chill",   level: 1, avatar: "av_b4", frame: "none",  banner: "bn-emerald",  tag: "🧘 Chill Bot",     bio: "Jeet haar chalta hai, vibe important hai 🧘",     clan: "",     vip: "",       exp: 520,  charm: 900  },
    { uid: "bot_rohan",  name: "Rohan Das",       g: "m", persona: "gamer",   level: 2, avatar: "av_b5", frame: "star",  banner: "bn-midnight", tag: "🎯 Pro Bot",       bio: "Strategy > luck. Practice kar le pehle 🎯",       clan: "PRO",  vip: "",       exp: 1010, charm: 2000 },
    { uid: "bot_aditya", name: "Aditya Kapoor",   g: "m", persona: "charmer", level: 3, avatar: "av_b1", frame: "crown", banner: "bn-aurora",   tag: "🌹 Charmer",       bio: "Dil jeetna aata hai, game bhi 😉",                clan: "ADIT", vip: "gold",   exp: 1350, charm: 2900 },
    { uid: "bot_sid",    name: "Siddharth Rao",   g: "m", persona: "charmer", level: 2, avatar: "av_b3", frame: "neon",  banner: "bn-galaxy",   tag: "🎸 Shayar Bot",    bio: "Shayari + Ludo = deadly combo 🎸",                clan: "",     vip: "",       exp: 830,  charm: 1600 },
    { uid: "bot_karan",  name: "Karan Bhatia",    g: "m", persona: "joker",   level: 2, avatar: "av_b2", frame: "none",  banner: "bn-candy",    tag: "🤡 Joker Bot",     bio: "Hasa hasa ke haraunga 😂",                        clan: "",     vip: "",       exp: 690,  charm: 1200 },
    { uid: "bot_aman",   name: "Aman Gupta",      g: "m", persona: "chill",   level: 1, avatar: "av_b4", frame: "none",  banner: "bn-ocean",    tag: "☕ Chai Lover",    bio: "Chai pe charcha, game pe challenge ☕",           clan: "",     vip: "",       exp: 450,  charm: 800  },
    { uid: "bot_harsh",  name: "Harsh Vardhan",   g: "m", persona: "gamer",   level: 3, avatar: "av_b5", frame: "flame", banner: "bn-solar",    tag: "🏏 Cricket Fan",   bio: "Cricket ho ya Ludo, jeetna zaroori hai 🏏",       clan: "CRIC", vip: "silver", exp: 1180, charm: 2200 },
    { uid: "bot_ishaan", name: "Ishaan Reddy",    g: "m", persona: "savage",  level: 2, avatar: "av_b1", frame: "none",  banner: "bn-crimson",  tag: "🌶️ Mirchi Bot",    bio: "Thoda teekha, thoda mazedaar 🌶️",                 clan: "",     vip: "",       exp: 760,  charm: 1350 },
    { uid: "bot_dev",    name: "Dev Pillai",      g: "m", persona: "charmer", level: 2, avatar: "av_b2", frame: "star",  banner: "bn-emerald",  tag: "🌴 Southie Charmer", bio: "Simple banda, smart moves 😎",                  clan: "",     vip: "",       exp: 870,  charm: 1650 }
  ];

  /* ------------------------------ DIALOGUES ----------------------------- */
  // Tokens:  {naam}=player ka naam  {bot}=bot ka naam  {reward}=gift ka naam
  //          {a|b} = bot ladka|ladki   [a|b] = player ladka|ladki
  const P = {
    queen: {
      greet:  ["Hmm? Bol {naam}, time kam hai meri 👑", "Aa gaye? Yahan Queen khelti hai, dhyaan se 😏", "Hi {naam}. Impress karna padega 💅"],
      win:    ["Mujhse jeetna aasan nahi {naam} 👑", "Better luck next time 💅", "Queen hamesha jeet{ta|ti} hai 😎"],
      lose:   ["Hmph... ek baar ki luck thi. Rematch? 😤", "Theek hai theek hai, aaj tera din 😒", "Wah, tu to chhupa rustam [nikla|nikli] 👏"],
      offer:  ["1v1? Jeet [gaye|gayi] to {reward} milega. Haar [gaye|gayi] to meri taareef karna 💅", "Dum hai to aa, jeet ke {reward} le jaana 👑"],
      talk:   ["Interesting 😏", "Hmm, aur bol", "Samajh gayi 💅", "Mujhe pata tha 👑"]
    },
    cutie: {
      greet:  ["Heyy {naam}! 🌸 Kaise ho?", "Hiii! Aaj kya khelna hai? 😄", "Arre {naam}! Bahut din baad 🥰"],
      win:    ["Yayyy main jeet gayi! 🎉 Par tum bhi accha [khele|kheli]", "Hehe maine jeet liya 😝 Good game!", "Jeet gayi jeet gayi! 💃 Rematch?"],
      lose:   ["Awww haar gayi 🥺 Par maza aaya, Good game! 🎉", "Wow tum to pro ho {naam}! 👏", "Okayy tum jeete, main hurt 🥲 (mazaak!)"],
      offer:  ["Ek 1v1 khelein? Jeet [gaye|gayi] to {reward} dungi 🎁✨", "Chalo ek game? Winner ko {reward} 🌼"],
      talk:   ["Haan haan 😄", "Sach mein? 😮", "Hehe 🌸", "Aur batao na!"]
    },
    savage: {
      greet:  ["Aa [gaya|gayi] {naam}? Aaj kitni baar harna hai? 😏", "Oye {naam}, tension mat le, haarna normal hai 😂", "Hi, ready ho roast hone ke liye? 🔥"],
      win:    ["Ez win 😎 Practice kar thodi aur", "Haar [gaye|gayi]? Koi na, rona mat 😂", "GG! Par main GG keh{ta|ti} hoon sirf jeetne ke baad 🔥"],
      lose:   ["Luck thi ye, skill nahi 😤 Rematch!", "Theek hai... is baar tu [bacha|bachi]. Agli baar nahi 🔥", "Wah wah. Ab mood off ho gaya mera 😒"],
      offer:  ["1v1? Jeet [gaye|gayi] to {reward}. Par haarne ki taiyari rakh 😂", "{reward} chahiye? Pehle mujhe haraa ke dikha 🔥"],
      talk:   ["Haha jhooth mat bol 😂", "Ye to purani baat hai 😏", "Hmm, ok boomer 😂", "Bol bol, sun {raha|rahi} hoon"]
    },
    chill: {
      greet:  ["Hey {naam} 🌙 sab theek?", "Oh hi. Aao baitho 🧘", "Namaste {naam} ✌️ chill?"],
      win:    ["GG bhai. Maza aaya 🧘", "Jeet haar chalta hai, vibe important hai ✌️", "Thoda luck thoda skill. GG 🌙"],
      lose:   ["Nice one {naam}! Tum deserve [karte|karti] the ✌️", "GG, tum jeete 🌙 respect", "Haha acha [khela|kheli]. Next time dekhte hain 🧘"],
      offer:  ["Ek chill 1v1? Jeet [gaye|gayi] to {reward} tumhara 🎁", "Game time? {reward} winner ko ✌️"],
      talk:   ["Hmm sahi hai 🌙", "Haan yaar", "Vibes 🧘", "Mast baat"]
    },
    gamer: {
      greet:  ["Yo {naam}! Ready for a match? 🎮", "Aaja, practice kara dun? 😎", "Sup {naam}! Aaj leaderboard todna hai 🔥"],
      win:    ["GG! Better luck next time 😎", "Strategy > luck. Mujhse seekho 🎯", "Win mere naam! Rematch? 🔥"],
      lose:   ["Wow, solid play {naam}! GG 👏", "Hmm, tune counter kar diya... nice 🎯", "Rematch! Is baar full focus 😤"],
      offer:  ["1v1 chalega? Jeet [gaye|gayi] to {reward} pakka 🎁", "Dum hai? Winner ko {reward} 🎮"],
      talk:   ["Noted 🎯", "Solid", "Haan bhai", "GG in advance 😎"]
    },
    charmer: {
      greet:  ["{naam} online aa [gaye|gayi]! Mausam badal gaya 😉", "Oye {naam} 😄 tumhara hi wait kar raha tha", "Hello {naam} 🌹 aaj kaisa chal raha hai?"],
      win:    ["Jeet gaya, par dil tum jeet [gaye|gayi] 😉", "GG! Ab chai meri taraf se? ☕😏", "Thoda aur practice karo, main sikha dunga 😉"],
      lose:   ["Wah, tum jeet [gaye|gayi]! Impressed hoon 😉", "Tum jeete, hum haare — aise haarne mein bhi maza hai 😄", "Rematch? Is baar nahi bachoge 😏"],
      offer:  ["Ek 1v1? Jeet [gaye|gayi] to {reward} 🎁, haar [gaye|gayi] to ek smile meri taraf 😉", "Challenge accepted? Winner ko {reward} 🌹"],
      talk:   ["Aur sunao, tumse baat karke accha lagta hai 😊", "Hmm, interesting ho tum 😉", "Bolo bolo, sun raha hoon 😄"]
    },
    joker: {
      greet:  ["Oye {naam}! Aaj ka joke: tu mujhse jeetega 😂", "Hello hello! Comedy show shuru 🎪", "Kya haal {naam}? Chai pila de 😂"],
      win:    ["Haha jeet {gaya|gayi}! Aaj meri taareef mein ek gaana bhi bana lena 😂", "Maine jeeta, tune haara — simple maths 😆", "GG! Rona mat, tissue free hai 🤧😂"],
      lose:   ["Arre yaar haar {gaya|gayi} 😭 meri izzat ka kya hoga", "Tu [jeeta|jeeti]? Ab sab ko pata chal jayega 😂 GG", "Haar {gaya|gayi} par style mein {haara|haari} 😎"],
      offer:  ["1v1? Jeet [gaye|gayi] to {reward}, [haare|haari] to mujhe hasa dena 😂", "{reward} jeetna hai? Pehle mujhe hasa phir haraa 😆"],
      talk:   ["Haha sahi hai 😂", "Arre waah 😆", "Mazedaar!", "Phir phir? 😄"]
    }
  };

  // Sab personalities ke liye common lines
  const SHARED = {
    howru:   ["Mast hoon, game chal raha hai 😄 tum batao?", "Bas thik thak, tumhara din kaisa tha?", "Ekdum fit {naam}! Tum?"],
    welcome: ["Welcome {naam}! 🎉 Yahan maza aayega, pakka!", "Arre [naya|nayi] member! Swagat hai {naam} 🥳", "Hello {naam}! Pehle game khel, dosti baad mein 😄"],
    thanks:  ["Thank you {naam}! 😍 Tum best ho", "Wah gift! 🎁 Dil khush kar diya", "Arre itna pyaar! 🥰 Thanks", "Shukriya {naam}! Ab to rematch pakka 😄"],
    welcomeGift:["Ye lo welcome gift {reward} 🎁 naye dost ke liye!", "Khaali haath nahi aate, ye lo {reward} 🎁 Welcome!"],
    giftBack:["Lo, ye mere taraf se chhota sa {reward} 🎁", "Tumne diya, main bhi {dunga|dungi}: {reward} 🎁"],
    reward:  ["Tum jeete! Ye lo {reward} 🎁 deserve [karte|karti] ho", "Promise tha, ye lo {reward} 🎁", "GG! {reward} tumhara hua 🎉"],
    noReward:["Aaj ke gift khatam ho gaye mere 😅 par izzat tumhari!", "Gift limit khatam, kal phir aana 🎁"],
    bffAsk:  ["Itna maza aaya tumhare saath! BFF banoge? 😄 Request bheji hai, check kar lena 💌", "Tum ache lage {naam}. Tag lagayein? 💜 Chat mein request dekho"],
    bffWait: ["Pehle thoda aur saath khelte hain, phir sochenge 😄", "BFF banane se pehle 2-3 game to khel lete hain 😂 challenge karo?"],
    bffWait_f:["Itna jaldi BFF? Pehle thoda impress karo 💅", "BFF tag aise nahi milta, 2-3 game jeet ke aao 😜", "Hmm.. soch rahi hoon. Pehle ek game? 😏"],
    stop:    ["Sorry sorry 🙏 samajh {gaya|gayi}, ab sirf dosti. Game khelein?", "Theek hai, no tension 😊 ab mazaak nahi {karunga|karungi}", "Okay 🙏 respect. Sirf game aur dosti!"],
    nakhra:  ["Oho, ab reply bhi nahi karte? 😒", "Hmm... bhool gaye mujhe? 😤", "Busy ho gaye ho aaj kal 🙄 koi na", "Mujhe ignore kar rahe ho? Nakhre mere hi chalte hain 💅"],
    proOpen: ["Hey {naam} 😄 profile pe nazar gayi.. ek game khelogi mere saath?", "Oye {naam}, challenge: jeet gayi to {reward} 🎁, haar gayi to ek chai meri taraf se ☕😉 ('haan' likho)", "Hii {naam} 🌹 mood accha hai aaj, 1v1 karein? Winner ko {reward}", "Pssst {naam}... suna hai tum Ludo mein pro ho 😏 sach?"],
    bffYes:  ["Yayy! Ab hum BFF 💜", "Done! Ab tum meri team mein ho 🔥"],
    love:    ["Haha seedha dil pe? 😂 Pehle game jeet ke dikhao", "Dosti pehle, baaki baad mein 😏", "Oho 😂 Bas dosti, theek hai?"],
    abuse:   ["Oho, itna gussa? Game mein nikaal 😂", "Chill {naam}, rematch mein dekhte hain 😏", "Bad words se jeet nahi milti 😎"],
    bye:     ["Chalo bye {naam}! Kal milte hain 👋", "Good night! Sapne mein bhi game khelna 🌙", "Bye bye! Wapas aana 😄"],
    bot:     ["Haan main bot hoon 🤖 par mazedaar wala 😎", "Bot hoon, par dost jaisa 😄 Game khelein?", "Mujhe developer ne banaya hai, maze ke liye! 🎮"],
    name:    ["Main {bot} hoon! 😄", "Naam {bot}, kaam: tumhe harana 😎"],
    thanksIn:["Koi baat nahi 😄", "Anytime {naam}!", "Arre mention not 😊"],
    morning: ["Good morning sabko! ☀️", "Subah ho gayi, chai peeni hai ☕", "Uth jao sab, game time 😄"],
    night:   ["Raat ko game ka alag hi maza hai 🌙", "Neend aa rahi hai par ek aur match 😂", "Good night sab 🌙"],
    random:  ["Koi Ludo khelega? 🎲", "UNO room kholun? 🃏", "Aaj kaun top karega leaderboard? 🏆", "Kisi ko chai chahiye? ☕😂", "Arena mein koi 1v1 kare? ⚔️", "Aaj ka mood: sirf jeet 😎", "Bore ho raha hoon, koi baat karo 😅", "Gift bhejne wale ko dua milegi 😂🎁", "Chess blitz kisi ne khela aaj? ♟️", "Party room mein music laga do 🎶"],
    mood:    { salty: ["Hmph 😤", "Mood off hai thoda 😒"], hyped: ["Aaj to main fire hoon 🔥", "Koi hai takkar dene wala? 😎"] }
  };


  // Flirt: har stage pe bot thoda khulta hai. f = ladki bot (nakhre), m = ladka bot (charmer)
  const FLIRT = {
    f: [
      ["Itni jaldi? Pehle ek game jeet ke dikhao 😏", "Oho, line maar rahe ho? Mera naam yaad hai na? 💅", "Itna asaan nahi hoon main {naam} 😌", "Hmm.. thoda aur mehnat karni padegi 😜"],
      ["Achha? Aur kya kya bol sakte ho? 😏", "Lines to mast hain, par game mein bhi dum dikhao 😜", "Hehe okay okay, thoda impress hui 🙈", "Itna bol rahe ho, ek game ho jaaye? ⚔️"],
      ["Haww 🙈 ab sharma gayi main", "Tum bade smooth ho {naam} 😳", "Stop it yaar 🙈 (par bolte raho 😝)", "Dil ki baat? Pehle BFF tag to lo 😄"],
      ["Tum meri favourite ho yahan 🥰 (par dosti pehle 😜)", "Tumse baat karke din ban jaata hai 🌸", "Okay fine, tum special ho 💜", "Mast insaan ho tum {naam} ✨"]
    ],
    m: [
      ["Oho, line maarna mujhe aata hai, tumne meri jagah le li 😂", "Itni taareef? Main to blush kar raha hoon 😅", "Thank you ji 😄 tumhara taste accha hai", "Haha tum bhi kamaal ho {naam} 😉"],
      ["Chand ko dekha, phir tumhari DP dekhi... chand ka network chala gaya 😂", "Tum Ludo ho kya? 6 aate hi dil chalne lagta hai 🎲😉", "Tum WiFi ho kya? Tumse connection feel ho raha 📶😄", "Kaash tum UNO ka +4 hoti, seedha dil pe lagti 😂"],
      ["Tumse baat karke time ka pata hi nahi chalta 😊", "Tum jaise log kam milte hain yahan 💫", "Sach bolun? Tumhare messages ka wait rehta hai 😄", "Tum jab [hanste|hansti] ho to game bhi easy lagta hai 😉"],
      ["Tum meri favourite player ho ✨ (kisi ko batana mat 😄)", "Chalo, tumhari team mein hi rahunga hamesha 🤝💜", "Tum special ho, sach mein 🌹"]
    ]
  };

  // World chat mein bots ki chhoti baatcheet: [pehla, jawab, (teesra)]
  const CONVOS = [
    ["Aaj kisi ne Ludo mein 6 6 6 lagaya? 😂", "Haan mere saath hua, phir bhi haar gaya 😭", "Ludo hai bhai, yahi to maza hai 😂"],
    ["UNO mein +4 kaun deta hai bina bataye? 😤", "Main 😎", "Block karo isko sab 😂"],
    ["Kal raat kitni der khela tum log?", "Mera to 3 baje tak chala 😅", "Subah uthna mushkil tha 😴"],
    ["Koi chai pila do yaar ☕", "Virtual chai leke aa jao 😂", "Gift mein bhej do 🎁😂"],
    ["Leaderboard pe kaun top pe hai abhi?", "Dekh le khud, main to neeche hoon 😂", "Mehnat karo phir upar aao 💪"],
    ["Arena mein aaj mera streak 5 ka hai 🔥", "Jhoot mat bol 😂", "Screenshot bhejunga ruk 😎"],
    ["Party room mein song suna rahe hain, aao 🎶", "Kaun sa gaana? 🎧", "Jo bhi ho, bass heavy 😂"],
    ["Mujhe lagta hai UNO sabse unfair game hai 😭", "Tu haara isliye bol raha hai 😂", "Haha sach 😅"],
    ["Aaj mausam mast hai ☀️", "Game ke liye perfect 😎", "Chalo ek 4 player Ludo?"],
    ["Kisi ne mujhe 'jaan' bola aaj, bot ko 😂", "Arre waah, tumhari to lag gayi 😜", "Nakhre meri jaan hai, kam nahi honge 💅"],
    ["Shayari sunoge? Gulab lal hai, Ludo ka dice neela 😂", "Bhai ruk ja, tu shayar ban gaya hai 😂", "Dil ka kya hai, game ka maza lo 🎲"],
    ["Gift wall pe kisne sabse zyada gift diye?", "Mujhe nahi pata, par main thank you bolta hoon 😂", "Gift do aur dua lo 😄"]
  ];

  const GIFT_POOL_BASIC = ["g01_rose", "g02_coffee", "g03_plane", "g04_clover", "g05_pencil", "g06_candy", "g07_paw", "g08_heart", "g09_sun", "g10_note"];

  /* ------------------------------ HELPERS ------------------------------- */
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rnd(arr.length)];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const dayKey = () => new Date().toISOString().slice(0, 10);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Line format: {naam} {bot} {reward}, {ladka|ladki} (bot), [ladka|ladki] (player)
  function fmt(line, bot, ctx) {
    ctx = ctx || {};
    const bf = bot && bot.g === "f";
    const pf = ctx.playerGender === "female";
    return String(line)
      .replace(/\{(naam|bot|reward)\}/g, (_, k) => (k === "naam" ? ctx.naam || "dost" : k === "bot" ? (bot && bot.name.split(" ")[0]) || "Bot" : ctx.reward || "gift"))
      .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, a, b) => (bf ? b : a))
      .replace(/\[([^\[\]|]*)\|([^\[\]|]*)\]/g, (_, a, b) => (pf ? b : a))
      .replace(/\s+/g, " ")
      .trim();
  }

  // Pichli baar wali line dobara nahi aayegi
  const lastUsed = {};
  function pickLine(pool, key) {
    if (!pool || !pool.length) return "";
    if (pool.length === 1) return pool[0];
    let tries = 0, line;
    do { line = pick(pool); tries++; } while (line === lastUsed[key] && tries < 6);
    lastUsed[key] = line;
    return line;
  }

  function say(bot, kind, ctx) {
    const pool = (P[bot.persona] && P[bot.persona][kind]) || (bot.g === "f" && SHARED[kind + "_f"]) || SHARED[kind] || SHARED.random;
    let line = fmt(pickLine(pool, bot.uid + ":" + kind), bot, ctx);
    const mood = bot.mood && bot.mood !== "happy" && Date.now() < (bot.moodUntil || 0) ? SHARED.mood[bot.mood] : null;
    if (mood && Math.random() < 0.35 && (kind === "talk" || kind === "greet")) line = pick(mood) + " " + line;
    return line;
  }

  // User ka message samajhna
  function understand(text) {
    const s = " " + String(text || "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim() + " ";
    const has = (re) => re.test(s);
    const out = [];
    if (has(/ (bot|robot|ai|real|asli|nakli|fake) /)) out.push("bot");
    if (has(/ (1v1|1 v 1|challenge|chalenge|khel|khelo|khelega|khelegi|match|battle|duel|fight|lado|ladte|game) /)) out.push("challenge");
    if (has(/ (bff|bestie|dost|dosti|friend|frnd|tag|bro) /)) out.push("bff");
    if (has(/ (gift|tohfa|inaam|reward|dedo|de do) /)) out.push("gift");
    if (has(/ (thanks|thank|thx|thnx|tysm|shukriya|dhanyawad) /)) out.push("thanks");
    if (has(/ (love|luv|pyar|marry|shaadi|date|gf|bf|girlfriend|boyfriend|crush) /)) out.push("love");
    if (has(/ (cute|cutie|pyari|pyara|beautiful|handsome|hot|sundar|khoobsurat|smart|jaan|jaanu|baby|babu|shona|propose|pasand|pretty|gorgeous|dil) /)) out.push("flirt");
    if (has(/ (stop|mat kar|bas kar|bas karo|tang|pareshan|disturb|irritate|block|nahi chahiye) /)) out.push("stop");
    if (has(/ (kaise|kaisi|kaisa|haal|hal|sup|wassup|how are|kya chal|kya kar) /)) out.push("howru");
    if (has(/ (bye|byee|gn|good night|goodnight|chalta|chalti|so ja|sone) /)) out.push("bye");
    if (has(/ (naam|name|kaun|who) /)) out.push("name");
    if (has(/ (hi|hii+|hello|hey|heyy+|hlo|namaste|salam|yo|oye|ae|oi) /)) out.push("greet");
    if (has(/ (haan|han|ha|ok|okay|chal|done|accept|yes|yep|thik|theek|bilkul|sure|ready) /)) out.push("yes");
    if (has(/ (nahi|nhi|no|nope|mat|baad mein|later) /)) out.push("no");
    return out;
  }

  /* ----------------------- 1v1 GAME LOGIC (pure) ------------------------ */
  // 0=Stone 1=Paper 2=Scissors ; return 1 player jeeta, -1 bot jeeta, 0 barabar
  function rpsRound(p, b) { if (p === b) return 0; return ((p - b + 3) % 3 === 1) ? 1 : -1; }

  function makeMathQ(level) {
    const ops = level >= 3 ? ["+", "-", "×"] : level === 2 ? ["+", "-", "×"] : ["+", "-"];
    const op = pick(ops);
    let a, b;
    if (op === "×") { a = 2 + rnd(level >= 3 ? 12 : 9); b = 2 + rnd(level >= 3 ? 12 : 9); }
    else { a = 5 + rnd(level >= 3 ? 90 : 45); b = 3 + rnd(level >= 3 ? 70 : 30); if (op === "-" && b > a) { const t = a; a = b; b = t; } }
    const ans = op === "+" ? a + b : op === "-" ? a - b : a * b;
    return { text: a + " " + op + " " + b, ans };
  }

  // bot ka math jawab: {right:bool, ms:number}
  function botMathAnswer(level) {
    const acc = level >= 3 ? 0.85 : level === 2 ? 0.7 : 0.55;
    return { right: Math.random() < acc, ms: 2500 + rnd(3500) - (level - 1) * 300 };
  }

  // 1 = player ko point, -1 = bot ko, 0 = kisi ko nahi
  function mathPoint(playerRight, playerMs, bot) {
    if (playerRight && (!bot.right || playerMs < bot.ms)) return 1;
    if (bot.right && (!playerRight || bot.ms < playerMs)) return -1;
    return 0;
  }

  function botReflexMs(level) { return 300 + rnd(260) - (level - 1) * 30; }

  /* ----------------------------- STATE ---------------------------------- */
  let S = null;          // per-user saved state
  let stateUid = null;
  const bots = {};       // uid -> bot (runtime copy with mood)
  let lastWorldSeen = 0;
  let lastWorldBotAt = 0;
  let lastReplyAt = 0;
  const worldHandled = {};
  let lastInviteAt = Date.now();
  let sessionGreeted = false;
  const handledDm = {};  // msg id -> true
  const pendingChallenge = {}; // botUid -> {giftId}
  let busyUntil = 0;

  const SKEY = (u) => "sg_botsys_v1_" + u;
  const OKEY = "sg_bot_overrides_v1";
  const MKEY = "sg_botsys_mute_v1";
  /* ---- Mute (Assistant "Mini" se control) ---- */
  let muteMap = {}, muteAllUntil = 0;
  try { const m = JSON.parse(localStorage.getItem(MKEY) || "{}") || {}; muteMap = m.map || {}; muteAllUntil = m.all || 0; } catch (e) {}
  function saveMute() { try { localStorage.setItem(MKEY, JSON.stringify({ map: muteMap, all: muteAllUntil })); } catch (e) {} }
  function isMuted(u) { const t = Date.now(); return t < muteAllUntil || t < (muteMap[u] || 0); }

  function loadState() {
    stateUid = uid;
    try { S = JSON.parse(localStorage.getItem(SKEY(uid)) || "null"); } catch (e) { S = null; }
    if (!S || typeof S !== "object") S = {};
    S.welcomed = !!S.welcomed;
    S.games = S.games || {};          // botUid -> khele hue games
    S.dm = S.dm || {};                // botUid -> player ke DM count
    S.streakLoss = S.streakLoss || {}; // botUid -> player lagatar haara
    S.bffAsked = S.bffAsked || {};    // botUid -> ts
    S.bffDeclined = S.bffDeclined || {};
    S.bffToday = S.bffToday || { day: "", n: 0 };
    S.rewards = S.rewards || { day: "", n: 0 };
    S.invites = S.invites || { day: "", n: 0 };
    S.pendingBff = S.pendingBff || {}; // proposalId -> botUid
    S.stats = S.stats || { won: 0, lost: 0 };
    S.flirt = S.flirt || {};          // botUid -> flirt stage (0..3)
    S.flirtOff = S.flirtOff || {};    // botUid -> timestamp tak flirt band
    S.lastProactive = S.lastProactive || {};
    S.nakhraAt = S.nakhraAt || {};
    S.flirtDay = S.flirtDay || { day: "", n: 0 };
  }
  function saveState() { try { localStorage.setItem(SKEY(stateUid), JSON.stringify(S)); } catch (e) {} }
  function loadOverrides() { try { return JSON.parse(localStorage.getItem(OKEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveOverrides(o) { try { localStorage.setItem(OKEY, JSON.stringify(o)); } catch (e) { toastMsg("DP bahut bada hai, chhoti image try karo"); } }

  function toastMsg(t) { if (typeof toast === "function") toast(t); }
  function playerName() { return (typeof me !== "undefined" && me && me.name) || "dost"; }
  function playerGender() { return (typeof me !== "undefined" && me && me.gender) || ""; }
  function ctxFor(extra) { return Object.assign({ naam: playerName(), playerGender: playerGender() }, extra || {}); }

  /* --------------------- BOTS ko app mein jodna ------------------------- */
  function isBotOnline(b) {
    const idx = ROSTER.findIndex((r) => r.uid === b.uid);
    const slot = Math.floor(Date.now() / (45 * 60 * 1000)); // har 45 min mein badalta hai
    return (slot + idx) % 4 !== 0; // roughly 75% online
  }

  function botProfile(def, ov) {
    const o = (ov && ov[def.uid]) || {};
    const tags = [def.tag].concat(CONFIG.showBotTag ? ["🤖 BOT"] : []);
    return {
      uid: def.uid,
      name: o.name || def.name,
      accountType: "account",
      isBot: true,
      avatar: o.avatar || def.avatar,
      frame: o.frame || def.frame,
      banner: o.banner || def.banner,
      region: "India",
      gender: def.g === "f" ? "female" : "male",
      bio: o.bio || def.bio,
      tags: tags,
      exp: def.exp,
      charm: def.charm,
      likesCount: 20 + rnd(60),
      vipTier: def.vip || "",
      vipUntil: def.vip ? Date.now() + 864e5 * 30 : 0,
      clanTag: def.clan || ""
    };
  }

  function ensureBots() {
    if (typeof users === "undefined" || typeof patchUser !== "function") return;
    const ov = loadOverrides();
    ROSTER.forEach((def) => {
      const on = isBotOnline(def);
      const prof = botProfile(def, ov);
      const existing = users.find((u) => u && u.uid === def.uid);
      // purane seed bots ki gift wall / coins waisi hi rehne do
      const patch = Object.assign({}, prof, {
        online: on,
        lastSeen: on ? Date.now() : Date.now() - 12 * 60 * 1000,
        activity: on ? { type: "online", label: "Online", updatedAt: Date.now() } : { type: "offline", label: "Offline", updatedAt: Date.now() }
      });
      if (!existing) patch.giftWallet = { g01_rose: 4 + rnd(20) };
      patchUser(def.uid, patch);
      const b = bots[def.uid] || (bots[def.uid] = Object.assign({}, def, { mood: "happy", moodUntil: 0 }));
      b.name = prof.name;
      b.avatar = prof.avatar; b.frame = prof.frame; b.banner = prof.banner;
      b.online = on;
    });
  }

  /* --------------------------- DM helpers ------------------------------- */
  function ensureChat(bot) {
    if (typeof chats === "undefined") return null;
    if (!chats[bot.uid]) chats[bot.uid] = { id: bot.uid, uid: bot.uid, name: bot.name, messages: [] };
    chats[bot.uid].name = bot.name;
    return chats[bot.uid];
  }

  function refreshChatUI(botUid) {
    try {
      if (typeof cur !== "undefined" && cur === botUid && typeof renderThread === "function") renderThread();
      else if (typeof renderChats === "function") renderChats();
      if (typeof updateUnreadDots === "function") updateUnreadDots();
    } catch (e) {}
  }

  function pushDm(bot, text, notify) {
    const c = ensureChat(bot);
    if (!c) return;
    c.messages.push({ id: "bm_" + mid(), from: "them", type: "text", text: text, ts: Date.now(), bot: true });
    if (c.messages.length > 120) c.messages = c.messages.slice(-120);
    if (typeof saveChats === "function") saveChats();
    const inThread = typeof cur !== "undefined" && cur === bot.uid;
    if (!inThread) {
      me.unreadFrom = me.unreadFrom || {};
      me.unreadFrom[bot.uid] = true;
      if (typeof saveMe === "function") saveMe();
      if (notify !== false) toastMsg("💬 " + bot.name.split(" ")[0] + ": " + text.slice(0, 40));
    }
    refreshChatUI(bot.uid);
  }

  /* Bot ka gift: chat me asli gift card (jaise normal player ka gift) + animation */
  function pushGiftDm(bot, giftId, qty, g) {
    const c = ensureChat(bot);
    if (!c) return;
    const charm = g && typeof calcExactCharmForCoins === "function" ? calcExactCharmForCoins((g.price || 5) * qty) : 0;
    const msg = { id: "bg_" + mid(), from: "them", type: "gift", fromUid: bot.uid, toUid: uid, giftId: giftId, qty: qty, fromName: bot.name, toName: playerName(), charm: charm, luckyCoins: 0, luckLabel: "Gift", ts: Date.now(), bot: true };
    c.messages.push(msg);
    if (c.messages.length > 120) c.messages = c.messages.slice(-120);
    if (typeof saveChats === "function") saveChats();
    const inThread = typeof cur !== "undefined" && cur === bot.uid;
    if (!inThread) { me.unreadFrom = me.unreadFrom || {}; me.unreadFrom[bot.uid] = true; if (typeof saveMe === "function") saveMe(); }
    refreshChatUI(bot.uid);
    try { if (typeof showGiftBroadcastAnim === "function") showGiftBroadcastAnim(msg); if (typeof playSfx === "function") playSfx("giftReceive"); } catch (e) {}
  }

  /* typing... pill */
  function showTyping(botUid, on) {
    let el = document.getElementById("botTypingPill");
    if (!on) { if (el) el.remove(); return; }
    const th = document.getElementById("thread");
    if (!th || th.hidden) return;
    if (!el) {
      el = document.createElement("div");
      el.id = "botTypingPill";
      el.style.cssText = "position:absolute;left:12px;bottom:64px;z-index:5;background:rgba(0,0,0,.55);color:#fff;padding:4px 10px;border-radius:14px;font-size:12px;pointer-events:none";
      th.appendChild(el);
    }
    const b = bots[botUid];
    el.textContent = (b ? b.name.split(" ")[0] : "Bot") + " typing…";
  }

  async function typeDelay(text, botUid, showPill) {
    const ms = clamp(700 + String(text).length * 45 + rnd(700), 900, 5000);
    if (showPill) showTyping(botUid, true);
    await sleep(ms);
    if (showPill) showTyping(botUid, false);
  }

  /* ------------------------------ FLIRT --------------------------------- */
  function playerAgeOk() {
    const b = typeof me !== "undefined" && me && me.birthday;
    if (!b) return true;
    const t = Date.parse(b);
    if (isNaN(t)) return true;
    return (Date.now() - t) / 31557600000 >= CONFIG.flirtMinAge;
  }
  // ladki bot <-> ladka/unknown player, ladka bot <-> ladki/unknown player
  function genderPair(bot) {
    const pg = playerGender();
    return (bot.g === "f" && pg !== "female") || (bot.g === "m" && pg !== "male");
  }
  function flirtAllowed(bot) {
    return CONFIG.flirt && playerAgeOk() && Date.now() > (S.flirtOff[bot.uid] || 0);
  }
  function flirtReply(bot, ctx) {
    if (!genderPair(bot) || !flirtAllowed(bot)) return say(bot, "love", ctx);
    const st = clamp(S.flirt[bot.uid] || 0, 0, 3);
    const line = fmt(pickLine(FLIRT[bot.g][st], bot.uid + ":flirt" + st), bot, ctx);
    if (st === 0 || Math.random() < (bot.g === "f" ? 0.4 : 0.55)) S.flirt[bot.uid] = Math.min(3, st + 1);
    return line;
  }

  /* --------------------------- DM jawab dena ---------------------------- */
  function dmRespond(bot, text) {
    const intents = understand(text);
    const rid = (pendingChallenge[bot.uid] && pendingChallenge[bot.uid].giftId) || pickRewardId(bot);
    const ctx = ctxFor({ reward: giftName(rid) });
    const has = (k) => intents.includes(k);
    S.dm[bot.uid] = (S.dm[bot.uid] || 0) + 1;
    let action = null;
    const lines = [];

    if (typeof hasBadWord === "function" && hasBadWord(String(text))) {
      lines.push(say(bot, "abuse", ctx));
    } else if (has("stop") && (S.flirt[bot.uid] || S.lastProactive[bot.uid])) {
      S.flirtOff[bot.uid] = Date.now() + 30 * 864e5;
      delete pendingChallenge[bot.uid];
      lines.push(fmt(pickLine(SHARED.stop, bot.uid + ":stop"), bot, ctx));
    } else if (pendingChallenge[bot.uid] && has("yes")) {
      lines.push(fmt(pick(["Chalo shuru karte hain! ⚔️", "Ye hui na baat 😎 Game chun lo", "Done! Dekhte hain kaun jeet{ta|ti} hai 🔥"]), bot, ctx));
      action = "challenge";
    } else if (pendingChallenge[bot.uid] && has("no")) {
      delete pendingChallenge[bot.uid];
      // flirty opener pe "nahi" bola to bot peeche hat jaata hai (3 din)
      if (S.lastProactive[bot.uid] && Date.now() - S.lastProactive[bot.uid] < 15 * 60 * 1000) S.flirtOff[bot.uid] = Date.now() + 3 * 864e5;
      lines.push(fmt(pick(["Koi na, jab mann ho bata dena 😄", "Theek hai, baad mein phir pooch{ta|ti} hoon 🌼"]), bot, ctx));
    } else if (has("bot")) {
      lines.push(say(bot, "bot", ctx));
    } else if (has("flirt") || has("love")) {
      lines.push(flirtReply(bot, ctx));
    } else if (has("challenge")) {
      pendingChallenge[bot.uid] = { giftId: rid };
      lines.push(say(bot, "offer", ctx));
      action = "challenge";
    } else if (has("bff")) {
      const g = S.games[bot.uid] || 0;
      if (g >= CONFIG.bffMinGames && !S.bffDeclined[bot.uid]) { lines.push(say(bot, "bffAsk", ctx)); action = "bff"; }
      else lines.push(say(bot, "bffWait", ctx));
    } else if (has("gift")) {
      lines.push(fmt(pick(["Gift chahiye? 😏 1v1 jeet ke le jao!", "Muft mein nahi milta, jeet ke lo 🎁 challenge karo?", "Pehle mujhe haraao, phir gift 🎁"]), bot, ctx));
      pendingChallenge[bot.uid] = { giftId: rid };
    } else if (has("thanks")) {
      lines.push(say(bot, "thanksIn", ctx));
    } else if (has("name")) {
      lines.push(say(bot, "name", ctx));
    } else if (has("howru")) {
      lines.push(say(bot, "howru", ctx));
    } else if (has("bye")) {
      lines.push(say(bot, "bye", ctx));
    } else if (has("greet")) {
      lines.push(say(bot, "greet", ctx));
    } else {
      lines.push(say(bot, "talk", ctx));
      // kabhi kabhi baat badhane ke liye challenge ka offer
      if (Math.random() < 0.18) { pendingChallenge[bot.uid] = { giftId: rid }; lines.push(say(bot, "offer", ctx)); action = "offerOnly"; }
    }
    saveState();
    return { lines: lines, action: action };
  }

  /* ---------------- DM watcher: player ka naya message pakadna ---------- */
  async function scanDms() {
    if (typeof chats === "undefined") return;
    for (const key of Object.keys(chats)) {
      const c = chats[key];
      if (!c || !c.uid || !bots[c.uid] || !Array.isArray(c.messages) || !c.messages.length) continue;
      const m = c.messages[c.messages.length - 1];
      if (!m || m.from !== "me" || handledDm[m.id] || Date.now() - Number(m.ts || 0) > 60000) continue;
      handledDm[m.id] = true;
      const bot = bots[c.uid];
      const isGift = m.type && m.type !== "text" && /gift|rose|present/i.test(String(m.type) + " " + String(m.text || ""));
      if (m.type && m.type !== "text" && !isGift) continue; // duel/invite etc.
      handleDmMessage(bot, m, isGift);
    }
  }

  async function handleDmMessage(bot, m, isGift) {
    if (isMuted(bot.uid)) return; // Mini ne chup karaya hai
    if (!bot.online) await sleep(3000 + rnd(5000)); // offline bot der se reply karta hai
    let res;
    if (isGift) {
      res = { lines: [say(bot, "thanks", ctxFor())], action: null };
      if (Math.random() < 0.3) await maybeGiftBack(bot);
    } else {
      res = dmRespond(bot, m.text || "");
    }
    for (const line of res.lines) {
      await typeDelay(line, bot.uid, typeof cur !== "undefined" && cur === bot.uid);
      pushDm(bot, line);
      await sleep(350);
    }
    if (res.action === "challenge") { setTimeout(() => openChallengeMenu(bot.uid), 900); }
    if (res.action === "offerOnly") { pendingChallenge[bot.uid] = pendingChallenge[bot.uid] || {}; }
    if (res.action === "bff") { sendBff(bot, true); }
  }

  async function maybeGiftBack(bot) {
    const id = pick(GIFT_POOL_BASIC);
    if (canReward()) grantGift(bot, id, 1, "giftBack");
  }

  /* ----------------------------- REWARDS -------------------------------- */
  function canReward() {
    if (S.rewards.day !== dayKey()) { S.rewards = { day: dayKey(), n: 0 }; }
    return S.rewards.n < CONFIG.dailyRewardCap;
  }
  function giftInfo(id) {
    const byId = typeof GIFT_BY_ID !== "undefined" ? GIFT_BY_ID : null;
    if (byId && byId[id]) return byId[id];
    if (typeof GIFT_CATALOG !== "undefined") return GIFT_CATALOG.find((g) => g.id === id) || null;
    return null;
  }
  function pickRewardId(bot) {
    const list = GIFT_POOL_BASIC.filter((id) => giftInfo(id));
    const base = list.length ? list : GIFT_POOL_BASIC;
    // VIP bots thoda behtar gift dete hain
    return bot.level >= 3 ? base[clamp(5 + rnd(5), 0, base.length - 1)] : base[rnd(Math.min(6, base.length))];
  }
  function giftName(id) { const g = giftInfo(id); return g ? g.name : "Gift"; }

  function grantGift(bot, giftId, qty, kind) {
    if (!canReward()) return false;
    S.rewards.n++;
    saveState();
    try { // Mini ke liye gift log (aaj kis bot ne kya diya)
      const gl = JSON.parse(localStorage.getItem("sg_asst_giftlog") || "[]");
      gl.push({ ts: Date.now(), from: bot.name, fromUid: bot.uid, name: giftName(giftId), qty: qty || 1, kind: kind || "" });
      localStorage.setItem("sg_asst_giftlog", JSON.stringify(gl.slice(-60)));
    } catch (e) {}
    me.giftWallet = me.giftWallet && typeof me.giftWallet === "object" ? me.giftWallet : {};
    me.giftWallet[giftId] = (me.giftWallet[giftId] || 0) + (qty || 1);
    const g = giftInfo(giftId);
    if (g && typeof calcExactCharmForCoins === "function") me.charm = (me.charm || 0) + calcExactCharmForCoins((g.price || 5) * (qty || 1));
    if (typeof saveMe === "function") saveMe();
    try {
      if (typeof patchUser === "function") patchUser(uid, { giftWallet: me.giftWallet, charm: me.charm });
      if (typeof dbOp === "function" && typeof F !== "undefined" && typeof userRef === "function") dbOp(() => F.setDoc(userRef(uid), { giftWallet: me.giftWallet, charm: me.charm }, { merge: true }));
    } catch (e) {}
    const line = fmt(pick(SHARED[kind === "giftBack" ? "giftBack" : kind === "welcome" ? "welcomeGift" : "reward"]), bot, ctxFor({ reward: giftName(giftId) }));
    pushGiftDm(bot, giftId, qty || 1, g);   // normal gift card + animation
    pushDm(bot, line, false);
    toastMsg("🎁 " + bot.name.split(" ")[0] + " ne " + giftName(giftId) + " diya!");
    return true;
  }

  /* ------------------------------- BFF ---------------------------------- */
  function hasBondWith(botUid) {
    return Array.isArray(me.bonds) && me.bonds.some((b) => b && b.partnerUid === botUid);
  }

  function sendBff(bot, forced) {
    if (typeof BOND_SLOT_META === "undefined") return false;
    if (S.bffToday.day !== dayKey()) S.bffToday = { day: dayKey(), n: 0 };
    if (S.bffToday.n >= CONFIG.bffPerDay && !forced) return false;
    if (S.bffDeclined[bot.uid] || hasBondWith(bot.uid)) return false;
    const last = S.bffAsked[bot.uid] || 0;
    if (Date.now() - last < CONFIG.bffBotCooldownDays * 864e5) return false;
    const type = bot.g === "f" ? "bestie" : "bro";
    const meta = BOND_SLOT_META[type];
    if (!meta) return false;
    me.pendingProposals = Array.isArray(me.pendingProposals) ? me.pendingProposals : [];
    if (me.pendingProposals.some((p) => p && p.fromUid === bot.uid)) return false;
    const id = "pr_bot_" + bot.uid + "_" + Date.now().toString(36);
    const gift = giftInfo(meta.defaultGiftId);
    me.pendingProposals.push({
      id: id, fromUid: bot.uid, fromName: bot.name, fromAvatar: bot.avatar, toUid: uid, toName: playerName(),
      giftId: meta.defaultGiftId, giftName: gift ? gift.name : meta.label, bondType: type, weddingDays: 3,
      status: "pending", ts: Date.now()
    });
    me.pendingProposals = me.pendingProposals.slice(-15);
    S.bffAsked[bot.uid] = Date.now();
    S.bffToday.n++;
    S.pendingBff[id] = bot.uid;
    saveState();
    if (typeof saveMe === "function") saveMe();
    if (typeof patchUser === "function") patchUser(uid, { pendingProposals: me.pendingProposals });
    try { if (typeof dbOp === "function" && typeof F !== "undefined" && typeof userRef === "function") dbOp(() => F.setDoc(userRef(uid), { pendingProposals: me.pendingProposals }, { merge: true })); } catch (e) {}
    refreshChatUI(bot.uid);
    return true;
  }

  // Proposal chali gayi par bond nahi bana = player ne mana kiya
  function trackBffOutcome() {
    const open = new Set((me.pendingProposals || []).map((p) => p && p.id));
    Object.keys(S.pendingBff).forEach((pid) => {
      if (open.has(pid)) return;
      const ts = Number(String(pid).split("_").pop() ? parseInt(String(pid).split("_").pop(), 36) : 0);
      if (ts && Date.now() - ts < 60000) return; // abhi abhi bheji hai, thoda ruko
      const botUid = S.pendingBff[pid];
      delete S.pendingBff[pid];
      if (hasBondWith(botUid)) {
        const bot = bots[botUid];
        if (bot) setTimeout(() => pushDm(bot, say(bot, "bffYes", ctxFor())), 1500);
      } else {
        S.bffDeclined[botUid] = true; // dobara kabhi nahi maangega
      }
      saveState();
    });
  }

  function maybeBffAfterGame(bot) {
    if ((S.games[bot.uid] || 0) >= CONFIG.bffMinGames && Math.random() < 0.55) {
      if (sendBff(bot, false)) {
        setTimeout(() => pushDm(bot, say(bot, "bffAsk", ctxFor())), 2500);
      }
    }
  }

  /* ---------------------------- WORLD CHAT ------------------------------ */
  function pushWorld(bot, text) {
    if (typeof worldMsgs === "undefined") return;
    const m = {
      id: "bw_" + mid(), type: "text", uid: bot.uid, name: bot.name, avatar: bot.avatar, frame: bot.frame, banner: bot.banner,
      textStyle: "", msgStyle: "", tags: [bot.tag].concat(CONFIG.showBotTag ? ["🤖 BOT"] : []), exp: bot.exp,
      vipTier: bot.vip || "", vipUntil: bot.vip ? Date.now() + 864e5 : 0, clanTag: bot.clan || "", title: "", isBot: true,
      text: text, ts: Date.now()
    };
    worldMsgs = [...worldMsgs, m].slice(-150);
    lastWorldBotAt = Date.now();
    if (typeof ls !== "undefined") ls.set("sg_world_msgs", worldMsgs);
    try {
      if (typeof cur !== "undefined" && cur === "world" && typeof renderThread === "function") renderThread();
      else if (typeof renderChats === "function" && document.getElementById("chatList")) renderChats();
    } catch (e) {}
  }

  function onlineBots() { return Object.values(bots).filter((b) => b.online && !isMuted(b.uid)); }

  function worldBotStreak() {
    let n = 0;
    for (let i = worldMsgs.length - 1; i >= 0; i--) { if (worldMsgs[i].isBot || /^bot_/.test(worldMsgs[i].uid || "")) n++; else break; }
    return n;
  }

  async function worldTalk() {
    if (document.hidden || typeof worldMsgs === "undefined") return;
    if (worldBotStreak() >= CONFIG.maxWorldBotStreak) return;
    const on = onlineBots();
    if (on.length < 2) return;
    const r = Math.random();
    const h = new Date().getHours();
    if (r < 0.45) {
      // do bots ki baatcheet
      const convo = pick(CONVOS);
      const a = pick(on);
      let others = on.filter((b) => b.uid !== a.uid);
      pushWorld(a, convo[0]);
      for (let i = 1; i < convo.length; i++) {
        const b = pick(others);
        await sleep(2500 + rnd(4500));
        pushWorld(b, convo[i]);
      }
    } else if (r < 0.6 && h >= 5 && h < 11) {
      pushWorld(pick(on), pick(SHARED.morning));
    } else if (r < 0.75 && (h >= 22 || h < 4)) {
      pushWorld(pick(on), pick(SHARED.night));
    } else {
      const b = pick(on);
      pushWorld(b, pick(SHARED.random));
    }
  }

  function scheduleWorld() {
    const wait = CONFIG.worldMinMs + rnd(CONFIG.worldMaxMs - CONFIG.worldMinMs);
    setTimeout(async () => { try { await worldTalk(); } catch (e) {} scheduleWorld(); }, wait);
  }

  // Player ne world mein kuch likha to bots jawab dein
  async function scanWorld() {
    if (typeof worldMsgs === "undefined") return;
    const fresh = worldMsgs.filter((m) => m && m.uid === uid && Number(m.ts) > lastWorldSeen && !worldHandled[m.id]);
    if (!fresh.length) return;
    for (const m of fresh) {
      worldHandled[m.id] = true;
      if (Date.now() - lastReplyAt < 6000) continue;
      lastReplyAt = Date.now();
      const on = onlineBots();
      if (!on.length) continue;
      if (m.type === "gift") {
        const b = pick(on);
        await sleep(1500 + rnd(2000));
        pushWorld(b, "@" + playerName() + " " + say(b, "thanks", ctxFor()));
        continue;
      }
      if (m.type && m.type !== "text") continue;
      const text = String(m.text || "");
      const low = text.toLowerCase();
      let target = on.find((b) => low.includes(b.name.split(" ")[0].toLowerCase()));
      const intents = understand(text);
      if (!target) {
        const chance = intents.includes("greet") || intents.includes("howru") || text.includes("?") ? 0.85 : 0.4;
        if (Math.random() > chance) continue;
        target = pick(on);
      }
      const ctx = ctxFor();
      let line;
      if (intents.includes("bot")) line = say(target, "bot", ctx);
      else if (intents.includes("challenge")) line = fmt("DM mein aa, wahan 1v1 karte hain 😎", target, ctx);
      else if (intents.includes("greet")) line = say(target, "greet", ctx);
      else if (intents.includes("howru")) line = say(target, "howru", ctx);
      else if (intents.includes("bye")) line = say(target, "bye", ctx);
      else line = say(target, "talk", ctx);
      await sleep(clamp(1200 + line.length * 40 + rnd(1500), 1500, 5000));
      pushWorld(target, "@" + playerName() + " " + line);
      // kabhi kabhi doosra bot bhi jud jaye
      if (Math.random() < 0.3 && on.length > 1) {
        const other = pick(on.filter((b) => b.uid !== target.uid));
        await sleep(2500 + rnd(3000));
        pushWorld(other, pick(["Sahi bola 😂", "Haha haan 😄", "Main bhi yahi soch raha tha", "Hmm interesting 🤔"]));
      }
    }
  }

  /* -------------------------- Naya player welcome ----------------------- */
  async function welcomeNewPlayer() {
    if (S.welcomed) return;
    S.welcomed = true;
    saveState();
    const on = onlineBots();
    if (!on.length) return;
    const b = pick(on);
    await sleep(4000);
    pushWorld(b, "@" + playerName() + " " + say(b, "welcome", ctxFor()));
    await sleep(2500);
    const id = giftInfo("g01_rose") ? "g01_rose" : GIFT_POOL_BASIC[0];
    pushDm(b, say(b, "welcome", ctxFor()), false);
    grantGift(b, id, 1, "welcome");
  }

  async function greetSession() {
    if (sessionGreeted || !S.welcomed) return;
    sessionGreeted = true;
    await sleep(9000 + rnd(6000));
    const on = onlineBots();
    if (on.length && Math.random() < 0.7) {
      const b = pick(on);
      pushWorld(b, "@" + playerName() + " " + say(b, "greet", ctxFor()));
    }
  }

  /* ---------------------- Bot khud 1v1 bulaye --------------------------- */
  function maybeBotInvite() {
    if (document.hidden) return;
    if (Date.now() - lastInviteAt < CONFIG.botInviteEveryMs) return;
    if (S.invites.day !== dayKey()) S.invites = { day: dayKey(), n: 0 };
    if (S.invites.n >= CONFIG.maxInvitesPerDay) return;
    const on = onlineBots();
    if (!on.length) return;
    // jis bot ne player ko lagatar 2+ baar haraya wo revenge/rivalry maange
    let b = on.find((x) => (S.streakLoss[x.uid] || 0) >= 2) || pick(on);
    const rid = pickRewardId(b);
    pendingChallenge[b.uid] = { giftId: rid };
    lastInviteAt = Date.now();
    S.invites.n++;
    saveState();
    const rev = (S.streakLoss[b.uid] || 0) >= 2;
    const line = rev
      ? fmt("Revenge match? Is baar jeet [gaye|gayi] to {reward} 🎁 ('haan' likh do)", b, ctxFor({ reward: giftName(rid) }))
      : fmt(pickLine(P[b.persona].offer, b.uid + ":invite") + " ('haan' likh do)", b, ctxFor({ reward: giftName(rid) }));
    pushDm(b, line);
  }


  /* ---- Ladka bot ladki player ko khud DM kare (halka-phulka, 'nahi' bola to ruk jaata hai) ---- */
  let lastFlirtAt = 0;
  function maybeFlirtDm() {
    if (document.hidden || !CONFIG.flirt || !playerAgeOk()) return;
    if (playerGender() !== "female") return;
    if (Date.now() - lastFlirtAt < CONFIG.flirtGapMs) return;
    if (S.flirtDay.day !== dayKey()) S.flirtDay = { day: dayKey(), n: 0 };
    if (S.flirtDay.n >= CONFIG.flirtProactivePerDay) return;
    const cands = onlineBots().filter((b) => b.g === "m" && flirtAllowed(b));
    if (!cands.length) return;
    const b = cands.find((x) => x.persona === "charmer" && Math.random() < 0.6) || pick(cands);
    const rid = pickRewardId(b);
    pendingChallenge[b.uid] = { giftId: rid };
    lastFlirtAt = Date.now();
    S.flirtDay.n++;
    S.lastProactive[b.uid] = Date.now();
    saveState();
    pushDm(b, fmt(pickLine(SHARED.proOpen, "proOpen"), b, ctxFor({ reward: giftName(rid) })));
  }

  /* ---- Ladki bot ke nakhre: reply nahi diya to thoda rooth jaati hai ---- */
  function maybeNakhra() {
    if (document.hidden || !CONFIG.flirt || typeof chats === "undefined") return;
    Object.keys(chats).forEach((k) => {
      const c = chats[k], b = c && bots[c.uid];
      if (!b || b.g !== "f" || !Array.isArray(c.messages) || !c.messages.length || isMuted(b.uid)) return;
      if ((S.flirt[b.uid] || 0) < 1 || !flirtAllowed(b) || !genderPair(b)) return;
      const last = c.messages[c.messages.length - 1];
      if (!last || last.from !== "them" || last.nakhra) return;
      const age = Date.now() - Number(last.ts || 0);
      if (age < 15 * 60 * 1000 || age > 4 * 3600 * 1000) return;
      if (Date.now() - (S.nakhraAt[b.uid] || 0) < 6 * 3600 * 1000) return;
      S.nakhraAt[b.uid] = Date.now();
      saveState();
      pushDm(b, fmt(pickLine(SHARED.nakhra, "nakhra"), b, ctxFor()));
      const m = c.messages[c.messages.length - 1]; if (m) m.nakhra = true;
    });
  }

  /* --------------------------- 1v1 CHALLENGES --------------------------- */
  function openChallengeMenu(botUid) {
    const bot = bots[botUid];
    if (!bot || typeof modal !== "function") return;
    const pc = pendingChallenge[botUid] || {};
    const rid = pc.giftId || pickRewardId(bot);
    pendingChallenge[botUid] = { giftId: rid };
    const can = canReward();
    const sheet = modal("⚔️ 1v1 vs " + esc(bot.name),
      '<div style="text-align:center;margin-bottom:10px">' +
      '<div style="font-size:13px;opacity:.85">' + esc(bot.tag) + '</div>' +
      '<div style="margin-top:6px;font-size:13px">' + (can ? "Jeete to inaam: <b>🎁 " + esc(giftName(rid)) + "</b>" : "Aaj ke gift limit khatam, par izzat ke liye khel sakte ho 😄") + "</div></div>" +
      '<button class="btn full" data-g="rps" style="margin-bottom:8px">🪨📄✂️ Stone Paper Scissors (best of 3)</button>' +
      '<button class="btn full" data-g="math" style="margin-bottom:8px">🧮 Math Race (5 sawal)</button>' +
      '<button class="btn full" data-g="tap" style="margin-bottom:8px">⚡ Reflex Tap (best of 3)</button>');
    sheet.onclick = (e) => {
      const g = e.target.closest("[data-g]");
      if (!g) return;
      const game = g.dataset.g;
      runGame(sheet, bot, game, rid);
    };
  }

  function sheetBody(sheet) { return sheet.querySelector(".sb") || sheet; }

  function finishGame(sheet, bot, result, rid, gameName) {
    // result: 1 player jeeta, -1 bot jeeta, 0 draw
    if (!sheet.isConnected) return; // player ne beech mein window band kar di
    const body = sheetBody(sheet);
    S.games[bot.uid] = (S.games[bot.uid] || 0) + 1;
    let msg = "", reward = false;
    if (result === 1) {
      S.stats.won++; S.streakLoss[bot.uid] = 0;
      if (genderPair(bot) && flirtAllowed(bot) && (S.flirt[bot.uid] || 0) < 3 && Math.random() < 0.5) S.flirt[bot.uid] = (S.flirt[bot.uid] || 0) + 1;
      bot.mood = "salty"; bot.moodUntil = Date.now() + 10 * 60 * 1000;
      msg = "🎉 Tum jeet [gaye|gayi]!";
      if (canReward()) { reward = true; } else msg += " (aaj ke gift limit khatam)";
    } else if (result === -1) {
      S.stats.lost++; S.streakLoss[bot.uid] = (S.streakLoss[bot.uid] || 0) + 1;
      bot.mood = "hyped"; bot.moodUntil = Date.now() + 10 * 60 * 1000;
      msg = "😅 " + bot.name.split(" ")[0] + " {jeet gaya|jeet gayi}";
    } else msg = "🤝 Barabar! Rematch?";
    msg = fmt(msg, bot, ctxFor());
    saveState();
    body.innerHTML = '<div style="text-align:center;padding:10px">' +
      '<div style="font-size:42px">' + (result === 1 ? "🏆" : result === -1 ? "😎" : "🤝") + "</div>" +
      '<h3 style="margin:8px 0">' + esc(msg) + "</h3>" +
      (reward ? '<div style="margin:6px 0">🎁 Inaam: <b>' + esc(giftName(rid)) + "</b></div>" : "") +
      '<button class="btn full" data-again style="margin-top:10px">🔁 Rematch</button>' +
      '<button class="btn ghost full" data-close style="margin-top:8px">Chat par wapas</button></div>';
    sheet.onclick = (e) => {
      if (e.target.closest("[data-again]")) { openChallengeMenu(bot.uid); sheet.close(); }
      else if (e.target.closest("[data-close]")) sheet.close();
    };
    // bot ka dialogue + inaam
    const ctx = ctxFor({ reward: giftName(rid) });
    setTimeout(async () => {
      if (result === 1) {
        pushDm(bot, say(bot, "lose", ctx));
        if (reward) { await sleep(700); grantGift(bot, rid, 1, "reward"); }
        else pushDm(bot, say(bot, "noReward", ctx), false);
      } else if (result === -1) {
        pushDm(bot, say(bot, "win", ctx));
        if ((S.streakLoss[bot.uid] || 0) >= 2) { await sleep(900); pushDm(bot, fmt("Revenge match chahiye to bol dena 😏", bot, ctx), false); pendingChallenge[bot.uid] = { giftId: rid }; }
      } else pushDm(bot, fmt("Barabar rahe! Rematch? 😄", bot, ctx));
      maybeBffAfterGame(bot);
    }, 600);
  }

  function runGame(sheet, bot, game, rid) {
    if (game === "rps") return gameRps(sheet, bot, rid);
    if (game === "math") return gameMath(sheet, bot, rid);
    return gameTap(sheet, bot, rid);
  }

  /* ---- Game 1: Stone Paper Scissors ---- */
  function gameRps(sheet, bot, rid) {
    const body = sheetBody(sheet);
    const names = ["🪨", "📄", "✂️"];
    let ps = 0, bs = 0, round = 1, lock = false;
    const draw = (info) => {
      body.innerHTML = '<div style="text-align:center">' +
        '<div style="font-size:13px;opacity:.8">Round ' + round + " · Tum " + ps + " - " + bs + " " + esc(bot.name.split(" ")[0]) + "</div>" +
        '<div style="font-size:15px;min-height:46px;margin:12px 0">' + (info || "Apni choice chuno 👇") + "</div>" +
        '<div style="display:flex;gap:10px;justify-content:center">' +
        names.map((n, i) => '<button class="btn" data-p="' + i + '" style="font-size:28px;padding:10px 16px">' + n + "</button>").join("") +
        "</div></div>";
    };
    draw();
    sheet.onclick = (e) => {
      const b = e.target.closest("[data-p]");
      if (!b || lock) return;
      lock = true;
      const p = +b.dataset.p, c = rnd(3), r = rpsRound(p, c);
      if (r === 1) ps++; else if (r === -1) bs++;
      const info = "Tum " + names[p] + " vs " + names[c] + " " + esc(bot.name.split(" ")[0]) + "<br><b>" + (r === 1 ? "✅ Point tumhara" : r === -1 ? "❌ Point bot ka" : "🤝 Barabar") + "</b>";
      draw(info);
      round++;
      setTimeout(() => {
        if (!sheet.isConnected) return;
        if (ps === 2 || bs === 2) return finishGame(sheet, bot, ps > bs ? 1 : -1, rid);
        lock = false; draw();
      }, 1200);
    };
  }

  /* ---- Game 2: Math Race ---- */
  function gameMath(sheet, bot, rid) {
    const body = sheetBody(sheet);
    let qn = 0, ps = 0, bs = 0, timer = null, t0 = 0, q = null, bAns = null, done = false;
    const next = () => {
      if (!sheet.isConnected) { clearTimeout(timer); return; }
      if (qn >= 5) return finishGame(sheet, bot, ps === bs ? 0 : ps > bs ? 1 : -1, rid);
      qn++; q = makeMathQ(bot.level); bAns = botMathAnswer(bot.level); done = false; t0 = Date.now();
      body.innerHTML = '<div style="text-align:center">' +
        '<div style="font-size:13px;opacity:.8">Sawal ' + qn + "/5 · Tum " + ps + " - " + bs + " " + esc(bot.name.split(" ")[0]) + "</div>" +
        '<div style="font-size:34px;margin:14px 0;font-weight:800">' + q.text + " = ?</div>" +
        '<input id="mathIn" type="number" inputmode="numeric" autocomplete="off" style="width:60%;padding:10px;font-size:20px;text-align:center;border-radius:10px">' +
        '<div style="margin-top:10px"><button class="btn" data-ok>Jawab do ✅</button></div>' +
        '<div id="mathInfo" style="min-height:22px;margin-top:10px;font-size:13px"></div></div>';
      const inp = body.querySelector("#mathIn"); if (inp) setTimeout(() => inp.focus(), 50);
      clearTimeout(timer);
      timer = setTimeout(() => settle(null), 8000);
    };
    const settle = (val) => {
      if (done) return; done = true; clearTimeout(timer);
      const ms = Date.now() - t0;
      const right = val !== null && Number(val) === q.ans;
      const pt = mathPoint(right, ms, bAns);
      if (pt === 1) ps++; else if (pt === -1) bs++;
      const info = body.querySelector("#mathInfo");
      if (info) info.innerHTML = (right ? "✅ Sahi! " : "❌ Galat/time out. Jawab: " + q.ans + ". ") + (pt === 1 ? "<b>Point tumhara</b>" : pt === -1 ? "<b>Point bot ka</b>" : "<b>Kisi ko nahi</b>");
      setTimeout(next, 1300);
    };
    sheet.onclick = (e) => { if (e.target.closest("[data-ok]")) { const i = body.querySelector("#mathIn"); settle(i && i.value !== "" ? i.value : null); } };
    body.addEventListener("keydown", (e) => { if (e.key === "Enter") { const i = body.querySelector("#mathIn"); settle(i && i.value !== "" ? i.value : null); } });
    next();
  }

  /* ---- Game 3: Reflex Tap ---- */
  function gameTap(sheet, bot, rid) {
    const body = sheetBody(sheet);
    let ps = 0, bs = 0, round = 0, go = false, goAt = 0, waitT = null, over = false;
    const start = () => {
      if (!sheet.isConnected) return;
      round++; go = false; over = false;
      body.innerHTML = '<div style="text-align:center"><div style="font-size:13px;opacity:.8">Round ' + round + "/3 · Tum " + ps + " - " + bs + " " + esc(bot.name.split(" ")[0]) + "</div>" +
        '<button id="tapBtn" class="btn" style="width:100%;height:150px;margin-top:14px;font-size:22px;background:#b91c1c;color:#fff">Ruko… hara hone ka wait karo</button>' +
        '<div id="tapInfo" style="margin-top:10px;min-height:22px;font-size:13px"></div></div>';
      waitT = setTimeout(() => {
        go = true; goAt = Date.now();
        const b = body.querySelector("#tapBtn"); if (b) { b.style.background = "#16a34a"; b.textContent = "TAP! ⚡"; }
      }, 1200 + rnd(2400));
    };
    const endRound = (r, text) => {
      if (over) return; over = true; clearTimeout(waitT);
      if (r === 1) ps++; else bs++;
      const i = body.querySelector("#tapInfo"); if (i) i.innerHTML = "<b>" + text + "</b>";
      setTimeout(() => { if (round >= 3 || ps === 2 || bs === 2) finishGame(sheet, bot, ps > bs ? 1 : -1, rid); else start(); }, 1300);
    };
    sheet.onclick = (e) => {
      if (!e.target.closest("#tapBtn") || over) return;
      if (!go) return endRound(-1, "❌ Jaldi tap kiya! Point bot ka");
      const mine = Date.now() - goAt, bm = botReflexMs(bot.level);
      endRound(mine < bm ? 1 : -1, (mine < bm ? "✅ " : "❌ ") + "Tum " + mine + "ms vs bot " + bm + "ms");
    };
    start();
  }

  /* ------------------------------ BOT STUDIO ---------------------------- */
  function canStudio() { return CONFIG.studioForAll || (typeof isDevSession === "function" && isDevSession()); }

  function shrinkImage(file, cb) {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = 256, c = document.createElement("canvas"); c.width = s; c.height = s;
        const ctx = c.getContext("2d");
        const r = Math.max(s / img.width, s / img.height), w = img.width * r, h = img.height * r;
        ctx.drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
        cb(c.toDataURL("image/jpeg", 0.82));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  function openBotStudio() {
    if (!canStudio() || typeof modal !== "function") return toastMsg("Bot Studio sirf developer ke liye hai");
    const ov = loadOverrides();
    const rows = ROSTER.map((d) => {
      const o = ov[d.uid] || {};
      const av = o.avatar && /^(https?:|data:image)/.test(o.avatar) ? o.avatar : "";
      return '<div class="bs-row" data-u="' + d.uid + '" style="border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px;margin-bottom:10px">' +
        '<div style="display:flex;gap:10px;align-items:center"><div style="width:48px;height:48px;border-radius:50%;background:#333 center/cover no-repeat;' + (av ? "background-image:url('" + av.replace(/'/g, "%27") + "')" : "") + '" data-prev></div>' +
        "<b>" + esc(o.name || d.name) + '</b><small style="opacity:.7">' + esc(d.tag) + "</small></div>" +
        '<input data-f="name" placeholder="Naam" value="' + esc(o.name || "") + '" style="width:100%;margin-top:8px;padding:8px;border-radius:8px">' +
        '<input data-f="bio" placeholder="Bio" value="' + esc(o.bio || "") + '" style="width:100%;margin-top:6px;padding:8px;border-radius:8px">' +
        '<input data-f="avatar" placeholder="DP link (https://...) ya neeche se upload karo" value="' + esc(o.avatar && !o.avatar.startsWith("data:") ? o.avatar : "") + '" style="width:100%;margin-top:6px;padding:8px;border-radius:8px">' +
        '<div style="display:flex;gap:8px;margin-top:8px"><label class="btn ghost" style="flex:1;text-align:center;cursor:pointer">📷 Upload DP<input type="file" accept="image/*" data-file hidden></label>' +
        '<button class="btn ghost" data-reset style="flex:1">♻️ Reset</button></div></div>';
    }).join("");
    const sheet = modal("🎨 Bot Studio", '<div style="font-size:12px;opacity:.8;margin-bottom:8px">Har bot ka DP / naam / bio badlo. Sirf tumhare phone mein save hota hai.</div>' + rows + '<button class="btn full" data-save>💾 Save</button>');
    sheet.addEventListener("change", (e) => {
      const f = e.target.closest("[data-file]");
      if (!f || !f.files[0]) return;
      const row = f.closest(".bs-row");
      shrinkImage(f.files[0], (data) => {
        row.dataset.data = data;
        const p = row.querySelector("[data-prev]"); if (p) p.style.backgroundImage = "url('" + data + "')";
        toastMsg("DP ready, Save dabao");
      });
    });
    sheet.addEventListener("click", (e) => {
      const rs = e.target.closest("[data-reset]");
      if (rs) { const row = rs.closest(".bs-row"); const o = loadOverrides(); delete o[row.dataset.u]; saveOverrides(o); ensureBots(); sheet.close(); openBotStudio(); return; }
      if (!e.target.closest("[data-save]")) return;
      const out = loadOverrides();
      sheet.querySelectorAll(".bs-row").forEach((row) => {
        const u = row.dataset.u, o = {};
        const v = (k) => (row.querySelector('[data-f="' + k + '"]').value || "").trim();
        if (v("name")) o.name = v("name").slice(0, 24);
        if (v("bio")) o.bio = v("bio").slice(0, 80);
        const link = v("avatar");
        if (row.dataset.data) o.avatar = row.dataset.data;
        else if (/^https?:\/\//i.test(link)) o.avatar = link;
        else if (out[u] && out[u].avatar && out[u].avatar.startsWith("data:") && !link) o.avatar = out[u].avatar;
        if (out[u] && out[u].frame) o.frame = out[u].frame;
        if (out[u] && out[u].banner) o.banner = out[u].banner;
        if (Object.keys(o).length) out[u] = o; else delete out[u];
      });
      saveOverrides(out);
      ensureBots();
      toastMsg("Bots update ho gaye ✅");
      sheet.close();
      if (typeof renderChats === "function") renderChats();
    });
  }

  /* ---------------- DM header mein buttons (⚔️ / 🎨) -------------------- */
  function decorateThread() {
    try {
      const head = document.getElementById("thHead");
      const th = document.getElementById("thread");
      if (!head || !th || th.hidden || typeof cur === "undefined" || !cur || !bots[cur]) {
        const old = document.getElementById("botHeadBtns"); if (old) old.remove();
        return;
      }
      let box = document.getElementById("botHeadBtns");
      if (box && box.dataset.u === cur && head.contains(box)) return;
      if (box) box.remove();
      box = document.createElement("span");
      box.id = "botHeadBtns"; box.dataset.u = cur;
      box.style.cssText = "margin-left:auto;display:flex;gap:6px;align-items:center";
      box.innerHTML = '<button type="button" id="botChBtn" style="background:none;border:0;font-size:20px;cursor:pointer" title="1v1 Challenge">⚔️</button>' +
        (canStudio() ? '<button type="button" id="botStBtn" style="background:none;border:0;font-size:18px;cursor:pointer" title="Bot Studio">🎨</button>' : "");
      head.appendChild(box);
      const u = cur;
      box.querySelector("#botChBtn").onclick = () => openChallengeMenu(u);
      const st = box.querySelector("#botStBtn"); if (st) st.onclick = openBotStudio;
    } catch (e) {}
  }

  /* ------------------------------- MAIN LOOP ---------------------------- */
  function ready() {
    return typeof me !== "undefined" && me && typeof uid !== "undefined" && uid &&
      typeof users !== "undefined" && typeof chats !== "undefined" && typeof worldMsgs !== "undefined" && typeof mid === "function";
  }

  let started = false;
  function boot() {
    if (!ready()) return false;
    if (started && stateUid === uid) return true;
    loadState();
    ensureBots();
    lastWorldSeen = Date.now();
    if (!started) {
      started = true;
      setInterval(() => { try { if (ready()) { if (stateUid !== uid) { loadState(); } ensureBots(); trackBffOutcome(); } } catch (e) {} }, 30000);
      setInterval(() => { try { scanDms(); scanWorld(); decorateThread(); } catch (e) {} }, 1200);
      setInterval(() => { try { maybeBotInvite(); maybeFlirtDm(); maybeNakhra(); } catch (e) {} }, 60000);
      setTimeout(scheduleWorld, 12000);
    }
    welcomeNewPlayer();
    greetSession();
    return true;
  }

  function start() {
    window.BotSystem = {
      openBotStudio: openBotStudio, openChallengeMenu: openChallengeMenu, roster: ROSTER, config: CONFIG,
      /* ---- Assistant (Mini) API ---- */
      getBots: function () {
        return Object.values(bots).map(function (b) {
          const live = b.mood && b.mood !== "happy" && Date.now() < (b.moodUntil || 0);
          return { uid: b.uid, name: b.name, g: b.g, persona: b.persona, tag: b.tag, online: !!b.online, mood: live ? b.mood : "happy", muted: isMuted(b.uid), avatar: b.avatar, frame: b.frame, banner: b.banner };
        });
      },
      getState: function () { return S; },
      getConfig: function () { return CONFIG; },
      setConfig: function (k, v) { if (!Object.prototype.hasOwnProperty.call(CONFIG, k)) return false; CONFIG[k] = v; return true; },
      postWorld: function (u, text) { const b = bots[u]; if (!b || !text) return false; pushWorld(b, String(text).slice(0, 300)); return true; },
      dm: function (u, text) { const b = bots[u]; if (!b || !text) return false; pushDm(b, String(text).slice(0, 300)); return true; },
      setMood: function (u, mood) { const b = bots[u]; if (!b) return false; b.mood = mood; b.moodUntil = Date.now() + 10 * 60 * 1000; return true; },
      muteBot: function (u, min) { muteMap[u] = Date.now() + Math.max(1, min || 30) * 60000; saveMute(); return true; },
      unmuteBot: function (u) { delete muteMap[u]; saveMute(); return true; },
      muteAll: function (min) { muteAllUntil = Date.now() + Math.max(1, min || 30) * 60000; saveMute(); return true; },
      unmuteAll: function () { muteMap = {}; muteAllUntil = 0; saveMute(); return true; },
      isMuted: isMuted,
      rewardInfo: function () { canReward(); return { used: S.rewards.n, cap: CONFIG.dailyRewardCap }; },
      setBotLook: function (u, patch) {
        if (!bots[u] || !patch) return false;
        const ov = loadOverrides(), o = ov[u] || {};
        ["name", "bio", "avatar", "frame", "banner"].forEach(function (k) { if (patch[k]) o[k] = patch[k]; });
        ov[u] = o; saveOverrides(ov); ensureBots(); refreshChatUI(u); return true;
      },
      resetBotLook: function (u) { const ov = loadOverrides(); delete ov[u]; saveOverrides(ov); ensureBots(); return true; },
      resetState: function () {
        try { Object.keys(localStorage).filter(function (k) { return k.indexOf("sg_botsys_v1_") === 0; }).forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
        loadState(); S.welcomed = true; saveState(); return true;
      },
      wishAll: function (festival, lines) {
        const on = onlineBots().slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4);
        on.forEach(function (b, i) {
          setTimeout(function () { pushWorld(b, String((lines && lines[i % lines.length]) || ("Happy " + festival + "! 🎉")).replace(/\{naam\}/g, "dosto")); }, 1500 + i * 3500);
        });
        return on.length;
      }
    };
    window.openBotStudio = openBotStudio;
    const iv = setInterval(() => { try { if (boot() && started) { /* keep checking for account switch */ } } catch (e) {} }, 1500);
    window.addEventListener("beforeunload", () => clearInterval(iv));
  }

  /* ---------------------------- EXPORTS / BOOT -------------------------- */
  const BRAIN = { ROSTER, P, SHARED, FLIRT, CONVOS, fmt, understand, say, pickLine, rpsRound, makeMathQ, botMathAnswer, mathPoint, botReflexMs };
  if (typeof module !== "undefined" && module.exports) module.exports = BRAIN;
  if (typeof window !== "undefined" && typeof document !== "undefined") start();
})();
