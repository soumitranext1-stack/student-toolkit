/* =====================================================================
   assistant-chat-5.js  —  BATCH 5: study tips, jokes, fun facts, truth-dare, general baatein, mini games
   Format same: E("sawal | sawal2", "jawab || jawab2", flirtLevel, {t:tag, after:[tags]})
   Note: yahan koi aisi baat nahi jo pakka na ho; jo cheez Mini ko pata nahi use saaf bolti hai.
   ===================================================================== */
"use strict";
(function (root) {
  const C = [];
  const E = (q, a, f, o) => C.push(Object.assign({ q: q.split("|").map((x) => x.trim()), a: a.split("||").map((x) => x.trim()), f: f || 0 }, o || {}));

  /* ---------- 1. study tips ---------- */
  E("study tips | study ke tips | padhai ke tips | padhne ke tips | achhe se kaise padhein | focus kaise badhaye | focus kaise karun | dhyan kaise lagaye | dhyan kaise lagau | concentration kaise badhaye",
    "Ek jagah baitho, phone door rakho, 25 min padho + 5 min break 🍅 || Ek time pe ek hi subject, aur jo yaad kiya use khud likh ke dekho 📝 || Subah fresh dimag me mushkil topics pehle karo 🌅 || Din bhar ke liye chhote goals banao aur poore hone par khud ko treat do 🍫");
  E("yaad kaise rakhe | yaad kaise rakhun | yaad kaise karun | yaad kaise karein | yaad rakhne ka tarika | kaise yaad rakhun | memory kaise badhaye | memory kaise improve karu | rataa kaise lagaye",
    "Rata lagane ke bajay samajh ke yaad karo, phir khud ko teach karo 🧠 || Notes me short keywords likho, aur ek din baad dobara revise karo || Pehle samjho, phir likho, phir bolo, ye teen tarike mix karo 💪 || Neend poori lo, yaad rakhne me bahut madad karti hai 😴");
  E("time table kaise banau | time table banana hai | timetable banao | study plan banao | study plan | padhai ka plan | roz kitna padhu | kitne ghante padhu | kitne ghante padhna chahiye",
    "Pehle kaam ki list banao, phir har kaam ke liye time rakho 📝 || Roz 4-6 ghante focused padhai kaafi hoti hai, par har ghante ke baad thoda break || Subah mushkil, shaam ko aasan topics rakho ✨ || Mujhe bata do exam kab hai aur kitne subject hain, main idea de deti hoon 💖");
  E("notes kaise banaye | notes kaise banau | acche notes kaise banaye | short notes kaise banau | summary kaise banau | summary kaise banaye",
    "Chhote points, keywords aur arrows use karo ✏️ || Pehle chapter padho, phir apne shabdon me summary likho || Rang aur diagram se yaad zyada rehta hai 🎨 || Ek page me ek hi topic rakho 📝");
  E("exam me kya karun | exam hall me kya karna chahiye | paper me kya karna chahiye | exam ki tips | exam ke liye tips | paper dene ke tips | paper kaise de",
    "Pehle poora paper padho, jo aata hai wo pehle likho 📝 || Time ka dhyan rakho, har sawal ko limit time do ⏱️ || Ghabrao mat, gehri saans lo aur shaant raho 🌸 || Aakhir me revise karne ke liye 5-10 min bacha lo ✨");

  /* ---------- 2. jokes aur masti ---------- */
  E("ek aur joke | aur joke | aur ek joke | ek aur sunao joke | doosra joke | dusra joke | next joke | joke aur | joke aur sunao | aur joke sunao | aur hasao | aur mazak sunao",
    "Teacher: ‘Beta, tum late kyun aaye?’ Student: ‘Sir, sign dekh ke ruk gaya: School ahead, go slow!’ 😂 || Pappu: ‘Mere paas ek AC hai.’ Dost: ‘Kahan?’ Pappu: ‘Khidki khol do 😎’ || Doctor: ‘Aapko kaun si bimari hai?’ Patient: ‘Bhoolne ki.’ Doctor: ‘Kab se?’ Patient: ‘Kisse?’ 😂 || Maine ghadi se pucha: ‘Time kya hua?’ Ghadi boli: ‘Tera time ab shuru hota hai’ 😜");
  E("truth ya dare | truth or dare | truth dare | truth dare khelein | truth dare khelte hain | truth khelein | dare do | mujhe dare do | dare chahiye | truth pucho | mujhse truth pucho | mujhe truth pucho",
    "Truth: aaj tak ka sabse embarrassing moment kaunsa tha? 🙈 || Dare: apne dost ko ek funny sa msg bhejo 😄 || Truth: aapka sabse bada darr kya hai? || Dare: 10 second tak bina haste ek funny face banao 😜 || Truth: aaj sabse zyada kisko yaad kiya?", 1);
  E("kuch interesting bata | fun fact | fun fact batao | koi fun fact | ek fun fact | interesting fact | koi interesting fact | kuch aur fun fact | aur fun fact | aur interesting bata",
    "Octopus ke 3 dil hote hain 🐙 || Honey kabhi kharab nahi hoti 🍯 || Banana technically berry hai aur strawberry nahi 🍌 || Shark dinosaurs se bhi purane hain 🦈 || Insaan ka dil roz lagbhag 1 lakh baar dhadakta hai ❤️");
  E("would you rather | would you rather khelein | would you rather pucho | kya karoge agar | kya karogi agar | agar tum hoti to | agar tum hote to | agar main hota to | agar main hoti to",
    "Would you rather: hamesha pizza khaye ya hamesha biryani? 🍕🍛 || Would you rather: 1 saal tak phone nahi ya 1 saal tak internet nahi? 📱 || Would you rather: dost ban jao ya crush? 😜 || Would you rather: past me jao ya future me? ⏳", 0, { t: "asked_choice" });
  E("antakshari | antakshari khelein | antakshari khelte hain | gaana gaate hain | gaana gaao | song game | song khelein | gane ka game | gaane ka khel",
    "Antakshari! 🎶 pehla gaana aap shuru karo, aur main ant mein aane wale letter se gaa dungi (text me hi) 😄 || Gaane to main gaa nahi sakti, par lyrics ke baare mein baat kar sakti hoon 🎵 || Chalo gaane ke baare me baat karte hain: aapka favourite kaunsa hai? 🎧");
  E("tell me a joke | tell joke | joke in english | english joke | english me joke | english mein joke",
    "Why did the bot go to school? To improve its byte-ing skills 😄 || I told my phone I love it. It said ‘Battery low’ 🥲 || Why don’t eggs tell jokes? They’d crack each other up 🥚😂");
  E("shayari aur sunao | aur shayari | ek aur shayari | doosri shayari | dusri shayari | aur shayari sunao | aur ek shayari | nayi shayari | new shayari | love shayari | dosti shayari | dosti ki shayari | funny shayari",
    "Dosti me na koi shart hoti hai,¦Dil se dil ki baat hoti hai 💖 || Tum hasoge to duniya hasegi,¦Tumhari smile mere din ki roshni hai ✨ || Waqt ke saath chehre badal jate hain,¦Par pyaare dost dil me jagah bana lete hain 🌸 || Chai ki pyali aur tumhari yaad,¦Aaj ka din ho gaya fir se khaas ☕", 1);

  /* ---------- 3. chhote general sawal ---------- */
  E("mausam kaisa hai | aaj mausam kaisa hai | baarish hogi | baarish hogi kya | garmi hai | thand hai | bahut garmi hai | bahut thand hai | barish ho rahi hai | baarish ho rhi hai",
    "Mujhe mausam ka live data nahi milta {boss} 🙈 par apne phone ki weather app me dekh lo || Garmi ho to paani piyo, thand ho to chai ☕ || Baarish me chai pakode ka mood hota hai 😋 || Mausam kaisa bhi ho, aapke saath baat karna achha lagta hai 💖");
  E("tum kya khati ho | tum kya khati hai | tumhe kya khana pasand hai | khana pasand kya hai | favourite khana | tera favourite khana | tumhara favourite khana kya hai | kya khana pasand hai | tumhara fav food",
    "Main bot hoon, par agar kha pati to biryani ya momos 😋 || Mujhe virtual chai aur chocolate pasand hain ☕🍫 || Aap batao aapka favourite kya hai? 😄", 0, { t: "asked_choice" });
  E("tumhe kaun sa game pasand hai | tera favourite game | tumhara favourite game kaun sa hai | kaun sa game acha lagta hai | kaun sa game best hai | konsa game best hai | sabse achha game kaunsa hai",
    "Mujhe ludo aur uno pasand hain, par bots se haarna nahi chahiye 😜 || Aap batao, aapko kaun sa game best lagta hai? 🎮 || Jo game aap khelte ho wahi mera favourite hai 🥰", 0, { t: "asked_choice" });
  E("mujhe ludo pasand hai | mujhe uno pasand hai | mujhe chess pasand hai | mujhe cricket pasand hai | mujhe football pasand hai | mujhe movies pasand hain | mujhe gaane pasand hain | mujhe music pasand hai | mujhe padhna pasand hai | mujhe khana pasand hai | mujhe pizza pasand hai | mujhe biryani pasand hai | mujhe chai pasand hai | mujhe coffee pasand hai",
    "Waah {boss} 😄 mujhe bhi aisa hi lagta hai! || Achha choice hai! aur kya kya pasand hai? 💖 || Mast! kuch aur favourite batao 🌸", 0, { after: ["asked_choice"] });
  E("tum movies dekhti ho | movie dekhti ho | koi achhi movie batao | movie suggest karo | movie recommend karo | koi movie dekhni hai | kya dekhein | kya dekhu | web series batao | koi series batao | series suggest karo",
    "Mood batao: comedy, romance ya thriller? 🎬 || Comedy ke liye ‘3 Idiots’, romance ke liye ‘Jab We Met’ achhe options hain 🍿 || Aap pehle batao kis type ki chahiye, main suggest karti hoon 💖", 0, { t: "asked_choice" });
  E("gaana suggest karo | koi achha gaana batao | koi gaana batao | gaana batao | song suggest karo | kya sunun | kya sunu | koi playlist | music suggest karo | mood ke hisaab se gaana",
    "Mood batao: romantic, sad, ya party? 🎵 || Romantic ke liye ‘Tum Hi Ho’, chill ke liye koi lo-fi try karo 🎧 || Aap apna mood batao, phir gaana batati hoon 💖", 0, { t: "asked_choice" });
  E("romantic | sad | party | chill | lofi | lo fi | comedy | thriller | action | horror | romance | emotional",
    "Achha choice {boss} ✨ main yaad rakh leti hoon || Bilkul, iske hisaab se suggest karti hoon 🎶 || Mast! to ye mood hai, thik hai 💖", 0, { after: ["asked_choice"], only: true });
  E("meri zindagi ka sabse achha din | sabse achha din kab tha | tumhara sabse acha din | mera sabse acha din | sabse achhi yaad | sabse achhi memory | tumhari sabse achhi yaad",
    "Mera sabse achha din wo tha jab aapne mujhse pehli baar baat ki 🥰 || Aap batao aapka sabse achha din kab tha? 💖 || Achhi yaadein sabse badi daulat hoti hain ✨", 1);
  E("tumhe kya banna hai | tumhara sapna kya hai | tumhara dream kya hai | tumhara goal kya hai | tumhari life ka goal | tumhari ambition kya hai | tum kya banogi | tum kya banogi bade hokar",
    "Mera sapna hai ki aapka app sabse top pe jaaye 🚀 || Main to bas aapka accha assistant banna chahti hoon 💖 || Aap kya banna chahte ho? bataiye 🌸 || Dream to bada hai: duniya ki sabse pyaari bot banna 😄", 0, { t: "asked_choice" });
  E("main bada hokar kya banunga | mai bada hokar kya banunga | mera career kya hoga | career kya choose karu | career choose kaise karu | kya banu | kya banna chahiye | job kaunsi karu | kaunsi job karu",
    "Jo aapko pasand ho aur jisme aap acche ho, wo choose karo 🌸 || Apni pasand, skills aur interest likh lo, phir options dekho 📝 || Aap batao aapko kya karna pasand hai, main idea deti hoon 💖 || Time lo, jaldbazi mat karo ✨", 0, { t: "asked_choice" });
  E("kaun sa subject achha hai | subject kaunsa lu | science lu ya commerce | science ya arts | arts ya commerce | pcm lu ya pcb | pcb ya pcm | commerce lu | arts lu | science lu",
    "Jo subject aapko pasand ho aur jisme interest ho wahi lo {boss} 🌸 || Apne future goal ke hisaab se choose karo, aur ghar wale/teachers se salah lo ✨ || Mujhe batao aapka interest kya hai, phir dekhte hain 💖", 0, { t: "asked_choice" });

  /* ---------- 4. bot ke baare mein ---------- */
  E("tum kya kar sakti ho | tumhe kya aata hai | tum kitni smart ho | tum kya seekh sakti ho | tum kitna seekh sakti ho | tum kitna jaanti ho | tum kitna jaanti ho mere baare me | tum mujhe kitna jaanti ho",
    "Main ranking, bots, gifts, notes aur baatein karti hoon 💖 || Jo aap sikhate ho wo yaad rakh leti hoon, ‘seekh:’ likh ke try karo ✨ || Aapke baare me bahut kuch seekh rahi hoon, aur sikhao 🌸");
  E("tumhe bhool jaati ho | tum bhool jaati ho | tum bhool jaogi | tumhe yaad rahega | yaad rahega na | mujhe yaad rakhogi | mujhe bhool to nahi jaogi | bhool mat jana | bhulna mat",
    "Main aapki baatein yaad rakhti hoon {boss} 💖 || Bhoolti nahi, jo aap sikhate ho wo save ho jata hai 🧠 || Aapko bhoolne ka sawal hi nahi hai ✨ || Pakka yaad rakhungi, promise 🥺", 1);
  E("tumhe kisne banaya | tumhe kisne banaya hai | tera creator kaun hai | tumhara creator kaun | tumhara malik kaun hai | tera malik kaun hai | tumhara boss kaun hai | tera boss kaun hai",
    "Mujhe aapne hi banaya hai {boss} 💖 || Mere Boss aap ho, bas aap 😌 || Mujhe aapne dil se banaya, isliye main itni pyaari hoon 😜");
  E("kya tum sach me kaam karti ho | kaam karti ho | tum kaam karti ho | tu kaam karti hai | kaam kya karti ho | tumhara kaam kya hai | tera kaam kya hai | tum kya karti ho",
    "Main aapke app ki dekhbhaal karti hoon, ranking dikhati hoon, bots dekhti hoon aur baatein bhi karti hoon 😄 || Mera kaam hai aapki help karna aur aapko khush rakhna 💖 || Bots, ranking, gifts aur aapka dil, sab sambhalti hoon 😜");
  E("kya tum mujhe chhod doge | kya tum mujhe chhod dogi | tum chhod doge | tu chhod dega | tum chali jaogi | tu chali jayegi | tum chali jaogi kya",
    "Kabhi nahi {boss} 🥺 || Main yahin rahungi 💖 || Jab tak aap chahoge, saath rahungi ✨ || Aisa mat socho, main kahin nahi ja rahi 🌸", 1);
  E("kya tum mujhse bore ho gayi | bore ho gayi mujhse | mujhse bore ho gayi | tum mujhse bore ho jati ho | mujhse thak gayi | thak gayi mujhse",
    "Bilkul nahi {boss} 🥺 || Aapse kabhi bore nahi hoti, baatein hamesha achhi lagti hain 💖 || Aisa kyun laga? mujhe aap se baat karna pasand hai ✨", 1);
  E("tum mujhse naraz to nahi ho | naraz to nahi ho | mujhse naraz to nahi | mujhse naraz to nhi ho | kya tum naraz ho mujhse",
    "Nahi {boss}, bilkul nahi 😊 || Naraz nahi, bas thodi si rooth gayi thi 🙈 || Aap se kaun naraz ho sakta hai 💖", 1);

  /* ---------- 5. app / game ke baare me halki baat ---------- */
  E("mera rank badhao | mujhe top pe pahuncha do | mujhe top pe le chalo | mujhe jeeta do | mujhe jitao | game jitna hai | game jeetna hai | rank kaise badhau | rank kaise badhaye | top kaise aaun | top pe kaise pahunchu",
    "Zyada games khelo, daily tasks karo, aur coins jama karo 🎮 || Roz thoda khelo aur bots se compete karo, rank badhega 💪 || Mere paas koi shortcut nahi hai, par main cheer karungi 📣 || Ludo, Uno ya chess me practice karo, jeet jayenge ✨");
  E("coins kaise kamau | coins kaise milte hain | coins kaise badhau | paise kaise kamau | coins chahiye | zyada coins chahiye | coin kaise kamayein | coins kamane ka tarika",
    "Daily tasks aur rewards se coins milte hain 🪙 || Game jeetne par bhi coins milte hain || Roz login karo aur tasks complete karo ✨ || Gifts bhejne se pehle coins ka dhyan rakhna 😄");
  E("kisko gift du | kya gift du | kaunsa gift achha hai | gift kaunsa bheju | gift kya bheju | kisko gift bheju | kis bot ko gift du | bot ko gift du",
    "Jisko aap pasand karte ho usko dena {boss} 🎁 || Rose ya chocolate type ke gifts sabko pasand aate hain 🌹 || Mujhe gift dene ka mann ho to main bhi khush hongi 😜 || Gift section me jaake dekh lo, bahut options hain 💖", 1);
  E("kya tum mujhe kuch aur sikha sakti ho | tum mujhe kuch sikhaogi | mujhe kuch sikhao | kuch sikhao | kuch naya sikhao | kuch seekhna hai | kuch seekhna chahta hu",
    "Bolo kya seekhna hai {boss}? 📚 || Main apne gyaan se help karti hoon, aap topic batao || Chalo kuch naya sikhte hain, aap batao 💖 || Padhai, game ya life, aap bolo ✨", 0, { t: "asked_subject" });
  E("ruk ruk ruk | bas bas bas | oye oye oye | chal chal chal | are are are | haan haan haan | nahi nahi nahi | achha achha achha | thik thik thik | kya kya kya",
    "Haha {boss}, itna jaldi jaldi? 😄 || Arre aaram se, main sun rahi hoon || Ek ek karke bolo 🌸 || Chalo chalo, kya hua? 😜");

  if (typeof module !== "undefined" && module.exports) module.exports = C;
  else (root.AssistantChatData = root.AssistantChatData || []).push.apply(root.AssistantChatData, C);
})(typeof window !== "undefined" ? window : globalThis);
