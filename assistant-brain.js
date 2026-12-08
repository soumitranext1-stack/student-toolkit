/* =====================================================================
   assistant-brain.js  —  Mini ka dimaag (PURE logic, DOM nahi, network nahi)
   Export: normalize, fuzzyMatch, classify, extractEntities, reply (+ helpers)
   ===================================================================== */
"use strict";
(function (root) {
  const LN = (typeof require === "function" && typeof module !== "undefined") ? require("./assistant-lines.js") : root.AssistantLines;

  /* ------------------------- TEXT UTILITIES ------------------------- */
  const EMOJI = {
    "😍": " love ", "🥰": " love ", "😘": " love ", "❤️": " love ", "❤": " love ", "💖": " love ", "💕": " love ", "💗": " love ",
    "😂": " laugh ", "🤣": " laugh ", "😢": " sad ", "😭": " sad ", "😔": " sad ", "😞": " sad ", "🥺": " sad ",
    "😡": " gussa ", "😴": " neend ", "🙏": " pls ", "👍": " ok ", "😊": " happy ", "😄": " happy ", "😁": " happy "
  };
  // canonical : variants
  const VAR_SRC = {
    kya: "kia kyaa kyaa kiya?", hai: "he h hain hy hein hay hae", mein: "me mai mei", kaun: "kon kaon kown koun kaoun",
    abhi: "abi abhee", kitna: "kitne kitni ketna kitnaa ketne", nahi: "nhi nai nahin nahee nhin nehi", acha: "accha achha acchha achi acchi achcha achchha",
    bhi: "bhe bi bhee", ka: "ke ki kaa", kar: "karo kro kr kare karna krna kardo karde kijiye kijie karen karein kre",
    bata: "bta btao batao bataao bataa btana batana btado batado bataiye batayiye batado", raha: "rha rhe rahe rahi rhi rahaa",
    dikha: "dikhao dikhado dikhaao dikhana dikhaye dikhaiye dkha show dikhaa dikhaen dikhado dikhade", ho: "hoo", hu: "hun hoon hoo?",
    tum: "tu tm aap u you yu aapko?", tumhe: "tujhe tuje aapko tumko tumse?", tera: "teri tere tumhara tumhari tumhare aapka aapki aapke ur your",
    mera: "meri mere mra mri my", mujhe: "muje mjhe mujhko mjhko mujko me?", sabse: "sbse sabsy sbsy", zyada: "jyada zada jada zyda jyda zyd jyade zyaada",
    sab: "sabhi sbhi sb saare sare all", pyaar: "pyar pyr pyaaar piyar pyaarr mohabbat ishq", shaadi: "shadi shaadhi shadhi vivah marriage",
    luv: "lv lub lov", love: "luv", gf: "girlfriend gfriend", bf: "boyfriend bfriend", pls: "plz please plss plzz",
    bhej: "bhejo bhejna bhejdo bhejiye send bhejde bhejdo", bol: "bolo bolna boliye bolke bolo", bulwa: "bulwao bulwana bulwado bolwao bolwa bolwana",
    kaise: "kese kaisi kaisa", chup: "chupp chupkar", band: "bnd", chalu: "chalo? on? start", rakh: "rakho rakhna rakhdo rakhde", sunao: "suna sunana sunaiye",
    dekh: "dekho dekhna dekhiye", mile: "mila mili mile?", kal: "kl", aaj: "aj aaj", hafte: "hafta week weekly haftey", ranking: "rankings leaderboard lb topper toppers ranks",
    online: "onln onlin onlne", gift: "gifts gifts? tohfa", coins: "coin paise sikke", bots: "bot? botu", player: "players users user khiladi", thanks: "thank thx thnx tysm thankyou thanku shukriya shukriyaa dhanyawad",
    hata: "hatao hatado hatana hatade hatayo mitao mitado mitana mita delete remove undo", good: "gud", msg: "message messages msgs", min: "mins minute minutes", ghanta: "ghante hour hours hr hrs"
  };
  const VARIANTS = {};
  Object.keys(VAR_SRC).forEach((c) => VAR_SRC[c].split(" ").forEach((v) => { if (v && !/\?$/.test(v) && v !== c) VARIANTS[v] = c; }));
  // kuch variants jinko jaan-bujh kar skip karna hai (alag meaning)
  delete VARIANTS.me; // "me" -> neeche special handle
  VARIANTS.me = "mein";
  delete VARIANTS.u; VARIANTS.u = "tum";
  const PHRASES = [
    [/good\s*mor(?:ning)?|gud\s*morn\w*|suprabhat|shubh\s*prabhat/g, " gm "],
    [/good\s*night|good\s*nite|gud\s*nite|gud\s*night|goodnight|gdnight|gnite|shubh\s*ratri|shubh\s*raatri/g, " gn "],
    [/\bily\b/g, " love tum "], [/i\s*love\s*(?:you|u|yu)/g, " love tum "],
    [/\b8\s*-?\s*ball\b|eight\s*ball|\bpool\b/g, " eightball "], [/number\s*match/g, " numbermatch "],
    [/\bparty\s*room/g, " partyroom "]
  ];

  function normalize(text) {
    let s = String(text == null ? "" : text).toLowerCase();
    s = s.replace(/[\u{1F300}-\u{1FAFF}❤☀-➿]️?/gu, (m) => EMOJI[m] || EMOJI[m.replace("️", "")] || " ");
    PHRASES.forEach((p) => { s = s.replace(p[0], p[1]); });
    s = s.replace(/[^\p{L}\p{N}\s]/gu, " ");
    s = s.replace(/(.)\1{2,}/g, "$1");          // heyyyy -> hey
    const toks = s.split(/\s+/).filter(Boolean).map((t) => VARIANTS[t] || t);
    return toks.join(" ");
  }
  function tokenize(n) { return n ? n.split(" ") : []; }

  // Hinglish phonetic fold
  function fold(w) {
    return String(w).toLowerCase()
      .replace(/ph/g, "f").replace(/sh/g, "s").replace(/ee/g, "i").replace(/oo/g, "u").replace(/aa/g, "a")
      .replace(/w/g, "v").replace(/kh/g, "k").replace(/ck/g, "k").replace(/q/g, "k").replace(/z/g, "j").replace(/c(?!h)/g, "k")
      .replace(/x/g, "ks").replace(/(.)\1+/g, "$1");
  }
  // Damerau-Levenshtein (OSA), max se upar jaye to max+1
  function dist(a, b, max) {
    if (a === b) return 0;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    let p2 = null, p1 = [], cur = [];
    for (let j = 0; j <= lb; j++) p1[j] = j;
    for (let i = 1; i <= la; i++) {
      cur = [i]; let rowMin = i;
      for (let j = 1; j <= lb; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }
  function maxDist(len) { return len <= 3 ? 0 : len <= 7 ? 1 : 2; }
  // 0 = match nahi, warna similarity (0..1]
  function fuzzyMatch(a, b) {
    a = String(a).toLowerCase(); b = String(b).toLowerCase();
    if (a === b) return 1;
    const fa = fold(a), fb = fold(b);
    if (fa === fb) return 0.95;
    const L = Math.max(fa.length, fb.length), m = maxDist(Math.min(fa.length, fb.length) <= 3 ? 3 : L);
    const d = dist(fa, fb, m);
    return d <= m ? Math.max(0.5, 1 - d / L) : 0;
  }

  /* --------------------- VOCAB (typo correction) -------------------- */
  const VOCAB = new Set();
  const NOCORRECT = new Set(("kuch kaam nahi bahut yahan wahan abhi kabhi sabhi kaisa aisa waisa sirf thoda zyada kaafi pehle baad phir " +
    "theek thik sahi galat bilkul bhai dost mujhe tumhe hamein humein unhe inhe jaldi dobara pakka mana banao banana bana " +
    "kaun kaise kyun kyu kaha kahan kidhar hata ludo uno chess pool jackaroo jackroo jakaroo jaikaru jk party room trivia puzzle challenge rematch jeet jit jeeta haar hara haara score gaya gayi gya liya baare bare yaaddasht jaanti") .split(" "));
  function addVocab(words) { String(words).toLowerCase().split(/[\s,]+/).forEach((w) => { if (w.length >= 3) VOCAB.add(w); }); }
  function correctTokens(tokens, extraVocab) {
    const ev = extraVocab || [];
    return tokens.map((t) => {
      if (t.length < 4 || /\d/.test(t) || VOCAB.has(t) || NOCORRECT.has(t) || ev.indexOf(t) >= 0) return t;
      let best = null, bd = 99;
      const consider = (w) => {
        if (Math.abs(w.length - t.length) > 2) return;
        const ft = fold(t), fw = fold(w);
        if (ft[0] !== fw[0]) return;
        const m = maxDist(Math.min(ft.length, fw.length));
        if (!m && ft !== fw) return;
        const d = ft === fw ? 0 : dist(ft, fw, m);
        if (d <= m && d < bd) { bd = d; best = w; }
      };
      VOCAB.forEach(consider); ev.forEach(consider);
      return best || t;
    });
  }

  /* ----------------------------- INTENTS ----------------------------- */
  // I(id, group, "kw:weight ...", [[regex, weight], ...], opts)   opts: min, needs, noEnt, neg
  const INTENTS = [];
  const canon = (w) => VARIANTS[w] || w;
  function I(id, group, kw, res, opts) {
    const o = Object.assign({ min: 3 }, opts || {});
    const kws = {};
    String(kw || "").split(/\s+/).filter(Boolean).forEach((p) => {
      const m = p.split(":"); kws[canon(m[0])] = m[1] ? parseFloat(m[1]) : 2;
    });
    const neg = {};
    String(o.neg || "").split(/\s+/).filter(Boolean).forEach((p) => { const m = p.split(":"); neg[canon(m[0])] = m[1] ? parseFloat(m[1]) : 3; });
    INTENTS.push({ id, group, kws, res: res || [], neg, min: o.min, needs: o.needs, noEnt: o.noEnt });
    Object.keys(kws).forEach((w) => addVocab(w));
  }
  const R = (re, w) => [re, w];

  // ---- ranking / players ----
  I("top_rank", "data", "top:2 ranking:3 first:1 pehle:1 winner:2", [R(/\b(top|pehle|first)\s*\d+/, 4), R(/\b(aaj|hafte)\s+ka\s+top\b/, 4), R(/\b(number|no|nambar|nbr)\s*1\b/, 5), R(/\bkaun\s+(top|first|pehle|number)/, 3), R(/\btop\s+pe\b/, 4)], { neg: "mera:3 coins:4 gift:3 charm:4 bot:2 online:3" });
  I("my_rank", "data", "rank:2 position:2", [R(/\bmera\s+(rank|ranking|number|position)/, 7), R(/\bmain\s+kahan\b.*\b(rank|ranking)/, 7), R(/\bmera\s+kya\s+rank/, 7)]);
  I("top_coins", "data", "coins:3 amir:3 rich:3 richest:3 kamaye:3", [R(/\bsabse\s+zyada\s+.*coins?/, 7), R(/\bcoins?\s+.*sabse\s+zyada/, 7), R(/\bkaun\s+.*(amir|rich)/, 6)], { neg: "mera:5 mile:2" });
  I("my_coins", "data", "coins:2 balance:4", [R(/\bmera\s+(paas\s+)?(kitna\s+)?coins?/, 8), R(/\bcoins?\s+kitna\s+(hai|bacha)/, 6), R(/\bkitna\s+coins?\s+(hai|bacha)/, 6)], { neg: "sabse:5" });
  I("top_gifter", "data", "gift:1", [R(/\b(sabse\s+zyada|most)\s+.*gift\s+(deta|dene|diya|bhej\w*|dete)/, 9), R(/\bgift\s+kisne\b/, 8), R(/\bkaun\s+.*gift\s+(deta|dene|dete|bhejta)/, 8), R(/\bgift\s+(deta|dene)\s+wala/, 7)], { neg: "mile:3 bot:2 mehnga:5" });
  I("top_charm", "data", "charm:5", [R(/\bcharm\s+.*(sabse|kiske|kaun)|\b(sabse|kiske)\s+.*charm/, 5)], { neg: "mera:2" });
  I("who_online", "data", "online:3 player:1", [R(/\bkaun\s+(kaun\s+)?(sa\s+)?(player\s+)?online/, 5), R(/\bonline\s+(kaun|players?)/, 4)], { neg: "bot:5" });
  I("new_players", "data", "naye:3 naya:3 new:2 join:2 aaye:1", [R(/\bnaye?\s+(player|log|user)/, 6), R(/\bnew\s+player/, 6), R(/\bnaye\s+aaye/, 5)]);
  I("player_info", "data", "profile:3 level:3 exp:3 vip:3 details:2 info:2", [R(/\b(uska|uski|iska|iski|uske|iske)\s+(level|exp|vip|profile|charm|info|details)/, 8), R(/\b(profile|level|exp|vip|info)\s+(bata|dikha|kya)/, 3)], { neg: "mera:2" });
  I("user_gifts", "data", "", [R(/\b(usne|isne|usko|us\s+ne)\s+.*gift/, 9), R(/\b(uska|uski)\s+gift/, 8)]);
  // ---- bots ----
  I("bots_online", "bots", "online:3 bot:2", [R(/\bbots?\b.*\bonline|\bonline\b.*\bbots?\b/, 6)], { neg: "kitna:0" });
  I("bots_count", "bots", "bot:1", [R(/\bkitna\s+bots?\s*(hai|hain)?\b/, 6), R(/\bbots?\s+kitna\b/, 6), R(/\bkitne\s+bots?\s+hai/, 7)], { neg: "online:5 mood:5" });
  I("bot_status", "bots", "", [R(/\bkya\s+kar\s+raha\b/, 4), R(/\b(kaha|kahan|kidhar)\s+(hai|hain)\b/, 2), R(/\bkaisa\s+hai\b/, 1), R(/\bstatus\b/, 3)], { needs: "bot" });
  I("bot_talkative", "bots", "bolta:4 bolti:4 talkative:4 chatterbox:4 baatuni:4 bakbak:4", [R(/\bkaun\s+(sabse\s+)?(zyada\s+)?(bolta|bolti|baat)/, 6)]);
  I("bot_mood", "bots", "mood:4 salty:3 hyped:3 kharab:3", [R(/\bbots?\b.*\bmood|\bmood\b.*\bbots?/, 5)], { neg: "kar:6" });
  I("bot_beat_me", "bots", "haraya:5 hara:4 haar:3 jeeta:2 harata:4 harati:4", [R(/\b(kis|kaun)\s+(se\s+)?bot\s+ne\s+.*(haraya|hara|jeet)/, 8)]);
  I("bot_bff", "bots", "bff:5 bestie:4 bro:2", [R(/\bkaun\s+mera\s+(bff|bro|bestie|dost)/, 8), R(/\bmera\s+(bff|bestie)/, 6)]);
  I("dm_bot", "ctrl", "dm:3", [R(/\bdm\b.*\b(bhej|kar)|\b(bhej)\b.*\bdm\b/, 9), R(/\bko\s+(message|msg)\s+bhej/, 8)]);
  // ---- gifts ----
  I("gifts_today", "gift", "gift:2 aaj:1 mile:3", [R(/\bkitna\s+gift\s+(mile|aaye|mila)/, 8), R(/\bgift\s+(mile|aaye)\b/, 5), R(/\baaj\s+.*gift\b/, 3)], { neg: "bot:3 mehnga:5 deta:5 wallet:5" });
  I("gifts_from_bots", "gift", "", [R(/\b(kis|kaun)\s+(se\s+)?bot\s+ne\s+(mujhe\s+)?gift/, 10), R(/\bbot\s+ne\s+.*gift\s+(diya|bheja)/, 9), R(/\bbots?\s+(ke|se)\s+gift/, 6)]);
  I("priciest_gift", "gift", "mehnga:4 mehenga:4 expensive:4 costly:4", [R(/\bsabse\s+(mehnga|costly|expensive)\s+gift|\bmehnga\s+gift|\bcostly\s+gift/, 9)]);
  I("gift_wallet", "gift", "wallet:5", [R(/\bgift\s+wallet\b|\bmera\s+gifts?\b/, 6)]);
  I("reward_cap", "gift", "cap:3 reward:3 bacha:2", [R(/\breward\s+cap\b|\bdaily\s+reward\b|\bcap\s+(kitna|bacha)/, 8), R(/\breward\s+kitna\s+bacha/, 8)], { neg: "kar:6" });
  // ---- chats ----
  I("unread", "chat", "unread:6 pending:2", [R(/\bunread\b/, 6), R(/\bkitna\s+(msg|message)\s+(aaye|aaya|pending)/, 7)]);
  I("world_recent", "chat", "world:3", [R(/\bworld\s*chat\b/, 5), R(/\blast\s+\d+\s+(world\s+)?msg/, 7), R(/\bworld\s+mein\b/, 4)], { neg: "bulwa:9 bol:5" });
  I("who_msged", "chat", "", [R(/\bkisne\s+(mujhe\s+)?(msg|dm)/, 9), R(/\bkis\s+ne\s+(mujhe\s+)?(msg|dm)/, 9)]);
  // ---- games ----
  I("popular_game", "game", "popular:3", [R(/\b(kaun\s+sa|konsa|kaunsa)\s+game\s+(sabse\s+)?zyada/, 9), R(/\bsabse\s+zyada\s+(khela|khel)/, 8)]);
  I("party_rooms", "game", "partyroom:6 rooms:3 room:3", [R(/\bpartyroom\b/, 6), R(/\bparty\s+room/, 6)], { neg: "bulwa:5" });
  I("who_where", "game", "", [R(/\bkaun\s+kis\s+game\s+mein/, 9), R(/\bkaun\s+kaun\s+.*khel/, 8)]);
  // ---- app ----
  I("app_health", "health", "health:5", [R(/\bapp\s+(theek|thik|sahi|ok)\b/, 9), R(/\bapp\s+ka\s+status/, 8), R(/\bsab\s+theek\s+hai\s+na\b/, 5)]);
  I("errors", "health", "error:5 errors:5 bug:3 crash:4", [R(/\bkoi\s+error|\berrors?\s+(aaya|dikha|log)/, 8)]);
  I("daily_report", "health", "report:6 summary:4", [R(/\baaj\s+ka\s+(report|summary)/, 8), R(/\breport\s+(do|dikha|bata)/, 8)]);
  // ---- utility ----
  I("note_add", "util", "", [R(/^(yaad\s+dila\w*|remind\s*me|note\s+kar|note|todo|task\s+add)\b/, 9)], { neg: "baad:6" });
  I("notes_show", "util", "notes:5", [R(/\bnotes?\s+(dikha|list)|\bmera\s+notes?|\btodo\s+(list|dikha)|\btasks?\s+dikha/, 9)]);
  I("task_done", "util", "", [R(/\b(task\s+)?done\s+\d+|\b\d+\s+done\b|task\s+\d+\s+(done|ho\s+gaya|complete)/, 9)]);
  I("reminder", "util", "", [R(/\d+\s*(min|ghanta)\s+baad.*(yaad|remind)|(yaad|remind)\w*.*\d+\s*(min|ghanta)/, 10), R(/\d+\s*(min|ghanta)\s+baad/, 5)]);
  I("calc", "util", "calculate:6 calc:6", [R(/\bkitna\s+hota\s+hai\b/, 5)]);
  I("date_time", "util", "date:3 tarikh:4 baje:4 samay:4 time:3", [R(/\baaj\s+(ki\s+)?(date|tarikh)|\baaj\s+kaun\s+sa\s+din|\bkya\s+(time|samay|din|date)\b|\bkitne\s+baje|\btime\s+(kya|kitna)\b|\babhi\s+ka\s+time/, 9)], { neg: "pe:3 par:3" });
  I("days_left", "util", "", [R(/\bkitna\s+din\s+(baaki|bache|bacha|baki)|\bdays?\s+left/, 10)]);
  I("idea", "util", "idea:4", [R(/\b(naya|new)\s+(feature\s+)?idea|\bfeature\s+idea|\bkya\s+naya\s+banau|\bidea\s+do\b|\broadmap\b/, 9)]);
  // ---- controls ----
  I("unmute", "ctrl", "unmute:9", [R(/\bbolne\s+(do|de)\b|\bchup\s+mat\b|\bmute\s+hata/, 9), R(/\bsab\s+bots?\s+(on|chalu)\b/, 10)]);
  I("mute", "ctrl", "mute:6 chup:6 silent:5", [R(/\bchup\s+kar/, 9)], { neg: "mat:6 unmute:9 flirt:6" });
  I("flirt_bots", "ctrl", "", [R(/\bbots?\s+(ka|mein)\s+flirt\s+(band|chalu|on|off|kar)/, 12), R(/\bbots?\s+flirt\s+(band|chalu|on|off)/, 12), R(/\bflirt\s+.*\bbots?\b.*(band|chalu|on|off)/, 10)]);
  I("reward_cap_set", "ctrl", "", [R(/\breward\s+cap\s+\d+|\bcap\s+\d+\s+kar|\breward\s+cap\b.*\bkar\b/, 11)]);
  I("invite_gap", "ctrl", "", [R(/\binvite\s+gap|\bbot\s+invite/, 10)]);
  I("world_say", "ctrl", "bulwa:9", [R(/\bworld\s+(chat\s+)?mein\b.*\bse\b.*\b(bulwa|bol)/, 11), R(/\bse\s+bulwa/, 9)]);
  I("wish_all", "ctrl", "wish:4 badhai:4 mubarak:4", [R(/\bsab\s+bots?\s+se\s+.*(wish|badhai|mubarak)/, 11), R(/\b(diwali|holi|eid|christmas|navratri|rakhi|newyear)\s+(ki\s+)?wish/, 10)]);
  I("set_mood", "ctrl", "", [R(/\bmood\s+(happy|salty|hyped|khush|chidha)\s*(kar)?/, 10), R(/\b(happy|salty|hyped)\s+kar\b/, 9)]);
  I("reset_bots", "ctrl", "", [R(/\bbots?\s+(ka\s+)?(data\s+)?reset|\breset\s+bots?|\bbots?\s+ka\s+data\s+(saaf|clear|delete|hata)/, 12)]);
  I("set_dp", "ctrl", "dp:5 photo:3 photos:3 image:3 images:3 pic:3 pics:3", [R(/\b(dp|photo|photos|pic|pics|image|images)\b.*\b(laga|badal|set|rakh|kar|change)|\b(laga|set|badal)\b.*\b(dp|photo|photos|pic|image)/, 7)], { neg: "reset:6 store:5" });
  I("set_frame", "ctrl", "frame:4 banner:4", [R(/\b(frame|banner)\b.*\b(laga|badal|set|rakh|kar|change)|\b(laga|set|badal)\b.*\b(frame|banner)/, 6)], { neg: "store:9 naya:3 new:3 banao:5" });
  I("store_frame", "ctrl", "frame:2 frames:2", [R(/\bstore\s+(pe|par|mein)\b.*\bframes?\b|\bframes?\b.*\bstore\b/, 11), R(/\b(naya|new)\s+frame\b|\bframes?\s+(add|banao|bana)\b/, 8),
    R(/\b(add|daal|dal|upload|publish|list)\b.*\bframes?\b|\bframes?\b.*\b(add|daal|dal|upload|publish|list)\b/, 9), R(/\bframes?\s*\/\s*\S+\.(webp|png|gif)/, 10), R(/\bstore\s+(pe|par|mein)\b.*\b(add|daal|dal|dalo|rakh|laga|list|publish|upload|bhej)\b|\b(list|add|publish|upload)\b.*\bstore\b/, 9)], { neg: "bots:3 hata:9" });
  I("about_me", "learn", "", [R(/\b(mere|mera|meri)\s+(baare|bare)\b.*\b(kya|kitna|batao|bata)\b|\bmujhe\s+kitna\s+jaan\w*|\bkya\s+kya\s+yaad\s+hai\b.*\b(mera|mere|mujhe)\b|\b(meri|mera)\s+yaaddasht\b/, 14)]);
  I("auto_mem_toggle", "learn", "", [R(/\b(auto|khud\s*se|apne\s*aap)\b.*\byaad\b.*\b(band|off|mat|chalu|on|start|shuru)\b|\b(band|off|chalu|on)\b.*\bauto\s*yaad\b/, 14)]);
  I("play_with_mini", "ctrl", "", [R(/\b(mini|tum|tera)\b.*\b(sath|saath)\b.*\b(khel\w*|game|play)\b|\b(khel\w*|game)\b.*\b(mini|tum|tera)\b.*\b(sath|saath)\b|\b(mere|mera|mujhse)\b.*\b(sath|saath)\b.*\bkhel\w*|\bkhel\w*\b.*\b(mere|mera)\b.*\b(sath|saath)\b/, 14),
    R(/\bchallenge\b|\brematch\b/, 14), R(/\bmini\b.*\b(game|khel\w*)\b|\b(game|khel\w*)\b.*\bmini\b/, 14), R(/\b(tum|tu)\b.*\bkhel(ogi|egi|oge|ega)\b|\bmujhse\b.*\bkhel\w*/, 14),
    R(/\b(ek\s+aur|dobara|phir\s+se)\b.*\b(game|khel\w*|match|round)\b/, 13)], { neg: "frame:6 party:6 invite:3" });
  I("game_result", "ctrl", "", [R(/\b(jeet|jit|jeeta|jita)\b.*\b(gaya|gayi|gya|liya|lia|hu|hoon)\b|\bmaine\b.*\b(jeet|jit|jeeta|haar|hara)\w*|\b(haar|hara|haara)\b.*\b(gaya|gayi|gya|hu|hoon)\b|\bmain\b.*\b(jeet|jit|haar|hara)\w*/, 14), R(/\b(humara|hamara|mera\s+aur\s+tera|hum\s+dono\s+ka)\s+score|\bscore\s+kya\b|\bkaun\s+aage\b|\bjeet\s+haar\b/, 14)], { neg: "bots:5 bot:5 ranking:5 rank:5" });
  I("open_game", "ctrl", "", [R(/\b(ludo|uno|chess|pool|eightball|8\s*ball|jackaroo|jackroo|jakaroo|jaikaru|jk|budget\s*clash|couple\s*arena|bestie|trap\s*door|tile\s*race|pocket\s*territory|mind\s*clash|mind\s*sync|number\s*match|speed\s*math|brain\s*puzzle|word\s*duel|trivia|love\s*meter|most\s*likely)\b.*\b(khol\w*|open|chalu|start|shuru|khel\w*|launch|play|chal\w*|le\s*chal|jao)\b|\b(khol\w*|open|chalu|start|shuru|khel\w*|launch|play|chal\w*|le\s*chal|jao)\b.*\b(ludo|uno|chess|pool|8\s*ball|jackaroo|jackroo|jakaroo|jaikaru|jk|budget\s*clash|couple\s*arena|bestie|trap\s*door|tile\s*race|pocket\s*territory|mind\s*clash|mind\s*sync|number\s*match|speed\s*math|brain\s*puzzle|word\s*duel|trivia|love\s*meter|most\s*likely)\b/, 12)], { neg: "frame:6 store:4 gift:6 rank:4" });
  I("open_party", "ctrl", "", [R(/\b(party|partyroom)\b.*\b(bana\w*|create|khol\w*|open|start|shuru|chalu)\b|\b(bana\w*|create|khol\w*|open|start|shuru|chalu)\b.*\b(party|partyroom)\b/, 20)], { neg: "kaun:6 kitne:6 kahan:6 kitna:6 frame:6" });
  I("open_room", "ctrl", "", [R(/\b(game\s+)?room\b.*\b(bana\w*|create|host)\b|\b(bana\w*|create|host)\b.*\broom\b/, 10)], { neg: "party:6 frame:6" });
  I("open_tab", "ctrl", "", [R(/\b(store|shop|ranking|leaderboard|tasks?|profile|chats?|games?|tools?|stories|story|bff)\b.*\b(khol\w*|open|jao|le\s*chal)\b|\b(khol\w*|open|le\s*chal|jao)\b.*\b(store|shop|ranking|leaderboard|tasks?|profile|chats?|games?|tools?|stories|story|bff)\b/, 10)], { neg: "frame:6 add:6 daal:6 gift:6" });
  I("frame_files", "ctrl", "", [R(/\bframes?\b.*\b(files?|folder|list|dikha|kaun\s+kaun|konse|kitne|available|hai\s+kya|kya\s+kya)\b|\b(files?|folder)\b.*\bframes?\b|\bkaun\s+kaun\s+(se\s+|sa\s+)?frames?\b|\bsab\s+frames?\s+dikha/, 10)], { neg: "laga:6 add:6 daal:6 upload:6 hata:6" });
  I("store_frame_undo", "ctrl", "", [R(/\b(last|pichla|abhi\s+wala|jo\s+abhi)\b.*\bframe\b.*\b(hata|wapas)\b|\bframe\b.*\bstore\s+se\b.*\bhata\b|\bstore\s+se\b.*\bframe\b.*\bhata\b|\bframe\b.*\bhata\b.*\bstore\b/, 14)]);
  I("reset_look", "ctrl", "", [R(/\b(dp|look|frame|photo)\s+reset|\boriginal\s+(dp|look)|\breset\s+(dp|look)/, 11)]);
  I("rename_bot", "ctrl", "", [R(/\b(naam|name)\s+.*\b(rakh|badal|kar)\b/, 7), R(/\bbio\s+.*\b(rakh|badal|kar)\b/, 7)], { needs: "bot" });
  I("open_studio", "ctrl", "", [R(/\bbot\s+studio/, 10)]);
  I("settings", "ctrl", "settings:6 setting:6", [R(/\bsettings?\b/, 6)]);
  // ---- PHONE POWER (Jarvis APK me chalta hai; browser me bas bata deta hai) ----
  const PH_APPS = "whatsapp|watsapp|insta|instagram|facebook|fb|chrome|gmail|maps?|camera|gallery|spotify|telegram|snapchat|calculator|clock|alarm|messages?|photos|play\\s*store|contacts|dialer|netflix|hotstar|paytm|phonepe|gpay|twitter|linkedin";
  const PH_NEG = "party:8 partyroom:8 room:6 ludo:8 uno:8 chess:8 bots:8 bot:6 frame:8 store:6";
  I("phone_youtube", "phone", "", [
    R(/\b(you\s*tube|youtube|yt|utube)\b.*\b(chal\w*|play|laga\w*|baja\w*|search|dhund\w*|dekh\w*|sun\w*|khol\w*|open)\b/, 16),
    R(/\b(chal\w*|play|laga\w*|baja\w*|dekh\w*|sun\w*|khol\w*)\b.*\b(you\s*tube|youtube|yt)\b/, 16),
    R(/\b(gaana|gana|gane|gaane|song|songs|video|videos|bhajan|music|trailer)\b.*\b(chal\w*|play|laga\w*|baja\w*|sun\w*|dekh\w*)\b|\b(chal\w*|play|laga\w*|baja\w*)\b.*\b(gaana|gana|gane|gaane|song|songs|video|videos|bhajan|music|trailer)\b/, 13)
  ], { neg: PH_NEG + " pause:6 roko:6 next:6 agla:6 pichla:6" });
  I("phone_screen_off", "phone", "", [R(/\bscreen\b.*\b(off|band|lock)\b|\b(off|band|lock)\b.*\bscreen\b|\bphone\s+lock\b|\block\s+kar\b/, 18)], { neg: "bots:8 party:8" });
  I("phone_back", "phone", "", [R(/^(?:(?:jarvis|mini)\s+)?(?:p(?:i|ee)chh?e\s+(?:jao|ja)|back(?:\s+(?:jao|ja|kar|dabao|button))?|wapas\s+(?:jao|ja))$/, 18)]);
  I("phone_home", "phone", "", [R(/\bhome\s*(?:screen|page)?\s*(?:pe|par|per)?\s*(?:jao|ja|le\s*chal|dikha\w*)\b|\bhome\s+(?:button|dabao|screen)\b/, 18)], { neg: "couple:8 bots:6 tab:6 ghar:3" });
  I("phone_recents", "phone", "", [R(/\brecents?\b.*\b(?:dikha\w*|khol\w*|open|apps?)\b|\bapp\s+switch\b/, 16)]);
  I("phone_scroll", "phone", "", [R(/\b(?:scroll|swipe)\b/, 16), R(/\b(?:neeche|niche|nichey|upar|ooper|oopar)\b.*\b(?:jao|ja|scroll|swipe)\b/, 12)], { neg: "bots:6 party:6" });
  I("phone_open_app", "phone", "", [
    R(new RegExp("\\b(?:" + PH_APPS + ")\\b.*\\b(?:khol\\w*|open|chal\\w*|start|launch|jao)\\b|\\b(?:khol\\w*|open|launch|start)\\b.*\\b(?:" + PH_APPS + ")\\b"), 16),
    R(/\b\w+\s+app\s+(?:khol\w*|open|launch|chal\w*)\b|\bapp\s+(?:khol\w*|open)\b/, 12)
  ], { neg: "frame:6 store:4 game:4 ludo:8 bots:6 party:6" });
  I("phone_torch", "phone", "", [R(/\b(?:torch|tourch|flash\s*light|flashlight)\b/, 18)]);
  I("phone_volume", "phone", "", [R(/\b(?:volume|awaaz|awaz|aawaz)\b/, 17)], { neg: "party:6 mic:6 bots:6 frame:6" });
  I("phone_media", "phone", "", [
    R(/\b(?:next|agla|aage|skip|pichla|previous|prev)\s+(?:gaana|gana|song|video|track)\b|\b(?:gaana|gana|song|music|video)\s+(?:pause|roko|ruko|stop|resume|next|skip)\b|\b(?:pause|roko|ruko|resume)\b.*\b(?:gaana|gana|song|music|video)\b/, 17),
    R(/^(?:pause|resume)(?:\s+kar)?(?:\s+do)?$/, 17)
  ], { neg: "party:8 room:6" });
  I("phone_setup", "phone", "", [R(/\baccessibility\b|\bphone\s*(?:power|control|setup|permission)\b|\bjarvis\s+(?:setup|setting|permission)\b/, 18)]);
  I("clear_history", "ctrl", "", [R(/\b(chat|history)\s+(saaf|clear|delete|hata|mita)/, 10)]);
  // ---- learning / meta ----
  I("list_taught", "learn", "", [R(/\bkya\s+kya\s+(sikha|seekha|yaad)|\bseekha\s+hua|\bsikhaya\s+hua|\btaught\b|\bkitna\s+seekha/, 10)]);
  I("forget", "learn", "forget:8", [R(/\bbhool\s+ja\b|\bbhul\s+ja\b|\bforget\b/, 9)]);
  I("unknown_list", "learn", "", [R(/\bunknown\s+(sawal|list)|\bjo\s+samajh\s+nahi\s+aaya|\bkya\s+nahi\s+(aata|samjhi)/, 10)]);
  I("wrong", "learn", "galat:6 wrong:6", [R(/\b(galat|wrong)\b|\bsahi\s+nahi\b|\bye\s+nahi\s+(chahiye|puchha)/, 7)], { neg: "kar:3" });
  I("help", "meta", "help:6 madad:6 commands:6 menu:5", [R(/\bkya\s+kya\s+kar\s+sak|\bkaise\s+use\b|\btum\s+kya\s+kar\s+sakti/, 9)]);
  // ---- flirt / pyaar ----
  I("flirt_stop", "flirt", "serious:6 professional:6", [R(/\bflirt\s+(mat|band|off|stop|nahi)|\bmat\s+(kar\s+)?flirt/, 12), R(/\b(bas|bass)\s+kar\b|\bbas\s+karo\b/, 9), R(/\bserious\s+(baat|ho|mode)/, 11), R(/^stop$|\bstop\s+(it|kar|ye)/, 9), R(/\bye\s+sab\s+band/, 9)], { neg: "bots:6 mute:5" });
  I("flirt_on", "flirt", "", [R(/\bflirt\s+(on|chalu|start|kar\s+sakti)/, 12)], { neg: "bots:9" });
  I("compliment", "flirt", "cute:4 pyari:4 pyara:4 beautiful:4 sundar:4 gorgeous:4 handsome:4 hot:3 sweet:3 smart:3", [R(/\btum\s+.*(cute|pyari|pyara|smart|beautiful|hot|sundar|sweet|best|acha|badhiya|gorgeous|handsome)/, 6)], { neg: "rank:6 ranking:6 bot:3 mera:2" });
  I("love", "flirt", "love:5 pyaar:6 dil:2", [R(/\blove\b.*\b(tum|mini)\b|\bpyaar\b|\bi\s+love\b/, 8)], { neg: "miss:6 bots:5" });
  I("propose", "flirt", "shaadi:6 gf:5 bf:3 banogi:6 date:2 propose:6 marry:6", [R(/\bshaadi\b|\bmarry\b|\bgf\b|\bgirlfriend\b|\bdate\s+(pe|par|mein)\b|\bdate\s+chal|\bbanogi\b|\bpropose\b/, 8)], { neg: "aaj:5 days:5 din:5" });
  I("single_q", "flirt", "single:6 committed:5", [R(/\bsingle\s+ho\b|\b(bf|boyfriend)\s+hai\b|\bkoi\s+hai\s+tera\b|\btera\s+(bf|boyfriend)\b|\brelationship\s+status/, 10)]);
  I("miss", "flirt", "miss:6", [R(/\bmiss\b|\byaad\s+aa/, 8)], { neg: "dila:9 rakh:9" });
  I("cuteword", "flirt", "jaan:5 baby:5 babu:5 shona:5 sweetheart:5 darling:5 honey:5 jaanu:5 sona:4", [R(/\b(jaan|baby|babu|shona|sweetheart|darling|jaanu)\b/, 5)], { neg: "love:3 gn:6 gm:6" });
  I("naraz", "flirt", "naraz:6 gussa:5 rooth:6 manao:6 sorry:5 maaf:5", [R(/\bnaraz\b|\bgussa\b|\brooth\b|\bmanao\b|\bsorry\b|\bmaaf\b/, 6)], { neg: "bot:3 mood:5" });
  I("gm", "flirt", "gm:9", [R(/\bgm\b/, 9)]);
  I("gn", "flirt", "gn:9", [R(/\bgn\b|\bsapne\s+mein\s+aana/, 9)]);
  // ---- care ----
  I("sad", "care", "udaas:6 dukhi:6 sad:5 rona:5 akela:5 lonely:5 tanha:5 depressed:6", [R(/\bmann?\s+nahi\s+(lag|kar)|\bman\s+nahi\s+lag|\bdil\s+(tut|bhaari|dukh)|\bfeel\s+low|\bakela\s+(feel|lag)/, 9)]);
  I("bored", "care", "bore:6 boring:6 timepass:5", [R(/\bbore\b|\btime\s+pass|\bkuch\s+kaam\s+nahi\b/, 8)]);
  I("tired", "care", "thak:6 thaka:6 thakan:6 thakaan:6 neend:4 sleepy:4", [R(/\bthak\w*/, 6)]);
  I("happy", "care", "khush:5 happy:5 mast:3 maza:3 excited:4 yay:4", [R(/\b(khush|happy|excited|yay)\b/, 5)], { neg: "kar:3 mood:4 bot:2" });
  I("stressed", "care", "tension:6 stress:6 pareshan:6 ghabra:5 chinta:5 worried:5 anxious:5", [R(/\btension\b|\bstress\b|\bpareshan\b/, 7)]);
  // ---- small talk ----
  I("greet", "talk", "hi:4 hello:4 hey:4 namaste:4 hola:3 yo:3 oye:3 sup:3", [R(/^(hi|hello|hey|namaste|hola|yo|oye|sup|hlo|helo)\b/, 6)], { neg: "kaun:3" });
  I("howru", "talk", "", [R(/\bkaise\s+(ho|hai)\b|\bkya\s+haal\b|\bhaal\s+chal|\bhow\s+are|\bkaisa\s+chal/, 9)], { noEnt: "bot" });
  I("whatdoing", "talk", "", [R(/\bkya\s+kar\s+raha\s+(ho|hai)\b|\bwhat.*doing|\bkya\s+chal\s+raha\s+hai\b/, 8)], { noEnt: "bot" });
  I("food", "talk", "khana:5 khaya:3 nashta:5 lunch:5 dinner:5 breakfast:5 bhookh:5 hungry:5", [R(/\bkhana\s+(khaya|kha|khaye)|\bkhana\b/, 7)]);
  I("joke", "talk", "joke:7 jokes:7 chutkula:7 hasao:6 funny:3 mazaak:3", [R(/\bjoke|\bchutkul|\bhasao|\bhansao/, 8)]);
  I("shayari", "talk", "shayari:8 sher:6 shayar:5", []);
  I("motivation", "talk", "motivation:7 motivate:7 prerna:6 inspire:5 hausla:5", []);
  I("quote", "talk", "quote:7 suvichar:7 vichar:4 thought:3", []);
  I("song", "talk", "gana:6 song:6 gaana:6 sing:6 gao:5", [R(/\bgaa\s+(ke|do)\b/, 5)]);
  I("riddle", "talk", "riddle:8 paheli:8 puzzle:5", []);
  I("whoru", "talk", "", [R(/\btum\s+kaun\s+ho|\bwho\s+are\s+you|\btera\s+naam\b|\bapna\s+(naam|intro)|\bintroduce/, 10)]);
  I("bot_q", "talk", "", [R(/\btum\s+bot\s+ho|\bbot\s+ho\s+kya|\breal\s+ho|\binsaan\s+ho|\bhuman\s+ho|\bai\s+ho\b|\basli\s+ho/, 10)]);
  I("thanks", "talk", "thanks:7", [R(/\bthanks?\b|\bshukriya|\bdhanyawad|\bthank\s+tum/, 8)]);
  I("bye", "talk", "bye:7 alvida:7 tata:6 cya:5", [R(/\b(bye|tata|alvida|chalta\s+hu|chalti\s+hu|phir\s+milte|see\s+you)\b/, 7)]);
  I("ack", "talk", "", [R(/^(ok|okay|k|theek\s+hai|acha|accha|hmm|hm|achha|thik\s+hai|cool|nice)$/, 6)]);

  addVocab("ludo uno jackaroo chess arena eightball numbermatch aaj kal hafte ranking online gift coins charm mood notes report " +
    "happy salty hyped band chalu minutes reset unmute mute frame banner store naya photo bots player aur phir sabse zyada kitna " +
    "kaun kaise bata dikha kar raha bhej unread world party error theek khush data seekha sikha seekh sikh khana khaya naam bio studio done deta dete dene diya bheja bhejta");

  /* ---------------------------- ENTITIES ----------------------------- */
  const MONTHS = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11 };
  const GAMES = { ludo: "Ludo", uno: "UNO", jackaroo: "Jackaroo", eightball: "8-Ball", chess: "Chess", arena: "Arena", numbermatch: "Number Match" };
  const FESTIVALS = { diwali: "Diwali", holi: "Holi", eid: "Eid", christmas: "Christmas", navratri: "Navratri", rakhi: "Rakhi", newyear: "New Year" };

  function peopleNames(env) {
    const out = [];
    const ppl = env && env.data && env.data.people ? safe(() => env.data.people(), []) : [];
    ppl.forEach((p) => {
      if (!p || !p.name) return;
      const parts = String(p.name).toLowerCase().split(/\s+/).filter((x) => x.length >= 3);
      const keys = parts.slice();
      const suf = String(p.uid || "").replace(/^bot_/, "").toLowerCase();
      if (suf.length >= 3) keys.push(suf);
      out.push({ uid: p.uid, name: p.name, isBot: !!p.isBot || /^bot_/.test(p.uid || ""), keys: keys, full: String(p.name).toLowerCase() });
    });
    return out;
  }
  function safe(fn, dflt) { try { const v = fn(); return v == null ? dflt : v; } catch (e) { return dflt; } }

  function extractEntities(text, env, S, pre) {
    const raw = String(text || "");
    const n = pre && pre.n != null ? pre.n : normalize(raw);
    const toks = tokenize(n);
    const ent = {};
    const people = peopleNames(env);
    // naam / bot match
    const hits = [];
    people.forEach((p) => {
      for (let i = 0; i < toks.length; i++) {
        if (toks[i].length < 3) continue;
        if (p.keys.some((k) => k === toks[i] || (k.length >= 4 && toks[i].length >= 4 && fuzzyMatch(k, toks[i]) >= 0.8))) { hits.push({ p, i }); break; }
      }
    });
    // pehle unique full-name hit, warna sab
    const seen = {}; const subs = [];
    hits.sort((a, b) => a.i - b.i).forEach((h) => { if (!seen[h.p.uid]) { seen[h.p.uid] = 1; subs.push(h.p); } });
    if (subs.length) { ent.people = subs; ent.subj = subs[0]; ent.bot = subs.find((p) => p.isBot) || null; ent.user = subs.find((p) => !p.isBot) || null; }
    // pronoun follow-up
    if (!ent.subj && S && S.last && S.last.subj && /\b(uska|uski|uske|iska|iski|iske|usne|isne|usko|wo|woh|us)\b/.test(" " + n + " ")) {
      ent.subj = S.last.subj; ent.pron = true;
      if (ent.subj.isBot) ent.bot = ent.subj; else ent.user = ent.subj;
    }
    ent.allBots = /\b(sab|sabhi|saare|all)\s+bots?\b|\bbots?\s+sab\b|\bsab\s+bot\b/.test(n);
    ent.girls = /\b(ladki|ladkiyan|girls?|female)\b/.test(n);
    ent.boys = /\b(ladka|ladke|boys?|male)\b/.test(n);
    let m;
    if ((m = n.match(/\b(?:top|pehle|first)\s*(\d{1,2})\b/))) ent.rank = { n: Math.min(20, parseInt(m[1], 10) || 5) };
    else if ((m = n.match(/\b(?:number|no|nambar|nbr)\s*(\d{1,2})\b/))) ent.rank = { n: parseInt(m[1], 10), single: true };
    for (const g in GAMES) if (toks.indexOf(g) >= 0) { ent.game = GAMES[g]; break; }
    if (/\baaj\b/.test(n)) ent.time = "aaj"; else if (/\bkal\b/.test(n)) ent.time = "kal"; else if (/\bhafte\b/.test(n)) ent.time = "hafte"; else if (/\babhi\b/.test(n)) ent.time = "abhi";
    if (/\b(on|chalu|enable|start|kholo)\b/.test(n)) ent.onoff = "on";
    if (/\b(off|band|disable|stop|rok)\b/.test(n)) ent.onoff = ent.onoff ? ent.onoff : "off";
    if (/\b(on|chalu)\b/.test(n) && /\b(off|band)\b/.test(n)) ent.onoff = null;
    if ((m = n.match(/(\d+)\s*(min|ghanta)\b/))) ent.minutes = parseInt(m[1], 10) * (m[2] === "ghanta" ? 60 : 1);
    else if ((m = n.match(/\b(\d+)\s*(din|days?)\b/))) ent.days = parseInt(m[1], 10);
    const nums = n.match(/\b\d+\b/g); if (nums) ent.num = parseInt(nums[0], 10);
    if (/\b(happy|khush)\b/.test(n)) ent.mood = "happy"; else if (/\b(salty|chidha|gussa)\b/.test(n)) ent.mood = "salty"; else if (/\b(hyped|excited)\b/.test(n)) ent.mood = "hyped";
    for (const f in FESTIVALS) if (toks.indexOf(f) >= 0) { ent.festival = FESTIVALS[f]; break; }
    if ((m = raw.match(/https?:\/\/[^\s"')]+/i))) ent.url = m[0];
    if ((m = raw.match(/["“'‘]([^"”'’]{1,300})["”'’]/))) ent.quoted = m[1].trim();
    // gift naam
    const gn = env && env.data && env.data.giftNames ? safe(() => env.data.giftNames(), []) : [];
    for (const g of gn) { const gl = String(g).toLowerCase(); if (gl.length >= 3 && n.indexOf(gl) >= 0) { ent.gift = g; break; } }
    ent.n = n; ent.tokens = toks;
    return ent;
  }

  /* ----------------------------- CLASSIFY ---------------------------- */
  function prepare(text, env, S) {
    const n0 = normalize(text);
    const ev = [];
    peopleNames(env).forEach((p) => p.keys.forEach((k) => { if (k.length >= 4 && ev.indexOf(k) < 0) ev.push(k); }));
    const toks = correctTokens(tokenize(n0), ev);
    const n = toks.join(" ");
    const ent = extractEntities(text, env, S, { n });
    ent.raw = String(text || "");
    return { n, toks, ent };
  }

  function scoreIntent(it, n, tokset, ent) {
    let s = 0;
    for (const w in it.kws) if (tokset.has(w)) s += it.kws[w];
    for (const r of it.res) if (r[0].test(n)) s += r[1];
    for (const w in it.neg) if (tokset.has(w)) s -= it.neg[w];
    if (it.needs === "bot") s += ent.bot ? 3 : -4;
    if (it.noEnt === "bot" && ent.bot) s -= 6;
    return s;
  }
  function looksMath(raw) {
    if (/\d{1,2}[-\/.]\d{1,2}[-\/.]\d{2,4}/.test(raw)) return false;
    const t = raw.replace(/kitna hota hai|calculate|calc|kya|hai/gi, " ");
    if (/\d\s*[-+*\/x×÷%^]\s*\d/.test(t) && /^[\s\d+\-*\/x×÷%^().,=?]*$/i.test(t)) return true;
    return /\d+(\.\d+)?\s*(ka|of)\s*\d+(\.\d+)?\s*(percent|%|pratishat)|\d+(\.\d+)?\s*%\s*of\s*\d+/i.test(raw);
  }
  function classify(text, S, env) {
    const P = prepare(text, env, S);
    const tokset = new Set(P.toks);
    const ranked = [];
    INTENTS.forEach((it) => {
      const sc = scoreIntent(it, P.n, tokset, P.ent);
      if (sc >= it.min) ranked.push({ id: it.id, group: it.group, score: sc });
    });
    if (looksMath(P.ent.raw)) ranked.push({ id: "calc", group: "util", score: 12 });
    ranked.sort((a, b) => b.score - a.score);
    const top = ranked[0] || null;
    return { text: String(text || ""), n: P.n, tokens: P.toks, ent: P.ent, ranked, top: top ? top.id : null, topScore: top ? top.score : 0,
      second: ranked[1] ? ranked[1].id : null, secondScore: ranked[1] ? ranked[1].score : 0 };
  }

  /* ------------------------------ CALC ------------------------------- */
  function calc(raw) {
    let s = String(raw).toLowerCase().replace(/kitna hota hai|calculate|calc|kya|hai|\?|=/g, " ").replace(/×|x(?=\s*\d)/g, "*").replace(/÷/g, "/").replace(/,/g, "");
    let m = s.match(/(\d+(?:\.\d+)?)\s*(?:ka|of)\s*(\d+(?:\.\d+)?)\s*(?:percent|%|pratishat)/);
    if (m) return parseFloat(m[1]) * parseFloat(m[2]) / 100;
    m = s.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1]) * parseFloat(m[2]) / 100;
    s = s.replace(/\s+/g, "");
    if (!/^[\d+\-*\/%^().]+$/.test(s)) return null;
    let i = 0;
    const peek = () => s[i];
    function num() {
      if (peek() === "(") { i++; const v = add(); if (peek() === ")") i++; return v; }
      let neg = 1; if (peek() === "-") { neg = -1; i++; } else if (peek() === "+") i++;
      if (peek() === "(") { i++; const v = add(); if (peek() === ")") i++; return neg * v; }
      const st = i; while (i < s.length && /[\d.]/.test(s[i])) i++;
      if (st === i) throw new Error("num");
      return neg * parseFloat(s.slice(st, i));
    }
    function pow() { let v = num(); while (peek() === "^") { i++; v = Math.pow(v, num()); } return v; }
    function mul() { let v = pow(); while (peek() === "*" || peek() === "/" || peek() === "%") { const o = s[i++]; const r = pow(); v = o === "*" ? v * r : o === "/" ? v / r : v % r; } return v; }
    function add() { let v = mul(); while (peek() === "+" || peek() === "-") { const o = s[i++]; const r = mul(); v = o === "+" ? v + r : v - r; } return v; }
    try { const v = add(); if (i !== s.length || !isFinite(v)) return null; return v; } catch (e) { return null; }
  }

  /* ----------------------------- SESSION ----------------------------- */
  const KEYS = { cfg: "sg_asst_cfg", flirt: "sg_asst_flirt", unknown: "sg_asst_unknown", taught: "sg_asst_taught", notes: "sg_asst_notes",
    actions: "sg_asst_actions", facts: "sg_asst_facts", alias: "sg_asst_alias", macros: "sg_asst_macros", events: "sg_asst_events" };
  function memStore() { const m = {}; return { get: (k, d) => (k in m ? JSON.parse(m[k]) : d), set: (k, v) => { m[k] = JSON.stringify(v); } }; }
  function nowOf(env) { return env && env.now ? env.now() : new Date(); }

  function createSession(env) {
    env = env || {}; env.store = env.store || memStore();
    const g = (k, d) => { try { const v = env.store.get(KEYS[k], d); return v == null ? d : v; } catch (e) { return d; } };
    const S = {
      cfg: Object.assign({ name: "Mini", callMe: "Boss", flirtOn: true, intensity: "medium", autoMem: true }, g("cfg", {})),
      flirt: Object.assign({ stage: 0, hits: 0, ts: 0 }, g("flirt", {})),
      taught: g("taught", []), facts: g("facts", []), alias: g("alias", []), macros: g("macros", []),
      notes: g("notes", []), unknown: g("unknown", []), actions: g("actions", []), events: g("events", []), memN: 0,
      hist: [], last: {}, pending: null, careUntil: 0, riddle: null, lastUserTs: 0, lastQ: "", lastA: ""
    };
    return S;
  }
  function persist(S, env, k) { try { env.store.set(KEYS[k], k === "cfg" ? S.cfg : S[k]); } catch (e) {} }
  const ctxOf = (S) => ({ boss: S.cfg.callMe, name: S.cfg.name });
  const say = (S, key, rnd) => LN.get(key, ctxOf(S), rnd);
  function logAction(S, env, type, desc) {
    S.actions.push({ ts: nowOf(env).getTime(), type, desc }); if (S.actions.length > 100) S.actions = S.actions.slice(-100);
    persist(S, env, "actions");
  }
  function moodNow(S, env) {
    const h = nowOf(env).getHours();
    if (h >= 1 && h < 5) return "sleepy";
    if (S.lastUserTs && nowOf(env).getTime() - S.lastUserTs > 6 * 3600e3) return "hurt";
    if (env.data && typeof env.data.bigEvent === "function" && safe(() => env.data.bigEvent(), false)) return "excited";
    return "happy";
  }
  function flirtBump(S, env) {
    const f = S.flirt, now = nowOf(env).getTime();
    if (f.ts && now - f.ts > 12 * 3600e3) f.stage = Math.max(0, f.stage - 1);
    f.hits++; f.ts = now;
    const every = S.cfg.intensity === "high" ? 2 : S.cfg.intensity === "low" ? 5 : 3;
    const cap = S.cfg.intensity === "low" ? 1 : 3;
    if (f.hits % every === 0) f.stage = Math.min(cap, f.stage + 1);
    persist(S, env, "flirt");
  }
  function flirtLine(S, env, kind) {
    flirtBump(S, env);
    return LN.moodWrap(LN.flirt(kind, S.flirt.stage, ctxOf(S)), moodNow(S, env));
  }

  /* ------------------------- AUTO YAADDASHT (memory) ---------------------
     Mini baaton se khud seekhti hai: pasand/napasand, naam, favourite, birthday, aur "kal exam hai" jaise events
     (baad me poochti hai "kaisa gaya?"). Sab sirf is phone me save hota hai. 'auto yaad band karo' se band. */
  const MEM_BLOCK = /password|passcode|otp\b|\bpin\b|cvv|aadhaar|aadhar|card\s*(no|number)|account\s*(no|number)|\bbank\b|\bupi\b|\d{6,}|@[a-z0-9.-]+\.[a-z]{2,}/i;
  const MEM_SKIP_START = /^(tum|tu|aap|mini|tumhe|tumhari|tumhara|tera|teri|ye|yeh|wo|woh|kuch|koi|sab|jab|jo|ki|ke|ka|is|us|isse|usse|bahut|bohot|bht)\b/;
  const cap = (x) => String(x || "").trim().replace(/\b\w/g, (c) => c.toUpperCase());
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dayNum = (str) => { const p = String(str).split("-").map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); };
  const EV_TOPIC = { exam: "exam", test: "test", paper: "paper", viva: "viva", interview: "interview", match: "match", result: "result", presentation: "presentation", trip: "trip", party: "party", shaadi: "shaadi", function: "function", meeting: "meeting" };
  function memExtract(raw) {
    const low = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim(), out = []; let m;
    if (!low || low.length > 160 || /\?\s*$/.test(low) || MEM_BLOCK.test(low)) return out;
    if ((m = low.match(/^(?:mera|meraa)\s+(?:naam|name|nam)\s+(?:hai\s+)?([a-z][a-z .'-]{1,24}?)(?:\s+(?:hai|h|he))?[.!]?$/)) && !/\b(kya|kaun)\b/.test(m[1])) out.push({ key: "name", text: "tumhara naam " + cap(m[1]) + " hai" });
    const dis = low.match(/^(?:mujhe|mjhe|mje)\s+(.{2,40}?)\s+(?:bahut\s+|bohot\s+|bht\s+|bilkul\s+)?(?:pasand\s+(?:nahi|nhi|nai)|(?:nahi|nhi|nai)\s+pasand|(?:achha|acha|accha)\s+(?:nahi|nhi|nai)\s+lagta)\b/);
    const lik = !dis && low.match(/^(?:mujhe|mjhe|mje)\s+(.{2,40}?)\s+(?:bahut\s+|bohot\s+|bht\s+|sabse\s+zyada\s+|kaafi\s+)?(?:pasand|(?:achha|acha|accha)\s+lagta)(?:\s+(?:hai|h|he|hain))?[.!]?$/);
    if (dis && !MEM_SKIP_START.test(dis[1])) out.push({ key: "dis:" + dis[1], text: "tumhe " + dis[1] + " pasand nahi hai" });
    else if (lik && !MEM_SKIP_START.test(lik[1])) out.push({ key: "like:" + lik[1], text: "tumhe " + lik[1] + " pasand hai", like: lik[1] });
    if ((m = low.match(/^mera\s+(?:fav|favourite|favorite|fvrt)\s+([a-z]{2,14}(?:\s[a-z]{2,14})?)\s+(.{2,30}?)\s+(?:hai|h|he)[.!]?$/)) && !/\b(kya|kaun|konsa|kaunsa)\b/.test(m[2])) out.push({ key: "fav:" + m[1], text: "tumhara favourite " + m[1] + " " + m[2] + " hai" });
    if ((m = low.match(/^mera\s+(?:birthday|bday|b'day|janamdin|janmdin)\s+(?:hai\s+)?(.{2,25}?)(?:\s+ko)?(?:\s+(?:hai|h|he))?[.!]?$/)) && !/\b(kab|kya)\b/.test(m[1])) out.push({ key: "bday", text: "tumhara birthday " + m[1] + " ko hai" });
    // events: "kal exam hai", "exam parso hai", "aaj interview hai"
    const dm = low.match(/\b(kal|parso|parson|aaj|aj)\b/), tm = low.match(/\b(exam|test|paper|viva|interview|match|result|presentation|trip|party|shaadi|function|meeting)\b/);
    if (dm && tm && /\b(hai|hain|hoga|hogi|he|h|aayega|aayegi|aane\s+wala|aane\s+wali)\b/.test(low) && !/\b(tha|thi|the|hua|hui|ho\s+gaya|ho\s+gayi|ho\s+gya)\b/.test(low) && !/\b(nahi|nhi|mat)\b/.test(low)) {
      const off = dm[1] === "kal" ? 1 : /^parso/.test(dm[1]) ? 2 : 0; out.push({ event: true, topic: EV_TOPIC[tm[1]], off });
    }
    return out;
  }
  function autoLearn(raw, S, env, out) {
    if (S.cfg.autoMem === false) return;
    if (out.intents.some((i) => /^teach_|^learn_|^forget|^fact$/.test(i))) return;
    const items = memExtract(raw); if (!items.length) return;
    const now = nowOf(env), notes = [];
    items.forEach((it) => {
      if (it.event) {
        const day = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + it.off));
        if ((S.events || []).some((e) => e.topic === it.topic && e.day === day)) return;
        S.events = (S.events || []).concat([{ topic: it.topic, day, wished: it.off === 0, asked: false, ts: now.getTime() }]).slice(-20); persist(S, env, "events");
        const dw = it.off === 0 ? "Aaj" : it.off === 1 ? "Kal" : "Parso";
        notes.push(dw + " " + it.topic + " hai? 📅 ye yaad rakh liya, " + (it.off === 0 ? "all the best " + S.cfg.callMe + " 💪 " : "") + "baad me poochungi kaisa gaya 😌");
        return;
      }
      const ex = S.facts.find((f) => f.key === it.key);
      if (ex) { ex.text = it.text; ex.ts = now.getTime(); }
      else {
        S.facts.push({ text: it.text, ts: now.getTime(), auto: true, key: it.key, like: it.like || "" }); if (S.facts.length > 200) S.facts.shift();
        S.memN = (S.memN || 0) + 1;
        if (S.memN <= 3 || S.memN % 5 === 0) notes.push("(yaad rakh liya 📝 " + it.text + ")");
      }
    });
    persist(S, env, "facts");
    notes.forEach((x) => out.bubbles.push(x));
  }
  const EV_WISH = { exam: "Aaj tumhara exam hai na? 📚 All the best {b}! Tension mat lena, tum kar loge 💪", test: "Aaj test hai na? 📝 all the best {b} 💪", paper: "Aaj paper hai na? 📝 all the best {b} 💪", viva: "Aaj viva hai na? 🎤 confident raho, all the best 💪", interview: "Aaj interview hai na? 👔 confident raho {b}, ho jayega 💪", match: "Aaj match hai! 🏏 jeet ke aana 😎", result: "Aaj result hai na? 🤞 sab achha hoga {b}", presentation: "Aaj presentation hai na? 🎯 all the best, bindaas bolna 💪" };
  const EV_ASK = { exam: "Tumhara exam tha na? Kaisa gaya? 🥺 batao", test: "Test kaisa gaya {b}? 📝", paper: "Paper kaisa gaya {b}? 📝 batao", viva: "Viva kaisa gaya? 🎤 batao batao", interview: "Interview kaisa raha? 👔 batao batao 👀", match: "Match ka kya hua? 🏏 jeete ya haare?", result: "Result aaya? kaisa raha? 🤞", presentation: "Presentation kaisa gaya? 🎯 batao" };
  function followups(S, env) {
    const today = dayNum(ymd(nowOf(env))), out = [];
    S.events = (S.events || []).filter((e) => today - dayNum(e.day) <= 5);
    S.events.forEach((e) => {
      const d = today - dayNum(e.day);
      if (d === 0 && !e.wished) { e.wished = true; out.push((EV_WISH[e.topic] || "Aaj " + e.topic + " hai na? all the best {b} 💪").replace("{b}", S.cfg.callMe)); }
      else if (d >= 1 && !e.asked) { e.asked = true; out.push((EV_ASK[e.topic] || (cap(e.topic) + " kaisa raha {b}? 😄 batao")).replace("{b}", S.cfg.callMe)); }
    });
    if (out.length) persist(S, env, "events");
    return out.slice(0, 3);
  }
  function memoryNudge(S, env) {
    const likes = S.facts.filter((f) => f.like);
    S.nudgeN = (S.nudgeN || 0) + 1;
    if (!likes.length || S.nudgeN < 7 || Math.random() > 0.45) return null;
    S.nudgeN = 0; const f = likes[Math.floor(Math.random() * likes.length)];
    const game = OPEN_GAMES.find((x) => x[1].test(f.like));
    return "Waise yaad hai, " + f.text + " 😄" + (game ? " aaj ek round khelein? ‘mini challenge’ bolo 🎮" : " 🙂");
  }

  /* ------------------------- CHAT DATA (baatcheet) ---------------------
     Data alag files me hai: assistant-chat-1.js, 2, 3 ... (har file me E("sawal | sawal2", "jawab || jawab2"))
     Matching: typo-tolerant (kr=kar, nhe=nahi, ha=hai...), koi AI/internet nahi. */
  const CHAT_FILES = ["./assistant-chat-1.js", "./assistant-chat-2.js", "./assistant-chat-3.js", "./assistant-chat-4.js", "./assistant-chat-5.js"];
  let CHAT = null;
  const FILL = new Set("haha hahaha hehe hehehe lol arre are oye yaar bhai bro re na naa ji achha acha ok hm haan".split(" "));
  const CSTOP = new Set("kya hai ho hu tum mera tera mujhe tumhe ka ki ke ko se mein ye wo to toh bhi na ab aur ji the tha thi kuch bas".split(" "));
  const CHAT_FIX = { hy: "hai", nhe: "nahi", nhn: "nahi", nahn: "nahi", bht: "bahut", bhot: "bahut", bahot: "bahut", bohot: "bahut", bhut: "bahut", bohut: "bahut",
    kyu: "kyun", kyon: "kyun", mn: "man", pr: "par", bs: "bas", bss: "bas", yr: "yaar", yar: "yaar", sry: "sorry", sori: "sorry", thik: "theek", thk: "theek",
    tmhe: "tumhe", tmko: "tumhe", kb: "kab", jb: "jab", tb: "tab", ab: "ab", sb: "sab", kbhi: "kabhi", kch: "kuch", kuchh: "kuch", kchh: "kuch", hmm: "hm", hmmm: "hm", hnn: "haan", han: "haan", hn: "haan",
    ho: "hai", hu: "hai", hun: "hai", hoon: "hai", rhna: "rehna", rehna: "rehna", sbse: "sabse", mtlb: "matlab", mtlab: "matlab", bta: "bata", btao: "bata",
    tumhra: "tera", tmhara: "tera", wht: "kya", wat: "kya", kese: "kaise", kesa: "kaisa", gya: "gaya", gyi: "gayi", gyaa: "gaya", lg: "lag", lgta: "lagta", lgti: "lagti" };
  const CHAT_SPLIT = { aajati: "aa jati", aajata: "aa jata", aajao: "aa jao", aajana: "aa jana", aajaa: "aa ja", aaja: "aa ja", aajaye: "aa jaye", agya: "aa gaya", agyi: "aa gayi", ajaa: "aa ja",
    chl: "chal", chlo: "chalo", sochta: "soch raha", krna: "karna", hogya: "ho gaya", hogyi: "ho gayi", hogye: "ho gaya", hogayi: "ho gayi", hogaya: "ho gaya", krdo: "kar do" };
  function chatToks(text) {
    const t = [];
    tokOnly(String(text).replace(/['’`]/g, "")).forEach((w) => { w = CHAT_FIX[w] || w; (CHAT_SPLIT[w] || w).split(" ").forEach((x) => t.push(CHAT_FIX[x] || x)); });
    if (t.length > 1) for (let i = 0; i < t.length; i++) if (t[i] === "ha") t[i] = "hai";
    return t;
  }
  function chatLoad() {
    if (CHAT) return CHAT;
    let raw = [];
    try {
      if (typeof require === "function" && typeof module !== "undefined") CHAT_FILES.forEach((f) => { try { raw = raw.concat(require(f)); } catch (e) {} });
      else raw = root.AssistantChatData || [];
    } catch (e) { raw = root.AssistantChatData || []; }
    CHAT = { items: [], fb: {} };
    raw.forEach((e, i) => {
      if (!e || !e.a || !e.a.length) return;
      if (e.fb) { (CHAT.fb[e.fb] = CHAT.fb[e.fb] || []).push.apply(CHAT.fb[e.fb], e.a); return; }
      const ps = (e.q || []).map(chatToks).filter((x) => x.length);
      if (ps.length) CHAT.items.push({ id: "c" + i, p: ps, a: e.a, f: e.f | 0, t: e.t || "", after: e.after || [], only: !!e.only, need: e.need || null, pool: "C:" + i });
    });
    CHAT.idx = {};
    CHAT.items.forEach((it, k) => it.p.forEach((p) => p.forEach((t) => {
      if (CSTOP.has(t) || FILL.has(t)) return;
      const ft = fold(t); const arr = CHAT.idx[ft] || (CHAT.idx[ft] = []);
      if (arr[arr.length - 1] !== k) arr.push(k);
    })));
    return CHAT;
  }
  function chatScore(q, p) {
    const w = (t) => (CSTOP.has(t) ? 0.35 : FILL.has(t) ? 0.2 : 1);
    const isC = (t) => !CSTOP.has(t) && !FILL.has(t);
    let wq = 0, wp = 0, wm = 0, content = 0, pcontent = 0;
    q.forEach((t) => { wq += w(t); });
    p.forEach((t) => { wp += w(t); if (isC(t)) pcontent++; });
    if (!wq || !wp) return 0;
    const used = [];
    q.forEach((t) => {
      let hit = -1;
      for (let j = 0; j < p.length; j++) if (!used[j] && p[j] === t) { hit = j; break; }
      if (hit < 0) { const ft = fold(t); for (let j = 0; j < p.length; j++) if (!used[j] && fold(p[j]) === ft) { hit = j; break; } }
      if (hit < 0 && t.length >= 4) for (let j = 0; j < p.length; j++) if (!used[j] && p[j].length >= 4 && fuzzyMatch(t, p[j]) >= 0.8) { hit = j; break; }
      if (hit >= 0) { used[hit] = 1; wm += w(t); if (isC(t)) content++; }
    });
    if (!content && pcontent) return 0;
    let sc = (2 * wm) / (wq + wp);
    if (pcontent >= 2 && wm / wp >= 0.99) sc = Math.max(sc, 0.68 + 0.03 * Math.min(pcontent, 6));   // lamba pattern poora mila = zyada bharosa      // pura pattern sentence ke andar mil gaya
    return sc;
  }
  function chatFind(raw, S, env) {
    const C = chatLoad(); if (!C.items.length) return null;
    const q = chatToks(raw); if (!q.length || q.length > 24) return null;
    const flirtOk = S.cfg.flirtOn && S.mode !== "serious" && S.cfg.intensity !== "low";
    const careOk = nowOf(env).getTime() >= S.careUntil;
    let best = null, bs = 0;
    const score = (it) => {
      if (it.f > 0 && !flirtOk) return;
      if (it.f > 1 && !careOk) return;
      if (it.only && it.after.indexOf(S.chatTag) < 0) return;
      if (it.need && !q.some((t) => it.need.indexOf(t) >= 0)) return;      // jaise "pasand" wale flirt me "tum/you" hona zaroori
      let m = 0; it.p.forEach((p) => { const sc = chatScore(q, p); if (sc > m) m = sc; });
      if (m > 0 && it.after.length && it.after.indexOf(S.chatTag) >= 0) m += 0.12;
      if (m > bs) { bs = m; best = it; }
    };
    // pehle sirf wahi entries jinke koi asli shabd (fold ke baad) milte hain; kuch na mile to poora scan (typo ke liye)
    const cand = new Set(); q.forEach((t) => { if (!CSTOP.has(t) && !FILL.has(t)) (C.idx[fold(t)] || []).forEach((k) => cand.add(k)); });
    Array.from(cand).sort((a, b) => a - b).forEach((k) => score(C.items[k]));
    if (!best || bs < 0.66) { best = null; bs = 0; C.items.forEach(score); }
    return best && bs >= 0.66 ? { item: best, score: bs } : null;
  }
  function chatPick(raw, S, env, allowSeg) {
    const whole = chatFind(raw, S, env);
    if (whole && whole.score >= 0.85) return [whole];
    if (!allowSeg) return whole ? [whole] : [];
    const segs = raw.split(/[?!.\n,;]+|\s+(?:to|toh|pr|par|lekin|but|aur|and)\s+/i).map((x) => x.trim()).filter((x) => chatToks(x).length >= 2);
    if (segs.length >= 2 && segs.length <= 4) {
      const parts = [], seen = {};
      segs.forEach((sg) => { const h = chatFind(sg, S, env); if (h && h.score >= 0.8 && !seen[h.item.id]) { seen[h.item.id] = 1; parts.push(h); } });
      if (parts.length >= 2) return parts.slice(0, 2);
      if (parts.length === 1 && (!whole || parts[0].score > whole.score)) return parts;
    }
    return whole ? [whole] : [];
  }
  function chatReply(raw, cl, S, env) {
    const top = cl.ranked.find((r) => H[r.id]);
    const isTask = (g) => g !== "talk" && g !== "flirt" && g !== "care";                    // data, bots, gift, ctrl, learn... sab kaam wale
    const tasks = cl.ranked.filter((r) => H[r.id] && isTask(r.group));
    const tScore = tasks.reduce((m, r) => Math.max(m, r.score), 0);
    if (tScore >= 10) return null;                                          // pakka kaam wala sawal: brain hi sambhale
    if (cl.ent && (cl.ent.subj || cl.ent.quoted)) return null;             // kisi bot/player ka naam aaya
    if (top && (top.id === "flirt_stop" || top.id === "flirt_on")) return null;
    if ((/\b(kya|kaun|kab|kitna|kaunsa|konsa|batao|bata)\b|\?/.test(cl.n + raw)) && bestFact(S, raw)) return null;   // owner ne jo yaad karwaya, uska sawal pehle
    const multiTask = tasks.filter((r) => r.score >= 4).length >= 2;
    const hits = chatPick(raw, S, env, tScore < 4 && !multiTask); if (!hits.length) return null;
    const best = hits.reduce((m, h) => Math.max(m, h.score), 0);
    if (best < 0.85 && (tScore >= 4 || multiTask)) return null;   // kamzor match + kaam jaisa kuch = brain
    const bubbles = [];
    hits.forEach((h) => {
      const it = h.item;
      LN.fill(LN.pick(it.a, it.pool), ctxOf(S)).split("¦").forEach((x) => { x = x.trim(); if (x) bubbles.push(x); });
      S.chatTag = it.t || "";
      if (it.t === "asked_why") S.careUntil = nowOf(env).getTime() + 30 * 60000;   // dukhi/pareshan baat ke baad 30 min flirt band
      if (it.f > 0) flirtBump(S, env);
    });
    const nudge = memoryNudge(S, env); if (nudge) bubbles.push(nudge);
    return { bubbles: bubbles.slice(0, 3), id: hits[0].item.id };
  }
  function chatFallback(raw, n) {
    const C = chatLoad(), toks = n ? n.split(" ") : [];
    const kind = /\?/.test(raw) || /^(kya|kyun|kaise|kab|kaun|kitna|kahan|kaisa|koi|konsa|kaunsa|how|why|what|when|who)\b/.test(n || "") ? "q" : (toks.length <= 2 ? "short" : "s");
    const pool = (C.fb[kind] && C.fb[kind].length ? C.fb[kind] : C.fb.s) || null;
    return pool && pool.length ? pool : null;
  }

  /* ------------------------- LEARNING (training) ---------------------- */
  const tokOnly = (s) => tokenize(normalize(s)).filter((t) => t.length > 0);
  const STOP = new Set(["kya", "hai", "ka", "mein", "ko", "se", "ye", "wo", "tum", "mera", "tera", "bata", "mujhe", "aur", "ho", "hu"]);
  function simTokens(a, b) {
    if (!a.length || !b.length) return 0;
    let m = 0; const used = new Set();
    a.forEach((t) => { for (let j = 0; j < b.length; j++) { if (used.has(j)) continue; if (fuzzyMatch(t, b[j]) >= 0.8) { used.add(j); m++; break; } } });
    return (2 * m) / (a.length + b.length);
  }
  function bestTaught(S, text) {
    const q = tokOnly(text); let best = null, bs = 0;
    S.taught.forEach((t) => { const sc = simTokens(q, t.qt || tokOnly(t.q)); if (sc > bs) { bs = sc; best = t; } });
    return { entry: best, score: bs };
  }
  function bestFact(S, text) {
    const q = tokOnly(text).filter((t) => !STOP.has(t)); if (!q.length) return null;
    let best = null, bs = 0;
    S.facts.forEach((f) => {
      const ft = tokOnly(f.text).filter((t) => !STOP.has(t));
      let m = 0; q.forEach((t) => { if (ft.some((x) => fuzzyMatch(t, x) >= 0.8)) m++; });
      const sc = m / q.length; if (sc > bs) { bs = sc; best = f; }
    });
    return bs >= 0.6 ? best : null;
  }
  function teachQA(S, env, q, a) {
    q = q.trim(); a = a.trim(); if (!q || !a) return false;
    const ex = bestTaught(S, q);
    if (ex.entry && ex.score >= 0.9) { ex.entry.a = a; ex.entry.ts = nowOf(env).getTime(); }
    else S.taught.push({ id: "t" + Date.now().toString(36) + Math.floor(Math.random() * 99), q, a, qt: tokOnly(q), ts: nowOf(env).getTime(), hits: 0 });
    if (S.taught.length > 500) S.taught = S.taught.slice(-500);
    // unknown list se hata do
    S.unknown = S.unknown.filter((u) => simTokens(tokOnly(u.q), tokOnly(q)) < 0.85);
    persist(S, env, "taught"); persist(S, env, "unknown");
    return true;
  }
  function parseLearn(raw) {
    let m;
    if ((m = raw.match(/^\s*(?:macro|shortcut|alias|kaam\s+seekh\w*|kaam\s+sikh\w*)\s*[:\-]\s*(.+?)\s*=\s*([\s\S]+)$/i))) {
      const steps = m[2].split(/\s*(?:;|\|)\s*/).map((x) => x.trim()).filter(Boolean);
      return steps.length > 1 ? { type: "macro", name: m[1].trim(), steps } : { type: "alias", from: m[1].trim(), to: m[2].trim() };
    }
    if ((m = raw.match(/^\s*(?:seekh|sikh|sikho|seekho|sikha|learn|teach|yaad\s+rakh\w*|yaad\s+rakho|remember)\w*\s*[:\-]\s*(.+?)\s*(?:=>|->|=)\s*([\s\S]+)$/i)))
      return { type: "qa", q: m[1], a: m[2] };
    if ((m = raw.match(/^\s*(?:yaad\s+rakh\w*|yaad\s+rakho|remember|note\s+rakh)\s*[:\-]\s*([\s\S]+)$/i))) return { type: "fact", text: m[1].trim() };
    if ((m = raw.match(/^\s*(?:bhool\s+ja\w*|bhul\s+ja\w*|forget)\s*[:\-]?\s*([\s\S]+)$/i))) return { type: "forget", what: m[1].trim() };
    if ((m = raw.match(/^\s*sahi(?:\s+jawab)?\s*[:\-]\s*([\s\S]+)$/i))) return { type: "fix", a: m[1].trim() };
    return null;
  }
  function addUnknown(S, env, text) {
    const q = String(text).slice(0, 200);
    if (S.unknown.some((u) => simTokens(tokOnly(u.q), tokOnly(q)) >= 0.9)) return;
    S.unknown.push({ q, ts: nowOf(env).getTime() }); if (S.unknown.length > 200) S.unknown = S.unknown.slice(-200);
    persist(S, env, "unknown");
  }
  function expandAlias(S, text) {
    const t = tokOnly(text); if (!t.length) return null;
    for (const a of S.alias) { if (simTokens(t, tokOnly(a.from)) >= 0.85) return a.to; }
    return null;
  }
  function findMacro(S, text) {
    const t = tokOnly(text); if (!t.length) return null;
    for (const m of S.macros) { if (simTokens(t, tokOnly(m.name)) >= 0.85) return m; }
    return null;
  }

  /* ----------------------------- HANDLERS ---------------------------- */
  const MEDAL = ["🥇", "🥈", "🥉"];
  const IDEAS = ["Bots ki yaadash (kal kya hua, kitni baar haraya)", "Bots ke apne rishte (BFF / rivals aapas mein)", "Bots aapas mein Ludo/UNO khelein, main spectate karun",
    "Bots ki zindagi (subah/dopahar/raat ka status)", "Party room mein bot host (gaana/baatein)", "Quiz Duel (GK / Bollywood / cricket)", "Word chain / Antakshari",
    "Number Guess, Tic-Tac-Toe, Memory Match", "Mini tournament (4 bots bracket)", "Daily Boss battle", "Daily login streak + gift", "Lucky Spin wheel",
    "Bada gift mile to sab bots reaction dein", "Bots ki wish-list (\"mujhe Heart gift chahiye\")", "Bots ke stickers/reactions", "Bot stories (24h)",
    "Festival/birthday wishes", "Bot polls", "Weekly leaderboard with bots", "Rivalry / \"Nemesis\" tag", "Achievements/badges", "Bot DP/data ka cloud backup (Firebase)",
    "Real AI (API) se bots ke jawab", "Settings screen (bots on/off, flirt on/off, gift limit)", "Error log"];
  const WISHES = { Diwali: ["Happy Diwali {naam}! 🪔✨", "Diwali ki shubhkamnayein 🎆", "Roshni ka tyohaar mubarak 🪔"], Holi: ["Happy Holi! 🎨", "Holi hai! Rang barse 🌈"], Eid: ["Eid Mubarak! 🌙✨", "Eid ki dher saari mubarakbaad 🌙"],
    Christmas: ["Merry Christmas! 🎄", "Happy Christmas 🎅"], Navratri: ["Navratri ki shubhkamnayein 🙏", "Jai Mata Di 🙏✨"], Rakhi: ["Happy Raksha Bandhan! 🧵", "Rakhi ki badhai 🧵"], "New Year": ["Happy New Year! 🎉", "Naya saal mubarak 🥳"] };
  const DAYS = ["Ravivar", "Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar"];
  const MOODE = { happy: "😊", salty: "😤", hyped: "🤩" };

  function D(env, name) {
    if (!env || !env.data || typeof env.data[name] !== "function") return undefined;
    try { return env.data[name].apply(env.data, Array.prototype.slice.call(arguments, 2)); } catch (e) { return undefined; }
  }
  const noData = (S) => ({ bubbles: ["Hmm 🥺 ye data abhi mere paas nahi aa raha " + S.cfg.callMe + " (app poori load hone do ya thodi der baad try karo)"] });
  const fmtN = (n) => Number(n || 0).toLocaleString("en-IN");
  const first = (nm) => String(nm || "").split(" ")[0];
  const rankCard = (title, rows, unit) => ({ type: "rank", title, rows: rows.map((r, i) => ({ pos: i + 1, medal: MEDAL[i] || "▫️", name: r.name, uid: r.uid, val: r.val != null ? fmtN(r.val) + (unit || "") : "" })) });

  const H = {};
  H.top_rank = (c) => {
    const { S, env, ent } = c;
    const n = (ent.rank && ent.rank.n) || 5, off = c.more ? (S.last.offset || 0) + (S.last.size || 0) : 0;
    const period = ent.time === "aaj" ? "today" : ent.time === "hafte" ? "week" : "all";
    const rows = D(env, "top", n + off, period);
    if (rows === undefined) return noData(S);
    const part = rows.slice(off, off + n);
    if (!part.length) return { bubbles: ["Ranking mein aur koi nahi mila 🤷"] };
    S.last.offset = off; S.last.size = n; S.last.rows = part; S.last.subj = { uid: part[0].uid, name: part[0].name, isBot: /^bot_/.test(part[0].uid || "") };
    const lbl = period === "today" ? "aaj ka" : period === "week" ? "is hafte ka" : "overall";
    return { bubbles: [ent.rank && ent.rank.single ? "Number " + n + " pe hain " + part[0].name + " 👑" : "Ye lo " + lbl + " top " + part.length + " 🏆"], cards: [rankCard("🏆 Ranking", part.map((r) => ({ name: r.name, uid: r.uid, val: r.pts }), " pts"), " pts")] };
  };
  H.my_rank = (c) => {
    const r = D(c.env, "myRank");
    if (!r) return noData(c.S);
    return { bubbles: ["Aapki rank #" + r.rank + (r.total ? " (" + r.total + " mein se)" : "") + (r.pts != null ? ", " + fmtN(r.pts) + " pts" : "") + " 💪"] };
  };
  H.my_coins = (c) => { const m = D(c.env, "me"); return m && m.coins != null ? { bubbles: ["Aapke paas " + fmtN(m.coins) + " 🪙 coins hain" + (m.charm != null ? ", charm " + fmtN(m.charm) + " ✨" : "")] } : noData(c.S); };
  const topBy = (kind, title, unit) => (c) => {
    const rows = D(c.env, "topBy", kind, (c.ent.rank && c.ent.rank.n) || 3);
    if (!rows) return noData(c.S);
    if (!rows.length) return { bubbles: ["Is par abhi koi data nahi mila 🤷"] };
    return { bubbles: [title + " mein sabse aage: " + rows[0].name + " 🎉"], cards: [rankCard(title, rows, unit)] };
  };
  H.top_coins = topBy("coins", "🪙 Coins", ""); H.top_gifter = topBy("gifts", "🎁 Gift dene wale", " gifts"); H.top_charm = topBy("charm", "✨ Charm", "");
  H.who_online = (c) => {
    const rows = D(c.env, "onlinePlayers", 10);
    if (!rows) return noData(c.S);
    return { bubbles: [rows.length ? rows.length + " player online hain 🟢" : "Abhi koi asli player online nahi dikh raha 🌙"], cards: rows.length ? [{ type: "list", title: "🟢 Online", rows: rows.map((r) => r.name + (r.activity ? " — " + r.activity : "")) }] : [] };
  };
  H.new_players = (c) => {
    const rows = D(c.env, "newPlayers", 5);
    if (!rows) return noData(c.S);
    return { bubbles: [rows.length ? "Naye aaye hue players 👋" : "Abhi koi naya nahi mila"], cards: rows.length ? [{ type: "list", title: "🆕 Naye", rows: rows.map((r) => r.name) }] : [] };
  };
  H.player_info = (c) => {
    const s = c.ent.subj || c.S.last.subj;
    if (!s) return { bubbles: ["Kiski profile? Naam bata do " + c.S.cfg.callMe + " 🙂"] };
    const p = D(c.env, "player", s.uid);
    if (!p) return noData(c.S);
    c.S.last.subj = s;
    return { bubbles: [p.name + " ki profile ye rahi 👇"], cards: [{ type: "list", title: "👤 " + p.name, rows: ["Level/EXP: " + (p.level != null ? p.level + " / " : "") + fmtN(p.exp), "VIP: " + (p.vip || "—"), "Charm: " + fmtN(p.charm), "Rank: " + (p.rank ? "#" + p.rank : "—"), p.online ? "🟢 online" : "🌙 offline", p.activity ? "Activity: " + p.activity : ""].filter(Boolean) }] };
  };
  H.user_gifts = (c) => {
    const s = c.ent.subj || c.S.last.subj;
    if (!s) return { bubbles: ["Kiske gifts? Naam bata do 🙂"] };
    const g = D(c.env, "userGifts", s.uid);
    if (!g) return noData(c.S);
    return { bubbles: [first(s.name) + " ne " + fmtN(g.sent) + " gift diye aur " + fmtN(g.received) + " mile hain 🎁"] };
  };
  const botRow = (b) => ({ name: b.name, online: !!b.online, mood: b.mood || "happy", moodEmoji: MOODE[b.mood || "happy"] || "😊", tag: b.tag || "" });
  H.bots_online = (c) => {
    const bs = D(c.env, "bots"); if (!bs) return noData(c.S);
    const on = bs.filter((b) => b.online);
    return { bubbles: [on.length + " bots online hain 🟢 (total " + bs.length + ")"], cards: [{ type: "bots", title: "🤖 Bots", rows: on.slice(0, 12).map(botRow) }] };
  };
  H.bots_count = (c) => { const bs = D(c.env, "bots"); return bs ? { bubbles: ["Total " + bs.length + " bots hain (" + bs.filter((b) => b.g === "f").length + " ladki, " + bs.filter((b) => b.g === "m").length + " ladka) 🤖"] } : noData(c.S); };
  H.bot_status = (c) => {
    const b = c.ent.bot || (c.S.last.subj && c.S.last.subj.isBot && c.S.last.subj);
    if (!b) return { bubbles: ["Kis bot ki baat kar rahe ho? Naam bolo 🙂"] };
    const st = D(c.env, "botInfo", b.uid); if (!st) return noData(c.S);
    c.S.last.subj = b;
    return { bubbles: [first(st.name) + " abhi " + (st.online ? "online hai 🟢" : "offline hai 🌙") + (st.activity ? ", " + st.activity : "") + ", mood " + (st.mood || "happy") + " " + (MOODE[st.mood || "happy"] || "")], cards: [{ type: "bots", title: "🤖 " + st.name, rows: [botRow(st)] }] };
  };
  H.bot_talkative = (c) => {
    const rows = D(c.env, "botTalk"); if (!rows) return noData(c.S);
    if (!rows.length) return { bubbles: ["World Chat mein abhi bots chup hain 🤫"] };
    return { bubbles: [first(rows[0].name) + " sabse zyada bol rahi/raha hai 🗣️"], cards: [rankCard("🗣️ Msgs (World)", rows.slice(0, 3).map((r) => ({ name: r.name, uid: r.uid, val: r.count })), " msgs")] };
  };
  H.bot_mood = (c) => {
    const bs = D(c.env, "bots"); if (!bs) return noData(c.S);
    const bad = bs.filter((b) => b.mood && b.mood !== "happy");
    return bad.length ? { bubbles: [bad.length + " bots ka mood abhi alag hai 😤"], cards: [{ type: "bots", title: "Mood", rows: bad.map(botRow) }] } : { bubbles: ["Sab bots ka mood theek hai 😊"] };
  };
  H.bot_beat_me = (c) => {
    const rows = D(c.env, "botsBeatMe"); if (!rows) return noData(c.S);
    if (!rows.length) return { bubbles: ["Abhi kisi bot ne lagatar nahi haraya 😎 (ya games kam khele)"] };
    return { bubbles: [first(rows[0].name) + " ne aapko sabse zyada haraya 😏"], cards: [rankCard("😏 Haar (lagatar)", rows.slice(0, 3).map((r) => ({ name: r.name, uid: r.uid, val: r.losses })), " haar")] };
  };
  H.bot_bff = (c) => {
    const rows = D(c.env, "myBonds"); if (!rows) return noData(c.S);
    return rows.length ? { bubbles: ["Aapke rishte 💞"], cards: [{ type: "list", title: "Bonds", rows: rows.map((r) => r.name + " — " + r.type) }] } : { bubbles: ["Abhi kisi bot ke saath BFF/Bro bond nahi hai 🥺 2 game saath khelo!"] };
  };
  H.gifts_today = (c) => {
    const g = D(c.env, "giftsToday"); if (!g) return noData(c.S);
    return { bubbles: ["Aaj " + g.received + " gift mile 🎁 aur " + g.sent + " diye."], cards: g.items && g.items.length ? [{ type: "list", title: "🎁 Gifts", rows: g.items.slice(0, 8).map((i) => i.name + (i.from ? " — " + first(i.from) : "") + (i.qty > 1 ? " x" + i.qty : "")) }] : [] };
  };
  H.gifts_from_bots = (c) => {
    const g = D(c.env, "giftsFromBots"); if (!g) return noData(c.S);
    return g.length ? { bubbles: ["Bots ne ye gift diye 🎁"], cards: [{ type: "list", title: "Bots ke gifts", rows: g.slice(0, 8).map((i) => first(i.from) + " → " + i.name) }] } : { bubbles: ["Abhi tak kisi bot ka gift record nahi mila"] };
  };
  H.priciest_gift = (c) => {
    const g = D(c.env, "giftCatalog"); if (!g) return noData(c.S);
    const top = g.slice().sort((a, b) => (b.price || 0) - (a.price || 0)).slice(0, 3);
    return { bubbles: ["Sabse mehnga: " + top[0].name + " (" + fmtN(top[0].price) + " 🪙)"], cards: [{ type: "list", title: "💎 Mehnge gifts", rows: top.map((t) => t.name + " — " + fmtN(t.price)) }] };
  };
  H.gift_wallet = (c) => {
    const w = D(c.env, "wallet"); if (!w) return noData(c.S);
    return w.length ? { bubbles: ["Aapka gift wallet 🎁"], cards: [{ type: "list", title: "Wallet", rows: w.slice(0, 12).map((i) => i.name + " x" + i.count) }] } : { bubbles: ["Wallet abhi khaali hai 🥺"] };
  };
  H.reward_cap = (c) => { const r = D(c.env, "rewardCap"); return r ? { bubbles: ["Aaj bots ne " + r.used + "/" + r.cap + " reward diye. " + Math.max(0, r.cap - r.used) + " bache hain 🎁"] } : noData(c.S); };
  H.unread = (c) => { const u = D(c.env, "unread"); return u ? { bubbles: [u.count ? u.count + " unread chats hain 💬" + (u.names && u.names.length ? " (" + u.names.slice(0, 4).map(first).join(", ") + ")" : "") : "Koi unread nahi 🎉"] } : noData(c.S); };
  H.world_recent = (c) => {
    const n = Math.min(10, c.ent.num || 5), rows = D(c.env, "worldRecent", n); if (!rows) return noData(c.S);
    return rows.length ? { bubbles: ["World Chat ke last " + rows.length + " msgs 🌍"], cards: [{ type: "list", title: "🌍 World", rows: rows.map((m) => first(m.name) + ": " + String(m.text || "").slice(0, 60)) }] } : { bubbles: ["World Chat abhi shaant hai 🤫"] };
  };
  H.who_msged = (c) => { const u = D(c.env, "unread"); if (!u) return noData(c.S); return { bubbles: [u.names && u.names.length ? "Aapko in logon ne msg kiya: " + u.names.slice(0, 5).join(", ") + " 💬" : "Abhi kisi ka naya msg nahi hai"] }; };
  H.popular_game = (c) => {
    const rows = D(c.env, "popularGames"); if (!rows) return noData(c.S);
    return rows.length ? { bubbles: [rows[0].game + " sabse zyada khela ja raha hai 🎮"], cards: [rankCard("🎮 Games", rows.slice(0, 4).map((r) => ({ name: r.game, val: r.count })), " players")] } : { bubbles: ["Abhi koi game nahi chal raha 😴"] };
  };
  H.party_rooms = (c) => { const r = D(c.env, "partyRooms"); return r ? { bubbles: [r.length ? r.length + " party rooms khule hain 🎉" : "Abhi koi party room khula nahi 😴"], cards: r.length ? [{ type: "list", title: "🎉 Rooms", rows: r.slice(0, 6).map((x) => x.name + (x.count ? " (" + x.count + ")" : "")) }] : [] } : noData(c.S); };
  H.who_where = (c) => {
    const rows = D(c.env, "whoWhere"); if (!rows) return noData(c.S);
    return rows.length ? { bubbles: ["Kaun kahan hai 👀"], cards: [{ type: "list", title: "Activity", rows: rows.slice(0, 10).map((r) => first(r.name) + " — " + r.activity) }] } : { bubbles: ["Sab shaant hain abhi"] };
  };
  H.app_health = (c) => {
    const h = D(c.env, "health"); if (!h) return noData(c.S);
    const ok = !h.errors;
    return { bubbles: [ok ? "App bilkul theek hai " + c.S.cfg.callMe + " ✅" : "App chal raha hai par " + h.errors + " error aaye hain ⚠️ ('errors dikhao' bolo)"], cards: [{ type: "list", title: "🩺 Health", rows: ["Mode: " + (h.online ? "Online" : "Offline"), "Users: " + h.users, "Storage: " + h.storageKB + " KB", "Cache: " + (h.cache || "?"), "Bots: " + h.bots] }] };
  };
  H.errors = (c) => {
    const e = D(c.env, "errors", 5); if (!e) return noData(c.S);
    return e.length ? { bubbles: ["Ye error mile ⚠️"], cards: [{ type: "list", title: "Errors", rows: e.map((x) => String(x.msg || x).slice(0, 80)) }] } : { bubbles: ["Koi error nahi aaya 🎉"] };
  };
  H.daily_report = (c) => {
    const r = D(c.env, "report"); if (!r) return noData(c.S);
    const L = ["🤖 " + r.botsOnline + "/" + r.botsTotal + " bots online"];
    if (r.top3 && r.top3.length) L.push("🏆 Top 3: " + r.top3.map((t, i) => MEDAL[i] + " " + first(t.name)).join("  "));
    L.push("🎁 Gifts: " + r.giftsGot + " mile, " + r.giftsSent + " diye");
    if (r.moods) L.push("😤 Mood alag: " + r.moods);
    L.push("💞 BFF requests: " + r.bffAsked + " aayi, " + r.bffDeclined + " decline");
    L.push(r.errors ? "⚠️ " + r.errors + " error" : "✅ Koi error nahi");
    if (r.unread) L.push("💬 " + r.unread + " unread");
    return { bubbles: ["Aaj ka report ready hai " + c.S.cfg.callMe + " 📊"], cards: [{ type: "list", title: "📊 Daily Report", rows: L }] };
  };
  // ---- utility ----
  H.note_add = (c) => {
    const t = c.raw.replace(/^\s*(yaad\s+dila\w*|remind\s*me|note\s+kar|note|todo|task\s+add)\s*[:\-]?\s*/i, "").trim();
    if (!t) return { bubbles: ["Kya yaad dilana hai? 'yaad dilao: ...' likho 📝"] };
    const id = (c.S.notes.reduce((m, n) => Math.max(m, n.id), 0)) + 1;
    c.S.notes.push({ id, text: t.slice(0, 200), done: false, ts: nowOf(c.env).getTime() }); persist(c.S, c.env, "notes");
    return { bubbles: ["Note #" + id + " ✅ " + t.slice(0, 60)] };
  };
  H.notes_show = (c) => {
    const open = c.S.notes.filter((n) => !n.done);
    return open.length ? { bubbles: [open.length + " pending notes 📝"], cards: [{ type: "list", title: "📝 Notes", rows: open.map((n) => "#" + n.id + " " + n.text) }] } : { bubbles: ["Koi pending note nahi 🎉"] };
  };
  H.task_done = (c) => {
    const m = c.n.match(/\d+/); const id = m ? parseInt(m[0], 10) : 0;
    const n = c.S.notes.find((x) => x.id === id);
    if (!n) return { bubbles: ["#" + id + " naam ka koi note nahi mila 🤔"] };
    n.done = true; persist(c.S, c.env, "notes"); return { bubbles: ["Task #" + id + " done ✅ shabaash " + c.S.cfg.callMe + "!"] };
  };
  H.reminder = (c) => {
    const mins = c.ent.minutes; if (!mins) return { bubbles: ["Kitne minute baad? '10 min baad yaad dilana' likho ⏰"] };
    const what = c.raw.replace(/\d+\s*(min\w*|minute\w*|ghant\w*|hours?|hrs?)\s*(baad)?/ig, "").replace(/\b(yaad\s+dila\w*|remind\w*|mujhe|ki|ka|ko)\b/ig, "").replace(/[:\-]/g, "").trim() || "Reminder!";
    return { bubbles: ["Theek hai ⏰ " + mins + " min baad yaad dilaungi (app khula rehna chahiye)"], actions: [{ type: "remind", ms: mins * 60000, text: what }] };
  };
  H.calc = (c) => { const v = calc(c.raw); return v == null ? { bubbles: ["Ye calculate nahi hua 🙈 aise likho: 25*4+10"] } : { bubbles: ["= " + (Math.round(v * 1e6) / 1e6).toLocaleString("en-IN") + " 🧮"] }; };
  H.date_time = (c) => {
    const d = nowOf(c.env); const hh = d.getHours() % 12 || 12, mm = String(d.getMinutes()).padStart(2, "0");
    return { bubbles: [DAYS[d.getDay()] + ", " + d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() + " — " + hh + ":" + mm + (d.getHours() >= 12 ? " PM" : " AM") + " 🕒"] };
  };
  function parseDate(raw, now) {
    let m = raw.match(/(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);
    if (m) { let y = m[3] ? parseInt(m[3], 10) : now.getFullYear(); if (y < 100) y += 2000; return new Date(y, parseInt(m[2], 10) - 1, parseInt(m[1], 10)); }
    m = raw.toLowerCase().match(/(\d{1,2})\s*(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)/);
    if (m) { const mo = MONTHS[m[2]] != null ? MONTHS[m[2]] : MONTHS[m[2].slice(0, 3)]; let d = new Date(now.getFullYear(), mo, parseInt(m[1], 10)); if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = new Date(now.getFullYear() + 1, mo, parseInt(m[1], 10)); return d; }
    return null;
  }
  H.days_left = (c) => {
    const now = nowOf(c.env), d = parseDate(c.raw, now);
    if (!d) return { bubbles: ["Kaunsi date? '25 december' ya '25/12/2026' likho 📅"] };
    const days = Math.ceil((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
    return { bubbles: [days >= 0 ? days + " din baaki hain 📅" : Math.abs(days) + " din pehle nikal chuka 🙈"] };
  };
  H.idea = (c) => {
    const i = IDEAS[Math.floor(Math.random() * IDEAS.length)];
    c.S.pending = { kind: "idea", idea: i };
    return { bubbles: ["💡 Idea: " + i + "\nIsko banana hai? (haan/nahi)"] };
  };
  // ---- talk ----
  const simple = (key) => (c) => ({ bubbles: [LN.moodWrap(say(c.S, key), moodNow(c.S, c.env))] });
  ["howru", "whatdoing", "food", "motivation", "quote", "song", "whoru", "thanks", "bye", "greet", "sad", "bored", "tired", "happy", "stressed"].forEach((k) => { H[k] = simple(k); });
  H.joke = (c) => ({ bubbles: [LN.pick(LN.LINES.jokes, "jk")] });
  H.shayari = (c) => ({ bubbles: [LN.pick(LN.LINES.shayari, "sh")] });
  H.riddle = (c) => { const r = LN.pick(LN.LINES.riddles, "rd"); c.S.riddle = r; return { bubbles: ["🧩 " + r.q + "\n(jawab do, ya 'pata nahi' bolo)"] }; };
  H.bot_q = (c) => ({ bubbles: [say(c.S, "botq")] });
  H.ack = (c) => ({ bubbles: [LN.pick(["Okay " + c.S.cfg.callMe + " 🙂", "Hmm 😊 aur kuch?", "Theek hai ✨"], "ack")] });
  H.gm = (c) => ({ bubbles: [c.S.cfg.flirtOn && c.S.mode !== "serious" ? flirtLine(c.S, c.env, "gm") : say(c.S, "gm")] });
  H.gn = (c) => ({ bubbles: [c.S.cfg.flirtOn && c.S.mode !== "serious" ? flirtLine(c.S, c.env, "gn") : say(c.S, "gn")] });
  H.sad = (c) => { c.S.careUntil = nowOf(c.env).getTime() + 15 * 60000; return { bubbles: [say(c.S, "sad")] }; };
  H.stressed = (c) => { c.S.careUntil = nowOf(c.env).getTime() + 15 * 60000; return { bubbles: [say(c.S, "stressed")] }; };
  H.tired = (c) => { c.S.careUntil = nowOf(c.env).getTime() + 10 * 60000; return { bubbles: [say(c.S, "tired")] }; };
  // ---- flirt ----
  const FK = { compliment: "compliment", love: "love", propose: "propose", single_q: "single", miss: "miss", cuteword: "cute" };
  function flirtHandler(id) {
    return (c) => {
      const S = c.S, now = nowOf(c.env).getTime();
      if (now < S.careUntil) return { bubbles: ["Abhi aap thoda down lag rahe ho 🥺 pehle aapki baat — kya hua? Baaki cute baatein baad mein 💖"] };
      if (!S.cfg.flirtOn || S.mode === "serious") {
        const plain = { compliment: "thanks", love: "whoru", propose: "botq", single_q: "botq", miss: "greet", cuteword: "greet" }[id] || "thanks";
        return { bubbles: [say(S, plain)] };
      }
      return { bubbles: [flirtLine(S, c.env, FK[id])] };
    };
  }
  Object.keys(FK).forEach((k) => { H[k] = flirtHandler(k); });
  H.naraz = (c) => (/\b(sorry|maaf)\b/.test(c.n) ? { bubbles: [say(c.S, "sorry_ok")] } : { bubbles: [LN.pick(["Naraz? Main? Bilkul nahi " + c.S.cfg.callMe + " 😄 bas thoda nakhra 🙈", "Hmm thodi si naraz thi, ab nahi 😜 chalo manaa liya!", "Aap aaye to sab theek 💖"], "nz")] });
  H.flirt_stop = (c) => { c.S.flirt.stage = 0; c.S.flirt.hits = 0; c.S.mode = "serious"; persist(c.S, c.env, "flirt"); return { bubbles: [say(c.S, "flirt_off_ok")] }; };
  H.flirt_on = (c) => { c.S.mode = "normal"; c.S.cfg.flirtOn = true; persist(c.S, c.env, "cfg"); return { bubbles: [say(c.S, "flirt_on_ok")] }; };

  /* ------------------------ CONTROLS (commands) ---------------------- */
  function act(c, name) { const a = c.env && c.env.act; return a && typeof a[name] === "function" ? a[name].apply(a, Array.prototype.slice.call(arguments, 2)) : undefined; }
  const hasAct = (c, name) => !!(c.env && c.env.act && typeof c.env.act[name] === "function");
  function targetBots(c) {
    const all = D(c.env, "bots") || [];
    if (c.ent.allBots) return all.filter((b) => (c.ent.girls ? b.g === "f" : c.ent.boys ? b.g === "m" : true));
    return (c.ent.people || []).filter((p) => p.isBot);
  }
  function confirmAsk(c, name, args, desc, done) {
    c.S.pending = { kind: "act", name, args, desc, done };
    return { bubbles: [desc + "\nPakka? (haan/nahi) 🙏"] };
  }
  function runAct(c, name, args, desc) {
    if (!hasAct(c, name)) return { bubbles: ["Ye kaam abhi mere se nahi ho pa raha 🥺 (BotSystem patch check karo)"] };
    let r; try { r = c.env.act[name].apply(c.env.act, args); } catch (e) { return { bubbles: ["Hmm, kaam mein error aaya 😕 " + String(e.message || e).slice(0, 60)] }; }
    logAction(c.S, c.env, name, desc);
    return { bubbles: [say(c.S, "ok") + " " + desc], result: r };
  }
  const needBot = (c) => ({ bubbles: ["Kis bot ke liye? Naam bolo ya 'sab bots' 🙂"] });

  H.mute = (c) => {
    const min = c.ent.minutes || 30;
    if (c.ent.allBots) return confirmAsk(c, "muteAll", [min], "Sab bots ko " + min + " min ke liye chup karaun?");
    const b = c.ent.bot; if (!b) return needBot(c);
    return runAct(c, "mute", [b.uid, min], first(b.name) + " ko " + min + " min ke liye chup kar diya 🤫");
  };
  H.unmute = (c) => {
    if (c.ent.allBots || /\bsab\b/.test(c.n)) return runAct(c, "unmuteAll", [], "Sab bots ko bolne de diya 🔊");
    const b = c.ent.bot; if (!b) return needBot(c);
    return runAct(c, "unmute", [b.uid], first(b.name) + " ab bol sakti/sakta hai 🔊");
  };
  H.flirt_bots = (c) => { const on = c.ent.onoff === "on"; return runAct(c, "setConfig", ["flirt", on], "Bots ka flirt " + (on ? "chalu" : "band") + " ✅"); };
  H.reward_cap_set = (c) => { const n = c.ent.num; if (n == null) return { bubbles: ["Kitna cap? 'reward cap 10 kar' likho 🎁"] }; return runAct(c, "setConfig", ["dailyRewardCap", n], "Daily reward cap " + n + " kar diya 🎁"); };
  H.invite_gap = (c) => { const m = c.ent.minutes || c.ent.num; if (!m) return { bubbles: ["Kitne minute ka gap? 'bot invite gap 15 min' likho ⏱️"] }; return runAct(c, "setConfig", ["botInviteEveryMs", m * 60000], "Bot invite gap " + m + " min kar diya ⏱️"); };
  H.world_say = (c) => {
    const b = c.ent.bot; if (!b) return needBot(c);
    if (!c.ent.quoted) { c.S.pending = { kind: "say_text", uid: b.uid, name: b.name, where: "world" }; return { bubbles: [first(b.name) + " se World Chat mein kya bulwana hai? Text likho (ya 'cancel') ✍️"] }; }
    return confirmAsk(c, "postWorld", [b.uid, c.ent.quoted], first(b.name) + " se World Chat mein bulwaun: “" + c.ent.quoted + "”?");
  };
  H.dm_bot = (c) => {
    const b = c.ent.bot; if (!b) return needBot(c);
    if (!c.ent.quoted) { c.S.pending = { kind: "say_text", uid: b.uid, name: b.name, where: "dm" }; return { bubbles: [first(b.name) + " ko DM mein kya bhejun? Text likho (ya 'cancel') ✍️"] }; }
    return runAct(c, "dm", [b.uid, c.ent.quoted], first(b.name) + " ke DM mein bhej diya 💬");
  };
  H.wish_all = (c) => {
    const f = c.ent.festival; if (!f) return { bubbles: ["Kaunsa festival? Diwali / Holi / Eid / Christmas / Navratri / Rakhi / New Year 🎉"] };
    return confirmAsk(c, "wishAll", [f, WISHES[f]], "Sab (online) bots se " + f + " ki wish karwaun?");
  };
  H.set_mood = (c) => {
    const b = c.ent.bot, m = c.ent.mood; if (!b) return needBot(c);
    if (!m) return { bubbles: ["Kaunsa mood? happy / salty / hyped 🙂"] };
    return runAct(c, "setMood", [b.uid, m], first(b.name) + " ka mood " + m + " kar diya " + (MOODE[m] || ""));
  };
  H.reset_bots = (c) => confirmAsk(c, "resetBots", [], "⚠️ Bots ka saara data (games, flirt stage, BFF history) reset karun? DP/naam bache rahenge.");
  H.open_studio = (c) => runAct(c, "openStudio", [], "Bot Studio khol diya 🎨");
  H.settings = (c) => runAct(c, "openSettings", [], "Settings khol di ⚙️");
  H.clear_history = (c) => confirmAsk(c, "clearHistory", [], "Mini ki chat history saaf kar dun?");
  H.reset_look = (c) => {
    const bs = targetBots(c); if (!bs.length) return needBot(c);
    return confirmAsk(c, "resetLook", [bs.map((b) => b.uid)], bs.length + " bot(s) ka DP/frame original kar dun?");
  };
  H.rename_bot = (c) => {
    const b = c.ent.bot; if (!b) return needBot(c);
    const isBio = /\bbio\b/.test(c.n), val = c.ent.quoted || (c.raw.match(/(?:naam|name|bio)\s+(.+?)\s+(?:rakh|badal|kar)/i) || [])[1];
    if (!val) return { bubbles: ["Kya rakhun? Quote mein likho: 'Aarohi ka naam \"Aru\" rakh do' ✍️"] };
    return runAct(c, "setBotLook", [b.uid, isBio ? { bio: val.slice(0, 80) } : { name: val.slice(0, 24) }], first(b.name) + (isBio ? " ki bio" : " ka naam") + " badal diya ✏️");
  };
  H.set_dp = (c) => {
    const imgs = (c.opts && c.opts.images) || [];
    if (!imgs.length) return { bubbles: ["Pehle 📎 se photo(s) attach karo " + c.S.cfg.callMe + ", phir bolo 'sab bots ka dp laga do' 📷"] };
    const bs = targetBots(c);
    if (!bs.length) return { bubbles: ["Kin bots ko? Naam bolo ya 'sab bots' / 'ladki bots' / 'ladka bots' 🙂"] };
    const map = bs.map((b, i) => [b.uid, imgs[i % imgs.length]]);
    const desc = bs.length === 1 ? first(bs[0].name) + " ko photo laga dun?" : imgs.length + " photo(s) " + bs.length + " bots mein baant dun?" + (imgs.length < bs.length ? " (photos repeat hongi)" : "");
    if (bs.length === 1) return runAct(c, "setBotLook", [bs[0].uid, { avatar: imgs[0] }], first(bs[0].name) + " ka DP laga diya 📷");
    return confirmAsk(c, "setManyDp", [map], desc);
  };
  function resolveFrame(c, n) {
    const list = D(c.env, "frameList") || [];
    const words = n.split(" ").filter((w) => w.length >= 3 && !/^(laga|frame|bots?|sab|kar|ko|ka|set|badal|banner|dena|do)$/.test(w));
    let best = null, bs = 0;
    list.forEach((f) => {
      const ft = tokOnly(f.name + " " + f.id.replace(/_/g, " "));
      const sc = words.reduce((a, w) => a + (ft.some((x) => fuzzyMatch(w, x) >= 0.85) ? 1 : 0), 0);
      if (sc > bs) { bs = sc; best = f; }
    });
    return bs ? best : null;
  }
  H.set_frame = (c) => {
    const isBanner = /\bbanner\b/.test(c.n);
    const bs = targetBots(c); if (!bs.length) return needBot(c);
    let id = null, label = "";
    if (isBanner) { const m = c.raw.match(/bn-[a-z0-9-]+/i); id = m ? m[0].toLowerCase() : null; label = id; }
    else {
      const f = resolveFrame(c, c.n); if (f) { id = f.id; label = f.name; }
      else if (c.opts && c.opts.images && c.opts.images.length && hasAct(c, "addLocalFrame")) {
        const info = D(c.env, "imgInfo", c.opts.images[0]), known = info && info.animated ? matchFrameFile(D(c.env, "frameFiles") || [], info) : null;
        const nm = (known ? known.label : "Mini Frame " + Math.floor(Math.random() * 900 + 100)).slice(0, 30);
        id = act(c, "addLocalFrame", nm, known ? known.url : (info && info.raw ? info.raw : c.opts.images[0])); label = nm;
      }
    }
    if (!id) return { bubbles: [isBanner ? "Banner id likho (jaise bn-galaxy) 🎨" : "Kaunsa frame? Naam bolo (jaise 'crown', 'neon') ya naya frame image attach karo 🖼️"] };
    const key = isBanner ? "banner" : "frame";
    if (bs.length === 1) return runAct(c, "setBotLook", [bs[0].uid, { [key]: id }], first(bs[0].name) + " ko " + label + " " + key + " laga diya ✨");
    return confirmAsk(c, "setManyLook", [bs.map((b) => b.uid), { [key]: id }], bs.length + " bots ko " + label + " " + key + " laga dun?");
  };
  /* ---- yaaddasht: mere baare me, auto on/off ---- */
  H.about_me = (c) => {
    const rows = c.S.facts.slice(-12).map((f) => "• " + f.text.slice(0, 70)), today = dayNum(ymd(nowOf(c.env)));
    (c.S.events || []).forEach((e) => { const d = dayNum(e.day) - today; if (d >= 0) rows.push("📅 " + (d === 0 ? "aaj" : d === 1 ? "kal" : "parso") + " " + e.topic); });
    if (!rows.length) return { bubbles: ["Abhi mujhe tumhare baare me zyada kuch pata nahi 🥺 bolo: ‘mujhe ludo pasand hai’, ‘mera naam X hai’, ‘kal exam hai’ — main yaad rakhungi 💖"] };
    return { bubbles: ["Ab tak jo main tumhare baare me jaanti hoon 💖 (kuch galat ho to ‘bhool jao ...’ bolo)", c.S.cfg.autoMem === false ? "(Auto yaad abhi band hai, chalu karne ke liye ‘auto yaad chalu karo’)" : "(Main baaton se khud bhi yaad rakhti hoon; band karne ke liye ‘auto yaad band karo’)"], cards: [{ type: "list", title: "🧠 Tumhare baare me", rows }] };
  };
  H.auto_mem_toggle = (c) => {
    const off = /\b(band|off|mat)\b/.test(c.raw.toLowerCase());
    c.S.cfg.autoMem = !off; persist(c.S, c.env, "cfg");
    return { bubbles: [off ? "Theek hai 🙂 ab main khud se kuch yaad nahi rakhungi, sirf jo tum ‘yaad rakh:’ se bologe wahi." : "Done ✅ ab main tumhari pasand, naam, exam jaise events khud yaad rakhungi (sirf is phone me)."] };
  };

  /* ---- Mini ke saath game: challenge card -> Join -> bot mode, phir jeet/haar ka score ---- */
  const PLAY_WITH = { ludo: "1v1", uno: "classic", chess_blitz: "", pool_8ball: "", jackaroo: "1v1", tile_race: "", trap_door: "", mind_clash: "", pocket_territory: "", number_match: "duel", budget_clash: "ten_vs_cr" };
  const PLAY_EMOJI = { ludo: "🎲", uno: "🃏", chess_blitz: "♟️", pool_8ball: "🎱", jackaroo: "🂡", tile_race: "🏁", trap_door: "🚪", mind_clash: "🧠", pocket_territory: "🟦", number_match: "🔢", budget_clash: "💰" };
  const vsGet = (env) => { try { return Object.assign({ w: 0, l: 0 }, env.store.get("sg_asst_vs", { w: 0, l: 0 })); } catch (e) { return { w: 0, l: 0 }; } };
  const vsPut = (env, v) => { try { env.store.set("sg_asst_vs", v); } catch (e) {} };
  const recentChallenge = (S, env) => S.lastChallenge && nowOf(env).getTime() - S.lastChallenge.ts < 6 * 3600 * 1000 ? S.lastChallenge : null;
  function challengeCard(S, env, g) {
    S.lastChallenge = { game: g[0], label: g[2], ts: nowOf(env).getTime(), asked: false };
    return { type: "challenge", title: "🎮 Mini ka challenge", game: g[0], sub: PLAY_WITH[g[0]] || "", label: g[2], emoji: PLAY_EMOJI[g[0]] || "🎮" };
  }
  H.play_with_mini = (c) => {
    const low = c.raw.toLowerCase(), named = OPEN_GAMES.find((x) => x[1].test(low)), last = recentChallenge(c.S, c.env);
    if (named && PLAY_WITH[named[0]] === undefined) return { bubbles: [named[2] + " me mere saath khelna abhi nahi hota 🙈 Ludo, UNO, Chess, 8-Ball, Jackaroo, Tile Race, Trap Door, Mind Clash, Pocket Territory, Number Match ya Budget Clash try karo!"] };
    let g = named;
    if (!g && /\b(rematch|dobara|phir\s*se|ek\s+aur)\b/.test(low) && last) g = OPEN_GAMES.find((x) => x[0] === last.game);
    const picked = !g;
    if (!g) { const pool = OPEN_GAMES.filter((x) => PLAY_WITH[x[0]] !== undefined && (!last || x[0] !== last.game) && ["ludo", "uno", "chess_blitz", "pool_8ball", "jackaroo"].indexOf(x[0]) >= 0); g = pool[Math.floor(Math.random() * pool.length)]; }
    const card = challengeCard(c.S, c.env, g), v = vsGet(c.env);
    const intro = picked ? "Chalo " + c.S.cfg.callMe + "! Main chun leti hoon: " + g[2] + " " + card.emoji + " 😎" : "Challenge accepted! " + g[2] + " " + card.emoji + " — tum vs main 😏";
    return { bubbles: [intro, "Free practice hai (sirf XP, coins nahi lagenge). Neeche Join dabao 👇" + ((v.w + v.l) ? "\nAbhi score → Tum " + v.w + " : " + v.l + " Mini" : "")], cards: [card] };
  };
  H.game_result = (c) => {
    const low = c.raw.toLowerCase(), v = vsGet(c.env), last = recentChallenge(c.S, c.env);
    const lose = /\b(haar|hara|haara|lost|lose)\b/.test(c.n) || /\b(haar|haara|lost)\b/.test(low), win = !lose && (/\b(jeet|jit|jeeta|jita|won|win)\w*/.test(low) || /\b(jeet|jit)\b/.test(c.n));
    if (!lose && !win) return { bubbles: [(v.w + v.l) ? "Score: Tum " + v.w + " : " + v.l + " Mini " + (v.w > v.l ? "😤 tum aage ho" : v.l > v.w ? "😜 main aage hoon" : "🤝 barabar") : "Abhi tak humne koi game khela hi nahi 😄 ‘Mini challenge’ bolo!"] };
    if (!last && !/\b(game|match|khel|ludo|uno|chess|pool|jackaroo|mini|round)\w*/.test(low)) {          // koi game ka zikr nahi: ye shayad aam baat hai
      if (win) return { bubbles: ["Wah " + c.S.cfg.callMe + "! 🎉 kisme jeete? ‘mini challenge’ bolo to mere saath bhi khel lo 😜"] };
      if (/zindagi|life|kuch\s+nahi|himmat|fail|mushkil|sab\s+kuch|thak/.test(low)) { const hit = chatFind(c.raw, c.S, c.env); if (hit) return { bubbles: [LN.fill(LN.pick(hit.item.a, hit.item.pool), ctxOf(c.S))] }; }
      return { bubbles: ["Arre kisme haar gaye {boss}? 🥺 koi baat nahi, ‘mini challenge’ bolo, mere saath khelte hain".replace("{boss}", c.S.cfg.callMe)] };
    }
    if (win) v.w++; else v.l++; vsPut(c.env, v);
    const sc = "Tum " + v.w + " : " + v.l + " Mini";
    const wl = win ? ["Wah " + c.S.cfg.callMe + "! 🎉 mubarak ho, aaj to tum jeet gaye 😤", "Arre waah! 👏 jeet gaye? agli baar main nahi chhodungi 😜", "Hmm, aaj tumhara din tha 😌 mubarak!"] : ["Yay! 🥳 main jeet gayi! par tumne achha khela 😜", "Hehe 😎 meri jeet! ab to rematch banta hai", "Koi baat nahi " + c.S.cfg.callMe + " 🥺 agli baar zaroor jeetoge"];
    const out = { bubbles: [wl[Math.floor(Math.random() * wl.length)], "Score → " + sc + (v.w === v.l ? " 🤝" : v.w > v.l ? " (tum aage)" : " (main aage)") + "\nRematch? ‘rematch’ bolo 🔁"] };
    if (last) { const g = OPEN_GAMES.find((x) => x[0] === last.game); if (g) out.cards = [challengeCard(c.S, c.env, g)]; }
    return out;
  };
  /* ---- "kholo" shortcuts: app ke tabs, games, party room, game room ---- */
  const OPEN_GAMES = [
    ["jackaroo", /\b(jackaroo|jackroo|jakaroo|jaikaru|jk)\b/, "Jackaroo"], ["ludo", /\bludo\b/, "Ludo Royal 3D"], ["uno", /\buno\b/, "UNO"],
    ["chess_blitz", /\bchess\b/, "Chess Blitz"], ["pool_8ball", /\b(pool|8\s*ball)\b/, "8-Ball Pool"], ["budget_clash", /\bbudget\s*clash\b/, "Budget Clash"],
    ["couple_mind_sync", /\bmind\s*sync\b/, "Mind Sync"], ["couple_love_meter", /\blove\s*meter\b/, "Love & Vibe Meter"], ["couple_most_likely", /\bmost\s*likely\b/, "Who's Most Likely?"],
    ["couple_arena", /\b(couple\s*arena|bestie)\b/, "Couple & Bestie Arena"], ["trap_door", /\btrap\s*door\b/, "Trap Door Duel"], ["tile_race", /\btile\s*race\b/, "Tile Race"],
    ["pocket_territory", /\bpocket\s*territory\b/, "Pocket Territory"], ["mind_clash", /\bmind\s*clash\b/, "Mind Clash"], ["number_match", /\bnumber\s*match\b/, "Number Match"],
    ["speed_math", /\bspeed\s*math\b/, "Speed Math"], ["brain_puzzle", /\bbrain\s*puzzle\b/, "Brain Puzzle"], ["word_duel", /\bword\s*duel\b/, "Word Duel"], ["trivia_rush", /\btrivia\b/, "Trivia Rush"]
  ];
  const OPEN_TABS = [["store", /\b(store|shop)\b/, "Store 🛍️"], ["ranking", /\b(ranking|leaderboard)\b/, "Ranking 🏆"], ["tasks", /\btasks?\b/, "Tasks ✅"], ["profile", /\bprofile\b/, "Profile 👤"],
    ["chat", /\bchats?\b/, "Chat 💬"], ["games", /\bgames?\b/, "Games 🎮"], ["tools", /\btools?\b/, "Tools 🧰"], ["stories", /\b(stories|story)\b/, "Stories 📖"], ["bff", /\bbff\b/, "BFF 💞"]];
  const inviteNote = (low) => (/\b(invite|bula|bulao|bulana)\w*/.test(low) ? "\n(Invite khud bhejna abhi seekh rahi hoon 🙏 screen khulne ke baad andar ke invite button se bula lo.)" : "");
  H.open_game = (c) => {
    const low = c.raw.toLowerCase(), g = OPEN_GAMES.find((x) => x[1].test(low));
    if (!g) return { bubbles: ["Kaun sa game kholun? Ludo, UNO, Chess, 8-Ball, Jackaroo... naam bolo 🎮"] };
    return runAct(c, "openGame", [g[0]], g[2] + " khol rahi hoon 🎮" + inviteNote(low));
  };
  H.open_party = (c) => {
    const low = c.raw.toLowerCase(), mine = /\b(mera|meri|apna|apni|my)\b/.test(low) && !/\b(naya|new|bana\w*|create)\b/.test(low);
    return runAct(c, mine ? "openPartyMine" : "openPartyCreate", [], (mine ? "Tera party room khol rahi hoon 🎉" : "Party room banane ka screen khol rahi hoon 🎉") + inviteNote(low));
  };
  H.open_room = (c) => runAct(c, "openRoomCreate", [], "Game room banane ka screen khol rahi hoon 🎲" + inviteNote(c.raw.toLowerCase()));
  H.open_tab = (c) => {
    const low = c.raw.toLowerCase(), t = OPEN_TABS.find((x) => x[1].test(low));
    if (!t) return { bubbles: ["Kaun sa tab kholun? Store, Ranking, Tasks, Profile, Chat, Games, Tools ya Stories 🙂"] };
    return runAct(c, "openTab", [t[0]], t[2] + " khol rahi hoon");
  };

  /* ---- PHONE POWER: sirf Jarvis APK (Android) me; browser me bata deta hai ---- */
  const NO_PHONE = { bubbles: ["Ye phone-wala kaam sirf Jarvis APK app mein hota hai 📱 (browser mein nahi). APK install karke try karo!"] };
  const phoneOn = (c) => !!act(c, "phoneAvailable");
  function ytQuery(raw) {
    let s = String(raw || "").toLowerCase();
    s = s.replace(/\b(you\s*tube|youtube|yt|utube)\b/g, " ");
    s = s.replace(/\b(par|pe|pr|per|mein|me|mai|ka|ke|ki|ko|wala|wali|wale|ek|koi|mera|meri|mere|mujhe|muje|tum|aap|zara|plz|pls|please|jarvis|mini)\b/g, " ");
    s = s.replace(/\b(chalao|chalado|chalade|chalana|chala|chalo|chalu|chal|play|lagao|lagado|lagana|laga|bajao|bajado|baja|sunao|suna|sunna|dikhao|dikha|dekhna|dekho|dekh|search|dhundo|dhundh|dhund|karo|kro|kar|do|de|dena|dijiye|khol|kholo|open|jara)\b/g, " ");
    return s.replace(/\s+/g, " ").trim();
  }
  H.phone_youtube = (c) => {
    if (!phoneOn(c)) return NO_PHONE;
    const q = ytQuery(c.raw);
    if (!q || /^(gaana|gana|gane|gaane|song|songs|video|videos|music)$/.test(q)) return runAct(c, "phone", ["youtube", ""], "YouTube khol rahi hoon ▶️");
    return runAct(c, "phone", ["youtube", q], "YouTube par ‘" + q.slice(0, 40) + "’ chala rahi hoon ▶️");
  };
  H.phone_screen_off = (c) => (phoneOn(c) ? runAct(c, "phone", ["screenOff", ""], "Screen lock kar rahi hoon 🌙") : NO_PHONE);
  H.phone_back = (c) => (phoneOn(c) ? runAct(c, "phone", ["back", ""], "Peeche ja rahi hoon ⬅️") : NO_PHONE);
  H.phone_home = (c) => (phoneOn(c) ? runAct(c, "phone", ["home", ""], "Home screen par ja rahi hoon 🏠") : NO_PHONE);
  H.phone_recents = (c) => (phoneOn(c) ? runAct(c, "phone", ["recents", ""], "Recent apps khol rahi hoon 🗂️") : NO_PHONE);
  H.phone_scroll = (c) => {
    if (!phoneOn(c)) return NO_PHONE;
    const up = /\b(upar|ooper|oopar|up)\b/.test(c.raw.toLowerCase());
    return runAct(c, "phone", ["scroll", up ? "up" : "down"], up ? "Upar scroll kar rahi hoon ⬆️" : "Neeche scroll kar rahi hoon ⬇️");
  };
  H.phone_open_app = (c) => {
    if (!phoneOn(c)) return NO_PHONE;
    const name = c.raw.toLowerCase().replace(/\b(app|ko|ka|ki|ke|khol\w*|open|launch|chal\w*|start|kar|karo|kro|do|de|jao|jarvis|mini|please|pls|mujhe|zara)\b/g, " ").replace(/\s+/g, " ").trim();
    if (!name) return { bubbles: ["Kaun sa app kholun? Naam bolo, jaise ‘whatsapp kholo’ 📱"] };
    return runAct(c, "phone", ["openApp", name], name + " khol rahi hoon 📱");
  };
  H.phone_torch = (c) => {
    if (!phoneOn(c)) return NO_PHONE;
    const off = /\b(off|band|bujha\w*|bnd)\b/.test(c.raw.toLowerCase());
    return runAct(c, "phone", ["torch", off ? "off" : "on"], off ? "Torch band kar di 🔦" : "Torch jala di 🔦");
  };
  H.phone_volume = (c) => {
    if (!phoneOn(c)) return NO_PHONE;
    const low = c.raw.toLowerCase();
    if (/\b(mute|silent|zero|band)\b/.test(low)) return runAct(c, "phone", ["volume", "mute"], "Volume mute kar diya 🔇");
    if (/\b(full|max|poora|pura)\b/.test(low)) return runAct(c, "phone", ["volume", "max"], "Volume full kar diya 🔊");
    if (/\b(kam|ghata\w*|down|low|dheere|dhire)\b/.test(low)) return runAct(c, "phone", ["volume", "down"], "Volume kam kar diya 🔉");
    return runAct(c, "phone", ["volume", "up"], "Volume badha diya 🔊");
  };
  H.phone_media = (c) => {
    if (!phoneOn(c)) return NO_PHONE;
    const low = c.raw.toLowerCase();
    if (/\b(next|agla|aage|skip)\b/.test(low)) return runAct(c, "phone", ["media", "next"], "Agla gaana ⏭️");
    if (/\b(pichla|previous|prev)\b/.test(low)) return runAct(c, "phone", ["media", "prev"], "Pichla gaana ⏮️");
    return runAct(c, "phone", ["media", "playpause"], "Play/pause kar diya ⏯️");
  };
  H.phone_setup = (c) => (phoneOn(c) ? runAct(c, "phone", ["setup", ""], "Accessibility settings khol rahi hoon. Wahan ‘Jarvis’ ko ON kar do, phir main tap/scroll/screen-off kar paungi ♿") : NO_PHONE);

  /* ---- frames/ folder ke animated frames: dikhana, store me add karna, wapas hatana ---- */
  const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
  const ORD = { pehla: 1, pehli: 1, doosra: 2, dusra: 2, doosri: 2, teesra: 3, teesri: 3, chautha: 4, chauthi: 4, paanchwa: 5, panchwa: 5, paanchwi: 5, chhatha: 6 };
  function matchFrameFile(files, info, name) {
    if (!info) return null;
    const base = (x) => String(x || "").toLowerCase().replace(/^.*[\\/]/, "").replace(/\s+/g, " ").trim();
    let m = info.name ? files.find((f) => base(f.file) === base(info.name)) : null;
    if (!m && info.size) m = files.find((f) => f.size && f.size === info.size);
    return m || null;
  }
  H.frame_files = (c) => {
    const files = D(c.env, "frameFiles");
    if (!files || !files.length) return { bubbles: ["frames/ folder ki list mere paas nahi hai 🥺 (assistant-frames.js file add karo). Ya seedha bolo: 'store pe frames/naam.webp add karo naam X price 150'"] };
    const rows = files.map((f) => f.n + ". " + f.label + " — " + kb(f.size) + (f.added ? " ✅ store me hai" : " ➕ store me nahi"));
    const todo = files.filter((f) => !f.added).length;
    return { bubbles: ["App ke frames/ folder me " + files.length + " animated frames hain 🎞️" + (todo ? " (" + todo + " abhi store me nahi)" : " — sab store me hain 🎉"), "Add karne ke liye bolo: ‘frame 2 store pe add karo naam Royal price 150’ ya ‘sab frames store pe add karo’. Ya khud ki animated .webp 📎 attach karke ‘store pe add karo’ 🛍️"], cards: [{ type: "list", title: "🎞️ Animated frames (frames/ folder)", rows }] };
  };
  H.store_frame_undo = (c) => {
    const last = D(c.env, "lastAddedFrames") || [];
    if (!last.length) return { bubbles: ["Maine abhi tak koi frame store me add nahi kiya 🙂 (ya list saaf ho gayi)"] };
    const it = last[last.length - 1];
    return confirmAsk(c, "removeStoreFrame", [it.id], "Store se “" + it.name + "” frame hata dun? (sabke store se hat jayega)", "“" + it.name + "” store se hata diya 🗑️");
  };
  H.store_frame = (c) => {
    const imgs = (c.opts && c.opts.images) || [], raw = c.raw, low = raw.toLowerCase();
    const files = D(c.env, "frameFiles") || [];
    const nmM = raw.match(/(?:naam|name)\s*[:=]?\s*["“']?([^"”'\n,]+?)["”']?(?:\s+(?:price|rate|coins?)\b|$)/i);
    const userName = ((nmM && nmM[1]) || c.ent.quoted || "").trim();
    const pm = raw.match(/(?:price|rate|coins?)\s*[:=]?\s*(\d{1,5})|(\d{1,5})\s*coins?/i), price = pm ? parseInt(pm[1] || pm[2], 10) : 100;
    const picks = [], notes = [], seen = {};
    const pick = (f, nm) => { if (!f || seen[f.url]) return; seen[f.url] = 1; picks.push({ url: f.url, name: nm || f.label.replace(/\s*\(bhaari\)/, ""), price, size: f.size, added: f.added }); };
    // 1) attach ki hui images
    imgs.slice(0, 8).forEach((u, i) => {
      const info = D(c.env, "imgInfo", u);
      const m = info && info.animated ? matchFrameFile(files, info) : null;
      if (m) { pick(m, userName); return; }
      if (info && info.animated && info.hosted) {          // GitHub/app ke frames/ folder me wahi file mil gayi
        const nice = String(info.name).replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\w/g, (x) => x.toUpperCase());
        pick({ url: info.hosted, label: nice || "New Frame", size: info.size || 0, added: !!D(c.env, "inStore", info.hosted) }, userName); return;
      }
      if (hasAct(c, "addLocalFrame") && (!info || !info.animated || info.raw)) {
        const nm = (userName || (info && info.name ? info.name.replace(/\.[a-z0-9]+$/i, "") : "Mini Frame " + (i + 1))).slice(0, 30);
        act(c, "addLocalFrame", nm, info && info.raw ? info.raw : u); logAction(c.S, c.env, "addLocalFrame", nm);
        notes.push("“" + nm + "” sirf is phone ke liye frame ban gayi" + (info && info.raw ? " (animation ke saath 🎞️)" : "") + "." + (info && info.animated ? (info.hostedDiff ? " (frames/ me isi naam ki file hai par alag lag rahi hai, naam badal ke daalo)" : " Public store ke liye file pehle GitHub ke frames/ folder me deploy hone do, phir wahi file dobara bhejo 🛍️") : ""));
      } else notes.push("Ye animated file mere paas ke frames/ folder me nahi mili aur kaafi badi hai 🥺 isse public store ke liye frames/ folder me daalo, phir ‘store pe frames/" + ((info && info.name) || "naam.webp") + " add karo’ bolo.");
    });
    // 2) 'frames/xyz.webp' jaisa path likha ho
    const pathRe = /\bframes?\/([^\s"'<>]+\.(?:webp|png|gif))/gi; let pmx;
    while ((pmx = pathRe.exec(raw))) {
      const rel = "frames/" + pmx[1]; const f = files.find((x) => x.file.toLowerCase() === rel.toLowerCase());
      pick(f || { url: rel, label: rel.replace(/^frames\//, "").replace(/\.[a-z0-9]+$/i, ""), size: 0, added: !!D(c.env, "inStore", rel) }, userName);
    }
    // 3) sab frames / number se
    if (!picks.length && files.length) {
      const allW = /\b(sab|sabhi|saare|sare|all|har)\b.*\bframes?\b|\bframes?\b.*\b(sab|sabhi|saare|sare|all)\b/.test(low);
      if (allW) files.forEach((f) => { if (!f.added) pick(f); });
      else {
        const body = low.replace(/(?:price|rate|coins?)\s*[:=]?\s*\d+|\d+\s*coins?/g, " ");
        const idx = {}; let m2;
        const rx = /\bframes?\s*(?:no\.?|number|nambar|#)?\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:number|no\.?|nambar|wala|vala)\s*(?:frame)?|\((\d{1,2})\)/g;
        while ((m2 = rx.exec(body))) { const v = parseInt(m2[1] || m2[2] || m2[3], 10); if (v) idx[v] = 1; }
        Object.keys(ORD).forEach((w) => { if (new RegExp("\\b" + w + "\\b").test(body)) idx[ORD[w]] = 1; });
        // "frame 1, 2 aur 3" jaisi list
        if (/\bframes?\b/.test(body)) (body.match(/\b\d{1,2}\b/g) || []).forEach((x) => { const v = parseInt(x, 10); if (v >= 1 && v <= files.length) idx[v] = 1; });
        Object.keys(idx).map(Number).sort((a, b) => a - b).forEach((v) => { const f = files.find((x) => x.n === v); if (f) pick(f, Object.keys(idx).length === 1 ? userName : ""); });
        if (Object.keys(idx).length && !picks.length) notes.push("Itne number ka frame nahi mila (frames/ me " + files.length + " hi hain) 🙈");
      }
    }
    // 4) https link
    if (c.ent.url) pick({ url: c.ent.url, label: userName || "New Frame", size: 0, added: !!D(c.env, "inStore", c.ent.url) }, userName || "New Frame");

    const fresh = picks.filter((x) => !x.added), already = picks.filter((x) => x.added);
    if (already.length) notes.push("Ye pehle se store me hain: " + already.map((x) => x.name).join(", ") + " ✅");
    if (!fresh.length) {
      if (notes.length) return { bubbles: notes };
      return files.length ? H.frame_files(c) : { bubbles: ["Store me frame daalne ke liye: animated .webp 📎 attach karo, ya ‘store pe frames/naam.webp add karo naam X price 150’, ya https link do 🖼️"] };
    }
    const lines = fresh.map((x) => "• " + x.name + " — " + fmtN(x.price) + " 🪙" + (x.size > 800000 ? " ⚠️ " + kb(x.size) + " (bhaari, slow load ho sakta hai)" : ""));
    const ask = (fresh.length === 1 ? "Store me “" + fresh[0].name + "” animated frame " + fmtN(fresh[0].price) + " 🪙 par add karun?" : "Store me ye " + fresh.length + " animated frames add karun?\n" + lines.join("\n")) + " (sabko dikhega)";
    const res = confirmAsk(c, fresh.length === 1 ? "addStoreFrame" : "addStoreFrames", fresh.length === 1 ? [{ url: fresh[0].url, name: fresh[0].name, price: fresh[0].price }] : [fresh.map((x) => ({ url: x.url, name: x.name, price: x.price }))], ask,
      fresh.length === 1 ? "“" + fresh[0].name + "” store me add ho gayi 🛍️ (galti ho to bolo: ‘last frame store se hata do’)" : fresh.length + " frames store me add ho gaye 🛍️ (galti ho to ‘last frame store se hata do’)");
    if (notes.length) res.bubbles = notes.concat(res.bubbles);
    return res;
  };

  /* --------------------- learning handlers + help -------------------- */
  H.list_taught = (c) => {
    const S = c.S, rows = [];
    S.taught.slice(-8).forEach((t) => rows.push("Q: " + t.q + " → " + t.a.slice(0, 40)));
    S.alias.slice(-4).forEach((a) => rows.push("alias: " + a.from + " = " + a.to));
    S.macros.slice(-4).forEach((m) => rows.push("macro: " + m.name + " = " + m.steps.join(" ; ")));
    S.facts.slice(-6).forEach((f) => rows.push("yaad: " + f.text.slice(0, 50)));
    return rows.length ? { bubbles: ["Ab tak ye sikha hai 🧠 (" + (S.taught.length + S.alias.length + S.macros.length + S.facts.length) + " cheezein)"], cards: [{ type: "list", title: "🧠 Seekha hua", rows }] } : { bubbles: ["Abhi kuch nahi sikhaya 🥺 'seekh: sawal = jawab' likho!"] };
  };
  H.unknown_list = (c) => c.S.unknown.length ? { bubbles: [c.S.unknown.length + " sawal samajh nahi aaye the 🤔 inka jawab sikha do: 'seekh: sawal = jawab'"], cards: [{ type: "list", title: "❓ Unknown", rows: c.S.unknown.slice(-8).map((u) => u.q) }] } : { bubbles: ["Koi unknown sawal nahi 🎉"] };
  H.forget = (c) => forgetWhat(c, c.raw.replace(/^\s*(bhool\s+ja\w*|bhul\s+ja\w*|forget)\s*[:\-]?\s*/i, ""));
  function forgetWhat(c, what) {
    const S = c.S; const t = tokOnly(what); let n = 0;
    if (!t.length) return { bubbles: ["Kya bhoolun? 'bhool ja: sawal' likho 🙂"] };
    const keepNot = (arr, f) => arr.filter((x) => { const hit = simTokens(t, f(x)) >= 0.7; if (hit) n++; return !hit; });
    S.taught = keepNot(S.taught, (x) => x.qt || tokOnly(x.q)); S.alias = keepNot(S.alias, (x) => tokOnly(x.from));
    S.macros = keepNot(S.macros, (x) => tokOnly(x.name));
    S.facts = S.facts.filter((f) => { const ft = tokOnly(f.text); const hit = simTokens(t, ft) >= 0.6 || (t.length >= 2 && t.every((w) => ft.some((x) => fuzzyMatch(w, x) >= 0.85))); if (hit) n++; return !hit; });
    ["taught", "alias", "macros", "facts"].forEach((k) => persist(S, c.env, k));
    return { bubbles: [n ? "Bhool gayi ✅ (" + n + " cheez hata di)" : "Aisa kuch yaad hi nahi tha 🤷"] };
  }
  H.wrong = (c) => {
    const S = c.S;
    if (!S.lastQ) return { bubbles: ["Kya galat tha? Pehle kuch puchho 🙂"] };
    S.pending = { kind: "fix", q: S.lastQ };
    return { bubbles: ["Sorry " + S.cfg.callMe + " 🥺 sahi jawab kya hoga? Likh do, main yaad rakh lungi (ya 'rehne do')."] };
  };
  H.help = (c) => ({ bubbles: ["Main ye sab kar sakti hoon " + c.S.cfg.callMe + " 💖"], cards: [{ type: "list", title: "✨ Mini kya kar sakti hai", rows: [
    "🏆 'top 5', 'meri rank', 'kaun online hai', 'X ki profile'", "🤖 'bots online', 'Aarohi kya kar rahi hai', 'kis bot ka mood kharab'",
    "🎁 'aaj kitne gift mile', 'gift wallet', 'reward cap'", "📊 'daily report', 'app theek hai?', 'errors dikhao'",
    "📝 'yaad dilao: ...', 'notes dikhao', '10 min baad yaad dilana', '25*4+10'",
    "🎛️ 'Aarohi chup kar 30 min', 'sab bots on', 'reward cap 10 kar', 'Diwali wish'",
    "📷 photo attach karke: 'sab bots ka dp laga do' / 'ladki bots ko'", "🎤 Mic dabao aur bolo (Hindi/Hinglish). Mic ko lamba dabao = Voice mode: Mini bolke jawab degi aur khud sunegi",
    "🧠 Main khud yaad rakhti hoon: ‘mujhe ludo pasand hai’, ‘mera naam X hai’, ‘kal exam hai’ (baad me poochungi). ‘mere baare me kya jaanti ho’, ‘auto yaad band karo’",
    "🎮 'mini chal game khelte hain', 'mere saath ludo khelo', 'challenge' (Mini card bhejegi, Join dabao), baad me 'main jeet gaya' / 'haar gaya', 'rematch', 'score kya hai'",
    "🧭 'ludo kholo', 'jackaroo kholo', 'party room banao', 'mera party room kholo', 'game room banao', 'store kholo', 'ranking kholo', 'tasks kholo'",
    "🖼️ 'Vikram ko crown frame laga do', 'frames dikhao' (app ki animated files), 'frame 2 store pe add karo naam Royal price 150', 'sab frames store pe add karo', animated .webp 📎 attach karke 'store pe add karo', 'last frame store se hata do'",
    "🧠 Sikhao: 'seekh: sawal = jawab', 'alias: bhai = top 5', 'macro: subah = report ; top 5 ; bots online', 'yaad rakh: mera fav game ludo hai', 'sahi: ...'",
    "📱 Phone power (sirf Jarvis APK me): 'youtube par arijit ke gaane chalao', 'screen band karo', 'peeche jao', 'home jao', 'neeche scroll karo', 'whatsapp kholo', 'torch jala do', 'volume badha do', 'next gaana', 'pause'",
    "💬 Aur baatein bhi: joke, shayari, riddle, flirt (halka 😜), 'serious baat karo'"] }] });

  /* ----------------------------- REPLY ------------------------------- */
  const EXAMPLES = { about_me: "mere baare me kya jaanti ho", play_with_mini: "mini mere saath ludo khelo", game_result: "main jeet gaya", open_game: "ludo kholo", open_party: "party room banao", open_tab: "store kholo", frame_files: "frames dikhao", store_frame: "frame 2 store pe add karo", top_rank: "top 5 kaun", my_rank: "meri rank kya hai", top_coins: "sabse zyada coins kiske paas", top_gifter: "kaun sabse zyada gift deta hai",
    top_charm: "sabse zyada charm kiske paas", who_online: "kaun online hai", new_players: "naye players kaun", player_info: "Aarohi ki profile dikhao",
    bots_online: "kaun se bots online hain", bots_count: "kitne bots hain", bot_status: "Aarohi abhi kya kar rahi hai", bot_talkative: "kaun sabse zyada bolta hai",
    bot_mood: "kis bot ka mood kharab hai", bot_beat_me: "kis bot ne mujhe sabse zyada haraya", bot_bff: "kaun mera BFF hai", gifts_today: "aaj kitne gift mile",
    gifts_from_bots: "kis bot ne gift diya", priciest_gift: "sabse mehnga gift kaunsa hai", gift_wallet: "mera gift wallet dikhao", reward_cap: "reward cap kitna bacha",
    unread: "unread kitne hain", world_recent: "world chat mein kya chal raha hai", popular_game: "kaun sa game sabse zyada khela ja raha hai", party_rooms: "party rooms kitne khule hain",
    app_health: "app theek hai?", errors: "koi error aaya?", daily_report: "daily report do", notes_show: "notes dikhao", date_time: "aaj ki date kya hai", idea: "naya feature idea do",
    joke: "joke sunao", help: "help",
    phone_youtube: "youtube par arijit singh ke gaane chalao", phone_screen_off: "screen band kar do", phone_back: "peeche jao", phone_home: "home jao", phone_recents: "recent apps dikhao", phone_scroll: "neeche scroll karo",
    phone_open_app: "whatsapp kholo", phone_torch: "torch jala do", phone_volume: "volume badha do", phone_media: "next gaana", phone_setup: "accessibility chalu karo" };
  const TASK_GROUPS = { data: 1, bots: 1, gift: 1, chat: 1, game: 1, health: 1, util: 1, phone: 1 };
  const EXPLICIT = /\b(sex|sexy\s+pic|nude|nangi|boobs|porn|xxx|chut|lund|gaand)\b/;
  const CRISIS = /(mar\s+jana\s+chahta|marna\s+chahta|jeena\s+nahi|jina\s+nahi|suicide|khud\s+ko\s+(khatam|nuksan|hurt|maar)|jaan\s+de\s+du|zindagi\s+khatam|kill\s+myself|end\s+my\s+life|apni\s+jaan\s+le|sab\s+khatam\s+kar)/;
  const isYes = (n) => /^(haan|han|ha|yes|y|ok|okay|kar|kar\s+do|pakka|done|ji|ji\s+haan|haan\s+kar|haan\s+kar\s+do|theek\s+hai|bilkul)$/.test(n);
  const isNo = (n) => /^(nahi|no|n|cancel|rehne\s+do|rehne|ruko|ruk|mat\s+kar|nahi\s+chahiye)$/.test(n);

  function execPending(c, p) {
    c.S.pending = null;
    if (p.name === "setManyDp") { let k = 0; p.args[0].forEach((pr) => { if (act(c, "setBotLook", pr[0], { avatar: pr[1] }) !== undefined || hasAct(c, "setBotLook")) k++; }); logAction(c.S, c.env, "setManyDp", k + " bots DP"); return { bubbles: [say(c.S, "ok") + " " + k + " bots ka DP laga diya 📷"] }; }
    if (p.name === "setManyLook") { p.args[0].forEach((u) => act(c, "setBotLook", u, p.args[1])); logAction(c.S, c.env, "setManyLook", p.desc); return { bubbles: [say(c.S, "ok") + " " + p.args[0].length + " bots update ✨"] }; }
    if (p.name === "resetLook") { p.args[0].forEach((u) => act(c, "resetLook", u)); logAction(c.S, c.env, "resetLook", p.desc); return { bubbles: [say(c.S, "ok") + " Original look wapas 🔄"] }; }
    if (p.name === "clearHistory") { const r = runAct(c, "clearHistory", [], "History saaf 🧹"); return r; }
    return runAct(c, p.name, p.args, p.done || (p.desc.split("\n")[0].replace(/\?$/, "") + " ✅"));
  }

  function reply(text, S, env, opts) {
    env = env || {}; env.store = env.store || memStore(); opts = opts || {};
    const out = { bubbles: [], cards: [], actions: [], intents: [], suggestions: [] };
    const now = nowOf(env).getTime();
    try { run(String(text == null ? "" : text).trim(), 0, out, S, env, opts); if (out.intents.indexOf("chat") < 0) S.chatTag = ""; }
    catch (e) { out.bubbles.push("Oops 🙈 mujhse kuch gadbad ho gayi: " + String(e && e.message || e).slice(0, 60)); out.error = String(e && e.stack || e); }
    if (!out.bubbles.length && !out.cards.length) out.bubbles.push(say(S, "nothing"));
    try { autoLearn(String(text == null ? "" : text), S, env, out); } catch (e) {}
    S.lastUserTs = now;
    S.hist.push({ text: String(text || ""), intents: out.intents.slice(), ts: now }); if (S.hist.length > 12) S.hist.shift();
    return out;
  }
  function merge(out, r) {
    if (!r) return;
    (r.bubbles || []).forEach((b) => out.bubbles.push(b)); (r.cards || []).forEach((x) => out.cards.push(x)); (r.actions || []).forEach((x) => out.actions.push(x));
    if (r.localFrame) out.localFrame = r.localFrame;
  }

  function run(raw, depth, out, S, env, opts) {
    const n0 = normalize(raw);
    const base = { S, env, raw, n: n0, ent: {}, opts };
    if (!raw && !(opts.images && opts.images.length)) { out.bubbles.push(say(S, "nothing")); return; }
    if (!raw && D(env, "imgInfo", opts.images[0]) && D(env, "imgInfo", opts.images[0]).animated) { out.bubbles.push("🎞️ Animated frame mil gayi " + S.cfg.callMe + "! Bolo: ‘store pe add karo naam Royal price 150’ (sabke store me) ya ‘Aarohi ko ye frame laga do’ 💖"); out.intents.push("images_only"); return; }
    if (!raw) { out.bubbles.push("📷 " + opts.images.length + " photo mil gayi " + S.cfg.callMe + "! Ab bolo — jaise 'sab bots ka dp laga do', 'Aarohi ko ye photo laga do' ya 'store pe naya frame' 💖"); out.intents.push("images_only"); return; }
    if (CRISIS.test(raw.toLowerCase())) { out.bubbles.push(say(S, "crisis")); out.intents.push("crisis"); S.careUntil = nowOf(env).getTime() + 30 * 60000; return; }

    /* --- pending (haan/nahi, extra text, correction) --- */
    const p = S.pending;
    if (p) {
      if (p.kind === "act") {
        if (isYes(n0)) { merge(out, execPending(base, p)); out.intents.push("confirm_yes"); return; }
        if (isNo(n0)) { S.pending = null; out.bubbles.push(say(S, "cancelled")); out.intents.push("confirm_no"); return; }
        S.pending = null; // kuch aur bola -> pending chhod do
      } else if (p.kind === "idea") {
        if (isYes(n0)) { S.pending = null; const id = S.notes.reduce((m, x) => Math.max(m, x.id), 0) + 1; S.notes.push({ id, text: "Banana hai: " + p.idea, done: false, ts: nowOf(env).getTime() }); persist(S, env, "notes"); out.bubbles.push("Note #" + id + " kar liya ✅ MASTER_PROMPT ke saath bolna: ‘" + p.idea.slice(0, 40) + "’ banao 💪"); out.intents.push("confirm_yes"); return; }
        if (isNo(n0)) { S.pending = null; out.bubbles.push("Okay, doosra idea? bolo 'naya idea' 😄"); out.intents.push("confirm_no"); return; }
        S.pending = null;
      } else if (p.kind === "say_text") {
        S.pending = null;
        if (isNo(n0)) { out.bubbles.push(say(S, "cancelled")); return; }
        const r = runAct(base, p.where === "dm" ? "dm" : "postWorld", [p.uid, raw], first(p.name) + (p.where === "dm" ? " ko DM bhej diya 💬" : " se World Chat mein bulwa diya 🌍"));
        merge(out, r); out.intents.push(p.where === "dm" ? "dm_bot" : "world_say"); return;
      } else if (p.kind === "fix") {
        S.pending = null;
        if (isNo(n0) || /rehne\s+do/.test(raw.toLowerCase())) { out.bubbles.push(say(S, "cancelled")); return; }
        teachQA(S, env, p.q, raw.replace(/^\s*sahi\s*[:\-]\s*/i, ""));
        out.bubbles.push("Samajh gayi ✅ ab se ‘" + p.q.slice(0, 40) + "’ pe ye bolungi. Thanks " + S.cfg.callMe + " 💖"); out.intents.push("learn_fix"); return;
      }
    }
    if (S.riddle) {
      const r = S.riddle;
      if (n0 && n0.indexOf(r.a) >= 0) { S.riddle = null; out.bubbles.push("Wah! Sahi jawab 🎉 " + r.a + "!"); out.intents.push("riddle_ans"); return; }
      if (/pata\s+nahi|nahi\s+pata|give\s+up|batao|bata\s+do|hint/.test(n0 + " " + raw.toLowerCase()) && n0.split(" ").length <= 4) { S.riddle = null; out.bubbles.push("Jawab tha: " + r.a + " 😄"); out.intents.push("riddle_ans"); return; }
      if (n0.split(" ").length <= 2 && !classify(raw, S, env).top) { out.bubbles.push("Nahi 😜 ek aur try karo, ya 'pata nahi' bolo"); return; }
      S.riddle = null;
    }
    if (isYes(n0) || isNo(n0)) { if (/^(haan|han|ha|yes|ji|nahi|no)$/.test(n0) && !S.chatTag) { out.bubbles.push(say(S, "confirm_yes_none")); out.intents.push("yes_no_none"); return; } }

    /* --- sikhana (training) --- */
    const L = parseLearn(raw);
    if (L) {
      if (L.type === "qa") { teachQA(S, env, L.q, L.a); out.bubbles.push("Seekh liya ✅ ‘" + L.q.slice(0, 40) + "’ → ‘" + L.a.slice(0, 40) + "’ 🧠"); out.intents.push("teach_qa"); return; }
      if (L.type === "fact") { S.facts.push({ text: L.text.slice(0, 200), ts: nowOf(env).getTime() }); if (S.facts.length > 200) S.facts.shift(); persist(S, env, "facts"); out.bubbles.push("Yaad rakh liya ✅ " + L.text.slice(0, 60) + " 🧠"); out.intents.push("teach_fact"); return; }
      if (L.type === "alias") { S.alias = S.alias.filter((a) => simTokens(tokOnly(a.from), tokOnly(L.from)) < 0.9); S.alias.push({ from: L.from, to: L.to }); persist(S, env, "alias"); out.bubbles.push("Done ✅ ab ‘" + L.from + "’ bologe to main ‘" + L.to + "’ samjhungi 🧠"); out.intents.push("teach_alias"); return; }
      if (L.type === "macro") { S.macros = S.macros.filter((m) => simTokens(tokOnly(m.name), tokOnly(L.name)) < 0.9); S.macros.push({ name: L.name, steps: L.steps }); persist(S, env, "macros"); out.bubbles.push("Macro ready ✅ ‘" + L.name + "’ bologe to " + L.steps.length + " kaam ek saath karungi 🧠"); out.intents.push("teach_macro"); return; }
      if (L.type === "forget") { merge(out, forgetWhat(base, L.what)); out.intents.push("forget"); return; }
      if (L.type === "fix") { if (!S.lastQ) { out.bubbles.push("Pehle kuch puchho phir sahi jawab do 🙂"); return; } teachQA(S, env, S.lastQ, L.a); out.bubbles.push("Samajh gayi ✅ ab se ‘" + S.lastQ.slice(0, 40) + "’ pe ye bolungi 🧠"); out.intents.push("learn_fix"); return; }
    }
    /* --- alias / macro --- */
    if (depth < 2) {
      const mac = findMacro(S, raw);
      if (mac) { out.intents.push("macro"); mac.steps.forEach((st) => run(st, depth + 1, out, S, env, opts)); return; }
      const al = expandAlias(S, raw);
      if (al) { run(al, depth + 1, out, S, env, opts); return; }
    }
    /* --- follow-ups: aur / next / pichla --- */
    if (/^(aur|aur\s+dikha|next|aage|more|baaki|baki|aur\s+bata|aur\s+kuch)$/.test(n0) && S.last.intent && H[S.last.intent]) {
      const c = { S, env, raw: S.last.raw || "", n: normalize(S.last.raw || ""), ent: S.last.ent || {}, opts, more: true };
      merge(out, H[S.last.intent](c)); out.intents.push(S.last.intent); return;
    }
    if (/^(pichla\s+wala|pichla|wahi\s+phir|phir\s+se|dobara)$/.test(n0) && S.last.intent && H[S.last.intent]) {
      const c = { S, env, raw: S.last.raw || "", n: normalize(S.last.raw || ""), ent: S.last.ent || {}, opts };
      merge(out, H[S.last.intent](c)); out.intents.push(S.last.intent); return;
    }
    /* --- user ne jo sikhaya (Q&A) --- */
    const bt = bestTaught(S, raw);
    if (bt.entry && bt.score >= 0.8) { bt.entry.hits = (bt.entry.hits || 0) + 1; persist(S, env, "taught"); out.bubbles.push(bt.entry.a); out.intents.push("taught"); S.lastQ = raw; return; }
    if (EXPLICIT.test(raw.toLowerCase())) { out.bubbles.push(say(S, "softrefuse")); out.intents.push("softrefuse"); return; }

    /* --- multi-intent --- */
    const whole = classify(raw, S, env);
    const ch = chatReply(raw, whole, S, env);
    if (ch) { ch.bubbles.forEach((b) => out.bubbles.push(b)); out.intents.push("chat"); S.lastQ = raw; S.lastA = ch.bubbles[ch.bubbles.length - 1] || ""; return; }
    if (depth < 2 && !whole.ent.quoted && whole.topScore < 12) {
      const segs = raw.split(/\s+(?:aur|and|phir|fir|then)\s+|\s*;\s*|\s+\+\s+/i).map((x) => x.trim()).filter(Boolean);
      if (segs.length >= 2 && segs.length <= 3 && segs.every((s) => s.split(/\s+/).length >= 2)) {
        const cls = segs.map((s) => classify(s, S, env));
        if (cls.every((x) => x.top && H[x.top]) && new Set(cls.map((x) => x.top)).size >= 2 && !cls.every((x) => x.ranked[0].group === "flirt")) {
          cls.forEach((x, i) => { run(segs[i], depth + 1, out, S, env, opts); });
          return;
        }
      }
    }
    handleOne(whole, raw, out, S, env, opts, base);
  }

  function handleOne(cl, raw, out, S, env, opts, base) {
    const ranked = cl.ranked.filter((r) => H[r.id]);
    const top = ranked[0];
    const c = Object.assign({}, base, { n: cl.n, ent: cl.ent, cl, raw, opts });
    // images ke saath DP/frame ka matlab
    if ((!top || top.score < 6) && opts.images && opts.images.length && /\b(dp|photo|photos|pic|pics|image|laga|lagao)\b/.test(cl.n + " ")) { merge(out, H.set_dp(c)); out.intents.push("set_dp"); return; }
    if (!top) {
      const fact = /\b(kya|kaun|kab|kitna|kaunsa|konsa|batao|bata)\b|\?/.test(cl.n + raw) ? bestFact(S, raw) : null;
      if (fact) { out.bubbles.push("Aapne bataya tha: " + fact.text + " 🧠"); out.intents.push("fact"); S.lastQ = raw; return; }
      return unknown(raw, cl, out, S, env);
    }
    if (top.score < 4 && !["greet", "ack", "thanks", "bye"].includes(top.id)) {
      const fact = bestFact(S, raw); if (fact) { out.bubbles.push("Aapne bataya tha: " + fact.text + " 🧠"); out.intents.push("fact"); return; }
    }
    // clarify
    const sec = ranked[1];
    if (sec && top.score < 8 && sec.score >= top.score * 0.85 && sec.group !== top.group && TASK_GROUPS[top.group] && TASK_GROUPS[sec.group]) {
      out.bubbles.push("Aap " + (EXAMPLES[top.id] || top.id) + " puch rahe ho, ya " + (EXAMPLES[sec.id] || sec.id) + "? 🤔"); out.intents.push("clarify"); return;
    }
    // flirt + kaam: pehle kaam
    let flirtKind = null;
    if (TASK_GROUPS[top.group]) { const f = ranked.find((r) => r.group === "flirt" && FK[r.id]); if (f) flirtKind = FK[f.id]; }
    let run1 = top;
    if (top.group === "flirt" && FK[top.id]) { const t = ranked.find((r) => TASK_GROUPS[r.group]); if (t) { flirtKind = FK[top.id]; run1 = t; } }
    c.ent = cl.ent;
    const res = H[run1.id](c);
    merge(out, res); out.intents.push(run1.id);
    if (flirtKind && S.cfg.flirtOn && S.mode !== "serious" && S.cfg.intensity !== "low" && nowOf(env).getTime() >= S.careUntil) {
      out.bubbles.push(flirtLine(S, env, flirtKind)); out.intents.push("flirt_tail");
    }
    S.last.intent = run1.id; S.last.raw = raw; S.last.ent = cl.ent; if (cl.ent.subj) S.last.subj = cl.ent.subj;
    if (run1.group !== "learn" && run1.id !== "wrong") S.lastQ = raw;
    S.lastA = out.bubbles[out.bubbles.length - 1] || "";
  }

  function unknown(raw, cl, out, S, env) {
    addUnknown(S, env, raw);
    const sug = cl.ranked.filter((r) => EXAMPLES[r.id]).slice(0, 3).map((r) => EXAMPLES[r.id]);
    const t = bestTaught(S, raw);
    out.suggestions = sug;
    const fb = chatFallback(raw, cl.n);
    S.unkN = (S.unkN || 0) + 1;
    if (fb && !sug.length) {
      out.bubbles.push(LN.fill(LN.pick(fb, "FB"), ctxOf(S)));
      if (S.unkN % 3 === 1) out.bubbles.push(LN.get("unknown_teach", Object.assign({ q: raw.slice(0, 30) }, ctxOf(S))));
    } else {
      out.bubbles.push(say(S, "unknown_intro") + (sug.length ? "\n" + sug.map((x) => "• " + x).join("\n") : "") + (t.entry && t.score >= 0.5 ? "\n(ya shayad ye: ‘" + t.entry.q + "’)" : ""));
      out.bubbles.push(LN.get("unknown_teach", Object.assign({ q: raw.slice(0, 30) }, ctxOf(S))));
    }
    out.intents.push("unknown");
  }

  /* ----------------------------- EXPORTS ----------------------------- */
  const API = { followups, memExtract, chatFind, chatLoad, normalize, fuzzyMatch, fold, dist, classify, extractEntities, reply, createSession, calc, tokenize, moodNow, EXAMPLES, INTENT_IDS: INTENTS.map((i) => i.id), KEYS, IDEAS, WISHES, MONTHS };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.AssistantBrain = API;
})(typeof window !== "undefined" ? window : globalThis);
