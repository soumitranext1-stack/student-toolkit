"use strict";const JK_SEAT_PALETTES={"1v1":{0:{name:"Amber",hex:"#f59e0b",hi:"#fef08a",dark:"#b45309",ring:"#fbbf24",badge:"B",emoji:"\u{1F7E1}"},2:{name:"Emerald",hex:"#22c55e",hi:"#bbf7d0",dark:"#15803d",ring:"#4ade80",badge:"A",emoji:"\u{1F7E2}"}},"2v2":{0:{name:"Crimson",hex:"#ef4444",hi:"#fecaca",dark:"#991b1b",ring:"#f87171",badge:"A",emoji:"\u{1F534}"},1:{name:"Emerald",hex:"#22c55e",hi:"#bbf7d0",dark:"#15803d",ring:"#4ade80",badge:"B",emoji:"\u{1F7E2}"},2:{name:"Amber",hex:"#f59e0b",hi:"#fef08a",dark:"#b45309",ring:"#fbbf24",badge:"A",emoji:"\u{1F7E1}"},3:{name:"Sapphire",hex:"#38bdf8",hi:"#bae6fd",dark:"#0369a1",ring:"#38bdf8",badge:"B",emoji:"\u{1F535}"}}};function jkAvatarHtml(D){return typeof renderAvatarGlyph=="function"?renderAvatarGlyph(D):`<span>${esc(D||"\u{1F3AE}")}</span>`}function openJackarooRulesModal(D){let h=Number(D||0);const I=[{title:"1. Card Roles (A\u20137)",html:`
        <div class="jkr-list">
          <div class="jkr-row"><span class="jkr-mini blk"><b>A</b><i>\u2663</i></span><p>Move your stone <b>1 step</b> forward (or 11) or <b>place a new stone</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>2</b><i>\u2663</i></span><p>Move a stone <b>2 steps</b> forward or <b>place a new stone</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>3</b><i>\u2663</i></span><p>Move your stone forward by <b>3 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>4</b><i>\u2663</i></span><p>Move your stone <b>back 4 steps</b> (\u22124)</p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>5</b><i>\u2663</i></span><p>Move <b>any stone</b> (yours or rival's) forward <b>5 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>6</b><i>\u2663</i></span><p>Move your stone forward by <b>6 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>7</b><i>\u2663</i></span><p>Move <b>1 or 2 stones</b> a total of <b>7 steps</b> forward (Split)</p></div>
        </div>
      `},{title:"1. Card Roles (8\u2013K)",html:`
        <div class="jkr-list">
          <div class="jkr-row"><span class="jkr-mini blk"><b>8</b><i>\u2663</i></span><p>Move your stone forward by <b>8 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>9</b><i>\u2663</i></span><p>Move your stone forward by <b>9 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>10</b><i>\u2663</i></span><p>Move forward <b>10 steps</b> OR force rival to <b>discard a card</b> (turn passes to next player)</p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>J</b><i>\u2663</i></span><p><b>Black J (\u2663/\u2660):</b> Swap your stone with another player's stone</p></div>
          <div class="jkr-row"><span class="jkr-mini red"><b>J</b><i>\u2666</i></span><p><b>Red J (\u2666/\u2665):</b> Move your stone forward by <b>11 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>Q</b><i>\u2663</i></span><p><b>Black Q (\u2663/\u2660):</b> Move your stone forward by <b>12 steps</b></p></div>
          <div class="jkr-row"><span class="jkr-mini red"><b>Q</b><i>\u2666</i></span><p><b>Red Q (1v1 Only):</b> Pick 1 of rival's <b>hidden cards</b> to reveal &amp; discard (turn passes to rival)</p></div>
          <div class="jkr-row"><span class="jkr-mini blk"><b>K</b><i>\u2663</i></span><p><b>King (1v1 Only):</b> Open a stone OR move <b>13 steps, capturing all passed stones</b></p></div>
        </div>
      `},{title:"Bonus Turns & Teleport Rule",html:`
        <div class="jkr-sec">
          <h4>Combo &amp; Bonus Turn Rules</h4>
          <div class="jkr-combo-box">
            <div class="jkr-plus1-badge"><span>+1</span><small>TURN</small></div>
            <p><b>Hit (capture) a rival stone</b> or enter your <b>Win Box (Home)</b> to draw <b>+1 card</b> AND get an immediate <b>Bonus Turn</b>! Discarding a card (dead hand or 10 / Red Q burn) puts the card in the discard pile and passes the turn to the next seat in order.</p>
          </div>
        </div>
        <div class="jkr-sec" style="margin-top:14px">
          <h4>1v1 vs 2v2 Board Rules</h4>
          <div class="jkr-tp-diagram" aria-hidden="true">
            <span class="jkr-swirl">\u{1F300}</span>
            <span class="jkr-dash"></span>
            <span class="jkr-tp-dot"></span>
          </div>
          <p class="jkr-desc"><b>1v1 (2P):</b> 52-spot oval with forward neck teleports, King 13\u2297 &amp; Red Q Hidden-Card Burn.<br><b>2v2 (4P):</b> 72-spot cross board \u2014 no teleports, no Card 13 (K), no Only-Discard (Red Q). Once your 4 stones reach Home, you play for your partner!</p>
        </div>
      `},{title:"Moving Stones & Tickets",html:`
        <div class="jkr-sec">
          <h4>2. Rules for Moving Stones</h4>
          <ul class="jkr-bullets">
            <li>Stones resting at their own <b>opening/start spot</b> are safe \u2014 nobody can cross, swap, capture, or push them with 5.</li>
            <li>You <b>cannot pass</b> if a stone blocks the <b>step right before the end</b> (Home entry).</li>
            <li>If stones of the <b>same color</b> lie within your forward range, you <b>cannot cross them</b>.</li>
          </ul>
        </div>
        <div class="jkr-sec" style="margin-top:14px">
          <h4>3. Ticket &amp; Stake Rules</h4>
          <p class="jkr-desc">Play <b>Free Bot</b> matches anytime with daily win rewards, or enter <b>Smart Bot / Friend Stake</b> rooms (25, 50, 100, or 250 coins \u2014 winner takes 90% of the pot).</p>
        </div>
      `}],O=modal("",'<div class="jkr-scroll-wrap" id="jkrWrap"></div>',"jkr-rules-modal"),G=O.querySelector(".sh");G&&(G.style.display="none");const E=()=>{const d=$("#jkrWrap",O);if(!d)return;const V=I[h]||I[0];d.innerHTML=`
      <div class="jkr-parchment">
        <button type="button" class="jkr-close-btn" id="jkrCloseBtn" aria-label="Close rules">\u2715</button>
        <div class="jkr-banner">
          <span class="jkr-orn">\u2726</span>
          <h3>Rules</h3>
          <span class="jkr-orn">\u2726</span>
        </div>
        <div class="jkr-subhead">${esc(V.title)}</div>
        <div class="jkr-body">${V.html}</div>
        <div class="jkr-footer">
          <button type="button" class="jkr-nav-btn" id="jkrPrev" ${h===0?"disabled":""}>\u2039 Prev</button>
          <div class="jkr-dots" role="tablist" aria-label="Rules pages">
            ${I.map((u,T)=>`<button type="button" class="jkr-dot ${T===h?"on":""}" data-jkrp="${T}" aria-label="Rules page ${T+1}"></button>`).join("")}
          </div>
          <button type="button" class="jkr-nav-btn" id="jkrNext" ${h===I.length-1?"disabled":""}>Next \u203A</button>
        </div>
      </div>
    `,$("#jkrCloseBtn",d).onclick=()=>O.close(),$("#jkrPrev",d).onclick=()=>{h>0&&(h--,E())},$("#jkrNext",d).onclick=()=>{h<I.length-1&&(h++,E())},d.querySelectorAll("[data-jkrp]").forEach(u=>{u.onclick=()=>{h=Number(u.dataset.jkrp),E()}})};return E(),O}window.openJackarooRulesModal=openJackarooRulesModal;function jkSendDmRoomInvite(D,h,I,O,G){if(!(!D||!D.uid))try{const E=String(h||"").trim().toUpperCase(),d=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"jackaroo",roomCode:E,mode:I}):`?room=${encodeURIComponent(E)}&game=jackaroo&mode=${encodeURIComponent(I)}`,V=`\u{1F0CF} Join my Jackaroo Royal (${G||(I==="1v1"?"1v1":"2v2")}${Number(O||0)>0?" \xB7 "+O+" \u{1FA99}":" \xB7 Free"})! Room Code: ${E} ${d}`;if(typeof sendUniversalRoomInviteToDm=="function"){sendUniversalRoomInviteToDm(D,{gameId:"jackaroo",gameName:"Jackaroo Royal",roomCode:E,mode:I,stake:Number(O||0),text:V});return}const u=typeof uid<"u"?uid:"local",T=typeof me<"u"&&me?.name||"Player",_="dm_jki_"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),H={id:_,from:u,to:String(D.uid),fromName:T,type:"game_invite",text:V,roomCode:E,gameId:"jackaroo",mode:I,stake:Number(O||0),url:d,ts:Date.now()};typeof dbOp=="function"&&typeof F<"u"&&F&&typeof db<"u"&&db&&dbOp(()=>F.setDoc(F.doc(db,"dm_messages",_),H))}catch{}}function openJackarooInviteModal(D){const h=D||{},I=h.mode==="1v1"?"1v1":"2v2",O=Math.max(0,Number(h.stake||0)),G=h.tierLabel||(I==="1v1"?"1v1 Junior":"Basic | Junior"),E=String(h.roomCode||"JK"+Math.random().toString(36).slice(2,6)).toUpperCase(),d=new Set(typeof me<"u"&&Array.isArray(me?.friends)?me.friends:[]),u=(typeof getRealOnlineUsers=="function"?getRealOnlineUsers():(typeof allUsers=="function"?allUsers():[]).filter(x=>x&&x.uid&&x.uid!==(typeof uid<"u"?uid:"")&&x.accountType!=="guest")).map(x=>{const U=typeof getUserLiveActivity=="function"?getUserLiveActivity(x):{isOnline:!0,label:"Online"};return{uid:String(x.uid),name:String(x.name||"Player"),avatar:x.avatar||"av_b1",level:Number(x.level||(typeof calcLevel=="function"?calcLevel(x.exp||0):1)),isFriend:d.has(x.uid),actLabel:U.label||"Online"}}).sort((x,U)=>(U.isFriend?1:0)-(x.isFriend?1:0)),T=new Set(Array.isArray(h.alreadyInRoomUids)?h.alreadyInRoomUids.map(String):[]),_=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"jackaroo",roomCode:E,mode:I}):`?room=${encodeURIComponent(E)}&game=jackaroo&mode=${encodeURIComponent(I)}`,H=`\u{1F0CF} Join my Jackaroo Royal (${G}${O>0?" \xB7 "+O+" Coins":" \xB7 Free"}) table! Room Code: ${E} ${_}`,g=modal(`Share & Invite \xB7 ${G}`,`
    <div class="jki-shell" data-testid="jackaroo-invite-sheet">
      <div class="jki-code-card">
        <div class="jki-code-meta">
          <small class="jki-lbl">Room Code</small>
          <b class="jki-code" id="jkiCodeVal">${esc(E)}</b>
        </div>
        <div class="jki-code-actions">
          <button type="button" class="btn sm gold" id="jkiCopyBtn">Copy Code</button>
          <button type="button" class="btn sm ok" id="jkiShareWorldBtn">World Chat</button>
        </div>
      </div>

      ${typeof h.onSwitchMode=="function"?`
        <div class="jki-mode-row">
          <button type="button" class="mode-pill ${I==="1v1"?"on":""}" data-jkimode="1v1">2 Players (1v1)</button>
          <button type="button" class="mode-pill ${I==="2v2"?"on":""}" data-jkimode="2v2">4 Players (2v2)</button>
        </div>
      `:""}

      <div class="jki-search-wrap">
        <span class="jki-search-ico" aria-hidden="true">\u{1F50D}</span>
        <input type="search" id="jkiSearchIn" placeholder="Search recent contacts or friends..." maxlength="40" autocomplete="off" aria-label="Search recent contacts and friends">
      </div>

      <div class="jki-sec-row">
        <span class="jki-sec-title">Recent Contacts &amp; Friends</span>
        <small class="jki-sec-cnt" id="jkiContactCnt">${u.length} available</small>
      </div>
      <div class="jki-friend-list" id="jkiFriendList"></div>

      <div class="jki-share-sec">
        <div class="jki-sec-title">Share Table Link</div>
        <div class="jki-share-grid" role="group" aria-label="Share shortcuts">
          <button type="button" class="jki-share-btn wa" data-jkshare="whatsapp" aria-label="Share on WhatsApp">
            <span class="jki-s-ico"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.52 14.95L2 22l5.2-1.36A9.9 9.9 0 1 0 12.04 2Zm5.78 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.38-5.15-4.58-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.3.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.67-.15.28.1 1.75.83 2.05.98.3.15.5.23.58.35.08.13.08.73-.17 1.4Z"/></svg></span>
            <span>WhatsApp</span>
          </button>
          <button type="button" class="jki-share-btn ig" data-jkshare="instagram" aria-label="Share on Instagram">
            <span class="jki-s-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></span>
            <span>Instagram</span>
          </button>
          <button type="button" class="jki-share-btn fb" data-jkshare="facebook" aria-label="Share on Facebook">
            <span class="jki-s-ico"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-8.2h2.75l.42-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13A22.7 22.7 0 0 0 14.32 3c-2.45 0-4.12 1.5-4.12 4.24v2.36H7.45v3.2h2.75V21h3.3Z"/></svg></span>
            <span>Facebook</span>
          </button>
          <button type="button" class="jki-share-btn xapp" data-jkshare="x" aria-label="Share on X">
            <span class="jki-s-ico"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"/></svg></span>
            <span>X</span>
          </button>
          <button type="button" class="jki-share-btn more" data-jkshare="more" aria-label="More share options">
            <span class="jki-s-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></span>
            <span>More</span>
          </button>
        </div>
      </div>
    </div>
  `,"jki-modal"),Mt=x=>{navigator.clipboard&&navigator.clipboard.writeText&&navigator.clipboard.writeText(H).catch(()=>{}),typeof playSfx=="function"&&playSfx("tap"),typeof toast=="function"&&toast(x)},ot=x=>{const U=$("#jkiFriendList",g),Q=$("#jkiContactCnt",g);if(!U)return;const Tt=String(x||"").trim().toLowerCase(),kt=Tt?u.filter(m=>m.name.toLowerCase().includes(Tt)||m.uid.toLowerCase().includes(Tt)):u;if(Q&&(Q.textContent=`${kt.length} found`),!kt.length){U.innerHTML=`<div class="jki-empty">No matching contacts. Share Room Code <b>${esc(E)}</b> directly!</div>`;return}U.innerHTML=kt.slice(0,16).map(m=>{const A=T.has(m.uid);return`
        <div class="jki-friend-row">
          <div class="jki-f-left">
            <span class="jki-f-av sg-av-presence-wrap">${jkAvatarHtml(m.avatar)}<span class="sg-online-dot sm"></span></span>
            <div class="jki-f-info">
              <b>${esc(m.name)}${m.isFriend?' <span class="jki-fr-tag">Friend</span>':""}</b>
              <small>Lv.${m.level} \xB7 ${esc(m.actLabel||"Online")}</small>
            </div>
          </div>
          <button type="button" class="btn sm ${A?"ghost":"ok"}" data-jki-uid="${esc(m.uid)}" data-jki-name="${esc(m.name)}" data-jki-av="${esc(m.avatar)}" ${A?"disabled":""}>${A?"Invited \u2713":"Invite"}</button>
        </div>
      `}).join(""),U.querySelectorAll("[data-jki-uid]").forEach(m=>{m.onclick=()=>{const A={uid:m.dataset.jkiUid,name:m.dataset.jkiName,avatar:m.dataset.jkiAv};T.add(A.uid),m.textContent="Invited \u2713",m.disabled=!0,m.classList.remove("ok"),m.classList.add("ghost"),jkSendDmRoomInvite(A,E,I,O,G),typeof playSfx=="function"&&playSfx("turnStart"),typeof toast=="function"&&toast(`Invite sent to ${A.name} \xB7 Seat reserved (no bot fill)`),typeof h.onInviteFriend=="function"&&h.onInviteFriend(A)}})};ot("");const ut=$("#jkiSearchIn",g);ut&&(ut.oninput=()=>ot(ut.value));const Wt=$("#jkiCopyBtn",g);Wt&&(Wt.onclick=()=>Mt(`Copied Room Code ${E}!`));const ht=$("#jkiShareWorldBtn",g);return ht&&(ht.onclick=()=>{if(typeof h.onShareWorld=="function")h.onShareWorld(E);else if(typeof persistMpRoom=="function"&&typeof shareRoomToWorldChat=="function"){const x=Date.now(),U=typeof uid<"u"?uid:"local",Q={id:h.roomId||"room_jk_"+x.toString(36),code:E,mode:"jackaroo",subMode:I,tierLabel:G,entryCoins:O,maxPlayers:I==="1v1"?2:4,hostUid:U,hostName:typeof me<"u"&&me?.name||"Player",status:"waiting",createdAt:x,updatedAt:x,players:{[U]:{uid:U,name:typeof me<"u"&&me?.name||"Player",avatar:typeof me<"u"&&me?.avatar||"\u{1F98A}",score:0,ready:!0}},chat:[{id:"sys_"+x,type:"sys",text:`Jackaroo ${G} invite posted (${E})`,ts:x}]};persistMpRoom(Q),shareRoomToWorldChat(Q)}else typeof toast=="function"&&toast(`Invite for Room ${E} posted to World Chat!`);typeof playSfx=="function"&&playSfx("chatSend")}),g.querySelectorAll("[data-jkimode]").forEach(x=>{x.onclick=()=>{const U=x.dataset.jkimode;g.close(),typeof h.onSwitchMode=="function"&&h.onSwitchMode(U)}}),g.querySelectorAll("[data-jkshare]").forEach(x=>{x.onclick=async()=>{const U=x.dataset.jkshare;if(U==="more"&&navigator.share)try{await navigator.share({title:`Jackaroo Royal \xB7 ${G}`,text:H,url:_}),typeof playSfx=="function"&&playSfx("tap");return}catch{}Mt(`${{whatsapp:"WhatsApp",instagram:"Instagram",facebook:"Facebook",x:"X",more:"Share"}[U]||"Share"} invite link copied! Code: ${E}`)}}),g}window.openJackarooInviteModal=openJackarooInviteModal;const JK_LOBBY_MODES=[{id:"junior_2v2",title:"Junior",tableTitle:"Basic | Junior",mode:"2v2",badge:"2v2 \xB7 4P",freeStake:0,paidStake:10,defaultStake:0,tone:"emerald",desc:"Classic 4-player cross board \xB7 Free or 10 \u{1FA99}"},{id:"medium_2v2",title:"Medium",tableTitle:"Basic | Medium",mode:"2v2",badge:"2v2 \xB7 Pro",freeStake:0,paidStake:50,defaultStake:50,tone:"royal",desc:"Smart 2v2 stake table \xB7 Win 90% pot"},{id:"junior_1v1",title:"1v1 Junior",tableTitle:"1v1 | Junior",mode:"1v1",badge:"1v1 \xB7 2P",freeStake:0,paidStake:25,defaultStake:0,tone:"amber",desc:"Fast 52-spot duel + Teleports & K13"},{id:"senior_1v1",title:"1v1 Senior",tableTitle:"1v1 | Senior",mode:"1v1",badge:"1v1 \xB7 High",freeStake:0,paidStake:100,defaultStake:100,tone:"crimson",desc:"High-stakes 1v1 showdown \xB7 Win 180 \u{1FA99}"}];function computeJackarooStats(){const D=typeof me<"u"&&me&&me.stats?me.stats:{},h=Math.max(0,Number(D.jk_matches||D.games_played||0)),I=Math.max(0,Math.min(h,Number(D.jk_wins||Math.round(h*.56)))),O=h>0?Math.round(I/h*100):0,G=typeof allUsers=="function"?allUsers().slice().sort((_,H)=>Number(H.exp||0)-Number(_.exp||0)):[],E=typeof uid<"u"?uid:"",d=G.findIndex(_=>_&&_.uid===E),V=d>=0?d+1:1,u=typeof calcLevel=="function"&&typeof me<"u"?calcLevel(me.exp||0):1,T=u>=20?"Royal Grandmaster":u>=12?"Gold Knight":u>=6?"Silver Ace":"Bronze Rookie";return{totalMatches:h,wins:I,winRate:O,rankPos:V,tier:T,level:u}}function openJackarooCoinTopup(){const D=typeof me<"u"?Number(me.coins||0):0,h=modal("Coins Wallet",`
    <div class="jkl-wallet-modal">
      <div class="jkl-wm-bal">
        <small>Current Balance</small>
        <b>\u{1FA99} ${typeof fmtNum=="function"?fmtNum(D):D}</b>
      </div>
      <p class="jkl-wm-desc">Earn free coins in Daily Tasks, Free Bot Jackaroo matches, or browse the Store for upgrades.</p>
      <div class="row" style="gap:8px;margin-top:10px">
        <button type="button" class="btn gold" style="flex:1" id="jklGoStore">Open Store</button>
        <button type="button" class="btn ok" style="flex:1" id="jklGoTasks">Daily Tasks</button>
      </div>
    </div>
  `);$("#jklGoStore",h).onclick=()=>{h.close(),typeof closeFullScreenGameView=="function"&&closeFullScreenGameView(),typeof go=="function"&&go("store")},$("#jklGoTasks",h).onclick=()=>{h.close(),typeof closeFullScreenGameView=="function"&&closeFullScreenGameView(),typeof go=="function"&&go("tasks")}}let activeJackarooTableSync=null;window.syncActiveJackarooLobbyFromRooms=function(D){typeof activeJackarooTableSync=="function"&&activeJackarooTableSync(D)};function openJackarooLobby(D){const I=(D||{}).rival||null,O=computeJackarooStats(),G=typeof me<"u"?Number(me.coins||0):0;let E="all";const d=openFullScreenGameView({gameId:"jackaroo_lobby",title:"Jackaroo",subMeta:"Royal Board Arena",statusText:"Lobby",statusTone:"ok",themeClass:"gfs-theme-jackaroo",html:`
      <div class="jkl-shell" data-testid="jackaroo-lobby">
        <header class="jkl-topbar">
          <div class="jkl-tb-left">
            <button type="button" class="jkl-icon-btn" id="jklBackBtn" aria-label="Back to Arena">\u2039</button>
            <div class="jkl-brand">
              <h1>Jackaroo</h1>
              <span>Royal 1v1 &amp; 2v2 Board</span>
            </div>
          </div>
          <div class="jkl-tb-right">
            <button type="button" class="jkl-icon-btn" id="jklRulesBtn" aria-label="Jackaroo Rules" title="Rules">\u{1F4D6}</button>
            <div class="jkl-coin-pill" id="jklCoinPill" aria-label="Coins Balance">
              <span class="jkl-coin-ico" aria-hidden="true">\u{1FA99}</span>
              <b id="jklCoinVal">${typeof fmtNum=="function"?fmtNum(G):G}</b>
              <button type="button" class="jkl-coin-plus" id="jklCoinPlusBtn" aria-label="Add Coins" title="Add Coins">+</button>
            </div>
          </div>
        </header>

        <div class="jkl-scroll">
          <section class="jkl-stats-card" aria-label="Player Jackaroo Statistics">
            <div class="jkl-st-top">
              <div class="jkl-st-user">
                <div class="jkl-st-av">${jkAvatarHtml(typeof me<"u"&&me?.avatar||"\u{1F98A}")}</div>
                <div class="jkl-st-meta">
                  <b>${esc(typeof me<"u"&&me?.name||"Player")}</b>
                  <span class="jkl-tier-badge">\u{1F451} ${esc(O.tier)}</span>
                </div>
              </div>
              <div class="jkl-rank-medal" aria-label="Leaderboard Rank">
                <small>RANK</small>
                <b>#${O.rankPos}</b>
              </div>
            </div>
            <div class="jkl-st-grid">
              <div class="jkl-st-box">
                <small>Total Matches</small>
                <b>${O.totalMatches}</b>
              </div>
              <div class="jkl-st-box">
                <small>Win Rate</small>
                <b class="ok">${O.winRate}%</b>
              </div>
              <div class="jkl-st-box">
                <small>Level</small>
                <b class="gold">Lv.${O.level}</b>
              </div>
            </div>
          </section>

          <div class="jkl-sec-head">
            <span>Select Table Mode</span>
            <div class="jkl-filter-seg" role="tablist" aria-label="Entry Filter">
              <button type="button" class="jkl-f-btn on" data-jklf="all">All</button>
              <button type="button" class="jkl-f-btn" data-jklf="free">Free</button>
              <button type="button" class="jkl-f-btn" data-jklf="paid">Coins</button>
            </div>
          </div>

          <div class="jkl-mode-grid" id="jklModeGrid"></div>

          <div class="jkl-join-bar">
            <input type="text" id="jklCodeInput" maxlength="10" placeholder="Room Code (e.g. JK482A)" autocomplete="off" aria-label="Room code">
            <button type="button" class="btn gold sm" id="jklJoinCodeBtn">Join Room</button>
          </div>
        </div>
      </div>
    `}),V=()=>{const u=$("#jklModeGrid",d);u&&(u.innerHTML=JK_LOBBY_MODES.map(T=>{const _=E==="free"?T.freeStake:E==="paid"?T.paidStake:T.defaultStake,H=_>0,g=H?`Win ${Math.floor(_*2*.9)} \u{1FA99}`:"Free Rewards";return`
        <button type="button" class="jkl-mode-card tone-${T.tone}" data-jklmode="${T.id}" data-jklstake="${_}">
          <div class="jkl-mc-top">
            <span class="jkl-mc-badge">${esc(T.badge)}</span>
            <span class="jkl-mc-entry ${H?"paid":"free"}">${H?`${_} \u{1FA99}`:"FREE"}</span>
          </div>
          <div class="jkl-mc-title">${esc(T.title)}</div>
          <div class="jkl-mc-desc">${esc(T.desc)}</div>
          <div class="jkl-mc-foot">
            <span class="jkl-mc-prize">${g}</span>
            <span class="jkl-mc-go">Enter Table \u203A</span>
          </div>
        </button>
      `}).join(""),u.querySelectorAll("[data-jklmode]").forEach(T=>{T.onclick=()=>{const _=JK_LOBBY_MODES.find(g=>g.id===T.dataset.jklmode)||JK_LOBBY_MODES[0],H=Number(T.dataset.jklstake||0);if(H>0&&typeof me<"u"&&me.coins<H){typeof toast=="function"&&toast(`Need ${H} coins for ${_.title}`);return}typeof playSfx=="function"&&playSfx("tap"),openJackarooTableLobby({mode:_.mode,tier:_.tableTitle,stake:H,rival:I})}}))};return V(),$("#jklBackBtn",d).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),d.close()},$("#jklRulesBtn",d).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),openJackarooRulesModal(0)},$("#jklCoinPlusBtn",d).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),openJackarooCoinTopup()},d.querySelectorAll("[data-jklf]").forEach(u=>{u.onclick=()=>{E=u.dataset.jklf||"all",d.querySelectorAll("[data-jklf]").forEach(T=>T.classList.toggle("on",T.dataset.jklf===E)),typeof playSfx=="function"&&playSfx("tap"),V()}}),$("#jklJoinCodeBtn",d).onclick=()=>{const u=String($("#jklCodeInput",d)?.value||"").trim().toUpperCase();if(!u||u.length<3){typeof toast=="function"&&toast("Enter a valid Room Code");return}const T=typeof mpRooms<"u"&&Array.isArray(mpRooms)?mpRooms.find(_=>_&&String(_.code||"").toUpperCase()===u&&_.status==="waiting"):null;typeof playSfx=="function"&&playSfx("turnStart"),openJackarooTableLobby(T?{mode:T.subMode==="1v1"?"1v1":"2v2",tier:T.tierLabel||(T.subMode==="1v1"?"1v1 | Junior":"Basic | Junior"),stake:Number(T.entryCoins||0),roomCode:T.code,roomId:T.id,joinExistingRoom:T}:{mode:"2v2",tier:"Basic | Junior",stake:0,roomCode:u})},d}window.openJackarooLobby=openJackarooLobby;function openJackarooTableLobby(D){const h=window.JackarooRules;if(!h)return;const I=D||{},O=I.mode==="1v1"?"1v1":"2v2",G=Math.max(0,Number(I.stake||0)),E=String(I.tier||(O==="1v1"?"1v1 | Junior":"Basic | Junior")),d=String(I.roomCode||"JK"+Math.random().toString(36).slice(2,6)).toUpperCase(),V=typeof uid<"u"?uid:"local",u=typeof me<"u"&&me?.name||"You",T=typeof me<"u"&&me?.avatar||"\u{1F98A}",_=Date.now(),H=I.roomId||"room_jk_"+_.toString(36)+Math.random().toString(36).slice(2,4),g=h.createTableLobbyState({mode:O,tier:E,stake:G,roomCode:d,roomId:H,host:{uid:V,name:u,avatar:T}});let Mt=!0;if(I.joinExistingRoom&&I.joinExistingRoom.hostUid&&I.joinExistingRoom.hostUid!==V){Mt=!1;const m=I.joinExistingRoom;g.seats[0]={...g.seats[0],kind:"host",uid:m.hostUid,name:m.hostName||"Host",avatar:m.players&&m.players[m.hostUid]?.avatar||"\u{1F451}",ready:!!(m.players&&m.players[m.hostUid]?.ready!==!1)},Array.isArray(m.jkSeats)&&m.jkSeats.forEach((A,M)=>{g.seats[M]&&A&&A.kind&&A.kind!=="empty"&&(g.seats[M]={...g.seats[M],...A})}),h.seatFriendJoined(g,{uid:V,name:u,avatar:T,ready:!1})}else I.rival&&I.rival.uid&&h.inviteFriendToSeat(g,I.rival);let ot=typeof SFX<"u"&&typeof SFX.isMuted=="function"?SFX.isMuted():!1,ut=!1;const Wt=JK_SEAT_PALETTES[O],ht=m=>{if(typeof persistMpRoom!="function")return;const A={};g.seats.forEach(z=>{(z.kind==="host"||z.kind==="joined")&&z.uid&&(A[z.uid]={uid:z.uid,name:z.name,avatar:z.avatar,seat:z.seat,ready:!!z.ready,score:0})});const M=g.seats[0],W={id:H,code:d,mode:"jackaroo",subMode:O,tierLabel:E,entryCoins:G,maxPlayers:O==="1v1"?2:4,hostUid:M.uid||V,hostName:M.name||u,status:m||"waiting",jkSeats:g.seats.map(z=>({...z})),players:A,createdAt:_,updatedAt:Date.now()};persistMpRoom(W)};ht("waiting");const x=openFullScreenGameView({gameId:"jackaroo_table_lobby",title:E,subMeta:`ID ${d}`,statusText:"Waiting",statusTone:"gold",themeClass:"gfs-theme-jackaroo",html:`
      <div class="jkt-shell" data-testid="jackaroo-table-lobby" data-mode="${O}">
        <header class="jkt-topbar">
          <div class="jkt-tb-left">
            <button type="button" class="jkl-icon-btn" id="jktBackBtn" aria-label="Back to Jackaroo Lobby">\u2039</button>
            <div class="jkt-title-wrap">
              <b>${esc(E)}</b>
              <div class="jkt-sub-row">
                <button type="button" class="jkt-code-chip" id="jktCopyCodeBtn" title="Copy Room Code">ID ${esc(d)} \u29C9</button>
                <span class="jkt-stake-chip ${G>0?"paid":"free"}">${G>0?`${G} \u{1FA99} Entry`:"Free Table"}</span>
              </div>
            </div>
          </div>
          <div class="jkt-tb-right">
            <button type="button" class="jkl-icon-btn" id="jktRulesBtn" aria-label="Jackaroo Rules" title="Rules">\u{1F4D6}</button>
          </div>
        </header>

        <div class="jkt-status-banner" id="jktStatusBanner" role="status"></div>

        <div class="jkt-arena-stage">
          <div class="jkt-table-felt ${O==="1v1"?"is-1v1":"is-2v2"}">
            <div class="jkt-center-emblem">
              <div class="jkt-emblem-ring">
                <span>${O==="1v1"?"1v1":"2v2"}</span>
                <small>${esc(E)}</small>
              </div>
              <button type="button" class="jkt-fill-bots-btn" id="jktFillBotsBtn">+ Fill Empty with Bots</button>
            </div>
            <div class="jkt-seats-grid ${O==="1v1"?"cols-2":"cols-4"}" id="jktSeatsGrid"></div>
          </div>
        </div>

        <div class="jkt-bottom-dock">
          <button type="button" class="jkt-audio-btn ${ot?"off":""}" id="jktSpkBtn" aria-label="Toggle Speaker">${ot?"\u{1F507}":"\u{1F50A}"}</button>
          <button type="button" class="jkt-audio-btn ${ut?"live":"off"}" id="jktMicBtn" aria-label="Toggle Microphone">${ut?"\u{1F399}\uFE0F":"\u{1F507}"}</button>
          <button type="button" class="btn ok jkt-invite-btn" id="jktInviteBtn">\u{1F465} Invite</button>
          <button type="button" class="btn ghost jkt-ready-btn" id="jktReadyBtn">Ready</button>
          ${Mt?'<button type="button" class="btn gold jkt-start-btn" id="jktStartBtn">Start</button>':""}
        </div>
      </div>
    `}),U=m=>{const A=g.seats.map(M=>M.uid).filter(Boolean);openJackarooInviteModal({mode:O,stake:G,tierLabel:E,roomCode:d,roomId:H,alreadyInRoomUids:A,onShareWorld:()=>{ht("waiting"),typeof shareRoomToWorldChat=="function"&&shareRoomToWorldChat({id:H,code:d,mode:"jackaroo",entryCoins:G})},onInviteFriend:M=>{const W=h.inviteFriendToSeat(g,M,m);if(!W.ok){typeof toast=="function"&&toast(W.reason==="room_full"?"All table seats are currently filled!":`${M.name} is already at this table.`);return}ht("waiting"),Q()}})},Q=()=>{const m=$("#jktSeatsGrid",x),A=$("#jktStatusBanner",x),M=$("#jktReadyBtn",x),W=$("#jktStartBtn",x),z=$("#jktFillBotsBtn",x);if(!m)return;const zt=g.seats.find(l=>l.uid===V)||g.seats[0],st=h.canStartLobbyMatch(g,{allowBotFillForEmpty:!1}),Ot=h.canStartLobbyMatch(g,{allowBotFillForEmpty:!0});if(m.innerHTML=g.seats.map(l=>{const tt=Wt[l.seat]||{hex:"#f59e0b",badge:"A",name:"Seat"},it=O==="1v1"?l.team===0?"Side A":"Side B":l.team===0?"Team A":"Team B";if(l.kind==="empty")return`
          <div class="jkt-seat-card is-empty" style="--sc:${tt.hex}" data-seat-id="${l.seat}">
            <span class="jkt-team-tag">${it}</span>
            <button type="button" class="jkt-empty-slot" data-jkt-invite-seat="${l.seat}" aria-label="Invite friend to seat ${l.seat}">
              <span class="jkt-plus">+</span>
              <b>Empty</b>
              <small>Tap to Invite</small>
            </button>
          </div>
        `;const xe=l.uid===V,bt=l.kind==="host"?'<span class="jkt-role host">HOST</span>':l.kind==="bot"?'<span class="jkt-role bot">BOT</span>':l.kind==="invited"?'<span class="jkt-role inv">INVITED</span>':'<span class="jkt-role fr">FRIEND</span>',pe=l.kind==="invited"?'<span class="jkt-ready-pill waiting">Waiting\u2026</span>':l.ready?'<span class="jkt-ready-pill ok">Ready \u2713</span>':'<span class="jkt-ready-pill pending">Not Ready</span>';return`
        <div class="jkt-seat-card is-${l.kind} ${l.ready?"is-ready":""}" style="--sc:${tt.hex}" data-seat-id="${l.seat}">
          <span class="jkt-team-tag">${it}</span>
          ${Mt&&l.kind!=="host"?`<button type="button" class="jkt-kick-x" data-jkt-clear="${l.seat}" aria-label="Remove from seat" title="Clear Seat">\u2715</button>`:""}
          <div class="jkt-av-ring">${jkAvatarHtml(l.avatar||"\u{1F3AE}")}</div>
          <div class="jkt-seat-name">${esc(xe?"You":l.name)}</div>
          <div class="jkt-seat-chips">
            ${bt}
            ${pe}
          </div>
        </div>
      `}).join(""),A&&(st.reason==="pending_invites"?(A.className="jkt-status-banner warn",A.innerHTML=`\u23F3 Waiting for <b>${esc(st.pendingInvites.join(", "))}</b> to join &amp; tap Ready (invited slots will never be replaced by bots).`):st.reason==="not_ready"?(A.className="jkt-status-banner warn",A.innerHTML=`\u270B Waiting for <b>${esc(st.unreadyNames.join(", "))}</b> to tap <b>Ready</b> before starting.`):st.reason==="empty_seats"?(A.className="jkt-status-banner info",A.innerHTML=`\u{1F465} <b>${st.emptyCount}</b> empty ${st.emptyCount===1?"seat":"seats"} open \u2014 Invite friends or tap <b>+ Fill Empty with Bots</b>.`):(A.className="jkt-status-banner ok",A.innerHTML="\u2705 All seated players are <b>Ready</b> \u2014 Host can tap <b>Start</b>!")),M&&zt&&(M.textContent=zt.ready?"Ready \u2713":"Ready",M.classList.toggle("ok",!!zt.ready),M.classList.toggle("ghost",!zt.ready)),z){const l=g.seats.some(tt=>tt.kind==="empty");z.hidden=!Mt||!l}if(W){const l=!Ot.ok;W.disabled=!1,W.classList.toggle("is-locked",l),W.textContent=st.ok?"Start Match":Ot.ok?"Start":"Waiting\u2026"}m.querySelectorAll("[data-jkt-invite-seat]").forEach(l=>{l.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),U(Number(l.dataset.jktInviteSeat))}}),m.querySelectorAll("[data-jkt-clear]").forEach(l=>{l.onclick=tt=>{tt.stopPropagation();const it=Number(l.dataset.jktClear);h.removeSeatOccupant(g,it),typeof playSfx=="function"&&playSfx("tap"),ht("waiting"),Q()}})};Q(),activeJackarooTableSync=m=>{const A=(Array.isArray(m)?m:[]).find(M=>M&&M.id===H);if(A){if(Array.isArray(A.jkSeats)&&A.jkSeats.length===g.seats.length&&A.jkSeats.forEach((M,W)=>{M&&M.uid!==V&&(g.seats[W]={...g.seats[W],...M})}),A.players&&typeof A.players=="object"&&Object.values(A.players).forEach(M=>{if(!M||!M.uid||M.uid===V)return;const W=g.seats.find(z=>z.uid===M.uid);W?W.kind==="invited"?h.seatFriendJoined(g,{uid:M.uid,name:M.name,avatar:M.avatar,ready:!!M.ready}):W.kind==="joined"&&(W.ready=!!M.ready):h.seatFriendJoined(g,{uid:M.uid,name:M.name,avatar:M.avatar,ready:!!M.ready})}),A.status==="playing"&&!Mt){const M=h.resolveMatchRoster(g);activeJackarooTableSync=null,launchJackaroo(G,null,O,G>0?"pro":"standard",d,{seatRoster:M,tierLabel:E,roomId:H});return}Q()}};const Tt=x.close;x.close=()=>{activeJackarooTableSync=null,Tt()},$("#jktBackBtn",x).onclick=()=>{activeJackarooTableSync=null,typeof playSfx=="function"&&playSfx("tap"),openJackarooLobby({rival:I.rival})},$("#jktRulesBtn",x).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),openJackarooRulesModal(0)},$("#jktCopyCodeBtn",x).onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText&&navigator.clipboard.writeText(d).catch(()=>{}),typeof playSfx=="function"&&playSfx("tap"),typeof toast=="function"&&toast(`Copied Room Code ${d}`)},$("#jktSpkBtn",x).onclick=()=>{ot=!ot,typeof SFX<"u"&&typeof SFX.setMuted=="function"&&SFX.setMuted(ot);const m=$("#jktSpkBtn",x);m&&(m.classList.toggle("off",ot),m.textContent=ot?"\u{1F507}":"\u{1F50A}")},$("#jktMicBtn",x).onclick=()=>{ut=!ut;const m=$("#jktMicBtn",x);m&&(m.classList.toggle("live",ut),m.classList.toggle("off",!ut),m.textContent=ut?"\u{1F399}\uFE0F":"\u{1F507}"),typeof toast=="function"&&toast(ut?"Lobby Mic Live":"Lobby Mic Muted")},$("#jktInviteBtn",x).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),U(null)},$("#jktFillBotsBtn",x).onclick=()=>{const m=h.fillEmptySeatsWithBots(g);typeof playSfx=="function"&&playSfx("tap"),m>0&&(ht("waiting"),Q(),typeof toast=="function"&&toast(`Filled ${m} empty ${m===1?"seat":"seats"} with Bots (invited friends untouched)`))},$("#jktReadyBtn",x).onclick=()=>{const m=g.seats.find(A=>A.uid===V);m&&(h.toggleSeatReady(g,m.seat),typeof playSfx=="function"&&playSfx("tap"),ht("waiting"),Q())};const kt=$("#jktStartBtn",x);return kt&&(kt.onclick=()=>{const m=h.canStartLobbyMatch(g,{allowBotFillForEmpty:!0});if(!m.ok){m.reason==="pending_invites"?typeof toast=="function"&&toast(`Waiting for ${m.pendingInvites.join(", ")} to join! Cancel invite (\u2715) if you want an empty seat.`):m.reason==="not_ready"&&typeof toast=="function"&&toast(`All joined players must tap Ready first (${m.unreadyNames.join(", ")})`),typeof playSfx=="function"&&playSfx("duelWrong");return}if(G>0){if(typeof me<"u"&&me.coins<G){typeof toast=="function"&&toast(`Need ${G} coins to start this table`);return}typeof addReward=="function"&&addReward(-G,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),typeof playSfx=="function"&&playSfx("stakeLock")}else typeof playSfx=="function"&&playSfx("turnStart");const A=h.resolveMatchRoster(g);ht("playing"),activeJackarooTableSync=null,launchJackaroo(G,I.rival||null,O,G>0?"pro":"standard",d,{seatRoster:A,tierLabel:E,roomId:H})}),x}window.openJackarooTableLobby=openJackarooTableLobby;function launchJackaroo(D,h,I,O,G,E){const d=window.JackarooRules;if(!d){typeof toast=="function"&&toast("Jackaroo rules module failed to load.");return}const V=E||{},u=I==="1v1"?"1v1":"2v2",T=O||(Number(D||0)>0?"pro":"standard"),_=String(G||"JK"+Math.random().toString(36).slice(2,6)).trim().toUpperCase(),H=d.getBoardConfig(u),g=H.trackLen,Mt=H.homeLen,ot=JK_SEAT_PALETTES[u],ut=calcArenaStakePayout(D),Wt=t=>{const e=t.slice();for(let o=e.length-1;o>0;o--){const a=Math.floor(Math.random()*(o+1));[e[o],e[a]]=[e[a],e[o]]}return e};let ht=0;const x=()=>{const e=(typeof d.buildDeckForMode=="function"?d.buildDeckForMode(u):[]).map(o=>({...o,id:`jk_${o.rank}_${o.suit}_${ht++}`}));return Wt(e)};let U=x(),Q=[];const Tt=t=>{const e=[];for(let o=0;o<t;o++)U.length||(U=Q.length?Wt(Q):x(),Q=[]),U.length&&e.push(U.pop());return e},kt=typeof uid<"u"&&uid?String(uid):"local_me",m={uid:kt,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"\u{1F98A}"},A=h?.name||(u==="1v1"?T==="pro"?"Rivara Pro":"Rivara":"Linda"),M=u==="1v1"?[{uid:"jk_bot_2",name:A,avatar:"\u{1F31F}",gender:"\u2640"}]:[{uid:"jk_bot_1",name:"Linda",avatar:"\u{1F469}",gender:"\u2640"},{uid:"jk_bot_2",name:"Alison",avatar:"\u{1F9D1}\u200D\u{1F393}",gender:"\u2640"},{uid:"jk_bot_3",name:"Mery",avatar:"\u{1F451}",gender:"\u2640"}],W=window.PvpSyncRules?window.PvpSyncRules.resolveMultiSeatRoster(V,H.activeSeats,kt,m,M):null,z=!!(W&&W.isLiveOnline),zt=String(V.roomId||W&&W.roomId||"").trim(),st=!!V.spectate,Ot=V.spectateHost||h||null;!st&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"jackaroo",gameName:"Jackaroo Royal",roomCode:_,mode:u});const l=(W&&W.seats.length?W.seats:H.activeSeats.map((t,e)=>({seat:t,uid:t===0?kt:`jk_bot_${t}`,name:t===0?m.name:M[(e-1)%M.length]?.name||`Bot ${t}`,avatar:t===0?m.avatar:M[(e-1)%M.length]?.avatar||"\u{1F31F}",gender:t===0?"\u2642":"\u2640",kind:t===0?"host":"bot",isBot:t!==0,isRealHuman:t===0}))).map(t=>{const e=t.seat,o=st&&e===0&&Ot;return{seat:e,team:u==="1v1"?e===0?0:1:e%2,uid:o?Ot.uid||"host_0":t.uid,name:o?Ot.name||"Player":t.name,avatar:o?Ot.avatar||"av_b1":t.avatar,gender:t.gender||"\u2642",kind:st?"bot":t.kind,isBot:st?!0:!!t.isBot,isRealHuman:st?!1:!!t.isRealHuman,isInvitedFriend:!!(t.isRealHuman&&t.uid!==kt),startPos:H.startPositions[e],hand:Tt(4),color:ot[e],micOn:!!(t.isRealHuman&&t.uid!==kt)||!!t.isBot&&Math.random()<.35}}),tt=Math.max(0,l.findIndex(t=>t.uid===kt)),it=l[tt]?l[tt].seat:0,xe=l[tt]?l[tt].team:0,bt=()=>{if(st||P)return!1;const t=l[at];return t?W?W.canLocalActForSeat(t):!t.isBot&&at===tt:!1},pe=t=>!t||P?!1:st?!0:W?W.shouldRunBotForSeat(t):!!t.isBot;let $t=null;if(l[0]&&!l[0].hand.some(t=>d.getCardRole(t,u).canExitBase)){const t=U.findIndex(e=>d.getCardRole(e,u).canExitBase);if(t>=0){const e=U.splice(t,1)[0];U.push(l[0].hand[0]),l[0].hand[0]=e}}const B=[];l.forEach(t=>{for(let e=0;e<4;e++)B.push({id:`jm_${t.seat}_${e}`,owner:t.seat,idx:e,zone:"base",pos:-1,homeIdx:-1,stepsFromStart:0})});let at=0,P=!1,dt=!1,Bt=0,_t=null,q=null,nt=null,Zt=!1,Se=!1,Kt=null,Y=3,xt=null,R="Tap a glowing card to play",qt=null,we=null,Oe=0,Ce=0,_e=0,Ht=0,Et=0,yt=!1;const We=d.TURN_CONFIG&&d.TURN_CONFIG.TURN_SECONDS||15,Me=We*1e3,He=176;let Yt=0,te=!0,Te=0,io=[],jt=!1,Gt=null,ee=0;const S={live:!1,mode:"open",channel:"all",noiseGate:!0,speakerMuted:typeof SFX<"u"&&typeof SFX.isMuted=="function"?SFX.isMuted():!1,stream:null,pttHolding:!1};let ue="all",At=null;const Ft=()=>({mode:u,cfg:H,players:l,marbles:B}),mt=t=>l.find(e=>e.seat===t);function ro(){const t=[];t.push({x:148,y:418}),t.push({x:148,y:398}),t.push({x:148,y:378}),t.push({x:148,y:358}),t.push({x:148,y:338}),t.push({x:152,y:318});for(let e=0;e<11;e++){const a=(120+e*12)*Math.PI/180;t.push({x:Number((190+110*Math.cos(a)).toFixed(1)),y:Number((230+88*Math.sin(a)).toFixed(1))})}t.push({x:152,y:142}),t.push({x:148,y:122}),t.push({x:148,y:102}),t.push({x:148,y:82}),t.push({x:148,y:62}),t.push({x:148,y:42}),t.push({x:169,y:42}),t.push({x:190,y:42}),t.push({x:211,y:42}),t.push({x:232,y:42}),t.push({x:232,y:62}),t.push({x:232,y:82}),t.push({x:232,y:102}),t.push({x:232,y:122}),t.push({x:228,y:142});for(let e=0;e<11;e++){const a=(-60+e*12)*Math.PI/180;t.push({x:Number((190+110*Math.cos(a)).toFixed(1)),y:Number((230+88*Math.sin(a)).toFixed(1))})}return t.push({x:228,y:318}),t.push({x:232,y:338}),t.push({x:232,y:358}),t.push({x:232,y:378}),t.push({x:232,y:398}),t.push({x:232,y:418}),t.push({x:211,y:418}),t.push({x:190,y:418}),t.push({x:169,y:418}),t}function lo(){const t=[{x:172,y:362},{x:172,y:346.5},{x:172,y:331},{x:172,y:315.5},{x:172,y:300},{x:160,y:288},{x:148,y:276},{x:136,y:264},{x:124,y:252},{x:112,y:240},{x:100,y:228},{x:84.5,y:228},{x:69,y:228},{x:53.5,y:228},{x:38,y:228},{x:38,y:214},{x:38,y:200},{x:38,y:186}],e=[];for(let o=0;o<4;o++)for(const a of t){let n=a.x-200,s=a.y-200;for(let i=0;i<o;i++){const r=-s,p=n;n=r,s=p}e.push({x:Number((200+n).toFixed(1)),y:Number((200+s).toFixed(1))})}return e}const co=u==="1v1"?ro():lo(),Jt=t=>co[(t%g+g)%g],Ge=(t,e)=>u==="1v1"?t===0?{x:190,y:396-e*20}:{x:190,y:64+e*20}:t===0?{x:200,y:346.5-e*15.5}:t===1?{x:53.5+e*15.5,y:200}:t===2?{x:200,y:53.5+e*15.5}:{x:346.5-e*15.5,y:200},ze=u==="1v1"?{0:{x:84,y:366},2:{x:296,y:94}}:{0:{x:106,y:294},1:{x:106,y:106},2:{x:294,y:106},3:{x:294,y:294}},qe=(t,e)=>{const o=ze[t],a=u==="1v1"?14:12.2,n=[[0,-a],[a,0],[0,a],[-a,0]][e];return{x:o.x+n[0],y:o.y+n[1]}},oe=(t,e)=>e?e.zone==="home"?Ge(t,e.homeIdx):Jt(e.pos):{x:190,y:230},Pt=t=>t.zone==="base"?qe(t.owner,t.idx):t.zone==="home"?Ge(t.owner,t.homeIdx):Jt(t.pos),Vt=()=>{Bt&&(cancelAnimationFrame(Bt),Bt=0),dt=!1},fe=(t,e,o,a,n)=>{const s=$("#jkSvg",j),i=s?s.querySelector("#jkAnimFxLayer"):null;if(!i)return;const p=document.createElementNS("http://www.w3.org/2000/svg","circle");p.setAttribute("cx",t.toFixed(1)),p.setAttribute("cy",e.toFixed(1)),p.setAttribute("r","5"),p.setAttribute("fill","none"),p.setAttribute("stroke",o||"#fef08a"),p.setAttribute("stroke-width","2.4"),p.setAttribute("opacity","0.92"),i.appendChild(p);const f=performance.now(),k=n||380,c=a||16,b=y=>{const v=Math.min(1,(y-f)/k),L=5+(c-5)*(1-Math.pow(1-v,2));p.setAttribute("r",L.toFixed(1)),p.setAttribute("opacity",(.9*(1-v)).toFixed(2)),p.setAttribute("stroke-width",(2.4*(1-v*.55)).toFixed(2)),v<1&&p.parentNode?requestAnimationFrame(b):p.parentNode&&p.parentNode.removeChild(p)};requestAnimationFrame(b)},ae=(t,e,o)=>{const a=$("#jkSvg",j),n=a?a.querySelector(`[data-jkm="${t}"]`):null;if(!n||!e||e.length<2){typeof o=="function"&&o();return}Vt(),dt=!0,n.parentNode&&n.parentNode.appendChild(n);const s=B.find(b=>b.id===t),i=s&&ot[s.owner]?ot[s.owner].hi:"#fef08a",r=n.querySelector("[data-jksh]"),p=e.length-1;let f=0,k=performance.now();const c=b=>{if(P){Vt();return}const y=e[f],v=e[f+1],L=!!(v.isTeleport||v.isExit),w=v.isTeleport?480:v.isExit?420:p<=4?235:p<=8?195:165,N=Math.min(1,(b-k)/w),ft=N<.5?2*N*N:1-Math.pow(-2*N+2,2)/2,rt=y.x+(v.x-y.x)*ft,pt=Math.sin(N*Math.PI),wt=pt*(v.isTeleport?30:v.isExit?26:14.5),Z=y.y+(v.y-y.y)*ft-wt,Rt=1+pt*(L?.34:.22);if(n.setAttribute("transform",`translate(${rt.toFixed(1)},${Z.toFixed(1)}) scale(${Rt.toFixed(3)})`),r&&(r.setAttribute("cy",(2+wt*.65).toFixed(1)),r.setAttribute("opacity",(.36-pt*.16).toFixed(2))),N<1){Bt=requestAnimationFrame(c);return}n.setAttribute("transform",`translate(${v.x.toFixed(1)},${v.y.toFixed(1)})`),r&&(r.setAttribute("cy","2"),r.setAttribute("opacity","0.35")),fe(v.x,v.y,v.isTeleport?"#f59e0b":i,L?22:14,L?420:300),typeof playSfx=="function"&&playSfx("tap"),f++,f<p?(k=b,Bt=requestAnimationFrame(c)):(Bt=0,dt=!1,typeof o=="function"&&o())};Bt=requestAnimationFrame(c)},po=(t,e,o,a,n)=>{const s=$("#jkSvg",j),i=s?s.querySelector(`[data-jkm="${t}"]`):null,r=s?s.querySelector(`[data-jkm="${o}"]`):null;if(!i||!r){typeof n=="function"&&n();return}Vt(),dt=!0,i.parentNode&&(i.parentNode.appendChild(i),r.parentNode.appendChild(r));const p=B.find(It=>It.id===t),f=B.find(It=>It.id===o),k=p&&ot[p.owner]?ot[p.owner].hi:"#fef08a",c=f&&ot[f.owner]?ot[f.owner].hi:"#60a5fa",b=760,y=performance.now(),v=a.x-e.x,L=a.y-e.y,w=Math.hypot(v,L)||1,N=-L/w,ft=v/w,rt=Math.min(46,Math.max(24,w*.28)),pt=s?s.querySelector("#jkAnimFxLayer"):null,wt="http://www.w3.org/2000/svg";let Z=null;if(pt){Z=document.createElementNS(wt,"g");const It=(e.x+a.x)/2+N*rt*1.35,gt=(e.y+a.y)/2+ft*rt*1.35-12,Qt=(e.x+a.x)/2-N*rt*1.35,Ct=(e.y+a.y)/2-ft*rt*1.35-12,Xt=(ge,ce)=>{const ct=document.createElementNS(wt,"path");return ct.setAttribute("d",ge),ct.setAttribute("fill","none"),ct.setAttribute("stroke",ce),ct.setAttribute("stroke-width","3.2"),ct.setAttribute("stroke-linecap","round"),ct.setAttribute("stroke-dasharray","6 5"),ct.setAttribute("opacity","0.85"),ct};Z.appendChild(Xt(`M${e.x.toFixed(1)} ${e.y.toFixed(1)} Q${It.toFixed(1)} ${gt.toFixed(1)} ${a.x.toFixed(1)} ${a.y.toFixed(1)}`,k)),Z.appendChild(Xt(`M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${Qt.toFixed(1)} ${Ct.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`,c)),pt.appendChild(Z)}fe(e.x,e.y,k,22,460),fe(a.x,a.y,c,22,460),typeof playSfx=="function"&&playSfx("turnStart");const Rt=It=>{if(P){Z&&Z.parentNode&&Z.parentNode.removeChild(Z),Vt();return}const gt=Math.min(1,(It-y)/b),Qt=gt<.5?4*gt*gt*gt:1-Math.pow(-2*gt+2,3)/2,Ct=Math.sin(gt*Math.PI),Xt=e.x+v*Qt+N*rt*Ct,ge=e.y+L*Qt+ft*rt*Ct-Ct*18,ce=a.x-v*Qt-N*rt*Ct,ct=a.y-L*Qt-ft*rt*Ct-Ct*18,Ne=1+Ct*.34;i.setAttribute("transform",`translate(${Xt.toFixed(1)},${ge.toFixed(1)}) scale(${Ne.toFixed(3)})`),r.setAttribute("transform",`translate(${ce.toFixed(1)},${ct.toFixed(1)}) scale(${Ne.toFixed(3)})`),Z&&Z.setAttribute("opacity",(.9*Math.sin(Math.min(1,gt*1.15)*Math.PI)).toFixed(2)),gt<1?Bt=requestAnimationFrame(Rt):(Z&&Z.parentNode&&Z.parentNode.removeChild(Z),i.setAttribute("transform",`translate(${a.x.toFixed(1)},${a.y.toFixed(1)})`),r.setAttribute("transform",`translate(${e.x.toFixed(1)},${e.y.toFixed(1)})`),fe(a.x,a.y,"#fef08a",24,420),fe(e.x,e.y,"#fef08a",24,420),Bt=0,dt=!1,typeof n=="function"&&n())};Bt=requestAnimationFrame(Rt)},Dt=t=>{we=t,clearTimeout(Oe),Oe=setTimeout(()=>{we=null;const e=$("#jkComboPop",j);e&&e.remove()},1250)},ne=(t,e)=>{if(!t||t.zone!=="track"||d.isSafeStartMarble(t,l)||e!=null&&t.owner===e)return!1;const o=Jt(t.pos);return qt={x:o.x,y:o.y,color:ot[t.owner].hex},t.zone="base",t.pos=-1,t.homeIdx=-1,t.stepsFromStart=0,typeof playSfx=="function"&&playSfx("duelCorrect"),!0},uo=(t,e)=>{const o=B.find(a=>a.zone==="track"&&a.pos===e&&a.owner!==t&&!d.isSafeStartMarble(a,l));return o&&ne(o,t)?o:null},Be=t=>{if(!t||t.hand.length>=5)return!1;const e=Tt(1);return e.length?(t.hand.push(e[0]),!0):!1},fo=()=>{for(const t of[0,1]){const e=l.filter(a=>a.team===t).map(a=>a.seat),o=B.filter(a=>e.includes(a.owner));if(o.length&&o.every(a=>a.zone==="home"))return t}return null},Ve=()=>{l.every(t=>t.hand.length===0)&&(l.forEach(t=>{t.hand=Tt(4)}),R="\u{1F0CF} New 4-card round dealt!")},Nt=(t,e)=>{const o=t.hand.findIndex(a=>a.id===e);o>=0&&Q.push(t.hand.splice(o,1)[0])},ko=t=>{const e=l.filter(o=>o.team===t).map(o=>o.seat);return B.filter(o=>e.includes(o.owner)&&o.zone==="home").length},mo=u==="1v1"?4:8,Qe=t=>{const e=t.rank,o=t.red;return e==="A"||e==="2"?`
        <div class="jkc-pic">
          <svg viewBox="0 0 38 30" width="34" height="27" aria-hidden="true">
            <path d="M13 3 L25 3 L19 13 Z" fill="currentColor"/>
            <circle cx="19" cy="19" r="4.8" fill="currentColor"/>
            <line x1="5" y1="26" x2="33" y2="26" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <span class="jkc-subnum">${e==="A"?"1":"2"}</span>
        </div>
      `:e==="K"?`
        <div class="jkc-pic">
          <svg viewBox="0 0 38 30" width="34" height="26" aria-hidden="true">
            <path d="M13 3 L25 3 L19 13 Z" fill="currentColor"/>
            <circle cx="19" cy="19" r="4.8" fill="currentColor"/>
            <line x1="5" y1="26" x2="33" y2="26" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <span class="jkc-subnum">13\u25B8\u2297</span>
        </div>
      `:e==="7"?'<div class="jkc-num">7</div><div class="jkc-subnum">\u25CF+\u25CF=</div>':e==="5"?`
        <div class="jkc-five-wrap">
          <span class="jkc-num">5</span>
          <span class="jkc-dots4-v" aria-hidden="true">
            <i style="background:#2563eb"></i><i style="background:#ef4444"></i>
            <i style="background:#f59e0b"></i><i style="background:#22c55e"></i>
          </span>
        </div>
      `:e==="4"?'<div class="jkc-num">4</div><div class="jkc-subnum">\u21A9 \u22124</div>':e==="10"?'<div class="jkc-num">10</div><div class="jkc-subnum">10 / \u25B8\u25AD</div>':e==="J"?o?'<div class="jkc-num">11</div>':'<div class="jkc-swap">\u21C4</div><div class="jkc-subnum">SWAP</div>':e==="Q"?o?`
          <svg viewBox="0 0 42 32" width="38" height="28" aria-hidden="true">
            <polygon points="4,8 16,16 4,24" fill="currentColor"/>
            <path d="M19 7 L36 4 L36 16 L19 19 Z" fill="currentColor"/>
            <path d="M19 22 L36 19 L36 28 L19 29 Z" fill="currentColor" opacity=".88"/>
          </svg>
        `:'<div class="jkc-num">12</div>':`<div class="jkc-num">${e}</div>`},j=typeof openFullScreenGameView=="function"?openFullScreenGameView({gameId:"jackaroo",title:"Jackaroo Room",subMeta:`ID ${_}`,statusText:"Your Turn",statusTone:"turn",themeClass:"gfs-theme-jackaroo",html:`
          <div class="jk-royal-stage ${u==="2v2"?"mode-2v2":"mode-1v1"}" id="jkShell" data-testid="jackaroo-stage" data-mode="${u}">
            ${u==="2v2"?`
              <div class="jk-room-top">
                <div class="jk-room-tl">
                  <button type="button" class="jk-ghost-icon" id="jkExitBtn" aria-label="Leave Jackaroo Room">\u2039</button>
                  <div class="jk-room-idwrap">
                    <b>Jackaroo Room</b>
                    <small>Game \xB7 ID ${esc(_)}</small>
                  </div>
                </div>
                <div class="jk-room-tr">
                  <button type="button" class="jk-mini-pill" id="jkRulesBtn" aria-label="Open Jackaroo Rules" title="Rules">\u{1F4D6}</button>
                  <button type="button" class="jk-invite-pill" id="jkInviteBtn" aria-label="Invite Friends">+ Invite</button>
                  <span class="jk-viewer-pill" aria-label="Room audience">\u{1F441} <b id="jkViewers">14</b></span>
                  <button type="button" class="jk-ghost-icon sm" id="jkMenuBtn" aria-label="Room Menu">\u2022\u2022\u2022</button>
                </div>
              </div>
              <div class="jk-seat-strip" id="jkSeatStrip">
                ${l.map(t=>`<span class="jk-mini-seat" style="--sc:${t.color.hex}" title="${esc(t.name)}">${jkAvatarHtml(t.avatar)}</span>`).join("")}
                <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
                <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
                <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
                <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
              </div>
            `:`
              <div class="jk-top-strip">
                <div class="jk-top-left">
                  <button type="button" class="jk-round-menu" id="jkMenuBtn" aria-label="Game Menu" title="Menu">\u2630</button>
                  <span class="jk-viewer-pill" aria-label="Spectators">\u{1F441} <b id="jkViewers">0</b></span>
                </div>
                <div class="jk-top-right">
                  <button type="button" class="jk-chip-btn" id="jkRulesBtn" aria-label="Open Jackaroo Rules">\u{1F4D6} Rules</button>
                  <button type="button" class="jk-invite-pill" id="jkInviteBtn" aria-label="Invite Friends">+ Invite</button>
                  <button type="button" class="jk-round-menu sm" id="jkExitBtn" aria-label="Exit Game" title="Exit">\u2715</button>
                </div>
              </div>
            `}

            ${D>0?`<div class="arena-pot-ribbon jk-pot-bar">Pot ${fmtNum(ut.grossPot)} \u{1FA99} \xB7 Win +${fmtNum(ut.winnerPayout)} \u{1FA99} (${ut.feePercent}% fee)</div>`:""}

            <div class="jk-arena-wrap" id="jkBoardWrap">
              <div class="jk-corners-layer" id="jkCornersLayer"></div>
              <svg class="jk-board-svg ${u==="1v1"?"is-1v1":"is-2v2"}" id="jkSvg" viewBox="${u==="1v1"?"0 0 380 460":"0 0 400 400"}" aria-label="Jackaroo Royal Board"></svg>
              <div id="jkPopLayer" class="jk-pop-layer"></div>
            </div>

            <div class="jk-action-bar" id="jkActionBar"></div>
            <div class="jk-hand-tray" id="jkHandTray"></div>

            ${u==="2v2"?'<div class="jk-sys-notice">\u{1F514} <b>System:</b> Welcome to Jackaroo Voice Room.</div>':""}

            <div id="jkPopoverHost" class="jk-popover-host"></div>

            <div class="jk-voice-dock" id="jkVoiceDock">
              <button type="button" class="jk-dock-btn ${S.speakerMuted?"off":""}" id="jkSpkBtn" aria-label="Toggle Speaker Audio" title="Speaker On/Off">
                ${S.speakerMuted?"\u{1F507}":"\u{1F50A}"}
              </button>
              <button type="button" class="jk-dock-btn jk-mic-btn ${S.live?"live":"off"}" id="jkMicBtn" aria-pressed="${S.live?"true":"false"}" aria-label="Toggle Microphone" title="Toggle Mic">
                ${S.live?"\u{1F399}\uFE0F":"\u{1F507}"}
              </button>
              <button type="button" class="jk-dock-btn jk-mic-opt-btn" id="jkMicOptBtn" aria-label="Microphone Options" title="Mic Options">\u2699\uFE0F</button>
              <div class="jk-chat-pill">
                <button type="button" class="jk-ch-toggle" id="jkChBtn" title="Switch All / Team chat">All</button>
                <input type="text" id="jkChatInput" placeholder="Please enter.." maxlength="90" autocomplete="off" aria-label="Table chat message">
              </div>
              <button type="button" class="jk-dock-btn" id="jkEmojiBtn" aria-label="Send Emoji Reaction" title="Emotes">\u{1F60A}</button>
              <button type="button" class="jk-dock-btn" id="jkQvBtn" aria-label="Open Quick Voice Callouts" title="Quick Voice">\u{1F4AC}</button>
            </div>

            <div id="jkOverlayHost"></div>
          </div>
        `}):modal(`Jackaroo Royal \xB7 ${u}`,'<div id="jkShell"></div>',"jk-modal"),Xe=()=>{if(S.stream){try{S.stream.getTracks().forEach(t=>t.stop())}catch{}S.stream=null}},se=(t,e)=>{const o=$("#jkPopLayer",j);if(!o)return;const a=mt(t),n=document.createElement("div"),s=u==="1v1"?t===0?"bl":"tr":t===0?"bl":t===1?"tl":t===2?"tr":"br";n.className=`jk-av-bubble ${s}`,n.innerHTML=`<b>${esc(a?.name?.slice(0,10)||"Player")}:</b> ${esc(e)}`,o.appendChild(n),setTimeout(()=>n.classList.add("out"),2200),setTimeout(()=>n.remove(),2650)},ke=async t=>{if(S.live=!!t,l[0].micOn=S.live,S.live){try{navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&(S.stream=await navigator.mediaDevices.getUserMedia({audio:{noiseSuppression:S.noiseGate,echoCancellation:!0}}))}catch{}typeof toast=="function"&&toast(`Mic Live (${S.mode==="ptt"?"Push-to-Talk":"Open"} \xB7 ${S.channel==="team"?"Team":"All"})`)}else Xe(),typeof toast=="function"&&toast("Mic Muted");typeof playSfx=="function"&&playSfx("tap"),Ae(),eo()},Ae=()=>{const t=$("#jkSpkBtn",j);t&&(t.classList.toggle("off",S.speakerMuted),t.textContent=S.speakerMuted?"\u{1F507}":"\u{1F50A}");const e=$("#jkMicBtn",j);e&&(e.classList.toggle("live",S.live),e.classList.toggle("off",!S.live),e.setAttribute("aria-pressed",S.live?"true":"false"),e.textContent=S.live?"\u{1F399}\uFE0F":"\u{1F507}",e.title=S.mode==="ptt"?"Hold to Talk (PTT)":"Toggle Live Mic");const o=$("#jkChBtn",j);o&&(o.textContent=ue==="team"?"Team":"All",o.classList.toggle("team",ue==="team"))},be=()=>{At=null;const t=$("#jkPopoverHost",j);t&&(t.innerHTML="")},ie=()=>{const t=$("#jkPopoverHost",j);if(!t)return;if(At==="mic"){be();return}At="mic";const e=typeof QuickVoice<"u"?QuickVoice.getTone():"female";t.innerHTML=`
      <div class="jk-pop-card" role="dialog" aria-label="Microphone Options">
        <div class="jk-pop-head">
          <b>\u{1F399}\uFE0F Mic &amp; Voice Options</b>
          <button type="button" class="jk-pop-x" id="jkPopClose" aria-label="Close mic options">\u2715</button>
        </div>
        <div class="jk-opt-row">
          <span>Mic Status</span>
          <button type="button" class="btn sm ${S.live?"ok":"ghost"}" id="jkOptMicToggle">${S.live?"Live On":"Muted"}</button>
        </div>
        <div class="jk-opt-row">
          <span>Mic Mode</span>
          <div class="jk-seg">
            <button type="button" class="${S.mode==="open"?"on":""}" data-micmode="open">Open Mic</button>
            <button type="button" class="${S.mode==="ptt"?"on":""}" data-micmode="ptt">Push-to-Talk</button>
          </div>
        </div>
        <div class="jk-opt-row">
          <span>Voice Channel</span>
          <div class="jk-seg">
            <button type="button" class="${S.channel==="all"?"on":""}" data-micch="all">All Table</button>
            <button type="button" class="${S.channel==="team"?"on":""}" data-micch="team">Team Only</button>
          </div>
        </div>
        <div class="jk-opt-row">
          <span>Noise Gate</span>
          <button type="button" class="btn sm ${S.noiseGate?"ok":"ghost"}" id="jkOptNoise">${S.noiseGate?"On":"Off"}</button>
        </div>
        <div class="jk-opt-row">
          <span>AI Voice Tone</span>
          <button type="button" class="btn sm gold" id="jkOptTone">${e==="male"?"\u2642 Male":"\u2640 Female"}</button>
        </div>
      </div>
    `,$("#jkPopClose",t).onclick=be,$("#jkOptMicToggle",t).onclick=()=>{ke(!S.live),ie(),At="mic"},t.querySelectorAll("[data-micmode]").forEach(o=>{o.onclick=()=>{S.mode=o.dataset.micmode,S.mode==="ptt"&&S.live&&ke(!1),At=null,ie(),typeof toast=="function"&&toast(S.mode==="ptt"?"Push-to-Talk enabled (hold Mic button)":"Open Mic mode selected")}}),t.querySelectorAll("[data-micch]").forEach(o=>{o.onclick=()=>{S.channel=o.dataset.micch,At=null,ie(),typeof toast=="function"&&toast(`Voice channel: ${S.channel==="team"?"Team Only":"All Players"}`)}}),$("#jkOptNoise",t).onclick=()=>{S.noiseGate=!S.noiseGate,At=null,ie()},$("#jkOptTone",t).onclick=()=>{typeof QuickVoice<"u"&&QuickVoice.toggleTone(),At=null,ie()}},bo=()=>{const t=$("#jkPopoverHost",j);if(!t)return;if(At==="emoji"){be();return}At="emoji";const e=["\u{1F525}","\u{1F602}","\u{1F44F}","\u{1F60E}","\u{1F631}","\u2764\uFE0F","\u{1F451}","\u26A1"];t.innerHTML=`
      <div class="jk-pop-card jk-emoji-card" role="dialog" aria-label="Emoji reactions">
        <div class="jk-emoji-grid">
          ${e.map(o=>`<button type="button" class="jk-em-btn" data-jkem="${o}">${o}</button>`).join("")}
        </div>
      </div>
    `,t.querySelectorAll("[data-jkem]").forEach(o=>{o.onclick=()=>{const a=o.dataset.jkem;be(),se(0,a),typeof playSfx=="function"&&playSfx("reactionPop")}})},ye=()=>{openJackarooInviteModal({mode:u,roomCode:_,stake:D,onSwitchMode:t=>{j.close(),launchJackaroo(D,h,t,T,_)},onInviteFriend:t=>{const e=l.find(o=>o.isBot&&!o.isInvitedFriend)||l.find(o=>o.isBot);e&&(e.name=t.name,e.avatar=t.avatar||"\u{1F3AE}",e.isInvitedFriend=!0,e.micOn=!0,io.push(t),R=`\u{1F91D} ${t.name} joined your Jackaroo table!`,se(e.seat,"Ready to play! \u{1F525}"),lt())}})},yo=()=>{const t=$("#jkOverlayHost",j);if(!t)return;if(!te){t.innerHTML="";return}const e=l[0],o=l[1];t.innerHTML=`
      <div class="jk-vs-overlay" id="jkVsOverlay" role="status" aria-label="Match Starting">
        <div class="jk-vs-banner">
          <div class="jk-vs-ribbon left"><span>${e.color.badge}</span></div>
          <div class="jk-vs-emblem">VS</div>
          <div class="jk-vs-ribbon right"><span>${o.color.badge}</span></div>
        </div>
        <div class="jk-vs-cols">
          <div class="jk-vs-col blue">
            <div class="jk-4balls">
              <i style="--b:#ef4444"></i><i style="--b:#38bdf8"></i>
              <i style="--b:#f59e0b"></i><i style="--b:#22c55e"></i>
            </div>
            <div class="jk-rank-c">${e.color.badge}</div>
            <div class="jk-vs-av">${jkAvatarHtml(e.avatar)}</div>
            <b>${esc(e.name)}</b>
          </div>
          <div class="jk-vs-col gold">
            <div class="jk-4balls">
              <i style="--b:#ef4444"></i><i style="--b:#38bdf8"></i>
              <i style="--b:#f59e0b"></i><i style="--b:#22c55e"></i>
            </div>
            <div class="jk-rank-c">${o.color.badge}</div>
            <div class="jk-vs-av">${jkAvatarHtml(o.avatar)}</div>
            <b>${esc(o.name)}</b>
          </div>
        </div>
        <small class="jk-vs-tap">Tap anywhere to start</small>
      </div>
    `;const a=$("#jkVsOverlay",t),n=()=>{te&&(te=!1,clearTimeout(Te),t.innerHTML="",P||Ie())};a&&(a.onclick=n),clearTimeout(Te),Te=setTimeout(n,1150)},vo=(t,e)=>{const o=$("#jkOverlayHost",j);if(!o)return;const a=t===0,n=l[0],s=l.find(r=>r.team===1)||l[1];let i=14;o.innerHTML=`
      <div class="jk-go-overlay" id="jkGoOverlay" role="dialog" aria-label="Game Over">
        <div class="jk-go-crest">
          <svg viewBox="0 0 320 76" class="jk-wings-svg" aria-hidden="true">
            <defs>
              <linearGradient id="jkWingG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fef08a"/>
                <stop offset="50%" stop-color="#f59e0b"/>
                <stop offset="100%" stop-color="#92400e"/>
              </linearGradient>
            </defs>
            <path d="M12 18 L86 30 L74 44 L24 44 Z M26 42 L84 44 L76 58 L38 56 Z" fill="url(#jkWingG)" stroke="#fef9c3" stroke-width="1"/>
            <path d="M308 18 L234 30 L246 44 L296 44 Z M294 42 L236 44 L244 58 L282 56 Z" fill="url(#jkWingG)" stroke="#fef9c3" stroke-width="1"/>
            <rect x="82" y="20" width="156" height="38" rx="14" fill="#6b4a1e" stroke="url(#jkWingG)" stroke-width="3.5"/>
            <polygon points="160,6 168,18 160,26 152,18" fill="#10b981" stroke="#fef08a" stroke-width="1.5"/>
          </svg>
          <span class="jk-go-title">GAME OVER</span>
        </div>

        <div class="jk-go-cols">
          <div class="jk-go-col ${a?"win":"lose"}">
            ${a?'<div class="jk-win-tag">WIN</div>':'<div class="jk-win-tag spacer">&nbsp;</div>'}
            <div class="jk-4balls">
              <i style="--b:#ef4444"></i><i style="--b:#38bdf8"></i>
              <i style="--b:#f59e0b"></i><i style="--b:#22c55e"></i>
            </div>
            <div class="jk-rank-c">C</div>
            <div class="jk-vs-av">${jkAvatarHtml(n.avatar)}</div>
            <b>${esc(n.name.slice(0,12))}</b>
            <span class="jk-pts-pill ${a?"plus":"minus"}">${a?"+18":"-18"}</span>
          </div>

          <div class="jk-go-col ${a?"lose":"win"}">
            ${a?'<div class="jk-win-tag spacer">&nbsp;</div>':'<div class="jk-win-tag">WIN</div>'}
            <div class="jk-4balls">
              <i style="--b:#ef4444"></i><i style="--b:#38bdf8"></i>
              <i style="--b:#f59e0b"></i><i style="--b:#22c55e"></i>
            </div>
            <div class="jk-rank-c">C</div>
            <div class="jk-vs-av">${jkAvatarHtml(s.avatar)}</div>
            <b>${esc(s.name.slice(0,12))}</b>
            <span class="jk-pts-pill ${a?"minus":"plus"}">${a?"-18":"+18"}</span>
            <button type="button" class="jk-add-f-btn" id="jkGoAddFriend" aria-label="Invite or add friend" title="Invite Friend">\u{1F464}+</button>
          </div>
        </div>

        <div class="jk-go-reward">${esc(e.headline)} \xB7 ${esc(e.detail)}</div>

        <div class="jk-go-actions">
          <button type="button" class="jk-go-exit-btn" id="jkGoExit" aria-label="Exit to Lobby">\u{1F6AA}</button>
          <button type="button" class="jk-go-again-btn" id="jkGoAgain">Play Again (<span id="jkGoSec">${i}</span>s)</button>
        </div>
      </div>
    `,$("#jkGoExit",o).onclick=()=>{clearInterval(Yt),j.close()},$("#jkGoAgain",o).onclick=()=>{clearInterval(Yt),j.close(),launchJackaroo(D,h,u,T,_)},$("#jkGoAddFriend",o).onclick=()=>ye(),clearInterval(Yt),Yt=setInterval(()=>{i--;const r=$("#jkGoSec",o);r&&(r.textContent=String(Math.max(0,i))),i<=0&&clearInterval(Yt)},1e3)},Fe=t=>({turnIdx:at,lastActionText:R,winnerTeam:t!==void 0?t:null,deck:U.map(e=>({id:e.id,rank:e.rank,suit:e.suit})),discard:Q.map(e=>({id:e.id,rank:e.rank,suit:e.suit})),handsBySeat:l.reduce((e,o)=>(e[o.seat]=o.hand.map(a=>({id:a.id,rank:a.rank,suit:a.suit})),e),{}),marbles:B.map(e=>({id:e.id,owner:e.owner,idx:e.idx,zone:e.zone,pos:e.pos,homeIdx:e.homeIdx,stepsFromStart:e.stepsFromStart}))}),ho=t=>{!t||typeof t!="object"||(Array.isArray(t.deck)&&(U.length=0,t.deck.forEach(e=>U.push({id:e.id,rank:e.rank,suit:e.suit}))),Array.isArray(t.discard)&&(Q.length=0,t.discard.forEach(e=>Q.push({id:e.id,rank:e.rank,suit:e.suit}))),t.handsBySeat&&typeof t.handsBySeat=="object"&&l.forEach(e=>{const o=t.handsBySeat[e.seat];Array.isArray(o)&&(e.hand=o.map(a=>({id:a.id,rank:a.rank,suit:a.suit})))}),Array.isArray(t.marbles)&&t.marbles.forEach(e=>{const o=B.find(a=>a.id===e.id);o&&(o.zone=e.zone,o.pos=e.pos,o.homeIdx=e.homeIdx,o.stepsFromStart=e.stepsFromStart)}),t.turnIdx!==void 0&&(at=Math.max(0,Math.min(l.length-1,Number(t.turnIdx)))),t.lastActionText&&(R=String(t.lastActionText)))},Ze=(t,e)=>{P=!0,Vt(),vt(),clearTimeout(ee),Gt=null,z&&$t&&!e&&$t.pushState(Fe(t));const o=t===xe?"win":"lose";typeof me<"u"&&me&&(me.stats=me.stats||{},me.stats.jk_matches=Number(me.stats.jk_matches||0)+1,o==="win"&&(me.stats.jk_wins=Number(me.stats.jk_wins||0)+1),typeof saveMe=="function"&&saveMe());const a=settleArenaMatchOutcome(o,D,55,38,14);o==="win"&&typeof spawnArenaSparks=="function"&&spawnArenaSparks(j,"#fde047",18),lt(),vo(t,a)},St=()=>{_t=null,q=null,nt=null,Zt=!1,Se=!1,Kt=null,xt=null},vt=()=>{clearInterval(_e),_e=0,clearTimeout(Ht),Ht=0,clearTimeout(Ce),Ce=0,clearTimeout(ee),ee=0},Je=()=>{if(P)return;const t=Math.max(0,Et-Date.now()),e=Math.ceil(t/1e3),o=Math.max(0,Math.min(1,t/Me)),a=j.querySelector(".jk-corner-player.active .jk-turn-ring-fg"),n=j.querySelector(".jk-corner-player.active .jk-turn-pill");a&&(a.style.strokeDashoffset=String((He*(1-o)).toFixed(1)),a.classList.toggle("warn",e<=7&&e>4),a.classList.toggle("danger",e<=4)),n&&(n.textContent=`${e}s`,n.classList.toggle("warn",e<=7&&e>4),n.classList.toggle("danger",e<=4))},Re=()=>{if(P||dt||at!==0)return;if(Gt){const a=Gt,n=mt(a.targetSeat),s=n&&n.hand.length?Math.floor(Math.random()*n.hand.length):0;a.resolvePick(s);return}vt();const t=l[0];if(!t||!t.hand.length){et(!1);return}const e=Ft(),o=d.pickNoobAction(0,e);if(!o){et(!1);return}if(o.type==="exit_base"){const a=B.find(n=>n.id===o.marbleId);if(a){Le(t,a,o.card,n=>et(n));return}}else if(o.type==="move"){const a=B.find(n=>n.id===o.marbleId);if(a){re(t,a,o.dest,o.card,`\u{1F916} Auto-Bot moved ${o.steps>0?"+"+o.steps:o.steps} (${o.card.rank}${o.card.suit})`,n=>et(n));return}}else if(o.type==="discard_enemy"){he(t,o.targetSeat,o.card,a=>et(a));return}else if(o.type==="swap"){const a=B.find(s=>s.id===o.myMarbleId),n=B.find(s=>s.id===o.oppMarbleId);if(a&&n){ve(t,a,n,o.card,()=>et(!1));return}}else if(o.type==="split7"&&o.split){const a=o.split,n=B.find(i=>i.id===a.marbleAId),s=B.find(i=>i.id===a.marbleBId);if(n&&s){const i=n.zone,r=s.zone,p=[Pt(n),...(a.dA.path||[]).map(f=>{const k=oe(n.owner,f);return{x:k.x,y:k.y,isTeleport:!!f.isTeleport}})];St(),Nt(t,o.card.id),jt=!0,R=`\u{1F916} Auto-Bot splitting 7 (+${a.stepA} & +${a.stepB})\u2026`,lt(),ae(n.id,p,()=>{if(P)return;let f=0;(a.dA.passedCaptures||[]).forEach(c=>{ne(B.find(b=>b.id===c))&&f++}),n.zone=a.dA.zone,n.pos=a.dA.pos,n.homeIdx=a.dA.homeIdx,n.stepsFromStart=a.dA.stepsFromStart,De();const k=[Pt(s),...(a.dB.path||[]).map(c=>{const b=oe(s.owner,c);return{x:b.x,y:b.y,isTeleport:!!c.isTeleport}})];ae(s.id,k,()=>{if(P)return;(a.dB.passedCaptures||[]).forEach(y=>{ne(B.find(v=>v.id===y))&&f++}),s.zone=a.dB.zone,s.pos=a.dB.pos,s.homeIdx=a.dB.homeIdx,s.stepsFromStart=a.dB.stepsFromStart;const c=i!=="home"&&a.dA.zone==="home"||r!=="home"&&a.dB.zone==="home",b=d.shouldGrantExtraTurn({capturedCount:f,enteredHome:c,discardedEnemy:!1});d.shouldGrantComboDraw({capturedCount:f,enteredHome:c})&&Be(t),b&&Dt(c?"WIN BOX \xB7 +1 TURN!":"CAPTURE \xB7 +1 TURN!"),et(b)})});return}}St(),Nt(t,o.card.id),jt=!0,R=`\u{1F916} Auto-Bot discarded ${o.card.rank}${o.card.suit}`,et(!1)},Ke=()=>{if(!yt||P)return;yt=!1;const t=$("#jkAfkBanner",j);t&&t.remove();const e=j.querySelector(".jk-afk-dot");if(e&&e.remove(),typeof toast=="function"&&toast("\u{1F44B} Manual control resumed!"),!z&&bt()&&!dt&&!te){clearTimeout(Ht);const o=Math.max(1200,Et-Date.now());Ht=setTimeout(()=>{P||dt||!bt()||z||(yt=!0,typeof toast=="function"&&toast("\u23F1\uFE0F 15s time up! Auto-Play Bot took over \u2014 tap screen to resume"),Re())},o)}},Ie=()=>{if(vt(),P||te)return;const t=l[at];if(t){if(Et=Date.now()+Me,Je(),_e=setInterval(Je,100),pe(t))$o();else if(bt()){if(z)return;if(yt){const e=d.getTurnActionDelayMs(!1,!0);Ht=setTimeout(()=>{P||dt||!bt()||!yt||z||Re()},e)}else Ht=setTimeout(()=>{P||dt||!bt()||z||(yt=!0,typeof toast=="function"&&toast("\u23F1\uFE0F 15s time up! Auto-Play Bot took over \u2014 tap screen to resume"),Re())},Me)}}},et=(t=!1,e=!1)=>{vt(),St();const o=fo();if(o!==null){Ze(o,e);return}if(t&&l[at]){const a=l[at];if(Ve(),a.hand.length===0){const n=Tt(1);n.length&&a.hand.push(n[0])}if(a.hand.length>0){if(bt()){const n=Ft(),s=l[tt].hand.some(p=>d.isCardPlayable(p,it,n)),i=d.getControlSeat(it,n),r=i!==it?` (Helping ${mt(i)?.name||"Partner"})`:"";R=yt&&!z?"\u26A1 Bonus Turn! \u{1F916} Auto-Play ON (3s) \u2014 tap screen to resume":s?`\u26A1 Bonus Turn! Play another glowing card${r}!`:"\u26A1 Bonus Turn! No playable card \u2014 tap any card to discard"}else R=`\u26A1 ${a.color.emoji} ${a.name} earned a Bonus Turn\u2026`;z&&$t&&!e&&$t.pushState(Fe(null)),lt(),P||Ie();return}}if(Ve(),at=typeof d.getNextTurnIndex=="function"?d.getNextTurnIndex(at,l,!1):(at+1)%l.length,!P&&bt()){const a=Ft(),n=l[tt].hand.some(r=>d.isCardPlayable(r,it,a)),s=d.getControlSeat(it,a),i=s!==it?` \xB7 Playing for ${mt(s)?.name||"Partner"}!`:"";yt&&!z?R="\u{1F916} Auto-Play ON (3s) \u2014 tap screen to take control":!n&&l[tt].hand.length>0?R="No playable card \u2014 tap any card to discard":R=`Tap a glowing card to play${i}`}else!P&&l[at]&&(R=z&&!l[at].isBot?`${l[at].color.emoji} Waiting for ${l[at].name}'s move\u2026`:`${l[at].color.emoji} ${l[at].name} is thinking\u2026`);z&&$t&&!e&&$t.pushState(Fe(null)),lt(),P||Ie()},Le=(t,e,o,a)=>{vt();const n=mt(e.owner)||t,s=Pt(e),i=Jt(n.startPos);St(),Nt(t,o.id),jt=!0,R=`${t.color.emoji} ${t.seat===0?"Opening":t.name+" opening"} stone with ${o.rank}${o.suit}\u2026`,lt(),ae(e.id,[s,{x:i.x,y:i.y,isExit:!0}],()=>{if(P)return;const r=uo(n.seat,n.startPos);e.zone="track",e.pos=n.startPos,e.homeIdx=-1,e.stepsFromStart=0;const p=r?1:0,f=d.shouldGrantExtraTurn({capturedCount:p,enteredHome:!1,discardedEnemy:!1}),k=d.shouldGrantComboDraw({capturedCount:p,enteredHome:!1})&&Be(t);r&&Dt("CAPTURE \xB7 +1 TURN!"),R=`${t.color.emoji} ${t.seat===0?"Stone entered start square":t.name+" opened a stone"} (${o.rank}${o.suit})${k?" \xB7 +1 Card & Bonus Turn!":""}`,typeof playSfx=="function"&&playSfx(r?"capture":"cardPlay"),typeof a=="function"&&a(f)})},re=(t,e,o,a,n,s)=>{vt();const i=e.zone,r=Pt(e),p=o.path&&o.path.length?o.path:[{zone:o.zone,pos:o.pos,homeIdx:o.homeIdx,isTeleport:o.teleported}],f=[r,...p.map(k=>{const c=oe(e.owner,k);return{x:c.x,y:c.y,isTeleport:!!k.isTeleport}})];St(),Nt(t,a.id),typeof playSfx=="function"&&playSfx("cardPlay"),jt=!0,R=`${n}\u2026`,lt(),ae(e.id,f,()=>{if(P)return;const k=d.getControlSeat(t.seat,Ft()),c=e.owner===k;let b=0;c&&o.passedCaptures&&o.passedCaptures.length&&o.passedCaptures.forEach(w=>{const N=B.find(ft=>ft.id===w);N&&ne(N,e.owner)&&b++}),e.zone=o.zone,e.pos=o.pos,e.homeIdx=o.homeIdx,e.stepsFromStart=o.stepsFromStart;const y=c&&i!=="home"&&o.zone==="home",v=d.shouldGrantExtraTurn({capturedCount:b,enteredHome:y,discardedEnemy:!1}),L=d.shouldGrantComboDraw({capturedCount:b,enteredHome:y})&&Be(t);b>0||y?Dt(b>1?"MEGA SWEEP \xB7 +1 TURN!":y?"WIN BOX \xB7 +1 TURN!":"CAPTURE \xB7 +1 TURN!"):o.teleported&&Dt("TELEPORT!"),R=`${n}${b>0?` \u{1F4A5} Captured ${b}!`:""}${o.teleported?" \u{1F300} Teleported!":""}${y?" \u2B50 Win Box!":""}${L?" +1 Card & Bonus Turn!":v?" + Bonus Turn!":""}`,typeof playSfx=="function"&&playSfx(b>0?"capture":y?"rowClear":"pawnStep"),typeof s=="function"&&s(v)})},ve=(t,e,o,a,n)=>{vt();const s=Pt(e),i=Pt(o);St(),Nt(t,a.id),jt=!0,R=`\u{1F500} Swapping stones with ${a.rank}${a.suit}\u2026`,lt(),po(e.id,s,o.id,i,()=>{if(P)return;const r=e.pos;e.pos=o.pos,o.pos=r;const p=mt(e.owner),f=mt(o.owner);p&&(e.stepsFromStart=((e.pos-p.startPos)%g+g)%g),f&&(o.stepsFromStart=((o.pos-f.startPos)%g+g)%g);const k=Jt(e.pos);qt={x:k.x,y:k.y,color:t.color.hex},Dt("SWAPPED!"),R=`\u{1F500} ${t.seat===0?"Swapped stones":t.name+" swapped stones"} with ${f?.name||"Rival"}!`,typeof playSfx=="function"&&playSfx("duelCorrect"),typeof n=="function"&&n(!1)})},he=(t,e,o,a,n)=>{const s=e!==null?mt(e):null;if(!s||!s.hand.length){typeof toast=="function"&&toast("No rival cards left to discard!");return}vt(),St(),Nt(t,o.id),jt=!0;const i=typeof n=="number"&&n>=0&&n<s.hand.length?n:Math.floor(Math.random()*s.hand.length),r=s.hand.splice(i,1)[0];r&&Q.push(r);const p=r?` (${r.rank}${r.suit})`:"",f=d.shouldGrantExtraTurn({capturedCount:0,enteredHome:!1,discardedEnemy:!0});Dt("CARD DISCARDED!"),R=`\u{1F525} ${t.seat===0?"Forced":t.name+" forced"} ${s.name} to discard${p} \xB7 Turn passed`,typeof playSfx=="function"&&playSfx(t.seat===0?"duelCorrect":"duelWrong"),typeof a=="function"&&a(f)},jo=(t,e,o,a)=>{const n=e!==null?mt(e):null;if(!n||!n.hand.length){typeof toast=="function"&&toast("No rival cards left to discard!");return}const s=$("#jkOverlayHost",j);if(!s){he(t,e,o,a);return}St();let i=!1;const r=p=>{if(i||P)return;i=!0,clearTimeout(ee),Gt=null,vt();const f=Math.max(0,Math.min(n.hand.length-1,p)),k=n.hand[f],c=s.querySelector(`[data-jkhidx="${f}"]`);s.querySelectorAll("[data-jkhidx]").forEach(y=>{y.disabled=!0}),c&&k&&(c.classList.add("revealed",k.red?"red":"blk"),c.innerHTML=`
          <span class="jk-c-corner"><b>${k.rank}</b><i>${k.suit}</i></span>
          <div class="jk-c-art">${Qe(k)}</div>
          <span class="jk-hpick-burn">\u{1F525} BURNED</span>
        `);const b=$("#jkHPickSub",s);b&&k&&(b.textContent=`\u{1F525} Discarded ${n.name}'s ${k.rank}${k.suit}! Turn passing\u2026`),typeof playSfx=="function"&&playSfx("duelCorrect"),ee=setTimeout(()=>{if(P)return;s.innerHTML="",Nt(t,o.id),jt=!0;const y=n.hand.splice(f,1)[0];y&&Q.push(y);const v=d.shouldGrantExtraTurn({capturedCount:0,enteredHome:!1,discardedEnemy:!0});Dt("CARD BURNED!"),R=`\u{1F525} Sniped ${n.name}'s hidden ${y?y.rank+y.suit:"card"} \xB7 Turn passed`,typeof a=="function"&&a(v)},680)};Gt={targetSeat:e,resolvePick:r},!yt&&Et-Date.now()<8e3&&(Et=Date.now()+8e3,clearTimeout(Ht),Ht=setTimeout(()=>{P||dt||at!==0||(yt=!0,Re())},8e3),Je()),s.innerHTML=`
      <div class="jk-hpick-overlay" data-testid="jk-hidden-discard-picker" role="dialog" aria-label="Choose rival hidden card to discard">
        <div class="jk-hpick-card">
          <div class="jk-hpick-head">
            <span class="jk-hpick-badge">Q\u2665 POWER</span>
            <b>Pick ${esc(n.name)}'s Hidden Card</b>
            <small id="jkHPickSub">Tap 1 face-down card to destroy it &amp; play again!</small>
          </div>
          <div class="jk-hpick-grid">
            ${n.hand.map((p,f)=>`
              <button type="button" class="jk-hpick-item" data-jkhidx="${f}" aria-label="Pick hidden card ${f+1}">
                <span class="jk-hpick-crest">\u2726</span>
                <b>?</b>
                <small>#${f+1}</small>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `,s.querySelectorAll("[data-jkhidx]").forEach(p=>{p.onclick=()=>r(Number(p.dataset.jkhidx))})},le=(t,e=!1)=>{if(!P){if(Math.random()<.24){const o=t.team===0?["Nice move! \u{1F525}","Let's finish!","Good play!"]:["Watch out! \u{1F60E}","My turn!","Good game!"];se(t.seat,o[Math.floor(Math.random()*o.length)])}et(!!e)}},$o=()=>{clearTimeout(Ce);const t=l[at];if(!t||!pe(t))return;const e=d.getTurnActionDelayMs(!0,!1);Ce=setTimeout(()=>{if(P||dt)return;const o=l[at];if(!o||!pe(o))return;if(!o.hand.length){et(!1);return}const a=Ft(),n=d.getControlSeat(o.seat,a),s=B.filter(c=>c.owner===n),i=s.filter(c=>c.zone==="base"),r=s.filter(c=>c.zone!=="base"),p=s.filter(c=>c.zone==="track");for(const c of o.hand){const b=d.getCardRole(c,u);if(!(!b.steps||!b.steps.length))for(const y of b.steps){const v=b.anyMarble?B.filter(L=>d.canCard5MoveMarble(L,n,l)):r;for(const L of v){if(L.owner!==n&&!b.anyMarble)continue;const w=d.computeMove(L,y,a,{sweepCapture:!!b.sweepCapture,moverSeat:n});if(w.valid&&(L.owner===n&&L.zone!=="home"&&w.zone==="home"||L.owner===n&&w.passedCaptures&&w.passedCaptures.length)){re(o,L,w,c,`${o.color.emoji} ${o.name} played ${c.rank}${c.suit}`,N=>le(o,N));return}}}}if(i.length&&d.canExitBase(o.seat,a)){const c=o.hand.find(b=>d.getCardRole(b,u).canExitBase);if(c){Le(o,i[0],c,b=>le(o,b));return}}const f=p.filter(c=>!d.isSafeStartMarble(c,l));if(f.length){const c=o.hand.find(y=>d.getCardRole(y,u).canSwap),b=B.filter(y=>y.zone==="track"&&mt(y.owner)?.team!==o.team&&!d.isSafeStartMarble(y,l));if(c&&b.length){b.sort((L,w)=>w.stepsFromStart-L.stepsFromStart);const y=f.slice().sort((L,w)=>L.stepsFromStart-w.stepsFromStart)[0],v=b[0];if(v.stepsFromStart>y.stepsFromStart){ve(o,y,v,c,()=>le(o,!1));return}}}{const c=o.hand.find(y=>d.getCardRole(y,u).canDiscardNext),b=d.getNextOpponentSeat(o.seat,l);if(c&&b!==null&&(c.rank==="Q"||Math.random()<(T==="pro"?.6:.4))){he(o,b,c,y=>le(o,y));return}}const k=r.slice().sort((c,b)=>b.stepsFromStart-c.stepsFromStart);for(const c of o.hand){const b=d.getCardRole(c,u);if(!b.steps||!b.steps.length)continue;const y=b.anyMarble?B.filter(v=>d.canCard5MoveMarble(v,n,l)):k;for(const v of b.steps)for(const L of y){const w=d.computeMove(L,v,a,{sweepCapture:!!b.sweepCapture,moverSeat:n});if(w.valid){re(o,L,w,c,`${o.color.emoji} ${o.name} moved ${v>0?"+"+v:v} with ${c.rank}${c.suit}`,N=>le(o,N));return}}}if(vt(),o.hand.length){const c=o.hand.shift();Q.push(c),jt=!0,R=`${o.color.emoji} ${o.name} discarded ${c.rank}${c.suit}`}le(o,!1)},e)},Ye=()=>{const t=new Map;if(P||dt||!bt()||!_t)return t;const e=Ft(),o=d.getControlSeat(it,e),a=B.filter(n=>n.owner===o);if(q==="jack_pick_my"){const n=l[tt];B.some(i=>i.owner!==o&&i.zone==="track"&&!d.isSafeStartMarble(i,l)&&mt(i.owner)?.team!==n.team)&&a.filter(i=>i.zone==="track"&&!d.isSafeStartMarble(i,l)).forEach(i=>t.set(i.id,{dest:null,steps:0,label:"Swap"}))}else if(q==="jack_pick_opp"){const n=l[tt];B.filter(s=>s.owner!==o&&s.zone==="track"&&!d.isSafeStartMarble(s,l)&&mt(s.owner)?.team!==n.team).forEach(s=>t.set(s.id,{dest:null,steps:0,label:"Swap"}))}else if(q==="seven_split")if(!xt)d.getValidSplit7Options(it,e).filter(s=>s.stepA===Y).forEach(s=>{t.has(s.marbleAId)||t.set(s.marbleAId,{dest:s.dA,steps:Y,label:`+${Y}`})});else{const n=7-Y,s=B.find(r=>r.id===xt),i=s?d.computeMove(s,Y,e):null;if(i&&i.valid){const r=B.map(f=>f.id===s.id?{...f,zone:i.zone,pos:i.pos,homeIdx:i.homeIdx,stepsFromStart:i.stepsFromStart}:i.passedCaptures&&i.passedCaptures.includes(f.id)?{...f,zone:"base",pos:-1,homeIdx:-1,stepsFromStart:0}:f),p={...e,marbles:r};r.filter(f=>f.owner===o&&f.id!==xt&&f.zone!=="base").forEach(f=>{const k=d.computeMove(f,n,p);k.valid&&t.set(f.id,{dest:k,steps:n,label:`+${n}`})})}}else nt!==null&&(Se?B.filter(s=>d.canCard5MoveMarble(s,o,l)):a.filter(s=>s.zone!=="base")).forEach(s=>{const i=d.computeMove(s,nt,e,{sweepCapture:Zt,moverSeat:o});i.valid&&t.set(s.id,{dest:i,steps:nt,label:nt>0?`+${nt}`:String(nt)})});return t},xo=(t,e)=>{const o=l[tt];if(!e)return!1;if(e.type==="exit_base"){const a=B.find(n=>n.id===e.marbleId);return a?(Le(o,a,t,n=>et(n)),!0):!1}if(e.type==="move"){const a=B.find(s=>s.id===e.marbleId);if(!a)return!1;const n=a.owner===it?"Moved":`Moved ${mt(a.owner)?.name}'s stone`;return re(o,a,e.dest,t,`${o.color.emoji} ${n} ${e.steps>0?"+"+e.steps:e.steps} with ${t.rank}${t.suit}`,s=>et(s)),!0}if(e.type==="pick_hidden_enemy")return jo(o,e.targetSeat,t,a=>et(a)),!0;if(e.type==="discard_enemy")return he(o,e.targetSeat,t,a=>et(a)),!0;if(e.type==="swap"){const a=B.find(s=>s.id===e.myMarbleId),n=B.find(s=>s.id===e.oppMarbleId);return!a||!n?!1:(ve(o,a,n,t,()=>et(!1)),!0)}return!1},So=t=>{if(st||P||dt||!bt()||Gt)return;const e=l[tt],o=e.hand.find(p=>p.id===t);if(!o)return;const a=Ft(),n=d.getLegalActionsForCard(o,it,a);if(!e.hand.some(p=>d.isCardPlayable(p,it,a))){typeof playSfx=="function"&&playSfx("tap"),Nt(e,o.id),jt=!0,R=`Discarded ${o.rank}${o.suit} \xB7 Turn passed`,et(!1);return}if(!n.playable){typeof playSfx=="function"&&playSfx("duelWrong"),typeof toast=="function"&&toast("Use a glowing playable card!");return}if(n.autoAction&&xo(o,n.autoAction))return;typeof playSfx=="function"&&playSfx("tap"),_t=t,Kt=null,xt=null,nt=null,Zt=!1,Se=!1;const i=n.role,r=Object.keys(n.movesByStep).map(Number);if(i.kind==="ace"||i.kind==="two"||i.kind==="king")!n.exitBase&&r.length===1?(q="step",nt=r[0],Zt=!!i.sweepCapture,R=`${o.rank}${o.suit}: Tap a glowing stone or target spot to move +${nt}`):(q=i.kind==="ace"?"ace_pick":i.kind==="two"?"two_pick":"king_pick",R=i.kind==="ace"?"Ace: Open Stone, Move +1, or Move +11":i.kind==="two"?"Card 2: Open Stone or Move +2":"King: Open Stone or Move +13 Sweep");else if(i.kind==="jack_black"){const p=Array.from(new Set(n.swapPairs.map(f=>f.myMarbleId)));p.length===1?(Kt=p[0],q="jack_pick_opp",R=`Black J (${o.suit}): Tap a glowing rival stone to SWAP!`):(q="jack_pick_my",R=`Black J (${o.suit}): Tap your stone to SWAP with a rival`)}else i.kind==="seven"?n.split7Options.length===0?(q="step",nt=7,R="Card 7: Tap a glowing stone or target spot to move +7"):n.allMoves.length===0?(q="seven_split",Y=n.split7Options[0].stepA,R=`Split 7 (${Y}+${7-Y}): Tap your 1st stone`):(q="seven_pick",R="Card 7: Move +7 on one stone OR Split 7 across two stones"):i.kind==="ten"?n.canDiscardEnemy?(q="ten_pick",R="Card 10: Move +10 OR Force rival to discard a card"):(q="step",nt=10,R="Card 10: Tap a glowing stone or target spot to move +10"):i.kind==="any5"?(q="step",nt=5,Se=!0,R="Card 5: Tap ANY glowing stone on track to move +5"):i.kind==="back"?(q="step",nt=-4,R="Card 4: Tap a glowing stone to move \u22124 steps backward"):(q="step",nt=i.steps[0],R=`${o.rank}${o.suit}: Tap a glowing stone or target spot to move +${nt}`);lt()},to=t=>{if(P||dt||!bt()||Gt||!Ye().has(t))return;const o=Ft(),a=l[tt],n=a.hand.find(i=>i.id===_t),s=B.find(i=>i.id===t);if(!(!n||!s)){if(q==="jack_pick_my"){const i=B.filter(r=>r.owner!==it&&r.zone==="track"&&!d.isSafeStartMarble(r,l)&&mt(r.owner)?.team!==a.team);if(i.length===1){ve(a,s,i[0],n,()=>et());return}Kt=t,q="jack_pick_opp",R="Jack Swap: Tap any glowing rival stone to swap positions!",typeof playSfx=="function"&&playSfx("tap"),lt();return}if(q==="jack_pick_opp"){const i=B.find(r=>r.id===Kt);if(!i)return;ve(a,i,s,n,()=>et());return}if(q==="seven_split"){if(!xt){xt=t,R=`Split 7: First stone +${Y} locked. Tap your 2nd stone for +${7-Y}!`,typeof playSfx=="function"&&playSfx("tap"),lt();return}const i=B.find(v=>v.id===xt),r=s,p=d.computeMove(i,Y,o);if(!p.valid)return toast("Invalid split target");const f=B.map(v=>v.id===i.id?{...v,zone:p.zone,pos:p.pos,homeIdx:p.homeIdx,stepsFromStart:p.stepsFromStart}:p.passedCaptures&&p.passedCaptures.includes(v.id)?{...v,zone:"base",pos:-1,homeIdx:-1,stepsFromStart:0}:v),k=d.computeMove(f.find(v=>v.id===r.id),7-Y,{...o,marbles:f});if(!k.valid)return toast("Invalid 2nd stone for Split 7");vt();const c=i.zone,b=r.zone,y=[Pt(i),...(p.path||[]).map(v=>{const L=oe(i.owner,v);return{x:L.x,y:L.y,isTeleport:!!v.isTeleport}})];St(),Nt(a,n.id),jt=!0,R=`\u2728 Splitting 7 (+${Y} & +${7-Y})\u2026`,lt(),ae(i.id,y,()=>{if(P)return;let v=0;(p.passedCaptures||[]).forEach(w=>{ne(B.find(N=>N.id===w))&&v++}),i.zone=p.zone,i.pos=p.pos,i.homeIdx=p.homeIdx,i.stepsFromStart=p.stepsFromStart,De();const L=[Pt(r),...(k.path||[]).map(w=>{const N=oe(r.owner,w);return{x:N.x,y:N.y,isTeleport:!!w.isTeleport}})];ae(r.id,L,()=>{if(P)return;(k.passedCaptures||[]).forEach(rt=>{ne(B.find(pt=>pt.id===rt))&&v++}),r.zone=k.zone,r.pos=k.pos,r.homeIdx=k.homeIdx,r.stepsFromStart=k.stepsFromStart;const w=c!=="home"&&p.zone==="home"||b!=="home"&&k.zone==="home",N=d.shouldGrantExtraTurn({capturedCount:v,enteredHome:w,discardedEnemy:!1}),ft=d.shouldGrantComboDraw({capturedCount:v,enteredHome:w})&&Be(a);N&&Dt(w?"WIN BOX \xB7 +1 TURN!":"CAPTURE \xB7 +1 TURN!"),R=`\u2728 Split 7 played (+${Y} & +${7-Y})${ft?" \xB7 +1 Card & Bonus Turn!":""}!`,typeof playSfx=="function"&&playSfx("duelCorrect"),et(N)})});return}if(nt!==null){const i=d.computeMove(s,nt,o,{sweepCapture:Zt});if(!i.valid)return;const r=s.owner===0?"Moved":`Moved ${mt(s.owner)?.name}'s stone`;re(a,s,i,n,`${a.color.emoji} ${r} ${nt>0?"+"+nt:nt} with ${n.rank}${n.suit}`,p=>et(p))}}},eo=()=>{const t=$("#jkCornersLayer",j);if(!t)return;const e=l[at]?.seat,o=u==="1v1"?{0:"bl",2:"tr"}:{0:"bl",1:"tl",2:"tr",3:"br"},a=Et>0?Math.max(0,Math.ceil((Et-Date.now())/1e3)):We,n=Et>0?Math.max(0,Math.min(1,(Et-Date.now())/Me)):1,s=(He*(1-n)).toFixed(1);t.innerHTML=l.map(r=>{const p=o[r.seat]||"bl",f=!P&&e===r.seat,k=r.gender==="\u2640"?"#f472b6":"#38bdf8",c=u==="2v2"?`<div class="jk-mini-hand ${p==="tl"||p==="bl"?"right":"left"}" aria-hidden="true">${Array.from({length:Math.min(4,Math.max(1,r.hand.length))}).map(()=>"<i></i>").join("")}</div>`:"",b=f?`<svg class="jk-turn-ring-svg" viewBox="0 0 64 64" aria-hidden="true">
             <circle class="jk-turn-ring-bg" cx="32" cy="32" r="28"/>
             <circle class="jk-turn-ring-fg ${a<=4?"danger":a<=7?"warn":""}" cx="32" cy="32" r="28" stroke-dasharray="${He}" stroke-dashoffset="${s}"/>
           </svg>
           <span class="jk-turn-pill ${a<=4?"danger":a<=7?"warn":""}" data-testid="jk-turn-timer">${a}s</span>`:"",y=yt&&r.seat===0?'<span class="jk-afk-dot" title="Auto-Play Active">\u{1F916}</span>':"";return`
        <div class="jk-corner-player ${p} ${f?"active":""}" style="--pc:${r.color.hex}">
          <div class="jk-cp-row">
            ${p==="tr"||p==="br"?c:""}
            <div class="jk-cp-col">
              <div class="jk-cp-av-ring">
                ${b}
                <span class="jk-cp-av">${jkAvatarHtml(r.avatar)}</span>
                <span class="jk-cp-badge" style="background:${r.color.hex}">${r.color.badge}</span>
                <span class="jk-cp-mic ${r.micOn?"on":"off"}" aria-label="${r.micOn?"Mic active":"Mic muted"}">${r.micOn?"\u{1F399}\uFE0F":"\u{1F507}"}</span>
                ${y}
              </div>
              <div class="jk-cp-name"><span>${esc(r.name.slice(0,8))}</span><i class="jk-g-dot" style="background:${k}">${r.gender||"\u2642"}</i></div>
            </div>
            ${p==="tl"||p==="bl"?c:""}
          </div>
        </div>
      `}).join("");const i=$("#jkSeatStrip",j);i&&u==="2v2"&&(i.innerHTML=`
        ${l.map(r=>`<span class="jk-mini-seat" style="--sc:${r.color.hex}" title="${esc(r.name)}">${jkAvatarHtml(r.avatar)}</span>`).join("")}
        <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
        <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
        <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
        <button type="button" class="jk-seat-plus" data-jk-invite="1" aria-label="Invite friend to seat">+</button>
      `,i.querySelectorAll("[data-jk-invite]").forEach(r=>{r.onclick=ye}))},De=()=>{const t=$("#jkSvg",j);if(!t)return;const e=Ye(),o=Q[Q.length-1],a=u==="1v1"?190:200,n=u==="1v1"?230:200,s="M190 12 C228 12, 256 26, 282 52 C310 68, 352 88, 362 142 C374 196, 374 264, 362 318 C352 372, 310 392, 282 408 C256 434, 228 448, 190 448 C152 448, 124 434, 98 408 C70 392, 28 372, 18 318 C6 264, 6 196, 18 142 C28 88, 70 68, 98 52 C124 26, 152 12, 190 12 Z",i="M190 21 C225 21, 251 34, 276 59 C303 74, 343 94, 353 145 C364 197, 364 263, 353 315 C343 366, 303 386, 276 401 C251 426, 225 439, 190 439 C155 439, 129 426, 104 401 C77 386, 37 366, 27 315 C16 263, 16 197, 27 145 C37 94, 77 74, 104 59 C129 34, 155 21, 190 21 Z",r="M200 10 C236 10, 256 30, 274 52 C296 58, 342 66, 350 112 C368 134, 390 162, 390 200 C390 238, 368 266, 350 288 C342 334, 296 342, 274 348 C256 370, 236 390, 200 390 C164 390, 144 370, 126 348 C104 342, 58 334, 50 288 C32 266, 10 238, 10 200 C10 162, 32 134, 50 112 C58 66, 104 58, 126 52 C144 30, 164 10, 200 10 Z",p="M200 19 C233 19, 251 37, 268 58 C288 64, 333 71, 341 115 C358 136, 381 164, 381 200 C381 236, 358 264, 341 285 C333 329, 288 336, 268 342 C251 363, 233 381, 200 381 C167 381, 149 363, 132 342 C112 336, 67 329, 59 285 C42 264, 19 236, 19 200 C19 164, 42 136, 59 115 C67 71, 112 64, 132 58 C149 37, 167 19, 200 19 Z",f=(C,J,X)=>X?`<g transform="translate(${C},${J})">
           <polygon points="-11,0 0,-8 11,0 0,8" fill="#fef08a" stroke="#b45309" stroke-width="1.2"/>
           <polygon points="-8,0 0,-5.5 8,0 0,5.5" fill="#10b981"/>
           <polygon points="-8,0 0,-5.5 0,0" fill="#6ee7b7" opacity=".75"/>
         </g>`:`<g transform="translate(${C},${J})">
           <polygon points="0,-13 9,0 0,13 -9,0" fill="#fef08a" stroke="#b45309" stroke-width="1.2"/>
           <polygon points="0,-9.5 6.5,0 0,9.5 -6.5,0" fill="#10b981"/>
           <polygon points="0,-9.5 6.5,0 0,0" fill="#6ee7b7" opacity=".75"/>
         </g>`,k=u==="1v1"?`
        <path d="${s}" fill="url(#jkOak)" stroke="url(#jkGoldTrim)" stroke-width="10"/>
        <path d="${s}" fill="none" stroke="#34ad74" stroke-width="4"/>
        <path d="${i}" fill="none" stroke="#f7e28b" stroke-width="2" stroke-opacity=".85"/>
        <path d="M44 134 Q190 108 336 134 M30 194 Q190 222 350 194 M30 264 Q190 240 350 264 M46 328 Q190 354 334 328" fill="none" stroke="#a67c4b" stroke-opacity=".2" stroke-width="2.2"/>
        <path d="M84 82 Q190 66 296 82 M84 378 Q190 394 296 378" fill="none" stroke="#a67c4b" stroke-opacity=".16" stroke-width="1.8"/>
        ${f(190,14,!1)}
        ${f(190,446,!1)}
      `:`
        <path d="${r}" fill="url(#jkOak)" stroke="url(#jkGoldTrim)" stroke-width="10"/>
        <path d="${r}" fill="none" stroke="#34ad74" stroke-width="4"/>
        <path d="${p}" fill="none" stroke="#f7e28b" stroke-width="2" stroke-opacity=".85"/>
        <path d="M62 142 Q200 120 338 142 M52 200 Q200 224 348 200 M62 258 Q200 238 338 258" fill="none" stroke="#a67c4b" stroke-opacity=".18" stroke-width="2"/>
        <!-- Carved Ornate Floral Diamond Medallion (matches official WePlay 2v2 reference) -->
        <g opacity=".92">
          <polygon points="200,130 270,200 200,270 130,200" fill="#d9af75" fill-opacity=".55" stroke="#b68749" stroke-width="1.6"/>
          <polygon points="200,140 260,200 200,260 140,200" fill="none" stroke="#f6e0a8" stroke-width="1.2" stroke-opacity=".85"/>
          <path d="M200 152 Q216 178 248 200 Q216 222 200 248 Q184 222 152 200 Q184 178 200 152 Z" fill="none" stroke="#b68749" stroke-width="1.3" stroke-opacity=".65"/>
        </g>
        ${f(200,12,!1)}
        ${f(200,388,!1)}
        ${f(12,200,!0)}
        ${f(388,200,!0)}
      `;let c="";Object.entries(H.teleportMap||{}).forEach(([C,J])=>{const X=Jt(Number(C)),K=Jt(Number(J));let Lt=(X.x+K.x)/2+(a-(X.x+K.x)/2)*.25,de=(X.y+K.y)/2+(n-(X.y+K.y)/2)*.25,oo=X.x,ao=X.y,no=K.x,so=K.y;if(u==="1v1"){const $e=Number(C)===17;oo=$e?X.x+10:X.x-10,no=$e?K.x-11:K.x+11,ao=$e?X.y+4:X.y-4,so=$e?K.y+4:K.y-4,Lt=190,de=$e?164:296}c+=`<path d="M${oo.toFixed(1)} ${ao.toFixed(1)} Q${Lt.toFixed(1)} ${de.toFixed(1)} ${no.toFixed(1)} ${so.toFixed(1)}" fill="none" stroke="#8c6230" stroke-opacity=".75" stroke-width="2" stroke-dasharray="4.5 4" marker-end="url(#jkTpArrow)"/>`});let y="";const v=new Set(Object.values(H.teleportMap||{})),L=u==="1v1"?5.1:3.9,w=u==="1v1"?8:5.6;for(let C=0;C<g;C++){const J=Jt(C),X=Object.keys(H.startPositions).find(de=>H.startPositions[de]===C),K=H.teleportMap&&H.teleportMap[C]!==void 0,Lt=v.has(C);if(X!==void 0){const de=ot[Number(X)].hex;y+=`
          <rect x="${(J.x-w).toFixed(1)}" y="${(J.y-w).toFixed(1)}" width="${(w*2).toFixed(1)}" height="${(w*2).toFixed(1)}" rx="${u==="1v1"?"4.2":"3.4"}" fill="#684520" stroke="${de}" stroke-width="${u==="1v1"?"2.5":"2.1"}"/>
        `}else K?y+=`
          <g transform="translate(${J.x.toFixed(1)},${J.y.toFixed(1)})">
            <circle r="7.8" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.8"/>
            <path d="M0 -4.8 C3.8 -4.8 4.8 -1 1.8 1 C0 1.8 -2.8 1 -1.8 -1 C-1 -1.8 1 -1.8 1 0 M0 4.8 C-3.8 4.8 -4.8 1 -1.8 -1" fill="none" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/>
            <circle r="1.6" fill="#f59e0b"/>
          </g>
        `:Lt?y+=`<circle cx="${J.x.toFixed(1)}" cy="${J.y.toFixed(1)}" r="6.4" fill="#684520" stroke="#fff7ed" stroke-width="2"/>`:y+=`<circle cx="${J.x.toFixed(1)}" cy="${J.y.toFixed(1)}" r="${L}" fill="#6f4d27" stroke="#c39a67" stroke-width=".9"/>`}let N="";const ft=u==="1v1"?7.1:5.3,rt=u==="1v1"?14:12.2,pt=u==="1v1"?11.8:10.2,wt=u==="1v1"?7:5.9;l.forEach(C=>{for(let X=0;X<Mt;X++){const K=Ge(C.seat,X);N+=`<circle cx="${K.x.toFixed(1)}" cy="${K.y.toFixed(1)}" r="${ft}" fill="#66431e" stroke="${C.color.hex}" stroke-width="${u==="1v1"?"2.3":"2"}"/>`}const J=ze[C.seat];N+=`
        <g>
          <circle cx="${J.x}" cy="${J.y-rt}" r="${pt}" fill="#c3955d" stroke="#996d3a" stroke-width="1.3"/>
          <circle cx="${J.x+rt}" cy="${J.y}" r="${pt}" fill="#c3955d" stroke="#996d3a" stroke-width="1.3"/>
          <circle cx="${J.x}" cy="${J.y+rt}" r="${pt}" fill="#c3955d" stroke="#996d3a" stroke-width="1.3"/>
          <circle cx="${J.x-rt}" cy="${J.y}" r="${pt}" fill="#c3955d" stroke="#996d3a" stroke-width="1.3"/>
          <circle cx="${J.x}" cy="${J.y}" r="${pt}" fill="#c3955d"/>
          ${[0,1,2,3].map(X=>{const K=qe(C.seat,X);return`<circle cx="${K.x}" cy="${K.y}" r="${wt}" fill="#6d4820" stroke="${C.color.hex}" stroke-opacity=".88" stroke-width="1.6"/>`}).join("")}
        </g>
      `});const Z=o||{rank:"A",suit:"\u2660",red:!1},Rt=Z.red?"#dc2626":"#1e293b",It=Z.rank==="5"?'<circle cx="15" cy="-6" r="2.6" fill="#2563eb"/><circle cx="15" cy="1" r="2.6" fill="#ef4444"/><circle cx="15" cy="8" r="2.6" fill="#f59e0b"/><circle cx="15" cy="15" r="2.6" fill="#22c55e"/>':Z.rank==="A"?`<text x="2" y="16" text-anchor="middle" font-size="24" fill="${Rt}">${Z.suit}</text>`:`<text x="0" y="15" text-anchor="middle" font-size="28" font-weight="900" fill="${Rt}">${Z.rank}</text>`,gt=jt?"jk-card-drop-pop":"";jt=!1;const Ct=`
      <g transform="translate(${a},${n}) scale(${u==="1v1"?1:.84})">
        <rect x="-27" y="-36" width="54" height="72" rx="8" fill="#cbd5e1" stroke="#94a3b8" stroke-width=".9" transform="rotate(-24) translate(-2,3)" opacity=".88"/>
        <rect x="-27" y="-36" width="54" height="72" rx="8" fill="#e2e8f0" stroke="#cbd5e1" stroke-width=".9" transform="rotate(14) translate(3,2)" opacity=".92"/>
        <rect x="-27" y="-36" width="54" height="72" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width=".9" transform="rotate(-7) translate(-1,1)" opacity=".96"/>
        <g class="${gt}">
          <g transform="rotate(${o?16:-10})">
            <rect x="-27" y="-36" width="54" height="72" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#jkCardSh)"/>
            <text x="-20" y="-19" font-size="13" font-weight="900" fill="${Rt}">${Z.rank}</text>
            <text x="-20" y="-7" font-size="11" fill="${Rt}">${Z.suit}</text>
            ${Z.rank==="5"?`<text x="-1" y="14" text-anchor="middle" font-size="28" font-weight="900" fill="${Rt}">5</text>${It}`:It}
          </g>
        </g>
      </g>
    `;let Xt="";const ge=u==="1v1"?11.5:9.2;e.forEach((C,J)=>{if(!C.dest)return;const X=B.find(Lt=>Lt.id===J);if(!X)return;const K=oe(X.owner,C.dest);Xt+=`
        <g class="jk-dest-marker" data-jkdest="${J}" transform="translate(${K.x.toFixed(1)},${K.y.toFixed(1)})" role="button" tabindex="0" aria-label="Move stone ${C.label}">
          <circle r="${ge}" fill="rgba(254,240,138,.28)" stroke="#fef08a" stroke-width="2" stroke-dasharray="3.5 2.5" class="jk-pulse-ring"/>
          <circle r="3.6" fill="#fef08a"/>
        </g>
      `});let ce="";const ct=u==="1v1"?8.1:6.4,Ne=u==="1v1"?7.8:6.1,wo=u==="1v1"?13:10.5;B.forEach(C=>{const J=Pt(C),X=ot[C.owner],K=e.has(C.id),Lt=C.id===Kt||C.id===xt;ce+=`
        <g class="jk-marble-g ${K?"selectable":""} ${Lt?"picked":""}" data-jkm="${C.id}" transform="translate(${J.x.toFixed(1)},${J.y.toFixed(1)})" role="button" tabindex="${K?"0":"-1"}" aria-label="${esc(X.name)} stone">
          ${K?`<circle cx="0" cy="0" r="${wo}" fill="rgba(254,240,138,.22)" stroke="#fef08a" stroke-width="2.4" class="jk-pulse-ring"/>`:""}
          <circle data-jksh="1" cx="1.2" cy="2" r="${Ne}" fill="rgba(0,0,0,.35)"/>
          <circle cx="0" cy="0" r="${ct}" fill="url(#jkGrad_${C.owner})" stroke="${Lt?"#fef08a":"#ffffff"}" stroke-width="${Lt?"2.2":"1.3"}" stroke-opacity=".92"/>
          <ellipse cx="${(-ct*.31).toFixed(1)}" cy="${(-ct*.34).toFixed(1)}" rx="${(ct*.37).toFixed(1)}" ry="${(ct*.21).toFixed(1)}" transform="rotate(-25 ${(-ct*.31).toFixed(1)} ${(-ct*.34).toFixed(1)})" fill="#ffffff" opacity=".88"/>
        </g>
      `});const Co=qt?`<g class="jk-burst" transform="translate(${qt.x.toFixed(1)},${qt.y.toFixed(1)})">
          <circle r="19" fill="none" stroke="${qt.color}" stroke-width="3" opacity=".9"/>
          <circle r="11" fill="#fef08a" opacity=".65"/>
        </g>`:"";qt=null,t.innerHTML=`
      <defs>
        <radialGradient id="jkOak" cx="46%" cy="38%" r="68%">
          <stop offset="0%" stop-color="#edd3aa"/>
          <stop offset="56%" stop-color="#dbb47e"/>
          <stop offset="100%" stop-color="#c2955c"/>
        </radialGradient>
        <linearGradient id="jkGoldTrim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="45%" stop-color="#eab308"/>
          <stop offset="100%" stop-color="#9a6715"/>
        </linearGradient>
        <filter id="jkCardSh" x="-22%" y="-22%" width="144%" height="144%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="#000" flood-opacity="0.34"/>
        </filter>
        <marker id="jkTpArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M1 1.5 L8.5 5 L1 8.5 Z" fill="#8c6230"/>
        </marker>
        ${H.activeSeats.map(C=>{const J=ot[C];return`
            <radialGradient id="jkGrad_${C}" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stop-color="${J.hi}"/>
              <stop offset="32%" stop-color="${J.hex}"/>
              <stop offset="100%" stop-color="${J.dark}"/>
            </radialGradient>
          `}).join("")}
      </defs>
      ${k}
      ${c}
      ${N}
      ${y}
      ${Ct}
      ${Xt}
      <g id="jkAnimFxLayer" pointer-events="none"></g>
      ${ce}
      ${Co}
    `,t.querySelectorAll("[data-jkm]").forEach(C=>{C.onclick=()=>to(C.dataset.jkm)}),t.querySelectorAll("[data-jkdest]").forEach(C=>{C.onclick=()=>to(C.dataset.jkdest)});const Ue=$("#jkPopLayer",j);if(Ue&&we){let C=$("#jkComboPop",Ue);C||(C=document.createElement("div"),C.id="jkComboPop",C.className="jk-awesome-pop",Ue.appendChild(C)),C.textContent=we}},lt=()=>{const t=l[at],e=ko(xe),o=bt();typeof j.setStatus=="function"&&j.setStatus(P?"Finished":o?`Your Turn (${e}/${mo})`:`${t.name}\u2026`,P?"neutral":o?"turn":"bot"),eo(),De();const a=Ft(),n=!P&&!dt&&o,s=$("#jkActionBar",j);if(s){let r="";if(n&&_t){const k=l[tt].hand.find(b=>b.id===_t),c=k?d.getLegalActionsForCard(k,it,a):null;k&&c&&(q==="ace_pick"?r=`<div class="jk-sub-row">
              ${c.exitBase?'<button type="button" class="btn sm ok" data-jkopt="instant_open">Open Stone</button>':""}
              ${c.movesByStep[1]?'<button type="button" class="btn sm" data-jkopt="step:1">Move +1</button>':""}
              ${c.movesByStep[11]?'<button type="button" class="btn sm gold" data-jkopt="step:11">Move +11</button>':""}
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Cancel</button>
            </div>`:q==="two_pick"?r=`<div class="jk-sub-row">
              ${c.exitBase?'<button type="button" class="btn sm ok" data-jkopt="instant_open">Open Stone</button>':""}
              ${c.movesByStep[2]?'<button type="button" class="btn sm" data-jkopt="step:2">Move +2</button>':""}
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Cancel</button>
            </div>`:q==="king_pick"?r=`<div class="jk-sub-row">
              ${c.exitBase?'<button type="button" class="btn sm ok" data-jkopt="instant_open">Open Stone</button>':""}
              ${c.movesByStep[13]?'<button type="button" class="btn sm gold" data-jkopt="sweep:13">Move +13 Sweep \u2297</button>':""}
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Cancel</button>
            </div>`:q==="seven_pick"?r=`<div class="jk-sub-row">
              ${c.movesByStep[7]?'<button type="button" class="btn sm gold" data-jkopt="step:7">Move +7</button>':""}
              ${c.split7Options.length?'<button type="button" class="btn sm" data-jkopt="split7">Split 7 (2 Stones)</button>':""}
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Cancel</button>
            </div>`:q==="seven_split"?r=`<div class="jk-sub-row">
              ${Array.from(new Set(c.split7Options.map(y=>y.stepA))).sort((y,v)=>y-v).map(y=>`<button type="button" class="btn sm ${Y===y?"gold":"ghost"}" data-jksplit="${y}">${y}+${7-y}</button>`).join("")}
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Cancel</button>
            </div>`:q==="ten_pick"?r=`<div class="jk-sub-row">
              ${c.movesByStep[10]?'<button type="button" class="btn sm" data-jkopt="step:10">Move +10</button>':""}
              ${c.canDiscardEnemy?'<button type="button" class="btn sm red" data-jkopt="burn_enemy">\u25B8\u25AD Discard Rival (+1 Turn)</button>':""}
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Cancel</button>
            </div>`:r=`<div class="jk-sub-row">
              <button type="button" class="btn sm ghost" data-jkopt="cancel">Change Card</button>
            </div>`)}const p=yt&&!z&&!P?'<button type="button" class="turn-afk-banner" id="jkAfkBanner" data-testid="jk-afk-banner">\u{1F916} Auto-Play Active (3s) \xB7 Tap anywhere to resume</button>':"";s.innerHTML=`${p}<div class="jk-status-msg">${esc(R)}</div>${r}`;const f=$("#jkAfkBanner",s);f&&(f.onclick=()=>Ke()),s.querySelectorAll("[data-jkopt]").forEach(k=>{k.onclick=()=>{if(P||dt||!bt())return;const c=k.dataset.jkopt,b=l[tt],y=b.hand.find(w=>w.id===_t);if(c==="cancel"){St(),R="Tap a glowing card to play",lt();return}if(!y)return;const v=Ft(),L=d.getLegalActionsForCard(y,it,v);if(c==="instant_open"){const w=B.find(N=>N.id===L.exitMarbleId);if(!w)return;Le(b,w,y,N=>et(N))}else if(c.startsWith("step:")||c.startsWith("sweep:")){const w=c.startsWith("sweep:"),N=Number(c.split(":")[1]),ft=L.movesByStep[N]||[];if(ft.length===1){const rt=ft[0],pt=B.find(wt=>wt.id===rt.marbleId);if(pt){re(b,pt,rt.dest,y,`${b.color.emoji} Moved +${N} with ${y.rank}${y.suit}`,wt=>et(wt));return}}q="step",nt=N,Zt=w,R=w?"King +13 Sweep: tap a glowing stone or target spot!":`Tap a glowing stone or target spot to move +${N}`,lt()}else c==="split7"?(q="seven_split",xt=null,L.split7Options.length&&!L.split7Options.some(w=>w.stepA===Y)&&(Y=L.split7Options[0].stepA),R=`Split 7 (${Y}+${7-Y}): tap your 1st glowing stone`,lt()):c==="burn_enemy"&&he(b,L.oppSeatForDiscard,y,w=>et(w))}}),s.querySelectorAll("[data-jksplit]").forEach(k=>{k.onclick=()=>{Y=Number(k.dataset.jksplit),xt=null,R=`Split 7 (${Y}+${7-Y}): tap your 1st glowing stone`,lt()}})}const i=$("#jkHandTray",j);if(i){const r=l[tt].hand,p=new Map;let f=!1;n&&r.forEach(k=>{const c=d.isCardPlayable(k,it,a);p.set(k.id,c),c&&(f=!0)}),i.style.gridTemplateColumns=r.length>0&&r.length<4?`repeat(${r.length}, minmax(0, 86px))`:`repeat(${Math.max(4,r.length)}, minmax(0, 1fr))`,i.style.justifyContent=r.length>0&&r.length<4?"center":"",i.innerHTML=r.length?r.map(k=>{const c=n?!!p.get(k.id):!1,b=n?f?c?"is-playable":"is-unplayable":"is-discardable":"is-waiting",y=!n||f&&!c;return`
              <button type="button" class="jk-card ${k.red?"red":"blk"} ${b} ${_t===k.id?"sel":""}" data-jkcard="${k.id}" data-playable="${c?"1":"0"}" ${y?"disabled":""}>
                <span class="jk-c-corner"><b>${k.rank}</b><i>${k.suit}</i></span>
                <div class="jk-c-art">${Qe(k)}</div>
              </button>
            `}).join(""):'<div class="mp-sys-line" style="grid-column:1/-1;text-align:center">Dealing next 4-card round\u2026</div>',i.querySelectorAll("[data-jkcard]").forEach(k=>{k.onclick=()=>So(k.dataset.jkcard)})}};$("#jkExitBtn",j)&&($("#jkExitBtn",j).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),j.close()}),$("#jkMenuBtn",j)&&($("#jkMenuBtn",j).onclick=()=>{typeof playSfx=="function"&&playSfx("tap");const t=u==="1v1"?"2v2":"1v1",e=modal("Jackaroo Room Menu",`
        <div style="display:flex;flex-direction:column;gap:8px">
          <button type="button" class="btn full" id="jkmRules">\u{1F4D6} Rules &amp; Card Roles</button>
          <button type="button" class="btn ok full" id="jkmInvite">\u{1F465} Invite Friend (Room ${esc(_)})</button>
          <button type="button" class="btn gold full" id="jkmSwitch">\u{1F504} Switch to ${t==="2v2"?"4 Players (2v2)":"2 Players (1v1)"}</button>
          <button type="button" class="btn ghost full" id="jkmLeave">\u{1F6AA} Leave Table</button>
        </div>
      `);$("#jkmRules",e).onclick=()=>{e.close(),openJackarooRulesModal(0)},$("#jkmInvite",e).onclick=()=>{e.close(),ye()},$("#jkmSwitch",e).onclick=()=>{e.close(),j.close(),launchJackaroo(D,h,t,T,_)},$("#jkmLeave",e).onclick=()=>{e.close(),j.close()}}),$("#jkRulesBtn",j)&&($("#jkRulesBtn",j).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),openJackarooRulesModal(0)}),$("#jkInviteBtn",j)&&($("#jkInviteBtn",j).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),ye()}),j.querySelectorAll("[data-jk-invite]").forEach(t=>{t.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),ye()}}),$("#jkSpkBtn",j)&&($("#jkSpkBtn",j).onclick=()=>{typeof SFX<"u"&&typeof SFX.toggle=="function"?S.speakerMuted=SFX.toggle():S.speakerMuted=!S.speakerMuted,Ae()});const je=$("#jkMicBtn",j);if(je){je.onclick=()=>{S.mode!=="ptt"&&ke(!S.live)},je.onpointerdown=()=>{S.mode==="ptt"&&!S.live&&(S.pttHolding=!0,ke(!0))};const t=()=>{S.mode==="ptt"&&S.pttHolding&&(S.pttHolding=!1,ke(!1))};je.onpointerup=t,je.onpointerleave=t}$("#jkMicOptBtn",j)&&($("#jkMicOptBtn",j).onclick=t=>{t.stopPropagation(),typeof playSfx=="function"&&playSfx("tap"),ie()}),$("#jkChBtn",j)&&($("#jkChBtn",j).onclick=()=>{ue=ue==="all"?"team":"all",Ae(),typeof playSfx=="function"&&playSfx("tap")});const Ee=$("#jkChatInput",j);Ee&&Ee.addEventListener("keydown",t=>{if(t.key==="Enter"){const e=Ee.value.trim();if(!e)return;Ee.value="",se(0,(ue==="team"?"[Team] ":"")+e),typeof playSfx=="function"&&playSfx("chatSend")}}),$("#jkEmojiBtn",j)&&($("#jkEmojiBtn",j).onclick=t=>{t.stopPropagation(),typeof playSfx=="function"&&playSfx("tap"),bo()}),$("#jkQvBtn",j)&&($("#jkQvBtn",j).onclick=t=>{t.stopPropagation(),be(),typeof QuickVoice<"u"&&QuickVoice.openPanel($("#jkQvBtn",j),"jackaroo",(e,o)=>{se(it,`${o} ${e}`)})});const Ut=$("#jkShell",j);if(z&&zt&&typeof window.createLiveMatchSync=="function"){const t=l.filter(e=>!e.isBot&&e.uid!==kt).map(e=>e.uid);$t=window.createLiveMatchSync({roomId:zt,roomCode:_,gameId:"jackaroo",myUid:kt,myName:m.name,oppUids:t,onLeaveRequest:()=>j.close(),onState:e=>{if(!(P||!e)){if(Vt(),vt(),St(),ho(e),typeof playSfx=="function"&&playSfx("tap"),e.winnerTeam!==null&&e.winnerTeam!==void 0){Ze(e.winnerTeam,!0);return}lt(),te||Ie()}}}),Ut&&$t.mountConnectionBanner(Ut),W&&W.isHost&&$t.pushState(Fe(null))}if(st&&Ut){Ut.insertAdjacentHTML("afterbegin",`
      <div class="sg-spectate-banner" data-testid="jk-spectate-banner">
        <span>\u{1F441}\uFE0F Spectating <b>${esc(Ot?.name||l[0].name)}</b> \xB7 Room ${esc(_)}</span>
        <button type="button" class="btn sm ghost" id="jkSpecLeaveBtn">Exit View</button>
      </div>
    `);const t=$("#jkSpecLeaveBtn",j);t&&(t.onclick=()=>j.close())}let Pe=null;if(st&&Ut&&typeof createInGameChatWidget=="function"){const t=document.createElement("div");t.className="jk-live-chat-host",Ut.appendChild(t),Pe=createInGameChatWidget({roomCode:_,gameId:"jackaroo",spectate:!0,quickLines:["Nice move! \u{1F525}","Swap now! \u{1F500}","Block them! \u{1F6E1}\uFE0F","GG! \u{1F44F}","Watch out! \u{1F60E}"],onMessage:e=>{e.system||se(0,e.text)}}),Pe.mount(t)}Ut&&Ut.addEventListener("pointerdown",()=>{!st&&!z&&yt&&!P&&Ke()},!0),j.onclose=()=>{P=!0,Vt(),vt(),clearTimeout(ee),Gt=null,clearTimeout(Te),clearTimeout(Oe),clearInterval(Yt),Xe(),$t&&$t.destroy(),Pe&&Pe.destroy(),!st&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"online"}),typeof QuickVoice<"u"&&QuickVoice.closePanel()},Ae(),lt(),yo()}