"use strict";(function(M){function x(){return M.PartyRoomExtrasRules||null}function L(e){const a=Math.max(0,Math.floor(Number(e||0))),t=Math.floor(a/60),s=a%60;return`${String(t).padStart(2,"0")}:${String(s).padStart(2,"0")}`}function ee(e){const a=Math.max(0,Math.floor((Date.now()-Number(e||Date.now()))/1e3));return a<60?"Just now":a<3600?`${Math.floor(a/60)}m ago`:`${Math.floor(a/3600)}h ago`}const te="sg_party_daily_tasks_v1";let oe=0;function D(){const e=x(),a=typeof ls<"u"?ls.get(te,null):null;return e&&typeof e.normalizeDailyState=="function"?e.normalizeDailyState(a,Date.now()):a||{dayKey:"",staySec:0,claimedBoxes:[],completedTasks:[],claimedTasks:[]}}function G(e){typeof ls<"u"&&ls.set(te,e)}function H(e){const a=x();if(!a||!e)return;const t=a.markDailyQuickTaskDone(D(),e,Date.now());G(t),U()}function ke(){oe||(oe=setInterval(()=>{if(typeof getCurrentVrRoomId=="function"&&!getCurrentVrRoomId())return;const e=D();if(e.staySec=Number(e.staySec||0)+1,G(e),U(),typeof partyRooms<"u"&&typeof activePartyRoomId<"u"&&activePartyRoomId){const a=partyRooms.find(s=>s&&s.id===activePartyRoomId),t=x();if(a&&a.pkSession&&a.pkSession.status==="active"&&t){const s=t.evaluatePkTimerState(a.pkSession,Date.now());if(s.ended)de(a,"pk-end");else{const i=document.querySelector('[data-testid="vr-pk-clock"]');i&&(i.textContent=L(s.remainingSec))}}}},1e3))}function q(){return!!(typeof getActiveVipTier=="function"&&typeof me<"u"&&me&&getActiveVipTier(me)||typeof me<"u"&&me&&me.ownedRoom&&me.ownedRoom.unlocked)}function V(e){const a=x();if(!a)return null;const t=D(),s=q();return a.evaluateDailyTasks(t,{nowMs:Date.now(),roomStaySec:t.staySec,isVip:s})}function U(){const e=typeof partyRooms<"u"&&typeof activePartyRoomId<"u"?partyRooms.find(s=>s&&s.id===activePartyRoomId):null;if(!e)return;const a=V(e),t=a?a.claimableCount:0;document.querySelectorAll("[data-daily-badge]").forEach(s=>{s.textContent=t>0?String(t):"",s.hidden=t<=0})}function I(e,a,t){const s=x();!e||!s||(e.operationLog=s.appendOperationRecord(e,uid,typeof me<"u"&&me?.name||"Owner",a,t,Date.now()))}function $e(e){return e?e.musicIconEnabled!==!1:!0}function Re(e){if(!e||!$e(e)||e.mode==="video"&&e.mediaPlayMode!=="audio")return"";const a=typeof getRoomPlaylist=="function"?getRoomPlaylist(e):Array.isArray(e.queue)?e.queue:[],t=!!(e.musicUrl||e.musicTitle||a.length),s=!!(e.musicPlaying&&(e.musicUrl||a.length)),i=!!e._musicDrawerOpen,r=Number.isFinite(Number(e.queueIndex))?Number(e.queueIndex):Number(e.musicQueueIndex??0),l=a&&a[r]||a&&a[0]||null,u=e.musicTitle||l&&l.title||"Room Audio Track",c=e.musicThumb||l&&(l.thumbnail||l.artworkUrl)||"";return i?`
      <div class="pfs-audio-bar pfs-audio-floating-panel active ${s?"playing":""}" data-testid="vr-audio-stage-bar">
        <div class="pfs-audio-top">
          <div class="pfs-audio-left">
            <span class="pfs-audio-disc ${s?"spin":""} ${c?"has-art":""}" aria-hidden="true">${c?`<img class="pfs-audio-cover" src="${esc(c)}" alt="" loading="lazy">`:"\u266A"}</span>
            <div class="pfs-audio-meta">
              <b data-testid="vr-audio-title">${esc(t?u:"Room Music")}</b>
              <small>${esc(t?s?"Playing live":"Paused":"Tap + Song to add")}</small>
            </div>
          </div>
          <div class="pfs-audio-acts">
            ${t?`<button type="button" class="pfs-aud-btn ${s?"gold":"ok"}" data-pfs-act="audio-toggle" data-testid="vr-audio-toggle-btn" aria-label="${s?"Pause":"Play"}">${s?"\u23F8":"\u25B6"}</button>`:""}
            ${t?'<button type="button" class="pfs-aud-btn" data-pfs-act="audio-next" data-testid="vr-audio-next-btn" aria-label="Next song">\u23ED</button>':""}
            <button type="button" class="pfs-aud-btn add" data-pfs-act="open-music" data-testid="vr-add-song-btn" aria-label="Add song">+ Song</button>
            <button type="button" class="pfs-aud-btn" data-pfs-act="toggle-music-drawer" data-testid="vr-music-dock-btn" aria-label="Minimize to corner icon">\u2199</button>
          </div>
        </div>
      </div>
    `:`
        <div class="pfs-audio-corner-wrap" data-testid="vr-audio-stage-bar">
          <button type="button" class="pfs-music-corner-btn ${s?"playing":""} ${c?"has-art":""}" data-pfs-act="toggle-music-drawer" data-testid="vr-music-corner-btn" aria-label="Open Room Music Controls" title="${esc(t?u:"Add or play song")}">
            <span class="pfs-music-spin-ring ${s?"spin":""}" aria-hidden="true"></span>
            <span class="pfs-music-core-ico ${s?"spin":""}" aria-hidden="true">${c?`<img src="${esc(c)}" alt="" loading="lazy">`:"\u266A"}</span>
          </button>
        </div>
      `}function ae(e,a,t){if(!e||!a||!assertRoomPerm(e,"change_mode"))return;const s=typeof PARTY_MODES_META<"u"&&PARTY_MODES_META[a]||{id:a,name:a,desc:""};if(e.mode===a){toast(`Already in ${s.name} mode`);return}const i=modal("Switch Room Mode?",`
      <div class="rmc-shell" data-testid="vr-mode-confirm-modal">
        <p class="rmc-desc">Switch this room from <b>${esc(PARTY_MODES_META[e.mode]?.name||e.mode)}</b> to <b>${esc(s.name)}</b>?</p>
        <small class="rmc-sub">${esc(s.desc)} \xB7 Active guest mics will stand up while the new stage loads.</small>
        <div class="rmc-acts">
          <button type="button" class="btn ghost full" id="rmcCancel" data-testid="vr-mode-confirm-cancel">Cancel</button>
          <button type="button" class="btn gold full" id="rmcConfirm" data-testid="vr-mode-confirm-ok">Confirm</button>
        </div>
      </div>
    `,"rmc-modal");$("#rmcCancel",i).onclick=()=>i.close(),$("#rmcConfirm",i).onclick=()=>{if(!assertRoomPerm(e,"change_mode"))return;const r=e.mode||"normal",l=PARTY_MODES_META[r]?.name||r,u=typeof me<"u"&&me&&me.name||"Admin",c=window.PartyModeStagesRules||null,d=c?c.buildModeSwitchCleanupPlan(r,a,u):null;if(window.PartyModeStages&&typeof window.PartyModeStages.onModeWillChange=="function"&&window.PartyModeStages.onModeWillChange(r,a),d&&d.standUpGuestMics&&c&&typeof c.applyGuestMicStandUp=="function"){const m=(typeof getEffectiveOwnerUid=="function"?getEffectiveOwnerUid(e):e.activeHostUid||e.hostUid)||uid;e.seats=c.applyGuestMicStandUp(e.seats,m),e.members&&typeof e.members=="object"&&Object.keys(e.members).forEach(f=>{e.members[f]&&f!==m&&(e.members[f].seatIdx=null)})}const p=Date.now();e.mode=a,e.mediaPlayMode=a==="video"?"video":"audio",e.modeUpdatedAt=p;const n=d&&d.systemLog||`\u{1F504} ${u} changed the mode from ${l} to ${s.name}`;e.chat=[...e.chat||[],{id:"mode_"+p.toString(36),type:"sys",text:n,ts:p}].slice(-45),I(e,"Changed Room Mode",`${l} \u2192 ${s.name}`),e.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(e),persistPartyRoom(e,{fullReplace:!0}),toast(`Room mode switched to ${s.name}`),i.close(),typeof t=="function"&&t()}}function se(e){if(!e)return;const a=Number.isFinite(Number(e.volume))?Number(e.volume):75,t=modal("\u{1F39A}\uFE0F Room Audio & Video Volume",`
      <div class="rvol-shell" data-testid="vr-volume-modal">
        <div class="rvol-top">
          <span>Master Output</span>
          <b id="rvolVal" data-testid="vr-volume-value">${a}%</b>
        </div>
        <input type="range" id="rvolRange" min="0" max="100" value="${a}" aria-label="Room volume percentage" data-testid="vr-volume-slider">
        <div class="rvol-presets">
          <button type="button" class="btn sm ghost" data-rvol="0">Mute</button>
          <button type="button" class="btn sm ghost" data-rvol="35">35%</button>
          <button type="button" class="btn sm ghost" data-rvol="70">70%</button>
          <button type="button" class="btn sm ok" data-rvol="100">100%</button>
        </div>
      </div>
    `);function s(r){const l=Math.max(0,Math.min(100,Math.round(Number(r))));e.volume=l;const u=$("#rvolVal",t),c=$("#rvolRange",t);u&&(u.textContent=`${l}%`),c&&(c.value=String(l)),typeof PartyAudioPlayer<"u"&&typeof PartyAudioPlayer.setVolume=="function"&&PartyAudioPlayer.setVolume(l/100),typeof PartyVideoSync<"u"&&typeof PartyVideoSync.setVolume=="function"&&PartyVideoSync.setVolume(l),persistPartyRoom(e)}const i=$("#rvolRange",t);i&&(i.oninput=()=>s(i.value)),$$("[data-rvol]",t).forEach(r=>{r.onclick=()=>s(r.dataset.rvol)})}function Se(e){if(!e)return;const a=["Spam or scam links","Abusive voice or chat","Inappropriate video/audio","Impersonation / Fake room"],t=modal("\u{1F6A9} Report Room",`
      <div class="list" style="gap:8px" data-testid="vr-report-modal">
        <small style="color:var(--mu)">Select a reason to report <b>${esc(e.title)}</b> (ID ${esc(e.fixedId||e.shortId)}):</small>
        ${a.map(s=>`<button type="button" class="btn ghost full" data-rep-reason="${esc(s)}">${esc(s)}</button>`).join("")}
      </div>
    `);$$("[data-rep-reason]",t).forEach(s=>{s.onclick=()=>{toast(`\u{1F6A9} Report submitted: ${s.dataset.repReason}`),t.close()}})}function Pe(e){if(!e)return;const a=partyRooms.find(c=>c&&c.id===e.id)||e,t={normal:"\u{1F399}\uFE0F",acquaint:"\u{1F49E}",auction:"\u{1F528}",video:"\u{1F3AC}",games:"\u{1F3AE}"},s={normal:["#6e7eff","#22d3ee"],acquaint:["#f472b6","#fb7185"],auction:["#f59e0b","#f97316"],video:["#ef4444","#a855f7"],games:["#22c55e","#14b8a6"]},i={Friends:"\u{1F465}",Music:"\u{1F3A7}",Game:"\u{1F3AE}",Chats:"\u{1F4AC}"},r=(c,d,p,n,m,f,o)=>`
      <button type="button" class="rmd-fn-item rmd2-fn ${o||""}" data-rmd-fn="${c}" data-testid="rmd-fn-${c}" aria-label="${esc(n)}" title="${esc(n)}" style="--c1:${m};--c2:${f}">
        <b class="rmd2-bub"><span>${d}</span></b><em>${esc(p)}</em>
      </button>`,l=(c,d,p,n,m,f,o,b)=>`
      <button type="button" class="rmd-fn-item rmd2-sw ${d?"on":""}" data-rmd-fn="${c}" data-testid="rmd-fn-${c}" role="switch" aria-checked="${d?"true":"false"}" aria-label="${esc(f)}" title="${esc(f)}" data-ico-on="${p}" data-ico-off="${n}" style="--c1:${o};--c2:${b}">
        <b class="rmd2-bub"><span>${d?p:n}</span></b><em>${esc(m)}</em><i class="rmd2-knob" aria-hidden="true"></i>
      </button>`,u=modal("Room Mode & Function",`
      <div class="rmd-shell rmd2" data-testid="vr-room-menu-drawer">
        <div class="rmd-mode-grid rmd2-modes" role="group" aria-label="Room mode">
          ${Object.values(PARTY_MODES_META).map(c=>{const d=s[c.id]||["#6e7eff","#22d3ee"];return`
            <button type="button" class="rmd-mode-tile rmd2-mode ${a.mode===c.id?"active":""}" data-rmd-mode="${esc(c.id)}" data-testid="rmd-mode-${esc(c.id)}" aria-pressed="${a.mode===c.id?"true":"false"}" aria-label="${esc(c.name)} mode" style="--c1:${d[0]};--c2:${d[1]}">
              <b class="rmd2-bub"><span class="rmd-tile-ico" aria-hidden="true">${t[c.id]||"\u2728"}</span></b>
              <span class="rmd-tile-lbl">${esc(c.name)}</span>
              <i class="rmd2-check" aria-hidden="true">\u2713</i>
            </button>`}).join("")}
        </div>

        <div class="rmd-tag-row rmd2-tags" role="group" aria-label="Room tag">
          ${PARTY_TAGS.map(c=>`
            <button type="button" class="rmd-tag-btn ${a.tag===c?"active":""}" data-rmd-tag="${esc(c)}" data-testid="rmd-tag-${esc(c.toLowerCase())}"><span aria-hidden="true">${i[c]||"\u{1F3F7}\uFE0F"}</span>${esc(c)}</button>
          `).join("")}
        </div>

        <div class="rmd2-switches">
          ${l("gift-sounds",a.giftSoundsOn!==!1,"\u{1F514}","\u{1F515}","Gifts","Gift Sounds","#fbbf24","#f59e0b")}
          ${l("rally",a.rallyReceiveOn!==!1,"\u{1F4E3}","\u{1F4E3}","Rally","Rally Receive","#fb7185","#f97316")}
          ${l("music-icon",a.musicIconEnabled!==!1,"\u{1F3B5}","\u{1F6AB}","Music","Music Icon","#f472b6","#a855f7")}
        </div>

        <div class="rmd2-group">
          <div class="rmd2-gt">Room</div>
          <div class="rmd-fn-grid rmd2-grid">
            ${r("level","\u{1F4C8}","Level","Level & Perks","#22d3ee","#6e7eff")}
            ${r("backgrounds","\u{1F3A8}","Wallpaper","Backgrounds","#a855f7","#ec4899")}
            ${r("invite","\u{1F465}","Invite","Invite Friends","#38bdf8","#6e7eff")}
            ${r("perks","\u{1F451}","Perks","Room Perks","#fbbf24","#f59e0b")}
            ${r("settings","\u2699\uFE0F","Settings","Settings","#94a3b8","#64748b")}
            ${r("volume","\u{1F39A}\uFE0F","Volume","Volume","#34d399","#22d3ee")}
          </div>
        </div>

        <div class="rmd2-group">
          <div class="rmd2-gt">Fun</div>
          <div class="rmd-fn-grid rmd2-grid rmd2-grid4">
            ${r("music","\u266A","Add Song","Add Song","#f472b6","#a855f7")}
            ${r("pk","\u2694\uFE0F","PvP","Create PvP","#ef4444","#f97316")}
            ${r("wtw","\u{1F3C6}","Winner","Who's Winner","#fbbf24","#f97316")}
            ${r("daily","\u{1F9F0}","Daily","Daily Task","#22c55e","#84cc16")}
          </div>
        </div>

        <div class="rmd2-foot">
          <button type="button" class="rmd-fn-item rmd2-report" data-rmd-fn="report" data-testid="rmd-fn-report" aria-label="Report Room"><span>\u{1F6A9}</span><em>Report</em></button>
          <button type="button" class="rmd-fn-item danger rmd2-exit" data-rmd-fn="exit" data-testid="rmd-fn-exit" aria-label="Exit room"><span>\u{1F6AA}</span><em>Exit</em></button>
        </div>
      </div>
    `,"rmd-sheet-modal");u.addEventListener("click",c=>{const d=partyRooms.find(o=>o&&o.id===e.id)||e,p=c.target.closest("[data-rmd-mode]");if(p){const o=p.dataset.rmdMode;if(!assertRoomPerm(d,"change_mode"))return;if(d.mode===o){toast(`Room is already in ${PARTY_MODES_META[o]?.name||o} mode`);return}ae(d,o,()=>u.close());return}const n=c.target.closest("[data-rmd-tag]");if(n){if(!assertRoomPerm(d,"edit_settings"))return;d.tag=n.dataset.rmdTag,I(d,"Changed Room Tag",d.tag),d.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(d),persistPartyRoom(d),$$("[data-rmd-tag]",u).forEach(o=>o.classList.toggle("active",o.dataset.rmdTag===d.tag)),toast(`Room tag updated to ${d.tag}`);return}const m=c.target.closest("[data-rmd-fn]");if(!m)return;const f=m.dataset.rmdFn;if(f==="level")u.close(),j(d,"perks");else if(f==="backgrounds")u.close(),j(d,"backgrounds");else if(f==="invite")u.close(),typeof openPartyInviteModal=="function"&&openPartyInviteModal(d);else if(f==="gift-sounds")d.giftSoundsOn=d.giftSoundsOn===!1,m.classList.toggle("on",d.giftSoundsOn!==!1),m.setAttribute("aria-checked",d.giftSoundsOn!==!1?"true":"false"),m.querySelector("span").textContent=d.giftSoundsOn!==!1?"\u{1F514}":"\u{1F515}",persistPartyRoom(d),toast(d.giftSoundsOn?"\u{1F514} Gift Sounds ON":"\u{1F515} Gift Sounds OFF");else if(f==="report")u.close(),Se(d);else if(f==="exit")u.close(),typeof closePartyRoom=="function"&&closePartyRoom();else if(f==="rally")d.rallyReceiveOn=d.rallyReceiveOn===!1,m.classList.toggle("on",d.rallyReceiveOn!==!1),m.setAttribute("aria-checked",d.rallyReceiveOn!==!1?"true":"false"),persistPartyRoom(d),toast(d.rallyReceiveOn?"\u{1F4E3} Rally Receive enabled":"Rally Receive muted");else if(f==="settings")u.close(),Y(d);else if(f==="volume")u.close(),se(d);else if(f==="daily")u.close(),ie(d);else if(f==="pk")u.close(),re(d);else if(f==="wtw")u.close(),ce(d);else if(f==="music")u.close(),typeof openPartyMusicModal=="function"&&openPartyMusicModal(d);else if(f==="music-icon"){d.musicIconEnabled=d.musicIconEnabled===!1,d._musicDrawerOpen=!1,m.classList.toggle("on",d.musicIconEnabled!==!1),m.setAttribute("aria-checked",d.musicIconEnabled!==!1?"true":"false");const o=m.querySelector("span");o&&(o.textContent=d.musicIconEnabled!==!1?"\u{1F3B5}":"\u{1F6AB}"),persistPartyRoom(d),toast(d.musicIconEnabled!==!1?"\u{1F3B5} Music icon ON":"\u{1F6AB} Music icon OFF")}else f==="perks"&&(u.close(),typeof openPartyAdvancedPanel=="function"&&openPartyAdvancedPanel(d,"perks"))})}function xe(e,a){if(!e)return;const t=x(),s=typeof PRR=="function"?PRR():null,i=Number(a),r=t&&typeof t.getSeatTapActions=="function"?t.getSeatTapActions(e,uid,i):{seatIdx:i,occupied:!!(e.seats&&e.seats[String(i)]),isLocked:!1,occupant:e.seats&&e.seats[String(i)],actions:[]},l=r.occupant,u=i===0&&s&&typeof s.getRoomOwnerDisplayInfo=="function"?s.getRoomOwnerDisplayInfo(e,Date.now(),s.DEFAULT_STALE_MS):null,c=l||(i===0&&u?{uid:u.uid,name:u.name,avatar:u.avatar,frame:u.frame||"none"}:null),d=c&&typeof window.resolvePartyUserProfile=="function"?window.resolvePartyUserProfile(c,{fallbackName:c.name,fallbackAvatar:c.avatar,fallbackFrame:c.frame}):c?{...c,badges:[],userForAvatar:c}:null,p=d&&typeof window.renderPartyUserBadgesHtml=="function"?window.renderPartyUserBadgesHtml(d.badges):"",n=i===0?u&&!u.online?"Room Owner \xB7 Offline":"Owner Stage \xB7 Mic #1":i===9?"\u2B50 Owner Side Seat \xB7 Co-Host Mic":i===1&&e.partnerSeat?"\u{1F49E} Partner Seat \xB7 Mic #2":i<4?`Seat ${i} \xB7 Mic #${i+1}`:`Seat ${i} \xB7 Listener`,m=l&&l.uid||d&&d.uid||"",f=i===9?"Owner Side Seat":`Seat ${i}`,o=modal(d?esc(d.name):f,`
      <div class="sas-shell" data-testid="vr-seat-action-sheet" data-seat-target="${i}">
        <div class="sas-head ${m?"is-clickable":""}" ${m?`data-sas-act="view_profile" role="button" tabindex="0" title="Tap to visit ${esc(d?d.name:"Player")}'s profile"`:""}>
          ${d?av(d.userForAvatar,46):`<div class="sas-empty-ico">${r.isLocked?"\u{1F512}":i===9?"\u2B50":"\u{1F4BA}"}</div>`}
          <div class="sas-meta">
            <b>${d?esc(d.name):r.isLocked?`${f} (Closed)`:`${f} (Open)`}</b>
            <small>${esc(n)}${m?" \xB7 Tap for Profile \u203A":""}</small>
            ${p}
          </div>
        </div>
        <div class="sas-actions">
          ${r.actions.map(b=>`<button type="button" class="btn ${b.id==="cancel"?"ghost":b.id==="kick"||b.id==="leave_seat"?"red":b.id==="sit"||b.id==="gift"?"ok":b.id==="view_profile"?"gold":"ghost"} full sas-btn ${b.allowed?"":"is-locked"}" data-sas-act="${esc(b.id)}" data-testid="sas-act-${esc(b.id)}">
              <span>${b.icon} ${esc(b.label)}</span>
              ${b.allowed?"":'<small class="sas-lock-tag">\u{1F512}</small>'}
            </button>`).join("")}
        </div>
      </div>
    `,"sas-sheet-modal");o.addEventListener("click",async b=>{const R=b.target.closest("[data-sas-act]");if(!R)return;const P=R.dataset.sasAct,S=r.actions.find(w=>w.id===P);if(P==="cancel"){o.close();return}if(P==="view_profile"){if(!m)return;o.close(),typeof openPublicProfile=="function"&&openPublicProfile(m);return}if(S&&!S.allowed){toast(`\u{1F512} ${S.reason||"Permission required"}`);return}const g=partyRooms.find(w=>w&&w.id===e.id)||e;if(P==="sit")Array.isArray(g.lockedSeats)&&g.lockedSeats.includes(i)&&canModerateRoom(g)&&(g.lockedSeats=g.lockedSeats.filter(w=>w!==i)),partyTakeSeat(g,i),o.close();else if(P==="leave_seat")partyLeaveSeat(g),o.close();else if(P==="toggle_lock"){if(!assertRoomPerm(g,"lock_seat"))return;const w=new Set(Array.isArray(g.lockedSeats)?g.lockedSeats:[]),k=!w.has(i);k?(w.add(i),g.seats&&g.seats[String(i)]&&delete g.seats[String(i)]):w.delete(i),g.lockedSeats=[...w].sort((y,h)=>y-h),I(g,k?"Closed Seat":"Opened Seat",`Seat ${i}`),g.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(g),persistPartyRoom(g,{fullReplace:!0}),toast(k?`\u{1F512} Seat ${i} closed`:`\u{1F513} Seat ${i} opened`),o.close()}else if(P==="toggle_mute"){const w=g.seats&&g.seats[String(i)];if(!w){o.close();return}if(w.uid!==uid&&!assertRoomPerm(g,"mute_member"))return;const k=!w.muted;if(w.uid===uid&&typeof PartyWebRtcMesh<"u"){if(k)PartyWebRtcMesh.setMicMuted(!0);else if(!await PartyWebRtcMesh.enableMic(!0,{hqAudio:!!g.hqAudio,fromToggle:!0}))return}w.muted=k;const y=typeof isMicSeatIndex=="function"?isMicSeatIndex(i,g):i>=0&&i<4||i===9&&!!g.ownerSideSeat;w.speaking=!k&&y,w.uid===uid&&!k&&typeof PartyWebRtcMesh<"u"&&typeof PartyWebRtcMesh.syncMicPeers=="function"&&PartyWebRtcMesh.syncMicPeers(g),I(g,w.muted?"Muted Seat":"Unmuted Seat",`${w.name} (Seat ${i})`),persistPartyRoom(g),toast(w.muted?`\u{1F507} ${w.name} muted`:`\u{1F399}\uFE0F ${w.name} unmuted`),o.close()}else if(P==="invite")o.close(),typeof openPartyInviteModal=="function"&&openPartyInviteModal(g);else if(P==="gift"&&l)o.close(),typeof openGiftSendModal=="function"&&openGiftSendModal(l.uid,{targetName:l.name,inPartyRoom:g.id});else if(P==="toggle_admin"&&l){if(!assertRoomPerm(g,"manage_admins"))return;const w=s&&s.isRoomAdminOnly(g,l.uid),k=s?s.setRoomAdmin(g,uid,l.uid,!w):{ok:!1,error:"Unable to update admin"};if(!k.ok)return toast(k.error||"Unable to update admin");g.admins=k.admins,I(g,w?"Removed Admin":"Appointed Admin",l.name),g.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(g),persistPartyRoom(g),toast(w?`${l.name} admin removed`:`\u{1F6E1}\uFE0F ${l.name} is now Room Admin`),o.close()}else if(P==="kick"&&l){if(!assertRoomPerm(g,"kick_member"))return;const w=t?t.toggleBlocklistUser(g,uid,me.name||"Owner",{uid:l.uid,name:l.name},!0,Date.now()):null;delete g.seats[String(i)],g.members&&g.members[l.uid]&&delete g.members[l.uid],w&&w.ok&&(g.blocklist=w.blocklist,g.kickedUids=w.kickedUids,g.operationLog=w.operationLog),g.chat=[...g.chat||[],{id:"k_"+Date.now().toString(36),type:"sys",text:`${l.name} was removed by ${me.name}`,ts:Date.now()}].slice(-45),persistPartyRoom(g,{fullReplace:!0}),toast(`${l.name} removed & added to blocklist`),o.close()}})}function Be(e){return new Promise((a,t)=>{if(!e||!e.type||!e.type.startsWith("image/"))return t(new Error("Please choose an image file"));const s=new FileReader;s.onerror=()=>t(new Error("Could not read image")),s.onload=()=>{const i=new Image;i.onerror=()=>t(new Error("Unsupported image format")),i.onload=()=>{let l=i.naturalWidth||i.width||640,u=i.naturalHeight||i.height||960;if(l>960||u>960){const p=Math.min(960/l,960/u);l=Math.max(160,Math.round(l*p)),u=Math.max(160,Math.round(u*p))}const c=document.createElement("canvas");c.width=l,c.height=u;const d=c.getContext("2d");if(!d)return t(new Error("Canvas unavailable"));d.drawImage(i,0,0,l,u);try{const p=c.toDataURL("image/jpeg",.72);a(p)}catch{t(new Error("Could not process image"))}},i.src=String(s.result||"")},s.readAsDataURL(e)})}function ne(e){if(!e||!assertRoomPerm(e,"edit_settings"))return;const a=typeof PRR=="function"?PRR():null,t=partyRooms.find(r=>r&&r.id===e.id)||e,s=a&&typeof a.normalizeRoomRulesText=="function"?a.normalizeRoomRulesText(t.roomRules):t.roomRules||"Be respectful on mic \xB7 Keep chat friendly & spam-free \xB7 Follow Room Owner & Admin guidelines.",i=modal("Edit Room Rules",`
      <div class="rlv-rules-edit" data-testid="vr-rules-edit-modal">
        <label for="rlvRulesInput">Room Rules (visible to everyone inside the room)</label>
        <textarea id="rlvRulesInput" rows="4" maxlength="280" data-testid="vr-rules-textarea">${esc(s)}</textarea>
        <div class="rlv-rules-edit-acts">
          <button type="button" class="btn ghost full" id="rlvRulesCancel">Cancel</button>
          <button type="button" class="btn gold full" id="rlvRulesSave" data-testid="vr-rules-save-btn">Save Rules</button>
        </div>
      </div>
    `,"rlv-modal");$("#rlvRulesCancel",i).onclick=()=>i.close(),$("#rlvRulesSave",i).onclick=()=>{if(!assertRoomPerm(t,"edit_settings"))return;const r=partyRooms.find(c=>c&&c.id===e.id)||e,l=$("#rlvRulesInput",i)?.value||"",u=a&&typeof a.normalizeRoomRulesText=="function"?a.normalizeRoomRulesText(l):l.trim().slice(0,280)||s;r.roomRules=u,I(r,"Updated Room Rules",u.slice(0,60)),r.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(r),persistPartyRoom(r),toast("Room Rules updated"),i.close()}}function j(e,a){if(!e)return;const t=typeof PRR=="function"?PRR():null,s=x();let i=["overview","perks","backgrounds"].includes(a)?a:"overview";const r=modal("Room Overview & Level",`
      <div class="ri-shell rlv-shell" data-testid="vr-room-info-modal">
        <div class="rlv-tabs" role="tablist" aria-label="Room details sections">
          <button type="button" class="rlv-tab ${i==="overview"?"active":""}" role="tab" aria-selected="${i==="overview"}" data-rlv-tab="overview" data-testid="rlv-tab-overview">Overview</button>
          <button type="button" class="rlv-tab ${i==="perks"?"active":""}" role="tab" aria-selected="${i==="perks"}" data-rlv-tab="perks" data-testid="rlv-tab-perks">Level &amp; Perks</button>
          <button type="button" class="rlv-tab ${i==="backgrounds"?"active":""}" role="tab" aria-selected="${i==="backgrounds"}" data-rlv-tab="backgrounds" data-testid="rlv-tab-backgrounds">Backgrounds</button>
        </div>
        <div id="rlvBody" class="rlv-body"></div>
      </div>
    `,"ri-modal rlv-modal");function l(){return partyRooms.find(n=>n&&n.id===e.id)||e}function u(n,m){return`
        <div class="rlv-exp-card" data-testid="rlv-exp-card">
          <div class="rlv-exp-top">
            <div class="rlv-exp-title">
              <span class="rlv-lv-badge tabular-nums" data-testid="rlv-current-level">Lv.${m.level}</span>
              <div>
                <b>${esc(m.tierName||"Starter Stage")}</b>
                <small>${n.isOwnedRoom?"Permanent Owned Room \xB7 Perks Active":"Earn Room XP from stays, chat &amp; gifts"}</small>
              </div>
            </div>
            <span class="rlv-exp-nums tabular-nums" data-testid="rlv-exp-text">${m.levelXp} / ${m.nextLevelXp} XP</span>
          </div>
          <div class="rlv-bar-track" role="progressbar" aria-valuenow="${m.progressPct}" aria-valuemin="0" aria-valuemax="100">
            <div class="rlv-bar-fill" style="width:${m.progressPct}%"></div>
          </div>
        </div>
      `}function c(){const n=l(),m=$("#rlvBody",r);if(!m)return;$$("[data-rlv-tab]",r).forEach(k=>{const y=k.dataset.rlvTab===i;k.classList.toggle("active",y),k.setAttribute("aria-selected",y?"true":"false")});const f=s?s.normalizeRoomSettings(n):{region:"India"},o=typeof PARTY_COVERS<"u"&&PARTY_COVERS[n.cover]||{name:"Room Cover",bg:"linear-gradient(135deg,#0ea5e9,#6366f1)",glyph:"\u2726"},b=t?t.getOrderedActiveMembers(n,Date.now(),t.DEFAULT_STALE_MS):Object.values(n.members||{}),R=t?t.getRoomAdmins(n):n.admins||[],P=Array.isArray(n.followers)?n.followers:[],S=P.some(k=>k&&k.uid===uid),g=canModerateRoom(n),w=t&&typeof t.getRoomLevelSummary=="function"?t.getRoomLevelSummary(n):{level:1,xp:Number(n.roomXp||0),levelXp:0,nextLevelXp:100,progressPct:0,tierName:"Starter Stage",maxAdmins:3,isOwnedRoom:!!n.isOwnedRoom,perks:[]};if(i==="overview"){const k=t&&typeof t.getRoomOwnerDisplayInfo=="function"?t.getRoomOwnerDisplayInfo(n,Date.now(),t.DEFAULT_STALE_MS):null,y=[];k&&k.uid&&!b.some(v=>v&&v.uid===k.uid)&&y.push({uid:k.uid,name:k.name,avatar:k.avatar,frame:k.frame||"none",seatIdx:null,offlineOwner:!0}),b.forEach(v=>y.push(v));const h=t&&typeof t.normalizeRoomRulesText=="function"?t.normalizeRoomRulesText(n.roomRules):n.roomRules||"Be respectful on mic \xB7 Keep chat friendly & spam-free \xB7 Follow Room Owner & Admin guidelines.";m.innerHTML=`
          <div class="ri-hero">
            <div class="ri-cover" style="background:${o.bg}" aria-hidden="true">${o.glyph}</div>
            <div class="ri-hero-meta">
              <b class="ri-title" data-testid="ri-title">${esc(n.title)}</b>
              <div class="ri-id-line">
                <span class="tabular-nums">ID ${esc(n.fixedId||n.shortId)}</span>
                <button type="button" class="ri-copy-btn" id="riCopyId" aria-label="Copy Room ID">Copy</button>
              </div>
              <div class="ri-meta-line">
                <span>${esc(n.tag||"Friends")}</span>
                <span aria-hidden="true">\xB7</span>
                <span>${n.isOwnedRoom?"Permanent Owned Room":"Normal Room"}</span>
                <span aria-hidden="true">\xB7</span>
                <span class="tabular-nums">Lv.${w.level}</span>
              </div>
            </div>
          </div>

          ${u(n,w)}

          <div class="ri-stats-grid" data-testid="ri-stats-grid">
            <div class="ri-stat"><b class="tabular-nums" data-testid="ri-online-cnt">${Math.max(1,b.length)}</b><small>Online</small></div>
            <div class="ri-stat"><b class="tabular-nums">${Math.max(b.length,Object.keys(n.members||{}).length)}</b><small>Members</small></div>
            <div class="ri-stat"><b class="tabular-nums" id="riFansCnt">${P.length}</b><small>Fans</small></div>
            <div class="ri-stat"><b>${esc(f.region)}</b><small>Region</small></div>
          </div>

          <div class="ri-announce">
            <div class="ri-sec-hdr">
              <small class="ri-sec-lbl">Room Rules</small>
              ${g?'<button type="button" class="ri-copy-btn" id="riEditRulesBtn">Edit</button>':""}
            </div>
            <p>${esc(h)}</p>
          </div>

          <div class="ri-members-sec">
            <div class="ri-sec-hdr">
              <small class="ri-sec-lbl">Owner &amp; Admins</small>
              <small class="tabular-nums">${R.length}/${w.maxAdmins||3} Admins</small>
            </div>
            <div class="ri-member-list">
              ${y.map(v=>{const T=isSingleOwner(n,v.uid),A=!T&&R.includes(v.uid),B=typeof window.resolvePartyUserProfile=="function"?window.resolvePartyUserProfile(v,{fallbackName:v.name,fallbackAvatar:v.avatar,fallbackFrame:v.frame}):{...v,badges:[],userForAvatar:v},_=typeof window.renderPartyUserBadgesHtml=="function"?window.renderPartyUserBadgesHtml(B.badges):"",O=T?v.offlineOwner?"Offline \xB7 Permanent Owner":v.seatIdx!=null?`Online \xB7 Seat ${v.seatIdx}`:"Online \xB7 Owner":v.seatIdx===9?"\u2B50 Owner Side Seat":v.seatIdx!=null?`Seat ${v.seatIdx}`:"Listener";return`<button type="button" class="ri-member-row is-clickable ${T?"is-owner-row":""}" data-vr-member-prof="${esc(v.uid||"")}" data-user-frame="${esc(B.frame||"none")}" title="Visit ${esc(B.name)}'s profile">
                  ${av(B.userForAvatar,38)}
                  <div class="ri-m-info">
                    <b>${esc(B.name)}</b>
                    <small>${esc(O)}</small>
                    ${_}
                  </div>
                  ${T?'<span class="pfs-owner-tag" data-testid="ri-owner-badge">OWNER</span>':A?'<span class="pfs-role-chip admin" data-testid="ri-admin-badge">ADMIN</span>':'<span class="ri-m-role">Profile \u203A</span>'}
                </button>`}).join("")||'<div class="mp-empty">No active members</div>'}
            </div>
          </div>

          <div class="ri-footer-acts">
            <button type="button" class="btn ${S?"gold":"ok"} full" id="riFollowBtn" data-testid="ri-follow-btn">${S?"Following Room":"+ Follow Room"}</button>
            <button type="button" class="btn ghost full" id="riSettingsBtn" data-testid="ri-open-settings-btn">Room Settings</button>
          </div>
        `}else if(i==="perks"){const k=Array.isArray(w.perks)&&w.perks.length?w.perks:t&&Array.isArray(t.ROOM_LEVEL_PERKS_TABLE)?t.ROOM_LEVEL_PERKS_TABLE:[],y=Number(n.boostedUntil||0)>Date.now();m.innerHTML=`
          <div class="rlv-perks-view" data-testid="vr-level-perks-tab">
            ${u(n,w)}

            <div class="rlv-quick-strip">
              <div class="rlv-q-item">
                <small>Admins Limit</small>
                <b class="tabular-nums">${R.length} / ${w.maxAdmins||3}</b>
              </div>
              <div class="rlv-q-item">
                <small>Partner Seat</small>
                <b>${n.partnerSeat?"Active":"Seat 1 Ready"}</b>
              </div>
              <div class="rlv-q-item">
                <small>Lobby Boost</small>
                <b>${y?"Active":"Ready"}</b>
              </div>
            </div>

            <div class="rlv-table-wrap">
              <div class="rlv-table-head">
                <span>Level</span>
                <span>Level-Up Perks &amp; Room Backgrounds</span>
                <span>Status</span>
              </div>
              ${k.map(h=>{const v=!!h.unlocked;return`<div class="rlv-table-row ${v?"is-unlocked":"is-locked"}" data-testid="rlv-perk-lv-${h.level}">
                  <div class="rlv-t-lv">
                    <b class="tabular-nums">Lv.${h.level}</b>
                    <small class="tabular-nums">${h.xpRequired} XP</small>
                  </div>
                  <div class="rlv-t-desc">
                    <b>${esc(h.perkTitle)}</b>
                    <small>${esc(h.perkDetail)}</small>
                  </div>
                  <div class="rlv-t-stat">
                    ${v?`<button type="button" class="rlv-status-chip unlocked" data-rlv-jump-bg="${esc(h.bgId)}">${h.unlockedByOwned?"Owned":"Active"}</button>`:`<span class="rlv-status-chip locked tabular-nums">Lv.${h.level}</span>`}
                  </div>
                </div>`}).join("")}
            </div>

            <div class="ri-footer-acts">
              <button type="button" class="btn gold full" data-rlv-switch="backgrounds" data-testid="rlv-go-bg-btn">Choose Room Background</button>
              <button type="button" class="btn ghost full" id="rlvOpenAdvBtn">Manage Admins &amp; Mic</button>
            </div>
          </div>
        `}else if(i==="backgrounds"){const k=t&&Array.isArray(t.ROOM_THEMES)?t.ROOM_THEMES:[{id:"default",name:"Default",desc:"Balanced twilight indigo studio.",swatch:"linear-gradient(145deg,#1b2540,#26355c,#192238)"},{id:"dark",name:"Dark",desc:"Sleek midnight slate surface.",swatch:"linear-gradient(145deg,#0b101b,#131c2e,#090d16)"},{id:"light",name:"Light",desc:"Soft sky-lavender daylight tint.",swatch:"linear-gradient(145deg,#d7e7fb,#e6edfc,#dbe5f8)"},{id:"gradient",name:"Gradient",desc:"Luminous violet-aurora gradient.",swatch:"linear-gradient(145deg,#312e81,#5b21b6,#0f4c81)"}],y=typeof getEffectiveRoomTheme=="function"?getEffectiveRoomTheme(n):n.roomTheme||"default",h=k.find(E=>E.id===y)||k[0],v=E=>!!(t&&typeof t.isVideoBackground=="function"&&t.isVideoBackground(E)),T=(t&&Array.isArray(t.ROOM_BACKGROUNDS)?t.ROOM_BACKGROUNDS:Object.values(PARTY_BG_META||{})).filter(E=>!v(E.id));z(n);const A=t&&typeof t.getVideoBackgroundCatalog=="function"?t.getVideoBackgroundCatalog(n):[],B=!!(t&&typeof t.isRoomOwner=="function"&&t.isRoomOwner(n,uid)),_=Number(typeof me<"u"&&me&&me.coins||0),O=n.background||"club",Ve=typeof PARTY_BG_META<"u"&&PARTY_BG_META[O]&&PARTY_BG_META[O].name||(v(O)?t.getRoomBackgroundById(O).name:O),N=t&&typeof t.canSelectRoomBackground=="function"?t.canSelectRoomBackground(n,"custom"):{allowed:!0,minLevel:5};m.innerHTML=`
          <div class="rlv-bg-view" data-testid="vr-backgrounds-tab">
            <div class="rlv-bg-head">
              <div>
                <b>Room Theme Style</b>
                <small>Switch instantly between Default, Dark, Light &amp; Gradient</small>
              </div>
              <span class="rlv-active-pill" data-testid="rlv-active-theme-name">${esc(h.name)}</span>
            </div>

            <div class="rlv-theme-grid" data-testid="rlv-theme-grid">
              ${k.map(E=>{const he=y===E.id;return`<button type="button" class="rlv-theme-card ${he?"selected":""}" data-rlv-theme="${esc(E.id)}" data-testid="rlv-theme-${esc(E.id)}">
                  <span class="rlv-theme-swatch" style="background:${E.swatch}">
                    <span class="rlv-theme-dot">${he?"\u2713":""}</span>
                  </span>
                  <span class="rlv-theme-meta">
                    <b>${esc(E.name)}</b>
                    <small>${esc(E.desc)}</small>
                  </span>
                </button>`}).join("")}
            </div>

            <div class="rlv-bg-head" style="margin-top:4px">
              <div>
                <b>Wallpaper Store</b>
                <small>Free scenes, 7-day Coin Shop passes, Live Video wallpapers &amp; Room DPs \u2014 all in one place</small>
              </div>
              <span class="rlv-active-pill" data-testid="rlv-active-bg-name">${esc(Ve)}</span>
            </div>
            <button type="button" class="btn gold full" id="rlvOpenStoreBtn" data-testid="rlv-open-store-btn">\u{1F3A8} Open Wallpaper Store</button>
            <small class="rlv-vbg-note">${g?"Preview, buy and apply every wallpaper from the store.":"Only Room Owner &amp; Admins can change the wallpaper \u2014 you can still browse the store."}</small>

            <div class="rlv-custom-box" data-testid="rlv-custom-bg-box">
              <div class="rlv-custom-head">
                <b>Custom background</b>
                <small class="tabular-nums">${N.allowed?"Unlocked":`Unlocks at Lv.${N.minLevel} or Owned Room`}</small>
              </div>
              <div class="rlv-custom-row">
                <input id="rlvCustomUrlIn" type="url" placeholder="Paste https:// image URL..." value="${esc(n.customBackgroundUrl||"")}" ${g&&N.allowed?"":"disabled"} data-testid="rlv-custom-url-input">
                <button type="button" class="btn sm gold" id="rlvApplyCustomBtn" ${g&&N.allowed?"":"disabled"} data-testid="rlv-apply-custom-btn">Apply</button>
              </div>
              <div class="rlv-custom-upload">
                <label class="btn sm ghost ${g&&N.allowed?"":"disabled"}" for="rlvCustomFileIn">Upload Image</label>
                <input id="rlvCustomFileIn" type="file" accept="image/*" hidden ${g&&N.allowed?"":"disabled"}>
                <small>Auto-compressed locally for zero-lag loading</small>
              </div>
            </div>
          </div>
        `}}let d="",p=0;r.addEventListener("click",n=>{const m=n.target.closest("[data-vr-member-prof]");if(m&&m.dataset.vrMemberProf){const y=m.dataset.vrMemberProf;r.close(),typeof openPublicProfile=="function"&&openPublicProfile(y);return}const f=n.target.closest("[data-rlv-tab]");if(f&&f.dataset.rlvTab){i=f.dataset.rlvTab,c();return}const o=n.target.closest("[data-rlv-switch]");if(o&&o.dataset.rlvSwitch){i=o.dataset.rlvSwitch,c();return}if(n.target.closest("[data-rlv-jump-bg]")){i="backgrounds",c();return}if(n.target.closest("#rlvOpenStoreBtn")){const y=l();r.close(),typeof openVrBackgroundShopModal=="function"&&openVrBackgroundShopModal(y);return}const R=n.target.closest("[data-rlv-vbg-buy]");if(R){const y=R.dataset.rlvVbgBuy,h=Number(R.dataset.price||0);if(d!==y){d=y,R.classList.add("confirm"),R.textContent=`Tap again to pay ${h.toLocaleString()} \u{1FA99}`,clearTimeout(p),p=setTimeout(()=>{d="",R.isConnected&&(R.classList.remove("confirm"),R.textContent=`\u{1FA99} ${h.toLocaleString()} \xB7 Buy`)},4e3);return}clearTimeout(p),d="";const v=we(l(),y);v.ok?v.applied&&!v.applied.ok?toast(v.applied.error||"Bought, but could not apply"):toast(v.alreadyOwned?`Background: ${v.bg.name}`:`\u{1F3AC} ${v.bg.name} unlocked for 7 days \xB7 ${v.cost.toLocaleString()} \u{1FA99}`):toast(v.error||"Could not buy wallpaper"),c();return}const P=n.target.closest("[data-rlv-vbg-devdel]");if(P&&typeof window.partyDeleteDevVideoWallpaper=="function"){if(!window.confirm("Delete this live wallpaper for everyone?"))return;window.partyDeleteDevVideoWallpaper(P.dataset.rlvVbgDevdel),toast("\u{1F5D1} Live wallpaper deleted"),c();return}const S=n.target.closest("[data-rlv-vbg-preview]");if(S&&S.dataset.rlvVbgPreview){ye(S.dataset.rlvVbgPreview,r);return}const g=n.target.closest("[data-rlv-vbg-apply]");if(g){const y=Z(l(),g.dataset.rlvVbgApply);toast(y.ok?`Background: ${y.name}`:y.error||"Could not apply wallpaper"),c();return}const w=n.target.closest("[data-rlv-theme]");if(w&&w.dataset.rlvTheme){const y=l(),h=w.dataset.rlvTheme,v=typeof applyRoomThemeInPlace=="function"?applyRoomThemeInPlace(y,h):{ok:!1};if(v&&v.ok){$$("[data-rlv-theme]",r).forEach(B=>{const _=B.dataset.rlvTheme===v.theme;B.classList.toggle("selected",_);const O=B.querySelector(".rlv-theme-dot");O&&(O.textContent=_?"\u2713":"")});const T=v.theme.charAt(0).toUpperCase()+v.theme.slice(1),A=$('[data-testid="rlv-active-theme-name"]',r);A&&(A.textContent=T),toast(`Theme: ${T}`)}return}const k=n.target.closest("[data-rlv-bg]");if(k&&k.dataset.rlvBg){const y=l(),h=k.dataset.rlvBg;if(h==="custom"){const T=$("#rlvCustomUrlIn",r),A=T&&T.value.trim()||y.customBackgroundUrl||"",B=typeof applyRoomBackgroundInPlace=="function"?applyRoomBackgroundInPlace(y,"custom",A):{ok:!1};if(B&&B.ok){$$("[data-rlv-bg]",r).forEach(O=>O.classList.toggle("selected",O.dataset.rlvBg==="custom"));const _=$('[data-testid="rlv-active-bg-name"]',r);_&&(_.textContent="Custom background"),toast("Custom background applied")}return}const v=typeof applyRoomBackgroundInPlace=="function"?applyRoomBackgroundInPlace(y,h):{ok:!1};if(v&&v.ok){$$("[data-rlv-bg]",r).forEach(A=>{const B=A.dataset.rlvBg===h;A.classList.toggle("selected",B);const _=A.querySelector(".rlv-bg-lv");if(_&&!A.classList.contains("locked")){const O=PARTY_BG_META[A.dataset.rlvBg];_.textContent=B?"Active":`Lv.${O&&O.minLevel||1}`}});const T=$('[data-testid="rlv-active-bg-name"]',r);T&&(T.textContent=v.name||h),toast(`Background: ${v.name||h}`),C(),r.querySelector("[data-rlv-vbg-apply], .rlv-vbg-card.selected")&&c()}return}if(n.target.closest("#rlvApplyCustomBtn")){const y=l(),h=($("#rlvCustomUrlIn",r)?.value||"").trim(),v=typeof applyRoomBackgroundInPlace=="function"?applyRoomBackgroundInPlace(y,"custom",h):{ok:!1};v&&v.ok&&(toast("Custom background applied"),c());return}if(n.target.closest("#riCopyId")){const y=l(),h=String(y.fixedId||y.shortId);typeof copyTextClean=="function"?copyTextClean(h,"Room ID"):toast(`Room ID: ${h}`);return}if(n.target.closest("#riEditRulesBtn")){const y=l();r.close(),ne(y);return}if(n.target.closest("#rlvOpenAdvBtn")){const y=l();r.close(),typeof openPartyAdvancedPanel=="function"&&openPartyAdvancedPanel(y,"admins");return}if(n.target.closest("#riFollowBtn")){const y=l(),h=t&&typeof t.toggleRoomFollower=="function"?t.toggleRoomFollower(y,uid,me.name||"Player"):null;h&&h.ok&&(y.followers=h.followers,h.xpDelta&&(y.roomXp=Number(y.roomXp||0)+h.xpDelta),h.following&&H("task_follow"),y.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(y),persistPartyRoom(y),toast(h.following?"Following this room":"Unfollowed room"),c());return}if(n.target.closest("#riSettingsBtn")){const y=l();r.close(),Y(y)}}),r.addEventListener("change",async n=>{const m=n.target.closest("#rlvCustomFileIn");if(!m||!m.files||!m.files[0])return;const f=l();try{const o=await Be(m.files[0]),b=typeof applyRoomBackgroundInPlace=="function"?applyRoomBackgroundInPlace(f,"custom",o):{ok:!1};b&&b.ok&&(toast("Custom background uploaded"),c())}catch(o){toast(o&&o.message||"Could not load image")}}),c()}function Oe(e){const a=x(),t=partyRooms.find(l=>l&&l.id===e.id)||e,s=canModerateRoom(t),i=modal("\u{1F6AB} Room Blocklist",'<div id="rblBody" data-testid="vr-blocklist-modal"></div>');function r(){const l=partyRooms.find(d=>d&&d.id===e.id)||e,u=a?a.normalizeRoomSettings(l).blocklist:l.blocklist||[],c=$("#rblBody",i);c&&(c.innerHTML=u.length?`
        <div class="list" style="gap:7px">
          ${u.map(d=>`
            <div class="advp-member-row">
              <div class="advp-m-left"><b>${esc(d.name)}</b><small>Blocked by ${esc(d.blockedBy||"Admin")} \xB7 ${ee(d.ts)}</small></div>
              ${s?`<button type="button" class="btn sm ghost" data-unblock-uid="${esc(d.uid)}">Unblock</button>`:'<span class="ri-m-role">Blocked</span>'}
            </div>
          `).join("")}
        </div>
      `:'<div class="mp-empty">Blocklist is empty.</div>')}i.addEventListener("click",l=>{const u=l.target.closest("[data-unblock-uid]");if(!u)return;const c=partyRooms.find(m=>m&&m.id===e.id)||e,d=u.dataset.unblockUid,p=(c.blocklist||[]).find(m=>m.uid===d)||{uid:d,name:"Player"},n=a?a.toggleBlocklistUser(c,uid,me.name||"Owner",p,!1,Date.now()):null;if(!n||!n.ok)return toast(n?.error||"Owner or Admins only");c.blocklist=n.blocklist,c.kickedUids=n.kickedUids,c.operationLog=n.operationLog,persistPartyRoom(c),toast(`Unblocked ${p.name}`),r()}),r()}function Me(e){const a=partyRooms.find(s=>s&&s.id===e.id)||e,t=Array.isArray(a.operationLog)?a.operationLog.slice().reverse():[];modal("\u{1F4CB} Operation Record",`
      <div class="rop-list" data-testid="vr-operation-record-modal">
        ${t.length?t.map(s=>`
          <div class="rop-row">
            <div class="rop-top"><b>${esc(s.action)}</b><small>${ee(s.ts)}</small></div>
            <div class="rop-sub">${esc(s.actorName)}${s.detail?` \xB7 ${esc(s.detail)}`:""}</div>
          </div>
        `).join(""):'<div class="mp-empty">No room moderation or setting changes recorded yet.</div>'}
      </div>
    `)}function Y(e){if(!e)return;const a=x(),t=partyRooms.find(o=>o&&o.id===e.id)||e,s=a?a.normalizeRoomSettings(t):{partnerSeat:!!t.partnerSeat,banTextChat:!!t.banTextChat,banPhotoChat:!!t.banPhotoChat,banRedPacket:!!t.banRedPacket,region:t.region||"India",blocklist:t.blocklist||[],operationLog:t.operationLog||[]},i=isSingleOwner(t,uid),r=canModerateRoom(t),l=!!t.password,u=r?"":"disabled",c=typeof PRR=="function"?PRR():null,d=c&&Array.isArray(c.ROOM_THEMES)?c.ROOM_THEMES:[{id:"default",name:"Default",swatch:"linear-gradient(145deg,#1b2540,#26355c)"},{id:"dark",name:"Dark",swatch:"linear-gradient(145deg,#0b101b,#131c2e)"},{id:"light",name:"Light",swatch:"linear-gradient(145deg,#d7e7fb,#e6edfc)"},{id:"gradient",name:"Gradient",swatch:"linear-gradient(145deg,#312e81,#5b21b6,#0f4c81)"}];let p=typeof getEffectiveRoomTheme=="function"?getEffectiveRoomTheme(t):s.roomTheme||"default";const n=modal("\u2699\uFE0F Room Settings",`
      <div class="rset-shell" data-testid="vr-full-settings-modal">
        ${r?"":'<div class="advp-lock-note">\u{1F512} Read-only room config \xB7 You can still switch your Room Theme below.</div>'}

        <div class="rset-theme-box" data-testid="rset-theme-box">
          <div class="rset-theme-head">
            <b>Room Theme</b>
            <small>Default \xB7 Dark \xB7 Light \xB7 Gradient</small>
          </div>
          <div class="rset-theme-pills">
            ${d.map(o=>`
              <button type="button" class="rset-theme-pill ${p===o.id?"active":""}" data-rset-theme="${esc(o.id)}" data-testid="rset-theme-${esc(o.id)}">
                <span class="rset-theme-dot" style="background:${o.swatch}" aria-hidden="true"></span>
                <span>${esc(o.name)}</span>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="rset-group">
          <label for="rsetTitle">Title</label>
          <input id="rsetTitle" maxlength="36" value="${esc(t.title)}" ${u} data-testid="rset-title">

          <label for="rsetRules" style="margin-top:8px">Room Rules</label>
          <textarea id="rsetRules" rows="2" maxlength="280" ${u} data-testid="rset-rules">${esc(s.roomRules||t.roomRules||"")}</textarea>

          <label for="rsetAnnounce" style="margin-top:8px">Announcement</label>
          <textarea id="rsetAnnounce" rows="2" maxlength="160" ${u} data-testid="rset-announce">${esc(t.announcement||"")}</textarea>
        </div>

        <div class="rset-grid2">
          <div>
            <label for="rsetCover">Cover</label>
            <select id="rsetCover" ${u}>
              ${Object.entries(PARTY_COVERS).map(([o,b])=>`<option value="${o}" ${t.cover===o?"selected":""}>${b.glyph} ${b.name}</option>`).join("")}
            </select>
          </div>
          <div>
            <label for="rsetBg">Room Background</label>
            <select id="rsetBg" ${u}>
              ${Object.values(PARTY_BG_META).map(o=>`<option value="${o.id}" ${t.background===o.id?"selected":""}>${o.name}</option>`).join("")}
            </select>
          </div>
          <div>
            <label for="rsetMode">Room Mode</label>
            <select id="rsetMode" ${u}>
              ${Object.values(PARTY_MODES_META).map(o=>`<option value="${o.id}" ${t.mode===o.id?"selected":""}>${o.name}</option>`).join("")}
            </select>
          </div>
          <div>
            <label for="rsetTag">Room Tag</label>
            <select id="rsetTag" ${u}>
              ${PARTY_TAGS.map(o=>`<option value="${o}" ${t.tag===o?"selected":""}>${o}</option>`).join("")}
            </select>
          </div>
          <div>
            <label for="rsetRegion">Region</label>
            <select id="rsetRegion" ${u}>
              ${(a?a.ROOM_REGIONS:["India","Global"]).map(o=>`<option value="${o}" ${s.region===o?"selected":""}>${o}</option>`).join("")}
            </select>
          </div>
          <div>
            <label>Room ID</label>
            <button type="button" class="btn sm ghost full" id="rsetCopyId" style="height:40px">\u{1F194} ${esc(t.fixedId||t.shortId)} \u29C9</button>
          </div>
        </div>

        <div class="rset-toggles">
          <label class="rset-toggle-row rset-switch-row">
            <span>\u2B50 Owner Side Extra Seat <small class="rset-toggle-sub">Extra mic seat right beside Owner</small></span>
            <span class="rset-switch">
              <input type="checkbox" id="rsetOwnerSideSeat" ${s.ownerSideSeat?"checked":""} ${u} data-testid="rset-owner-side-seat">
              <span class="rset-switch-track" aria-hidden="true"></span>
            </span>
          </label>
          <label class="rset-toggle-row"><span>\u{1F49E} Partner Seat (Co-Host Seat 1)</span><input type="checkbox" id="rsetPartnerSeat" ${s.partnerSeat?"checked":""} ${u} data-testid="rset-partner-seat"></label>
          <label class="rset-toggle-row"><span>\u{1F3A7} High Quality Mode</span><input type="checkbox" id="rsetHq" ${t.hqAudio?"checked":""} ${u} data-testid="rset-hq"></label>
          <label class="rset-toggle-row"><span>\u{1F507} Ban Text Chatting</span><input type="checkbox" id="rsetBanText" ${s.banTextChat?"checked":""} ${u} data-testid="rset-ban-text"></label>
          <label class="rset-toggle-row"><span>\u{1F5BC}\uFE0F Ban Photo Chatting</span><input type="checkbox" id="rsetBanPhoto" ${s.banPhotoChat?"checked":""} ${u} data-testid="rset-ban-photo"></label>
          <label class="rset-toggle-row"><span>\u{1F9E7} Ban Red Packet</span><input type="checkbox" id="rsetBanRp" ${s.banRedPacket?"checked":""} ${u} data-testid="rset-ban-rp"></label>
          <label class="rset-toggle-row"><span>\u{1F511} Password Lock</span><input type="checkbox" id="rsetPassOn" ${l?"checked":""} ${i?"":"disabled"} data-testid="rset-pass-toggle"></label>
        </div>

        <div id="rsetPassWrap" ${l?"":"hidden"} style="margin-top:6px">
          <input id="rsetPassVal" type="text" maxlength="20" placeholder="Enter room passcode..." value="${esc(t.password||"")}" ${i?"":"disabled"} data-testid="rset-pass-input">
        </div>

        <div class="rset-links">
          <button type="button" class="rset-link-row" id="rsetOpenBlocklist" data-testid="rset-open-blocklist">
            <span>\u{1F6AB} Blocklist</span>
            <small>${s.blocklist.length} \u203A</small>
          </button>
          <button type="button" class="rset-link-row" id="rsetOpenOps" data-testid="rset-open-ops">
            <span>\u{1F4CB} Operation Record</span>
            <small>${s.operationLog.length} \u203A</small>
          </button>
        </div>

        <button type="button" class="btn gold full" id="rsetSaveBtn" data-testid="rset-save-btn" style="margin-top:10px">Save Room Settings</button>
      </div>
    `,"rset-modal"),m=$("#rsetPassOn",n),f=$("#rsetPassWrap",n);m&&f&&(m.onchange=()=>{f.hidden=!m.checked}),$("#rsetCopyId",n).onclick=()=>{const o=String(t.fixedId||t.shortId);typeof copyTextClean=="function"?copyTextClean(o,"Room ID"):toast(`Room ID: ${o}`)},$$("[data-rset-theme]",n).forEach(o=>{o.onclick=()=>{p=o.dataset.rsetTheme||"default",$$("[data-rset-theme]",n).forEach(b=>b.classList.toggle("active",b===o)),typeof applyRoomThemeInPlace=="function"&&applyRoomThemeInPlace(t,p),toast(`Theme: ${p.charAt(0).toUpperCase()+p.slice(1)}`)}}),$("#rsetOpenBlocklist",n).onclick=()=>Oe(t),$("#rsetOpenOps",n).onclick=()=>Me(t),$("#rsetSaveBtn",n).onclick=()=>{if(!assertRoomPerm(t,"edit_settings"))return;const o=partyRooms.find(v=>v&&v.id===e.id)||e,b=o.background,R=o.mode;o.roomTheme=p||o.roomTheme||"default",typeof applyRoomThemeInPlace=="function"&&applyRoomThemeInPlace(o,o.roomTheme,{persistRoom:!1});const P=typeof me<"u"&&me&&me.name||"Admin",S=($("#rsetTitle",n)?.value||"").trim().slice(0,36);S&&(o.title=S);const g=typeof PRR=="function"?PRR():null,w=$("#rsetRules",n)?.value;w!=null&&(o.roomRules=g&&typeof g.normalizeRoomRulesText=="function"?g.normalizeRoomRulesText(w):w.trim().slice(0,280)||o.roomRules),o.announcement=($("#rsetAnnounce",n)?.value||"").trim().slice(0,160)||o.announcement,o.cover=$("#rsetCover",n)?.value||o.cover;const k=$("#rsetBg",n)?.value||o.background;if(k!==b&&typeof applyRoomBackgroundInPlace=="function"){const v=applyRoomBackgroundInPlace(o,k);(!v||!v.ok)&&(o.background=b)}else o.background=k;const y=$("#rsetMode",n)?.value||o.mode;if(y!==R){window.PartyModeStages&&typeof window.PartyModeStages.onModeWillChange=="function"&&window.PartyModeStages.onModeWillChange(R,y);const v=Date.now();o.mode=y,o.mediaPlayMode=y==="video"?"video":"audio",o.modeUpdatedAt=v,o.chat=[...o.chat||[],{id:"smode_"+v.toString(36),type:"sys",text:`\u{1F504} ${P} changed the mode from ${PARTY_MODES_META[R]?.name||R} to ${PARTY_MODES_META[y]?.name||y}`,ts:v}].slice(-45)}if(o.background!==b){const v=typeof PARTY_BG_META<"u"&&PARTY_BG_META[o.background]?.name||o.background;o.chat=[...o.chat||[],{id:"sbg_"+Date.now().toString(36),type:"sys",text:`\u{1F3A8} ${P} changed the background to ${v}`,ts:Date.now()}].slice(-45)}const h=!!o.ownerSideSeat;if(o.tag=$("#rsetTag",n)?.value||o.tag,o.region=$("#rsetRegion",n)?.value||"India",o.ownerSideSeat=!!$("#rsetOwnerSideSeat",n)?.checked,!o.ownerSideSeat){if(o.seats&&o.seats[9]){const v=o.seats[9].uid;delete o.seats[9],o.members&&v&&o.members[v]&&Number(o.members[v].seatIdx)===9&&(o.members[v].seatIdx=null),v===uid&&typeof PartyWebRtcMesh<"u"&&PartyWebRtcMesh.setMicMuted(!0)}Array.isArray(o.lockedSeats)&&(o.lockedSeats=o.lockedSeats.filter(v=>Number(v)!==9))}o.partnerSeat=!!$("#rsetPartnerSeat",n)?.checked,o.hqAudio=!!$("#rsetHq",n)?.checked,o.banTextChat=!!$("#rsetBanText",n)?.checked,o.banPhotoChat=!!$("#rsetBanPhoto",n)?.checked,o.banRedPacket=!!$("#rsetBanRp",n)?.checked,isSingleOwner(o,uid)&&(o.password=$("#rsetPassOn",n)?.checked?($("#rsetPassVal",n)?.value||"").trim().slice(0,20):""),I(o,"Updated Settings",`${o.title} \xB7 ${o.tag}${o.ownerSideSeat?" \xB7 Owner Side Seat ON":""}${o.partnerSeat?" \xB7 Partner Seat":""}`),o.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(o),persistPartyRoom(o,{fullReplace:y!==R||h!==o.ownerSideSeat}),typeof buildProfile=="function"&&buildProfile(),toast("\u2713 Room Settings saved!"),n.close()}}function Te(e,a,t){if(!e||typeof me>"u"||!me)return;const s=Math.max(1,Math.floor(Number(e.charm||1)));me.giftWallet=me.giftWallet&&typeof me.giftWallet=="object"?me.giftWallet:{};const i=Number(me.giftWallet[e.id]||0);me.giftWallet[e.id]=typeof clampSafeInt=="function"?clampSafeInt(i+1,0,typeof MAX_COINS<"u"?MAX_COINS:999999999):i+1;const r=Number(me.charm||0);me.charm=typeof clampSafeInt=="function"?clampSafeInt(r+s,0,typeof MAX_COINS<"u"?MAX_COINS:999999999):r+s,a>0&&typeof addReward=="function"?addReward(0,a,null,!1,{silentSfx:!0}):typeof saveMe=="function"&&saveMe(),typeof saveMe=="function"&&saveMe(),typeof updateHud=="function"&&updateHud(),typeof patchUser=="function"&&typeof base=="function"&&typeof uid<"u"&&patchUser(uid,{...base(),charm:me.charm,giftWallet:me.giftWallet}),typeof dbOp=="function"&&typeof F<"u"&&typeof userRef=="function"&&typeof base=="function"&&typeof uid<"u"&&dbOp(()=>F.setDoc(userRef(uid),{...base(),charm:me.charm,giftWallet:me.giftWallet},{merge:!0})),t&&(t.roomXp=Number(t.roomXp||0)+Math.max(0,Number(a||0)),persistPartyRoom(t)),typeof playSfx=="function"&&playSfx("chestOpen"),typeof markTabsDirty=="function"&&markTabsDirty("profile","ranking","home")}function Ae(e,a){const t=a||38,s=typeof GIFT_BY_ID<"u"&&e&&e.id?GIFT_BY_ID[e.id]:null;return s&&typeof giftSvg=="function"?giftSvg(s,t):`<span class="dt-won-emoji" aria-hidden="true">${esc(e&&e.icon||"\u{1F381}")}</span>`}function ie(e){if(!e)return;const a=x();if(!a)return;let t=0,s=null,i="";const r=modal("\u{1F9F0} Daily Room Chests",'<div class="dt-shell dt-wp-shell" id="dtBody" data-testid="vr-daily-tasks-modal"></div>',"dt-modal");function l(p){const n=!!p.vipOnly,m=p.status==="claimed",f=p.status==="claimable",o=p.status==="locked_vip",b=typeof GLOSSY_SVG<"u"&&typeof GLOSSY_SVG.chest=="function"?GLOSSY_SVG.chest(p.tier||(n?"mythic":"bronze")):`<span aria-hidden="true">${p.icon||"\u{1F381}"}</span>`;let R="";m?R="Opened \u2713":f?R="OPEN":o?R="Locked":R=L(p.displaySec);const P=p.stageDurationSec?`${Math.round(p.stageDurationSec/60)}m`:"Free",S=m&&p.wonGift?`${p.wonGift.icon||"\u{1F381}"} +${p.wonGift.charm} Charm`:n?p.row==="bottom"?"44\u201376 Charm":"20\u201336 Charm":p.shortTag;return`<button type="button" class="dt-wp-slot ${esc(p.status)} ${n?"vip-slot":"free-slot"}" data-dt-claim-box="${esc(p.id)}" data-status="${esc(p.status)}" data-testid="dt-box-${esc(p.id)}" aria-label="${esc(p.label)} ${esc(R)}" ${m?"disabled":""}>
        ${n?'<span class="dt-vip-ribbon">VIP Only</span>':`<span class="dt-free-tag">${esc(P)}</span>`}
        <span class="dt-wp-chest-art ${f?"bounce":""}">${b}</span>
        <span class="dt-wp-timer tabular-nums ${f?"ready":""}" data-dt-timer="${esc(p.id)}">${esc(R)}</span>
        <small class="dt-wp-sub">${esc(S)}</small>
      </button>`}function u(){const p=partyRooms.find(b=>b&&b.id===e.id)||e,n=V(p),m=$("#dtBody",r);if(!m||!n)return;i=n.boxes.map(b=>`${b.id}:${b.status}`).join("|")+"||"+n.tasks.map(b=>`${b.id}:${b.status}`).join("|");const f=Math.floor(Number(n.state.speedBoostSec||0)/60),o=s?`
        <div class="dt-reward-reveal" data-testid="dt-reward-reveal">
          <div class="dt-rev-art">${Ae(s.gift,44)}</div>
          <div class="dt-rev-copy">
            <small>${esc(s.boxLabel)} Opened!</small>
            <b>${esc(s.gift.name)} \xB7 +${s.gift.charm} Charm</b>
            <span>Added to Gift Wallet \xB7 +${s.xp} Room XP</span>
          </div>
          <button type="button" class="dt-rev-close" data-dt-close-reveal aria-label="Dismiss reward">\u2715</button>
        </div>
      `:"";m.innerHTML=`
        <div class="dt-stay-bar">
          <div class="dt-stay-meta">
            <span>Room Stay Time</span>
            <b class="tabular-nums" data-dt-stay>${L(n.state.staySec)}</b>
          </div>
          <div class="dt-stay-chips">
            ${f>0?`<span class="dt-boost-chip" data-testid="dt-boost-chip">\u26A1 -${f}m Boost</span>`:""}
            <span class="dt-tier-chip ${n.isVip?"vip":""}">${n.isVip?"\u{1F451} VIP Active":"\u{1F381} Free Tier"}</span>
          </div>
        </div>

        ${o}

        <div class="dt-wp-section" data-testid="dt-row-top">
          <div class="dt-wp-row-hdr">
            <b>Top Row \xB7 5m / 30m / 30m</b>
            <small>1 Charm \xB7 +1 VIP</small>
          </div>
          <div class="dt-wp-grid top-row">
            ${n.topRowBoxes.map(l).join("")}
          </div>
        </div>

        <div class="dt-wp-section" data-testid="dt-row-bottom">
          <div class="dt-wp-row-hdr">
            <b>Bottom Row \xB7 Bonus</b>
            <small>6 Charm \xB7 +1 VIP</small>
          </div>
          <div class="dt-wp-grid bottom-row">
            ${n.bottomRowBoxes.map(l).join("")}
          </div>
        </div>

        <div class="dt-sec-hdr">Quick Room Tasks \xB7 Cut Countdown (-5m each)</div>
        <div class="dt-task-list">
          ${n.tasks.map(b=>`
            <div class="dt-task-row ${esc(b.status)}" data-testid="dt-task-${esc(b.id)}">
              <div class="dt-task-left">
                <span class="dt-task-ico" aria-hidden="true">${b.icon}</span>
                <div>
                  <b>${esc(b.label)}</b>
                  <small>\u23F1 -${Math.round((b.speedUpSec||300)/60)}m Timer \xB7 +${b.coins} \u{1FA99} \xB7 +${b.xp} XP</small>
                </div>
              </div>
              <button type="button" class="btn sm ${b.status==="claimable"?"ok":"ghost"}" data-dt-claim-task="${esc(b.id)}" data-testid="dt-claim-task-${esc(b.id)}" ${b.status==="claimed"?"disabled":""}>
                ${b.status==="claimed"?"Done \u2713":b.status==="claimable"?"Speed Up":"Do Now"}
              </button>
            </div>
          `).join("")}
        </div>
      `}function c(){const p=partyRooms.find(o=>o&&o.id===e.id)||e,n=V(p);if(!n)return;if(n.boxes.map(o=>`${o.id}:${o.status}`).join("|")+"||"+n.tasks.map(o=>`${o.id}:${o.status}`).join("|")!==i){u();return}const f=$("[data-dt-stay]",r);f&&(f.textContent=L(n.state.staySec)),n.boxes.forEach(o=>{if(o.status==="countdown"||o.status==="queued"){const b=$(`[data-dt-timer="${o.id}"]`,r);b&&(b.textContent=L(o.displaySec))}})}r.addEventListener("click",p=>{if(p.target.closest("[data-dt-close-reveal]")){s=null,u();return}const n=partyRooms.find(o=>o&&o.id===e.id)||e,m=p.target.closest("[data-dt-claim-box]");if(m){const o=a.claimDailyTaskBox(D(),m.dataset.dtClaimBox,{nowMs:Date.now(),roomStaySec:D().staySec,isVip:q()});if(!o.ok)return toast(o.error||"Not ready yet");G(o.state),Te(o.gift,o.xp,n),s={boxLabel:o.box.label,gift:o.gift,xp:o.xp},U(),toast(`\u{1F381} Won ${o.gift.name} (+${o.gift.charm} Charm)!`),u();return}const f=p.target.closest("[data-dt-claim-task]");if(f){const o=f.dataset.dtClaimTask,b=D(),R=V(n),P=R&&R.tasks.find(w=>w.id===o);if(P&&P.status==="pending"){if(o==="task_follow")r.close(),j(n);else if(o==="task_gift")r.close(),typeof openGiftSendModal=="function"&&openGiftSendModal(null,{allowPickPlayer:!0,inPartyRoom:n.id});else{r.close();const w=document.getElementById("pfsChatIn");w&&w.focus()}return}const S=a.claimDailyQuickTask(b,o,{nowMs:Date.now(),isVip:q()});if(!S.ok)return toast(S.error||"Complete task first");G(S.state),typeof addReward=="function"&&addReward(S.coins,S.xp,`${S.task.label} completed!`,!0),n.roomXp=Number(n.roomXp||0)+S.xp,persistPartyRoom(n),U();const g=Math.round((S.speedUpSec||300)/60);toast(`\u26A1 -${g}m Chest Timer Speed-Up & +${S.coins} \u{1FA99}!`),u()}});const d=r.close;r.close=()=>{t&&(clearInterval(t),t=0),d()},u(),t=setInterval(()=>{if(!document.body.contains(r)){clearInterval(t),t=0;return}c()},1e3)}function K(){const e=x(),a=e?e.PK_RULES_SECTIONS:[],t=e?e.PK_MIC_OUTFIT_TIERS.filter(s=>s.minScore>0):[];modal("\u{1F4DC} Room PK Rules & Tiers",`
      <div class="pk-rules-shell" data-testid="vr-pk-rules-modal">
        ${a.map(s=>`
          <div class="pk-rule-card">
            <b>${esc(s.title)}</b>
            <p>${esc(s.body)}</p>
          </div>
        `).join("")}
        <div class="pk-rule-card">
          <b>Mic Outfit Tiers</b>
          <div class="pk-tier-grid">
            ${t.map(s=>`<div class="pk-tier-chip" style="border-color:${s.color}"><b>${esc(s.badge)}</b><small>${s.minScore.toLocaleString()}+ pts</small></div>`).join("")}
          </div>
        </div>
      </div>
    `)}function re(e){if(!e)return;const a=x();if(!a)return;let t="1v1",s="gifts",i=5;const r=modal("\u2694\uFE0F Create PvP / PK",`
      <div class="pk-create-shell" data-testid="vr-create-pk-modal">
        <div class="pk-head-bar">
          <small>Choose PK format, scoring method &amp; duration</small>
          <button type="button" class="btn sm ghost" id="pkOpenRulesBtn" data-testid="pk-rules-btn">\u{1F4DC} Rules</button>
        </div>

        <div class="pk-sec-lbl">PK Mode</div>
        <div class="pk-mode-list">
          ${a.PK_MODES.map(l=>`
            <button type="button" class="pk-opt-card ${t===l.id?"on":""}" data-pk-mode="${esc(l.id)}" data-testid="pk-mode-${esc(l.id)}">
              <span class="pk-opt-ico">${l.icon}</span>
              <div><b>${esc(l.name)}</b><small>${esc(l.desc)}</small></div>
            </button>
          `).join("")}
        </div>

        <div class="pk-sec-lbl">Scoring Basis</div>
        <div class="pk-score-grid">
          ${a.PK_SCORING.map(l=>`
            <button type="button" class="pk-opt-card compact ${s===l.id?"on":""}" data-pk-score="${esc(l.id)}" data-testid="pk-score-${esc(l.id)}">
              <span>${l.icon}</span>
              <b>${esc(l.name)}</b>
            </button>
          `).join("")}
        </div>

        <div class="pk-sec-lbl">Duration</div>
        <div class="pk-dur-grid">
          ${a.PK_DURATIONS.map(l=>`
            <button type="button" class="pk-dur-btn ${i===l?"on":""}" data-pk-dur="${l}" data-testid="pk-dur-${l}">${l} min</button>
          `).join("")}
        </div>

        <button type="button" class="btn gold full" id="pkInitiateBtn" data-testid="pk-initiate-btn" style="margin-top:12px">\u2694\uFE0F Initiate PvP</button>
      </div>
    `,"pk-modal");r.addEventListener("click",l=>{const u=l.target.closest("[data-pk-mode]");if(u){t=u.dataset.pkMode,$$("[data-pk-mode]",r).forEach(p=>p.classList.toggle("on",p.dataset.pkMode===t));return}const c=l.target.closest("[data-pk-score]");if(c){s=c.dataset.pkScore,$$("[data-pk-score]",r).forEach(p=>p.classList.toggle("on",p.dataset.pkScore===s));return}const d=l.target.closest("[data-pk-dur]");if(d){i=Number(d.dataset.pkDur),$$("[data-pk-dur]",r).forEach(p=>p.classList.toggle("on",Number(p.dataset.pkDur)===i));return}if(l.target.closest("#pkOpenRulesBtn")){K();return}if(l.target.closest("#pkInitiateBtn")){const p=partyRooms.find(m=>m&&m.id===e.id)||e,n=a.createRoomPkSession(p,uid,{mode:t,scoring:s,durationMin:i},Date.now());if(!n.ok)return toast(`\u{1F512} ${n.error}`);p.pkSession=n.pk,p.chat=[...p.chat||[],{id:"pk_"+Date.now().toString(36),type:"sys",text:`\u2694\uFE0F ${me.name||"Owner"} started ${n.pk.title} (${i} min \xB7 ${s==="votes"?"Votes":"Gifts"})!`,ts:Date.now()}].slice(-45),I(p,"Initiated PvP / PK",`${n.pk.title} (${i}m)`),persistPartyRoom(p),toast(`\u2694\uFE0F ${n.pk.title} is LIVE!`),r.close()}})}function Ee(e){const a=x();if(!e||!e.pkSession||e.pkSession.status!=="active"||!a)return"";const t=e.pkSession,s=a.evaluatePkTimerState(t,Date.now());if(s.ended)return"";const i=Number(t.redScore||0),r=Number(t.blueScore||0),l=i+r,u=l>0?Math.max(12,Math.min(88,Math.round(i/l*100))):50,c=a.getMicOutfitTier(i),d=a.getMicOutfitTier(r),p=t.scoring==="votes"?"\u{1F5F3}\uFE0F Vote":"\u{1F381} +50 PK";return`
      <div class="pfs-pk-banner ${s.inBonusTime?"bonus":""}" data-testid="vr-pk-banner">
        <div class="pfs-pk-top">
          <div class="pfs-pk-title">
            <b>\u2694\uFE0F ${esc(t.title)}</b>
            ${s.inBonusTime?'<span class="pfs-pk-pill bonus">2\xD7 BONUS</span>':""}
            ${s.freezeActive?`<span class="pfs-pk-pill freeze">\u2744\uFE0F ${esc(s.freezeTarget.toUpperCase())} FROZEN</span>`:""}
          </div>
          <div class="pfs-pk-clock-row">
            <span class="pfs-pk-clock tabular-nums" data-testid="vr-pk-clock">${L(s.remainingSec)}</span>
            <button type="button" class="pfs-pk-mini-btn" data-pfs-act="pk-rules" aria-label="PK Rules">?</button>
            ${canModerateRoom(e)?'<button type="button" class="pfs-pk-mini-btn end" data-pfs-act="pk-end" data-testid="vr-pk-end-btn">End</button>':""}
          </div>
        </div>

        <div class="pfs-pk-bar">
          <div class="pfs-pk-fill red" style="width:${u}%"><span>\u{1F534} ${i.toLocaleString()}${c.badge?` ${c.badge}`:""}</span></div>
          <div class="pfs-pk-fill blue" style="width:${100-u}%"><span>${d.badge?`${d.badge} `:""}${r.toLocaleString()} \u{1F535}</span></div>
        </div>

        <div class="pfs-pk-acts">
          <button type="button" class="btn sm red" data-pfs-act="pk-score-red" data-testid="vr-pk-score-red">${p} Red</button>
          <button type="button" class="btn sm ghost" data-pfs-act="pk-freeze" data-testid="vr-pk-freeze">\u2744\uFE0F Freeze</button>
          <button type="button" class="btn sm ok" data-pfs-act="pk-score-blue" data-testid="vr-pk-score-blue">${p} Blue</button>
        </div>
      </div>
    `}function de(e,a){const t=x();if(!(!e||!t)){if(a==="pk-rules"){K();return}if(!(!e.pkSession||e.pkSession.status!=="active")){if(a==="pk-end"){if(!assertRoomPerm(e,"change_mode"))return;const s=t.finalizePkSession(e.pkSession);e.pkSession=s,e.chat=[...e.chat||[],{id:"pkend_"+Date.now().toString(36),type:"sys",text:`\u{1F3C6} PK Finished! Winner: ${s.winner} (Red ${s.redScore} vs Blue ${s.blueScore})`,ts:Date.now()}].slice(-45),persistPartyRoom(e),toast(`\u{1F3C6} PK Winner: ${s.winner}!`);return}if(a==="pk-freeze"){const s=typeof findUserSeatKeyInRoom=="function"?findUserSeatKeyInRoom(e,uid):"0",i=Number(s||0)%2===0?"red":"blue",r=t.triggerPkFreeze(e.pkSession,i,Date.now());if(!r.ok)return toast(r.error);e.pkSession=r.pk,persistPartyRoom(e),toast(`\u2744\uFE0F Froze ${r.pk.freezeTarget.toUpperCase()} team for 15 seconds!`);return}if(a==="pk-score-red"||a==="pk-score-blue"){const s=a==="pk-score-red"?"red":"blue",i=e.pkSession.scoring==="votes"?"vote":"gift";if(i==="gift"){if(typeof me<"u"&&Number(me.coins||0)<5)return toast("Need 5 coins to send PK Gift");typeof addReward=="function"&&addReward(-5,5,null,!0),H("task_gift")}const r=t.recordPkContribution(e.pkSession,{actorUid:uid,side:s,points:i==="vote"?10:50,kind:i,targetUid:uid,targetName:typeof me<"u"&&me?.name||"Player",nowMs:Date.now()});if(!r.ok)return toast(r.error);e.pkSession=r.pk,persistPartyRoom(e),toast(`${s==="red"?"\u{1F534}":"\u{1F535}"} +${r.added} PK pts${r.multiplier>1?" (2\xD7 Bonus!)":""}`)}}}}function le(){const e=x(),a=e?e.WTW_RULES_SECTIONS:[];modal("\u{1F3C6} Who's the Winner? \u2014 Rules",`
      <div class="pk-rules-shell" data-testid="vr-wtw-rules-modal">
        ${a.map(t=>`
          <div class="pk-rule-card">
            <b>${esc(t.title)}</b>
            <p>${esc(t.body)}</p>
          </div>
        `).join("")}
      </div>
    `)}function ce(e){if(!e)return;const a=x(),t=typeof PRR=="function"?PRR():null;if(!a)return;let s=a.WTW_ENTRANCE_OPTIONS[0].id,i=null;const r=modal("\u{1F3C6} Who's the Winner?",'<div class="wtw-shell" id="wtwBody" data-testid="vr-wtw-modal"></div>',"wtw-modal");function l(){const d=partyRooms.find(f=>f&&f.id===e.id)||e,n=(t?t.getOrderedActiveMembers(d,Date.now(),t.DEFAULT_STALE_MS):Object.values(d.members||{})).map(f=>({uid:f.uid,name:f.name||"Player",avatar:f.avatar||"av_b1"}));n.some(f=>f.uid===uid)||n.unshift({uid,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"av_b1"});const m=[{uid:"wtw_g1",name:"Riya",avatar:"av_g2"},{uid:"wtw_g2",name:"Kabir",avatar:"av_b2"},{uid:"wtw_g3",name:"Zoya",avatar:"av_g3"}];for(let f=0;f<m.length&&n.length<4;f++)n.some(o=>o.uid===m[f].uid)||n.push(m[f]);return n.slice(0,8)}function u(){const d=$("#wtwBody",r);if(!d)return;if(!i){const n=a.WTW_ENTRANCE_OPTIONS.find(o=>o.id===s)||a.WTW_ENTRANCE_OPTIONS[0],m=l(),f=m.length*n.cost;d.innerHTML=`
          <div class="pk-head-bar">
            <small>Pick entrance gift &amp; battle for the Winner Pot</small>
            <button type="button" class="btn sm ghost" id="wtwRulesBtn" data-testid="wtw-rules-btn">\u{1F4DC} Rules</button>
          </div>

          <div class="wtw-pot-card">
            <small>WINNER POT (${m.length} Players)</small>
            <b class="tabular-nums" data-testid="wtw-pot-amount">${f.toLocaleString()} \u{1FA99}</b>
          </div>

          <div class="pk-sec-lbl">Select Entrance Gift</div>
          <div class="wtw-entry-grid">
            ${a.WTW_ENTRANCE_OPTIONS.map(o=>`
              <button type="button" class="wtw-entry-card ${s===o.id?"on":""}" data-wtw-entry="${esc(o.id)}" data-testid="wtw-entry-${esc(o.id)}">
                <span class="wtw-entry-ico">${o.icon}</span>
                <b>${esc(o.name)}</b>
                <small>${o.cost} \u{1FA99}</small>
              </button>
            `).join("")}
          </div>

          <div class="pk-sec-lbl">Contenders (${m.length})</div>
          <div class="wtw-roster">
            ${m.map(o=>`<span class="wtw-chip">${esc(o.name)}</span>`).join("")}
          </div>

          <button type="button" class="btn gold full" id="wtwStartBtn" data-testid="wtw-start-btn" style="margin-top:12px">\u{1F3C6} START (${n.cost} \u{1FA99})</button>
        `;return}const p=i.status==="finished";d.innerHTML=`
        <div class="wtw-pot-card ${p?"won":""}">
          <small>${p?"CHAMPION WINNER POT":`ROUND ${i.round||1} \xB7 WINNER POT`}</small>
          <b class="tabular-nums">${i.pot.toLocaleString()} \u{1FA99}</b>
          ${p&&i.winner?`<div class="wtw-winner-banner" data-testid="wtw-winner-banner">\u{1F451} ${esc(i.winner.name)} Wins ${i.pot.toLocaleString()} \u{1FA99}!</div>`:""}
        </div>

        <div class="wtw-arena-grid">
          ${i.players.map(n=>`
            <div class="wtw-player-tile ${n.eliminated?"out":"alive"} ${i.winner&&i.winner.uid===n.uid?"champ":""}">
              <span>${i.winner&&i.winner.uid===n.uid?"\u{1F451}":n.eliminated?"\u{1F4A5}":"\u{1F525}"}</span>
              <b>${esc(n.name)}</b>
              <small>${i.winner&&i.winner.uid===n.uid?"WINNER":n.eliminated?"Out":"Alive"}</small>
            </div>
          `).join("")}
        </div>

        <div class="wtw-log">
          ${i.roundsLog.map(n=>`
            <div class="wtw-log-row">Round ${n.round}: Eliminated <b>${esc(n.eliminatedNames.join(", "))}</b> \xB7 ${n.survivorCount} left</div>
          `).join("")||'<div class="wtw-log-row">Arena ready \u2014 tap Next Elimination Round!</div>'}
        </div>

        <div class="rmc-acts" style="margin-top:10px">
          ${p?'<button type="button" class="btn gold full" id="wtwReplayBtn" data-testid="wtw-replay-btn">Play Again</button>':'<button type="button" class="btn ok full" id="wtwNextRoundBtn" data-testid="wtw-next-round-btn">\u26A1 Next Elimination Round</button>'}
        </div>
      `}r.addEventListener("click",d=>{const p=d.target.closest("[data-wtw-entry]");if(p&&!i){s=p.dataset.wtwEntry,u();return}if(d.target.closest("#wtwRulesBtn")){le();return}if(d.target.closest("#wtwStartBtn")){const n=l(),m=a.createWtwGame(s,n,{myCoins:typeof me<"u"?Number(me.coins||0):0});if(!m.ok)return toast(m.error);typeof addReward=="function"&&addReward(-m.game.entry.cost,0,null,!0),i=m.game;const f=a.advanceWtwRound(i);f.ok&&(i=f.game),i.status==="finished"&&c(e,i),u();return}if(d.target.closest("#wtwNextRoundBtn")&&i){const n=a.advanceWtwRound(i);n.ok&&(i=n.game),i.status==="finished"&&c(e,i),u();return}d.target.closest("#wtwReplayBtn")&&(i=null,u())});function c(d,p){const n=partyRooms.find(m=>m&&m.id===d.id)||d;!p||!p.winner||(p.winner.uid===uid&&typeof addReward=="function"&&(addReward(p.pot,30,`Won Who's the Winner? (+${p.pot} coins)`,!0),typeof SFX<"u"&&typeof SFX.playWin=="function"&&SFX.playWin()),n.roomXp=Number(n.roomXp||0)+30,n.chat=[...n.chat||[],{id:"wtw_"+Date.now().toString(36),type:"sys",text:`\u{1F3C6} Who's the Winner? ${p.winner.name} survived all rounds and won the ${p.pot.toLocaleString()} \u{1FA99} pot!`,ts:Date.now()}].slice(-45),persistPartyRoom(n),toast(`\u{1F451} ${p.winner.name} won ${p.pot.toLocaleString()} \u{1FA99}!`))}u()}let W=null,ue=!1,pe=0;function Ie(){if(typeof document>"u"||document.getElementById("prVbgStyles"))return;const e=document.createElement("style");e.id="prVbgStyles",e.textContent=`
.pr-vbg-host{isolation:isolate}
.pr-vbg-layer{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:#070a14 center / cover no-repeat}
.pr-vbg-layer video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .45s ease}
.pr-vbg-layer video.ready{opacity:1}
.pr-vbg-layer::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,10,20,.34) 0%,rgba(7,10,20,.2) 45%,rgba(7,10,20,.55) 100%)}
.rlv-vbg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.rlv-vbg-card{display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:14px;border:1px solid rgba(148,163,184,.28);background:rgba(148,163,184,.08)}
.rlv-vbg-card.selected{border-color:#fbbf24;box-shadow:0 0 0 1px rgba(251,191,36,.45)}
.rlv-vbg-thumb{position:relative;aspect-ratio:9/14;border-radius:10px;background-size:cover;background-position:center;overflow:hidden}
.rlv-vbg-tag{position:absolute;left:6px;top:6px;font-size:9px;font-weight:800;letter-spacing:.06em;padding:2px 6px;border-radius:99px;background:rgba(0,0,0,.55);color:#fff}
.rlv-vbg-price{position:absolute;right:6px;bottom:6px;font-size:11px;font-weight:800;padding:2px 7px;border-radius:99px;background:rgba(0,0,0,.62);color:#fde68a}
.rlv-vbg-meta b{display:block;font-size:12px}
.rlv-vbg-meta small{display:block;font-size:10px;opacity:.7;line-height:1.3}
.rlv-vbg-btn{width:100%;justify-content:center;text-align:center;font-size:11px}
.rlv-vbg-btn.on{display:block;padding:6px 0;font-weight:800;color:#fbbf24}
.rlv-vbg-btn.confirm{background:#ef4444;color:#fff}
.rlv-vbg-note{display:block;opacity:.7;font-size:11px;margin-top:4px}
`,document.head.appendChild(e)}function X(){try{return typeof partyRooms>"u"||typeof activePartyRoomId>"u"||!activePartyRoomId?null:partyRooms.find(e=>e&&e.id===activePartyRoomId)||null}catch{return null}}function _e(){try{if(M.matchMedia&&M.matchMedia("(prefers-reduced-motion: reduce)").matches)return!1;const e=M.navigator&&M.navigator.connection;if(e&&e.saveData)return!1}catch{}return!0}function Q(){document.querySelectorAll(".pr-vbg-layer").forEach(e=>{const a=e.parentElement;a&&a.classList.contains("pr-vbg-host")&&(a.classList.remove("pr-vbg-host"),a.dataset.prVbgPos&&(a.style.position="",delete a.dataset.prVbgPos));const t=e.querySelector("video");if(t)try{t.pause(),t.removeAttribute("src"),t.load()}catch{}e.remove()})}function Ce(e){if(W){const s=typeof W=="string"?document.querySelector(W):W;if(s&&s.isConnected)return s}let a=null,t=0;return document.querySelectorAll(`[style*="${e.poster}"]`).forEach(s=>{if(s.classList.contains("pr-vbg-layer")||s.closest("[data-pr-vbg-preview]"))return;const i=s.getBoundingClientRect(),r=i.width*i.height;r>t&&(a=s,t=r)}),a}function C(){if(typeof document>"u"||!document.body)return;const e=M.PartyRoomRules,a=X(),t=a&&e&&typeof e.isVideoBackground=="function"&&e.isVideoBackground(a.background)?e.getRoomBackgroundById(a.background):null,s=document.querySelector(".pr-vbg-layer"),i=!!(t&&e.isVideoBackgroundExpired(a,t.id));if(i&&typeof canModerateRoom=="function"&&canModerateRoom(a)&&a.background===t.id){a.background="club";try{persistPartyRoom(a)}catch{}}if(!t||i||!_e()){s&&Q();return}if(s&&s.isConnected&&s.dataset.bgId===t.id&&s.parentElement&&s.parentElement.classList.contains("pr-vbg-host"))return;const r=Ce(t);if(s&&Q(),!r)return;Ie();const l=document.createElement("div");l.className="pr-vbg-layer",l.dataset.bgId=t.id,l.setAttribute("aria-hidden","true"),l.style.backgroundImage=`url("${t.poster}")`;const u=document.createElement("video");if(u.muted=!0,u.defaultMuted=!0,u.loop=!0,u.autoplay=!0,u.playsInline=!0,u.preload="auto",u.disablePictureInPicture=!0,u.tabIndex=-1,["muted","playsinline","webkit-playsinline","aria-hidden"].forEach(c=>u.setAttribute(c,c==="aria-hidden"?"true":"")),u.poster=t.poster,u.src=t.videoSrc,u.addEventListener("canplay",()=>u.classList.add("ready"),{once:!0}),l.appendChild(u),r.classList.add("pr-vbg-host"),M.getComputedStyle(r).position==="static"&&(r.style.position="relative",r.dataset.prVbgPos="1"),r.insertBefore(l,r.firstChild),!document.hidden){const c=u.play();c&&typeof c.catch=="function"&&c.catch(()=>{})}}function Le(){if(ue||typeof document>"u")return;ue=!0;const e=()=>{clearTimeout(pe),pe=setTimeout(C,200)};try{new MutationObserver(e).observe(document.documentElement,{subtree:!0,childList:!0,attributes:!0,attributeFilter:["style"]})}catch{}document.addEventListener("visibilitychange",()=>{document.querySelectorAll(".pr-vbg-layer video").forEach(a=>{try{if(document.hidden)a.pause();else{const t=a.play();t&&typeof t.catch=="function"&&t.catch(()=>{})}}catch{}})}),setInterval(C,1500),C()}const fe="sg_party_owned_video_bgs_v1",ve="sg_party_owned_video_bg_expiry_v1";function J(...e){const a=M.PartyRoomRules,t={};return e.forEach(s=>{const i=a&&typeof a.normalizeOwnedBackgroundExpiry=="function"?a.normalizeOwnedBackgroundExpiry(s):{};Object.keys(i).forEach(r=>{t[r]=Math.max(t[r]||0,i[r])})}),t}function be(){let e={};try{e=typeof ls<"u"?ls.get(ve,{}):{}}catch{}const a=typeof me<"u"&&me?me.ownedRoomBackgroundExpiry:{};return J(e,a)}function ge(){const e=M.PartyRoomRules;if(!e||typeof e.normalizeOwnedBackgrounds!="function")return[];let a=[];try{a=typeof ls<"u"?ls.get(fe,[]):[]}catch{}const t=typeof me<"u"&&me?me.ownedRoomBackgrounds:[];return e.normalizeOwnedBackgrounds([...Array.isArray(a)?a:[],...Array.isArray(t)?t:[]])}function De(e,a){const t=M.PartyRoomRules;if(!t||typeof me>"u"||!me)return;const s=J(be(),a),i=t.pruneExpiredOwnedBackgrounds({ownedBackgrounds:[...ge(),...e||[]],ownedBackgroundExpiry:s}),r=i.ownedBackgrounds;me.ownedRoomBackgrounds=r,me.ownedRoomBackgroundExpiry=i.ownedBackgroundExpiry;try{typeof ls<"u"&&(ls.set(fe,r),ls.set(ve,i.ownedBackgroundExpiry))}catch{}typeof saveMe=="function"&&saveMe();try{const l={ownedRoomBackgrounds:r,ownedRoomBackgroundExpiry:i.ownedBackgroundExpiry};typeof patchUser=="function"&&typeof base=="function"&&typeof uid<"u"&&patchUser(uid,{...base(),...l}),typeof dbOp=="function"&&typeof F<"u"&&typeof userRef=="function"&&typeof base=="function"&&typeof uid<"u"&&dbOp(()=>F.setDoc(userRef(uid),{...base(),...l},{merge:!0}))}catch{}}function z(e){const a=M.PartyRoomRules;if(!e||!a||typeof a.isRoomOwner!="function"||typeof uid>"u"||!a.isRoomOwner(e,uid))return;const t=Date.now(),s=a.normalizeOwnedBackgrounds([...a.normalizeOwnedBackgrounds(e.ownedBackgrounds),...ge()]),i=J(e.ownedBackgroundExpiry,be());s.forEach(d=>{i[d]||(i[d]=t+a.VIDEO_BG_PASS_DAYS*864e5)});const r=a.pruneExpiredOwnedBackgrounds({ownedBackgrounds:s,ownedBackgroundExpiry:i},t),l=a.normalizeOwnedBackgrounds(e.ownedBackgrounds),u=a.normalizeOwnedBackgroundExpiry(e.ownedBackgroundExpiry);(r.ownedBackgrounds.length!==l.length||JSON.stringify(r.ownedBackgroundExpiry)!==JSON.stringify(u))&&(e.ownedBackgrounds=r.ownedBackgrounds,e.ownedBackgroundExpiry=r.ownedBackgroundExpiry),(r.expiredIds.includes(String(e.background||""))||a.isVideoBackground(e.background)&&a.isVideoBackgroundExpired(e,e.background,t))&&(e.background="club",typeof persistPartyRoom=="function"&&persistPartyRoom(e))}function Ne(e){if(typeof me>"u"||!me)return!1;const a=Math.max(0,Math.floor(Number(e||0)));return Number(me.coins||0)<a?!1:typeof addReward=="function"?(addReward(-a,0,null,!0),!0):(me.coins=Number(me.coins||0)-a,typeof saveMe=="function"&&saveMe(),typeof updateHud=="function"&&updateHud(),!0)}function ye(e,a,t){const s=M.PartyRoomRules;if(!s||typeof s.getVideoBackgroundCatalog!="function"||typeof document>"u")return;const i=typeof X=="function"?X():null,l=(s.getVideoBackgroundCatalog(i||void 0)||[]).find(R=>R&&R.id===e);if(!l)return toast("Preview not available");const u=document.getElementById("prVbgPreviewOv");u&&u.remove();const c=document.createElement("div");c.id="prVbgPreviewOv",c.style.cssText="position:fixed;inset:0;z-index:2147483000;background:#050812 center/cover no-repeat;display:flex;flex-direction:column;justify-content:space-between;",c.style.backgroundImage=`url("${l.poster}")`;const d=document.createElement("video");d.muted=!0,d.defaultMuted=!0,d.loop=!0,d.autoplay=!0,d.playsInline=!0,d.setAttribute("playsinline",""),d.setAttribute("muted",""),d.poster=l.poster,d.src=l.videoSrc,d.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;",c.appendChild(d);const p=!!l.owned,n=p?"Apply this wallpaper":`${l.expired?"Renew":"Buy"} \xB7 ${Number(l.price||0).toLocaleString()} \u{1FA99} \xB7 7 days`,m=document.createElement("div");m.style.cssText="position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 30px;background:linear-gradient(180deg,rgba(0,0,0,.65),transparent);color:#fff;",m.innerHTML=`<b style="font-size:15px">${esc(l.name)} <small style="opacity:.75;font-weight:600">\xB7 Preview</small></b><button type="button" data-pv-close style="border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.45);color:#fff;border-radius:999px;padding:6px 14px;font-weight:800">\u2715 Close</button>`;const f=document.createElement("div");f.style.cssText="position:relative;z-index:1;padding:30px 14px calc(env(safe-area-inset-bottom,0px) + 16px);background:linear-gradient(0deg,rgba(0,0,0,.7),transparent);display:flex;gap:10px;",f.innerHTML=`<button type="button" data-pv-close style="flex:1;border:1px solid rgba(255,255,255,.3);background:rgba(15,23,42,.7);color:#fff;border-radius:14px;padding:12px;font-weight:800">Back</button><button type="button" data-pv-go style="flex:1.4;border:0;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1f1300;border-radius:14px;padding:12px;font-weight:900">${esc(n)}</button>`,c.appendChild(m),c.appendChild(f);const o=()=>{try{d.pause()}catch{}c.remove()};c.addEventListener("click",R=>{if(R.target.closest("[data-pv-close]"))return o();if(R.target.closest("[data-pv-go]")){if(o(),t&&typeof t.onGo=="function"){t.onGo(p);return}const P=p?`[data-rlv-vbg-apply="${e}"]`:`[data-rlv-vbg-buy="${e}"]`,S=a&&a.querySelector(P);S&&!S.disabled?S.click():toast(p?"Only Owner or Admins can apply":"Only the Room Owner can buy wallpapers")}}),document.body.appendChild(c);const b=d.play();b&&typeof b.catch=="function"&&b.catch(()=>{})}function Z(e,a){const t=M.PartyRoomRules;if(!e||!t)return{ok:!1,error:"Room not ready"};if(typeof canModerateRoom=="function"&&!canModerateRoom(e))return{ok:!1,error:"Only Room Owner or Admins can change the background"};z(e);const s=t.canSelectRoomBackground(e,a);if(!s.allowed)return{ok:!1,error:s.reason};const i=t.getRoomBackgroundById(a),r=typeof applyRoomBackgroundInPlace=="function"?applyRoomBackgroundInPlace(e,a):null;if(!r||!r.ok){const l=typeof me<"u"&&me&&me.name||"Owner";e.background=a,e.chat=[...e.chat||[],{id:"sbg_"+Date.now().toString(36),type:"sys",text:`\u{1F3A8} ${l} changed the background to ${i.name}`,ts:Date.now()}].slice(-45),I(e,"Changed Background",i.name),persistPartyRoom(e)}return C(),{ok:!0,name:i.name}}function we(e,a){const t=M.PartyRoomRules;if(!e||!t||typeof t.purchaseVideoBackground!="function")return{ok:!1,error:"Room not ready"};z(e);const s=typeof uid<"u"?uid:"",i={uid:s,coins:typeof me<"u"&&me?me.coins:0},r=t.purchaseVideoBackground(e,i,a,{actorUid:s});if(!r.ok)return r;if(!r.alreadyOwned){if(!Ne(r.cost))return{ok:!1,error:`Need ${r.cost.toLocaleString()} coins`};e.ownedBackgrounds=r.ownedBackgrounds,e.ownedBackgroundExpiry=r.ownedBackgroundExpiry,De(r.ownedBackgrounds,r.ownedBackgroundExpiry),I(e,r.renewed?"Renewed Wallpaper":"Bought Wallpaper",`${r.bg.name} \xB7 ${r.cost} coins \xB7 ${r.durationDays||7} days`),e.isOwnedRoom&&typeof syncOwnedRoomProfileSnapshot=="function"&&syncOwnedRoomProfileSnapshot(e),persistPartyRoom(e)}return{...r,applied:Z(e,a)}}ke(),Le(),M.PartyRoomExtras={renderRoomAudioStageBar:Re,renderRoomPkStageBanner:Ee,handleRoomPkAction:de,openPartyRoomMenuDrawer:Pe,openModeSwitchConfirmModal:ae,openSeatTapActionSheet:xe,openPartyRoomInfoModal:j,openRoomRulesEditModal:ne,openPartyFullSettingsModal:Y,openPartyDailyTasksModal:ie,openPartyCreatePkModal:re,openPkRulesModal:K,openPartyWhosWinnerModal:ce,openWtwRulesModal:le,openRoomVolumeModal:se,trackRoomDailyEvent:H,getRoomDailyEval:V,updateDailyBadgeDom:U,logRoomOperation:I,syncRoomVideoBackdrop:C,buyRoomVideoWallpaper:we,applyRoomVideoWallpaper:Z,hydrateOwnedBackgrounds:z,openVbgPreview:ye,setVideoBackdropHost(e){W=e||null,Q(),C()}}})(typeof window<"u"?window:globalThis);