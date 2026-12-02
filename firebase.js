"use strict";
const firebaseConfig = {
  apiKey: "AIzaSyA5rrpi1fe6YCkLkBxUVz3vJNDlcUTiRHA",
  authDomain: "study-game-8ce0c.firebaseapp.com",
  projectId: "study-game-8ce0c",
  storageBucket: "study-game-8ce0c.firebasestorage.app",
  messagingSenderId: "1042366074383",
  appId: "1:1042366074383:web:a53806b5d7dcc621e89d7a",
  measurementId: "G-XKEH13E1DC"
};

/* ===== Firebase Auth helpers ===== */
let AUTH=null,auth=null,userUnsubs=[],devListening=false;
let _fbReadySettled=false,_fbReadyResolvers=[];
function _resolveFirebaseReady(ok){
  if(_fbReadySettled)return;
  _fbReadySettled=true;
  const list=_fbReadyResolvers.slice();
  _fbReadyResolvers=[];
  list.forEach(fn=>{try{fn(Boolean(ok))}catch{}});
}
function waitForFirebaseReady(timeoutMs){
  if(_fbReadySettled){
    return Promise.resolve(Boolean(typeof online!=='undefined'&&online&&typeof db!=='undefined'&&db));
  }
  return new Promise(resolve=>{
    let done=false;
    const finish=val=>{if(done)return;done=true;clearTimeout(t);resolve(Boolean(val))};
    const t=setTimeout(()=>finish(false),Math.max(400,Number(timeoutMs)||4000));
    _fbReadyResolvers.push(finish);
  });
}
window.waitForFirebaseReady=waitForFirebaseReady;
function authMsg(e){
  const c=String((e&&e.code)||'');
  if(c.includes('popup-closed-by-user')||c.includes('cancelled-popup-request'))return 'Google sign-in cancelled';
  if(c.includes('popup-blocked'))return 'Popup blocked — redirecting to Google Sign-In…';
  if(c.includes('credential-already-in-use')||c.includes('email-already-in-use'))return 'Switching to your existing Google account…';
  if(c.includes('network'))return 'No internet connection';
  if(c.includes('operation-not-allowed'))return 'Enable Google sign-in in Firebase Auth';
  if(c.includes('unauthorized-domain'))return 'Add this domain in Firebase > Auth > Authorized domains';
  if(c.includes('too-many-requests'))return 'Too many tries, wait a moment';
  return 'Google sign-in failed';
}

function mergeAppearanceFromCloud(m){
  if(!m)return;
  const cloudResetAt=Number(m.resetAt||0);
  const localResetAt=Number(me.resetAt||0);
  const wasReset=cloudResetAt>localResetAt;
  const cloudIsStale=localResetAt>cloudResetAt;
  const cloudDevStatAt=Number(m.devStatsUpdatedAt||0);
  const localDevStatAt=Number(me.devStatsUpdatedAt||0);
  const devOverride=cloudDevStatAt>localDevStatAt;
  const cloudGiftResetAt=Number(m.giftResetAt||0);
  const localGiftResetAt=Number(me.giftResetAt||0);
  const giftOverridden=devOverride||cloudGiftResetAt>localGiftResetAt;

  if((devOverride||!cloudIsStale) && typeof m.coins==='number'&&m._hasCoins!==false)me.coins=clampCoins(m.coins);
  if((devOverride||!cloudIsStale) && typeof m.exp==='number'){
    const safeCloudExp=clampExp(m.exp);
    me.exp=(wasReset||devOverride)?safeCloudExp:Math.max(clampExp(me.exp),safeCloudExp);
  }
  if(wasReset){
    me.resetAt=cloudResetAt;
    me.lastRewardedLevel=calcLevel(me.exp);
  }
  if(devOverride){
    me.devStatsUpdatedAt=cloudDevStatAt;
  }
  if(cloudGiftResetAt>localGiftResetAt){
    me.giftResetAt=cloudGiftResetAt;
  }
  if(typeof m.name==='string'&&m.name.trim())me.name=m.name.trim();
  if(typeof m.bio==='string')me.bio=m.bio;
  if(typeof m.hobbies==='string')me.hobbies=m.hobbies;
  if(m.tempUnlocks&&typeof m.tempUnlocks==='object'&&!Array.isArray(m.tempUnlocks)){
    me.tempUnlocks=devOverride?{...m.tempUnlocks}:{...me.tempUnlocks,...m.tempUnlocks};
  }
  if(m.rankVerified&&typeof m.rankVerified==='object'&&!Array.isArray(m.rankVerified)){
    me.rankVerified=devOverride?{...m.rankVerified}:{...(me.rankVerified||{}),...m.rankVerified};
  }
  if(m.devGrants&&typeof m.devGrants==='object'&&!Array.isArray(m.devGrants)){
    me.devGrants={...m.devGrants};
  }
  if(Array.isArray(m.tags)&&m.tags.length)me.tags=m.tags.slice(0,3);
  if(Array.isArray(m.friends))me.friends=m.friends;
  if(Array.isArray(m.activeDays)&&m.activeDays.length){
    me.activeDays=[...new Set([...(me.activeDays||[]),...m.activeDays])].slice(-60);
  }
  if(typeof m.avatar==='string'&&m.avatar)me.avatar=m.avatar;
  if(typeof m.frame==='string'&&m.frame){
    if(isDevAccount(me)||m.frame!=='dev')me.frame=m.frame;
  }
  if(typeof m.banner==='string'&&m.banner){
    if(isDevAccount(me)||m.banner!=='bn-dev')me.banner=m.banner;
  }
  if(typeof m.posterUrl==='string'){
    if(!m.posterUrl||/^data:image\//i.test(m.posterUrl)||/^https:\/\//i.test(m.posterUrl)){
      me.posterUrl=m.posterUrl.slice(0,180000);
    }
  }
  if(typeof m.coupleBlessings==='number'){
    me.coupleBlessings=Math.max(Number(me.coupleBlessings||0),clampSafeInt(m.coupleBlessings,0,MAX_COINS));
  }
  if(typeof m.textStyle==='string')me.textStyle=m.textStyle;
  if(typeof m.msgStyle==='string')me.msgStyle=m.msgStyle;
  if(typeof m.bioStyle==='string')me.bioStyle=m.bioStyle;
  if((devOverride||!cloudIsStale) && m.dailyCoinsByDay&&typeof m.dailyCoinsByDay==='object'){
    if(wasReset||devOverride){
      me.dailyCoinsByDay=sanitizeDailyMap(m.dailyCoinsByDay);
    }else{
      const o=sanitizeDailyMap(m.dailyCoinsByDay);
      Object.entries(sanitizeDailyMap(me.dailyCoinsByDay)).forEach(([k,v])=>{o[k]=Math.max(Number(o[k]||0),Number(v||0))});
      me.dailyCoinsByDay=o;
    }
  }
  if(m.claimedByDay&&typeof m.claimedByDay==='object'){
    me.claimedByDay={...m.claimedByDay,...me.claimedByDay};
  }
  if(typeof m.charm==='number'){
    me.charm=giftOverridden?clampSafeInt(m.charm,0,MAX_COINS):Math.max(clampSafeInt(me.charm||0,0,MAX_COINS),clampSafeInt(m.charm,0,MAX_COINS));
  }
  if(typeof m.charmSent==='number'){
    me.charmSent=giftOverridden?clampSafeInt(m.charmSent,0,MAX_COINS):Math.max(clampSafeInt(me.charmSent||0,0,MAX_COINS),clampSafeInt(m.charmSent,0,MAX_COINS));
  }
  if(m.giftWallet&&typeof m.giftWallet==='object'&&!Array.isArray(m.giftWallet)){
    if(giftOverridden){
      const nextGw={};
      Object.entries(m.giftWallet).forEach(([k,v])=>{const n=clampSafeInt(v,0,MAX_COINS);if(n>0)nextGw[k]=n});
      me.giftWallet=nextGw;
    }else{
      const gw={...(me.giftWallet||{})};
      Object.entries(m.giftWallet).forEach(([k,v])=>{gw[k]=Math.max(Number(gw[k]||0),clampSafeInt(v,0,MAX_COINS))});
      me.giftWallet=gw;
    }
  }
  if(typeof m.gender==='string'&&m.gender)me.gender=m.gender;
  if(typeof m.moodTag==='string')me.moodTag=m.moodTag;
  if(typeof m.entryEffect==='string')me.entryEffect=m.entryEffect;
  if(typeof m.title==='string')me.title=m.title;
  if(Array.isArray(m.unlockedTitles))me.unlockedTitles=[...new Set([...(me.unlockedTitles||[]),...m.unlockedTitles])];
  if(typeof m.vipTier==='string')me.vipTier=m.vipTier;
  if(typeof m.vipUntil==='number')me.vipUntil=devOverride?m.vipUntil:Math.max(Number(me.vipUntil||0),m.vipUntil);
  if(typeof m.likesCount==='number')me.likesCount=Math.max(Number(me.likesCount||0),clampSafeInt(m.likesCount,0,MAX_COINS));
  if(Array.isArray(m.likedBy))me.likedBy=m.likedBy.slice(-200);
  if(Array.isArray(m.visitors))me.visitors=m.visitors.slice(-20);
  if(Array.isArray(m.bonds))me.bonds=m.bonds.slice(-10);
  if(Array.isArray(m.pendingProposals))me.pendingProposals=m.pendingProposals.slice(-15);
  if(typeof m.clanId==='string')me.clanId=m.clanId;
  if(typeof m.clanTag==='string')me.clanTag=m.clanTag;
  if(m.ownedRoom&&typeof m.ownedRoom==='object'&&m.ownedRoom.unlocked){
    const curUpd=Number((me.ownedRoom&&me.ownedRoom.updatedAt)||0);
    const cloudUpd=Number(m.ownedRoom.updatedAt||0);
    if(!me.ownedRoom||!me.ownedRoom.unlocked||cloudUpd>=curUpd){
      me.ownedRoom={...m.ownedRoom,unlocked:true,isOwnedRoom:true,isAdvanced:true};
    }
  }
  if(Array.isArray(m.warnings))me.warnings=m.warnings.slice(-20);
  if(typeof m.mutedUntil==='number')me.mutedUntil=m.mutedUntil;
  if(typeof m.banReason==='string')me.banReason=m.banReason;
  if(typeof m.banUntil==='number')me.banUntil=m.banUntil;
  if(typeof m.banned==='boolean')me.banned=m.banned;
  if(m.activity&&typeof m.activity==='object'&&!Array.isArray(m.activity)){
    if(!me.activity||Number(m.activity.updatedAt||0)>Number(me.activity.updatedAt||0)){
      me.activity={...m.activity};
    }
  }

  me=normalizeProfile(me,uid);
  me.lastRewardedLevel=Math.max(Number(me.lastRewardedLevel||1),calcLevel(me.exp));
  refreshDevMode();
  saveMe();
  if(typeof checkPendingWarnings==='function')checkPendingWarnings();
  if(typeof checkPendingProposals==='function')checkPendingProposals();
}

function isWebViewOrStandalone(){
  try{
    const ua=navigator.userAgent||'';
    const isAndroidWV=/; wv\)/i.test(ua)||(/Android/i.test(ua)&&/Version\/\d+\.\d+/i.test(ua));
    const isStandalone=window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches;
    const isIOSStandalone=Boolean(window.navigator&&window.navigator.standalone);
    return isAndroidWV||isStandalone||isIOSStandalone;
  }catch{return false;}
}

async function signInWithGoogleReliable(btnEl){
  if(!AUTH||!auth){toast('Connecting to Google Sign-In... please wait');return false;}
  const origText=btnEl?btnEl.textContent:'';
  if(btnEl){btnEl.disabled=true;btnEl.textContent='Connecting to Google...';}
  if(typeof getPendingRefCode==='function'&&typeof savePendingRefCode==='function'){
    const pending=getPendingRefCode();
    if(pending)savePendingRefCode(pending);
  }
  const provider=new AUTH.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});

  const triggerRedirect=async()=>{
    try{sessionStorage.setItem('sg_google_redirect','1');}catch{}
    toast('Opening Google Sign-In...');
    await AUTH.signInWithRedirect(auth,provider);
  };

  try{
    if(isWebViewOrStandalone()){
      await triggerRedirect();
      return false;
    }
    const res=await AUTH.signInWithPopup(auth,provider);
    if(res&&res.user){
      await adoptAuthUser(res.user);
      toast('Signed in with Google ✓');
      if(typeof buildProfile==='function')buildProfile();
      return true;
    }
    return false;
  }catch(e){
    const code=String((e&&e.code)||'');
    if(code.includes('popup-blocked')||code.includes('operation-not-supported')||code.includes('cancelled-popup-request')){
      try{
        await triggerRedirect();
        return false;
      }catch(re){
        toast(authMsg(re));
      }
    }else if(code.includes('popup-closed-by-user')){
      toast('Google Sign-In cancelled');
    }else{
      toast(authMsg(e));
    }
    return false;
  }finally{
    if(btnEl){btnEl.disabled=false;btnEl.textContent=origText||'Sign in with Google';}
  }
}

async function adoptAuthUser(u){
  const hasGoogle=Array.isArray(u.providerData)&&u.providerData.some(p=>p&&p.providerId==='google.com');
  const rawEmail=!u.isAnonymous?String(u.email||'').trim().toLowerCase():'';
  const ownerList=typeof DEV_OWNER_EMAILS!=='undefined'&&Array.isArray(DEV_OWNER_EMAILS)?DEV_OWNER_EMAILS:[DEV_LOGIN_ID];
  const isAuthDev=!u.isAnonymous&&ownerList.includes(rawEmail);
  const anon=u.isAnonymous||(!hasGoogle&&!isAuthDev);
  const email=(hasGoogle||isAuthDev)?rawEmail:'';
  const authProvider=hasGoogle?'google.com':(isAuthDev?'google.com':'anonymous');
  if(u.uid===uid){
    me.accountType=anon?'guest':'account';me.accountId=email;me.authProvider=authProvider;
    if((hasGoogle||isAuthDev)&&u.displayName&&/^guest /i.test(me.name||''))me.name=u.displayName.slice(0,24);
    me=normalizeProfile(me,uid);refreshDevMode();
    if(typeof applyPendingRefToMe==='function')applyPendingRefToMe({silent:true,skipSync:true});
    saveMe();applyDevUI();checkBan();
    patchUser(uid,base());dbOp(()=>F.setDoc(userRef(uid),base(),{merge:true}));
    if(typeof checkReferralPayout==='function')checkReferralPayout();
    renderAll();
    return;
  }
  if(anon){guestUid=u.uid;localStorage.setItem('sg_guest_uid',u.uid)}
  const local=ls.get('sg_profile_'+u.uid,null);
  let cloud=null;
  try{const ps=await F.getDoc(F.doc(db,'users',u.uid));if(ps.exists())cloud=ps.data()}catch{}
  let start=(local||cloud)?{...(local||{}),...(cloud||{})}:null;
  if(!start&&!localStorage.getItem('sg_migrated')){
    start=JSON.parse(JSON.stringify(me));delete start.banned;
  }
  localStorage.setItem('sg_migrated','1');
  const next={...(start||{}),uid:u.uid,accountType:anon?'guest':'account',accountId:email,authProvider};
  if(hasGoogle&&u.displayName&&(!next.name||/^guest /i.test(next.name)))next.name=u.displayName.slice(0,24);
  switchToIdentity(u.uid,next);
  if(typeof applyPendingRefToMe==='function')applyPendingRefToMe({silent:true});
  if(!cloud){
    dbOp(()=>F.setDoc(userRef(u.uid),{...base(),coins:clampCoins(me.coins),createdAt:Date.now()},{merge:true}));
  }
  if(typeof checkReferralPayout==='function')checkReferralPayout();
  attachUserListeners();attachDevListeners();
}

function attachUserListeners(){
  if(!F||!db)return;
  userUnsubs.forEach(f=>{try{f()}catch{}});userUnsubs=[];
  const S=F,buf={a:[],b:[]},push=()=>ingestRemoteDmDocs([...buf.a,...buf.b]);
  userUnsubs.push(S.onSnapshot(S.query(S.collection(db,'dm_messages'),S.where('to','==',uid)),s=>{buf.a=s.docs.map(d=>({id:d.id,...d.data()}));push()},()=>{}));
  userUnsubs.push(S.onSnapshot(S.query(S.collection(db,'dm_messages'),S.where('from','==',uid)),s=>{buf.b=s.docs.map(d=>({id:d.id,...d.data()}));push()},()=>{}));
  if(devMode){
    userUnsubs.push(S.onSnapshot(S.collection(db,'dev_inbox'),snap=>{const next={};snap.docs.forEach(d=>{next[d.id]={uid:d.id,...d.data()}});devInbox=next;ls.set('sg_dev_inbox',devInbox);if(!cur){if(typeof markTabsDirty==='function')markTabsDirty('chat');else renderChats()}},()=>{}));
  }else{
    userUnsubs.push(S.onSnapshot(S.doc(db,'dev_inbox',uid),sn=>{devInbox=sn.exists()?{[uid]:{uid,...sn.data()}}:{};ls.set('sg_dev_inbox',devInbox);if(!cur){if(typeof markTabsDirty==='function')markTabsDirty('chat');else renderChats()}},()=>{}));
  }
}

function attachDevListeners(){
  if(devListening||!devMode||!F||!db)return;
  devListening=true;
  F.onSnapshot(F.collection(db,'poem_requests'),snap=>{
    const list=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));
    poemRequests=list;ls.set('sg_poem_requests_cache',poemRequests);
    if(devMode)renderPoems();
  },()=>{});
  F.onSnapshot(F.collection(db,'reports'),snap=>{
    const list=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));
    if(typeof ingestReports==='function')ingestReports(list);
  },()=>{});
}

async function initFirebase(){
  try{
    const A=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    const S=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
    const AU=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
    const app=A.initializeApp(firebaseConfig);
    try{if(typeof S.setLogLevel==='function')S.setLogLevel('silent')}catch{}
    try{
      db=typeof S.initializeFirestore==='function'
        ? S.initializeFirestore(app,{experimentalAutoDetectLongPolling:true})
        : S.getFirestore(app);
    }catch{
      db=S.getFirestore(app);
    }
    F=S;AUTH=AU;auth=AU.getAuth(app);

    let redirectUser=null;
    const wasRedirect=Boolean(sessionStorage.getItem('sg_google_redirect'));
    if(wasRedirect){toast('Completing Google Sign-In...');}
    try{
      const rres=await AU.getRedirectResult(auth);
      if(rres&&rres.user)redirectUser=rres.user;
    }catch(re){
      if(wasRedirect)toast(authMsg(re));
    }finally{
      try{sessionStorage.removeItem('sg_google_redirect');}catch{}
    }
    let u=redirectUser||await new Promise(res=>{const un=AU.onAuthStateChanged(auth,x=>{un();res(x)})});
    if(!u)u=(await AU.signInAnonymously(auth)).user;
    await adoptAuthUser(u);
    online=true;
    if(redirectUser)toast('Signed in with Google ✓');
    setStatus(true);
    _resolveFirebaseReady(true);
    AU.onAuthStateChanged(auth,x=>{if(x&&x.uid!==uid)adoptAuthUser(x)});

    S.getDoc(userRef(uid)).then(s=>{
      if(!s.exists()){
        return S.setDoc(userRef(uid),{...base(),coins:clampCoins(me.coins),createdAt:Date.now()},{merge:true});
      }
      const d=s.data();
      mergeAppearanceFromCloud({...d,_hasCoins:typeof d?.coins==='number'});
      applyDevUI();checkBan();updateHud();renderAll();
    }).catch(()=>{});

    let usersRenderTimer=0;
    S.onSnapshot(S.collection(db,'users'),snap=>{
      const docs=snap.docs.map(d=>sanitizeUserAppearance({uid:d.id,...d.data()}));
      cleanupInactiveGuestUsers(docs);
      const docIds=new Set(docs.map(x=>x.uid));
      const friendSet=new Set(Array.isArray(me?.friends)?me.friends:[]);
      const keptLocal=(users||[]).filter(u=>u&&u.uid&&!docIds.has(u.uid)&&(friendSet.has(u.uid)||String(u.uid).startsWith('demo_')));
      users=[...docs,...keptLocal];
      usersHydrated=true;ls.set('sg_users_cache',users);
      const m=users.find(x=>x.uid===uid);
      if(m){mergeAppearanceFromCloud(m);applyDevUI();checkBan()}
      setStatus(true);claimRankReward();checkReferralPayout();updateHud();
      clearTimeout(usersRenderTimer);
      usersRenderTimer=setTimeout(()=>{usersRenderTimer=0;renderAll();},160);
    },()=>{});

    S.onSnapshot(S.collection(db,'gift_events'),snap=>{
      const list=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));
      if(typeof ingestIncomingGiftEvents==='function')ingestIncomingGiftEvents(list);
    },()=>{});

    S.onSnapshot(S.collection(db,'store_items'),snap=>{
      customItems=snap.docs.map(d=>({id:d.id,...d.data()})).filter(c=>!DEFAULT_ITEMS.some(x=>x.id===c.id) && !(typeof isRankExclusiveKey==='function'&&isRankExclusiveKey(`${c.kind}:${c.value}`)));
      ls.set('sg_store_custom',customItems);storeItems=[...DEFAULT_ITEMS,...customItems];
      /* uploaded animated frames (kind:'frame' + fileUrl) -> register, then redraw avatars if anything changed */
      if(typeof registerUploadedFrames==='function'&&registerUploadedFrames(customItems)&&typeof renderAll==='function')renderAll();
      if(typeof markTabsDirty==='function')markTabsDirty('store');
      else renderStore();
    },()=>{});

    S.onSnapshot(S.collection(db,'rank_rewards'),snap=>{
      if(snap.docs.length){
        rankRewards=snap.docs.map(d=>({id:d.id,...d.data()}));
        ls.set('sg_rank_rewards',rankRewards);
      }
      if(typeof markTabsDirty==='function')markTabsDirty('ranking');
      else renderRanking();
    },()=>{});

    /* World Chat with automatic 7-day cleanup + 150 msg cap + live incoming Sound FX & Luxury Showcase */
    let worldHydrated=false, prevWorldIds=new Set((worldMsgs||[]).map(x=>x.id));
    S.onSnapshot(S.collection(db,'world_chat'),snap=>{
      const now=Date.now();
      let list=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.ts||0)-(b.ts||0));
      const fresh=[];
      list.forEach(msg=>{
        if(now-Number(msg.ts||0)>=SEVEN_DAYS_MS){
          dbOp(()=>F.deleteDoc(F.doc(db,'world_chat',msg.id)));
        }else{
          fresh.push(msg);
        }
      });
      list=fresh;
      if(list.length>150){
        list.slice(0,list.length-150).forEach(old=>dbOp(()=>F.deleteDoc(F.doc(db,'world_chat',old.id))));
        list=list.slice(-150);
      }
      if(worldHydrated){
        const newlyAdded=list.filter(m=>m&&m.id&&!prevWorldIds.has(m.id)&&m.uid!==uid);
        if(newlyAdded.length){
          const lastNew=newlyAdded[newlyAdded.length-1];
          if(lastNew.type==='red_packet'){
            if(typeof playSfx==='function')playSfx('redPacketDrop');
          }else if(lastNew.type==='gift'){
            const gObj=(typeof GIFT_BY_ID!=='undefined'&&GIFT_BY_ID[lastNew.giftId])||null;
            if(gObj&&Number(gObj.price||0)>=5000&&typeof showLuxuryGiftShowcase==='function'){
              showLuxuryGiftShowcase(lastNew,gObj);
            }else if(typeof playSfx==='function'){
              playSfx('giftReceive');
            }
          }else if(lastNew.type==='flash_drop'){
            if(typeof playSfx==='function')playSfx('flashDrop');
          }else if(cur==='world'&&typeof playSfx==='function'){
            playSfx('chatRecv');
          }
        }
      }
      const cloudIds=new Set(list.map(x=>x.id));
      const keptLocalMsgs=(worldMsgs||[]).filter(m=>m&&m.id&&!cloudIds.has(m.id)&&m.uid===uid&&(now-Number(m.ts||0))<600000);
      if(keptLocalMsgs.length){
        list=[...list,...keptLocalMsgs].sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(-150);
      }
      worldHydrated=true;
      prevWorldIds=new Set(list.map(x=>x.id));
      worldMsgs=list;ls.set('sg_world_msgs',worldMsgs);
      if(cur==='world')renderThread();
      else if(typeof markTabsDirty==='function')markTabsDirty('chat');
      else renderChats();
      if(typeof updateUnreadDots==='function')updateUnreadDots();
    },()=>{});

    /* Live Multiplayer Game Rooms listener (auto-cleans stale rooms older than 2 hours) */
    S.onSnapshot(S.collection(db,'game_rooms'),snap=>{
      const now=Date.now();
      const active=[];
      snap.docs.forEach(d=>{
        const rm={id:d.id,...d.data()};
        const lastTs=Number(rm.updatedAt||rm.createdAt||0);
        if(lastTs>0&&(now-lastTs)>=7200000){
          dbOp(()=>F.deleteDoc(F.doc(db,'game_rooms',d.id)));
        }else{
          active.push(rm);
        }
      });
      if(typeof ingestMultiplayerRooms==='function')ingestMultiplayerRooms(active);
    },()=>{});

    /* Party Rooms & Wedding Rooms real-time listener */
    S.onSnapshot(S.collection(db,'party_rooms'),snap=>{
      const now=Date.now();
      const rooms=[];
      snap.docs.forEach(d=>{
        const rm={id:d.id,...d.data()};
        const isClosed=rm.status==='closed';
        const isExpired=Boolean(rm.expiresAt&&Number(rm.expiresAt)<=now);
        if(isClosed||isExpired){
          dbOp(()=>F.deleteDoc(F.doc(db,'party_rooms',d.id)));
        }else{
          rooms.push(rm);
        }
      });
      if(typeof ingestPartyRooms==='function')ingestPartyRooms(rooms);
    },()=>{});

    /* Clans / Gaming Squads real-time listener */
    S.onSnapshot(S.collection(db,'clans'),snap=>{
      const list=snap.docs.map(d=>({id:d.id,...d.data()}));
      if(typeof ingestClans==='function')ingestClans(list);
    },()=>{});

    attachUserListeners();attachDevListeners();

    S.onSnapshot(S.collection(db,'poems_wall'),snap=>{
      const list=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));
      poems=list;ls.set('sg_poems_cache',poems);renderPoems();
    },()=>{});

    S.onSnapshot(S.collection(db,'dev_tasks'),snap=>{
      devTasks=snap.docs.map(d=>({id:d.id,...d.data()}));
      ls.set('sg_dev_tasks',devTasks);
      if(typeof markTabsDirty==='function')markTabsDirty('tasks');
      else renderTasks();
    },()=>{});
    S.onSnapshot(S.doc(db,'config','notice'),sn=>{notice=sn.exists()?sn.data():null;ls.set('sg_notice',notice);renderNotice()},()=>{});
    S.onSnapshot(S.doc(db,'config','game_slots'),sn=>{
      customGameSlots=sn.exists()&&Array.isArray(sn.data().slots)?sn.data().slots:[];
      ls.set('sg_game_slots',customGameSlots);
      if(typeof markTabsDirty==='function')markTabsDirty('games');
      else renderGameSlots();
    },()=>{});

    S.onSnapshot(S.collection(db,'referrals'),snap=>{
      const codes=typeof getAllMyInviteCodes==='function'?getAllMyInviteCodes():[getInviteCode()].filter(Boolean);
      if(!codes.length)return;
      snap.docs.forEach(d=>{const r=d.data();if(codes.includes(String(r.code||'').toUpperCase())&&!r.paid&&d.id!==uid&&!me.done['ref_'+d.id]){me.done['ref_'+d.id]=1;addReward(50,10);saveMe();dbOp(()=>F.setDoc(F.doc(db,'referrals',d.id),{paid:true},{merge:true}));toast('Referral bonus +50 coins!')}});
    },()=>{});
  }catch(e){console.warn('firebase init',e);setStatus(false);_resolveFirebaseReady(false);if(e&&e.code)toast(authMsg(e))}
}
