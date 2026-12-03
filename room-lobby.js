"use strict";(function(){let N=null,S=null,B=null,A=null,T=null,z=new Set;function k(){return window.RoomLobbyRules||null}function D(){try{if(typeof BroadcastChannel<"u")return A||(A=new BroadcastChannel("sg_game_rooms_sync")),A}catch{}return null}function W(){return typeof auth<"u"&&auth&&auth.currentUser&&auth.currentUser.uid?String(auth.currentUser.uid):typeof uid<"u"?String(uid):"local_me"}function G(){return{uid:W(),name:typeof me<"u"&&me&&me.name?String(me.name):"Player",avatar:typeof me<"u"&&me&&me.avatar?String(me.avatar):"av_b1",frame:typeof me<"u"&&me&&me.frame?String(me.frame):"none"}}function M(e,a){if(!e||!e.id||typeof mpRooms>"u"||!Array.isArray(mpRooms))return;const t=mpRooms.findIndex(i=>i&&i.id===e.id);a?t>=0&&mpRooms.splice(t,1):t>=0?mpRooms[t]=e:(mpRooms.unshift(e),mpRooms.length>30&&(mpRooms.length=30));try{typeof ls<"u"&&ls.set?ls.set("sg_mp_rooms",mpRooms.slice(0,30)):localStorage.setItem("sg_mp_rooms",JSON.stringify(mpRooms.slice(0,30)))}catch{}typeof renderMultiplayerRooms=="function"&&renderMultiplayerRooms(),typeof renderGamesLauncher=="function"&&$("#v-games")?.classList.contains("on")&&renderGamesLauncher()}async function g(e,a){const t=k(),i=t?t.normalizeRoomDoc(e):e;if(!i||!i.id)return null;i.updatedAt=Date.now(),i.entryCoins=Math.max(0,Math.min(500,Math.floor(Number(i.entryCoins||0)))),M(i,!1);try{const d=D();d&&d.postMessage({type:"room_update",room:i})}catch{}if(typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online)try{await F.setDoc(F.doc(db,"game_rooms",i.id),i)}catch(d){if(console.warn("writeRoomToStore Firestore write error:",d),a&&a.requireCloud)throw d}return i}async function ot(e){if(!e)return;M({id:e},!0);try{const t=D();t&&t.postMessage({type:"room_delete",roomId:e})}catch{}if(typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online)try{await F.deleteDoc(F.doc(db,"game_rooms",e))}catch{}}function Y(e,a,t){const i=(Array.isArray(e)?e:[]).filter(Boolean);if(a){const r=i.find(f=>f.id===a);if(r)return r}if(!t)return null;const c=i.filter(r=>String(r.code||"").trim().toUpperCase()===t).sort((r,f)=>Number(f.updatedAt||f.createdAt||0)-Number(r.updatedAt||r.createdAt||0));if(!c.length)return null;const d=c.find(r=>r.status==="waiting");if(d)return d;const n=c.find(r=>r.status==="playing");return n||c[0]}async function q(e){const a=e||{},t=String(a.roomId||"").trim(),i=String(a.roomCode||"").trim().toUpperCase();if(!t&&!i)return null;if(typeof window.waitForFirebaseReady=="function")try{await window.waitForFirebaseReady(4500)}catch{}const c=k();if(typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online)try{if(t){const s=await F.getDoc(F.doc(db,"game_rooms",t));if(s&&s.exists()){const y={id:s.id,...s.data()},h=c?c.normalizeRoomDoc(y):y;return M(h,!1),h}}if(i&&typeof F.getDocs=="function"&&typeof F.query=="function"&&typeof F.where=="function"){const s=F.query(F.collection(db,"game_rooms"),F.where("code","==",i)),y=await F.getDocs(s);if(y&&y.docs&&y.docs.length){const h=y.docs.map(L=>({id:L.id,...L.data()})),v=Y(h,t,i);if(v){const L=c?c.normalizeRoomDoc(v):v;return M(L,!1),L}}}}catch(s){console.warn("fetchLiveGameRoom Firestore lookup fallback:",s)}let n=[];try{const s=localStorage.getItem("sg_mp_rooms");if(s){const y=JSON.parse(s);Array.isArray(y)&&(n=y)}}catch{}const r=[...typeof mpRooms<"u"&&Array.isArray(mpRooms)?mpRooms:[],...n],f=Y(r,t,i);return f?c?c.normalizeRoomDoc(f):f:null}function P(e){return e?typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:e.mode,roomCode:e.code,roomId:e.id,mode:e.subMode||""}):`?room=${encodeURIComponent(e.code)}&game=${encodeURIComponent(e.mode||"ludo")}&mode=${encodeURIComponent(e.subMode||"")}`:""}function E(e){if(!e)return;const a=k(),t=a?a.getGameMeta(e.mode):{name:e.tierLabel||"Arena Match",icon:"\u{1F3AE}"},i=e.tierLabel||t.name,c=P(e),d=e.subMode?` (${String(e.subMode).toUpperCase()})`:"",n=Number(e.entryCoins||0)>0?` \xB7 ${e.entryCoins} \u{1FA99}`:" \xB7 Free",r=`${t.icon||"\u{1F3AE}"} Join ${i}${d}${n}! Room Code: ${e.code} ${c}`;typeof sendWorldMsg=="function"&&sendWorldMsg(r,{type:"game_invite",gameId:e.mode,gameName:i,roomCode:e.code,roomId:e.id,mode:e.subMode||"",stake:Number(e.entryCoins||0),url:c}),typeof playSfx=="function"&&playSfx("chatSend"),typeof toast=="function"&&toast(`Invite posted to World Chat (${e.code})!`)}function J(e){if(!e||typeof modal!="function")return;const a=k(),t=a?a.getGameMeta(e.mode):{name:e.tierLabel||"Arena Match",icon:"\u{1F3AE}"},i=e.tierLabel||t.name,c=P(e),d=new Set(typeof me<"u"&&Array.isArray(me?.friends)?me.friends:[]),n=new Set((e.seats||[]).map(s=>s&&s.uid).filter(Boolean)),r=(typeof getRealOnlinePlayers=="function"?getRealOnlinePlayers({excludeSelf:!0}):typeof allUsers=="function"?allUsers().filter(s=>s&&s.uid!==uid):[]).filter(s=>s&&s.uid&&!n.has(s.uid)).sort((s,y)=>(d.has(y.uid)?1:0)-(d.has(s.uid)?1:0)).slice(0,24),f=modal(`${t.icon||"\u{1F3AE}"} Invite Friends \xB7 ${esc(e.code)}`,`
      <div class="wrl-inv-modal">
        <div class="wrl-inv-share-row">
          <button type="button" class="btn ok sm" id="wrlModCopyLink">\u{1F517} Copy Invite Link</button>
          <button type="button" class="btn ghost sm" id="wrlModCopyCode">\u{1F4CB} Copy Code (${esc(e.code)})</button>
          <button type="button" class="btn gold sm" id="wrlModWorld">\u{1F30D} World Chat</button>
        </div>
        <div class="wrl-inv-sub">Online Friends &amp; Players</div>
        <div class="wrl-inv-list" id="wrlInvFriendsList">
          ${r.length?r.map(s=>{const y=d.has(s.uid),h=typeof isUserOnline=="function"?isUserOnline(s):!!s.online;return`
              <div class="wrl-inv-row">
                <div class="wrl-inv-user">
                  <span class="sg-av-presence-wrap">${av(s,36)}${h?'<span class="sg-online-dot sm"></span>':""}</span>
                  <div class="wrl-inv-meta">
                    <b>${esc(s.name||"Player")}</b>
                    <small>${y?"\u2605 Friend \xB7 ":""}${h?"Online now":"Active recently"}</small>
                  </div>
                </div>
                <button type="button" class="btn sm ok" data-wrl-sendinv="${esc(s.uid)}">Invite</button>
              </div>
            `}).join(""):'<div class="wrl-inv-empty">No other players online right now \u2014 share your <b>Invite Link</b> or post to <b>World Chat</b>!</div>'}
        </div>
      </div>
    `);$("#wrlModCopyLink",f).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(c,"Invite Link");else{try{navigator.clipboard?.writeText(c)}catch{}toast("Invite link copied!")}},$("#wrlModCopyCode",f).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(e.code,"Room Code");else{try{navigator.clipboard?.writeText(e.code)}catch{}toast(`Copied ${e.code}`)}},$("#wrlModWorld",f).onclick=()=>{E(e),f.close()},$$("[data-wrl-sendinv]",f).forEach(s=>{s.onclick=()=>{const y=r.find(h=>h.uid===s.dataset.wrlSendinv);y&&(typeof sendUniversalRoomInviteToDm=="function"&&sendUniversalRoomInviteToDm(y,{gameId:e.mode,gameName:i,roomCode:e.code,roomId:e.id,mode:e.subMode||"",stake:Number(e.entryCoins||0)}),s.textContent="Sent \u2713",s.disabled=!0,typeof playSfx=="function"&&playSfx("chatSend"),toast(`Room invite sent to ${y.name}!`))}})}function x(){if(typeof N=="function")try{N()}catch{}if(N=null,S=null,T){try{window.removeEventListener("storage",T)}catch{}T=null}A&&(A.onmessage=null)}async function H(e){const a=k();if(!e||!e.id)return;const t=`${e.id}_${e.startedAt||e.roundNo||1}`;if(z.has(t))return;z.add(t),x(),B=null;const i=W(),c=a?a.extractMatchParticipants(e,i):{rival:null,invitedFriends:[],seatRoster:[],isHost:e.hostUid===i},d=Math.max(0,Math.floor(Number(e.entryCoins||0))),n=e.mode==="budget_clash"||e.mode==="couple_arena";let r=!1;if(d>0&&!n&&typeof me<"u"&&me){const f="wrl_stake_"+t;me.done?.[f]||Number(me.coins||0)>=d&&(me.done=me.done||{},me.done[f]=1,typeof addReward=="function"&&addReward(-d,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),r=!0,typeof playSfx=="function"&&playSfx("stakeLock"))}else typeof playSfx=="function"&&playSfx("turnStart");typeof launchStandardizedGame=="function"?await launchStandardizedGame(e.mode,{modeType:"invite",botTier:d>0?"pro":"standard",stake:d,stakeDeducted:r,subMode:e.subMode||"",roomCode:e.code,roomId:e.id,rival:c.rival,invitedFriends:c.invitedFriends,seatRoster:c.seatRoster,isHost:c.isHost}):typeof openMultiplayerRoom=="function"&&openMultiplayerRoom(e.id)}function O(e){const a=k();if(!a||!e)return null;x();let t=a.normalizeRoomDoc(e);S=t.id;const i=a.getGameMeta(t.mode),c=()=>W();typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:t.mode,gameName:t.tierLabel||i.name,roomCode:t.code,mode:t.subMode||""});const d=openFullScreenGameView({gameId:t.mode+"_waiting_lobby",title:`${i.icon||"\u{1F3AE}"} ${t.tierLabel||i.name}`,subMeta:`Room ${t.code}`,statusText:"Waiting Lobby",statusTone:"turn",themeClass:"gfs-theme-lobby",html:`<div class="wrl-shell" id="wrlShell" data-testid="waiting-room-lobby" data-room-code="${esc(t.code)}"></div>`,onClose:()=>{x(),B===d&&(B=null),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()}});B=d;let n=!1,r=!1;const f=()=>{const l=$("#wrlShell",d);if(!l||!t)return;const m=c(),w=t.hostUid===m,R=t.seats.find(o=>o&&o.uid===m),I=t.seats.filter(o=>o&&o.kind!=="empty"&&o.uid),U=t.seats.length-I.length,C=a.canStartRoom(t),X=a.getGameMeta(t.mode),V=Array.isArray(X.formats)?X.formats:[],at=[0,25,50,100],Z=Math.max(0,Math.floor(Number(typeof me<"u"&&me?.coins||0))),_=t.seats.length;d.setSubMeta(`${t.code} \xB7 ${I.length}/${_} Seated`),d.setStatus(C.ok?"Ready!":"Waiting\u2026",C.ok?"win":"turn");const it=t.seats.map((o,u)=>{if(!o||o.kind==="empty"||!o.uid)return`
            <button type="button" class="wrl-seat-card is-empty" data-wrl-empty-seat="${u}" data-testid="wrl-seat-${u}" aria-label="Empty Seat ${u+1} \u2014 Invite Friend">
              <div class="wrl-empty-plus" aria-hidden="true">+</div>
              <b class="wrl-empty-lbl">Empty Seat</b>
              <span class="wrl-invite-chip">+ Invite</span>
            </button>
          `;const b=o.kind==="host",p=o.kind==="bot"||!!o.isBot,rt=o.uid===m,lt=typeof av=="function"?av({avatar:o.avatar||"av_b1",frame:o.frame||"none",name:o.name},44):`<div class="wrl-av-fallback">${esc((o.name||"P").slice(0,1).toUpperCase())}</div>`,dt=b?'<span class="wrl-role-badge is-host">\u{1F451} HOST</span>':p?'<span class="wrl-role-badge is-bot">\u{1F916} BOT</span>':`<span class="wrl-role-badge is-guest">${rt?"YOU":"FRIEND"}</span>`,ct=b?'<span class="wrl-ready-pill is-host">HOST READY</span>':p?'<span class="wrl-ready-pill is-ready">\u2713 READY</span>':o.ready?`<span class="wrl-ready-pill is-ready" data-testid="wrl-seat-ready-${u}">\u2713 READY</span>`:`<span class="wrl-ready-pill is-wait" data-testid="wrl-seat-wait-${u}">Not Ready</span>`;return`
          <div class="wrl-seat-card is-filled ${b?"is-host-card":""} ${o.ready?"is-ready-card":""}" data-testid="wrl-seat-${u}">
            <div class="wrl-seat-top">
              <span class="wrl-seat-num">Seat ${u+1}</span>
              <span class="wrl-seat-top-right">
                ${dt}
                ${w&&!b?`<button type="button" class="wrl-kick-btn" data-wrl-kick="${u}" title="Remove ${esc(o.name)}" aria-label="Remove ${esc(o.name)}">\u2715</button>`:""}
              </span>
            </div>
            <div class="wrl-seat-av">${lt}</div>
            <b class="wrl-seat-name">${esc(o.name||"Player")}</b>
            ${ct}
          </div>
        `}).join(""),st=(t.chat||[]).slice(-18).map(o=>o.type==="sys"?`<div class="wrl-chat-sys">${esc(o.text)}</div>`:`<div class="wrl-chat-msg"><b>${esc(o.name||"Player")}:</b> <span>${esc(o.text)}</span></div>`).join("");l.innerHTML=`
        <div class="wrl-top-card">
          <div class="wrl-code-block">
            <span class="wrl-live-tag"><i class="wrl-live-dot"></i> LIVE WAITING ROOM</span>
            <div class="wrl-code-row">
              <b class="wrl-code-val" id="wrlCodeVal" data-testid="wrl-room-code">${esc(t.code)}</b>
              <span class="wrl-stake-tag">${t.entryCoins>0?`\u{1FA99} ${t.entryCoins} Stake`:"Free Friendly"}</span>
            </div>
          </div>
          <div class="wrl-quick-share">
            <button type="button" class="btn sm ok" id="wrlCopyLinkBtn" data-testid="wrl-copy-link">\u{1F517} Copy Link</button>
            <button type="button" class="btn sm ghost" id="wrlCopyCodeBtn" data-testid="wrl-copy-code">\u{1F4CB} Copy Code</button>
            <button type="button" class="btn sm ghost" id="wrlWorldShareBtn" data-testid="wrl-share-world">\u{1F30D} World Chat</button>
            <button type="button" class="btn sm gold" id="wrlInviteFriendsBtn" data-testid="wrl-invite-friends">\u{1F465} Invite Friends</button>
          </div>
        </div>

        ${V.length>1||w?`
          <div class="wrl-config-bar">
            ${V.length>1?`
              <div class="wrl-chip-group" role="group" aria-label="Match Format">
                ${V.map(o=>`
                  <button type="button" class="wrl-cfg-chip ${t.subMode===o.id?"on":""}" data-wrl-fmt="${esc(o.id)}" data-wrl-max="${o.maxPlayers}" ${w?"":"disabled"}>
                    ${esc(o.label)}
                  </button>
                `).join("")}
              </div>
            `:""}
            <div class="wrl-chip-group" role="group" aria-label="Entry Stake">
              ${at.map(o=>`
                <button type="button" class="wrl-cfg-chip ${Number(t.entryCoins)===o?"on":""}" data-wrl-stake="${o}" ${!w||o>Z&&o!==Number(t.entryCoins)?"disabled":""}>
                  ${o===0?"Free":`\u{1FA99} ${o}`}
                </button>
              `).join("")}
            </div>
          </div>
        `:""}

        <div class="wrl-seats-head">
          <b>Player Seats (${I.length}/${_})</b>
          <small>${_===2?"1v1 / 2-Player Room":"4-Player / Squad Room"}</small>
        </div>
        <div class="wrl-seats-grid seats-${_}" data-testid="wrl-seats-grid">
          ${it}
        </div>

        <div class="wrl-chat-box">
          <div class="wrl-chat-log" id="wrlChatLog">${st||'<div class="wrl-chat-sys">Invite friends using the link or code above!</div>'}</div>
          <div class="wrl-chat-input-row">
            <input id="wrlChatIn" maxlength="180" placeholder="Say hi to your lobby\u2026" autocomplete="off" aria-label="Lobby chat message">
            <button type="button" class="btn sm" id="wrlChatSendBtn">Send</button>
          </div>
        </div>

        <div class="wrl-dock">
          <div class="wrl-dock-hint" id="wrlDockHint" data-testid="wrl-status-hint">
            ${w?esc(C.message):R&&R.ready?"\u2713 You are READY! Waiting for Host to start the game\u2026":"Tap Ready below so the Host can start the match"}
          </div>
          ${w?`
            <div class="wrl-dock-actions">
              <button type="button" class="btn gold full wrl-primary-cta" id="wrlStartBtn" data-testid="wrl-start-btn" ${C.ok?"":"disabled"}>
                \u25B6 Start Game
              </button>
            </div>
            <div class="wrl-dock-sub-actions">
              ${U>0?'<button type="button" class="btn ghost sm" id="wrlAddBotBtn" data-testid="wrl-add-bot">+ Add Bot</button>':"<span></span>"}
              <button type="button" class="btn red sm" id="wrlCloseRoomBtn" data-testid="wrl-close-room">Close Room</button>
            </div>
          `:`
            <div class="wrl-dock-actions">
              <button type="button" class="btn ${R&&R.ready?"ghost wrl-ready-active":"ok"} full wrl-primary-cta" id="wrlReadyBtn" data-testid="wrl-ready-btn">
                ${R&&R.ready?"\u2713 READY (Tap to Cancel)":"\u2713 Ready"}
              </button>
            </div>
            <div class="wrl-dock-sub-actions">
              <span></span>
              <button type="button" class="btn red sm" id="wrlLeaveRoomBtn" data-testid="wrl-leave-room">Leave Room</button>
            </div>
          `}
        </div>
      `;const j=$("#wrlChatLog",l);j&&(j.scrollTop=j.scrollHeight);const tt=P(t);$("#wrlCopyLinkBtn",l).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(tt,"Invite Link");else{try{navigator.clipboard?.writeText(tt)}catch{}toast("Invite link copied!")}typeof playSfx=="function"&&playSfx("tap")},$("#wrlCopyCodeBtn",l).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(t.code,"Room Code");else{try{navigator.clipboard?.writeText(t.code)}catch{}toast(`Copied ${t.code}`)}typeof playSfx=="function"&&playSfx("tap")},$("#wrlWorldShareBtn",l).onclick=()=>E(t),$("#wrlInviteFriendsBtn",l).onclick=()=>J(t),$$("[data-wrl-empty-seat]",l).forEach(o=>{o.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),J(t)}}),$$("[data-wrl-fmt]",l).forEach(o=>{o.onclick=async()=>{if(!w||n)return;const u=o.dataset.wrlFmt,b=Number(o.dataset.wrlMax)||a.getDefaultMaxPlayers(t.mode,u);if(u===t.subMode&&b===t.maxPlayers)return;const p=a.resizeRoomSeats(t,b,u,m);if(!p.ok)return toast(p.message||"Could not change format");n=!0,t=p.room,typeof playSfx=="function"&&playSfx("tap"),f(),await g(t),n=!1}}),$$("[data-wrl-stake]",l).forEach(o=>{o.onclick=async()=>{if(!w||n)return;const u=Math.max(0,Math.min(500,Number(o.dataset.wrlStake||0)));if(u!==Number(t.entryCoins)){if(u>Z)return toast(`Need ${u} \u{1FA99} to set this stake`);n=!0,t.entryCoins=u,typeof playSfx=="function"&&playSfx("tap"),f(),await g(t),n=!1}}}),$$("[data-wrl-kick]",l).forEach(o=>{o.onclick=async u=>{if(u.stopPropagation(),!w||n)return;const b=Number(o.dataset.wrlKick),p=a.removeSeatFromRoom(t,b,m);p.ok&&(n=!0,t=p.room,typeof playSfx=="function"&&playSfx("tap"),f(),await g(t),n=!1)}});const et=async()=>{const o=$("#wrlChatIn",l),u=String(o?.value||"").trim();if(!u)return;if(typeof hasBadWord=="function"&&hasBadWord(u))return toast("Bad language is not allowed");o.value="";const b=Date.now();t.chat=[...t.chat||[],{id:"c_"+b+"_"+Math.random().toString(36).slice(2,5),type:"msg",uid:m,name:G().name,text:u,ts:b}].slice(-40),typeof playSfx=="function"&&playSfx("chatSend"),f(),await g(t)};if($("#wrlChatSendBtn",l).onclick=et,$("#wrlChatIn",l).onkeydown=o=>{o.key==="Enter"&&et()},w){const o=$("#wrlAddBotBtn",l);o&&(o.onclick=async()=>{if(n)return;const p=a.addBotToRoom(t,m);if(!p.ok)return toast(p.message||"Cannot add bot");n=!0,t=p.room,typeof playSfx=="function"&&playSfx("tap"),f(),await g(t),n=!1});const u=$("#wrlStartBtn",l);u&&(u.onclick=async()=>{if(n||u.disabled)return;const p=a.startRoomMatch(t,m);if(!p.ok)return toast(p.message||"Players must be Ready first");n=!0,u.disabled=!0,u.textContent="Starting\u2026",t=p.room,await g(t),n=!1,H(t)});const b=$("#wrlCloseRoomBtn",l);b&&(b.onclick=async()=>{if(n)return;n=!0,r=!0,t.status="closed",await g(t);const p=t.id;setTimeout(()=>ot(p),1500),x(),d.close(),toast("Waiting room closed"),n=!1})}else{const o=$("#wrlReadyBtn",l);o&&(o.onclick=async()=>{if(n)return;const b=a.togglePlayerReady(t,m);if(!b.ok)return toast("Could not update Ready status");n=!0,t=b.room,typeof playSfx=="function"&&playSfx(b.ready?"win":"tap"),f(),await g(t),n=!1});const u=$("#wrlLeaveRoomBtn",l);u&&(u.onclick=async()=>{if(n)return;n=!0,r=!0;const b=t.seats.findIndex(p=>p&&p.uid===m);if(b>=0){const p=a.removeSeatFromRoom(t,b,m);p.ok&&await g(p.room)}x(),d.close(),toast("Left waiting room"),n=!1})}},s=l=>{if(r||!l||l.id!==S)return;const m=a.normalizeRoomDoc(l);if(!m)return;const w=c(),R=new Set((t.seats||[]).map(C=>C&&C.uid).filter(Boolean)),I=new Set((m.seats||[]).map(C=>C&&C.uid).filter(Boolean));let U=!1;if(I.forEach(C=>{!R.has(C)&&C!==w&&(U=!0)}),U&&typeof playSfx=="function"&&playSfx("chatRecv"),t=m,M(t,!1),t.status==="closed"||t.status==="finished"){r=!0,x(),d.close(),toast("Host closed the room");return}if(t.status==="playing"){r=!0,H(t);return}if(t.hostUid!==w&&!I.has(w)){r=!0,x(),d.close(),toast("You were removed from the lobby");return}f()},y=typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online;let h=!1,v=!1;if(y&&typeof F.onSnapshot=="function")try{N=F.onSnapshot(F.doc(db,"game_rooms",t.id),l=>{if(!l.exists()){if(t.hostUid===c()&&!h){v||(v=!0,g(t).catch(()=>{}));return}const w=!!(l.metadata&&l.metadata.fromCache);if(!h&&w)return;!r&&S===t.id&&(r=!0,x(),d.close(),toast("Room is no longer active"));return}h=!0,s({id:l.id,...l.data()})},l=>{console.warn("Room lobby snapshot listener error:",l)})}catch(l){console.warn("Could not attach room snapshot:",l)}const L=D();return L&&(L.onmessage=l=>{const m=l&&l.data;m&&(m.type==="room_update"&&m.room&&m.room.id===S?s(m.room):m.type==="room_delete"&&m.roomId===S&&(r||(r=!0,x(),d.close(),toast("Host closed the room"))))}),T=l=>{if(!(l.key!=="sg_mp_rooms"||!l.newValue))try{const m=JSON.parse(l.newValue),w=Array.isArray(m)?m.find(R=>R&&R.id===S):null;w&&s(w)}catch{}},window.addEventListener("storage",T),f(),d}async function K(e){const a=k();if(!a)return typeof toast=="function"&&toast("Room lobby module not ready"),null;const t=e||{},i=a.normalizeGameId(t.gameId||"ludo"),c=a.getGameMeta(i);if(typeof window.guardVrBeforeGameLaunch=="function"&&window.guardVrBeforeGameLaunch(t.gameName||c.name||"Game Lobby",()=>{K({...t,bypassVrGuard:!0})},t))return null;const d=t.subMode||c.defaultSubMode||"1v1",n=a.getDefaultMaxPlayers(i,d,t.maxPlayers),r=Math.max(0,Math.min(500,Math.floor(Number(t.stake||0)))),f=Math.max(0,Math.floor(Number(typeof me<"u"&&me?.coins||0)));if(r>f)return typeof toast=="function"&&toast(`Need ${r} \u{1FA99} to host this stake`),null;if(typeof window.waitForFirebaseReady=="function")try{await window.waitForFirebaseReady(4500)}catch{}const s=a.createWaitingRoomDoc({gameId:i,gameName:t.gameName||c.name,subMode:d,stake:r,maxPlayers:n,roomCode:t.roomCode||a.generateRoomCode(i),host:G()});return await g(s),typeof playSfx=="function"&&playSfx("tap"),t.postToWorldChat&&E(s),O(s)}async function Q(e){const a=k();if(!a)return!1;const t=e||{};if(typeof window.guardVrBeforeGameLaunch=="function"&&window.guardVrBeforeGameLaunch(t.gameName||"Multiplayer Room",()=>{Q({...t,bypassVrGuard:!0})},t))return!1;const i=String(t.roomId||"").trim(),c=String(t.roomCode||"").trim().toUpperCase();if(!i&&!c)return typeof toast=="function"&&toast("Enter a valid room code"),!1;let d=setTimeout(()=>{typeof toast=="function"&&toast(`Joining room ${c||"\u2026"}`)},450);const n=await q({roomId:i,roomCode:c});if(clearTimeout(d),!n)return typeof toast=="function"&&toast(`Room ${c||""} not found or has ended.`),!1;if((n.mode==="couple_chronicles"||String(n.code||"").toUpperCase().startsWith("CC"))&&(typeof window.ensureCoupleChroniclesLoaded=="function"&&await window.ensureCoupleChroniclesLoaded(),typeof window.joinCoupleStoryRoom=="function"))return await window.joinCoupleStoryRoom({roomId:n.id,roomCode:n.code});const r=G(),f=(n.seats||[]).some(v=>v&&v.uid===r.uid);if(!f&&Number(n.entryCoins||0)>0&&Math.max(0,Math.floor(Number(typeof me<"u"&&me?.coins||0)))<Number(n.entryCoins))return typeof toast=="function"&&toast(`Need ${n.entryCoins} \u{1FA99} to join this room`),!1;if(["math","science","vocab","gk"].includes(n.mode)&&typeof openMultiplayerRoom=="function"){if(!f){const v=a.joinRoomSeat(n,r);if(!v.ok)return typeof toast=="function"&&toast(v.message||"Cannot join room"),!1;await g(v.room)}return openMultiplayerRoom(n.id),!0}const y=a.joinRoomSeat(n,r);if(!y.ok)return typeof toast=="function"&&toast(y.message||"Room is no longer active"),!1;const h=await g(y.room);return typeof playSfx=="function"&&playSfx("tap"),h.status==="playing"?(await H(h),!0):(O(h),!0)}function nt(e){if(!S||!Array.isArray(e))return;const a=e.find(t=>t&&t.id===S);if(a&&B){const t=k();if(t){const i=t.normalizeRoomDoc(a);M(i,!1)}}}window.fetchLiveGameRoom=q,window.createAndOpenWaitingLobby=K,window.joinAndOpenWaitingLobby=Q,window.openWaitingRoomLobbyView=O,window.syncActiveWaitingLobbyFromRooms=nt})();