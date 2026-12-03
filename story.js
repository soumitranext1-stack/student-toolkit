"use strict";(function(){const Ie="sg_cc_unlocked_endings_v2",Pe="sg_cc_voice_lang";let ce="All",k="en",V=null,Y=null,de=null,q=null,ge=null,G=null,ie=null,ue=!1,we=[];try{const n=localStorage.getItem(Pe)||localStorage.getItem("sg_voice_lang");(n==="en"||n==="hi"||n==="bn")&&(k=n)}catch{}function J(){return window.StoryRules||null}function se(){return Array.isArray(window.STORIES_CATALOG)?window.STORIES_CATALOG:[]}function pe(n,o){const c=J();return c&&typeof c.buildChronicleSceneDataUri=="function"?c.buildChronicleSceneDataUri(n||"cover_divided",o||""):""}function fe(){return typeof auth<"u"&&auth&&auth.currentUser&&auth.currentUser.uid?String(auth.currentUser.uid):typeof uid<"u"?String(uid):"local_me"}function he(){return{uid:fe(),name:typeof me<"u"&&me&&me.name?String(me.name):"Aarav",avatar:typeof me<"u"&&me&&me.avatar?String(me.avatar):"av_b1",frame:typeof me<"u"&&me&&me.frame?String(me.frame):"none"}}function xe(){try{const n=localStorage.getItem(Ie),o=n?JSON.parse(n):{};return o&&typeof o=="object"?o:{}}catch{return{}}}function He(n,o){if(!n||!o)return;const c=xe(),t=Array.isArray(c[n])?c[n]:[];if(!t.includes(o)){t.push(o),c[n]=t;try{localStorage.setItem(Ie,JSON.stringify(c))}catch{}}}function be(){try{if(typeof BroadcastChannel<"u")return de||(de=new BroadcastChannel("sg_couple_chronicles_sync")),de}catch{}return null}function We(){we.forEach(n=>clearTimeout(n)),we=[]}const Q=(()=>{let n=null,o=null,c=null,t=[],a=0,s=!1,e=null;const y={monsoon_piano:{chords:[[146.83,220,261.63,329.63],[130.81,196,246.94,293.66],[116.54,174.61,220,261.63],[110,164.81,220,261.63]],rain:!0,filter:620,tempoMs:4200},mansion_velvet:{chords:[[130.81,196,246.94,311.13],[123.47,185,246.94,293.66],[110,164.81,220,293.66]],rain:!1,filter:740,tempoMs:4600},midnight_call:{chords:[[174.61,220,261.63,329.63],[146.83,220,261.63,349.23],[130.81,196,246.94,329.63]],rain:!0,filter:690,tempoMs:4400},heartbreak_tension:{chords:[[110,164.81,196,246.94],[98,146.83,196,233.08]],rain:!0,filter:460,tempoMs:3400},reunion_warmth:{chords:[[146.83,220,293.66,369.99],[164.81,246.94,329.63,392],[130.81,196,261.63,329.63]],rain:!0,filter:880,tempoMs:4300},ending_dawn:{chords:[[174.61,220,261.63,349.23],[196,246.94,293.66,392],[130.81,196,261.63,329.63]],rain:!1,filter:980,tempoMs:4700}};function u(){return s||typeof SFX<"u"&&typeof SFX.isMuted=="function"&&SFX.isMuted()}function l(){if(e&&typeof window<"u"){try{window.removeEventListener("pointerdown",e)}catch{}try{window.removeEventListener("keydown",e)}catch{}e=null}}function i(){if(u())return null;try{if(!n){const B=window.AudioContext||window.webkitAudioContext;if(!B)return null;n=new B}return n.state==="suspended"&&(n.resume().catch(()=>{}),!e&&typeof window<"u"&&(e=()=>{l(),n&&n.state==="suspended"&&!u()&&n.resume().catch(()=>{})},window.addEventListener("pointerdown",e,{once:!0,passive:!0}),window.addEventListener("keydown",e,{once:!0,passive:!0}))),o||(o=n.createGain(),o.gain.setValueAtTime(1e-4,n.currentTime),o.connect(n.destination)),n}catch{return null}}function R(){a&&(clearInterval(a),a=0),t.forEach(B=>{try{B.stop&&B.stop()}catch{}try{B.disconnect&&B.disconnect()}catch{}}),t=[]}function P(B){const v=y[B]?B:"monsoon_piano";if(u()){c=v,N(!1);return}if(c===v&&t.length>0&&a)return;const S=i();if(!S||!o){c=v;return}R(),c=v;const T=y[v],M=S.currentTime;if(o.gain.cancelScheduledValues(M),o.gain.setValueAtTime(Math.max(1e-4,o.gain.value||1e-4),M),o.gain.linearRampToValueAtTime(.072,M+.85),T.rain)try{const L=S.sampleRate*2,I=S.createBuffer(1,L,S.sampleRate),f=I.getChannelData(0);for(let w=0;w<L;w++)f[w]=(Math.random()*2-1)*.22;const d=S.createBufferSource();d.buffer=I,d.loop=!0;const C=S.createBiquadFilter();C.type="bandpass",C.frequency.value=920,C.Q.value=.72;const p=S.createGain();p.gain.value=.16,d.connect(C),C.connect(p),p.connect(o),d.start(M),t.push(d,C,p)}catch{}let X=0;const H=()=>{if(u()||!n||!o)return;const L=T.chords[X%T.chords.length];X++;const I=n.currentTime,f=T.tempoMs/1e3+.75;L.forEach((d,C)=>{try{const p=n.createOscillator(),w=n.createBiquadFilter(),b=n.createGain();p.type=C===0?"sine":"triangle",p.frequency.setValueAtTime(d,I),w.type="lowpass",w.frequency.setValueAtTime(T.filter,I),b.gain.setValueAtTime(1e-4,I),b.gain.linearRampToValueAtTime(C===0?.24:.11,I+1.15),b.gain.exponentialRampToValueAtTime(1e-4,I+f),p.connect(w),w.connect(b),b.connect(o),p.start(I),p.stop(I+f+.08),t.push(p,w,b),t.length>36&&t.splice(0,12)}catch{}})};H(),a=setInterval(H,T.tempoMs)}function N(B){if(R(),l(),n&&o)try{const v=n.currentTime;o.gain.cancelScheduledValues(v),o.gain.setValueAtTime(1e-4,v)}catch{}B!==!1&&(c=null)}function m(B){return s=!!B,s?N(!1):c&&P(c),s}function g(){return u()}return{startMood:P,stop:N,setMuted:m,isMuted:g}})();function Me(){try{typeof VoiceNarrator<"u"&&VoiceNarrator&&typeof VoiceNarrator.stop=="function"?VoiceNarrator.stop():typeof window<"u"&&window.speechSynthesis&&window.speechSynthesis.cancel()}catch{}}function re(n,o){if(ue&&!o||typeof SFX<"u"&&typeof SFX.isMuted=="function"&&SFX.isMuted()&&!o)return;const c=n&&(n[k]||n.en)||"";if(c){if(typeof VoiceNarrator<"u"&&VoiceNarrator&&typeof VoiceNarrator.speak=="function"){VoiceNarrator.speak({enText:n.en||c,hiSpoken:n.hi||c,bnSpoken:n.bn||c},{lang:k,force:!0,ignoreMute:!!o});return}try{if(!window.speechSynthesis||typeof SpeechSynthesisUtterance>"u")return;window.speechSynthesis.cancel();const t=new SpeechSynthesisUtterance(c),a={en:"en-IN",hi:"hi-IN",bn:"bn-IN"};t.lang=a[k]||"en-IN",t.rate=k==="en"?.98:.94;const s=window.speechSynthesis.getVoices()||[],e=t.lang.split("-")[0].toLowerCase(),y=s.find(u=>String(u.lang||"").toLowerCase()===t.lang.toLowerCase())||s.find(u=>String(u.lang||"").toLowerCase().startsWith(e));y&&(t.voice=y),window.speechSynthesis.speak(t)}catch{}}}function ke(n,o){if(!(!n||!n.id)&&typeof mpRooms<"u"&&Array.isArray(mpRooms)){const c=mpRooms.findIndex(t=>t&&t.id===n.id);o?c>=0&&mpRooms.splice(c,1):c>=0?mpRooms[c]=n:mpRooms.unshift(n);try{localStorage.setItem("sg_mp_rooms",JSON.stringify(mpRooms.slice(0,30)))}catch{}}}async function D(n){const o=J(),c=o?o.normalizeCoupleRoom(n):n;if(!c||!c.id)return null;c.updatedAt=Date.now(),c.entryCoins=0,ke(c,!1);try{const a=be();a&&a.postMessage({type:"cc_room_update",room:c})}catch{}if(typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online)try{await F.setDoc(F.doc(db,"game_rooms",c.id),c)}catch(a){console.warn("Couple Chronicles Firestore save warning:",a)}return c}async function Je(n){if(!n)return;ke({id:n},!0);try{const c=be();c&&c.postMessage({type:"cc_room_delete",roomId:n})}catch{}if(typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online)try{await F.deleteDoc(F.doc(db,"game_rooms",n))}catch{}}function U(){if(We(),typeof Y=="function")try{Y()}catch{}if(Y=null,V=null,ie=null,q){try{window.removeEventListener("storage",q)}catch{}q=null}if(typeof ge=="function"){try{ge()}catch{}ge=null}de&&(de.onmessage=null),Q.stop(!0),Me()}function Xe(){if(U(),G&&typeof G.close=="function"){const n=G;G=null;try{n.close()}catch{}}}function _e(n,o){return new Promise(c=>{const t=pe(n,o);if(!t)return c(null);let a=!1;const s=u=>{a||(a=!0,clearTimeout(e),c(u))},e=setTimeout(()=>s(null),2500),y=new Image;y.onload=()=>s(y),y.onerror=()=>s(null),y.src=t})}function Z(n,o,c){const t=String(o||"").split(/\s+/).filter(Boolean),a=[];let s="";for(let e=0;e<t.length;e++){const y=s?s+" "+t[e]:t[e];n.measureText(y).width>c&&s?(a.push(s),s=t[e]):s=y}return s&&a.push(s),a}async function je(n,o){const c=J();if(!c||!n||!o)return!1;const t=c.buildStoryBookData(n,o,k),a=1240,s=1754,e=[],y=await _e(t.artTheme||"cover_divided",`${t.partnerAName} & ${t.partnerBName}`),u=await _e(t.endingArtTheme||"courtyard_climax",t.endingTitle),l=document.createElement("canvas");l.width=a,l.height=s;const i=l.getContext("2d"),R=i.createLinearGradient(0,0,0,s);R.addColorStop(0,"#130e1f"),R.addColorStop(.55,"#1d1126"),R.addColorStop(1,"#0b0913"),i.fillStyle=R,i.fillRect(0,0,a,s),i.strokeStyle="rgba(216, 163, 93, 0.72)",i.lineWidth=4,i.strokeRect(48,48,a-96,s-96),i.strokeStyle="rgba(216, 163, 93, 0.28)",i.lineWidth=2,i.strokeRect(64,64,a-128,s-128),i.fillStyle="#d8a35d",i.font='700 24px "Plus Jakarta Sans", sans-serif',i.textAlign="center",i.fillText("COUPLE CHRONICLES  \xB7  PERSONALIZED STORY BOOK",a/2,128);const P=110,N=166,m=a-220,g=520;if(i.save(),i.beginPath(),i.rect(P,N,m,g),i.clip(),y)i.drawImage(y,P,N,m,g);else{const b=i.createLinearGradient(P,N,P+m,N+g);b.addColorStop(0,"#13223b"),b.addColorStop(1,"#431530"),i.fillStyle=b,i.fillRect(P,N,m,g)}const B=i.createLinearGradient(0,N+g*.5,0,N+g);B.addColorStop(0,"rgba(12, 9, 20, 0)"),B.addColorStop(1,"rgba(12, 9, 20, 0.85)"),i.fillStyle=B,i.fillRect(P,N,m,g),i.restore(),i.strokeStyle="rgba(216, 163, 93, 0.65)",i.lineWidth=3,i.strokeRect(P,N,m,g),i.fillStyle="#fdf8f2",i.font='800 46px "Plus Jakarta Sans", Georgia, serif';const v=Z(i,t.storyTitle,a-220);let S=765;v.slice(0,2).forEach(b=>{i.fillText(b,a/2,S),S+=58}),i.fillStyle="#fda4af",i.font='700 34px "Plus Jakarta Sans", sans-serif',i.fillText(`Starring  ${t.partnerAName}  &  ${t.partnerBName}`,a/2,S+20),i.fillStyle="rgba(246, 241, 234, 0.72)",i.font='600 22px "Plus Jakarta Sans", sans-serif',i.fillText(`${t.genre}  \xB7  Completed ${t.completedDate}`,a/2,S+62);const T=S+102;i.fillStyle="rgba(201, 51, 91, 0.16)",i.fillRect(130,T,a-260,140),i.strokeStyle="rgba(216, 163, 93, 0.65)",i.lineWidth=2,i.strokeRect(130,T,a-260,140),i.fillStyle="#fbbf24",i.font='700 21px "Plus Jakarta Sans", sans-serif',i.fillText(t.endingBadge.toUpperCase(),a/2,T+44),i.fillStyle="#fffbeb",i.font='800 34px "Plus Jakarta Sans", Georgia, serif';const M=Z(i,t.endingTitle,a-300);M.length<=1?i.fillText(t.endingTitle,a/2,T+100):(i.font='800 28px "Plus Jakarta Sans", Georgia, serif',i.fillText(M[0],a/2,T+86),i.fillText(M.slice(1).join(" ").slice(0,48),a/2,T+120)),i.textAlign="left",i.fillStyle="rgba(250, 245, 238, 0.92)",i.font='500 24px "Plus Jakarta Sans", sans-serif';const X=Z(i,t.endingSummary,a-260);let H=T+196;X.slice(0,8).forEach(b=>{i.fillText(b,130,H),H+=38}),i.textAlign="center",i.fillStyle="#d8a35d",i.font='700 21px "Plus Jakarta Sans", sans-serif',i.fillText(`Trust: ${t.trustScore}   \xB7   Courage: ${t.courageScore}   \xB7   Sacrifice: ${t.sacrificeScore}   \xB7   Family: ${t.statusScore}`,a/2,s-96),e.push({dataUrl:l.toDataURL("image/jpeg",.88),width:a,height:s});const L=4,I=Math.max(1,Math.ceil(t.chapters.length/L));for(let b=0;b<I;b++){const W=t.chapters.slice(b*L,(b+1)*L),x=document.createElement("canvas");x.width=a,x.height=s;const r=x.getContext("2d");r.fillStyle="#110e1c",r.fillRect(0,0,a,s),r.strokeStyle="rgba(216, 163, 93, 0.55)",r.lineWidth=3,r.strokeRect(48,48,a-96,s-96),b===0&&u&&(r.save(),r.globalAlpha=.18,r.drawImage(u,50,50,a-100,180),r.restore()),r.textAlign="left",r.fillStyle="#d8a35d",r.font='700 22px "Plus Jakarta Sans", sans-serif',r.fillText(`OUR LOVE STORY  \xB7  ${t.partnerAName} & ${t.partnerBName}`,104,122),r.fillStyle="#fdf8f2",r.font='800 38px "Plus Jakarta Sans", Georgia, serif',r.fillText(b===0?"Chapters & Choices Made Together":"Chapters (Continued)",104,178),r.strokeStyle="rgba(216, 163, 93, 0.35)",r.beginPath(),r.moveTo(104,206),r.lineTo(a-104,206),r.stroke();let h=258;W.forEach(A=>{r.fillStyle="rgba(255, 255, 255, 0.04)",r.fillRect(96,h-34,a-192,306),r.strokeStyle="rgba(255, 255, 255, 0.1)",r.lineWidth=1.5,r.strokeRect(96,h-34,a-192,306);const O=A.splitPartnerBTitle?`Chapter ${A.index}: ${A.title}  /  ${A.splitPartnerBTitle}`:`Chapter ${A.index}: ${A.title}`;r.fillStyle="#f6d598",r.font='800 23px "Plus Jakarta Sans", sans-serif';const j=Z(r,O,a-252)[0]||O;r.fillText(j,124,h+4),r.fillStyle="#93c5fd",r.font='700 19px "Plus Jakarta Sans", sans-serif';const te=Z(r,`${t.partnerAName}: ${A.choiceA}`,a-252)[0]||"";r.fillText(te,124,h+48),r.fillStyle="#fda4af",r.font='700 19px "Plus Jakarta Sans", sans-serif';const le=Z(r,`${t.partnerBName}: ${A.choiceB}`,a-252)[0]||"";r.fillText(le,124,h+84),r.fillStyle="rgba(246, 241, 234, 0.88)",r.font='500 19px "Plus Jakarta Sans", sans-serif';const ve=Z(r,A.outcome,a-252);let ne=h+128;ve.slice(0,4).forEach(Te=>{r.fillText(Te,124,ne),ne+=32}),h+=336}),r.textAlign="center",r.fillStyle="rgba(216, 163, 93, 0.72)",r.font='600 20px "Plus Jakarta Sans", sans-serif',r.fillText(`Study Game \xB7 Couple Chronicles   \u2014   Page ${b+2} of ${I+1}`,a/2,s-88),e.push({dataUrl:x.toDataURL("image/jpeg",.88),width:a,height:s})}const f=c.buildPdfFromJpegPages(e),d=new Blob([f],{type:"application/pdf"}),C=URL.createObjectURL(d),p=`${t.partnerAName}-${t.partnerBName}`.replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"")||"Couple",w=document.createElement("a");return w.href=C,w.download=`Velvet-and-Rain-${p}.pdf`,document.body.appendChild(w),w.click(),setTimeout(()=>{try{w.remove()}catch{}try{URL.revokeObjectURL(C)}catch{}},1500),!0}function Be(n){return n?typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"couple_chronicles",roomCode:n.code,roomId:n.id,mode:n.storyId||n.subMode||""}):`?room=${encodeURIComponent(n.code)}&rid=${encodeURIComponent(n.id)}&game=couple_chronicles&mode=${encodeURIComponent(n.storyId||"")}`:""}function Fe(n,o){if(!n)return;const c=Be(n),t=o&&o.title||n.tierLabel||"Couple Chronicles",a=`\u{1F4D6} Join Couple Chronicles: "${t}"! Room Code: ${n.code} ${c}`;typeof sendWorldMsg=="function"&&sendWorldMsg(a,{type:"game_invite",gameId:"couple_chronicles",gameName:`Couple Chronicles \xB7 ${t}`,roomCode:n.code,roomId:n.id,mode:n.storyId||"",stake:0,url:c}),typeof playSfx=="function"&&playSfx("chatSend"),typeof toast=="function"&&toast(`Invite shared to World Chat (${n.code})`)}function Ee(n,o){if(!n||typeof modal!="function")return;const c=Be(n),t=o&&o.title||n.tierLabel||"Couple Chronicles",a=new Set(typeof me<"u"&&Array.isArray(me?.friends)?me.friends:[]),s=fe(),e=(typeof getRealOnlinePlayers=="function"?getRealOnlinePlayers({excludeSelf:!0}):typeof allUsers=="function"?allUsers().filter(u=>u&&u.uid!==s):[]).filter(u=>u&&u.uid&&u.uid!==s).sort((u,l)=>(a.has(l.uid)?1:0)-(a.has(u.uid)?1:0)).slice(0,24),y=modal(`Invite Partner \xB7 ${esc(n.code)}`,`
      <div class="wrl-inv-modal">
        <div class="wrl-inv-share-row">
          <button type="button" class="btn ok sm" id="ccModCopyLink">Copy Link</button>
          <button type="button" class="btn ghost sm" id="ccModCopyCode">Copy Code</button>
          <button type="button" class="btn gold sm" id="ccModWorld">World Chat</button>
        </div>
        <div class="wrl-inv-sub">Send DM Invite to Partner</div>
        <div class="wrl-inv-list">
          ${e.length?e.map(u=>{const l=a.has(u.uid),i=typeof isUserOnline=="function"?isUserOnline(u):!!u.online;return`
              <div class="wrl-inv-row">
                <div class="wrl-inv-user">
                  <span class="sg-av-presence-wrap">${typeof av=="function"?av(u,36):""}${i?'<span class="sg-online-dot sm"></span>':""}</span>
                  <div class="wrl-inv-meta">
                    <b>${esc(u.name||"Player")}</b>
                    <small>${l?"Friend \xB7 ":""}${i?"Online now":"Active recently"}</small>
                  </div>
                </div>
                <button type="button" class="btn sm ok" data-cc-dm="${esc(u.uid)}">Send DM</button>
              </div>
            `}).join(""):'<div class="wrl-inv-empty">No other players online right now \u2014 copy the Invite Link or post to World Chat.</div>'}
        </div>
      </div>
    `);$("#ccModCopyLink",y).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(c,"Invite Link");else{try{navigator.clipboard?.writeText(c)}catch{}toast("Invite link copied!")}},$("#ccModCopyCode",y).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(n.code,"Room Code");else{try{navigator.clipboard?.writeText(n.code)}catch{}toast(`Copied ${n.code}`)}},$("#ccModWorld",y).onclick=()=>{Fe(n,o),y.close()},$$("[data-cc-dm]",y).forEach(u=>{u.onclick=()=>{const l=e.find(i=>i.uid===u.dataset.ccDm);l&&(typeof sendUniversalRoomInviteToDm=="function"&&sendUniversalRoomInviteToDm(l,{gameId:"couple_chronicles",gameName:`Couple Chronicles \xB7 ${t}`,roomCode:n.code,roomId:n.id,mode:n.storyId||"",stake:0}),u.textContent="Sent \u2713",u.disabled=!0,typeof playSfx=="function"&&playSfx("chatSend"),toast(`Couple Chronicle invite sent to ${l.name}`))}})}function ee(n){const o=J(),c=n||{};if(typeof window.guardVrBeforeGameLaunch=="function"&&window.guardVrBeforeGameLaunch("Couple Chronicles",()=>{ee({...c,bypassVrGuard:!0})},c))return null;const t=c.story||(typeof window.getChronicleStoryById=="function"?window.getChronicleStoryById(c.storyId):se()[0]);if(!o||!t)return null;U();const a=c.playMode==="coop"&&c.room&&c.room.id;let s=a?o.normalizeCoupleRoom(c.room):null,e=a&&s.storyState?s.storyState:o.createStorySessionState(t,{playMode:a?"coop":"solo_duo",partnerAName:c.partnerAName||he().name,partnerBName:c.partnerBName||"Meera"});const y=fe(),u=a?s.hostUid===y?"A":"B":"A";let l="A",i="",R="",P="",N="",m=0,g=!1;const B=o.pickLangText(t.titleLocalized||t.title,k,e.partnerAName,e.partnerBName),v=openFullScreenGameView({gameId:"couple_chronicles_reader",title:B,subMeta:a?`Room ${s.code} \xB7 Partner ${u}`:"Solo / Test Duo",statusText:"Story Live",statusTone:"turn",themeClass:"gfs-theme-chronicles",html:`
        <div class="cc-reader-wrap" id="ccReaderWrap" data-testid="cc-story-reader">
          <div class="cc-scene-backdrop" aria-hidden="true">
            <img class="cc-bg-layer" id="ccBg0" alt="">
            <img class="cc-bg-layer" id="ccBg1" alt="">
            <div class="cc-bg-scrim"></div>
            <div class="cc-atmo-layer" id="ccAtmoLayer"></div>
          </div>
          <div id="ccConnSlot"></div>
          <div class="cc-reader-content" id="ccReaderContent"></div>
        </div>
      `,onClose:()=>{U(),G===v&&(G=null),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity(),Ne()}});G=v,ie="reader",a&&(V=s.id);function S(f,d,C){const p=$("#ccBg0",v),w=$("#ccBg1",v),b=$("#ccAtmoLayer",v);b&&(b.className="cc-atmo-layer "+(d?"fx-"+d:"fx-rain-fog"));const W=`${f||"cover_divided"}|${C||""}`;if(W===N||!p||!w)return;N=W,m=m===0?1:0;const x=m===0?p:w,r=m===0?w:p,h=pe(f||"cover_divided",C||"");h&&(x.src=h,x.classList.add("active"),r.classList.remove("active"))}function T(f,d){return d?{en:`${o.pickLangText(d.title,"en",e.partnerAName,e.partnerBName)}. ${o.pickLangText(d.epilogue,"en",e.partnerAName,e.partnerBName)}`,hi:`${o.pickLangText(d.title,"hi",e.partnerAName,e.partnerBName)}\u0964 ${o.pickLangText(d.epilogue,"hi",e.partnerAName,e.partnerBName)}`,bn:`${o.pickLangText(d.title,"bn",e.partnerAName,e.partnerBName)}\u0964 ${o.pickLangText(d.epilogue,"bn",e.partnerAName,e.partnerBName)}`}:f?{en:`${o.pickLangText(f.title,"en",e.partnerAName,e.partnerBName)}. ${o.pickLangText(f.narration,"en",e.partnerAName,e.partnerBName)} ${f.dialogue?o.pickLangText(f.dialogue.line,"en",e.partnerAName,e.partnerBName):""}`,hi:`${o.pickLangText(f.title,"hi",e.partnerAName,e.partnerBName)}\u0964 ${o.pickLangText(f.narration,"hi",e.partnerAName,e.partnerBName)} ${f.dialogue?o.pickLangText(f.dialogue.line,"hi",e.partnerAName,e.partnerBName):""}`,bn:`${o.pickLangText(f.title,"bn",e.partnerAName,e.partnerBName)}\u0964 ${o.pickLangText(f.narration,"bn",e.partnerAName,e.partnerBName)} ${f.dialogue?o.pickLangText(f.dialogue.line,"bn",e.partnerAName,e.partnerBName):""}`}:null}function M(){const f=Q.isMuted()&&ue;return`
        <div class="cc-toolbar" role="toolbar" aria-label="Story Language and Audio Controls">
          <div class="cc-lang-seg" role="group" aria-label="Narration Language">
            ${["en","hi","bn"].map(d=>`
              <button type="button" class="cc-lang-btn ${k===d?"on":""}" data-cc-lang="${d}" data-testid="cc-lang-${d}" aria-pressed="${k===d?"true":"false"}">
                ${d.toUpperCase()}
              </button>
            `).join("")}
          </div>
          <div class="cc-audio-actions">
            <button type="button" class="cc-tool-btn" id="ccReplayVoiceBtn" data-testid="cc-replay-voice" aria-label="Replay Voice Narration">\u21BA Replay Voice</button>
            <button type="button" class="cc-tool-btn ${f?"is-off":""}" id="ccToggleAudioBtn" data-testid="cc-mute-audio" aria-pressed="${f?"true":"false"}">
              ${f?"\u{1F507} Muted":"\u{1F50A} Audio On"}
            </button>
          </div>
        </div>
      `}function X(f,d){$$("[data-cc-lang]",f).forEach(w=>{w.onclick=()=>{const b=w.dataset.ccLang;if(!(!b||b===k)){k=b;try{localStorage.setItem(Pe,k)}catch{}typeof playSfx=="function"&&playSfx("tap"),L(!0)}}});const C=$("#ccReplayVoiceBtn",f);C&&(C.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),d&&re(d,!0)});const p=$("#ccToggleAudioBtn",f);p&&(p.onclick=()=>{const w=!(Q.isMuted()&&ue);ue=w,!w&&typeof SFX<"u"&&typeof SFX.isMuted=="function"&&SFX.isMuted()&&typeof SFX.setMuted=="function"&&SFX.setMuted(!1),Q.setMuted(w),w?Me():d&&re(d,!1),L(!1)})}function H(){const f=(v&&v.closest?v.closest(".gfs-stage-scroll"):null)||document.querySelector("#gameFsRoot .gfs-stage-scroll");f&&(f.scrollTop=0,requestAnimationFrame(()=>{f.scrollTop=0}))}function L(f){const d=$("#ccReaderContent",v);if(!d||!e)return;if(e.completed){const _=t.endings&&e.endingId&&t.endings[e.endingId]||Object.values(t.endings)[0];He(t.id,e.endingId);const oe=(xe()[t.id]||[]).length,K=Object.keys(t.endings||{}).length||4,Se=window.CHRONICLE_MEMORY_LABELS||{},z=Array.isArray(e.memoriesFound)?e.memoriesFound:[];S(_.artTheme||"courtyard_climax","rain-embers",o.pickLangText(_.title,k,e.partnerAName,e.partnerBName)),Q.startMood("ending_dawn");const E="ENDING_"+e.endingId,$e=Q.isMuted()&&ue,ye=`${E}|${k}|${$e?1:0}|${e.partnerAName}|${e.partnerBName}`,Re=T(null,_),Le=i!==E;if(Le?(i=E,R=E,typeof playSfx=="function"&&playSfx("endingReveal"),re(Re,!1)):f&&re(Re,!0),v.setStatus("Ending Unlocked","win"),!Le&&P===ye)return;P=ye;const Ye=z.length?z.map(ae=>o.pickLangText(Se[ae]||ae,k,e.partnerAName,e.partnerBName)).join(" \xB7 "):"A quiet journey carried in your hearts";d.innerHTML=`
          ${M()}
          <div class="cc-stage-window cc-stage-window-compact"></div>
          <div class="cc-ending-card" data-testid="cc-ending-screen">
            <div class="cc-ending-kicker" data-testid="cc-ending-badge">${esc(o.pickLangText(_.badge,k,e.partnerAName,e.partnerBName))} \xB7 ${oe}/${K} Unlocked</div>
            <h2 class="cc-ending-title" data-testid="cc-ending-title">${esc(o.pickLangText(_.title,k,e.partnerAName,e.partnerBName))}</h2>
            <div class="cc-ending-names">${esc(e.partnerAName)} &amp; ${esc(e.partnerBName)}</div>
            <p class="cc-ending-epilogue">${esc(o.pickLangText(_.epilogue,k,e.partnerAName,e.partnerBName))}</p>
            <div class="cc-ending-metrics cc-ending-metrics-4">
              <div class="cc-ending-metric"><b>${e.trustScore||0}</b><small>Trust</small></div>
              <div class="cc-ending-metric"><b>${e.courageScore||0}</b><small>Courage</small></div>
              <div class="cc-ending-metric"><b>${e.sacrificeScore||0}</b><small>Sacrifice</small></div>
              <div class="cc-ending-metric"><b>${e.statusScore||0}</b><small>Family</small></div>
            </div>
            <div class="cc-ending-clues"><b>Moments Kept:</b> ${esc(Ye)}</div>
            <div class="cc-pdf-name-row">
              <label class="cc-pdf-name-field">
                <span>Partner A (Boy)</span>
                <input id="ccPdfNameA" maxlength="28" value="${esc(e.partnerAName)}" aria-label="Partner A name for PDF Story Book">
              </label>
              <label class="cc-pdf-name-field">
                <span>Partner B (Girl)</span>
                <input id="ccPdfNameB" maxlength="28" value="${esc(e.partnerBName)}" aria-label="Partner B name for PDF Story Book">
              </label>
            </div>
            <div class="cc-ending-actions">
              <button type="button" class="cc-btn-gold" id="ccDownloadPdfBtn" data-testid="cc-download-pdf">Download Story Book PDF</button>
              <button type="button" class="cc-btn-crimson" id="ccReplayStoryBtn" data-testid="cc-replay-story">Replay for Another Ending</button>
            </div>
          </div>
        `,X(d,Re),$("#ccDownloadPdfBtn",d).onclick=async ae=>{const Ce=ae.currentTarget,Ve=String($("#ccPdfNameA",d)?.value||e.partnerAName).trim()||e.partnerAName,Ge=String($("#ccPdfNameB",d)?.value||e.partnerBName).trim()||e.partnerBName;e.partnerAName=Ve,e.partnerBName=Ge,Ce.disabled=!0,Ce.textContent="Generating PDF\u2026";try{await je(t,e),typeof playSfx=="function"&&playSfx("clueFound"),typeof toast=="function"&&toast(`Story Book PDF saved for ${Ve} & ${Ge}!`)}catch(Ke){console.warn("PDF generation error:",Ke),typeof toast=="function"&&toast("Could not generate PDF right now")}finally{Ce.disabled=!1,Ce.textContent="Download Story Book PDF"}},$("#ccReplayStoryBtn",d).onclick=async()=>{typeof playSfx=="function"&&playSfx("tap");const ae=o.createStorySessionState(t,{playMode:a?"coop":"solo_duo",partnerAName:e.partnerAName,partnerBName:e.partnerBName});e=ae,l="A",i="",R="",P="",a&&s&&(s.storyState=ae,await D(s)),L(!0)},Le&&H();return}a||(e.pendingChoices.A?e.pendingChoices.B||(l="B"):l="A");const C=a?u:l,p=o.getSceneForRole(t,e,C);if(!p)return;const w=o.getChoicesForRole(p,C),b=e.pendingChoices?e.pendingChoices[C]:null,W=C==="A"?"B":"A",x=W==="A"?e.partnerAName:e.partnerBName,r=C==="A"?e.partnerAName:e.partnerBName,h=e.pendingChoices?e.pendingChoices[W]:null;S(p.artTheme||"cover_divided",p.fx,o.pickLangText(p.title,k,e.partnerAName,e.partnerBName)),Q.startMood(p.bgm||"monsoon_piano");const A=T(p,null),O=`${p.id}_${C}_${e.stepIndex}`,j=`${p.id}_${e.stepIndex}`,te=i!==O,le=R!==j;P="",te&&(i=O),le?(R=j,typeof playSfx=="function"&&playSfx(p.sfx||"sceneOpen"),re(A,!1)):f&&re(A,!0);const ve=p.totalChapters||7;v.setStatus(`Ch. ${p.chapterNo||e.stepIndex+1}/${ve}`,p.isSplit?"warn":"turn"),v.setSubMeta(a?`Room ${s.code} \xB7 Partner ${u} (${r})`:`Solo Duo \xB7 ${r} (Partner ${C})`);let ne="";b&&!h?ne=`<span class="cc-sync-msg waiting" data-testid="cc-waiting-partner">Choice locked \xB7 Waiting for ${esc(x)}\u2026</span>`:!b&&h?ne=`<span class="cc-sync-msg" data-testid="cc-partner-locked">${esc(x)} locked choice \u2014 now ${esc(r)}\u2019s turn</span>`:ne='<span class="cc-sync-msg">Both partners choose from their worlds</span>';const Te=p.isSplit?`<div class="cc-split-banner" data-testid="cc-split-banner"><span>SPLIT WORLD \xB7 ${C==="A"?"Partner A (Struggle & Rain)":"Partner B (Mansion & Walls)"}</span><span>${esc(x)} faces their own choice</span></div>`:p.isReunion?`<div class="cc-split-banner is-reunion" data-testid="cc-reunion-banner"><span>REUNION SCENE</span><span>${esc(e.partnerAName)} &amp; ${esc(e.partnerBName)} face to face</span></div>`:"",ze=e.lastOutcome&&e.lastOutcome.text?`<div class="cc-outcome-toast-card" data-testid="cc-last-outcome">${esc(o.pickLangText(e.lastOutcome.text,k,e.partnerAName,e.partnerBName))}</div>`:"";d.innerHTML=`
        ${M()}
        <div class="cc-scene-meta-strip">
          <span>Chapter ${p.chapterNo||e.stepIndex+1} of ${ve}</span>
          <span>Trust ${e.trustScore||0} \xB7 Courage ${e.courageScore||0} \xB7 Sacrifice ${e.sacrificeScore||0} \xB7 Family ${e.statusScore||0}</span>
        </div>
        ${Te}
        <div class="cc-stage-window">${ze}</div>
        <article class="cc-story-card" data-testid="cc-scene-card" data-scene-id="${esc(p.id)}">
          <div class="cc-location-kicker">${esc(o.pickLangText(p.location,k,e.partnerAName,e.partnerBName))}</div>
          <h2 class="cc-scene-title" data-testid="cc-scene-title">${esc(o.pickLangText(p.title,k,e.partnerAName,e.partnerBName))}</h2>
          <p class="cc-narration-text" data-testid="cc-scene-narration">${esc(o.pickLangText(p.narration,k,e.partnerAName,e.partnerBName))}</p>
          ${p.dialogue?`
            <div class="cc-dialogue-box">
              <span class="cc-dialogue-speaker">${esc(o.pickLangText(p.dialogue.speaker,k,e.partnerAName,e.partnerBName))}</span>
              <p class="cc-dialogue-line">${esc(o.pickLangText(p.dialogue.line,k,e.partnerAName,e.partnerBName))}</p>
            </div>
          `:""}
          <div class="cc-partner-status-row">
            <span class="cc-role-label">Partner ${C}: ${esc(r)}</span>
            ${ne}
          </div>
          <div class="cc-choices-list" data-testid="cc-choices-list">
            ${w.map((_,oe)=>{const K=b===_.id;return`
                <button type="button" class="cc-choice-btn ${K?"is-locked":""}" data-cc-choice="${esc(_.id)}" data-testid="cc-choice-${oe}" ${b?"disabled":""}>
                  <span class="cc-choice-main">${K?"\u2713 ":""}${esc(o.pickLangText(_.label,k,e.partnerAName,e.partnerBName))}</span>
                  ${_.hint?`<span class="cc-choice-hint">${esc(o.pickLangText(_.hint,k,e.partnerAName,e.partnerBName))}</span>`:""}
                </button>
              `}).join("")}
          </div>
        </article>
      `,X(d,A),te&&H(),$$("[data-cc-choice]",d).forEach(_=>{_.onclick=async()=>{if(g||b)return;const oe=_.dataset.ccChoice;if(!oe)return;if(g=!0,typeof playSfx=="function"&&playSfx("choiceLock"),a&&I.set(Number(e.stepIndex||0),oe),a&&s&&typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online&&typeof F.getDoc=="function")try{const z=await F.getDoc(F.doc(db,"game_rooms",s.id));if(z&&z.exists()){const E=o.normalizeCoupleRoom({id:z.id,...z.data()});if(E&&E.storyState){const $e=Number(E.storyState.stepIndex||0),ye=Number(e.stepIndex||0);if($e>ye||E.storyState.completed){s=E,e=E.storyState,g=!1,L(!1);return}$e===ye&&(s=E,e=E.storyState)}}}catch{}const K=o.lockPartnerChoice(t,e,C,oe);if(!K.ok){g=!1;return}if(e=K.state,K.resolved&&e.lastOutcome&&e.lastOutcome.sfx&&typeof playSfx=="function"){const Se=e.lastOutcome.sfx,z=setTimeout(()=>{ie==="reader"&&playSfx(Se)},120);we.push(z)}a&&s&&(s.storyState=e,await D(s)),g=!1,L(!1)}})}const I=new Map;if(a&&s){const f=async x=>{if(!x||x.id!==V||ie!=="reader")return;const r=o.normalizeCoupleRoom(x);if(r){if(s=r,r.status==="closed"){U(),v.close(),typeof toast=="function"&&toast("Story session ended by Host");return}if(r.storyState){const h=r.storyState,A=Number(h.stepIndex||0),O=I.get(A),j=u==="A"?"B":"A",te=h.pendingChoices||{A:null,B:null};if(!h.completed&&O&&!te[u]&&te[j]){const le=o.lockPartnerChoice(t,h,u,O);if(le.ok){e=le.state,s.storyState=e,L(!1),await D(s);return}}if(!h.completed&&A<Number(e.stepIndex||0))return;e=h,L(!1)}}};let d=!1;const C=()=>{const x=$("#ccConnSlot",v);if(!x)return;const r=window.PvpSyncRules,h=typeof navigator>"u"?!0:navigator.onLine!==!1,A=r&&typeof r.evaluateConnectionState=="function"?r.evaluateConnectionState({online:h,snapshotError:d,roomStatus:s&&s.status||"playing"}):{status:h?d?"reconnecting":"connected":"offline",healthy:h&&!d,title:h?"Sync Interrupted":"Connection Lost",detail:h?"Reconnecting to partner room\u2026":"Connection lost. Waiting to reconnect with your partner (no bot takeover).",showRejoin:!0};if(A.healthy){x.innerHTML="";return}x.innerHTML=`
          <div class="pvp-conn-banner is-${esc(A.status)}" data-testid="pvp-connection-banner" role="status" aria-live="polite" style="position:relative;z-index:12;margin:8px 12px 0">
            <div class="pvp-conn-text">
              <span class="pvp-conn-dot"></span>
              <span><b>${esc(A.title||"Reconnecting")}</b>${A.detail?` \u2014 ${esc(A.detail)}`:""}</span>
            </div>
            <div class="pvp-conn-acts">
              ${A.showRejoin?'<button type="button" class="btn sm ok" id="ccReconnBtn">Reconnect</button>':""}
              <button type="button" class="btn sm ghost" id="ccLeaveConnBtn">Leave</button>
            </div>
          </div>
        `;const O=$("#ccReconnBtn",x);O&&(O.onclick=()=>p(!0));const j=$("#ccLeaveConnBtn",x);j&&(j.onclick=()=>v.close())},p=async x=>{if(typeof Y=="function"){try{Y()}catch{}Y=null}if(typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online&&typeof F.onSnapshot=="function"){if(x&&typeof F.getDoc=="function")try{const h=await F.getDoc(F.doc(db,"game_rooms",s.id));h&&h.exists()&&(d=!1,f({id:h.id,...h.data()}))}catch{d=!0}Y=F.onSnapshot(F.doc(db,"game_rooms",s.id),h=>{d=!1,C(),h&&h.exists()&&f({id:h.id,...h.data()})},()=>{d=!0,C()})}C()};p(!1);const w=()=>{d=!1,p(!0)},b=()=>{C()};window.addEventListener("online",w),window.addEventListener("offline",b),ge=()=>{window.removeEventListener("online",w),window.removeEventListener("offline",b)};const W=be();W&&(W.onmessage=x=>{const r=x&&x.data;r&&r.type==="cc_room_update"&&r.room&&r.room.id===V&&f(r.room)}),q=x=>{if(!(x.key!=="sg_mp_rooms"||!x.newValue))try{const r=JSON.parse(x.newValue),h=Array.isArray(r)?r.find(A=>A&&A.id===V):null;h&&f(h)}catch{}},window.addEventListener("storage",q)}return L(!1),v}function Ae(n,o){const c=J();if(!c||!n||typeof window.guardVrBeforeGameLaunch=="function"&&window.guardVrBeforeGameLaunch("Couple Chronicles Lobby",()=>{Ae(n,{...o||{},bypassVrGuard:!0})},o))return null;U();let t=c.normalizeCoupleRoom(n);const a=typeof window.getChronicleStoryById=="function"?window.getChronicleStoryById(t.storyId||t.subMode):se()[0];if(!a)return null;V=t.id,ie="lobby";let s=!1,e=!1,y=!1,u=!1;const l=openFullScreenGameView({gameId:"couple_chronicles_lobby",title:"Couple Chronicles",subMeta:`${a.title} \xB7 ${t.code}`,statusText:"Waiting Lobby",statusTone:"turn",themeClass:"gfs-theme-chronicles",html:`<div class="cc-lobby-shell" id="ccLobbyShell" data-testid="cc-couple-lobby" data-room-code="${esc(t.code)}"></div>`,onClose:()=>{U(),G===l&&(G=null)}});G=l;const i=()=>{const m=$("#ccLobbyShell",l);if(!m||!t)return;const g=fe(),B=t.hostUid===g,v=t.seats[0],S=t.seats[1],T=!!(S&&S.kind!=="empty"&&S.uid),M=c.canStartCoupleStory(t);l.setSubMeta(`${t.code} \xB7 ${T?"2/2":"1/2"} Seated`),l.setStatus(M.ok?"Ready!":"Waiting\u2026",M.ok?"win":"turn");const X=typeof av=="function"?av({avatar:v.avatar||"av_b1",frame:v.frame||"none",name:v.name},52):`<div class="wrl-av-fallback">${esc((v.name||"A").slice(0,1))}</div>`,H=T&&typeof av=="function"?av({avatar:S.avatar||"av_g2",frame:S.frame||"none",name:S.name},52):"",L=pe(a.artTheme||"cover_divided",a.title);m.innerHTML=`
        <div class="cc-lobby-hero">
          <img src="${L}" alt="${esc(a.title)}">
          <div class="cc-lobby-hero-inner">
            <div>
              <div class="cc-meta-line">${esc(a.genre)} <span class="cc-meta-sep">\xB7</span> ${esc(a.duration)} <span class="cc-meta-sep">\xB7</span> 2-Partner Love Story</div>
              <b style="font-size:17px;display:block;margin-top:3px">${esc(a.title)}</b>
            </div>
            <div class="cc-lobby-code-box">
              <small style="display:block;font-size:11px;color:rgba(246,241,234,0.72)">ROOM CODE</small>
              <span class="cc-lobby-code" data-testid="cc-room-code">${esc(t.code)}</span>
            </div>
          </div>
        </div>

        <div class="cc-share-grid">
          <button type="button" class="btn sm ok" id="ccCopyLinkBtn" data-testid="cc-copy-link">Copy Link</button>
          <button type="button" class="btn sm ghost" id="ccCopyCodeBtn" data-testid="cc-copy-code">Copy Code</button>
          <button type="button" class="btn sm gold" id="ccSendDmBtn" data-testid="cc-send-dm">Send in DM</button>
          <button type="button" class="btn sm ghost" id="ccWorldShareBtn" data-testid="cc-share-world">World Chat</button>
        </div>

        <div class="cc-couple-seats" data-testid="cc-couple-seats">
          <div class="cc-seat-card is-host" data-testid="cc-seat-0">
            <div class="cc-seat-top">
              <span>Seat 1 \xB7 Boy</span>
              <span class="cc-seat-role">Partner A \xB7 HOST</span>
            </div>
            <div>${X}</div>
            <b class="cc-seat-name">${esc(v.name||"Partner A")}</b>
            <span class="cc-seat-state host">HOST READY</span>
          </div>

          ${T?`
            <div class="cc-seat-card ${S.ready?"is-ready":""}" data-testid="cc-seat-1">
              <div class="cc-seat-top">
                <span>Seat 2 \xB7 Girl</span>
                <span class="cc-seat-role">Partner B</span>
              </div>
              <div>${H}</div>
              <b class="cc-seat-name">${esc(S.name||"Partner B")}</b>
              <span class="cc-seat-state ${S.ready?"ready":""}" data-testid="cc-seat-1-state">
                ${S.ready?"\u2713 READY":"Not Ready"}
              </span>
            </div>
          `:`
            <button type="button" class="cc-seat-card is-empty" id="ccEmptyPartnerBtn" data-testid="cc-seat-1-empty" aria-label="Empty Seat 2 \u2014 Invite Partner">
              <div class="cc-seat-top">
                <span>Seat 2 \xB7 Girl</span>
                <span class="cc-seat-role">Partner B</span>
              </div>
              <div class="cc-empty-circle" aria-hidden="true">+</div>
              <b class="cc-seat-name">Empty Slot</b>
              <span class="cc-seat-state">+ Invite Partner</span>
            </button>
          `}
        </div>

        <div class="cc-lobby-dock">
          <div class="cc-dock-hint" data-testid="cc-lobby-hint">
            ${B?esc(M.message):S&&S.ready?"\u2713 You are READY! Waiting for Partner A to start the story\u2026":"Tap Ready so Partner A can begin the story"}
          </div>
          ${B?`
            <button type="button" class="cc-btn-crimson" id="ccStartStoryBtn" data-testid="cc-start-story-btn" ${M.ok?"":"disabled"}>
              \u25B6 Start Story
            </button>
            <div class="cc-dock-sub">
              <button type="button" class="btn ghost sm" id="ccSoloDuoBtn" data-testid="cc-lobby-solo-duo">Solo / Test Duo</button>
              <button type="button" class="btn red sm" id="ccCloseLobbyBtn" data-testid="cc-close-lobby">Close Room</button>
            </div>
          `:`
            <button type="button" class="btn ${S&&S.ready?"ghost":"ok"} full" style="min-height:48px;font-weight:800" id="ccPartnerReadyBtn" data-testid="cc-partner-ready-btn">
              ${S&&S.ready?"\u2713 READY (Tap to Cancel)":"\u2713 Ready"}
            </button>
            <div class="cc-dock-sub">
              <span></span>
              <button type="button" class="btn red sm" id="ccLeaveLobbyBtn" data-testid="cc-leave-lobby">Leave Room</button>
            </div>
          `}
        </div>
      `;const I=Be(t);$("#ccCopyLinkBtn",m).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(I,"Invite Link");else{try{navigator.clipboard?.writeText(I)}catch{}toast("Invite link copied!")}typeof playSfx=="function"&&playSfx("tap")},$("#ccCopyCodeBtn",m).onclick=()=>{if(typeof copyTextClean=="function")copyTextClean(t.code,"Room Code");else{try{navigator.clipboard?.writeText(t.code)}catch{}toast(`Copied ${t.code}`)}typeof playSfx=="function"&&playSfx("tap")},$("#ccSendDmBtn",m).onclick=()=>Ee(t,a),$("#ccWorldShareBtn",m).onclick=()=>Fe(t,a);const f=$("#ccEmptyPartnerBtn",m);f&&(f.onclick=()=>Ee(t,a)),B?($("#ccStartStoryBtn",m).onclick=async()=>{if(s)return;const d=c.startCoupleStoryRoom(t,a,g);if(!d.ok)return toast(d.message||"Partner B must be Ready first");s=!0,t=d.room,await D(t),s=!1,e=!0,ee({playMode:"coop",room:t,story:a})},$("#ccSoloDuoBtn",m).onclick=async()=>{e=!0,t.status="closed",D(t).catch(()=>{}),De(a)},$("#ccCloseLobbyBtn",m).onclick=async()=>{if(s)return;s=!0,e=!0,t.status="closed",await D(t);const d=t.id;setTimeout(()=>Je(d),1500),U(),l.close(),typeof toast=="function"&&toast("Couple room closed"),s=!1}):($("#ccPartnerReadyBtn",m).onclick=async()=>{if(s)return;const d=c.togglePartnerReady(t,g);d.ok&&(s=!0,t=d.room,typeof playSfx=="function"&&playSfx(d.ready?"win":"tap"),i(),await D(t),s=!1)},$("#ccLeaveLobbyBtn",m).onclick=async()=>{if(s)return;s=!0,e=!0;const d=c.leaveCoupleSeat(t,g);d.ok&&await D(d.room),U(),l.close(),typeof toast=="function"&&toast("Left Couple room"),s=!1})},R=m=>{if(e||!m||m.id!==V||ie!=="lobby")return;const g=c.normalizeCoupleRoom(m);if(g){if(t=g,ke(g,!1),g.status==="closed"||g.status==="finished"){e=!0,U(),l.close(),typeof toast=="function"&&toast("Host closed the story room");return}if(g.status==="playing"){e=!0,ee({playMode:"coop",room:g,story:a});return}i()}};typeof F<"u"&&F&&typeof db<"u"&&db&&typeof online<"u"&&online&&typeof F.onSnapshot=="function"&&(Y=F.onSnapshot(F.doc(db,"game_rooms",t.id),m=>{if(!m.exists()){if(t.hostUid===fe()&&!y){u||(u=!0,D(t).catch(()=>{}));return}const B=!!(m.metadata&&m.metadata.fromCache);if(!y&&B)return;!e&&V===t.id&&(e=!0,U(),l.close(),typeof toast=="function"&&toast("Story room is no longer active"));return}y=!0,R({id:m.id,...m.data()})},()=>{}));const N=be();return N&&(N.onmessage=m=>{const g=m&&m.data;g&&g.type==="cc_room_update"&&g.room&&g.room.id===V&&R(g.room)}),q=m=>{if(!(m.key!=="sg_mp_rooms"||!m.newValue))try{const g=JSON.parse(m.newValue),B=Array.isArray(g)?g.find(v=>v&&v.id===V):null;B&&R(B)}catch{}},window.addEventListener("storage",q),i(),l}function De(n){if(!n)return;const o=J(),c=he().name||"Aarav",t="Meera",a=o&&n.roles&&n.roles.A?o.pickLangText(n.roles.A.title,k,c,t):"Partner A (Struggling Background \xB7 Boy)",s=o&&n.roles&&n.roles.B?o.pickLangText(n.roles.B.title,k,c,t):"Partner B (High-Society Background \xB7 Girl)";if(typeof modal!="function"){ee({playMode:"solo_duo",story:n,partnerAName:c,partnerBName:t});return}const e=modal(`Solo / Test Duo \xB7 ${esc(n.title)}`,`
      <div style="display:flex;flex-direction:column;gap:12px">
        <p style="margin:0;font-size:13px;color:var(--mu);line-height:1.45">
          Experience both worlds on one screen\u2014take turns making choices for both partners through split chapters, reunions, and download your named Story Book PDF.
        </p>
        <label style="font-size:12px;font-weight:700;display:flex;flex-direction:column;gap:5px">
          ${esc(a)}
          <input id="ccSoloNameA" maxlength="28" value="${esc(c)}" style="min-height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--bd);background:var(--s2);color:var(--tx)">
        </label>
        <label style="font-size:12px;font-weight:700;display:flex;flex-direction:column;gap:5px">
          ${esc(s)}
          <input id="ccSoloNameB" maxlength="28" value="${esc(t)}" style="min-height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--bd);background:var(--s2);color:var(--tx)">
        </label>
        <button type="button" class="cc-btn-crimson" id="ccStartSoloConfirm" data-testid="cc-confirm-solo-start">Begin Story</button>
      </div>
    `);$("#ccStartSoloConfirm",e).onclick=()=>{const y=String($("#ccSoloNameA",e)?.value||c).trim()||c,u=String($("#ccSoloNameB",e)?.value||t).trim()||t;e.close(),ee({playMode:"solo_duo",story:n,partnerAName:y,partnerBName:u})}}async function Ue(n){const o=J(),c=typeof window.getChronicleStoryById=="function"?window.getChronicleStoryById(n):se()[0];if(!o||!c)return null;if(typeof window.waitForFirebaseReady=="function")try{await window.waitForFirebaseReady(4500)}catch{}const t=o.createCoupleWaitingRoom(c,he());return await D(t),typeof playSfx=="function"&&playSfx("tap"),Ae(t)}async function Oe(n){const o=J(),c=n||{},t=String(c.roomId||"").trim(),a=String(c.roomCode||"").trim().toUpperCase();if(!o||!t&&!a)return typeof toast=="function"&&toast("Enter a valid Couple Room Code"),!1;let s=null;if(typeof window.fetchLiveGameRoom=="function"&&(s=await window.fetchLiveGameRoom({roomId:t,roomCode:a})),!s)return typeof toast=="function"&&toast(`Story room ${a||""} not found or has ended.`),!1;const e=o.joinCoupleRoom(s,he());if(!e.ok)return typeof toast=="function"&&toast(e.message||"Could not join story room"),!1;const y=await D(e.room);if(typeof playSfx=="function"&&playSfx("tap"),y.status==="playing"){const u=typeof window.getChronicleStoryById=="function"?window.getChronicleStoryById(y.storyId||y.subMode):se()[0];return ee({playMode:"coop",room:y,story:u}),!0}return Ae(y),!0}function Ne(){const n=document.getElementById("coupleChroniclesRoot");if(!n)return;const o=J(),c=se(),t=xe(),a=["All","Romantic Drama","Emotional"],s=ce==="All"?c:c.filter(l=>String(l.genre||"").toLowerCase()===ce.toLowerCase()),e=s[0]||null,y=s.slice(1);n.innerHTML=`
      <div class="cc-hub" data-testid="couple-chronicles-hub">
        <div class="cc-hub-header">
          <div class="cc-hub-title-wrap">
            <h2>Couple Chronicles</h2>
            <p class="cc-hub-sub">Interactive 2-partner emotional love stories with separate worlds, split &amp; reunion chapters, HI / EN / BN voice narration, and a custom named Story Book PDF.</p>
          </div>
          <form class="cc-join-inline" id="ccQuickJoinForm" autocomplete="off">
            <input id="ccQuickJoinInput" data-testid="cc-join-code-input" maxlength="10" placeholder="CC-XXXX" aria-label="Enter Couple Story Room Code">
            <button type="submit" class="btn sm ok" data-testid="cc-join-code-btn">Join Room</button>
          </form>
        </div>

        <div class="cc-filter-bar" role="tablist" aria-label="Filter stories by genre">
          ${a.map(l=>`
            <button type="button" class="cc-filter-btn ${ce===l?"on":""}" data-cc-genre="${esc(l)}" role="tab" aria-selected="${ce===l?"true":"false"}">
              ${esc(l)}
            </button>
          `).join("")}
        </div>

        ${e?(()=>{const l=(t[e.id]||[]).length,i=pe(e.artTheme||"cover_divided","Velvet & Rain"),R=o&&e.roles?.A?o.pickLangText(e.roles.A.title,"en"):"Partner A \xB7 The Dreamer",P=o&&e.roles?.A?o.pickLangText(e.roles.A.desc,"en"):"Carry family pressure, self-respect, and dreams.",N=o&&e.roles?.B?o.pickLangText(e.roles.B.title,"en"):"Partner B \xB7 The Heiress",m=o&&e.roles?.B?o.pickLangText(e.roles.B.desc,"en"):"Choose between mansion walls, family status, and love.";return`
            <article class="cc-featured-card" data-testid="cc-featured-story" data-story-id="${esc(e.id)}">
              <div class="cc-featured-media">
                <img src="${i}" alt="${esc(e.title)}">
              </div>
              <div class="cc-featured-body">
                <div>
                  <div class="cc-meta-line">
                    <span>${esc(e.genre)}</span>
                    <span class="cc-meta-sep" aria-hidden="true">\xB7</span>
                    <span>${esc(e.duration)}</span>
                    <span class="cc-meta-sep" aria-hidden="true">\xB7</span>
                    <span>${e.scenesCount||10} Scenes</span>
                    <span class="cc-meta-sep" aria-hidden="true">\xB7</span>
                    <span>${l}/${e.endingsCount||4} Endings Unlocked</span>
                  </div>
                  <h3 style="margin-top:8px">${esc(e.title)}</h3>
                  <p class="cc-featured-sub-hi">Ek Duniya, Do Kahaani \xB7 Rich Girl, Poor Boy</p>
                  <p class="cc-featured-tagline" style="margin-top:8px">${esc(e.tagline)}</p>
                </div>
                <div class="cc-role-preview">
                  <div class="cc-role-col">
                    <b>${esc(R)}</b>
                    <small>${esc(P)}</small>
                  </div>
                  <div class="cc-role-col">
                    <b>${esc(N)}</b>
                    <small>${esc(m)}</small>
                  </div>
                </div>
                <div class="cc-card-actions">
                  <button type="button" class="cc-btn-crimson" data-cc-host="${esc(e.id)}" data-testid="cc-create-room-btn">Create Couple Room</button>
                  <button type="button" class="cc-btn-outline" data-cc-solo="${esc(e.id)}" data-testid="cc-solo-duo-btn">Solo / Test Duo</button>
                </div>
              </div>
            </article>
          `})():`
          <div class="cc-empty-filter">
            No stories published in <b>${esc(ce)}</b> yet \u2014 switch to <b>All</b> to play <b>Velvet &amp; Rain: A Love Divided</b>.
          </div>
        `}

        ${y.length?`
          <div class="cc-grid-head">
            <h3>More Chronicles</h3>
            <small>${y.length} additional ${y.length===1?"story":"stories"}</small>
          </div>
          <div class="cc-story-grid">
            ${y.map(l=>{const i=(t[l.id]||[]).length,R=pe(l.artTheme||"cover_divided",l.title);return`
                <article class="cc-story-tile" data-story-id="${esc(l.id)}">
                  <div class="cc-tile-thumb">
                    <img src="${R}" alt="${esc(l.title)}">
                  </div>
                  <div class="cc-tile-body">
                    <div class="cc-meta-line">
                      <span>${esc(l.genre)}</span>
                      <span class="cc-meta-sep" aria-hidden="true">\xB7</span>
                      <span>${esc(l.duration)}</span>
                      <span class="cc-meta-sep" aria-hidden="true">\xB7</span>
                      <span>${i}/${l.endingsCount||4} Endings</span>
                    </div>
                    <h4>${esc(l.title)}</h4>
                    <p>${esc(l.tagline)}</p>
                    <div class="cc-card-actions" style="margin-top:auto;padding-top:6px">
                      <button type="button" class="cc-btn-crimson" data-cc-host="${esc(l.id)}">Create Couple Room</button>
                      <button type="button" class="cc-btn-outline" data-cc-solo="${esc(l.id)}">Solo Duo</button>
                    </div>
                  </div>
                </article>
              `}).join("")}
          </div>
        `:""}
      </div>
    `;const u=$("#ccQuickJoinForm",n);u&&(u.onsubmit=async l=>{l.preventDefault();const i=String($("#ccQuickJoinInput",n)?.value||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");if(i.length<4)return toast("Enter a valid room code (e.g. CC4821)");await Oe({roomCode:i})}),$$("[data-cc-genre]",n).forEach(l=>{l.onclick=()=>{ce=l.dataset.ccGenre||"All",typeof playSfx=="function"&&playSfx("tap"),Ne()}}),$$("[data-cc-host]",n).forEach(l=>{l.onclick=()=>Ue(l.dataset.ccHost)}),$$("[data-cc-solo]",n).forEach(l=>{l.onclick=()=>{const i=typeof window.getChronicleStoryById=="function"?window.getChronicleStoryById(l.dataset.ccSolo):se()[0];De(i)}})}typeof window<"u"&&window.addEventListener("pagehide",()=>{U()}),window.renderCoupleChroniclesHub=Ne,window.createCoupleStoryRoom=Ue,window.joinCoupleStoryRoom=Oe,window.openCoupleStoryReader=ee,window.cleanupCoupleChronicles=Xe})();