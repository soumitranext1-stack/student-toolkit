"use strict";
/* =====================================================================
   STUDY GAME — PURE INVITE, REAL QR ENCODER (ISO/IEC 18004) & LANDING RULES
   - Zero DOM dependencies so node:test verifies every rule cleanly
   - Canonical public URL: https://soumitranext1-stack.github.io/student-toolkit/index.html
   ===================================================================== */

const InviteRules = (() => {
  const CANONICAL_APP_URL = 'https://soumitranext1-stack.github.io/student-toolkit/index.html';
  const PENDING_REF_KEY = 'sg_pending_ref_v1';
  const PENDING_REF_META_KEY = 'sg_pending_ref_meta_v1';
  const PENDING_ROOM_KEY = 'sg_pending_room_invite_v1';
  const DISMISSED_LANDING_PREFIX = 'sg_invite_landed_';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  /* ---------- Ref Code Sanitization & Generation ---------- */
  function sanitizeRefCode(raw) {
    const cleaned = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24);
    return cleaned.length >= 3 ? cleaned : '';
  }

  function generateNewInviteCode(prevCode, rng) {
    const prev = sanitizeRefCode(prevCode);
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let attempt = 0; attempt < 8; attempt++) {
      let out = 'SG';
      for (let i = 0; i < 6; i++) {
        const idx = Math.floor(Math.max(0, Math.min(0.999999, Number(rand()))) * CODE_ALPHABET.length);
        out += CODE_ALPHABET[idx];
      }
      if (out !== prev) return out;
    }
    return 'SG' + Date.now().toString(36).toUpperCase().slice(-6);
  }

  function buildCanonicalInviteUrl(refCode, opts) {
    const o = opts || {};
    const base = String(o.baseUrl || CANONICAL_APP_URL).split('#')[0].split('?')[0] || CANONICAL_APP_URL;
    const code = sanitizeRefCode(refCode);
    const params = [];
    if (code) params.push('ref=' + encodeURIComponent(code));
    if (o.room) params.push('room=' + encodeURIComponent(String(o.room).trim().toUpperCase()));
    if (o.party) params.push('party=' + encodeURIComponent(String(o.party).trim()));
    if (o.game) params.push('game=' + encodeURIComponent(String(o.game).trim().toLowerCase()));
    return params.length ? `${base}?${params.join('&')}` : base;
  }

  function buildInviteMessage(opts) {
    const o = opts || {};
    const code = sanitizeRefCode(o.code);
    const link = buildCanonicalInviteUrl(code, o);
    const senderRaw = String(o.senderName || '').trim();
    const sender = senderRaw && !/^guest\s/i.test(senderRaw) ? senderRaw : '';
    const headline = sender
      ? `Play Study Game with ${sender} ⚡🎮`
      : 'Play Study Game with me ⚡🎮';
    const lines = [
      headline,
      '🎙️ Voice Party Rooms, Ludo, Jackaroo, 8-Ball & Student Tools!'
    ];
    if (code) {
      lines.push(`🎁 Invite Code: ${code}`);
    }
    lines.push(`👉 Join & Install: ${link}`);
    const text = lines.join('\n');
    return {
      code,
      link,
      text,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}`,
      telegramUrl: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(headline + (code ? ` · Code: ${code}` : ''))}`
    };
  }

  /* ---------- Safe Ref Extraction & Persistence ---------- */
  function extractRefFromSearch(searchStr) {
    const raw = String(searchStr || '').trim();
    if (!raw) return '';
    try {
      const qs = raw.startsWith('?') ? raw.slice(1) : (raw.includes('?') ? raw.split('?')[1].split('#')[0] : raw);
      const sp = new URLSearchParams(qs);
      const candidate = sp.get('ref') || sp.get('invite') || sp.get('refCode') || '';
      return sanitizeRefCode(candidate);
    } catch {
      return '';
    }
  }

  function safeStorageGet(store, key) {
    try {
      return store && typeof store.getItem === 'function' ? store.getItem(key) : null;
    } catch {
      return null;
    }
  }

  function safeStorageSet(store, key, val) {
    try {
      if (store && typeof store.setItem === 'function') store.setItem(key, val);
    } catch {}
  }

  function safeStorageRemove(store, key) {
    try {
      if (store && typeof store.removeItem === 'function') store.removeItem(key);
    } catch {}
  }

  function savePendingRef(refCode, env) {
    const code = sanitizeRefCode(refCode);
    if (!code) return '';
    const e = env || {};
    const ss = e.sessionStorage !== undefined ? e.sessionStorage : (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    const lsStore = e.localStorage !== undefined ? e.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
    safeStorageSet(ss, PENDING_REF_KEY, code);
    safeStorageSet(lsStore, PENDING_REF_KEY, code);
    safeStorageSet(lsStore, PENDING_REF_META_KEY, JSON.stringify({ code, savedAt: Number(e.now || Date.now()) }));
    return code;
  }

  function readSavedRef(env) {
    const e = env || {};
    const ss = e.sessionStorage !== undefined ? e.sessionStorage : (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    const lsStore = e.localStorage !== undefined ? e.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
    const fromSession = sanitizeRefCode(safeStorageGet(ss, PENDING_REF_KEY));
    if (fromSession) {
      safeStorageSet(lsStore, PENDING_REF_KEY, fromSession);
      return fromSession;
    }
    const fromLocal = sanitizeRefCode(safeStorageGet(lsStore, PENDING_REF_KEY));
    if (fromLocal) {
      safeStorageSet(ss, PENDING_REF_KEY, fromLocal);
      return fromLocal;
    }
    return '';
  }

  function clearPendingRef(env) {
    const e = env || {};
    const ss = e.sessionStorage !== undefined ? e.sessionStorage : (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    const lsStore = e.localStorage !== undefined ? e.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
    safeStorageRemove(ss, PENDING_REF_KEY);
    safeStorageRemove(lsStore, PENDING_REF_KEY);
    safeStorageRemove(lsStore, PENDING_REF_META_KEY);
  }

  function captureAndPersistRefFromUrl(searchStr, env) {
    const urlRef = extractRefFromSearch(searchStr);
    if (urlRef) {
      savePendingRef(urlRef, env);
      return { code: urlRef, fromUrl: true };
    }
    const saved = readSavedRef(env);
    return { code: saved, fromUrl: false };
  }

  function shouldApplyRefToProfile(profile, pendingRef, ownCodes) {
    const code = sanitizeRefCode(pendingRef);
    if (!code || !profile) return { apply: false, reason: 'missing' };
    const existing = sanitizeRefCode(profile.referredBy);
    if (existing) return { apply: false, reason: 'already_referred', code: existing };
    const ownList = (Array.isArray(ownCodes) ? ownCodes : [ownCodes])
      .map(sanitizeRefCode)
      .filter(Boolean);
    if (ownList.includes(code)) return { apply: false, reason: 'self_ref' };
    return { apply: true, reason: 'ok', code };
  }

  /* ---------- Browser / In-App / Chrome / PWA Landing Helpers ---------- */
  function detectEnvironment(env) {
    const e = env || {};
    const ua = String(e.userAgent !== undefined ? e.userAgent : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
    const isIOS = /iphone|ipad|ipod/i.test(ua);
    const isAndroid = /android/i.test(ua);
    const isInAppBrowser = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Telegram|Snapchat|TikTok|MicroMessenger|; wv\)/i.test(ua)
      || (isAndroid && /Version\/\d+\.\d+/i.test(ua) && !/Chrome\/\d+/i.test(ua));
    const isChrome = /CriOS|Chrome\//i.test(ua) && !/Edg\/|OPR\/|SamsungBrowser|; wv\)/i.test(ua);
    const isStandalone = Boolean(
      e.isStandalone !== undefined
        ? e.isStandalone
        : (typeof window !== 'undefined' && (
            (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
            (window.navigator && window.navigator.standalone === true)
          ))
    );
    const isInstallable = Boolean(e.isInstallable);
    return { isIOS, isAndroid, isInAppBrowser, isChrome, isStandalone, isInstallable };
  }

  function buildOpenInChromeTarget(refCode, envOpts) {
    const o = envOpts || {};
    const canonicalUrl = buildCanonicalInviteUrl(refCode, o);
    const info = detectEnvironment(o);
    let href = canonicalUrl;
    let usesAndroidIntent = false;
    if (info.isAndroid && info.isInAppBrowser) {
      const stripped = canonicalUrl.replace(/^https?:\/\//i, '');
      href = `intent://${stripped}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(canonicalUrl)};end`;
      usesAndroidIntent = true;
    }
    return {
      canonicalUrl,
      href,
      usesAndroidIntent,
      openInNewTab: !usesAndroidIntent
    };
  }

  function detectInstallLandingState(envOpts) {
    const info = detectEnvironment(envOpts);
    if (info.isStandalone) {
      return {
        ...info,
        mode: 'installed',
        buttonLabel: 'App Installed ✅',
        helperText: 'You are running the installed Study Game app.',
        guideSteps: []
      };
    }
    if (info.isInstallable) {
      return {
        ...info,
        mode: 'prompt',
        buttonLabel: 'Download / Install App',
        helperText: '1-tap fast install — full-screen & instant launch.',
        guideSteps: []
      };
    }
    if (info.isIOS) {
      return {
        ...info,
        mode: 'guide',
        buttonLabel: 'Download / Install App',
        helperText: 'Tap for quick Add to Home Screen steps (Safari).',
        guideSteps: [
          'Open this link in Safari if you are in an in-app browser.',
          'Tap the Share icon (square with upward arrow) at the bottom.',
          'Scroll down and tap "Add to Home Screen", then tap "Add".'
        ]
      };
    }
    if (info.isInAppBrowser) {
      return {
        ...info,
        mode: 'guide',
        buttonLabel: 'Download / Install App',
        helperText: 'Open in Chrome first for 1-tap app install & Google login.',
        guideSteps: [
          'Tap "Open in Chrome" below (or copy link & paste in Chrome).',
          'In Chrome, tap the top-right ⋮ menu.',
          'Tap "Install app" or "Add to Home screen".'
        ]
      };
    }
    return {
      ...info,
      mode: 'guide',
      buttonLabel: 'Download / Install App',
      helperText: 'Tap for quick Add to Home Screen guide.',
      guideSteps: [
        'Open your browser menu (⋮ in Chrome/Android or install icon in desktop address bar).',
        'Tap "Install app" or "Add to Home screen".',
        'Confirm "Install" to add Study Game to your home screen.'
      ]
    };
  }

  /* =====================================================================
     PURE ISO/IEC 18004 QR CODE ENCODER (Byte Mode, EC Level M, V1–V10)
     - 100% offline, zero external API dependency, < 2ms runtime
     ===================================================================== */
  const QR_VERSIONS_M = [
    null,
    { v: 1,  size: 21, total: 26,  data: 16,  ecPerBlock: 10, blocks: [[1, 16]],          align: [] },
    { v: 2,  size: 25, total: 44,  data: 28,  ecPerBlock: 16, blocks: [[1, 28]],          align: [6, 18] },
    { v: 3,  size: 29, total: 70,  data: 44,  ecPerBlock: 26, blocks: [[1, 44]],          align: [6, 22] },
    { v: 4,  size: 33, total: 100, data: 64,  ecPerBlock: 18, blocks: [[2, 32]],          align: [6, 26] },
    { v: 5,  size: 37, total: 134, data: 86,  ecPerBlock: 24, blocks: [[2, 43]],          align: [6, 30] },
    { v: 6,  size: 41, total: 172, data: 108, ecPerBlock: 16, blocks: [[4, 27]],          align: [6, 34] },
    { v: 7,  size: 45, total: 196, data: 124, ecPerBlock: 18, blocks: [[4, 31]],          align: [6, 22, 38] },
    { v: 8,  size: 49, total: 242, data: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
    { v: 9,  size: 53, total: 292, data: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
    { v: 10, size: 57, total: 346, data: 216, ecPerBlock: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] }
  ];

  // GF(256) exp/log tables with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(dataBytes, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < dataBytes.length; i++) {
      const factor = dataBytes[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1];
      rem[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return Array.from(rem);
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(String(str || '')));
    }
    const out = [];
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
      else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
    }
    return out;
  }

  function chooseQrVersion(byteLen) {
    for (let v = 1; v < QR_VERSIONS_M.length; v++) {
      const spec = QR_VERSIONS_M[v];
      const countBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + byteLen * 8;
      if (neededBits <= spec.data * 8) return spec;
    }
    return null;
  }

  function encodeDataCodewords(bytes, spec) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    // Mode indicator: Byte = 0100
    pushBits(0b0100, 4);
    // Character count indicator: 8 bits for V1-V9, 16 bits for V10+
    pushBits(bytes.length, spec.v <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    // Terminator (up to 4 zero bits)
    const totalDataBits = spec.data * 8;
    const term = Math.min(4, totalDataBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    // Byte-align
    while (bits.length % 8 !== 0) bits.push(0);
    // Pack into bytes
    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }
    // Pad alternating 0xEC, 0x11
    let padToggle = 0;
    while (codewords.length < spec.data) {
      codewords.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }
    return codewords;
  }

  function interleaveBlocks(dataCodewords, spec) {
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    let maxDataLen = 0;
    for (const [count, len] of spec.blocks) {
      for (let i = 0; i < count; i++) {
        const blk = dataCodewords.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(blk);
        ecBlocks.push(rsComputeRemainder(blk, spec.ecPerBlock));
        if (len > maxDataLen) maxDataLen = len;
      }
    }
    const result = [];
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) result.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        result.push(ecBlocks[b][i]);
      }
    }
    return result;
  }

  function calcFormatBits(maskPattern) {
    // EC Level M = 00
    const data = (0b00 << 3) | (maskPattern & 7);
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function calcVersionBits(version) {
    let rem = version << 12;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
    }
    return (version << 12) | rem;
  }

  function applyMaskCondition(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function scorePenalty(modules) {
    const n = modules.length;
    let penalty = 0;
    // Rule 1: adjacent modules in row/col of same color
    for (let r = 0; r < n; r++) {
      let runColor = modules[r][0], runLen = 1;
      for (let c = 1; c < n; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runColor = modules[r][c];
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let runColor = modules[0][c], runLen = 1;
      for (let r = 1; r < n; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runColor = modules[r][c];
          runLen = 1;
        }
      }
    }
    // Rule 2: 2x2 blocks of same color
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }
    // Rule 3: finder-like 1:1:3:1:1 patterns
    const matchFinderLike = (arr, i) => {
      if (i + 10 >= arr.length) return false;
      const p1 = arr[i] === 1 && arr[i+1] === 0 && arr[i+2] === 1 && arr[i+3] === 1 && arr[i+4] === 1 && arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 0 && arr[i+8] === 0 && arr[i+9] === 0 && arr[i+10] === 0;
      const p2 = arr[i] === 0 && arr[i+1] === 0 && arr[i+2] === 0 && arr[i+3] === 0 && arr[i+4] === 1 && arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 1 && arr[i+8] === 1 && arr[i+9] === 0 && arr[i+10] === 1;
      return p1 || p2;
    };
    for (let r = 0; r < n; r++) {
      for (let c = 0; c <= n - 11; c++) {
        if (matchFinderLike(modules[r], c)) penalty += 40;
      }
    }
    const colArr = new Uint8Array(n);
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < n; r++) colArr[r] = modules[r][c];
      for (let r = 0; r <= n - 11; r++) {
        if (matchFinderLike(colArr, r)) penalty += 40;
      }
    }
    // Rule 4: balance of dark modules
    let dark = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (modules[r][c]) dark++;
    }
    const pct = (dark * 100) / (n * n);
    const k = Math.floor(Math.abs(pct - 50) / 5);
    penalty += k * 10;
    return penalty;
  }

  function buildQrMatrix(text) {
    const raw = String(text || CANONICAL_APP_URL);
    const bytes = utf8Bytes(raw);
    const spec = chooseQrVersion(bytes.length);
    if (!spec) {
      throw new Error('QR payload exceeds max supported length (213 bytes)');
    }
    const n = spec.size;
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));
    const base = Array.from({ length: n }, () => new Uint8Array(n));

    const setFunc = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= n || c >= n) return;
      base[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    // 1. Finder patterns + separators
    const drawFinder = (topR, leftC) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = topR + dr;
          const c = leftC + dc;
          if (r < 0 || c < 0 || r >= n || c >= n) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (isBorder || isCenter));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // 2. Alignment patterns
    const centers = spec.align;
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        const cr = centers[i];
        const cc = centers[j];
        // Skip overlaps with the 3 finder corners
        if ((i === 0 && j === 0) || (i === 0 && j === centers.length - 1) || (i === centers.length - 1 && j === 0)) {
          continue;
        }
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist === 0 || dist === 2);
          }
        }
      }
    }

    // 3. Timing patterns
    for (let i = 8; i < n - 8; i++) {
      const dark = i % 2 === 0;
      if (!isFunc[6][i]) setFunc(6, i, dark);
      if (!isFunc[i][6]) setFunc(i, 6, dark);
    }

    // 4. Reserve format information areas + fixed dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = n - 8; i < n; i++) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
    setFunc(n - 8, 8, true);

    // 5. Version information (V7+)
    if (spec.v >= 7) {
      const vBits = calcVersionBits(spec.v);
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = n - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // 6. Encode & interleave data + EC codewords
    const dataCw = encodeDataCodewords(bytes, spec);
    const fullCw = interleaveBlocks(dataCw, spec);
    const totalBits = fullCw.length * 8;

    // 7. Place data bits in zig-zag columns
    let bitIdx = 0;
    let upward = true;
    for (let rightCol = n - 1; rightCol >= 1; rightCol -= 2) {
      if (rightCol === 6) rightCol = 5;
      for (let step = 0; step < n; step++) {
        const r = upward ? (n - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = rightCol - dx;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (fullCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          base[r][c] = bit;
        }
      }
      upward = !upward;
    }

    const writeFormatBits = (grid, mask) => {
      const fBits = calcFormatBits(mask);
      // Bit 0 is LSB, bit 14 is MSB
      const bitAt = (k) => (fBits >>> k) & 1;
      // Copy 1: around top-left finder
      for (let i = 0; i <= 5; i++) grid[8][i] = bitAt(14 - i);
      grid[8][7] = bitAt(8);
      grid[8][8] = bitAt(7);
      grid[7][8] = bitAt(6);
      for (let i = 9; i <= 14; i++) grid[14 - i][8] = bitAt(14 - i);
      // Copy 2: bottom-left & top-right
      for (let i = 0; i <= 6; i++) grid[n - 1 - i][8] = bitAt(14 - i);
      for (let i = 7; i <= 14; i++) grid[8][n - 15 + i] = bitAt(14 - i);
      grid[n - 8][8] = 1;
    };

    // 8. Try all 8 masks and choose lowest penalty
    let bestGrid = null;
    let bestPenalty = Infinity;
    let bestMask = 0;
    for (let mask = 0; mask < 8; mask++) {
      const cand = base.map((row, r) => {
        const copy = new Uint8Array(row);
        for (let c = 0; c < n; c++) {
          if (!isFunc[r][c] && applyMaskCondition(mask, r, c)) {
            copy[c] ^= 1;
          }
        }
        return copy;
      });
      writeFormatBits(cand, mask);
      const p = scorePenalty(cand);
      if (p < bestPenalty) {
        bestPenalty = p;
        bestGrid = cand;
        bestMask = mask;
      }
    }

    return {
      version: spec.v,
      size: n,
      mask: bestMask,
      modules: bestGrid.map(row => Array.from(row))
    };
  }

  function renderQrSvg(text, opts) {
    const o = opts || {};
    const quiet = Math.max(2, Number(o.quietZone || 4));
    const fg = String(o.fg || '#0b1220');
    const bg = String(o.bg || '#ffffff');
    const px = Math.max(120, Math.min(360, Number(o.sizePx || 184)));
    const qr = buildQrMatrix(text);
    const total = qr.size + quiet * 2;
    const parts = [];
    for (let r = 0; r < qr.size; r++) {
      let c = 0;
      while (c < qr.size) {
        if (qr.modules[r][c]) {
          let run = 1;
          while (c + run < qr.size && qr.modules[r][c + run]) run++;
          parts.push(`M${c + quiet} ${r + quiet}h${run}v1h-${run}z`);
          c += run;
        } else {
          c++;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="Study Game Invite QR Code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${parts.join('')}" fill="${fg}"/></svg>`;
  }

  function buildQrDataUrl(text, opts) {
    const svg = renderQrSvg(text, opts);
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  return {
    CANONICAL_APP_URL,
    PENDING_REF_KEY,
    PENDING_REF_META_KEY,
    PENDING_ROOM_KEY,
    DISMISSED_LANDING_PREFIX,
    sanitizeRefCode,
    generateNewInviteCode,
    buildCanonicalInviteUrl,
    buildInviteMessage,
    extractRefFromSearch,
    savePendingRef,
    readSavedRef,
    clearPendingRef,
    captureAndPersistRefFromUrl,
    shouldApplyRefToProfile,
    detectEnvironment,
    buildOpenInChromeTarget,
    detectInstallLandingState,
    buildQrMatrix,
    renderQrSvg,
    buildQrDataUrl
  };
})();

if (typeof window !== 'undefined') {
  window.InviteRules = InviteRules;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = InviteRules;
}
