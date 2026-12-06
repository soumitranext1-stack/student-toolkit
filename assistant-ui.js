/* =====================================================================
   assistant-ui.js  —  Mini (developer-only assistant) ka chat UI
   • Sirf isDevSession() true ho tab render hota hai; warna window.Assistant undefined
   • Offline: koi network call nahi, Firestore mein kuch nahi (history sirf localStorage)
   ===================================================================== */
"use strict";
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
  #miniSet button{padding:9px 12px;border-radius:10px;border:1px solid var(--mline);background:var(--mcard);color:var(--mfg);cursor:pointer}#miniSet button.p{background:#8f6bff;color:#fff;border:0}`;

  /* ---------------------------- awaaz (read aloud) ---------------------------- */
  const TKEY = "sg_asst_tts";
  const ttsCfg = () => Object.assign({ auto: false, lang: "en-IN" }, ls.get(TKEY, {}));
  function stopSpeak() { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} }
  function speak(text) {
    try {
      const ss = window.speechSynthesis; if (!ss) { toastMsg("Is browser me awaaz support nahi"); return; }
      ss.cancel();
      const clean = String(text || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/[*_`#~]/g, "").replace(/\s+/g, " ").trim();
      if (!clean) return;
      const lang = ttsCfg().lang, u = new SpeechSynthesisUtterance(clean); u.lang = lang; u.rate = 1; u.pitch = 1.12;
      const vs = ss.getVoices() || []; const v = vs.find((x) => x.lang === lang && /female|woman/i.test(x.name)) || vs.find((x) => x.lang === lang) || vs.find((x) => x.lang.indexOf(lang.slice(0, 2)) === 0);
      if (v) u.voice = v; ss.speak(u);
    } catch (e) {}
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
    (c.rows || []).forEach((r) => {
      const row = document.createElement("div"); row.className = "mr";
      if (c.type === "rank") { const a = document.createElement("span"); a.textContent = r.medal; const b = document.createElement("span"); b.textContent = r.name; const v = document.createElement("span"); v.className = "v"; v.textContent = r.val; row.append(a, b, v); }
      else row.textContent = r;
      d.appendChild(row);
    });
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

  /* ------------------------------ free AI (Gemini) ------------------------------
     Brain jab "samajh nahi aaya" bole tabhi AI se puchta hai. Key sirf is phone ke
     localStorage mein rehti hai (export/backup mein nahi jaati). Key na ho to purana behaviour. */
  const AIKEY = "sg_asst_ai";
  const aiCfg = () => { const c = Object.assign({ key: "", model: "", on: true, mode: "online", local: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC" }, ls.get(AIKEY, {})); if (c.model === "gemini-flash-latest" || c.model === "gemini-2.5-flash") { c.model = ""; c.picked = false; } return c; };
  const aiReady = () => { const c = aiCfg(); return c.on && (c.mode === "local" || !!c.key); };
  /* ---- Local AI: phone ke andar chalta hai (WebLLM + WebGPU). Model ek baar download hota hai, phir offline ---- */
  let localEng = null, localLoading = null;
  async function loadLocal(onProg) {
    if (localEng) return localEng; if (localLoading) return localLoading;
    localLoading = (async () => {
      if (!navigator.gpu) throw new Error("Is phone/browser me WebGPU nahi hai (Chrome update karo)");
      const w = await import("https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/+esm");
      localEng = await w.CreateMLCEngine(aiCfg().local, { initProgressCallback: (r) => { if (onProg) onProg(r); } });
      return localEng;
    })();
    try { return await localLoading; } catch (e) { localEng = null; throw e; } finally { localLoading = null; }
  }
  function persona() {
    const flirty = S.cfg.flirtOn && S.cfg.intensity !== "low";
    return "Tum '" + S.cfg.name + "' ho, ek pyari, smart, mazaakiya Hinglish (Roman Hindi + English) bolne wali girl assistant. Owner ko '" + S.cfg.callMe + "' bulati ho. " +
      (flirty ? "Tum flirty, playful aur romantic andaaz me baat karti ho — teasing, compliments, cute nakhre, emoji. Limit me raho: pyaar bhari filmy baatein theek hain, par explicit/gandi baatein nahi. " : "Tum dost jaisi baat karti ho. ") +
      "Jawab chhote (2-4 line) do, bilkul insaan jaisa, bina lecture ya disclaimer ke. Pata na ho to seedha bolo. Owner ke Study Game app ke andar ke features (gifts kaise bhejte, buttons kahan) ke baare me andaza mat lagao; sirf itna batao jo pakka pata ho.";
  }
  async function askAI(text) {
    const c = aiCfg(); if (!c.on || (c.mode !== "local" && !c.key)) return null;
    const facts = (S.facts || []).slice(-15).map((f) => "- " + f.text).join("\n");
    const taught = (S.taught || []).slice(-15).map((t) => "- " + t.q + " => " + t.a).join("\n");
    const sys = persona() +
      (facts ? "\nOwner ne ye yaad karwaya:\n" + facts : "") + (taught ? "\nOwner ne ye sikhaya:\n" + taught : "");
    const past = hist().slice(-8).filter((m) => m.text && !m.card).map((m) => ({ role: m.from === "me" ? "user" : "model", parts: [{ text: String(m.text).slice(0, 400) }] }));
    while (past.length && past[0].role !== "user") past.shift();
    const contents = past.concat([{ role: "user", parts: [{ text }] }]);
    if (c.mode === "local") {
      try {
        const eng = await loadLocal(null);
        const msgs = [{ role: "system", content: persona() + (facts ? "\nOwner ne ye yaad karwaya:\n" + facts : "") }].concat(past.map((m) => ({ role: m.role === "model" ? "assistant" : "user", content: m.parts[0].text })), [{ role: "user", content: text }]);
        const r = await eng.chat.completions.create({ messages: msgs, max_tokens: 200, temperature: 0.9 });
        const o = r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content;
        return o ? { text: o.trim() } : { err: "local AI ne jawab nahi diya" };
      } catch (e) { return { err: "local AI: " + String(e.message || e).slice(0, 80) }; }
    }
    const payload = JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { maxOutputTokens: 800, temperature: 0.8 } });
    const BASE = "https://generativelanguage.googleapis.com/v1beta/";
    const call = async (url, opts, ms) => { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms); try { return await fetch(url, Object.assign({ signal: ctl.signal }, opts)); } finally { clearTimeout(to); } };
    const hdr = { "Content-Type": "application/json", "x-goog-api-key": c.key };
    // Google se available models ki list maango, sabse naya (stable) Flash chuno — purane model band hote rehte hain
    const pickModels = async () => {
      const r = await call(BASE + "models?pageSize=200", { headers: hdr }, 15000); if (!r.ok) return [];
      const j = await r.json(), arr = [];
      (j.models || []).forEach((m) => {
        const n = String(m.name || "").replace("models/", ""), ok = (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0;
        if (!ok || !/^gemini-/.test(n) || !/flash/.test(n) || /image|tts|live|audio|thinking|embedding|robotics|computer|learnlm/.test(n)) return;
        const v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]); arr.push({ n, sc: v * 10 - (/preview|exp/.test(n) ? 3 : 0) - (/lite/.test(n) ? 4 : 0) - (/-\d{3}$/.test(n) ? 0.5 : 0) });
      });
      return arr.sort((x, y) => y.sc - x.sc).map((x) => x.n);
    };
    const gen = (model) => call(BASE + "models/" + encodeURIComponent(model) + ":generateContent", { method: "POST", headers: hdr, body: payload }, 25000);
    const errOf = async (r) => { const e = await r.text().catch(() => ""); let m = ""; try { m = JSON.parse(e).error.message || ""; } catch (x) {} return "AI error " + r.status + (m ? ": " + m.slice(0, 110) : ""); };
    try {
      let list = c.picked && c.alts && c.alts.length ? c.alts : null;
      if (!list) { list = await pickModels(); if (list.length) ls.set(AIKEY, Object.assign(aiCfg(), { model: list[0], alts: list.slice(0, 6), picked: true })); else list = ["gemini-flash-latest"]; }
      let r = null, tried = 0;
      for (let i = 0; i < list.length && tried < 4; i++) {
        tried++; r = await gen(list[i]);
        if (r.status === 503 || r.status === 500) { await sleep(1500); r = await gen(list[i]); }          // bhid: ek baar dobara
        if (r.ok) { if (i > 0) ls.set(AIKEY, Object.assign(aiCfg(), { model: list[i] })); break; }
        if (r.status === 404 && i === 0 && c.picked) { const fresh = await pickModels(); if (fresh.length && fresh[0] !== list[0]) { list = fresh; ls.set(AIKEY, Object.assign(aiCfg(), { model: fresh[0], alts: fresh.slice(0, 6), picked: true })); i = -1; tried = 0; continue; } }
        if (![404, 500, 503].includes(r.status)) break;                                                         // key/limit ka masla: doosra model bekaar
      }
      if (!r.ok) { if (r.status === 429) return { err: "free limit khatam, thodi der baad try karo" }; return { err: await errOf(r) }; }
      const j = await r.json(); const t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
      const out = t ? t.filter((x) => !x.thought).map((x) => x.text || "").join("").trim() : ""; return out ? { text: out } : { err: "AI ne jawab nahi diya" };
    } catch (e) { return { err: e.name === "AbortError" ? "AI ne der kar di" : "internet/AI nahi mila (" + String(e.message || e).slice(0, 40) + ")" }; }
  }

  /* ------------------------------ sending ------------------------------ */
  async function herSay(res) {
    for (const b of res.bubbles) {
      for (const part of splitLong(b)) { showTyping(true); await sleep(rnd(500, 1300)); showTyping(false); bubble({ from: "her", text: part, ts: Date.now() }); if (ttsCfg().auto) speak(part); }
    }
    for (const c of res.cards) bubble({ from: "her", card: c, ts: Date.now() });
    (res.actions || []).forEach((a) => { if (a.type === "remind") window.AssistantData.act.remind(a.ms, a.text); });
    updateHeader();
  }
  /* Brain ko sirf kaam (rank, bots, gifts...) sambhalne do; baatcheet / unknown AI ko do */
  function wantsAI(intents) {
    intents = intents || []; if (intents.indexOf("unknown") >= 0) return true;
    const B = window.AssistantBrain, keep = ["greet", "ack", "thanks", "bye"];
    const ids = intents.filter((i) => B.groupOf && B.groupOf(i));
    if (!ids.length || ids.some((i) => keep.indexOf(i) >= 0)) return false;
    return ids.every((i) => { const g = B.groupOf(i); return g === "talk" || g === "flirt"; });
  }
  async function send(text) {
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
    let res;
    try { res = window.AssistantBrain.reply(text, S, env, { images: imgs.map((x) => x) }); }
    catch (e) { res = { bubbles: ["Oops 🙈 kuch gadbad: " + String(e.message || e).slice(0, 50)], cards: [], actions: [] }; }
    try {
      if (text && aiReady() && wantsAI(res.intents)) {
        showTyping(true); const ai = await askAI(text); showTyping(false);
        if (ai && ai.text) res = { bubbles: [ai.text], cards: [], actions: [] };
        else if (ai && ai.err) res.bubbles.push("🤖 AI: " + ai.err);
      }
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
      '<label>🧠 AI type</label><select id="mAm"><option value="online">Online (Gemini free key)</option><option value="local">Local — phone ke andar (offline)</option></select>' +
      '<label>📱 Local model (ek baar download)</label><select id="mAl"><option value="Qwen2.5-0.5B-Instruct-q4f16_1-MLC">Chhota ~0.4GB (tez, kam smart)</option><option value="Qwen2.5-1.5B-Instruct-q4f16_1-MLC">Medium ~1GB (balanced)</option><option value="Llama-3.2-3B-Instruct-q4f16_1-MLC">Bada ~2GB (smart, dheema)</option></select>' +
      '<div class="mrow"><button type="button" id="mAd">⬇️ Local model download/test</button></div><div id="mAs" style="font-size:12px;opacity:.8;margin-top:4px"></div>' +
      '<div class="mrow"><button type="button" id="mAt">🧪 AI test (key + online)</button></div><div id="mAr" style="font-size:12px;opacity:.9;margin-top:4px"></div>' +
      '<label>🤖 Free AI (Gemini) — key: aistudio.google.com/apikey</label><input type="text" id="mAk" placeholder="AIza... (khali = AI band)" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<select id="mAo" style="margin-top:6px"><option value="1">AI on (jab Mini ko samajh na aaye)</option><option value="0">AI off</option></select>' +
      '<label>🔊 Awaaz ki bhasha</label><select id="mTl"><option value="en-IN">English-India (Hinglish ke liye best)</option><option value="hi-IN">Hindi</option></select>' +
      '<label>📷 Mera DP</label><div class="mrow"><button id="mDp">📷 DP badlo</button><button id="mDr">♻️ Original DP</button></div><input type="file" id="mDf" accept="image/*" hidden>' +
      '<label>🧠 Backup buttons</label><div class="mrow"><button id="mEx">⬇️ Export</button><button id="mIm">⬆️ Import</button><button id="mCl">🧹 History saaf</button></div>' +
      '<div class="mrow"><button class="p" id="mOk">💾 Save</button><button id="mBk">← Wapas</button></div>';
    $q("#mTl", box).value = ttsCfg().lang;
    $q("#mAt", box).onclick = async () => {
      const r = $q("#mAr", box); const keep = ls.get(AIKEY, null);
      ls.set(AIKEY, Object.assign(aiCfg(), { key: $q("#mAk", box).value.trim(), mode: "online", on: true })); r.textContent = "Test chal raha hai...";
      const res = await askAI("Ek line me hi bolo"); if (keep === null) { try { localStorage.removeItem(AIKEY); } catch (e) {} } else ls.set(AIKEY, keep);
      r.textContent = res && res.text ? "✅ Chal raha hai: " + res.text.slice(0, 80) + " (ab Save dabao)" : "❌ " + ((res && res.err) || "key khali hai");
    };
    const ac = aiCfg(); $q("#mAm", box).value = ac.mode; $q("#mAl", box).value = ac.local;
    $q("#mAd", box).onclick = async () => {
      const st = $q("#mAs", box); ls.set(TKEY, Object.assign(ttsCfg(), { lang: $q("#mTl", box).value }));
      ls.set(AIKEY, Object.assign(aiCfg(), { local: $q("#mAl", box).value })); localEng = null;
      try { st.textContent = "Shuru..."; await loadLocal((r) => { st.textContent = (r.text || "loading").slice(0, 90) + (r.progress != null ? " " + Math.round(r.progress * 100) + "%" : ""); }); st.textContent = "✅ Local AI ready — ab Mode 'Local' chuno aur Save dabao"; }
      catch (e) { st.textContent = "❌ " + String(e.message || e).slice(0, 100); }
    }; $q("#mAk", box).value = ac.key; $q("#mAo", box).value = ac.on ? "1" : "0";
    $q("#mS1", box).value = S.cfg.name; $q("#mS2", box).value = S.cfg.callMe; $q("#mS3", box).value = S.cfg.flirtOn ? "1" : "0";
    $q("#mS4", box).value = S.cfg.intensity; $q("#mS5", box).value = ui.fab === true ? "1" : "0";
    const B = window.AssistantBrain;
    $q("#mEx", box).onclick = () => { $q("#mS6", box).value = JSON.stringify({ v: 1, taught: S.taught, facts: S.facts, alias: S.alias, macros: S.macros, notes: S.notes, unknown: S.unknown, cfg: S.cfg }); };
    $q("#mIm", box).onclick = () => {
      try {
        const o = JSON.parse($q("#mS6", box).value); ["taught", "facts", "alias", "macros", "notes", "unknown"].forEach((k) => { if (Array.isArray(o[k])) { S[k] = o[k]; env.store.set(B.KEYS[k], S[k]); } });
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
      ls.set(AIKEY, Object.assign(aiCfg(), { key: $q("#mAk", box).value.trim(), on: $q("#mAo", box).value === "1", mode: $q("#mAm", box).value, local: $q("#mAl", box).value }));
      ls.set(UKEY, { fab: $q("#mS5", box).value === "1" }); applyFab(); updateHeader(); decorateRow(); closeSettings(); toastMsg("Settings save ✅");
    };
  }
  function closeSettings() { if (el.set) el.set.classList.remove("show"); }
  function toastMsg(t) { if (typeof toast === "function") toast(t); }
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
      '<div id="miniIn"><button id="miniAtt" title="Photo attach">📎</button><button id="miniGiftBtn" title="Mini ko gift do">🎁</button><input type="text" id="miniText" placeholder="Mini se kuch bhi bolo..." autocomplete="off" enterkeyhint="send"><button class="send" id="miniSend">➤</button><input type="file" id="miniFile" accept="image/*" multiple hidden></div>' +
      '<div id="miniSet"></div>';
    document.body.appendChild(app);
    el = { app, msgs: $q("#miniMsgs", app), chips: $q("#miniChips", app), prev: $q("#miniPrev", app), set: $q("#miniSet", app), text: $q("#miniText", app) };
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
    $q("#miniFile", app).onchange = async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 30); e.target.value = "";
      for (const f of files) { const u = await prepImage(f); if (u) pendingImgs.push(u); }
      pendingImgs = pendingImgs.slice(0, 30); renderPrev();
      if (wantDp && pendingImgs.length) { send("apna dp laga lo"); return; }
      if (pendingImgs.length) toastMsg("📷 " + pendingImgs.length + " photo ready — ab bolo kya karna hai");
    };
    // purani history dikhao
    hist().slice(-40).forEach((m) => bubble(m, true));
    if (!hist().length) bubble({ from: "her", text: "Hii " + S.cfg.callMe + " 💖 main " + S.cfg.name + " hoon, aapki assistant. Ranking, bots, gifts, notes — sab sambhalti hoon. Naya kuch sikhana ho to 'seekh: sawal = jawab' likho 🧠", ts: Date.now() }, false);
    updateHeader();
  }
  function open() {
    if (!isDev()) return; build(); el.app.classList.add("show"); markUnread(false); if (!pushed) { try { history.pushState({ mini: 1 }, ""); pushed = true; } catch (e) {} } updateHeader();
    setTimeout(() => { try { el.text.focus(); } catch (e) {} }, 150);
    if (ls.get(RKEY, "") !== today()) { ls.set(RKEY, today()); const r = window.AssistantBrain.reply("daily report do", S, env, {}); herSay({ bubbles: ["Good " + (new Date().getHours() < 12 ? "morning" : "day") + " " + S.cfg.callMe + " ☀️ aaj ka report taiyaar hai:"].concat(r.bubbles.slice(1)), cards: r.cards, actions: [] }); }
  }
  function close(fromPop) {
    stopSpeak(); closeSettings(); if (el.app) el.app.classList.remove("show");
    if (fromPop !== true && pushed) { pushed = false; try { history.back(); } catch (e) {} }
    pushed = false;
  }
  window.addEventListener("popstate", () => {
    if (!pushed) return; pushed = false;
    if (el.set && el.set.classList.contains("show")) { closeSettings(); try { history.pushState({ mini: 1 }, ""); pushed = true; } catch (e) {} }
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
    window.Assistant = { open, close, say, openSettings, clearHistory, send: (t) => send(t), get version() { return 1; } };
    loadAvatar(); injectCss(); wrapRenderChats(); applyFab(); decorateRow();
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
