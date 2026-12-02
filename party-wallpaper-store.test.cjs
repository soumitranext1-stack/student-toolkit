const fs=require('fs'),vm=require('vm'),assert=require('assert');
const P=__dirname+'/';
let pass=0; const t=(n,f)=>{try{f();pass++;console.log('  ok  '+n)}catch(e){console.log('FAIL  '+n+'\n      '+e.message);process.exitCode=1}};

/* ---------- context with stubs ---------- */
const store={};
const ctx={console,setTimeout:()=>0,setInterval:()=>0,clearInterval(){},clearTimeout(){},Date,Math,JSON,Promise,Set,Map,Object,Array,Number,String,Boolean,RegExp,Error};
ctx.window=ctx; ctx.globalThis=ctx; ctx.self=ctx;
ctx.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
const toasts=[]; ctx.toast=m=>toasts.push(m);
ctx.esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
ctx.document={getElementById:()=>null,querySelector:()=>null,hidden:false,addEventListener(){},removeEventListener(){},documentElement:{classList:{toggle(){}}}};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(P+'party-room-rules.js','utf8'),ctx);
const PRR=ctx.PartyRoomRules; assert(PRR,'rules loaded');

/* ---------- party.js wallpaper block ---------- */
const src=fs.readFileSync(P+'party.js','utf8');
const a=src.indexOf('const PARTY_DEV_BG_STORAGE_KEY'); const b=src.indexOf('/* Single entry point');
assert(a>0&&b>a,'slice found');
ctx.me={coins:5000,uid:'u1',wallpaperPassExpires:{}}; ctx.uid='u1';
ctx.saveMe=()=>{}; ctx.dbOp=()=>{}; ctx.userRef=()=>null; ctx.updateHud=()=>{}; ctx.playSfx=()=>{};
ctx.addReward=(d)=>{ctx.me.coins+=d};
ctx.partyRooms=[]; ctx.persisted=0; ctx.persistPartyRoom=()=>{ctx.persisted++};
ctx.permOk=true; ctx.assertRoomPerm=()=>ctx.permOk; ctx.PRR=()=>PRR;
ctx.syncOwnedRoomProfileSnapshot=()=>{}; ctx.F=undefined; ctx.db=undefined;
ctx.isDevSession=()=>false; ctx.devMode=false;
vm.runInContext(fs.readFileSync(P+'party-wallpaper-art.js','utf8'),ctx);
vm.runInContext(src.slice(a,b),ctx);
vm.runInContext("const PARTY_COVERS={cover_tensura:{name:'Tensura',bg:'x',glyph:'*'},cover_crown:{name:'Crown',bg:'y',glyph:'K'}};",ctx);
const META=ctx.partyGetBgMeta();

const mkRoom=(o)=>Object.assign({id:'r1',roomXp:0,background:'club',cover:'cover_tensura',ownerUid:'u1',hostUid:'u1',owner:'u1',members:{},seats:{}},o||{});

console.log('\nparty.js coin helpers');
t('video wallpapers are marked type=video in META (never free coin items)',()=>{
  assert.strictEqual(META.vid_gojo_infinity.type,'video');
});
t('buy coin wallpaper: charges coins, grants 7d pass, equips, persists',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=5000; ctx.persisted=0;
  const before=Date.now();
  const r=ctx.partyBuyCoinWallpaper(rm,'anim_solar_eclipse');
  assert.ok(r.ok,JSON.stringify(r)); assert.strictEqual(ctx.me.coins,4500);
  assert.strictEqual(rm.background,'anim_solar_eclipse');
  const exp=ctx.getWallpaperPassExpiryMap().anim_solar_eclipse;
  assert.ok(exp-before>=7*86400000-2000 && exp-before<=7*86400000+2000,'7 days');
  assert.strictEqual(rm.backgroundExpiresAt,exp); assert.ok(ctx.persisted>=1);
  assert.ok(ctx.getOwnedRoyalBackgroundIds().has('anim_solar_eclipse'));
});
t('buy fails with not enough coins, no state change',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=10;
  const r=ctx.partyBuyCoinWallpaper(rm,'anim_emperor_dragon');
  assert.ok(!r.ok && /Need/.test(r.error)); assert.strictEqual(ctx.me.coins,10); assert.strictEqual(rm.background,'club');
});
t('buy refuses a live-video id and a free id',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=99999;
  assert.ok(!ctx.partyBuyCoinWallpaper(rm,'vid_gojo_infinity').ok);
  assert.ok(!ctx.partyBuyCoinWallpaper(rm,'club').ok);
  assert.strictEqual(ctx.me.coins,99999);
});
t('non-admin cannot buy or apply',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=5000; ctx.permOk=false;
  assert.ok(!ctx.partyBuyCoinWallpaper(rm,'anim_gojo_void').ok);
  assert.ok(!ctx.partyApplyCoinWallpaper(rm,'anim_gojo_void').ok);
  assert.strictEqual(ctx.me.coins,5000); ctx.permOk=true;
});
t('apply not-owned paid wallpaper is refused (old dropdown hole closed)',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; delete ctx.getWallpaperPassExpiryMap().anim_gojo_void;
  const r=ctx.partyApplyCoinWallpaper(rm,'anim_gojo_void');
  assert.ok(!r.ok); assert.strictEqual(rm.background,'club');
});
t('force +7 days: pass expires, effective bg falls back to club, renew works',()=>{
  const rm=mkRoom({background:'anim_solar_eclipse'}); ctx.partyRooms=[rm]; ctx.me.coins=5000;
  const exp=ctx.getWallpaperPassExpiryMap().anim_solar_eclipse; rm.backgroundExpiresAt=exp;
  const RealNow=Date.now; Date.now=()=>exp+1000;
  try{
    assert.ok(!ctx.isWallpaperPassActive('anim_solar_eclipse'));
    assert.ok(!ctx.getOwnedRoyalBackgroundIds().has('anim_solar_eclipse'));
    assert.strictEqual(ctx.getRoomEffectiveBgId(rm),'club');
    assert.ok(!ctx.partyApplyCoinWallpaper(rm,'anim_solar_eclipse').ok);
    const r=ctx.partyBuyCoinWallpaper(rm,'anim_solar_eclipse'); assert.ok(r.ok);
    assert.ok(ctx.isWallpaperPassActive('anim_solar_eclipse'));
    assert.strictEqual(ctx.getRoomEffectiveBgId(rm),'anim_solar_eclipse');
  } finally { Date.now=RealNow; }
});
t('set room DP validates id and permission',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm];
  assert.ok(ctx.partySetRoomDp(rm,'cover_crown').ok); assert.strictEqual(rm.cover,'cover_crown');
  assert.ok(!ctx.partySetRoomDp(rm,'nope').ok);
  ctx.permOk=false; assert.ok(!ctx.partySetRoomDp(rm,'cover_tensura').ok); ctx.permOk=true;
});
t('dev delete is refused for normal users',()=>{
  assert.strictEqual(ctx.partyDeleteDevAsset('dev_x','bg'),false);
});

/* ---------- store pure logic ---------- */
vm.runInContext(fs.readFileSync(P+'party-wallpaper-store.js','utf8'),ctx);
const S=ctx.PartyWallpaperStore; assert(S,'store loaded'); const T=S._test;
console.log('\nstore pure logic');
t('formatTimeLeft',()=>{
  assert.strictEqual(T.formatTimeLeft(0),'Expired');
  assert.strictEqual(T.formatTimeLeft(2*86400000+3*3600000),'2d 3h left');
  assert.strictEqual(T.formatTimeLeft(5*3600000+7*60000),'5h 7m left');
  assert.strictEqual(T.formatTimeLeft(1000),'0h 1m left');
});
t('classify: states + buttons',()=>{
  const P1={canChange:true,isOwner:true};
  assert.strictEqual(T.classifyItem({kind:'coin',price:500,owned:false},P1).cta.type,'buy');
  assert.strictEqual(T.classifyItem({kind:'coin',price:500,owned:false,expired:true},P1).state,'expired');
  assert.match(T.classifyItem({kind:'coin',price:500,owned:false,expired:true},P1).cta.text,/Renew/);
  assert.strictEqual(T.classifyItem({kind:'coin',price:500,owned:true,remainingMs:86400000},P1).state,'owned');
  assert.strictEqual(T.classifyItem({kind:'coin',price:500,owned:true,equipped:true,remainingMs:1e8},P1).cta.disabled,true);
  assert.strictEqual(T.classifyItem({kind:'free',price:0,levelLocked:true,minLevel:3},P1).state,'locked');
  assert.strictEqual(T.classifyItem({kind:'free',price:0},{canChange:false}).cta.disabled,true);
  // video buy is owner-only, admin can only apply
  assert.strictEqual(T.classifyItem({kind:'video',price:750,owned:false},{canChange:true,isOwner:false}).cta.disabled,true);
  assert.strictEqual(T.classifyItem({kind:'video',price:750,owned:true,remainingMs:9e7},{canChange:true,isOwner:false}).cta.disabled,false);
});
t('buildItems with REAL catalog: tabs split correctly, nothing paid is free',()=>{
  const rm=mkRoom({ownedBackgrounds:['vid_gojo_infinity'],ownedBackgroundExpiry:{vid_gojo_infinity:Date.now()+3*86400000}});
  const env={now:Date.now(),roomLv:1,activeBgId:'club',coverId:'cover_tensura',meta:META,covers:ctx.partyGetCovers(),
    ownedSet:new Set(['club','stage','grid','royal']),passExpiry:{},videoCatalog:PRR.getVideoBackgroundCatalog(rm),
    canChange:true,isOwner:true,canSelect:id=>PRR.canSelectRoomBackground(rm,id),devDaysLeft:()=>0};
  const it=T.buildItems(env);
  assert.ok(it.coin.length>=6,'6 art wallpapers in coin tab: '+it.coin.length);
  ['anim_solar_eclipse','anim_aurora_peacock','anim_emperor_dragon','anim_crimson_butterflies','anim_gojo_void','anim_anime_blade_flame']
    .forEach(id=>assert.ok(it.coin.find(x=>x.id===id),'coin has '+id));
  assert.ok(it.video.length>=3 && it.video.every(v=>v.price>0));
  assert.ok(!it.free.some(x=>x.id.startsWith('vid_')||x.id.startsWith('anim_')),'free has no paid/video items');
  assert.ok(!it.free.some(x=>x.id==='custom'));
  assert.ok(it.free.find(x=>x.id==='club').equipped);
  assert.ok(it.video.find(x=>x.id==='vid_gojo_infinity').owned);
  assert.ok(!it.video.find(x=>x.id==='vid_crimson_butterfly').owned);
  const own=it.video.find(x=>x.id==='vid_gojo_infinity'); assert.match(own.ui.sub,/2d|3d/);
  assert.strictEqual(it.dp.length,2); assert.ok(it.dp.find(x=>x.id==='cover_tensura').equipped);
  assert.strictEqual(T.pickStartTab(it),'free');
  // prices unchanged
  assert.strictEqual(it.coin.find(x=>x.id==='anim_solar_eclipse').price,500);
  assert.strictEqual(it.coin.find(x=>x.id==='anim_emperor_dragon').price,1500);
  assert.strictEqual(it.video.find(x=>x.id==='vid_gojo_limitless').price,999);
});
t('owned coin pass shows "Xd Yh left" and expired pass shows Renew',()=>{
  const now=Date.now();
  const env={now,roomLv:1,activeBgId:'anim_gojo_void',meta:META,covers:{},ownedSet:new Set(['anim_gojo_void']),
    passExpiry:{anim_gojo_void:now+2*86400000+4*3600000,anim_solar_eclipse:now-1000},videoCatalog:[],canChange:true,isOwner:true};
  const it=T.buildItems(env);
  const g=it.coin.find(x=>x.id==='anim_gojo_void'); assert.ok(g.equipped); assert.match(g.ui.sub,/^2d 4h left/);
  const s=it.coin.find(x=>x.id==='anim_solar_eclipse'); assert.strictEqual(s.ui.state,'expired'); assert.match(s.ui.cta.text,/Renew/);
  assert.strictEqual(T.pickStartTab(it),'coin');
});

/* ---------- store UI flow with a fake DOM ---------- */
console.log('\nstore UI flow (fake DOM)');
function fakeModal(){
  const m={isConnected:true,html:'',root:{innerHTML:''},sc:{scrollTop:0},listeners:{},classList:{add(){}},
    querySelector(s){ if(s==='.pws-root')return m.root; if(s==='.pws-scroll')return m.sc; return null;},
    addEventListener(ev,fn){m.listeners[ev]=fn;}, close(){m.isConnected=false;m.onclose&&m.onclose();}};
  return m;
}
let lastModal=null; ctx.modal=(title,html,cls)=>{lastModal=fakeModal();lastModal.title=title;lastModal.cls=cls;return lastModal;};
ctx.canModerateRoom=()=>true;
const btn=(d)=>({dataset:d,disabled:false,classList:{add(){},remove(){}},isConnected:true,textContent:''});
const click=(m,sel)=>m.listeners.click({target:{closest:(q)=>q===sel.q?sel.el:null}});
t('open() renders store with 4 tabs, summary, no dev strip for normal user',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=5000; ctx.permOk=true;
  assert.ok(S.open(rm)); const h=lastModal.root.innerHTML;
  assert.strictEqual(lastModal.title,'🎨 Wallpaper Store');
  ['pws-tab-free','pws-tab-coin','pws-tab-video','pws-tab-dp','pws-summary'].forEach(x=>assert.ok(h.includes(x),x));
  assert.ok(!h.includes('pws-dev-strip') && !h.includes('Dev mode'),'normal user: no dev UI');
  assert.ok(h.includes('pws-card-club'));
});
t('dev session shows Developer tools + "Dev mode: ON" + 3 add buttons',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.isDevSession=()=>true;
  S.open(rm); const h=lastModal.root.innerHTML;
  assert.ok(h.includes('Dev mode: ON')); ['bg','vbg','dp'].forEach(k=>assert.ok(h.includes(`data-pws-dev="${k}"`),k));
  ctx.isDevSession=()=>false;
});
t('tab switch re-renders coin grid with all 6 art wallpapers',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; S.open(rm); const m=lastModal;
  click(m,{q:'[data-pws-tab]',el:btn({pwsTab:'coin'})});
  assert.ok(m.root.innerHTML.includes('pws-grid-coin')); assert.ok(m.root.innerHTML.includes('anim_gojo_void'));
});
t('buying a coin wallpaper needs two taps (arm, then pay)',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=5000; delete ctx.getWallpaperPassExpiryMap().anim_gojo_void;
  ctx.localStorage.setItem('sg_vr_owned_royal_bgs_v1','[]'); ctx.localStorage.setItem('sg_vr_wallpaper_passes_v1','{}'); ctx.me.wallpaperPassExpires={}; ctx.me.unlockedVrBackgrounds=[];
  S.open(rm,{tab:'coin'}); const m=lastModal; const b=btn({pwsAct:'buy',pwsKind:'coin',pwsId:'anim_gojo_void',pwsPrice:'850',pwsLabel:'x'});
  click(m,{q:'[data-pws-act]',el:b}); assert.strictEqual(ctx.me.coins,5000,'first tap must not charge');
  assert.match(b.textContent,/Tap again to pay 850/);
  click(m,{q:'[data-pws-act]',el:b}); assert.strictEqual(ctx.me.coins,4150,'second tap pays'); assert.strictEqual(rm.background,'anim_gojo_void');
  assert.ok(m.root.innerHTML.includes('Equipped'));
});
t('free scene apply + DP apply go through the right helpers',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; let applied=null;
  ctx.applyRoomBackgroundInPlace=(r,id)=>{applied=id;r.background=id;return{ok:true,name:id}};
  S.open(rm); const m=lastModal;
  click(m,{q:'[data-pws-act]',el:btn({pwsAct:'apply',pwsKind:'free',pwsId:'stage'})}); assert.strictEqual(applied,'stage');
  click(m,{q:'[data-pws-act]',el:btn({pwsAct:'apply',pwsKind:'dp',pwsId:'cover_crown'})}); assert.strictEqual(rm.cover,'cover_crown');
});
t('close() cleans up (no leak): modal removed, current cleared',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; S.open(rm); const m=lastModal; S.close(); assert.strictEqual(m.isConnected,false);
});
t('live-video buy/apply delegates to PartyRoomExtras',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; const calls=[];
  ctx.PartyRoomExtras={hydrateOwnedBackgrounds(){},syncRoomVideoBackdrop(){},
    buyRoomVideoWallpaper:(r,id)=>{calls.push(['buy',id]);return{ok:true,bg:{name:'G'},cost:750,applied:{ok:true}}},
    applyRoomVideoWallpaper:(r,id)=>{calls.push(['apply',id]);return{ok:true,name:'G'}}};
  S.open(rm,{tab:'video'}); const m=lastModal;
  const b=btn({pwsAct:'buy',pwsKind:'video',pwsId:'vid_gojo_infinity',pwsPrice:'750',pwsLabel:'x'});
  click(m,{q:'[data-pws-act]',el:b}); click(m,{q:'[data-pws-act]',el:b});
  assert.strictEqual(calls[0][0],'buy');
  const b2=btn({pwsAct:'apply',pwsKind:'video',pwsId:'vid_gojo_infinity'}); click(m,{q:'[data-pws-act]',el:b2});
  assert.strictEqual(calls[calls.length-1][0],'apply');
});

/* ================= Task B: Preview ================= */
console.log('\nTask B · preview (store side)');
vm.runInContext(fs.readFileSync(P+'party-wallpaper-preview.js','utf8'),ctx);
const PV=ctx.PartyWallpaperPreview; assert(PV,'preview loaded');
t('EVERY card kind has a Preview button (free, coin, video, dp)',()=>{
  const rm=mkRoom({ownedBackgrounds:[],ownedBackgroundExpiry:{}}); ctx.partyRooms=[rm]; S.open(rm); const m=lastModal;
  ['free','coin','video','dp'].forEach(tab=>{
    click(m,{q:'[data-pws-tab]',el:btn({pwsTab:tab})});
    const h=m.root.innerHTML; const cards=(h.match(/<article class="pws-card/g)||[]).length; const prevs=(h.match(/data-pws-preview=/g)||[]).length;
    assert.ok(cards>0&&cards===prevs,`${tab}: ${cards} cards / ${prevs} previews`);
  });
});
t('preview click opens LOCAL preview and never changes room, coins or storage',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.me.coins=5000; ctx.persisted=0;
  ctx.localStorage.setItem('sg_vr_owned_royal_bgs_v1','[]'); ctx.localStorage.setItem('sg_vr_wallpaper_passes_v1','{}'); ctx.me.wallpaperPassExpires={}; ctx.me.unlockedVrBackgrounds=[];
  const snap=JSON.stringify(rm); const realBackdrop=ctx.partyPreviewBackdrop;
  const opened=[]; const realOpen=PV.open; PV.open=(spec,o)=>{opened.push({spec,o});return{close(){}}};
  ctx.partyPreviewBackdrop=(id)=>({css:'css:'+id,artHtml:id.startsWith('anim_')?'<art '+id+'>':''});
  try{
    S.open(rm,{tab:'coin'}); const m=lastModal;
    click(m,{q:'[data-pws-preview]',el:btn({pwsPreview:'anim_aurora_peacock',pwsKind:'coin'})});
    assert.strictEqual(opened.length,1); const sp=opened[0].spec;
    assert.strictEqual(sp.bgCss,'css:anim_aurora_peacock'); assert.ok(sp.artHtml.includes('anim_aurora_peacock'));
    assert.strictEqual(opened[0].o.cta.type,'buy'); assert.strictEqual(opened[0].o.cta.price,900);
    assert.strictEqual(JSON.stringify(rm),snap,'room untouched'); assert.strictEqual(ctx.me.coins,5000); assert.strictEqual(ctx.persisted,0);
    opened[0].o.onGo(); assert.strictEqual(ctx.me.coins,4100,'buy from preview works'); assert.strictEqual(rm.background,'anim_aurora_peacock');
    // free + dp + video previews
    click(m,{q:'[data-pws-preview]',el:btn({pwsPreview:'stage',pwsKind:'free'})});
    assert.strictEqual(opened[1].o.cta.type,'apply');
    click(m,{q:'[data-pws-preview]',el:btn({pwsPreview:'cover_crown',pwsKind:'dp'})});
    assert.strictEqual(opened[2].spec.kind,'dp'); assert.strictEqual(opened[2].spec.dpGlyph,'K');
    click(m,{q:'[data-pws-preview]',el:btn({pwsPreview:'vid_gojo_infinity',pwsKind:'video'})});
    assert.ok(opened[3].spec.videoSrc.length>5,'video spec has src'); assert.ok(opened[3].spec.poster.length>5);
    // apply from preview for an owned wallpaper
    ctx.applyRoomBackgroundInPlace=(r,id)=>{r.background=id;return{ok:true,name:id}};
    opened[1].o.onGo(); assert.strictEqual(rm.background,'stage');
  } finally { PV.open=realOpen; ctx.partyPreviewBackdrop=realBackdrop; }
});
t('closing the store also closes an open preview',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; let closed=0; const rc=PV.close; PV.close=()=>{closed++}; 
  try{ S.open(rm); S.close(); assert.ok(closed>=1);} finally{PV.close=rc;}
});
t('partyPreviewBackdrop: local only, unknown id -> club, falls back safely',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm]; ctx.persisted=0; const snap=JSON.stringify(rm);
  const r=ctx.partyPreviewBackdrop('anim_solar_eclipse'); assert.ok(r.css&&r.css.length>10); assert.ok(r.artHtml.includes('pwa-solar'));
  const u=ctx.partyPreviewBackdrop('does_not_exist'); assert.strictEqual(u.css,META.club.css);
  const seen=[]; ctx.resolvePartyRoomBackdrop=(fr,th)=>{seen.push(fr);return 'resolved'};
  try{ assert.strictEqual(ctx.partyPreviewBackdrop('stage','dark').css,'resolved'); assert.strictEqual(seen[0].id,'__preview__'); }
  finally{ delete ctx.resolvePartyRoomBackdrop; }
  assert.strictEqual(JSON.stringify(rm),snap); assert.strictEqual(ctx.persisted,0);
});
t('pure: canPublish needs BOTH previews',()=>{
  const c=PV._test.canPublish; assert.strictEqual(c({room:true,members:false}),false); assert.strictEqual(c({room:false,members:true}),false);
  assert.strictEqual(c({}),false); assert.strictEqual(c(null),false); assert.strictEqual(c({room:true,members:true}),true);
});
t('pure: barState (buy / armed / apply / equipped / locked / draft)',()=>{
  const bs=PV._test.barState;
  assert.match(bs({type:'buy',price:750,text:'Buy 7d · 750 🪙'},false).go.text,/Buy 7d/);
  const armed=bs({type:'buy',price:750},true).go; assert.match(armed.text,/Tap again to pay 750/); assert.strictEqual(armed.confirm,true);
  assert.strictEqual(bs({type:'apply'}).go.text,'Apply'); assert.strictEqual(bs({type:'equipped'}).go.disabled,true);
  assert.strictEqual(bs({type:'locked',text:'🔒 Lv.3'}).go.disabled,true); assert.strictEqual(bs({type:'none'}).go,null);
});
t('pure: mock html differs by mode, DP card, escapes names',()=>{
  const bm=PV._test.buildMockHtml;
  const room=bm({kind:'coin',name:'X',mode:'room',me:{name:'Soumitra'}}); const mem=bm({kind:'coin',name:'X',mode:'members',me:{name:'Soumitra'}});
  assert.ok(room.includes('Seat 2')&&!room.includes('Riya')); assert.ok(mem.includes('Riya')&&mem.includes('dark theme overlay'));
  assert.ok(bm({kind:'dp',name:'P',mode:'room',dpGlyph:'🐼'}).includes('pwp-dpcard'));
  assert.ok(!bm({kind:'coin',name:'<script>x</script>',roomName:'<img onerror=1>',mode:'room',me:{name:'<b>'}}).includes('<script>'));
});
t('pure: buildPreviewSpec / previewCta / devOwnItems',()=>{
  const sp=T.buildPreviewSpec({kind:'video',name:'V',videoSrc:'a.mp4',poster:'p.jpg',thumb:'t'},{});
  assert.strictEqual(sp.videoSrc,'a.mp4'); assert.strictEqual(sp.poster,'p.jpg');
  const dp=T.buildPreviewSpec({kind:'dp',name:'D',thumb:'bg',glyph:'K'},{current:{css:'cur',artHtml:'<a>'}});
  assert.strictEqual(dp.bgCss,'cur'); assert.strictEqual(dp.dpBg,'bg');
  const cta=T.previewCta({ui:{cta:{type:'buy',price:500,text:'Buy 7d · 500 🪙',disabled:false}}}); assert.strictEqual(cta.price,500);
  const mine=T.devOwnItems({free:[{id:'a',devAsset:true,devDaysLeft:5},{id:'n'}],coin:[{id:'b',devAsset:true,devDaysLeft:2}],video:[],dp:[{id:'c',devAsset:true,devDaysLeft:7}]});
  assert.strictEqual(JSON.stringify(mine.map(x=>x.id)),'["b","a","c"]');
});

/* ================= Task C: art ================= */
console.log('\nTask C · animated wallpaper art');
const ART=ctx.PartyWallpaperArt; assert(ART,'art loaded');
t('all 6 existing ids have art; ids + prices unchanged',()=>{
  const want=['anim_solar_eclipse','anim_aurora_peacock','anim_emperor_dragon','anim_crimson_butterflies','anim_gojo_void','anim_anime_blade_flame'];
  assert.strictEqual(JSON.stringify(Array.from(ART.IDS)),JSON.stringify(want));
  want.forEach(id=>{assert.ok(META[id],'meta '+id);assert.ok(ART.has(id));});
  assert.strictEqual(JSON.stringify(want.map(id=>META[id].coinPrice)),'[500,900,1500,750,850,1000]');
});
t('art is lightweight: one layer, no filters/canvas/script/external, deterministic',()=>{
  ART.IDS.forEach(id=>{
    const h=ART.render(id).replace(' xmlns="http://www.w3.org/2000/svg"',''); assert.strictEqual((h.match(/class="pwa-art /g)||[]).length,1,'single layer');
    assert.ok(!/<filter|<canvas|<script|<image|<foreignObject|http:|https:|url\(["']?http/.test(h),'light/no external '+id);
    const nodes=(h.match(/<(circle|path|ellipse|rect|g|stop)\b/g)||[]).length; assert.ok(nodes<90,id+' nodes '+nodes);
    assert.ok(h.length<8000,id+' size '+h.length); assert.strictEqual(h,ART.render(id).replace(' xmlns="http://www.w3.org/2000/svg"',''),'deterministic');
    assert.ok(!/<animate/.test(h),'CSS-only animation');
  });
  assert.strictEqual(ART.render('club'),''); assert.strictEqual(ART.has('club'),false);
});
t('CSS: reduced-motion + hidden-tab pause + only transform/opacity/dash keyframes',()=>{
  const css=fs.readFileSync(P+'party-upgrade.css','utf8');
  assert.ok(/prefers-reduced-motion:reduce\)\{\.pwa-art \*\{animation:none/.test(css)); assert.ok(/pwa-tab-hidden \.pwa-art \*/.test(css));
  const kf=[...css.matchAll(/@keyframes (pwa[A-Za-z]+)\{([\s\S]*?)\n?(?=@keyframes|html\.pwa|@media|\/\* ====)/g)];
  assert.ok(kf.length>=14,'keyframes found '+kf.length);
  kf.forEach(m=>{const props=[...m[2].matchAll(/([a-z-]+):/g)].map(x=>x[1]).filter(x=>!['transform','opacity','stroke-dashoffset'].includes(x));
    assert.deepStrictEqual(props,[],m[1]+' animates layout props: '+props);});
});
t('renderRoyalBackgroundSvg uses the new art for the 6 ids, ambient for others',()=>{
  assert.ok(ctx.renderRoyalBackgroundSvg('anim_gojo_void').includes('pwa-void'));
  assert.ok(ctx.renderRoyalBackgroundSvg('anim_anime_blade_flame').includes('pwa-blade'));
  assert.ok(ctx.renderRoyalBackgroundSvg('club').includes('vr-bg-ambient'));
  const saved=ctx.PartyWallpaperArt; ctx.PartyWallpaperArt=undefined;
  try{ assert.ok(ctx.renderRoyalBackgroundSvg('anim_gojo_void').includes('vr-gojo-void-layer'),'old layer is the fallback'); } finally{ ctx.PartyWallpaperArt=saved; }
});

/* ================= Task D: Developer Studio (store side) ================= */
console.log('\nTask D · Developer Studio');
t('Studio: own published items listed with "Xd left" + Delete; normal user sees nothing',()=>{
  const rm=mkRoom(); ctx.partyRooms=[rm];
  const asset={id:'dev_t1',kind:'bg',name:'Neon',coinPrice:300,imageUrl:'https://x.test/a.png',fx:'snow',days:5,createdAt:Date.now()-1*86400000};
  ctx.localStorage.setItem('sg_party_dev_bg_assets_v1',JSON.stringify([asset]));
  META.dev_t1=ctx.devBgAssetToMeta(asset); assert.ok(META.dev_t1,'meta from asset'); assert.strictEqual(META.dev_t1.durationDays,7);
  try{
    ctx.isDevSession=()=>true; S.open(rm); let h=lastModal.root.innerHTML;
    assert.ok(h.includes('Developer Studio')&&h.includes('pws-dev-list')&&h.includes('Neon')&&h.includes('4d left'),'dev list shows 4d left');
    assert.ok(h.includes('data-pws-devdel="dev_t1"'));
    ctx.isDevSession=()=>false; S.open(rm); h=lastModal.root.innerHTML;
    assert.ok(!h.includes('Developer Studio')&&!h.includes('pws-dev-list')&&!h.includes('data-pws-devdel')&&!h.includes('Dev mode'));
  } finally{ delete META.dev_t1; ctx.localStorage.setItem('sg_party_dev_bg_assets_v1','[]'); ctx.isDevSession=()=>false; }
});
t('dev asset: >7 days is clamped; expired asset disappears automatically; delete refused for non-dev',()=>{
  const now=Date.now();
  assert.strictEqual(ctx.devAssetExpiresAt({createdAt:now,days:99})-now,7*86400000);
  assert.strictEqual(ctx.devAssetExpiresAt({createdAt:now,days:-3})-now,86400000);
  const a={id:'dev_t2',kind:'bg',name:'Old',imageUrl:'https://x.test/a.png',createdAt:now,days:7};
  assert.ok(ctx.devBgAssetToMeta(a)); const RN=Date.now; Date.now=()=>now+7*86400000+1000;
  try{ assert.strictEqual(ctx.devBgAssetToMeta(a),null,'gone after 7 days'); assert.strictEqual(ctx.devDpAssetToCover({id:'d',kind:'dp',imageUrl:'https://x.test/a.png',createdAt:now}),null);
       assert.strictEqual(ctx.devVideoAssetToBackground({id:'v',kind:'vbg',videoUrl:'https://x.test/a.mp4',imageUrl:'https://x.test/a.png',createdAt:now}),null); } finally{Date.now=RN;}
  assert.strictEqual(ctx.partyDeleteDevAsset('dev_t2','bg'),false);
});

/* ================= firestore rules text ================= */
console.log('\nfirestore.rules · party_bg_assets');
t('rules: read signed-in, write/delete developer only, 7-day cap',()=>{
  const r=fs.readFileSync(P+'firestore.rules','utf8'); const blk=r.slice(r.indexOf('match /party_bg_assets/'),r.indexOf('// Default deny'));
  assert.ok(/allow read: if signedIn\(\)/.test(blk)); assert.ok(/allow create, update: if isDev\(\)/.test(blk)); assert.ok(/allow delete: if isDev\(\)/.test(blk));
  assert.ok(/get\('days', 7\) <= 7/.test(blk)); assert.ok(/kind in \['bg', 'dp', 'vbg'\]/.test(blk)); assert.ok(!/allow (write|create|delete)[^;]*:\s*if true/.test(blk));
});

console.log(`\n${pass} checks passed`);
