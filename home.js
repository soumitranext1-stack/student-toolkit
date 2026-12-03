"use strict";const TOOL_SVG={calc:'<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="2.5" width="16" height="19" rx="3" stroke="#7b8cff" stroke-width="2"/><path d="M7.5 7h9M7.5 11.5h2M12 11.5h.01M16.5 11.5h-2M7.5 15.5h2M12 15.5h.01M16.5 15.5h-2" stroke="#35e0b5" stroke-width="2" stroke-linecap="round"/></svg>',pdf:'<svg viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v14H6V3z" stroke="#ff8a3d" stroke-width="2" stroke-linejoin="round"/><path d="M14 3v4h4M8.5 13h7M8.5 17h5" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/></svg>',ai:'<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5l2.2 5.3L19.5 10l-5.3 2.2L12 17.5l-2.2-5.3L4.5 10l5.3-2.2L12 2.5z" stroke="#35e0b5" stroke-width="2" stroke-linejoin="round"/><path d="M19 16l.7 1.6L21.3 18.3l-1.6.7L19 20.6l-.7-1.6-1.6-.7 1.6-.7L19 16z" fill="#ffd36b"/></svg>',pass:'<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="3" stroke="#2ee6c5" stroke-width="2"/><circle cx="9.5" cy="11.5" r="2.2" stroke="#ffd36b" stroke-width="1.8"/><path d="M6.5 16.5c.8-1.5 5.2-1.5 6 0M14.5 10h4M14.5 13.5h3" stroke="#7b8cff" stroke-width="1.8" stroke-linecap="round"/></svg>',retouch:'<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" stroke="#ffd36b" stroke-width="2" stroke-linejoin="round"/><path d="M18.5 15l.9 2.1L21.5 18l-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" stroke="#ff4d6a" stroke-width="1.8"/></svg>',resume:'<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="2.5" stroke="#a88bff" stroke-width="2"/><circle cx="10" cy="8.5" r="2" stroke="#35e0b5" stroke-width="1.8"/><path d="M13 8.5h4M8 13.5h8M8 17h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',hand:'<svg viewBox="0 0 24 24" fill="none"><path d="M4 20h16M14.5 4.5l5 5L9 20H4v-5L14.5 4.5z" stroke="#ffd36b" stroke-width="2" stroke-linejoin="round"/></svg>',idcard:'<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="#7b8cff" stroke-width="2"/><circle cx="8" cy="11.5" r="2.2" stroke="#2ee6c5" stroke-width="1.8"/><path d="M5.5 16c.6-1.2 4.4-1.2 5 0M13 10h6M13 13.5h5M13 16.5h3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',canvas:'<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#ff4d6a" stroke-width="2"/><circle cx="9" cy="10" r="1.5" fill="#ffd36b"/><circle cx="14.5" cy="9.5" r="1.5" fill="#2ee6c5"/><circle cx="15" cy="14" r="1.5" fill="#a88bff"/><path d="M8.5 15.5c1 .8 2.2.8 3 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',bgstudio:'<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" stroke="#2ee6c5" stroke-width="2"/><circle cx="12" cy="12" r="4.2" stroke="#7b8cff" stroke-width="2" stroke-dasharray="2.6 2"/><path d="M18.2 3.2l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9z" fill="#ffd36b"/></svg>',webpstudio:'<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="#a88bff" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 7.36 4.25" stroke="#35e0b5" stroke-width="2.2" stroke-linecap="round"/><path d="M10.2 9.2l4.8 2.8-4.8 2.8V9.2z" fill="#ff4d6a" stroke="#ffd36b" stroke-width="1.3" stroke-linejoin="round"/></svg>'},POSTERS=[["calculators.html","Popular \xB7 Calculators","Step-by-step & smart math solver","calc",""],["pdf-tools.html","Popular \xB7 PDF & Image Tools","Merge, split, compress & export PDFs","pdf","p2"],["ai-assistant.html","Popular \xB7 Advance AI Assistant","Ask doubts, summarize notes & get clear study explanations","ai","p4"]],TOOLS=[["calculators.html","calc","Calculators","Step-by-step & smart math","calc_open"],["pdf-tools.html","pdf","PDF & Image Tools","Merge, split, compress & PDF","pdf_open"],["ai-assistant.html","ai","Advance AI Assistant","Ask doubts, summarize notes & study faster","tool_open"],["passport-ai.html","pass","Passport Photo","Photo maker & print sheet","tool_open"],["retouch-pro.html","retouch","Photo Retouch","Clean & enhance images","tool_open"],["resume-builder.html","resume","Resume Builder","Create & export resume","tool_open"],["handwriting.html","hand","Handwriting","Assignment generator","tool_open"],["idcard-print.html","idcard","ID Card Print","Format & print ID cards","tool_open"],["canvas-studio.html","canvas","Canvas Studio","Design & visual edits","tool_open"]];let toolsDrawerMounted=!1,drawerPoemsDirty=!0,posterScrollIv=0;function mountToolsDrawer(){if(!toolsDrawerMounted){const e=$("#posterTrack");e&&(e.innerHTML=POSTERS.map(a=>`<a class="poster-slide ${a[4]}" href="${esc(a[0])}" onclick="event.preventDefault();closeToolsDrawer();window.__openTool('${esc(a[0])}')"><div><b>${esc(a[1])}</b><small>${esc(a[2])}</small></div><span class="poster-ico">${TOOL_SVG[a[3]]}</span></a>`).join(""));const t=$("#toolGrid");if(t){const a=TOOLS.map(s=>`<a class="card tool" href="${esc(s[0])}" data-stat="${esc(s[4])}" data-href="${esc(s[0])}"><div class="art">${TOOL_SVG[s[1]]}</div><b>${esc(s[2])}</b><small>${esc(s[3])}</small></a>`).join(""),o=(typeof StandaloneToolRules<"u"&&Array.isArray(StandaloneToolRules.STANDALONE_TOOL_SLOTS)?StandaloneToolRules.STANDALONE_TOOL_SLOTS:[]).map(s=>`<a class="card tool st-tool-card" href="${esc(s.href)}" data-standalone="1" data-slot-id="${esc(s.id)}" data-href="${esc(s.href)}" data-stat="${esc(s.stat||"tool_open")}"><div class="art">${TOOL_SVG[s.icon]||TOOL_SVG.canvas}</div><b>${esc(s.title)}</b><small>${esc(s.subtitle)}</small></a>`).join("");t.innerHTML=a+o}toolsDrawerMounted=!0}drawerPoemsDirty&&renderPoems(!0)}function startDrawerPosterTimer(){clearInterval(posterScrollIv),posterScrollIv=setInterval(()=>{const e=$("#toolsDrawer"),t=$("#posterTrack");document.hidden||!e||!e.classList.contains("open")||!t||!t.offsetParent||(t.scrollLeft+t.clientWidth>=t.scrollWidth-10?t.scrollTo({left:0,behavior:"smooth"}):t.scrollBy({left:t.clientWidth*.85,behavior:"smooth"}))},4200)}function stopDrawerPosterTimer(){posterScrollIv&&(clearInterval(posterScrollIv),posterScrollIv=0)}function openToolsDrawer(){const e=$("#toolsDrawer"),t=$("#toolsDrawerBackdrop");e&&(mountToolsDrawer(),e.classList.add("open"),e.setAttribute("aria-hidden","false"),t&&(t.hidden=!1,t.classList.add("open")),startDrawerPosterTimer(),typeof pushBackGuardState=="function"&&pushBackGuardState("drawer"),typeof playSfx=="function"&&playSfx("click"))}function closeToolsDrawer(){const e=$("#toolsDrawer"),t=$("#toolsDrawerBackdrop");stopDrawerPosterTimer(),e&&(e.classList.remove("open"),e.setAttribute("aria-hidden","true"),t&&(t.classList.remove("open"),t.hidden=!0))}function scrollToPartyHub(){showTab("tools");const e=$("#homePartyRooms");e&&e.scrollIntoView({behavior:"smooth",block:"start"})}$("#toolsDrawerBtn")&&($("#toolsDrawerBtn").onclick=openToolsDrawer),$("#toolsDrawerClose")&&($("#toolsDrawerClose").onclick=closeToolsDrawer),$("#toolsDrawerBackdrop")&&($("#toolsDrawerBackdrop").onclick=closeToolsDrawer);function renderHomeHub(){const e=$("#homeHubRoot");if(!e)return;const t=typeof getActiveVipTier=="function"?getActiveVipTier(me):"",a=typeof GLOSSY_SVG<"u"?GLOSSY_SVG:{},n=me.spinFreeDay!==today();e.innerHTML=`
    <div class="wp-home-bar hm-slim">
      <button type="button" class="wp-hb-user" id="heroProfileBtn" aria-label="Open Profile">
        ${av(me,40)}
        <div class="wp-hb-meta">
          <b>${styledName(me)}</b>
          <div class="wp-hb-pills">
            <span class="wp-pill lv">Lv.${fmtNum(calcLevel(me.exp),MAX_LEVEL)}</span>
            ${t?`<span class="wp-pill gold">${esc(t.toUpperCase())}</span>`:""}
            <span class="wp-pill charm">\u{1F48E} ${fmtNum(me.charm||0)}</span>
          </div>
        </div>
      </button>
      <div class="wp-hb-acts">
        <button type="button" class="wp-hb-btn invite" id="aqInviteBtn" title="Share / Invite & QR" aria-label="Share Invite and QR Code">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 14h3v3h-3zM20 14v3h-1M14 20h3M20 20h.01"/></svg>
          <span>Invite</span>
        </button>
        <button type="button" class="wp-hb-btn gold" id="aqGiftBtn" title="Send Gift" aria-label="Send Gift">\u{1F381}</button>
      </div>
    </div>
  `,$("#heroProfileBtn",e)&&($("#heroProfileBtn",e).onclick=()=>showTab("profile")),$("#aqInviteBtn",e)&&($("#aqInviteBtn",e).onclick=()=>{typeof openReferShareModal=="function"&&openReferShareModal()}),$("#aqGiftBtn",e)&&($("#aqGiftBtn",e).onclick=()=>{typeof openGiftSendModal=="function"&&openGiftSendModal(null,{allowPickPlayer:!0})}),typeof renderHomeFeaturedLauncher=="function"?renderHomeFeaturedLauncher($("#homeArenaPosters")):typeof renderArenaPostersGrid=="function"&&renderArenaPostersGrid($("#homeArenaPosters"));const o=$("#homeExtraRoot");if(o){let s=0;try{const i=Date.now();s=typeof partyRooms<"u"&&Array.isArray(partyRooms)?partyRooms.filter(l=>l&&l.status==="active"&&(!l.expiresAt||Number(l.expiresAt)>i)).length:0}catch{s=0}let r="";try{if(typeof STREAK_REWARDS<"u"){const i=Math.max(0,Math.min(6,Number(me.streakDayIndex||0))),l=STREAK_REWARDS[i]||STREAK_REWARDS[0],d=me.streakClaimDay===today();r=`
        <div class="hm-card hm-daily">
          <div class="hm-ico">\u{1F381}</div>
          <div class="hm-txt">
            <b>Daily Reward</b>
            <small>Day ${l.day} \xB7 ${esc(l.label)}</small>
          </div>
          <button type="button" class="btn ${d?"ghost":"gold"} sm" id="hmDailyBtn" ${d?"disabled":""}>${d?"\u2713 Mil gaya":"Claim"}</button>
        </div>`}}catch{r=""}let c="";try{const i=(typeof rankableUsers=="function"?rankableUsers():[]).slice(0,3);i.length&&(c=`
        <div class="hm-card hm-top">
          <div class="hm-head"><b>\u{1F3C6} Top Players</b><button type="button" class="wp-pill-btn" id="hmRankMore">Poora \u203A</button></div>
          <div class="hm-top-row">
            ${i.map((l,d)=>`
              <button type="button" class="hm-top-item" data-prof="${esc(l.uid)}">
                <span class="hm-rk r${d+1}">#${d+1}</span>
                ${av(l,40)}
                <b>${styledName(l)}</b>
                <small>+${fmtNum(l.todayPts||0)} \u{1FA99}</small>
              </button>`).join("")}
          </div>
        </div>`)}catch{c=""}o.innerHTML=`
      <div class="hm-card hm-party">
        <div class="hm-ico">\u{1F399}\uFE0F</div>
        <div class="hm-txt">
          <b>Party Room</b>
          <small>Dosto ke saath voice party${s?` \xB7 ${s} live`:""}</small>
        </div>
        <button type="button" class="btn sm" id="hmPartyCreate">Room banao</button>
      </div>
      <button type="button" class="hm-link" id="hmPartyRooms">Live rooms dekho \u203A</button>

      ${r}
      ${c}

      <div class="wp-quick-row">
        <button type="button" class="wp-qa-btn" id="qaRankBtn">
          <span class="wp-qa-ico">${a.ranking||"\u{1F3C6}"}</span><b>Ranking</b>
        </button>
        <button type="button" class="wp-qa-btn" id="qaTasksBtn">
          <span class="wp-qa-ico">${a.tasks||"\u2713"}</span><b>Tasks</b>
        </button>
        <button type="button" class="wp-qa-btn" id="qaFriendsBtn">
          <span class="wp-qa-ico">${a.friends||"\u{1F465}"}</span><b>Friends</b>
        </button>
        <button type="button" class="wp-qa-btn" id="qaEventsBtn">
          <span class="wp-qa-ico">${a.events||"\u{1F3A1}"}${n?'<i class="wp-qa-dot"></i>':""}</span><b>Events</b>
        </button>
      </div>

      <button type="button" class="hm-card hm-tools" id="hmToolsCard">
        <div class="hm-ico">\u{1F9F0}</div>
        <div class="hm-txt">
          <b>Student Tools</b>
          <small>Calculator, PDF, Resume, Handwriting...</small>
        </div>
        <span class="hm-arrow">\u203A</span>
      </button>
    `;const p=$("#hmPartyCreate",o);p&&(p.onclick=()=>{const i=$("#partyHostBtn");i?i.click():scrollToPartyHub()}),$("#hmPartyRooms",o)&&($("#hmPartyRooms",o).onclick=scrollToPartyHub),$("#hmDailyBtn",o)&&($("#hmDailyBtn",o).onclick=()=>{typeof claimDailyStreak=="function"&&(claimDailyStreak(),renderHomeHub())}),$("#hmRankMore",o)&&($("#hmRankMore",o).onclick=()=>showTab("ranking")),$$(".hm-top-item",o).forEach(i=>{i.onclick=()=>{typeof openPublicProfile=="function"?openPublicProfile(i.dataset.prof):showTab("ranking")}}),$("#qaRankBtn",o)&&($("#qaRankBtn",o).onclick=()=>showTab("ranking")),$("#qaTasksBtn",o)&&($("#qaTasksBtn",o).onclick=()=>showTab("tasks")),$("#qaFriendsBtn",o)&&($("#qaFriendsBtn",o).onclick=()=>showTab("chat")),$("#qaEventsBtn",o)&&($("#qaEventsBtn",o).onclick=()=>{typeof openLuckySpinModal=="function"&&openLuckySpinModal()}),$("#hmToolsCard",o)&&($("#hmToolsCard",o).onclick=openToolsDrawer)}typeof renderPartyHub=="function"&&renderPartyHub()}function renderHome(){renderHomeHub()}let activeStandaloneSlot=null,standaloneLoadSeq=0;function closeStandaloneToolViewer(){const e=$("#standaloneToolOverlay");e&&(standaloneLoadSeq++,activeStandaloneSlot=null,e.classList.remove("open"),e.hidden=!0,e.innerHTML="",document.body.classList.remove("st-viewer-lock"))}window.closeStandaloneToolViewer=closeStandaloneToolViewer;function renderStandaloneViewerEmpty(e,t){if(!e||!t)return;e.innerHTML=`
    <div class="st-viewer-empty-wrap">
      <div class="card st-viewer-empty">
        <div class="st-viewer-empty-ico" aria-hidden="true">${TOOL_SVG[t.icon]||TOOL_SVG.canvas}</div>
        <h3>${esc(t.title)}</h3>
        <p>${esc(t.subtitle)}</p>
        <div class="st-viewer-file-row">
          <span>Target file</span>
          <code>${esc(t.filename)}</code>
        </div>
        <p class="st-viewer-hint">Upload <b>${esc(t.filename)}</b> to your repository root folder to launch this studio tool here.</p>
        <div class="st-viewer-empty-acts">
          <button type="button" class="btn sm" id="stViewerRetryBtn">Retry</button>
          <a class="btn ghost sm" id="stViewerEmptyDirect" href="${esc(t.href)}">Open Direct \u2197</a>
          <button type="button" class="btn ghost sm" id="stViewerEmptyBack">\u2190 Back to Tools</button>
        </div>
      </div>
    </div>
  `;const a=$("#stViewerRetryBtn",e);a&&(a.onclick=()=>loadStandaloneSlotFrame(t,e));const n=$("#stViewerEmptyDirect",e);n&&(n.onclick=()=>{try{sessionStorage.setItem("sg_return","tools")}catch{}});const o=$("#stViewerEmptyBack",e);o&&(o.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),closeStandaloneToolViewer()})}function loadStandaloneSlotFrame(e,t){if(!e||!t)return;const a=++standaloneLoadSeq;t.innerHTML=`<div class="st-viewer-loading"><span class="st-viewer-spinner" aria-hidden="true"></span><span>Opening ${esc(e.title)}\u2026</span></div>`;const n=()=>{if(a!==standaloneLoadSeq||!activeStandaloneSlot||activeStandaloneSlot.id!==e.id)return;t.innerHTML="";const o=document.createElement("iframe");o.className="st-viewer-frame",o.src=e.href,o.title=e.title,o.setAttribute("allow","clipboard-read; clipboard-write"),o.setAttribute("allowfullscreen",""),t.appendChild(o)};if(typeof fetch!="function"||typeof StandaloneToolRules>"u"){n();return}fetch(e.href,{method:"GET",cache:"no-cache"}).then(async o=>{let s="";try{s=await o.text()}catch{}return StandaloneToolRules.classifyStandaloneToolResponse({ok:o.ok,status:o.status,contentType:o.headers.get("content-type")||"",bodyText:s})}).then(o=>{a!==standaloneLoadSeq||!activeStandaloneSlot||activeStandaloneSlot.id!==e.id||(o.state==="ready"?n():renderStandaloneViewerEmpty(t,e))}).catch(()=>{a!==standaloneLoadSeq||!activeStandaloneSlot||activeStandaloneSlot.id!==e.id||renderStandaloneViewerEmpty(t,e)})}function openStandaloneToolViewer(e){const t=typeof e=="string"&&typeof StandaloneToolRules<"u"?StandaloneToolRules.findStandaloneToolSlot(e):e;if(!t)return;const a=$("#standaloneToolOverlay");if(!a){openPage(t.href,"tools");return}activeStandaloneSlot=t,a.innerHTML=`
    <div class="st-viewer-bar">
      <button type="button" class="btn ghost sm st-back-btn" id="stViewerBackBtn" aria-label="Back to Student Tools">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
        <span>Back</span>
      </button>
      <div class="st-viewer-title-wrap">
        <b id="stViewerTitle">${esc(t.title)}</b>
        <small>${esc(t.filename)}</small>
      </div>
      <a class="btn sm st-direct-btn" id="stViewerDirectLink" href="${esc(t.href)}" title="Open standalone HTML page directly">
        <span>Open Page</span>
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>
      </a>
    </div>
    <div class="st-viewer-body" id="stViewerBody"></div>
  `,a.hidden=!1,document.body.classList.add("st-viewer-lock"),requestAnimationFrame(()=>a.classList.add("open")),typeof pushBackGuardState=="function"&&pushBackGuardState("standalone-tool"),typeof playSfx=="function"&&playSfx("click");const n=$("#stViewerBackBtn",a);n&&(n.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),closeStandaloneToolViewer()});const o=$("#stViewerDirectLink",a);o&&(o.onclick=()=>{try{sessionStorage.setItem("sg_return","tools")}catch{}}),loadStandaloneSlotFrame(t,$("#stViewerBody",a))}window.openStandaloneToolViewer=openStandaloneToolViewer,document.addEventListener("keydown",e=>{e.key==="Escape"&&activeStandaloneSlot&&closeStandaloneToolViewer()}),$("#toolGrid")&&($("#toolGrid").onclick=e=>{const t=e.target.closest("[data-href]");if(t){if(t.dataset.standalone==="1"){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();const a=typeof StandaloneToolRules<"u"?StandaloneToolRules.findStandaloneToolSlot(t.dataset.slotId||t.dataset.href):null;if(a){openStandaloneToolViewer(a);return}}e.preventDefault(),closeToolsDrawer(),openToolClean(t.dataset.href,t.dataset.stat)}});function renderPoems(e){const t=$("#poemList");if(!t)return;const a=$("#toolsDrawer");if(!e&&a&&!a.classList.contains("open")){drawerPoemsDirty=!0;return}drawerPoemsDirty=!1;let n="";devMode&&poemRequests.length&&(n=`<div class="card" style="border-color:var(--gold)">
      <b style="color:var(--gold)">Pending Poem Requests (${poemRequests.length})</b>
      <div class="list" style="margin-top:8px">${poemRequests.map(s=>`
        <div class="card" style="background:var(--s2)">
          <b>${esc(s.title||"Poem Request")}</b>
          <small style="color:var(--mu)">By ${esc(s.author||"Player")} \xB7 UID: ${esc(s.uid)}</small>
          ${s.text?`<div class="poem-box">${esc(s.text)}</div>`:""}
          ${s.photoUrl?`<img class="poem-img" src="${esc(s.photoUrl)}" alt="Request">`:""}
          <div class="row" style="margin-top:8px">
            <button class="btn ok sm" data-approvepoem="${esc(s.id)}" style="flex:1">Approve &amp; Upload</button>
            <button class="btn red sm" data-rejectpoem="${esc(s.id)}">Reject</button>
          </div>
        </div>`).join("")}
      </div>
    </div>`);const o=(poems||[]).map(s=>`
    <div class="card">
      <div class="row">
        ${av({uid:s.uid,avatar:s.avatar||"av_b1",frame:s.frame||"none"},34)}
        <div class="mid"><b>${esc(s.author||"Player")}</b><small>UID: ${esc(s.uid||"\u2014")} \xB7 ${esc(s.title||"Poem")}</small></div>
        ${devMode?`<button class="btn red sm" data-delpoem="${esc(s.id)}">Delete</button>`:""}
      </div>
      ${s.text?`<div class="poem-box">${esc(s.text)}</div>`:""}
      ${s.photoUrl?`<img class="poem-img" src="${esc(s.photoUrl)}" alt="Poem">`:""}
    </div>`).join("")||'<div class="empty">No approved poems on wall yet. Tap "Request Poem" (1/day).</div>';t.innerHTML=n+o}$("#poemList")&&($("#poemList").onclick=e=>{const t=e.target.dataset.approvepoem;if(t){if(!devMode)return toast("Developer only");const o=poemRequests.find(r=>r.id===t);if(!o)return;const s={id:"p_"+Date.now().toString(36),uid:o.uid,author:o.author,avatar:o.avatar||"av_b1",frame:o.frame||"none",title:o.title||"Poem",text:o.text||"",photoUrl:o.photoUrl||"",ts:Date.now()};poems=[s,...poems],ls.set("sg_poems_cache",poems),poemRequests=poemRequests.filter(r=>r.id!==t),ls.set("sg_poem_requests_cache",poemRequests),dbOp(()=>F.setDoc(F.doc(db,"poems_wall",s.id),s)),dbOp(()=>F.deleteDoc(F.doc(db,"poem_requests",t))),renderPoems(),toast("Approved & uploaded to Poems Wall!");return}const a=e.target.dataset.rejectpoem;if(a){if(!devMode)return toast("Developer only");poemRequests=poemRequests.filter(o=>o.id!==a),ls.set("sg_poem_requests_cache",poemRequests),dbOp(()=>F.deleteDoc(F.doc(db,"poem_requests",a))),renderPoems(),toast("Request removed");return}const n=e.target.dataset.delpoem;if(n){if(!devMode)return toast("Developer only");poems=poems.filter(o=>o.id!==n),ls.set("sg_poems_cache",poems),dbOp(()=>F.deleteDoc(F.doc(db,"poems_wall",n))),renderPoems(),toast("Poem deleted")}});function shrinkImg(e,t=800){return new Promise((a,n)=>{const o=new FileReader;o.onerror=n,o.onload=()=>{const s=new Image;s.onerror=n,s.onload=()=>{const r=Math.min(1,t/Math.max(s.width,s.height)),c=document.createElement("canvas");c.width=Math.round(s.width*r),c.height=Math.round(s.height*r),c.getContext("2d").drawImage(s,0,0,c.width,c.height),a(c.toDataURL("image/jpeg",.72))},s.src=o.result},o.readAsDataURL(e)})}$("#openPoemReqBtn")&&($("#openPoemReqBtn").onclick=()=>{if(!devMode&&me.poemReqDay===today())return toast("You can send only 1 poem request per day.");const e=modal("Request Poem Upload (1/Day)",`
      <p style="font-size:12px;color:var(--mu)">Sent to Developer. If approved, it appears on the Poems Wall with your Name &amp; UID.</p>
      <label>Title</label><input id="pmT" maxlength="60" placeholder="Poem or note title">
      <label>Poem / Text</label><textarea id="pmX" maxlength="1000" style="min-height:100px" placeholder="Write poem or text..."></textarea>
      <label>Photo URL or Image</label><input id="pmImgUrl" placeholder="https://... or choose image below">
      <input type="file" id="pmImgFile" accept="image/*" style="margin-top:6px">
      <button class="btn full" id="pmSendReq">Send Request to Developer</button>
    `);let t="";$("#pmImgFile",e).onchange=a=>{const n=a.target.files[0];n&&shrinkImg(n).then(o=>{t=o,$("#pmImgUrl",e).value="[Image attached]"},()=>toast("Image failed"))},$("#pmSendReq",e).onclick=()=>{const a=$("#pmX",e).value.trim(),n=$("#pmImgUrl",e).value.trim(),o=t||(n.startsWith("http")?n:"");if(!a&&!o)return toast("Write text or add photo");const s="pr_"+Date.now().toString(36),r={id:s,uid,author:me.name,avatar:me.avatar,frame:me.frame,title:$("#pmT",e).value.trim()||"Poem",text:a,photoUrl:o,ts:Date.now()};poemRequests=[r,...poemRequests],ls.set("sg_poem_requests_cache",poemRequests),devMode||(me.poemReqDay=today(),saveMe()),dbOp(()=>F.setDoc(F.doc(db,"poem_requests",s),r)),renderPoems(),e.close(),toast("Poem request sent to Developer!")}});let notice=ls.get("sg_notice",null);function renderNotice(){const e=$("#noticeBox");if(e){if(!notice||!notice.text){e.hidden=!0;return}e.hidden=!1,e.innerHTML=`<span style="color:var(--ac);display:inline-flex;flex-shrink:0;margin-top:1px">${UI_SVG.pin}</span><span>${esc(notice.text)}</span>`}}$("#noticeBtn")&&($("#noticeBtn").onclick=()=>{if(!devMode)return toast("Developer only");const e=modal("Pinned Notice",`<label>Short announcement shown to every user</label><textarea id="ntX" maxlength="140">${esc(notice?.text||"")}</textarea><button class="btn full" id="ntS">Publish Notice</button><button class="btn ghost full" id="ntC">Clear Notice</button>`),t=a=>{devMode&&(notice=a?{text:a,ts:Date.now()}:null,ls.set("sg_notice",notice),renderNotice(),dbOp(()=>a?F.setDoc(F.doc(db,"config","notice"),notice):F.deleteDoc(F.doc(db,"config","notice")),()=>toast("Could not sync notice")),e.close(),toast(a?"Notice published":"Notice cleared"))};$("#ntS",e).onclick=()=>t($("#ntX",e).value.trim()),$("#ntC",e).onclick=()=>t("")});