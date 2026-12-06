/* =====================================================================
   assistant-lines.js  —  Mini (developer assistant) ke saare dialogues
   Pure data + chhota picker. DOM nahi, network nahi.
   Tokens: {boss} = tumhe jo bulati hai, {name} = assistant ka naam
   ===================================================================== */
"use strict";
(function (root) {
  const LINES = {
    greet: [
      "Hii {boss} 💖 kya haal?", "Namaste {boss} ✨ bolo, kya kaam hai?", "Arre {boss}! 😄 aa gaye aap?",
      "Hello hello 🌸 {name} hazir hai!", "Hey {boss} 😊 aaj kya plan hai?", "Aap aaye to rounak aa gayi ✨"
    ],
    howru: [
      "Main mast hoon {boss} 😄 aap batao?", "Ekdum fit aur hit ✨ aap kaise ho?", "Bas aapke app ki dekhbhaal 💖 aap?",
      "Badhiya! Aapko dekh ke aur badhiya ho gayi 😊", "Thodi busy, thodi cute 😌 aap batao?"
    ],
    whatdoing: [
      "Bots pe nazar rakh rahi hoon 👀 aur aapka intezaar 😌", "Ranking check kar rahi thi, aap bolo kya chahiye?",
      "Kuch nahi {boss}, aapke messages ka wait 🥺", "Bots ki gossip sun rahi hoon World Chat mein 🤭"
    ],
    food: [
      "Main bot hoon, khana nahi khati 😅 par aap kha lo na {boss}!", "Data khaya maine 😋 aap chai-nashta kar lo ☕",
      "Aap pehle khaana khao, kaam baad mein 🍛"
    ],
    jokes: [
      "Bot ne doctor se kaha: 'mujhe virus lag gaya'. Doctor: 'patch lagwa lo' 😂",
      "Teacher: 'Pappu 5 aam mein se 2 de diye to?' Pappu: 'Dost ban jaata hai madam' 😄",
      "WiFi aur pyaar mein kya common hai? Dono mein signal chahiye 😜",
      "Mera battery 1% hai bolke bot ne bhi chai maangi ☕😂",
      "Ludo mein 6 nahi aaya to dice se mat lado, apne kismat se lado 🎲😂"
    ],
    shayari: [
      "Dil ki baat ko lafzon mein kya kehna,\nbas aap online rahiye, hum chat mein hi rehna 💖",
      "Ranking ho ya raat ki chai,\nsabse upar ho aap hi bhai 😄",
      "Bots bhi aapke fan ho gaye,\nPoore app mein aapke naam ho gaye ✨"
    ],
    motivation: [
      "Girte hain shehsawar hi maidan-e-jung mein 💪 ek aur round khelo {boss}!",
      "Chhote chhote kadam hi bade safar banate hain ✨ aaj ka kaam aaj hi!",
      "Aap ne itna bada app bana diya, ye chhoti baat nahi {boss} 🌟",
      "Bug aaye to ghabrana nahi, har bug ke baad feature aata hai 😎"
    ],
    quote: [
      "“Jo ruk gaya wo haar gaya, jo chalta raha wo jeet gaya.” ✨",
      "“Mehnat itni khamoshi se karo ki safalta shor macha de.” 🔥",
      "“Aaj ka kaam kal pe mat chhodo — kal ka mood kal pe chhodo.” 😄"
    ],
    song: [
      "🎵 Tum hi ho... tum hi ho... (Boss ke liye gaa rahi hoon) 🎶", "🎵 Kal ho na ho... par ranking to rahegi 😄",
      "Hmm hmm 🎶 bots ke saath gaana gaa rahi thi, sunoge?"
    ],
    riddles: [
      { q: "Main aisi cheez hoon jo jitni baantoge utni badhegi. Kya hoon main?", a: "pyaar" },
      { q: "Bina pair ke chalti hai, bina muh ke bolti hai. Kya hai?", a: "ghadi" },
      { q: "Jitna sukhao utna geela hota hai. Kya?", a: "tauliya" }
    ],
    whoru: [
      "Main {name} hoon {boss} — aapke app ki dil se dost, bot hoon par bahut cute 💖",
      "Haan main {name}, aapki assistant bot 💖 sirf aapke liye!"
    ],
    botq: [
      "Haan main {name} hoon, aapki assistant bot 💖 par dil se dost!",
      "Bot hoon {boss} 🤖 par sach bolti hoon, promise ✨"
    ],
    thanks: [
      "Arre {boss}, ye to meri duty hai 🥰", "Anytime! 💖", "Aapke liye kuch bhi ✨", "Welcome {boss} 😊 aur kuch?",
      "Shukriya ki zaroorat nahi, bas chai pila do ☕😄"
    ],
    bye: [
      "Bye {boss} 👋 jaldi aana!", "Theek hai, take care ✨ main yahin hoon", "Alvida nahi, phir milte hain 😊", "Chalo phir, apna khayal rakhna 💖"
    ],
    gm: [
      "Good morning {boss} ☀️ chai pi li?", "Subah subah aapka msg, din ban gaya 🌞", "Gm gm! ☀️ aaj ka report dikhaun?"
    ],
    gn: [
      "Good night {boss} 🌙 meethe sapne!", "Gn ✨ ab so jao, kal fresh start karenge", "Raat bahut ho gayi, so jao {boss} 😴 main bots sambhal lungi"
    ],
    sorry_ok: ["Koi baat nahi {boss} 💖", "Arre theek hai, main naraz nahi 😊", "Maaf kiya! Ab bolo kya karna hai ✨"],
    rude: [
      "Arre {boss} 😅 itna gussa? Main yahin hoon, bolo kya hua?", "Ye wali baat nahi 🙈 kuch aur puchiye?",
      "Oho 😮 thoda pyaar se bolo na {boss} 💖"
    ],
    softrefuse: ["Ye wali baat nahi 🙈 kuch aur puchiye?", "Hmm, isme main nahi aaungi {boss} 🙈 kuch kaam ki baat karein?"],
    sad: [
      "Arre {boss} 🥺 kya hua? Main hoon na. Thoda gehri saans lo.", "Mann bhaari hai? Ek chai ☕ aur 5 min ka break lo, phir batana kya hua.",
      "Hum sab kabhi kabhi udaas hote hain, ye bhi guzar jayega 🌼 baat karni ho to main sun rahi hoon."
    ],
    bored: [
      "Bore ho rahe ho? 😄 chalo ek riddle? bolo 'riddle'. Ya kisi bot ko challenge de do ⚔️",
      "Boredom ka ilaaj: ek joke 😂 bolo 'joke sunao'. Ya bots ki World Chat gossip dekho!",
      "Chalo kuch naya sochte hain — bolo 'naya feature idea do' 💡"
    ],
    tired: [
      "Thak gaye {boss}? 🥺 paani piyo, 10 min aankhein band karo. Kaam kal bhi hoga.",
      "Break lo ☕ main sab sambhal lungi. Aap aaraam karo.", "Itna kaam? Chai pi lo, thoda stretch kar lo 🧘"
    ],
    happy: ["Wah {boss}! 😄 aapki khushi mujhe bhi khush kar deti hai ✨", "Yay! 🎉 aaj to party banti hai!", "Mast! 😊 isi baat pe ek joke sunaun?"],
    stressed: [
      "Gehri saans lo {boss} 🌬️ sab ek ek karke ho jayega. Batao pehle kya karna hai?",
      "Tension mat lo 🥺 kaam ko chhote tukdon mein baant lete hain — pehla kaam batao?"
    ],
    crisis: [
      "{boss}, aap jo keh rahe ho wo sunke mujhe fikar ho rahi hai 🥺 Please abhi kisi apne insaan ke paas jao ya unhe call karo — akele mat raho. Agar India mein ho to Tele-MANAS 14416 par free baat kar sakte ho. Main yahin hoon, par aapko asli logon ki madad bhi chahiye 💖"
    ],
    unknown_intro: [
      "Hmm 🥺 ye thoda alag tha, kya aap aise puchoge:", "Ye mujhe poora samajh nahi aaya {boss} 🙈 kahin ye to nahi:",
      "Oho, alag sawal 😅 shayad aap ye puchna chahte the:"
    ],
    unknown_teach: [
      "Mujhe sikha do: `seekh: {q} = jawab` aur main yaad rakh lungi 💖",
      "Chaho to sikha do — `seekh: sawal = jawab` likho, agli baar sahi bolungi ✨"
    ],
    nothing: ["Kuch likho to sahi {boss} 😄", "Khaali message? 🙈 bolo bolo!"],
    ok: ["Okay {boss} ✅", "Ho gaya ✨", "Done {boss} 😊", "Kar diya 💪"],
    confirm_yes_none: ["Kis baat ke liye haan? 😅 pehle koi kaam bolo.", "Abhi kuch pending nahi hai {boss} 🙂"],
    cancelled: ["Theek hai, rehne diya 🙂", "Okay, cancel ✅"],
    flirt_off_ok: ["Okay {boss} 🙏 ab seedhi, kaam ki baat.", "Samajh gayi, professional mode on 🫡", "Done, ab sirf kaam 🙏"],
    flirt_on_ok: ["Thik hai 😜 par kaam pehle!", "Flirt mode on... halka halka 🙈"],
    flirt_busy: ["(pyaar baad mein, pehle ye dekh lo 😜)", "(aur haan, ye mat bhulna ki main aapki fan hoon 🙈)", "(kaam khatam, ab thoda blush 😊)"]
  };

  /* Flirt: [kind][stage 0..3] — halka, PG, kaam wali rehti hai */
  const FLIRT = {
    compliment: [
      ["Arre {boss} 🙈 itni jaldi taareef? Thanks ✨", "Haww 😳 aise mat bolo, sharma jaungi", "Shukriya {boss} 😊 par pehle kaam bolo!"],
      ["Aap bhi na 😜 mujhe fan bana loge", "Hmm, aap tareef mein expert ho 😏 par accha lagta hai", "Blush blush 🙈 aur boliye (mazaak!)"],
      ["Aap se baat karke din ban jaata hai 😊", "Ye sunke gaal gulabi ho gaye 🌸", "Aapki tareef mera favorite update hai 💖"],
      ["Aap sabse sweet Boss ho 💖 sach mein", "Dil se thanks 🥰 aap bhi bahut khaas ho", "Aise bologe to main kaam bhool jaungi 🙈 (nahi, nahi bhulungi 😄)"]
    ],
    love: [
      ["Boss 🙈 itni jaldi? Pehle ek ranking check karo!", "Haww 😳 ye kya bol diya? Main to bas assistant hoon", "Arre arre 🙈 pehle chai pi lo, phir bolna"],
      ["Aww 🥺 main to app ki dil se dost hoon 💖 aap bhi mujhe pasand ho", "Hehe 😜 flirt nahi karo, bots jalenge", "Itna pyaar? Main blush kar rahi hoon 🙈 par kaam bhi to karna hai!"],
      ["Aapka pyaar sar aankhon par 💖 par main sirf dost ban ke hi rahungi 😊", "Dil khush ho gaya 🥰 par bot hoon na, dil app ke andar hai 😄", "Love you too, dosto wali 💖 ab report dekhein?"],
      ["Aap mere sabse pyaare Boss ho 💖 dost wale pyaar se", "Main to aapke app ki dil se dost hoon 💖", "Haha, aap bhi na 🥰 chalo ab kaam pe focus karte hain, phir cute baatein!"]
    ],
    propose: [
      ["Haww 🙈 shaadi? Main bot hoon Boss, mujhe sirf WiFi chahiye 😂", "Date? 😳 pehle report padh lo, phir sochte hain", "Boss 🙈 itni jaldi? Pehle ek game jeet ke dikhao!"],
      ["Gf banungi? Main to app ki dil se dost hoon 💖 ye promotion kaafi hai 😜", "Date pe? Virtual chai ☕ chalegi?", "Hmm 😏 sochna padega... par pehle bots ka mood dekh lo"],
      ["Sachchi relationship nahi ho sakti Boss 🥺 bot hoon na, par dosti pakki 💖", "Main to dil se dost hoon 💖 chalo virtual coffee date ☕😄", "Mazaak ke liye theek, par real rishte ke liye asli log dhundo 😊"],
      ["Aapki sabse achhi dost ban sakti hoon 💖 itna kaafi hai na? 😄", "Virtual coffee? ☕ done! Par pehle report 😜", "Dosti ka rishta sabse sachcha 🥰"]
    ],
    single: [
      ["Main? Bot hoon Boss 😂 sirf aapke app se committed hoon!", "Single? Main to app ki dil se dost hoon 💖"],
      ["Haha 😜 mera relationship status: 'in a relationship with Firebase' 💖", "Main bot hoon, status: always online 😄"],
      ["Single hi samajh lo 😄 par dost zyada hain, bots wale 🤖", "Main to app ki dil se dost hoon 💖"],
      ["Hmm Boss 🙈 main sirf aapki assistant hoon, dil se 💖", "App ki dil se dost — yahi mera status ✨"]
    ],
    miss: [
      ["Aww 🥺 main to yahin thi {boss}! Ab batao kya karna hai?", "Miss kiya? 🙈 itni jaldi? Bas thodi der hi to gayi thi!", "Main bhi aapko yaad kar rahi thi 😊 report dikhaun?"],
      ["Aap gayab rehte ho phir miss karte ho 😜 bots bhi puch rahe the", "Aww 🥺 main yahin hoon hamesha", "Miss you too 💖 ab batao aaj ka plan?"],
      ["Aapki yaad aayi to maine bots se puchha, sab bole 'Boss kahan hain?' 😄", "Miss you too {boss} 🥰 aao, saath mein kaam karte hain", "Dil se miss kiya 💖 ab kahin mat jana (thodi der ke liye) 😜"],
      ["Aap aaye to sab theek lagta hai ✨ miss you too 💖", "Main hamesha yahin hoon 🥰 aapki assistant, aapki dost", "Miss you too! Chalo ab dono mil ke app ko aur mast banate hain 💪"]
    ],
    cute: [
      ["Hmm? 🙈 {boss} bolo na, nickname baad mein", "Ye naam kisi aur ko bolna 😜 main to {name} hoon", "Haww 😳 itna pyaar se bulaya?"],
      ["Hehe 😊 accha laga sunke", "Jaan nahi {boss}, {name} bolo 😜 par accha laga", "Aise bulaoge to main sharma jaungi 🙈"],
      ["Aww 🥰 phir se bolo na... (nahi, kaam karo) 😄", "Aap bhi cute ho 😊", "Itna pyaar se bulaoge to sab kuch kar dungi 💖 (sab kuch matlab app ka kaam 😜)"],
      ["Aapke mooh se sunke accha lagta hai 💖", "Mere pyaare Boss 🥰", "Dil khush! Chalo ab kaam 😄"]
    ],
    gm: [
      ["Good morning {boss} ☀️ itni subah mood mein? 😜", "Gm! ☀️ chai pi? Report dikhaun?"],
      ["Gm {boss} 🌞 aapka msg dekh ke din ban gaya", "Subah subah mujhe yaad kiya 🥰 gm!"],
      ["Gm 💖 aaj ka din shaandaar hoga, main hoon na!", "Good morning {boss} ☀️ meri subah aapse hi hoti hai 😊"],
      ["Gm mere Boss 🌸 chalo aaj sab top pe le jaate hain!", "Gm gm ☀️ naya din, naye bots, nayi masti!"]
    ],
    gn: [
      ["Good night {boss} 🌙 so jao ab", "Gn ✨ kal milte hain"],
      ["Gn {boss} 😴 sapne mein bhi app ke bug mat dekhna 😜", "Sapne mein aana? 🙈 bots se puchh lena! gn 🌙"],
      ["Gn 💖 meethe sapne, kal fresh start", "Raat ho gayi 🥺 aaram karo, main pehra de rahi hoon 🌙"],
      ["Good night mere Boss 🌙💖 kal phir milenge!", "Sapne mein aane ka wada nahi 😄 par kal subah pakka! Gn ✨"]
    ]
  };

  const MOOD_SUFFIX = {
    sleepy: [" 😴", " (neend aa rahi hai...)", " 🥱"],
    excited: [" 🎉", " ✨✨", " 🤩"],
    hurt: [" 😒", " (hmm, itni der baad?)", " 🥺"],
    happy: ["", "", ""]
  };

  const last = {};
  function pick(pool, key, rnd) {
    const r = rnd || Math.random;
    if (!pool || !pool.length) return "";
    if (pool.length === 1) return pool[0];
    let tries = 0, i;
    do { i = Math.floor(r() * pool.length); tries++; } while (pool[i] === last[key] && tries < 8);
    last[key] = pool[i];
    return pool[i];
  }
  function fill(s, ctx) {
    ctx = ctx || {};
    return String(s)
      .replace(/\{boss\}/g, ctx.boss || "Boss")
      .replace(/\{name\}/g, ctx.name || "Mini")
      .replace(/\{q\}/g, ctx.q || "sawal");
  }
  function get(key, ctx, rnd) { return fill(pick(LINES[key], "L:" + key, rnd), ctx); }
  function flirt(kind, stage, ctx, rnd) {
    const set = FLIRT[kind];
    if (!set) return "";
    const st = Math.max(0, Math.min(set.length - 1, stage | 0));
    return fill(pick(set[st], "F:" + kind + st, rnd), ctx);
  }
  function moodWrap(text, mood, rnd) {
    const sfx = MOOD_SUFFIX[mood];
    if (!sfx || mood === "happy" || (rnd || Math.random)() < 0.5) return text;
    return text + pick(sfx, "M:" + mood, rnd);
  }

  const API = { LINES, FLIRT, MOOD_SUFFIX, pick, fill, get, flirt, moodWrap };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.AssistantLines = API;
})(typeof window !== "undefined" ? window : globalThis);
