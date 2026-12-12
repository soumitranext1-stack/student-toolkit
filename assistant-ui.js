/* =====================================================================
   assistant-ui.js  —  Mini (developer-only assistant) ka chat UI
   • Sirf isDevSession() true ho tab render hota hai; warna window.Assistant undefined
   • Offline: koi network call nahi, Firestore mein kuch nahi (history sirf localStorage)
   ===================================================================== */
"use strict";
/* ---- mic module (assistant-voice.js ka andar-wala copy, taaki alag file ki zarurat na pade) ---- */
(function (root) {
  /* ---------- Devanagari -> Roman Hinglish (halka, rule-based) ---------- */
  const CONS = { "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h",
    "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "r", "ढ़": "rh", "फ़": "f", "य़": "y", "ळ": "l" };
  const NUKTA = { "क": "q", "ख": "kh", "ग": "g", "ज": "z", "ड": "r", "ढ": "rh", "फ": "f", "य": "y" };
  const VOW = { "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o", "ऍ": "e" };
  const MATRA = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e" };
  const DIGITS = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };
  const VIRAMA = "्", NUKTA_MARK = "़";
  const isDeva = (ch) => ch >= "\u0900" && ch <= "\u097F";

  function convertWord(w) {
    let out = "";
    const chars = Array.from(w);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i], nx = chars[i + 1];
      if (DIGITS[ch]) { out += DIGITS[ch]; continue; }
      if (VOW[ch]) { out += VOW[ch]; continue; }
      if (ch === "ं" || ch === "ँ") { out += "n"; continue; }
      if (ch === "ः") { out += "h"; continue; }
      if (ch === "।" || ch === "॥") { out += "."; continue; }
      if (ch === "\u200c" || ch === "\u200d" || ch === NUKTA_MARK) continue;
      if (CONS[ch]) {
        let r = CONS[ch], j = i + 1;
        if (chars[j] === NUKTA_MARK) { if (NUKTA[ch]) r = NUKTA[ch]; j++; }
        const next = chars[j];
        if (next === VIRAMA) { out += r; i = j; continue; }                  // halant: koi vowel nahi (jaise 'kya' ka k)
        if (next && MATRA[next]) { out += r + MATRA[next]; i = j; continue; }  // matra vowel deta hai
        // koi matra nahi: inherent 'a', par shabd ke ant me nahi (kar, tum, thik)
        const rest = chars.slice(j).filter((c) => c !== "\u200c" && c !== "\u200d");
        const atEnd = rest.length === 0 || rest.every((c) => c === "ं" || c === "ँ" || c === "ः" || c === "।");
        // beech ka 'a' girana: agla akshar matra wala ho aur pichhle akshar me vowel ho (tumse, karni, rahta)
        let k = j + 1; if (chars[k] === NUKTA_MARK) k++;
        const nextHasMatra = !!(CONS[chars[j]] && MATRA[chars[k]]);
        const prevVowel = /[aeiou]$/.test(out);
        const dropMid = !atEnd && out.length > 0 && prevVowel && nextHasMatra;
        out += r + (atEnd || dropMid ? "" : "a");
        i = j - 1;
        continue;
      }
      if (MATRA[ch]) { out += MATRA[ch]; continue; }
      out += ch;
    }
    return out;
  }
  function devaToRoman(text) {
    const s = String(text == null ? "" : text);
    if (!Array.from(s).some(isDeva)) return s;
    return s.replace(/[\u0900-\u097F\u200c\u200d]+/g, (w) => convertWord(w)).replace(/\s+/g, " ").trim();
  }

  /* ---------- SpeechRecognition wrapper ---------- */
  const SR = () => root.SpeechRecognition || root.webkitSpeechRecognition || null;
  // Jarvis APK (Android WebView) me browser wala mic nahi chalta, isliye native speech use hota hai
  const nativeMic = () => !!(root.JarvisPhone && root.JarvisPhone.isNative && root.JarvisPhone.isNative());
  const supported = () => !!SR() || nativeMic();

  // opts: { lang, onInterim(text), onFinal(text), onEnd({text, error}) }
  function listen(opts) {
    if (nativeMic()) {
      const o = opts || {}, lang = o.lang || "hi-IN"; let done = false;
      root.JarvisPhone.listen(lang).then((t) => {
        if (done) return; done = true;
        const text = /^hi/i.test(lang) ? devaToRoman(t) : String(t || "").trim();
        if (text && o.onFinal) o.onFinal(text);
        if (o.onEnd) o.onEnd({ text, error: text ? "" : "no-speech" });
      }).catch(() => { if (done) return; done = true; if (o.onEnd) o.onEnd({ text: "", error: "start-failed" }); });
      return { stop() {}, abort() { done = true; } };
    }
    const Rec = SR(); if (!Rec) { if (opts.onEnd) opts.onEnd({ text: "", error: "unsupported" }); return { stop() {} }; }
    const o = opts || {}, lang = o.lang || "hi-IN", rec = new Rec();
    rec.lang = lang; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    let finalText = "", lastText = "", err = "", ended = false, stopped = false;
    const fix = (t) => (/^hi/i.test(lang) ? devaToRoman(t) : String(t || "").trim());
    const finish = () => {
      if (ended) return; ended = true;
      const text = fix(finalText || lastText);
      if (o.onEnd) o.onEnd({ text, error: err && !text ? err : (stopped && !text ? "stopped" : "") });
    };
    rec.onresult = (ev) => {
      let fin = "", tmp = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i], t = (r[0] && r[0].transcript) || ""; if (r.isFinal) fin += t; else tmp += t; }
      if (fin) { finalText += (finalText ? " " : "") + fin; lastText = finalText; if (o.onFinal) o.onFinal(fix(finalText)); }
      else if (tmp) { lastText = (finalText ? finalText + " " : "") + tmp; if (o.onInterim) o.onInterim(fix(lastText)); }
    };
    rec.onerror = (ev) => { err = (ev && ev.error) || "error"; };
    rec.onend = finish;
    try { rec.start(); } catch (e) { err = "start-failed"; finish(); }
    return { stop() { stopped = true; try { rec.stop(); } catch (e) {} }, abort() { stopped = true; try { rec.abort(); } catch (e) {} } };
  }

  const ERR_TEXT = {
    "not-allowed": "Mic ki permission do (browser/site settings me Microphone allow karo) 🎤",
    "service-not-allowed": "Mic ki permission do (browser/site settings me Microphone allow karo) 🎤",
    "network": "Mic ke liye internet chahiye 📶",
    "no-speech": "Kuch suna nahi, dobara bolo 🎤",
    "audio-capture": "Mic nahi mila, check karo 🎤",
    "unsupported": "Is browser me mic support nahi (Android Chrome use karo) 🎤",
    "start-failed": "Mic shuru nahi ho paya, ek baar phir tap karo 🎤"
  };

  const API = { devaToRoman, listen, supported, ERR_TEXT };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else root.MiniVoice = API;
})(typeof window !== "undefined" ? window : globalThis);

(function () {
  const HKEY = "sg_asst_hist", UKEY = "sg_asst_ui2", RKEY = "sg_asst_lastreport";
  let pushed = false, S = null, env = null, started = false, busy = false, pendingImgs = [], el = {};
  const $q = (s, r) => (r || document).querySelector(s);
  const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const isDev = () => { try { return typeof isDevSession === "function" && !!isDevSession(); } catch (e) { return false; } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const today = () => new Date().toISOString().slice(0, 10);

  /* cartoon avatar (SVG, kisi asli insaan ki photo nahi) */
  const AVATAR0 = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8ad8"/><stop offset="1" stop-color="#8f6bff"/></linearGradient></defs>' +
    '<circle cx="48" cy="48" r="48" fill="url(#g)"/><path d="M20 58c-4-30 14-42 28-42s32 12 28 42c-6-14-14-20-28-20S26 44 20 58z" fill="#3a2350"/>' +
    '<circle cx="48" cy="52" r="24" fill="#ffd9c2"/><path d="M26 48c8-4 16-12 22-18 6 8 14 14 22 18-2-14-12-24-22-24S28 34 26 48z" fill="#3a2350"/>' +
    '<ellipse cx="39" cy="54" rx="3.2" ry="4.2" fill="#2b1a3a"/><ellipse cx="57" cy="54" rx="3.2" ry="4.2" fill="#2b1a3a"/><circle cx="40" cy="52.6" r="1.1" fill="#fff"/><circle cx="58" cy="52.6" r="1.1" fill="#fff"/>' +
    '<ellipse cx="33" cy="63" rx="4.5" ry="2.8" fill="#ff9db8" opacity=".7"/><ellipse cx="63" cy="63" rx="4.5" ry="2.8" fill="#ff9db8" opacity=".7"/><path d="M42 66q6 6 12 0" stroke="#c4476b" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M62 22l10-6 2 12zM62 22l-4-10 12 2z" fill="#ff4f9a"/><circle cx="62" cy="22" r="3.4" fill="#ffd1e6"/></svg>');

  let AVATAR = AVATAR0;
  const AKEY = "sg_asst_avatar";
  const mkCss = () => `
  #miniFab{position:fixed;padding:0;right:14px;bottom:84px;z-index:9990;width:46px;height:46px;border-radius:50%;border:2px solid #fff;background:#8f6bff url("${AVATAR}") center/cover;box-shadow:0 4px 14px rgba(143,107,255,.55);cursor:pointer;padding:0}
  #miniFab .dot{position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-radius:50%;background:#ff3d71;border:2px solid #fff;display:none}
  #miniFab.has .dot{display:block}
  #miniRow{display:flex;align-items:center;gap:10px;padding:10px 12px;margin:6px 8px;border-radius:14px;cursor:pointer;background:linear-gradient(135deg,rgba(255,138,216,.22),rgba(143,107,255,.22));border:1px solid rgba(255,138,216,.45)}
  #miniRow img{width:44px!important;height:44px!important;max-width:44px;flex:none;border-radius:50%;object-fit:cover}#miniRow>div{min-width:0;flex:1}
  #miniRow b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#miniRow small{opacity:.75;font-size:12px}
  #miniRow .dot{margin-left:auto;width:10px;height:10px;border-radius:50%;background:#ff3d71;display:none}#miniRow.has .dot{display:block}
  #miniApp{--mbg:#fff7fc;--mfg:#2b1a3a;--mcard:#fff;--mme:#8f6bff;--mmefg:#fff;--mher:#ffe4f3;--mline:rgba(143,107,255,.25);position:fixed;inset:0;z-index:99990;display:none;flex-direction:column;background:var(--mbg);color:var(--mfg);font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;height:100vh;height:100dvh}
  #miniApp.show{display:flex}
  @media (prefers-color-scheme:dark){#miniApp{--mbg:#150f22;--mfg:#f4eaff;--mcard:#241a38;--mher:#2e2147;--mline:rgba(255,138,216,.25)}}
  #miniApp .hd{display:flex;align-items:center;gap:10px;padding:10px 12px;background:linear-gradient(135deg,#ff6fc8,#8f6bff);color:#fff;padding-top:max(10px,env(safe-area-inset-top))}
  #miniApp .hd img{width:38px!important;height:38px!important;flex:none;object-fit:cover;border-radius:50%;border:2px solid #fff}
  #miniApp .hd .t{flex:1;min-width:0}#miniApp .hd .t b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#miniApp .hd .t small{opacity:.9;font-size:12px}
  #miniApp .hd button{background:rgba(255,255,255,.2);border:0;color:#fff;width:34px;height:34px;border-radius:50%;font-size:16px;cursor:pointer}
  #miniMsgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch}
  .mini-b{max-width:86%;padding:8px 12px;border-radius:16px;white-space:pre-wrap;word-wrap:break-word;position:relative}
  .mini-b.her{align-self:flex-start;background:var(--mher);border-bottom-left-radius:4px}
  .mini-b.me{align-self:flex-end;background:var(--mme);color:var(--mmefg);border-bottom-right-radius:4px}
  .mini-b .mspk{border:0;background:transparent;font-size:14px;padding:0 6px 0 0;cursor:pointer;opacity:.8}.mini-b time{display:block;font-size:10px;opacity:.55;margin-top:2px;text-align:right}
  .mini-b .imgs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px}.mini-b .imgs img{width:54px;height:54px;object-fit:cover;border-radius:8px}
  .mcard{align-self:flex-start;max-width:92%;background:var(--mcard);border:1px solid var(--mline);border-radius:14px;padding:8px 10px}
  .mcard h4{margin:0 0 6px;font-size:13px}.mcard .mr{display:flex;gap:8px;align-items:center;padding:3px 0;font-size:13px;border-top:1px dashed var(--mline)}.mcard .mr:first-of-type{border-top:0}
  .mcard .mr .v{margin-left:auto;font-weight:600;opacity:.85}
  .mcard .mbtns{display:flex;gap:6px;margin-top:8px}.mcard .mbtns button{border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);border-radius:14px;padding:7px 12px;font-size:13px;cursor:pointer}.mcard .mbtns .mjoin{background:linear-gradient(135deg,#ff6fc8,#8f6bff);color:#fff;border:0;font-weight:700}
  .mcard .mchip{display:inline-block;padding:2px 8px;border-radius:10px;font-size:12px;background:var(--mher);margin:2px 3px 2px 0}
  .typing{align-self:flex-start;background:var(--mher);padding:10px 14px;border-radius:16px;display:flex;gap:4px}
  .typing i{width:7px;height:7px;border-radius:50%;background:#8f6bff;animation:mbd 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
  @keyframes mbd{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-5px);opacity:1}}
  #miniChips{display:flex;gap:6px;overflow-x:auto;padding:6px 10px;scrollbar-width:none}#miniChips::-webkit-scrollbar{display:none}
  #miniChips button{flex:none;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);padding:6px 11px;border-radius:16px;font-size:13px;cursor:pointer}
  #miniPrev{display:none;gap:6px;padding:4px 10px;overflow-x:auto}#miniPrev.show{display:flex}
  #miniPrev div{position:relative;flex:none}#miniPrev img{width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--mline)}
  #miniPrev button{position:absolute;top:-5px;right:-5px;width:18px;height:18px;border-radius:50%;border:0;background:#ff3d71;color:#fff;font-size:11px;line-height:18px;padding:0}
  #miniIn{display:flex;gap:6px;padding:8px 10px;padding-bottom:max(8px,env(safe-area-inset-bottom));border-top:1px solid var(--mline);background:var(--mbg)}
  #miniIn input[type=text]{flex:1;min-width:0;font-size:16px;padding:9px 12px;border-radius:20px;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);outline:0}
  #miniIn button{border:0;border-radius:50%;width:40px;height:40px;font-size:18px;cursor:pointer;background:var(--mcard);color:var(--mfg);border:1px solid var(--mline)}
  #miniToast{position:absolute;left:50%;bottom:92px;transform:translate(-50%,10px);max-width:88%;background:#2b1a3a;color:#fff;padding:9px 15px;border-radius:16px;font-size:13px;font-weight:600;line-height:1.35;text-align:center;opacity:0;pointer-events:none;transition:.2s;z-index:99999}#miniToast.on{opacity:1;transform:translate(-50%,0)}
  #miniMic{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  #miniIn button.rec{background:#ff3b6b;color:#fff;border:0;animation:miniPulse 1s infinite}
  @keyframes miniPulse{0%{box-shadow:0 0 0 0 rgba(255,59,107,.6)}70%{box-shadow:0 0 0 10px rgba(255,59,107,0)}100%{box-shadow:0 0 0 0 rgba(255,59,107,0)}}
  #miniIn button.send{background:linear-gradient(135deg,#ff6fc8,#8f6bff);color:#fff;border:0}
  body:has(#miniApp.show) .gift-anim-layer,body:has(#miniApp.show) .lux-showcase,body:has(#miniApp.show) .gift-banner-anim{z-index:100000!important}
  #miniGift{position:absolute;inset:0;z-index:60;background:rgba(10,6,20,.72);display:flex;flex-direction:column;justify-content:flex-end}
  #miniGift .gbox{background:var(--mbg);color:var(--mfg);border-radius:20px 20px 0 0;max-height:82%;display:flex;flex-direction:column;padding:12px 12px max(12px,env(safe-area-inset-bottom))}
  #miniGift .gtop{display:flex;align-items:center;gap:8px;margin-bottom:8px}#miniGift .gtop b{flex:1;font-size:16px}
  #miniGift .gtop button,#miniGift .gq button{border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);border-radius:12px;padding:6px 12px;font-size:14px;cursor:pointer}
  #miniGift .gq{display:flex;gap:6px;margin-bottom:8px;align-items:center;font-size:13px}#miniGift .gq button.on{background:#8f6bff;color:#fff;border:0}
  #miniGift .gg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;overflow-y:auto;-webkit-overflow-scrolling:touch}
  #miniGift .gg button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:12px;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);font-size:12px;cursor:pointer}
  #miniGift .gg button svg{width:44px;height:44px}#miniGift .gg button small{opacity:.75}
  #miniSet{position:absolute;inset:0;background:var(--mbg);z-index:50;overflow-y:auto;padding:0 14px 24px;display:none;box-sizing:border-box;-webkit-overflow-scrolling:touch}#miniSet .mshd{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;margin:0 -14px 6px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:linear-gradient(135deg,#ff6fc8,#8f6bff);color:#fff}#miniSet .mshd h3{margin:0;font-size:17px;flex:1}#miniSet .mshd button{width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.25);color:#fff;font-size:20px;padding:0}#miniSet.show{display:block}
  #miniSet label{display:block;margin:10px 0 3px;font-size:12px;opacity:.8}
  #miniSet input[type=text],#miniSet select,#miniSet textarea{width:100%;box-sizing:border-box;padding:9px;border-radius:10px;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);font-size:15px}
  #miniSet textarea{height:90px;font-size:12px}#miniSet .mrow{display:flex;gap:8px;margin-top:10px}
  #miniSet button{padding:9px 12px;border-radius:10px;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);cursor:pointer}#miniSet button.p{background:#8f6bff;color:#fff;border:0}
  #miniSet .ms-card{background:var(--mcard);border:1px solid var(--mline);border-radius:12px;padding:10px 11px;margin:12px 0 4px}
  #miniSet .ms-card h4{margin:0 0 4px;font-size:14px;display:flex;align-items:center;justify-content:space-between}
  #miniSet .ms-sub{font-size:11.5px;opacity:.76;margin-bottom:8px;line-height:1.35}
  #miniSet .ms-list{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
  #miniSet .ms-item{display:flex;align-items:center;gap:6px;padding:7px 8px;border-radius:9px;border:1px solid var(--mline);background:var(--mbg);font-size:12.5px}
  #miniSet .ms-item-main{flex:1;min-width:0}
  #miniSet .ms-item-title{font-weight:700;font-size:13px;word-break:break-word}
  #miniSet .ms-item-meta{font-size:11.5px;opacity:.78;margin-top:2px;word-break:break-word}
  #miniSet .ms-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
  #miniSet .ms-tag{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;background:rgba(143,107,255,.14);border:1px solid rgba(143,107,255,.32)}
  #miniSet .ms-grid2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  #miniSet .ms-sm{padding:5px 8px;font-size:12px;border-radius:8px}
  #miniWiz{position:absolute;inset:0;background:var(--mbg);z-index:55;overflow-y:auto;padding:0 14px 28px;display:none;box-sizing:border-box;-webkit-overflow-scrolling:touch}
  #miniWiz.show{display:block}
  #miniWiz .mwhd{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;margin:0 -14px 12px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:linear-gradient(135deg,#ff6fc8,#8f6bff);color:#fff}
  #miniWiz .mwhd h3{margin:0;font-size:16px;flex:1}#miniWiz .mwhd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.25);color:#fff;font-size:18px;padding:0;cursor:pointer}
  #miniWiz .mw-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:10px;font-weight:700;font-size:13px;margin:4px 0 8px}
  #miniWiz .mw-badge.ok{background:rgba(16,185,129,.18);color:#059669;border:1px solid rgba(16,185,129,.45)}
  #miniWiz .mw-badge.warn{background:rgba(245,158,11,.18);color:#d97706;border:1px solid rgba(245,158,11,.45)}
  #miniWiz .mw-badge.err{background:rgba(239,68,68,.16);color:#dc2626;border:1px solid rgba(239,68,68,.45)}
  #miniWiz .mw-card{background:var(--mcard);border:1px solid var(--mline);border-radius:14px;padding:12px;margin:10px 0}
  #miniWiz .mw-card h4{margin:0 0 8px;font-size:14px}
  #miniWiz .mw-step{padding:6px 0;border-top:1px dashed var(--mline);font-size:13px;line-height:1.45}#miniWiz .mw-step:first-of-type{border-top:0}
  #miniWiz .mw-note{background:rgba(245,158,11,.13);border:1px solid rgba(245,158,11,.38);border-radius:10px;padding:8px 10px;font-size:12px;margin-top:8px;line-height:1.4}
  #miniWiz .mw-btns{display:flex;flex-direction:column;gap:8px;margin-top:10px}
  #miniWiz .mw-btns button{width:100%;padding:11px 14px;border-radius:12px;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);font-size:14px;font-weight:600;cursor:pointer;text-align:left}
  #miniWiz .mw-btns button.prim{background:linear-gradient(135deg,#ff6fc8,#8f6bff);color:#fff;border:0}
  #miniWiz .mw-code{display:block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;background:rgba(143,107,255,.12);padding:8px;border-radius:8px;overflow-x:auto;white-space:pre-wrap;word-break:break-all;margin-top:6px}`;

  /* ---------------------------- awaaz (read aloud) ---------------------------- */
  const TKEY = "sg_asst_tts";
  const ttsCfg = () => Object.assign({ auto: false, lang: "en-IN", mic: "hi-IN", greeting: "Hello Sudip sir" }, ls.get(TKEY, {}));
  const hasNativeTts = () => !!(window.JarvisPhone && window.JarvisPhone.isNative && window.JarvisPhone.isNative() && typeof window.JarvisPhone.speak === "function");
  function syncNativePrefs() {
    try {
      if (!window.JarvisPhone || !window.JarvisPhone.isNative || !window.JarvisPhone.isNative() || typeof window.JarvisPhone.savePrefs !== "function") return;
      const t = ttsCfg();
      window.JarvisPhone.savePrefs({
        name: (S && S.cfg && S.cfg.name) || "Mini",
        callMe: (S && S.cfg && S.cfg.callMe) || "Sudip sir",
        greeting: t.greeting || "Hello Sudip sir",
        lang: t.lang || "en-IN",
        mic: t.mic || "hi-IN"
      });
    } catch (e) {}
  }
  function stopSpeak() {
    try { if (hasNativeTts() && typeof window.JarvisPhone.stopSpeak === "function") window.JarvisPhone.stopSpeak(); } catch (e) {}
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
  }
  function speak(text, o) {
    try {
      const clean = String(text || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/[*_`#~]/g, "").replace(/\s+/g, " ").trim();
      if (!clean) return;
      const lang = ttsCfg().lang || "en-IN";
      if (hasNativeTts()) {
        window.JarvisPhone.speak(clean, { lang, queue: !!(o && o.queue), pitch: 1.12, rate: 1.0 });
        return;
      }
      const ss = window.speechSynthesis; if (!ss) { toastMsg("Is browser me awaaz support nahi"); return; }
      if (!(o && o.queue)) ss.cancel();
      const u = new SpeechSynthesisUtterance(clean); u.lang = lang; u.rate = 1; u.pitch = 1.12;
      const vs = ss.getVoices() || []; const v = vs.find((x) => x.lang === lang && /female|woman/i.test(x.name)) || vs.find((x) => x.lang === lang) || vs.find((x) => x.lang.indexOf(lang.slice(0, 2)) === 0);
      if (v) u.voice = v; ss.speak(u);
    } catch (e) {}
  }

  /* ---------------------------- MIC / VOICE MODE ---------------------------- */
  let rec = null, voiceMode = false, silentRuns = 0, recTok = 0;
  function micUi(on) {
    const b = el.app && $q("#miniMic", el.app); if (b) { b.classList.toggle("rec", !!on); b.textContent = on ? "⏹️" : (voiceMode ? "🎧" : "🎤"); }
    if (el.text) el.text.placeholder = on ? "🎤 Boliye... Mini sun rahi hai" : "Mini se kuch bhi bolo...";
  }
  function stopMic() { recTok++; if (rec) { try { rec.abort(); } catch (e) {} rec = null; } micUi(false); }
  function afterSpeech(cb) {
    let n = 0;
    const isBusy = () => {
      if (hasNativeTts() && typeof window.JarvisPhone.isSpeaking === "function") return !!window.JarvisPhone.isSpeaking();
      const ss = window.speechSynthesis;
      return !!(ss && (ss.speaking || ss.pending));
    };
    const tick = () => { n++; if (!isBusy() || n > 100) setTimeout(cb, 350); else setTimeout(tick, 200); };
    setTimeout(tick, 300);
  }
  function micWhy() {
    const ua = navigator.userAgent || "";
    if (!window.isSecureContext) return "Mic ke liye app https par khulna chahiye 🔒 (abhi secure nahi hai).";
    if (/; wv\)|\bwv\b|FBAN|FBAV|Instagram|Line\//i.test(ua)) return "Ye app kisi in-app browser/WebView me khula hai, wahan mic nahi chalta 🎤 Chrome me kholo, ya Chrome ke menu se ‘Add to Home screen’ karke kholo.";
    if (/iPhone|iPad|iPod/i.test(ua)) return "iPhone ke browser me mic ka ye feature nahi chalta 🎤 Android Chrome me try karo.";
    return "Is browser me mic (speech recognition) support nahi hai 🎤 Android Chrome use karo.";
  }
  async function micTest() {
    const V = window.MiniVoice, ua = navigator.userAgent || "";
    let perm = "?"; try { if (navigator.permissions) perm = (await navigator.permissions.query({ name: "microphone" })).state; } catch (e) {}
    return "🎤 Mic test:\n• Module: " + (V ? "ok" : "NAHI mila") + "\n• Speech support: " + (V && V.supported() ? "haan" : "nahi") + "\n• https/secure: " + (window.isSecureContext ? "haan" : "NAHI") + "\n• Mic permission: " + perm + "\n• Browser: " + (/Chrome\/(\d+)/.exec(ua) ? "Chrome " + /Chrome\/(\d+)/.exec(ua)[1] : ua.slice(0, 40)) + (/; wv\)/i.test(ua) ? " (WebView ⚠️)" : "") + "\n" + (V && V.supported() ? "Ab 🎤 dabao aur bolo." : micWhy());
  }
  function startMic() {
    const V = window.MiniVoice; if (!V) { micSay("Mic module load nahi hua 🙈 app ek baar band karke dobara kholo (ya cache saaf karo)."); return; }
    if (!V.supported()) { voiceMode = false; micUi(false); micSay(micWhy()); return; }
    if (busy) { toastMsg("Mini jawab de rahi hai, ek second ruko 🙂"); return; }
    if (rec) return;
    stopSpeak(); micUi(true); const tok = ++recTok;
    rec = V.listen({
      lang: ttsCfg().mic || "hi-IN",
      onInterim: (t) => { if (el.text) el.text.value = t; },
      onEnd: (r) => {
        if (tok !== recTok) return;                       // purani (abort ki hui) sunwai ka end ignore
        rec = null; micUi(false); const t = String((r && r.text) || "").trim();
        if (t) { silentRuns = 0; if (el.text) el.text.value = ""; send(t); return; }
        if (el.text) el.text.value = "";
        const e = r && r.error; if (!e || e === "stopped" || e === "aborted") return;
        if (e === "no-speech") {
          silentRuns++;
          if (voiceMode && silentRuns < 2) { setTimeout(() => { if (voiceMode && el.app.classList.contains("show")) startMic(); }, 300); return; }
          if (voiceMode) { voiceMode = false; micUi(false); toastMsg("Kuch suna nahi, voice mode band 🎧"); return; }
        }
        if (e === "not-allowed" || e === "service-not-allowed" || e === "audio-capture" || e === "unsupported") voiceMode = false;
        micSay(V.ERR_TEXT[e] || ("Mic error: " + e)); micUi(false);
      }
    });
  }
  function tapMic() {
    if (voiceMode) { voiceMode = false; stopMic(); stopSpeak(); toastMsg("Voice mode band 🎧"); return; }
    if (rec) { try { rec.stop(); } catch (e) {} return; }
    startMic();
  }
  function toggleVoiceMode() {
    if (voiceMode) { voiceMode = false; stopMic(); stopSpeak(); toastMsg("Voice mode band 🎧"); return; }
    voiceMode = true; silentRuns = 0; toastMsg("🎧 Voice mode ON: Mini bolke jawab degi aur khud sunegi. Band karne ke liye mic dabao"); startMic();
  }

  /* ---------------------------- chat history ---------------------------- */
  function hist() { return ls.get(HKEY, []); }
  function pushHist(m) { const h = hist(); h.push(m); ls.set(HKEY, h.slice(-150)); }

  function timeStr(ts) { const d = new Date(ts); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function scrollDown() { const m = el.msgs; if (m) m.scrollTop = m.scrollHeight; }

  function bubble(m, noSave) {
    const d = document.createElement("div");
    if (m.card) {
      d.className = "mcard"; renderCard(d, m.card);
    } else {
      d.className = "mini-b " + (m.from === "me" ? "me" : "her");
      if (m.imgs && m.imgs.length) { const w = document.createElement("div"); w.className = "imgs"; m.imgs.slice(0, 8).forEach((u) => { const i = document.createElement("img"); i.src = u; w.appendChild(i); }); d.appendChild(w); }
      const t = document.createElement("span"); t.textContent = m.text || ""; d.appendChild(t);
      const tm = document.createElement("time"); tm.textContent = timeStr(m.ts || Date.now());
      if (m.from !== "me" && m.text) { const sp = document.createElement("button"); sp.type = "button"; sp.className = "mspk"; sp.textContent = "🔊"; sp.title = "Suno"; sp.onclick = () => speak(m.text); tm.prepend(sp); }
      d.appendChild(tm);
    }
    el.msgs.appendChild(d); scrollDown();
    if (!noSave) pushHist(Object.assign({}, m, { imgs: undefined, note: m.imgs ? m.imgs.length : undefined }));
    return d;
  }
  function renderCard(d, c) {
    const h = document.createElement("h4"); h.textContent = c.title || ""; d.appendChild(h);
    if (c.type === "bots") {
      (c.rows || []).forEach((r) => { const s = document.createElement("span"); s.className = "mchip"; s.textContent = (r.online ? "🟢 " : "🌙 ") + String(r.name).split(" ")[0] + " " + (r.moodEmoji || ""); s.title = r.tag || ""; d.appendChild(s); });
      return;
    }
    if (c.type === "challenge") {
      const info = document.createElement("div"); info.className = "mr"; info.textContent = (c.emoji || "🎮") + " " + (c.label || "Game") + " · tum vs Mini · free practice"; d.appendChild(info);
      const row = document.createElement("div"); row.className = "mbtns";
      const j = document.createElement("button"); j.className = "mjoin"; j.textContent = "▶️ Join"; j.onclick = () => { try { window.AssistantData.act.playBotGame(c.game, c.sub); toastMsg("🎮 " + (c.label || "Game") + " shuru ho raha hai..."); } catch (e) { toastMsg("Game nahi khula, games tab se khol lo 🙏"); } };
      const o = document.createElement("button"); o.textContent = "🔁 Dusra game"; o.onclick = () => send("challenge");
      row.append(j, o); d.appendChild(row); return;
    }
    (c.rows || []).forEach((r) => {
      const row = document.createElement("div"); row.className = "mr";
      if (c.type === "rank") { const a = document.createElement("span"); a.textContent = r.medal; const b = document.createElement("span"); b.textContent = r.name; const v = document.createElement("span"); v.className = "v"; v.textContent = r.val; row.append(a, b, v); }
      else row.textContent = r;
      d.appendChild(row);
    });
    if (Array.isArray(c.actions) && c.actions.length) {
      const row = document.createElement("div"); row.className = "mbtns";
      c.actions.forEach((a) => {
        const btn = document.createElement("button"); btn.type = "button"; btn.textContent = a.label || "Open";
        btn.onclick = () => {
          if (a.cmd && window.JarvisPhone && typeof window.JarvisPhone.run === "function") {
            window.JarvisPhone.run(a.cmd, a.arg || "");
          }
        };
        row.appendChild(btn);
      });
      d.appendChild(row);
    }
  }
  function showTyping(on) {
    let t = $q("#miniTyping"); if (!on) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement("div"); t.id = "miniTyping"; t.className = "typing"; t.innerHTML = "<i></i><i></i><i></i>"; el.msgs.appendChild(t); }
    scrollDown();
  }
  function splitLong(s) {
    s = String(s); if (s.length <= 260) return [s];
    const parts = s.split(/\n\n|(?<=[.!?।])\s+/).filter(Boolean), out = []; let cur = "";
    parts.forEach((p) => { if ((cur + " " + p).length > 240 && cur) { out.push(cur); cur = p; } else cur = cur ? cur + " " + p : p; });
    if (cur) out.push(cur); return out.slice(0, 4);
  }

  /* ------------------------------ sending ------------------------------ */
  async function herSay(res) {
    for (const b of res.bubbles) {
      for (const part of splitLong(b)) { showTyping(true); await sleep(rnd(500, 1300)); showTyping(false); bubble({ from: "her", text: part, ts: Date.now() }); if (voiceMode) speak(part, { queue: true }); else if (ttsCfg().auto) speak(part); }
    }
    for (const c of res.cards) bubble({ from: "her", card: c, ts: Date.now() });
    (res.actions || []).forEach((a) => { if (a.type === "remind") window.AssistantData.act.remind(a.ms, a.text); });
    updateHeader();
    if (voiceMode) afterSpeech(() => { if (voiceMode && el.app && el.app.classList.contains("show") && !rec) startMic(); });
  }
  async function send(text) {
    if (/^\s*mic\s*(test|check|kaam|diagnos\w*)/i.test(String(text || ""))) { bubble({ from: "me", text: String(text).trim(), ts: Date.now() }, true); micSay(await micTest()); return; }
    text = String(text == null ? "" : text).trim();
    const imgs = pendingImgs.slice(); if (!text && !imgs.length) return;
    if (busy) return; busy = true;
    pendingImgs = []; renderPrev();
    bubble({ from: "me", text: text || "📷", ts: Date.now(), imgs });
    if (isResetDp(text)) { resetOwnDp(); busy = false; return herSay({ bubbles: ["Original DP wapas laga diya 💖"], cards: [] }); }
    if (isSelfDp(text) || (wantDp && imgs.length && !/\bbots?\b/.test(text.toLowerCase()))) {
      if (!imgs.length) { wantDp = true; busy = false; return herSay({ bubbles: ["Pehle 📎 se meri photo attach karo " + S.cfg.callMe + ", main apna DP laga lungi 📷"], cards: [] }); }
      wantDp = false; setOwnDp(imgs[imgs.length - 1]); busy = false; return herSay({ bubbles: ["Waah, naya DP laga liya 😍 kaisa lag raha hai " + S.cfg.callMe + "?"], cards: [] });
    }
    const diagKind = !imgs.length && window.JarvisPhone && typeof window.JarvisPhone.matchChatDiagnostic === "function"
      ? window.JarvisPhone.matchChatDiagnostic(text) : null;
    if (diagKind) {
      if (diagKind === "setup_wizard") {
        showTyping(false); busy = false;
        openSetupWizard(true);
        return;
      }
      try {
        const st = await window.JarvisPhone.status();
        const callMe = (S && S.cfg && S.cfg.callMe) || "Boss";
        const diagRes = diagKind === "phone_help"
          ? window.JarvisPhone.formatPhoneHelp(st, callMe)
          : (diagKind === "commands" && typeof window.JarvisPhone.formatCommandCatalog === "function"
              ? window.JarvisPhone.formatCommandCatalog(st, callMe)
              : window.JarvisPhone.formatStatusReport(st, {
                  callMe,
                  hasMic: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
                  secure: !!window.isSecureContext
                }));
        await herSay(diagRes);
      } catch (e) {
        await herSay({ bubbles: ["Status check me dikkat aayi 😕 " + String((e && e.message) || e).slice(0, 60)], cards: [], actions: [] });
      } finally { showTyping(false); busy = false; }
      return;
    }
    let res;
    try { res = window.AssistantBrain.reply(text, S, env, { images: imgs.map((x) => x) }); }
    catch (e) { res = { bubbles: ["Oops 🙈 kuch gadbad: " + String(e.message || e).slice(0, 50)], cards: [], actions: [] }; }
    try {
      await herSay(res);
    } finally { showTyping(false); busy = false; }
  }

  function updateHeader() {
    const mood = window.AssistantBrain && S ? ({ happy: "😊 happy", sleepy: "😴 sleepy", excited: "🤩 excited", hurt: "🥺 hurt" }[window.AssistantBrain.moodNow(S, env)] || "") : "";
    const s = $q("#miniSub"); if (s) { const gl = ls.get(GLKEY, null); s.textContent = "online • " + mood + (gl && gl.n ? " • 🎁 " + gl.n : ""); }
    const t = $q("#miniName"); if (t) t.textContent = "💖 " + S.cfg.name;
  }

  /* ------------------------------ images ------------------------------ */
  function prepImage(file) {
    return new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const alpha = /png|webp|gif/i.test(file.type), S0 = alpha ? 384 : 256, c = document.createElement("canvas"); c.width = S0; c.height = S0;
          const x = c.getContext("2d");
          const r = alpha ? Math.min(S0 / img.width, S0 / img.height) : Math.max(S0 / img.width, S0 / img.height), w = img.width * r, h = img.height * r;
          x.drawImage(img, (S0 - w) / 2, (S0 - h) / 2, w, h);
          let out = alpha ? c.toDataURL("image/webp", 0.85) : c.toDataURL("image/jpeg", 0.82);
          if (alpha && out.indexOf("image/webp") < 0) out = c.toDataURL("image/png");
          res(out);
        };
        img.onerror = () => res(null); img.src = fr.result;
      };
      fr.onerror = () => res(null); fr.readAsDataURL(file);
    });
  }
  /* animated .webp/.gif ko canvas flat kar deta hai, isliye uski asli info (naam, size, animated?) alag yaad rakhte hain */
  /* attach ki hui animated file app ke frames/ folder me (GitHub se deploy hone ke baad) milti hai ya nahi */
  async function probeHosted(m) {
    try {
      if (!m || !m.animated || !m.name || !/^[\w .()\-]+\.(webp|gif|png)$/i.test(m.name)) return;
      const p = "frames/" + m.name, r = await fetch(encodeURI(p), { method: "HEAD", cache: "no-store" });
      if (!r.ok || !/^image\//i.test(r.headers.get("content-type") || "")) return;
      const len = parseInt(r.headers.get("content-length") || "0", 10);
      if (len && m.size && len !== m.size) { m.hostedDiff = true; return; }      // naam same par file alag
      m.hosted = p;
    } catch (e) {}
  }
  async function frameMeta(file) {
    try {
      if (!/webp|gif/i.test(file.type || "")) return null;
      const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
      let animated = true;
      if (/webp/i.test(file.type)) { const str = String.fromCharCode.apply(null, Array.from(head.slice(0, 16))); animated = str.slice(0, 4) === "RIFF" && str.slice(8, 12) === "WEBP" && str.slice(12, 16) === "VP8X" && (head[20] & 2) === 2; }
      const m = { name: file.name || "", size: file.size || 0, type: file.type, animated };
      if (animated && m.size <= 400 * 1024) m.raw = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(file); });
      return m;
    } catch (e) { return null; }
  }
  function renderPrev() {
    const p = el.prev; if (!p) return; p.innerHTML = ""; p.classList.toggle("show", pendingImgs.length > 0);
    pendingImgs.forEach((u, i) => { const d = document.createElement("div"); const im = document.createElement("img"); im.src = u; const b = document.createElement("button"); b.textContent = "✕"; b.onclick = () => { pendingImgs.splice(i, 1); renderPrev(); }; d.append(im, b); p.appendChild(d); });
  }

  /* ------------------------------ Mini ko gift ------------------------------ */
  const GLKEY = "sg_asst_gifted";
  const GIFT_THANKS = ["Awww {n} 🥹💖 mere liye? Thank you {c}!", "Hayee {n}! 😍 {c}, aap kitne sweet ho", "Mujhe gift?! 🥰 dil khush ho gaya {c} 💖", "Uff {n} 🎁✨ ab to main aapki hi hoon {c} 😘"];
  function openGiftSheet() {
    if (typeof GIFT_CATALOG === "undefined" || !Array.isArray(GIFT_CATALOG)) { toastMsg("Gift list nahi mili"); return; }
    const old = $q("#miniGift"); if (old) old.remove();
    const sh = document.createElement("div"); sh.id = "miniGift"; let qty = 1;
    const list = GIFT_CATALOG.filter((g) => !g.bondType).slice().sort((a, b) => (a.price || 0) - (b.price || 0));
    const coins = () => (typeof me !== "undefined" && me ? me.coins : 0);
    const esc2 = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    sh.innerHTML = '<div class="gbox"><div class="gtop"><b>🎁 ' + esc2(S.cfg.name) + ' ko gift do</b><span id="mgBal" style="font-size:13px"></span><button type="button" id="mgX">✕</button></div>' +
      '<div class="gq">Quantity: ' + [1, 5, 10].map((q) => '<button type="button" data-q="' + q + '"' + (q === 1 ? ' class="on"' : "") + ">x" + q + "</button>").join("") + '</div><div class="gg"></div></div>';
    el.app.appendChild(sh);
    const bal = () => { $q("#mgBal", sh).textContent = "🪙 " + coins(); }; bal();
    sh.onclick = (e) => { if (e.target === sh) sh.remove(); }; $q("#mgX", sh).onclick = () => sh.remove();
    sh.querySelectorAll("[data-q]").forEach((b) => { b.onclick = () => { qty = +b.dataset.q; sh.querySelectorAll("[data-q]").forEach((x) => x.classList.toggle("on", x === b)); }; });
    const grid = $q(".gg", sh);
    list.forEach((g) => {
      const b = document.createElement("button"); b.type = "button";
      b.innerHTML = (typeof giftSvg === "function" ? giftSvg(g, 44) : "🎁") + "<span>" + esc2(g.name) + "</span><small>🪙 " + (g.price || 0) + "</small>";
      b.onclick = () => { if (giveMini(g, qty)) { sh.remove(); } else bal(); };
      grid.appendChild(b);
    });
  }
  function giveMini(g, qty) {
    if (typeof me === "undefined" || !me) return false;
    const cost = (g.price || 0) * qty;
    if ((me.coins || 0) < cost) { toastMsg("Coins kam hain: " + cost + " chahiye"); return false; }
    me.coins = typeof clampCoins === "function" ? clampCoins(me.coins - cost) : me.coins - cost;
    try {
      if (typeof saveMe === "function") saveMe();
      if (typeof patchUser === "function") patchUser(uid, { coins: me.coins });
      if (typeof updateHud === "function") updateHud();
      if (typeof dbOp === "function" && typeof F !== "undefined" && typeof userRef === "function") dbOp(() => F.setDoc(userRef(uid), { coins: me.coins }, { merge: true }));
    } catch (e) {}
    const log = ls.get(GLKEY, { n: 0, coins: 0, last: [] }); log.n += qty; log.coins += cost; log.last = (log.last || []).concat([{ id: g.id, name: g.name, qty, ts: Date.now() }]).slice(-30); ls.set(GLKEY, log);
    try { if (typeof showGiftBroadcastAnim === "function") showGiftBroadcastAnim({ giftId: g.id, qty, fromName: me.name || "Boss", toName: S.cfg.name, fromUid: uid, charm: 0, luckyCoins: 0 }); if (typeof playSfx === "function") playSfx("giftSend", { tier: g.tier, qty }); } catch (e) {}
    bubble({ from: "me", text: "🎁 " + g.name + " x" + qty + " (🪙 " + cost + ")", ts: Date.now() });
    const line = GIFT_THANKS[rnd(0, GIFT_THANKS.length - 1)].replace(/\{n\}/g, g.name).replace(/\{c\}/g, S.cfg.callMe);
    setTimeout(() => { herSay({ bubbles: [line + (log.n > qty ? "\n(ab tak " + log.n + " gifts mile 💝)" : "")], cards: [] }); }, 900);
    return true;
  }

  /* ------------------------------ settings ------------------------------ */
  function openSettings() {
    open();
    const box = el.set; box.innerHTML = ""; box.classList.add("show");
    const ui = ls.get(UKEY, { fab: false });
    box.innerHTML = '<div class="mshd"><button type="button" id="mBk0" aria-label="Wapas">←</button><h3>⚙️ Mini Settings</h3></div>' +
      '<label>Assistant ka naam</label><input type="text" id="mS1" maxlength="20">' +
      '<label>Mujhe kya bulaye (callMe)</label><input type="text" id="mS2" maxlength="20">' +
      '<label>Flirt</label><select id="mS3"><option value="1">On (halka-phulka)</option><option value="0">Off (sirf kaam)</option></select>' +
      '<label>Personality intensity</label><select id="mS4"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>' +
      '<label>Floating 💖 button</label><select id="mS5"><option value="1">Dikhao</option><option value="0">Chhupao</option></select>' +
      '<label>🧠 Brain backup (export / import)</label><textarea id="mS6" placeholder="Export dabao to JSON yahan aayega. Import ke liye yahan paste karo."></textarea>' +
      '<label>🔊 Awaaz ki bhasha</label><select id="mTl"><option value="en-IN">English-India (Hinglish ke liye best)</option><option value="hi-IN">Hindi</option></select>' +
      '<label>🎤 Mic ki bhasha (bolne ke liye)</label><select id="mTm"><option value="hi-IN">Hindi / Hinglish bolna (best)</option><option value="en-IN">English-India</option></select>' +
      '<label>✨ Power-button popup greeting</label><input type="text" id="mTg" maxlength="50" placeholder="Hello Sudip sir">' +
      '<div class="mrow"><button type="button" id="mTstV">🔊 Test Awaaz</button>' + (hasNativeTts() ? '<button type="button" id="mTstP">✨ Test Popup</button>' : '') + '<button type="button" id="mWizBtn">🛠️ Phone Setup Wizard</button></div>' +
      '<div class="ms-card" id="mContactsCard"><h4>👥 Instagram Contacts (Nicknames)</h4>' +
      '<div class="ms-sub">Bolne wala naam → Instagram username / display name save karo (jaise Riya → riya_sharma07). DM bhejte waqt Mini yahi use karegi.</div>' +
      '<div class="ms-list" id="mCnList"></div>' +
      '<div class="ms-grid2"><input type="text" id="mCnNick" maxlength="30" placeholder="Nickname (jaise Riya)"><input type="text" id="mCnTgt" maxlength="50" placeholder="Insta username / naam"></div>' +
      '<div class="mrow"><button type="button" class="p ms-sm" id="mCnAdd">+ Contact Jodo</button></div></div>' +
      '<div class="ms-card" id="mRoutinesCard"><h4>⚡ Voice Routines</h4>' +
      '<div class="ms-sub">Voice se chalao: "good night routine chalao" ya "padhai mode". Neeche apna custom routine bhi bana sakte ho.</div>' +
      '<div class="ms-list" id="mRtList"></div>' +
      '<label style="margin-top:6px">Naya / Edit Routine ka naam</label><input type="text" id="mRtName" maxlength="30" placeholder="jaise morning / gym / good night">' +
      '<label>Action chuno</label><div class="ms-grid2"><select id="mRtAct">' +
      '<option value="torch_off">🔦 Torch off</option>' +
      '<option value="music_pause">⏸️ Music pause</option>' +
      '<option value="set_alarm">⏰ Set alarm (HH:MM)</option>' +
      '<option value="set_timer">⏱️ Set timer (min)</option>' +
      '<option value="open_app">📱 Open app</option>' +
      '<option value="volume">🔊 Volume (%)</option>' +
      '</select><input type="text" id="mRtVal" maxlength="30" placeholder="Value" style="display:none"></div>' +
      '<div class="ms-tags" id="mRtDraft"></div>' +
      '<div class="mrow"><button type="button" class="ms-sm" id="mRtAddAct">+ Action Jodo</button><button type="button" class="p ms-sm" id="mRtSave">💾 Routine Save karo</button></div></div>' +
      '<label>📷 Mera DP</label><div class="mrow"><button id="mDp">📷 DP badlo</button><button id="mDr">♻️ Original DP</button></div><input type="file" id="mDf" accept="image/*" hidden>' +
      '<label>🧠 Backup buttons</label><div class="mrow"><button id="mEx">⬇️ Export</button><button id="mIm">⬆️ Import</button><button id="mCl">🧹 History saaf</button></div>' +
      '<div class="mrow"><button class="p" id="mOk">💾 Save</button><button id="mBk">← Wapas</button></div>';
    $q("#mTl", box).value = ttsCfg().lang; $q("#mTm", box).value = ttsCfg().mic || "hi-IN";
    $q("#mTg", box).value = ttsCfg().greeting || "Hello Sudip sir";
    $q("#mS1", box).value = S.cfg.name; $q("#mS2", box).value = S.cfg.callMe; $q("#mS3", box).value = S.cfg.flirtOn ? "1" : "0";
    $q("#mS4", box).value = S.cfg.intensity; $q("#mS5", box).value = ui.fab === true ? "1" : "0";
    const B = window.AssistantBrain;
    $q("#mTstV", box).onclick = () => {
      const g = ($q("#mTg", box).value || "Hello Sudip sir").trim();
      speak(g + ", main " + ($q("#mS1", box).value || "Mini").trim() + " bol rahi hoon!");
    };
    const popBtn = $q("#mTstP", box);
    if (popBtn) popBtn.onclick = () => {
      syncNativePrefs();
      window.JarvisPhone.openMiniPopup().then((r) => { if (r && !r.ok && r.message) toastMsg(r.message); });
    };
    const wizBtn = $q("#mWizBtn", box);
    if (wizBtn) wizBtn.onclick = () => { closeSettings(); openSetupWizard(true); };

    /* ---- Step 6: Contacts (mini_contacts) & Routines (mini_routines) UI ---- */
    const JP = window.JarvisPhone || null;
    const fmtAct = (a) => {
      if (!a) return "";
      switch (a.type) {
        case "torch_off": return "🔦 Torch off";
        case "music_pause": return "⏸️ Music pause";
        case "set_alarm": return "⏰ Alarm " + (a.value || "07:00");
        case "set_timer": return "⏱️ Timer " + (a.value || "25") + " min";
        case "open_app": return "📱 Open " + (a.value || "App");
        case "volume": return "🔊 Volume " + (a.value || "20") + "%";
        default: return String(a.type || "");
      }
    };
    let contactsList = [];
    const renderContacts = () => {
      const wrap = $q("#mCnList", box);
      if (!wrap) return;
      wrap.innerHTML = "";
      if (!contactsList.length) {
        const em = document.createElement("div");
        em.className = "ms-sub";
        em.textContent = "Abhi koi contact save nahi hai.";
        wrap.appendChild(em);
        return;
      }
      contactsList.forEach((c, idx) => {
        const row = document.createElement("div");
        row.className = "ms-item";
        const mainDiv = document.createElement("div");
        mainDiv.className = "ms-item-main";
        const t = document.createElement("div");
        t.className = "ms-item-title";
        t.textContent = c.nickname + " → " + c.target;
        mainDiv.appendChild(t);
        const del = document.createElement("button");
        del.type = "button";
        del.className = "ms-sm";
        del.textContent = "🗑️";
        del.onclick = () => {
          contactsList.splice(idx, 1);
          renderContacts();
          if (JP && typeof JP.saveContacts === "function") JP.saveContacts(contactsList);
          toastMsg("Contact hata diya");
        };
        row.appendChild(mainDiv);
        row.appendChild(del);
        wrap.appendChild(row);
      });
    };
    if (JP && typeof JP.getContacts === "function") {
      JP.getContacts().then((list) => { contactsList = Array.isArray(list) ? list : []; renderContacts(); });
    } else {
      renderContacts();
    }
    const cnAddBtn = $q("#mCnAdd", box);
    if (cnAddBtn) cnAddBtn.onclick = () => {
      const nickEl = $q("#mCnNick", box), tgtEl = $q("#mCnTgt", box);
      const nick = (nickEl && nickEl.value || "").trim();
      const tgt = (tgtEl && tgtEl.value || "").trim().replace(/^@+/, "");
      if (!nick || !tgt) { toastMsg("Nickname aur Instagram username dono likho"); return; }
      const existing = contactsList.findIndex((c) => c.nickname.toLowerCase() === nick.toLowerCase());
      if (existing >= 0) contactsList[existing] = { nickname: nick, target: tgt };
      else contactsList.push({ nickname: nick, target: tgt });
      if (nickEl) nickEl.value = "";
      if (tgtEl) tgtEl.value = "";
      renderContacts();
      if (JP && typeof JP.saveContacts === "function") JP.saveContacts(contactsList);
      toastMsg(nick + " → " + tgt + " save ho gaya ✅");
    };

    let routinesList = [];
    let draftActions = [];
    const rtActSel = $q("#mRtAct", box);
    const rtValInp = $q("#mRtVal", box);
    const syncRtValField = () => {
      if (!rtActSel || !rtValInp) return;
      const t = rtActSel.value;
      if (t === "set_alarm") { rtValInp.style.display = ""; rtValInp.placeholder = "HH:MM (jaise 07:00)"; }
      else if (t === "set_timer") { rtValInp.style.display = ""; rtValInp.placeholder = "Minutes (jaise 25)"; }
      else if (t === "open_app") { rtValInp.style.display = ""; rtValInp.placeholder = "App naam (jaise Spotify)"; }
      else if (t === "volume") { rtValInp.style.display = ""; rtValInp.placeholder = "0-100 (jaise 20)"; }
      else { rtValInp.style.display = "none"; rtValInp.value = ""; }
    };
    if (rtActSel) { rtActSel.onchange = syncRtValField; syncRtValField(); }

    const renderDraftActions = () => {
      const dWrap = $q("#mRtDraft", box);
      if (!dWrap) return;
      dWrap.innerHTML = "";
      draftActions.forEach((a, idx) => {
        const tag = document.createElement("span");
        tag.className = "ms-tag";
        tag.textContent = fmtAct(a) + " ";
        const x = document.createElement("button");
        x.type = "button";
        x.textContent = "×";
        x.style.cssText = "padding:0 4px;border:0;background:transparent;color:inherit;font-weight:700;cursor:pointer";
        x.onclick = () => { draftActions.splice(idx, 1); renderDraftActions(); };
        tag.appendChild(x);
        dWrap.appendChild(tag);
      });
    };

    const renderRoutines = () => {
      const wrap = $q("#mRtList", box);
      if (!wrap) return;
      wrap.innerHTML = "";
      routinesList.forEach((r, idx) => {
        const row = document.createElement("div");
        row.className = "ms-item";
        const mainDiv = document.createElement("div");
        mainDiv.className = "ms-item-main";
        const title = document.createElement("div");
        title.className = "ms-item-title";
        title.textContent = "⚡ " + r.name;
        const tags = document.createElement("div");
        tags.className = "ms-tags";
        (r.actions || []).forEach((a) => {
          const sp = document.createElement("span");
          sp.className = "ms-tag";
          sp.textContent = fmtAct(a);
          tags.appendChild(sp);
        });
        mainDiv.appendChild(title);
        mainDiv.appendChild(tags);

        const runBtn = document.createElement("button");
        runBtn.type = "button";
        runBtn.className = "ms-sm";
        runBtn.textContent = "▶";
        runBtn.title = "Run routine";
        runBtn.onclick = () => {
          if (JP && typeof JP.runRoutine === "function") {
            JP.runRoutine(r.name).then((res) => toastMsg((res && res.message) || (r.name + " chala diya ✅")));
          }
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "ms-sm";
        delBtn.textContent = "🗑️";
        delBtn.onclick = () => {
          routinesList.splice(idx, 1);
          if (JP && typeof JP.saveRoutines === "function") {
            JP.saveRoutines(routinesList).then(() => JP.getRoutines()).then((fresh) => {
              routinesList = Array.isArray(fresh) ? fresh : [];
              renderRoutines();
            });
          } else {
            renderRoutines();
          }
          toastMsg("Routine update ho gaya");
        };

        row.appendChild(mainDiv);
        row.appendChild(runBtn);
        row.appendChild(delBtn);
        wrap.appendChild(row);
      });
    };
    if (JP && typeof JP.getRoutines === "function") {
      JP.getRoutines().then((list) => { routinesList = Array.isArray(list) ? list : []; renderRoutines(); });
    }
    const rtAddActBtn = $q("#mRtAddAct", box);
    if (rtAddActBtn) rtAddActBtn.onclick = () => {
      const t = rtActSel ? rtActSel.value : "torch_off";
      let v = rtValInp ? rtValInp.value.trim() : "";
      if (t === "set_alarm") {
        if (!/^\d{1,2}:\d{2}$/.test(v)) { toastMsg("Alarm time HH:MM format me likho (jaise 07:00)"); return; }
      } else if (t === "set_timer") {
        const n = parseInt(v, 10);
        if (!n || n <= 0) { toastMsg("Timer minutes likho (jaise 25)"); return; }
        v = String(n);
      } else if (t === "open_app") {
        if (!v) { toastMsg("App ka naam likho (jaise Spotify)"); return; }
      } else if (t === "volume") {
        const n = parseInt(v, 10);
        if (isNaN(n) || n < 0 || n > 100) { toastMsg("Volume 0 se 100 ke beech likho"); return; }
        v = String(n);
      } else {
        v = "";
      }
      draftActions.push({ type: t, value: v });
      if (rtValInp) rtValInp.value = "";
      renderDraftActions();
    };
    const rtSaveBtn = $q("#mRtSave", box);
    if (rtSaveBtn) rtSaveBtn.onclick = () => {
      const nmEl = $q("#mRtName", box);
      const rName = (nmEl && nmEl.value || "").trim();
      if (!rName) { toastMsg("Routine ka naam likho"); return; }
      if (!draftActions.length) { toastMsg("Kam se kam 1 action jodo"); return; }
      const item = { id: rName.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name: rName, actions: draftActions.slice() };
      const existing = routinesList.findIndex((r) => String(r.name || "").toLowerCase() === rName.toLowerCase());
      if (existing >= 0) routinesList[existing] = item;
      else routinesList.push(item);
      draftActions = [];
      if (nmEl) nmEl.value = "";
      renderDraftActions();
      renderRoutines();
      if (JP && typeof JP.saveRoutines === "function") JP.saveRoutines(routinesList);
      toastMsg("Routine '" + rName + "' save ho gaya ✅");
    };

    $q("#mEx", box).onclick = () => { $q("#mS6", box).value = JSON.stringify({ v: 1, taught: S.taught, facts: S.facts, alias: S.alias, macros: S.macros, notes: S.notes, unknown: S.unknown, events: S.events, cfg: S.cfg }); };
    $q("#mIm", box).onclick = () => {
      try {
        const o = JSON.parse($q("#mS6", box).value); ["taught", "facts", "alias", "macros", "notes", "unknown", "events"].forEach((k) => { if (Array.isArray(o[k])) { S[k] = o[k]; env.store.set(B.KEYS[k], S[k]); } });
        if (o.cfg) { Object.assign(S.cfg, o.cfg); env.store.set(B.KEYS.cfg, S.cfg); } toastMsg("Brain import ho gaya ✅");
      } catch (e) { toastMsg("JSON galat hai ❌"); }
    };
    $q("#mCl", box).onclick = () => clearHistory();
    $q("#mDp", box).onclick = () => $q("#mDf", box).click();
    $q("#mDf", box).onchange = async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; const u = await prepImage(f); if (u) { setOwnDp(u); toastMsg("DP laga diya ✅"); } };
    $q("#mDr", box).onclick = () => { resetOwnDp(); toastMsg("Original DP ✅"); };
    $q("#mBk", box).onclick = closeSettings; $q("#mBk0", box).onclick = closeSettings; box.scrollTop = 0;
    $q("#mOk", box).onclick = () => {
      S.cfg.name = ($q("#mS1", box).value || "Mini").trim().slice(0, 20); S.cfg.callMe = ($q("#mS2", box).value || "Boss").trim().slice(0, 20);
      S.cfg.flirtOn = $q("#mS3", box).value === "1"; S.cfg.intensity = $q("#mS4", box).value; env.store.set(B.KEYS.cfg, S.cfg);
      ls.set(TKEY, Object.assign(ttsCfg(), { lang: $q("#mTl", box).value, mic: $q("#mTm", box).value, greeting: ($q("#mTg", box).value || "Hello Sudip sir").trim().slice(0, 50) }));
      syncNativePrefs();
      ls.set(UKEY, { fab: $q("#mS5", box).value === "1" }); applyFab(); updateHeader(); decorateRow(); closeSettings(); toastMsg("Settings save ✅");
    };
  }
  function closeSettings() { if (el.set) el.set.classList.remove("show"); }

  /* ----------------------- First-Run Setup Wizard ----------------------- */
  const WKEY = "sg_asst_wiz_seen_h";
  function closeSetupWizard() {
    if (el.wiz) el.wiz.classList.remove("show");
    ls.set(WKEY, true);
  }
  async function renderSetupWizard() {
    if (!el.wiz) return;
    const box = el.wiz;
    let st = { native: false, buildTag: (window.JarvisPhone && window.JarvisPhone.BUILD_TAG) || "mini-build-2026-12-11-p" };
    try {
      if (window.JarvisPhone && typeof window.JarvisPhone.status === "function") {
        st = await window.JarvisPhone.status();
      }
    } catch (e) {}
    const tag = st.buildTag || "mini-build-2026-12-11-p";
    const state = !st.native
      ? "WEB_BROWSER"
      : (st.accessState || (st.accessibility ? "CONNECTED" : (st.accessibilityEnabledInSettings ? "ENABLED_BUT_NOT_CONNECTED" : "DISABLED_OR_RESTRICTED")));
    const isConnected = state === "CONNECTED";
    const isEnabledNotConn = state === "ENABLED_BUT_NOT_CONNECTED";
    const badgeCls = isConnected ? "ok" : (isEnabledNotConn ? "warn" : "err");
    const badgeTxt = isConnected
      ? "🟢 CONNECTED"
      : (isEnabledNotConn
          ? "🟡 NOT CONNECTED (OFF → ON karo)"
          : (state === "WEB_BROWSER" ? "🌐 Web Browser Preview" : "🔴 NOT CONNECTED (Restricted / OFF)"));
    const micGranted = st.native ? !!st.micGranted : !!(window.MiniVoice && window.MiniVoice.supported());
    const batOk = st.native ? (st.batteryUnrestricted === true) : true;
    const callMe = (S && S.cfg && S.cfg.callMe) || "Boss";

    const step1Html = '<div class="mw-card"><h4>1️⃣ Mic Permission ' +
      '<span class="mw-badge ' + (micGranted ? 'ok' : 'err') + '" style="margin:0;padding:2px 8px;font-size:11px">' + (micGranted ? 'Granted ✅' : 'Not Granted ❌') + '</span></h4>' +
      '<div class="mw-step">' + (micGranted ? 'Mic permission ready hai — Mini aapki awaaz sun sakti hai.' : 'Mini ko aapki awaaz sunne ke liye Microphone permission chahiye.') + '</div>' +
      (st.native && !micGranted ? '<div class="mw-btns"><button type="button" class="prim" id="mwMicPerm">🎤 Mic Permission Allow karo</button></div>' : '') +
      '</div>';

    const step2Html = '<div class="mw-card"><h4>2️⃣ Accessibility Service ' +
      '<span class="mw-badge ' + badgeCls + '" style="margin:0;padding:2px 8px;font-size:11px">' + (isConnected ? 'CONNECTED' : 'NOT CONNECTED') + '</span></h4>' +
      '<div class="mw-step">' +
      (isConnected
        ? 'Accessibility CONNECTED hai ✅. YouTube/Vanced autoplay, screen video play, aur Instagram/WhatsApp DM sab ready hai.'
        : (isEnabledNotConn
            ? 'Accessibility Settings me ON dikh rahi hai par connect nahi hui. Jarvis ko ek baar OFF karke phir ON karo.'
            : (st.native
                ? 'Accessibility abhi OFF ya restricted hai. Pehle Step 3 me Restricted Settings allow karo, phir yahan Jarvis ON karo.'
                : 'Accessibility Android APK me live CONNECTED / NOT CONNECTED dikhati hai.'))) +
      '</div>' +
      (st.native ? '<div class="mw-btns"><button type="button" class="' + (isEnabledNotConn ? 'prim' : '') + '" id="mwAcc">♿ Accessibility kholo (Jarvis ON / OFF→ON)</button>' +
        (st.hasWriteSecureSettings && !isConnected ? '<button type="button" class="prim" id="mwRec">⚡ Auto-Recover Accessibility (ADB)</button>' : '') +
        '</div>' : '') +
      '</div>';

    const step3Html = '<div class="mw-card"><h4>3️⃣ Restricted Settings Help (Android 13+)</h4>' +
      '<div class="mw-step">App Info kholo → upar right me <b>three dots (⋮)</b> dabao → <b>Allow restricted settings</b> dabao → phir Step 2 me Jarvis ON karo.</div>' +
      '<div class="mw-note">⚠️ Har naya APK install karne ke baad Android Restricted Settings reset kar deta hai, isliye ek baar dobara allow karna padta hai.</div>' +
      (st.native ? '<div class="mw-btns"><button type="button" class="' + (state === "DISABLED_OR_RESTRICTED" ? 'prim' : '') + '" id="mwAppInfo">🔒 App Info kholo (Allow restricted settings)</button></div>' : '') +
      '</div>';

    const step4Html = '<div class="mw-card"><h4>4️⃣ Battery Optimization ' +
      '<span class="mw-badge ' + (batOk ? 'ok' : 'warn') + '" style="margin:0;padding:2px 8px;font-size:11px">' + (batOk ? 'Unrestricted ✅' : 'Restricted ⚠️') + '</span></h4>' +
      '<div class="mw-step">' + (batOk ? 'Battery Unrestricted set hai — Android Mini ki service background me kill nahi karega.' : 'Battery ko Unrestricted par set karo taaki Android background me Accessibility disconnect na kare.') + '</div>' +
      (st.native ? '<div class="mw-btns"><button type="button" id="mwBat">🔋 Battery Unrestricted karo</button></div>' : '') +
      '</div>';

    const step5Html = '<div class="mw-card"><h4>5️⃣ Tiny Voice Test ("bolo: hello mini")</h4>' +
      '<div class="mw-step">Neeche dabao aur bolo <b>"hello mini"</b> — check karte hain ki mic aur awaaz dono sahi chal rahe hain.</div>' +
      '<div class="mw-note" id="mwVoiceRes" style="display:none"></div>' +
      '<div class="mw-btns"><button type="button" class="prim" id="mwVoiceTest">🎙️ Voice Test: "hello mini" bolo</button></div>' +
      '</div>';

    const adbHtml = '<div class="mw-card"><h4>💻 Optional ADB Auto-Recovery</h4>' +
      '<div class="mw-step">Zero re-toggle ke liye PC se ek baar ye command chalayein:</div>' +
      '<code class="mw-code">adb shell pm grant com.studygame.jarvis android.permission.WRITE_SECURE_SETTINGS</code>' +
      '</div>';

    box.innerHTML = '<div class="mwhd"><button type="button" id="mwClose" aria-label="Band">←</button><h3>🛠️ Jarvis First-Run Setup</h3></div>' +
      '<div style="font-size:12px;opacity:.8">🏷️ Build: <b>' + tag + '</b>' + (st.sdk ? ' • Android SDK ' + st.sdk : '') + '</div>' +
      '<div class="mw-badge ' + badgeCls + '">Accessibility: ' + badgeTxt + '</div>' +
      step1Html + step2Html + step3Html + step4Html + step5Html +
      '<div class="mw-btns">' +
      '<button type="button" id="mwRef">🔄 Live Status Re-check karo</button>' +
      '<button type="button" id="mwDone">' + (isConnected ? '✅ Sab Ready, Chat par chalo' : 'Baad me karunga (Close)') + '</button>' +
      '</div>' +
      adbHtml;

    $q("#mwClose", box).onclick = closeSetupWizard;
    $q("#mwDone", box).onclick = closeSetupWizard;
    $q("#mwRef", box).onclick = () => { renderSetupWizard(); toastMsg("Live status refresh kiya 🔄"); };
    const bMic = $q("#mwMicPerm", box);
    if (bMic) bMic.onclick = () => {
      if (window.JarvisPhone && typeof window.JarvisPhone.requestMicPermission === "function") {
        window.JarvisPhone.requestMicPermission().then((r) => {
          toastMsg(r && r.granted ? "Mic permission mil gayi ✅" : "Mic permission allow nahi hui ❌");
          setTimeout(renderSetupWizard, 500);
        });
      }
    };
    const bApp = $q("#mwAppInfo", box);
    if (bApp) bApp.onclick = () => window.JarvisPhone.run("setup", "appinfo");
    const bAcc = $q("#mwAcc", box);
    if (bAcc) bAcc.onclick = () => window.JarvisPhone.run("setup", "accessibility");
    const bBat = $q("#mwBat", box);
    if (bBat) bBat.onclick = () => window.JarvisPhone.run("setup", "battery");
    const bRec = $q("#mwRec", box);
    if (bRec) bRec.onclick = () => {
      window.JarvisPhone.run("recoverAccessibility", "");
      toastMsg("Auto-recover bheja gaya, 2s me re-check ho raha hai ⚡");
      setTimeout(renderSetupWizard, 1800);
    };
    const bVoice = $q("#mwVoiceTest", box);
    const vRes = $q("#mwVoiceRes", box);
    if (bVoice && vRes) bVoice.onclick = () => {
      const V = window.MiniVoice;
      vRes.style.display = "block";
      if (!V || !V.supported()) {
        vRes.textContent = "❌ Mic support nahi mila: " + micWhy();
        return;
      }
      bVoice.disabled = true;
      bVoice.textContent = "🎤 Sun rahi hoon... 'hello mini' bolo";
      vRes.textContent = "🎤 Sun rahi hoon... bolo: hello mini";
      V.listen({
        lang: ttsCfg().mic || "hi-IN",
        onInterim: (t) => { vRes.textContent = "🎤 Suna: \"" + t + "\""; },
        onEnd: ({ text, error }) => {
          bVoice.disabled = false;
          bVoice.textContent = "🎙️ Voice Test: \"hello mini\" bolo";
          const heard = String(text || "").trim();
          if (heard) {
            const matchedHello = /\b(hello|hi|hey|halo|mini|jarvis)\b/i.test(heard);
            vRes.textContent = matchedHello
              ? "✅ Voice Test Pass! Suna: \"" + heard + "\" — Mini taiyaar hai!"
              : "✅ Mic kaam kar raha hai! Suna: \"" + heard + "\" (ab 'hello mini' ya koi command try karo)";
            speak("Hello " + callMe + "! Aapki awaaz bilkul clear sunai di.");
          } else {
            const exactReason = error === "not-allowed"
              ? "Mic permission band hai — Step 1 se allow karo."
              : (error === "no-speech" ? "Koi awaaz nahi aayi — thoda paas se 'hello mini' bolo." : "Mic start nahi hua (" + (error || "unknown") + ").");
            vRes.textContent = "❌ " + exactReason;
          }
        }
      });
    };
  }
  function openSetupWizard(force) {
    if (!isDev()) return;
    open();
    if (!el.wiz) return;
    el.wiz.classList.add("show");
    el.wiz.scrollTop = 0;
    renderSetupWizard();
    if (force) ls.set(WKEY, true);
  }
  async function maybeAutoShowSetupWizard() {
    try {
      if (!window.JarvisPhone || !window.JarvisPhone.isNative || !window.JarvisPhone.isNative()) return;
      if (ls.get(WKEY, false)) return;
      const st = await window.JarvisPhone.status();
      const state = st && (st.accessState || (st.accessibility ? "CONNECTED" : "DISABLED_OR_RESTRICTED"));
      if (state !== "CONNECTED") {
        openSetupWizard(false);
      }
    } catch (e) {}
  }
  function toastMsg(t) {
    if (el.app && el.app.classList.contains("show")) { miniToast(t); return; }
    if (typeof toast === "function") toast(t);
  }
  let mtT = null;
  function miniToast(t) {
    let b = $q("#miniToast", el.app); if (!b) { b = document.createElement("div"); b.id = "miniToast"; el.app.appendChild(b); }
    b.textContent = t; b.classList.add("on"); clearTimeout(mtT); mtT = setTimeout(() => b.classList.remove("on"), 3200);
  }
  // mic wale zaruri msg chat me bhi dikhao (taaki chhoot na jaye)
  function micSay(t) { try { bubble({ from: "her", text: t, ts: Date.now() }, true); } catch (e) {} toastMsg(t); }
  function clearHistory() { ls.set(HKEY, []); if (el.msgs) el.msgs.innerHTML = ""; bubble({ from: "her", text: "History saaf ✨ ab fresh start " + S.cfg.callMe + "!", ts: Date.now() }, true); return true; }

  /* ------------------------------ build UI ------------------------------ */
  function injectCss() { let st = document.getElementById("miniCss"); if (!st) { st = document.createElement("style"); st.id = "miniCss"; document.head.appendChild(st); } st.textContent = mkCss(); }
  /* Mini ka apna DP: user photo bheje to yahin save hota hai (sirf localStorage) */
  function loadAvatar() { const u = ls.get(AKEY, null); AVATAR = typeof u === "string" && u.indexOf("data:image/") === 0 ? u : AVATAR0; }
  function applyAvatar() { loadAvatar(); injectCss(); document.querySelectorAll("#miniApp .hd img, #miniRow img").forEach((i) => { i.src = AVATAR; }); }
  function setOwnDp(u) { ls.set(AKEY, u); applyAvatar(); }
  function resetOwnDp() { try { localStorage.removeItem(AKEY); } catch (e) {} applyAvatar(); }
  let wantDp = false;
  const isSelfDp = (t) => { t = String(t || "").toLowerCase(); return !/\bbots?\b/.test(t) && /\b(dp|photo|pic|pics|image|profile|avatar)\b/.test(t) && /\b(laga|lagao|lagalo|lga|set|badal|badlo|change|rakh|use)/.test(t) && (/\b(apna|apni|apne|khud|tum|tumhara|tera|your|own|self|mini)\b/.test(t) || t.indexOf(String(S && S.cfg.name || "mini").toLowerCase()) >= 0); };
  const isResetDp = (t) => /\b(original|purana|default|reset)\b.*\b(dp|photo|pic)\b|\b(dp|photo|pic)\b.*\b(reset|default|original)\b/.test(String(t || "").toLowerCase()) && !/\bbots?\b/.test(String(t || "").toLowerCase());
  function build() {
    if (document.getElementById("miniApp")) return;
    injectCss();
    const app = document.createElement("div"); app.id = "miniApp";
    app.innerHTML = '<div class="hd"><img src="' + AVATAR + '" alt=""><div class="t"><b id="miniName"></b><small id="miniSub"></small></div><button id="miniVol" title="Auto-read">🔇</button><button id="miniSetBtn" title="Settings">⚙️</button><button id="miniClose" title="Band">✕</button></div>' +
      '<div id="miniMsgs"></div><div id="miniChips"></div><div id="miniPrev"></div>' +
      '<div id="miniIn"><button id="miniAtt" title="Photo attach">📎</button><button id="miniGiftBtn" title="Mini ko gift do">🎁</button><button id="miniMic" title="Bolo (tap) · Voice mode (lamba dabao)">🎤</button><input type="text" id="miniText" placeholder="Mini se kuch bhi bolo..." autocomplete="off" enterkeyhint="send"><button class="send" id="miniSend">➤</button><input type="file" id="miniFile" accept="image/*" multiple hidden></div>' +
      '<div id="miniSet"></div><div id="miniWiz"></div>';
    document.body.appendChild(app);
    el = { app, msgs: $q("#miniMsgs", app), chips: $q("#miniChips", app), prev: $q("#miniPrev", app), set: $q("#miniSet", app), wiz: $q("#miniWiz", app), text: $q("#miniText", app) };
    [["🏆 Top 5", "top 5 kaun"], ["🤖 Bots status", "bots online"], ["🎁 Gifts", "aaj kitne gift mile"], ["📊 Daily report", "daily report do"], ["📝 Notes", "notes dikhao"], ["⚙️ Controls", "help"], ["🎨 Bot Studio", "bot studio kholo"]].forEach((c) => {
      const b = document.createElement("button"); b.textContent = c[0]; b.onclick = () => send(c[1]); el.chips.appendChild(b);
    });
    const vol = $q("#miniVol", app), paintVol = () => { vol.textContent = ttsCfg().auto ? "🔊" : "🔇"; };
    vol.onclick = () => { const c = ttsCfg(); c.auto = !c.auto; ls.set(TKEY, c); paintVol(); if (c.auto) speak("Ab main bol kar jawab dungi"); else stopSpeak(); }; paintVol();
    $q("#miniClose", app).onclick = () => close(); $q("#miniSetBtn", app).onclick = openSettings;
    $q("#miniSend", app).onclick = () => { const v = el.text.value; el.text.value = ""; send(v); };
    el.text.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); const v = el.text.value; el.text.value = ""; send(v); } });
    $q("#miniAtt", app).onclick = () => $q("#miniFile", app).click();
    $q("#miniGiftBtn", app).onclick = openGiftSheet;
    (function () {
      const mic = $q("#miniMic", app); let t0 = 0;
      mic.addEventListener("pointerdown", () => { t0 = Date.now(); });
      mic.addEventListener("pointercancel", () => { t0 = 0; });
      mic.addEventListener("contextmenu", (e) => e.preventDefault());
      mic.addEventListener("click", () => { const held = t0 ? Date.now() - t0 : 0; t0 = 0; if (held >= 650) toggleVoiceMode(); else tapMic(); });   // click = har device par bharosemand; lamba dabao = voice mode
    })();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { voiceMode = false; stopMic(); }
      else if (el.wiz && el.wiz.classList.contains("show")) { renderSetupWizard(); }
    });
    $q("#miniFile", app).onchange = async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 30); e.target.value = "";
      let anim = 0;
      for (const f of files) {
        const u = await prepImage(f); if (!u) continue; pendingImgs.push(u);
        const m = await frameMeta(f); if (m) await probeHosted(m); if (m) { (window.__miniImgMeta = window.__miniImgMeta || {})[u] = m; if (m.animated) anim++; }
      }
      pendingImgs = pendingImgs.slice(0, 30); renderPrev();
      if (wantDp && pendingImgs.length) { send("apna dp laga lo"); return; }
      if (anim) toastMsg("🎞️ " + anim + " animated frame ready — bolo: ‘store pe add karo naam X price 150’");
      else if (pendingImgs.length) toastMsg("📷 " + pendingImgs.length + " photo ready — ab bolo kya karna hai");
    };
    // purani history dikhao
    hist().slice(-40).forEach((m) => bubble(m, true));
    if (!hist().length) bubble({ from: "her", text: "Hii " + S.cfg.callMe + " 💖 main " + S.cfg.name + " hoon, aapki assistant. Ranking, bots, gifts, notes — sab sambhalti hoon. Naya kuch sikhana ho to 'seekh: sawal = jawab' likho 🧠", ts: Date.now() }, false);
    updateHeader();
  }
  function open() {
    if (!isDev()) return; build(); el.app.classList.add("show"); markUnread(false); if (!pushed) { try { history.pushState({ mini: 1 }, ""); pushed = true; } catch (e) {} } updateHeader();
    setTimeout(() => { try { el.text.focus(); } catch (e) {} }, 150);
    try { const fu = window.AssistantBrain.followups ? window.AssistantBrain.followups(S, env) : []; if (fu.length) herSay({ bubbles: fu, cards: [] }); } catch (e) {}
    if (S && S.lastChallenge && !S.lastChallenge.asked && Date.now() - S.lastChallenge.ts > 60 * 1000 && Date.now() - S.lastChallenge.ts < 6 * 3600 * 1000) {
      S.lastChallenge.asked = true;
      herSay({ bubbles: ["Game kaisa raha? 😏 kaun jeeta? ‘main jeet gaya’ ya ‘haar gaya’ bol do, score likh leti hoon 📝"], cards: [] });
    }
    if (ls.get(RKEY, "") !== today()) { ls.set(RKEY, today()); const r = window.AssistantBrain.reply("daily report do", S, env, {}); herSay({ bubbles: ["Good " + (new Date().getHours() < 12 ? "morning" : "day") + " " + S.cfg.callMe + " ☀️ aaj ka report taiyaar hai:"].concat(r.bubbles.slice(1)), cards: r.cards, actions: [] }); }
    maybeAutoShowSetupWizard();
  }
  function close(fromPop) {
    voiceMode = false; stopMic(); stopSpeak(); closeSettings(); if (el.wiz) el.wiz.classList.remove("show"); if (el.app) el.app.classList.remove("show");
    if (fromPop !== true && pushed) { pushed = false; try { history.back(); } catch (e) {} }
    pushed = false;
  }
  window.addEventListener("popstate", () => {
    if (!pushed) return; pushed = false;
    if (el.wiz && el.wiz.classList.contains("show")) { closeSetupWizard(); try { history.pushState({ mini: 1 }, ""); pushed = true; } catch (e) {} }
    else if (el.set && el.set.classList.contains("show")) { closeSettings(); try { history.pushState({ mini: 1 }, ""); pushed = true; } catch (e) {} }
    else close(true);
  });
  function say(text) { if (!isDev()) return; build(); bubble({ from: "her", text, ts: Date.now() }); if (!el.app.classList.contains("show")) { markUnread(true); toastMsg("💖 " + S.cfg.name + ": " + String(text).slice(0, 40)); } }
  function markUnread(on) { const f = $q("#miniFab"), r = $q("#miniRow"); if (f) f.classList.toggle("has", !!on); if (r) r.classList.toggle("has", !!on); }

  /* ---------------- chat list mein pinned entry + floating button ---------------- */
  function decorateRow() {
    const list = document.getElementById("chatList"); if (!list || !isDev()) return;
    let row = document.getElementById("miniRow");
    if (row && row.parentNode === list && list.firstChild === row) { $q("b", row).textContent = "💖 " + S.cfg.name; return; }
    if (row) row.remove();
    row = document.createElement("div"); row.id = "miniRow";
    row.innerHTML = '<img src="' + AVATAR + '" alt=""><div><b>💖 ' + S.cfg.name + '</b><small>Developer assistant • sirf aapke liye</small></div><span class="dot"></span>';
    row.onclick = open; list.insertBefore(row, list.firstChild);
  }
  function applyFab() {
    const ui = ls.get(UKEY, { fab: false }); let f = $q("#miniFab");
    if (ui.fab !== true) { if (f) f.remove(); return; }
    if (f || !isDev()) return;
    f = document.createElement("button"); f.id = "miniFab"; f.title = "Mini"; f.innerHTML = '<span class="dot"></span>'; f.onclick = open; document.body.appendChild(f);
  }
  function wrapRenderChats() {
    if (typeof window.renderChats !== "function" || window.renderChats.__mini) return;
    const orig = window.renderChats;
    const w = function () { const r = orig.apply(this, arguments); try { decorateRow(); } catch (e) {} return r; };
    w.__mini = true; w.__orig = orig; window.renderChats = w;
  }

  /* --------------------------- boot / dev gate --------------------------- */
  function start() {
    if (started) return;
    const B = window.AssistantBrain, D = window.AssistantData; if (!B || !D) return;
    env = D.makeEnv(); S = B.createSession(env); started = true;
    window.Assistant = { open, close, say, openSettings, openSetupWizard, clearHistory, send: (t) => send(t),
      // headphone trigger: Mini kholo aur ek baar sunna shuru karo (sirf developer ke liye)
      listen: () => { if (!isDev()) return false; open(); setTimeout(() => { try { startMic(); } catch (e) {} }, 300); return true; },
      get version() { return 1; } };
    loadAvatar(); injectCss(); wrapRenderChats(); applyFab(); decorateRow(); syncNativePrefs();
  }
  function stop() {
    if (!started) return; started = false;
    ["miniApp", "miniFab", "miniRow", "miniCss"].forEach((id) => { const n = document.getElementById(id); if (n) n.remove(); });
    if (window.renderChats && window.renderChats.__orig) window.renderChats = window.renderChats.__orig;
    delete window.Assistant; el = {};
  }
  function tick() { try { if (isDev()) { start(); wrapRenderChats(); decorateRow(); applyFab(); } else stop(); } catch (e) {} }
  setInterval(tick, 1500);
  if (document.readyState !== "loading") setTimeout(tick, 800); else document.addEventListener("DOMContentLoaded", () => setTimeout(tick, 800));
})();
