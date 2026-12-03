"use strict";
/* Gamer-First Home Hub + Slide-Out Student Tools Drawer + Poems Wall */

const TOOL_SVG={
  calc:`<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="2.5" width="16" height="19" rx="3" stroke="#7b8cff" stroke-width="2"/><path d="M7.5 7h9M7.5 11.5h2M12 11.5h.01M16.5 11.5h-2M7.5 15.5h2M12 15.5h.01M16.5 15.5h-2" stroke="#35e0b5" stroke-width="2" stroke-linecap="round"/></svg>`,
  pdf:`<svg viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v14H6V3z" stroke="#ff8a3d" stroke-width="2" stroke-linejoin="round"/><path d="M14 3v4h4M8.5 13h7M8.5 17h5" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/></svg>`,
  ai:`<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5l2.2 5.3L19.5 10l-5.3 2.2L12 17.5l-2.2-5.3L4.5 10l5.3-2.2L12 2.5z" stroke="#35e0b5" stroke-width="2" stroke-linejoin="round"/><path d="M19 16l.7 1.6L21.3 18.3l-1.6.7L19 20.6l-.7-1.6-1.6-.7 1.6-.7L19 16z" fill="#ffd36b"/></svg>`,
  pass:`<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="3" stroke="#2ee6c5" stroke-width="2"/><circle cx="9.5" cy="11.5" r="2.2" stroke="#ffd36b" stroke-width="1.8"/><path d="M6.5 16.5c.8-1.5 5.2-1.5 6 0M14.5 10h4M14.5 13.5h3" stroke="#7b8cff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  retouch:`<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z" stroke="#ffd36b" stroke-width="2" stroke-linejoin="round"/><path d="M18.5 15l.9 2.1L21.5 18l-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" stroke="#ff4d6a" stroke-width="1.8"/></svg>`,
  resume:`<svg viewBox="0 0 24 24" fill="none"><rect x="5" y="3" width="14" height="18" rx="2.5" stroke="#a88bff" stroke-width="2"/><circle cx="10" cy="8.5" r="2" stroke="#35e0b5" stroke-width="1.8"/><path d="M13 8.5h4M8 13.5h8M8 17h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  hand:`<svg viewBox="0 0 24 24" fill="none"><path d="M4 20h16M14.5 4.5l5 5L9 20H4v-5L14.5 4.5z" stroke="#ffd36b" stroke-width="2" stroke-linejoin="round"/></svg>`,
  idcard:`<svg viewBox="0 0 24 24" fill="none"><rect x="2.5" y="5" width="19" height="14" rx="2.5" stroke="#7b8cff" stroke-width="2"/><circle cx="8" cy="11.5" r="2.2" stroke="#2ee6c5" stroke-width="1.8"/><path d="M5.5 16c.6-1.2 4.4-1.2 5 0M13 10h6M13 13.5h5M13 16.5h3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  canvas:`<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#ff4d6a" stroke-width="2"/><circle cx="9" cy="10" r="1.5" fill="#ffd36b"/><circle cx="14.5" cy="9.5" r="1.5" fill="#2ee6c5"/><circle cx="15" cy="14" r="1.5" fill="#a88bff"/><path d="M8.5 15.5c1 .8 2.2.8 3 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  bgstudio:`<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" stroke="#2ee6c5" stroke-width="2"/><circle cx="12" cy="12" r="4.2" stroke="#7b8cff" stroke-width="2" stroke-dasharray="2.6 2"/><path d="M18.2 3.2l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9z" fill="#ffd36b"/></svg>`,
  webpstudio:`<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="#a88bff" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 7.36 4.25" stroke="#35e0b5" stroke-width="2.2" stroke-linecap="round"/><path d="M10.2 9.2l4.8 2.8-4.8 2.8V9.2z" fill="#ff4d6a" stroke="#ffd36b" stroke-width="1.3" stroke-linejoin="round"/></svg>`
};

const POSTERS=[
  ['calculators.html','Popular · Calculators','Step-by-step & smart math solver','calc',''],
  ['pdf-tools.html','Popular · PDF & Image Tools','Merge, split, compress & export PDFs','pdf','p2'],
  ['ai-assistant.html','Popular · Advance AI Assistant','Ask doubts, summarize notes & get clear study explanations','ai','p4']
];

const TOOLS=[
  ['calculators.html','calc','Calculators','Step-by-step & smart math','calc_open'],
  ['pdf-tools.html','pdf','PDF & Image Tools','Merge, split, compress & PDF','pdf_open'],
  ['ai-assistant.html','ai','Advance AI Assistant','Ask doubts, summarize notes & study faster','tool_open'],
  ['passport-ai.html','pass','Passport Photo','Photo maker & print sheet','tool_open'],
  ['retouch-pro.html','retouch','Photo Retouch','Clean & enhance images','tool_open'],
  ['resume-builder.html','resume','Resume Builder','Create & export resume','tool_open'],
  ['handwriting.html','hand','Handwriting','Assignment generator','tool_open'],
  ['idcard-print.html','idcard','ID Card Print','Format & print ID cards','tool_open'],
  ['canvas-studio.html','canvas','Canvas Studio','Design & visual edits','tool_open']
];

/* ===== Student Tools Side Drawer Controls (On-Demand Mount + Clean Timer Teardown) ===== */
let toolsDrawerMounted=false;
let drawerPoemsDirty=true;
let posterScrollIv=0;

function mountToolsDrawer(){
  if(!toolsDrawerMounted){
    const track=$('#posterTrack');
    if(track){
      track.innerHTML=POSTERS.map(p=>`<a class="poster-slide ${p[4]}" href="${esc(p[0])}" onclick="event.preventDefault();closeToolsDrawer();window.__openTool('${esc(p[0])}')"><div><b>${esc(p[1])}</b><small>${esc(p[2])}</small></div><span class="poster-ico">${TOOL_SVG[p[3]]}</span></a>`).join('');
    }
    const tg=$('#toolGrid');
    if(tg){
      const baseToolsHtml=TOOLS.map(t=>`<a class="card tool" href="${esc(t[0])}" data-stat="${esc(t[4])}" data-href="${esc(t[0])}"><div class="art">${TOOL_SVG[t[1]]}</div><b>${esc(t[2])}</b><small>${esc(t[3])}</small></a>`).join('');
      const standaloneSlots=(typeof StandaloneToolRules!=='undefined'&&Array.isArray(StandaloneToolRules.STANDALONE_TOOL_SLOTS))?StandaloneToolRules.STANDALONE_TOOL_SLOTS:[];
      const standaloneHtml=standaloneSlots.map(s=>`<a class="card tool st-tool-card" href="${esc(s.href)}" data-standalone="1" data-slot-id="${esc(s.id)}" data-href="${esc(s.href)}" data-stat="${esc(s.stat||'tool_open')}"><div class="art">${TOOL_SVG[s.icon]||TOOL_SVG.canvas}</div><b>${esc(s.title)}</b><small>${esc(s.subtitle)}</small></a>`).join('');
      tg.innerHTML=baseToolsHtml+standaloneHtml;
    }
    toolsDrawerMounted=true;
  }
  if(drawerPoemsDirty){
    renderPoems(true);
  }
}

function startDrawerPosterTimer(){
  clearInterval(posterScrollIv);
  posterScrollIv=setInterval(()=>{
    const drawer=$('#toolsDrawer');
    const track=$('#posterTrack');
    if(document.hidden||!drawer||!drawer.classList.contains('open')||!track||!track.offsetParent)return;
    if(track.scrollLeft+track.clientWidth>=track.scrollWidth-10)track.scrollTo({left:0,behavior:'smooth'});
    else track.scrollBy({left:track.clientWidth*0.85,behavior:'smooth'});
  },4200);
}

function stopDrawerPosterTimer(){
  if(posterScrollIv){
    clearInterval(posterScrollIv);
    posterScrollIv=0;
  }
}

function openToolsDrawer(){
  const drawer=$('#toolsDrawer');
  const backdrop=$('#toolsDrawerBackdrop');
  if(!drawer)return;
  mountToolsDrawer();
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden','false');
  if(backdrop){backdrop.hidden=false;backdrop.classList.add('open')}
  startDrawerPosterTimer();
  if(typeof pushBackGuardState==='function')pushBackGuardState('drawer');
  if(typeof playSfx==='function')playSfx('click');
}

function closeToolsDrawer(){
  const drawer=$('#toolsDrawer');
  const backdrop=$('#toolsDrawerBackdrop');
  stopDrawerPosterTimer();
  if(!drawer)return;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden','true');
  if(backdrop){backdrop.classList.remove('open');backdrop.hidden=true}
}

function scrollToPartyHub(){
  showTab('tools');
  const el=$('#homePartyRooms');
  if(el)el.scrollIntoView({behavior:'smooth',block:'start'});
}

if($('#toolsDrawerBtn'))$('#toolsDrawerBtn').onclick=openToolsDrawer;
if($('#toolsDrawerClose'))$('#toolsDrawerClose').onclick=closeToolsDrawer;
if($('#toolsDrawerBackdrop'))$('#toolsDrawerBackdrop').onclick=closeToolsDrawer;

/* ===== WePlay-Style Clean Games & Social Hub ===== */
function renderHomeHub(){
  const host=$('#homeHubRoot');
  if(!host)return;
  const vip=typeof getActiveVipTier==='function'?getActiveVipTier(me):'';
  const gSvg=typeof GLOSSY_SVG!=='undefined'?GLOSSY_SVG:{};
  const freeSpin=me.spinFreeDay!==today();

  /* ---- 1) Slim top bar: profile + Invite + Gift ---- */
  host.innerHTML=`
    <div class="wp-home-bar hm-slim">
      <button type="button" class="wp-hb-user" id="heroProfileBtn" aria-label="Open Profile">
        ${av(me,40)}
        <div class="wp-hb-meta">
          <b>${styledName(me)}</b>
          <div class="wp-hb-pills">
            <span class="wp-pill lv">Lv.${fmtNum(calcLevel(me.exp),MAX_LEVEL)}</span>
            ${vip?`<span class="wp-pill gold">${esc(vip.toUpperCase())}</span>`:''}
            <span class="wp-pill charm">💎 ${fmtNum(me.charm||0)}</span>
          </div>
        </div>
      </button>
      <div class="wp-hb-acts">
        <button type="button" class="wp-hb-btn invite" id="aqInviteBtn" title="Share / Invite & QR" aria-label="Share Invite and QR Code">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 14h3v3h-3zM20 14v3h-1M14 20h3M20 20h.01"/></svg>
          <span>Invite</span>
        </button>
        <button type="button" class="wp-hb-btn gold" id="aqGiftBtn" title="Send Gift" aria-label="Send Gift">🎁</button>
      </div>
    </div>
  `;
  if($('#heroProfileBtn',host))$('#heroProfileBtn',host).onclick=()=>showTab('profile');
  if($('#aqInviteBtn',host))$('#aqInviteBtn',host).onclick=()=>{
    if(typeof openReferShareModal==='function')openReferShareModal();
  };
  if($('#aqGiftBtn',host))$('#aqGiftBtn',host).onclick=()=>{
    if(typeof openGiftSendModal==='function')openGiftSendModal(null,{allowPickPlayer:true});
  };

  /* ---- 2) Play Now hero + horizontal games row (existing launcher) ---- */
  if(typeof renderHomeFeaturedLauncher==='function')renderHomeFeaturedLauncher($('#homeArenaPosters'));
  else if(typeof renderArenaPostersGrid==='function')renderArenaPostersGrid($('#homeArenaPosters'));

  /* ---- 3) Party card, daily reward, top 3, quick buttons, tools card ---- */
  const extra=$('#homeExtraRoot');
  if(extra){
    let liveRooms=0;
    try{
      const now=Date.now();
      liveRooms=(typeof partyRooms!=='undefined'&&Array.isArray(partyRooms))
        ?partyRooms.filter(r=>r&&r.status==='active'&&(!r.expiresAt||Number(r.expiresAt)>now)).length:0;
    }catch(e){liveRooms=0}

    let dailyHtml='';
    try{
      if(typeof STREAK_REWARDS!=='undefined'){
        const idx=Math.max(0,Math.min(6,Number(me.streakDayIndex||0)));
        const rw=STREAK_REWARDS[idx]||STREAK_REWARDS[0];
        const claimed=me.streakClaimDay===today();
        dailyHtml=`
        <div class="hm-card hm-daily">
          <div class="hm-ico">🎁</div>
          <div class="hm-txt">
            <b>Daily Reward</b>
            <small>Day ${rw.day} · ${esc(rw.label)}</small>
          </div>
          <button type="button" class="btn ${claimed?'ghost':'gold'} sm" id="hmDailyBtn" ${claimed?'disabled':''}>${claimed?'✓ Mil gaya':'Claim'}</button>
        </div>`;
      }
    }catch(e){dailyHtml=''}

    let topHtml='';
    try{
      const top=(typeof rankableUsers==='function'?rankableUsers():[]).slice(0,3);
      if(top.length){
        topHtml=`
        <div class="hm-card hm-top">
          <div class="hm-head"><b>🏆 Top Players</b><button type="button" class="wp-pill-btn" id="hmRankMore">Poora ›</button></div>
          <div class="hm-top-row">
            ${top.map((u,i)=>`
              <button type="button" class="hm-top-item" data-prof="${esc(u.uid)}">
                <span class="hm-rk r${i+1}">#${i+1}</span>
                ${av(u,40)}
                <b>${styledName(u)}</b>
                <small>+${fmtNum(u.todayPts||0)} 🪙</small>
              </button>`).join('')}
          </div>
        </div>`;
      }
    }catch(e){topHtml=''}

    extra.innerHTML=`
      <div class="hm-card hm-party">
        <div class="hm-ico">🎙️</div>
        <div class="hm-txt">
          <b>Party Room</b>
          <small>Dosto ke saath voice party${liveRooms?` · ${liveRooms} live`:''}</small>
        </div>
        <button type="button" class="btn sm" id="hmPartyCreate">Room banao</button>
      </div>
      <button type="button" class="hm-link" id="hmPartyRooms">Live rooms dekho ›</button>

      ${dailyHtml}
      ${topHtml}

      <div class="wp-quick-row">
        <button type="button" class="wp-qa-btn" id="qaRankBtn">
          <span class="wp-qa-ico">${gSvg.ranking||'🏆'}</span><b>Ranking</b>
        </button>
        <button type="button" class="wp-qa-btn" id="qaTasksBtn">
          <span class="wp-qa-ico">${gSvg.tasks||'✓'}</span><b>Tasks</b>
        </button>
        <button type="button" class="wp-qa-btn" id="qaFriendsBtn">
          <span class="wp-qa-ico">${gSvg.friends||'👥'}</span><b>Friends</b>
        </button>
        <button type="button" class="wp-qa-btn" id="qaEventsBtn">
          <span class="wp-qa-ico">${gSvg.events||'🎡'}${freeSpin?'<i class="wp-qa-dot"></i>':''}</span><b>Events</b>
        </button>
      </div>

      <button type="button" class="hm-card hm-tools" id="hmToolsCard">
        <div class="hm-ico">🧰</div>
        <div class="hm-txt">
          <b>Student Tools</b>
          <small>Calculator, PDF, Resume, Handwriting...</small>
        </div>
        <span class="hm-arrow">›</span>
      </button>
    `;

    const pc=$('#hmPartyCreate',extra);
    if(pc)pc.onclick=()=>{
      const b=$('#partyHostBtn');
      if(b)b.click();else scrollToPartyHub();
    };
    if($('#hmPartyRooms',extra))$('#hmPartyRooms',extra).onclick=scrollToPartyHub;
    if($('#hmDailyBtn',extra))$('#hmDailyBtn',extra).onclick=()=>{
      if(typeof claimDailyStreak==='function'){claimDailyStreak();renderHomeHub();}
    };
    if($('#hmRankMore',extra))$('#hmRankMore',extra).onclick=()=>showTab('ranking');
    $$('.hm-top-item',extra).forEach(b=>{
      b.onclick=()=>{
        if(typeof openPublicProfile==='function')openPublicProfile(b.dataset.prof);
        else showTab('ranking');
      };
    });
    if($('#qaRankBtn',extra))$('#qaRankBtn',extra).onclick=()=>showTab('ranking');
    if($('#qaTasksBtn',extra))$('#qaTasksBtn',extra).onclick=()=>showTab('tasks');
    if($('#qaFriendsBtn',extra))$('#qaFriendsBtn',extra).onclick=()=>showTab('chat');
    if($('#qaEventsBtn',extra))$('#qaEventsBtn',extra).onclick=()=>{
      if(typeof openLuckySpinModal==='function')openLuckySpinModal();
    };
    if($('#hmToolsCard',extra))$('#hmToolsCard',extra).onclick=openToolsDrawer;
  }

  /* ---- 4) Live voice rooms lobby (existing, now at the bottom) ---- */
  if(typeof renderPartyHub==='function')renderPartyHub();
}

function renderHome(){
  renderHomeHub();
}

/* ===== Standalone HTML Studio Viewer (In-App Iframe + Back + Direct Page Support) ===== */
let activeStandaloneSlot=null;
let standaloneLoadSeq=0;

function closeStandaloneToolViewer(){
  const overlay=$('#standaloneToolOverlay');
  if(!overlay)return;
  standaloneLoadSeq++;
  activeStandaloneSlot=null;
  overlay.classList.remove('open');
  overlay.hidden=true;
  overlay.innerHTML='';
  document.body.classList.remove('st-viewer-lock');
}
window.closeStandaloneToolViewer=closeStandaloneToolViewer;

function renderStandaloneViewerEmpty(bodyEl, slot){
  if(!bodyEl||!slot)return;
  bodyEl.innerHTML=`
    <div class="st-viewer-empty-wrap">
      <div class="card st-viewer-empty">
        <div class="st-viewer-empty-ico" aria-hidden="true">${TOOL_SVG[slot.icon]||TOOL_SVG.canvas}</div>
        <h3>${esc(slot.title)}</h3>
        <p>${esc(slot.subtitle)}</p>
        <div class="st-viewer-file-row">
          <span>Target file</span>
          <code>${esc(slot.filename)}</code>
        </div>
        <p class="st-viewer-hint">Upload <b>${esc(slot.filename)}</b> to your repository root folder to launch this studio tool here.</p>
        <div class="st-viewer-empty-acts">
          <button type="button" class="btn sm" id="stViewerRetryBtn">Retry</button>
          <a class="btn ghost sm" id="stViewerEmptyDirect" href="${esc(slot.href)}">Open Direct ↗</a>
          <button type="button" class="btn ghost sm" id="stViewerEmptyBack">← Back to Tools</button>
        </div>
      </div>
    </div>
  `;
  const retryBtn=$('#stViewerRetryBtn',bodyEl);
  if(retryBtn)retryBtn.onclick=()=>loadStandaloneSlotFrame(slot,bodyEl);
  const directEl=$('#stViewerEmptyDirect',bodyEl);
  if(directEl)directEl.onclick=()=>{try{sessionStorage.setItem('sg_return','tools')}catch{}};
  const backBtn=$('#stViewerEmptyBack',bodyEl);
  if(backBtn)backBtn.onclick=()=>{
    if(typeof playSfx==='function')playSfx('tap');
    closeStandaloneToolViewer();
  };
}

function loadStandaloneSlotFrame(slot, bodyEl){
  if(!slot||!bodyEl)return;
  const seq=++standaloneLoadSeq;
  bodyEl.innerHTML=`<div class="st-viewer-loading"><span class="st-viewer-spinner" aria-hidden="true"></span><span>Opening ${esc(slot.title)}…</span></div>`;

  const mountIframe=()=>{
    if(seq!==standaloneLoadSeq||!activeStandaloneSlot||activeStandaloneSlot.id!==slot.id)return;
    bodyEl.innerHTML='';
    const frame=document.createElement('iframe');
    frame.className='st-viewer-frame';
    frame.src=slot.href;
    frame.title=slot.title;
    frame.setAttribute('allow','clipboard-read; clipboard-write');
    frame.setAttribute('allowfullscreen','');
    bodyEl.appendChild(frame);
  };

  if(typeof fetch!=='function'||typeof StandaloneToolRules==='undefined'){
    mountIframe();
    return;
  }

  fetch(slot.href,{method:'GET',cache:'no-cache'})
    .then(async res=>{
      let bodyText='';
      try{bodyText=await res.text()}catch{}
      return StandaloneToolRules.classifyStandaloneToolResponse({
        ok:res.ok,
        status:res.status,
        contentType:res.headers.get('content-type')||'',
        bodyText
      });
    })
    .then(verdict=>{
      if(seq!==standaloneLoadSeq||!activeStandaloneSlot||activeStandaloneSlot.id!==slot.id)return;
      if(verdict.state==='ready'){
        mountIframe();
      }else{
        renderStandaloneViewerEmpty(bodyEl,slot);
      }
    })
    .catch(()=>{
      if(seq!==standaloneLoadSeq||!activeStandaloneSlot||activeStandaloneSlot.id!==slot.id)return;
      renderStandaloneViewerEmpty(bodyEl,slot);
    });
}

function openStandaloneToolViewer(slotOrHref){
  const slot=(typeof slotOrHref==='string'&&typeof StandaloneToolRules!=='undefined')
    ? StandaloneToolRules.findStandaloneToolSlot(slotOrHref)
    : slotOrHref;
  if(!slot)return;
  const overlay=$('#standaloneToolOverlay');
  if(!overlay){
    openPage(slot.href,'tools');
    return;
  }
  activeStandaloneSlot=slot;
  overlay.innerHTML=`
    <div class="st-viewer-bar">
      <button type="button" class="btn ghost sm st-back-btn" id="stViewerBackBtn" aria-label="Back to Student Tools">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
        <span>Back</span>
      </button>
      <div class="st-viewer-title-wrap">
        <b id="stViewerTitle">${esc(slot.title)}</b>
        <small>${esc(slot.filename)}</small>
      </div>
      <a class="btn sm st-direct-btn" id="stViewerDirectLink" href="${esc(slot.href)}" title="Open standalone HTML page directly">
        <span>Open Page</span>
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>
      </a>
    </div>
    <div class="st-viewer-body" id="stViewerBody"></div>
  `;
  overlay.hidden=false;
  document.body.classList.add('st-viewer-lock');
  requestAnimationFrame(()=>overlay.classList.add('open'));
  if(typeof pushBackGuardState==='function')pushBackGuardState('standalone-tool');
  if(typeof playSfx==='function')playSfx('click');

  const backBtn=$('#stViewerBackBtn',overlay);
  if(backBtn)backBtn.onclick=()=>{
    if(typeof playSfx==='function')playSfx('tap');
    closeStandaloneToolViewer();
  };
  const directLink=$('#stViewerDirectLink',overlay);
  if(directLink)directLink.onclick=()=>{
    try{sessionStorage.setItem('sg_return','tools')}catch{}
  };

  loadStandaloneSlotFrame(slot,$('#stViewerBody',overlay));
}
window.openStandaloneToolViewer=openStandaloneToolViewer;

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&activeStandaloneSlot){
    closeStandaloneToolViewer();
  }
});

if($('#toolGrid')){
  $('#toolGrid').onclick=e=>{
    const a=e.target.closest('[data-href]');
    if(a){
      if(a.dataset.standalone==='1'){
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();
        const slot=typeof StandaloneToolRules!=='undefined'?StandaloneToolRules.findStandaloneToolSlot(a.dataset.slotId||a.dataset.href):null;
        if(slot){
          openStandaloneToolViewer(slot);
          return;
        }
      }
      e.preventDefault();
      closeToolsDrawer();
      openToolClean(a.dataset.href,a.dataset.stat);
    }
  };
}

/* Poem Request (1/day per user) -> Developer Approval -> Side Drawer Wall + Dev Delete */
function renderPoems(force){
  const listEl=$('#poemList');
  if(!listEl)return;
  const drawer=$('#toolsDrawer');
  if(!force&&drawer&&!drawer.classList.contains('open')){
    drawerPoemsDirty=true;
    return;
  }
  drawerPoemsDirty=false;
  let devReqHtml='';
  if(devMode && poemRequests.length){
    devReqHtml=`<div class="card" style="border-color:var(--gold)">
      <b style="color:var(--gold)">Pending Poem Requests (${poemRequests.length})</b>
      <div class="list" style="margin-top:8px">${poemRequests.map(rq=>`
        <div class="card" style="background:var(--s2)">
          <b>${esc(rq.title||'Poem Request')}</b>
          <small style="color:var(--mu)">By ${esc(rq.author||'Player')} · UID: ${esc(rq.uid)}</small>
          ${rq.text?`<div class="poem-box">${esc(rq.text)}</div>`:''}
          ${rq.photoUrl?`<img class="poem-img" src="${esc(rq.photoUrl)}" alt="Request">`:''}
          <div class="row" style="margin-top:8px">
            <button class="btn ok sm" data-approvepoem="${esc(rq.id)}" style="flex:1">Approve &amp; Upload</button>
            <button class="btn red sm" data-rejectpoem="${esc(rq.id)}">Reject</button>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
  }

  const wallHtml=(poems||[]).map(p=>`
    <div class="card">
      <div class="row">
        ${av({uid:p.uid,avatar:p.avatar||'av_b1',frame:p.frame||'none'},34)}
        <div class="mid"><b>${esc(p.author||'Player')}</b><small>UID: ${esc(p.uid||'—')} · ${esc(p.title||'Poem')}</small></div>
        ${devMode?`<button class="btn red sm" data-delpoem="${esc(p.id)}">Delete</button>`:''}
      </div>
      ${p.text?`<div class="poem-box">${esc(p.text)}</div>`:''}
      ${p.photoUrl?`<img class="poem-img" src="${esc(p.photoUrl)}" alt="Poem">`:''}
    </div>`).join('')||'<div class="empty">No approved poems on wall yet. Tap "Request Poem" (1/day).</div>';

  listEl.innerHTML=devReqHtml+wallHtml;
}

if($('#poemList')){
  $('#poemList').onclick=e=>{
    const appId=e.target.dataset.approvepoem;
    if(appId){
      if(!devMode)return toast('Developer only');
      const rq=poemRequests.find(x=>x.id===appId);if(!rq)return;
      const approvedItem={id:'p_'+Date.now().toString(36),uid:rq.uid,author:rq.author,avatar:rq.avatar||'av_b1',frame:rq.frame||'none',title:rq.title||'Poem',text:rq.text||'',photoUrl:rq.photoUrl||'',ts:Date.now()};
      poems=[approvedItem,...poems];ls.set('sg_poems_cache',poems);
      poemRequests=poemRequests.filter(x=>x.id!==appId);ls.set('sg_poem_requests_cache',poemRequests);
      dbOp(()=>F.setDoc(F.doc(db,'poems_wall',approvedItem.id),approvedItem));
      dbOp(()=>F.deleteDoc(F.doc(db,'poem_requests',appId)));
      renderPoems();toast('Approved & uploaded to Poems Wall!');return;
    }
    const rejId=e.target.dataset.rejectpoem;
    if(rejId){
      if(!devMode)return toast('Developer only');
      poemRequests=poemRequests.filter(x=>x.id!==rejId);ls.set('sg_poem_requests_cache',poemRequests);
      dbOp(()=>F.deleteDoc(F.doc(db,'poem_requests',rejId)));
      renderPoems();toast('Request removed');return;
    }
    const delId=e.target.dataset.delpoem;
    if(delId){
      if(!devMode)return toast('Developer only');
      poems=poems.filter(x=>x.id!==delId);ls.set('sg_poems_cache',poems);
      dbOp(()=>F.deleteDoc(F.doc(db,'poems_wall',delId)));
      renderPoems();toast('Poem deleted');
    }
  };
}

function shrinkImg(f,max=800){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.72))};im.src=r.result};r.readAsDataURL(f)})}

if($('#openPoemReqBtn')){
  $('#openPoemReqBtn').onclick=()=>{
    if(!devMode && me.poemReqDay===today()){
      return toast('You can send only 1 poem request per day.');
    }
    const m=modal('Request Poem Upload (1/Day)',`
      <p style="font-size:12px;color:var(--mu)">Sent to Developer. If approved, it appears on the Poems Wall with your Name &amp; UID.</p>
      <label>Title</label><input id="pmT" maxlength="60" placeholder="Poem or note title">
      <label>Poem / Text</label><textarea id="pmX" maxlength="1000" style="min-height:100px" placeholder="Write poem or text..."></textarea>
      <label>Photo URL or Image</label><input id="pmImgUrl" placeholder="https://... or choose image below">
      <input type="file" id="pmImgFile" accept="image/*" style="margin-top:6px">
      <button class="btn full" id="pmSendReq">Send Request to Developer</button>
    `);
    let chosenImg='';
    $('#pmImgFile',m).onchange=e=>{const f=e.target.files[0];if(!f)return;shrinkImg(f).then(d=>{chosenImg=d;$('#pmImgUrl',m).value='[Image attached]'},()=>toast('Image failed'))};
    $('#pmSendReq',m).onclick=()=>{
      const text=$('#pmX',m).value.trim(), rawUrl=$('#pmImgUrl',m).value.trim();
      const photoUrl=chosenImg||(rawUrl.startsWith('http')?rawUrl:'');
      if(!text&&!photoUrl)return toast('Write text or add photo');
      const reqId='pr_'+Date.now().toString(36);
      const reqItem={id:reqId,uid,author:me.name,avatar:me.avatar,frame:me.frame,title:$('#pmT',m).value.trim()||'Poem',text,photoUrl,ts:Date.now()};
      poemRequests=[reqItem,...poemRequests];ls.set('sg_poem_requests_cache',poemRequests);
      if(!devMode){me.poemReqDay=today();saveMe()}
      dbOp(()=>F.setDoc(F.doc(db,'poem_requests',reqId),reqItem));
      renderPoems();m.close();toast('Poem request sent to Developer!');
    };
  };
}

/* Pinned notice (Strictly Developer Only) */
let notice=ls.get('sg_notice',null);
function renderNotice(){
  const b=$('#noticeBox');if(!b)return;
  if(!notice||!notice.text){b.hidden=true;return}
  b.hidden=false;b.innerHTML=`<span style="color:var(--ac);display:inline-flex;flex-shrink:0;margin-top:1px">${UI_SVG.pin}</span><span>${esc(notice.text)}</span>`;
}
if($('#noticeBtn')){
  $('#noticeBtn').onclick=()=>{
    if(!devMode)return toast('Developer only');
    const m=modal('Pinned Notice',`<label>Short announcement shown to every user</label><textarea id="ntX" maxlength="140">${esc(notice?.text||'')}</textarea><button class="btn full" id="ntS">Publish Notice</button><button class="btn ghost full" id="ntC">Clear Notice</button>`);
    const put=txt=>{
      if(!devMode)return;
      notice=txt?{text:txt,ts:Date.now()}:null;ls.set('sg_notice',notice);renderNotice();
      dbOp(()=>txt?F.setDoc(F.doc(db,'config','notice'),notice):F.deleteDoc(F.doc(db,'config','notice')),()=>toast('Could not sync notice'));
      m.close();toast(txt?'Notice published':'Notice cleared');
    };
    $('#ntS',m).onclick=()=>put($('#ntX',m).value.trim());$('#ntC',m).onclick=()=>put('');
  };
}
