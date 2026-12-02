/* =====================================================================
   FX PACK: ANIMATED FRAMES + EXCLUSIVE TOP 1-3 LEADERBOARD ASSETS
   + MOTION ENGINE + NAME GLOW + BANNERS + MESSAGE GLOW
   ===================================================================== */
"use strict";

const FX_RARITY={
  rare:     {label:'Rare',      color:'#4da3ff'},
  epic:     {label:'Epic',      color:'#b266ff'},
  legendary:{label:'Legendary', color:'#ffb020'},
  mythic:   {label:'Mythic',    color:'#ff3d6e'},
  vip:      {label:'VIP',       color:'#ffd700'},
  rank:     {label:'Leaderboard Exclusive', color:'#ffe27a'}
};

const FX_MOTION_STYLES={
  flame: {id:'flame',  cls:'motion-flame',  icon:'🔥', label:'Ember & Flame Flicker'},
  wings: {id:'wings',  cls:'motion-wings',  icon:'🪽', label:'Wing & Feather Shimmer'},
  royal: {id:'royal',  cls:'motion-royal',  icon:'👑', label:'Royal Sheen & Star Aura'},
  cosmic:{id:'cosmic', cls:'motion-cosmic', icon:'✦',  label:'Cosmic Orbit & Glow'}
};

const FX_FRAMES=[
 /* ---- SIGNATURE ANIMATED SHOWCASE FRAMES ---- */
 {id:'fx_queens_wings',       name:"Queen's Wings",      rarity:'mythic',    price:165, motion:'wings royal', mods:'sh ray pls spk',     badges:['queen_wings','crown'], tag:'QUEEN',    desc:'Regal rose-gold queen wings with shimmering feathers and floating tiara'},
 {id:'fx_fire_blaze',         name:'Fire',               rarity:'epic',      price:76,  motion:'flame',       mods:'pls spk orb',        badges:['flame_crest'],         tag:'FIRE',     desc:'Roaring crimson-amber flames with warm flicker and rising ember sparks'},
 {id:'fx_crescent_phoenix',   name:'Crescent Phoenix',   rarity:'legendary', price:128, motion:'flame wings', mods:'sh pls spk orb',     badges:['phoenix_crescent'],    tag:'PHOENIX',  desc:'Blazing crescent moon and golden phoenix wings pulsing with warm embers'},
 {id:'fx_swan_lake',          name:'Swan Lake',          rarity:'legendary', price:122, motion:'wings',       mods:'sh pls spk',         badges:['swan_wings','diamond'],tag:'SWAN',     desc:'Graceful pearl-white swan wings with gentle feather shimmer and crystal glow'},
 {id:'fx_knight_love',        name:'Knight of Love',     rarity:'legendary', price:124, motion:'royal',       mods:'sh orb pls spk',     badges:['knight_crest'],        tag:'KNIGHT',   desc:'Crimson-gold heart shield crest with sweeping royal sheen and star aura'},
 {id:'fx_moonlight_sentinel', name:'Moonlight Sentinel', rarity:'mythic',    price:168, motion:'royal',       mods:'sh ray orb pls spk', badges:['moon_sentinel'],       tag:'SENTINEL', desc:'Silver crescent sentinel halo with celestial starlight shimmer and lunar aura'},

 /* ---- RARE ---- */
 {id:'fx_silver',   name:'Silver Chrome',   rarity:'rare',      price:40,  motion:'royal',  mods:'sh pls',        desc:'Polished chrome ring with a smooth sweeping metallic sheen'},
 {id:'fx_emerald',  name:'Emerald Pulse',   rarity:'rare',      price:42,  motion:'cosmic', mods:'pls spk',       desc:'Green gem ring that breathes with emerald crystal sparkles'},
 {id:'fx_rose',     name:'Rose Quartz',     rarity:'rare',      price:42,  motion:'wings',  mods:'pls spk',       desc:'Soft pink quartz ring with twinkling petal-light stars'},
 {id:'fx_sapphire', name:'Sapphire Orbit',  rarity:'rare',      price:45,  motion:'cosmic', mods:'orb pls',       desc:'Deep blue sapphire ring with two smooth orbiting lights'},

 /* ---- EPIC ---- */
 {id:'fx_gold',     name:'Royal Gold',      rarity:'epic',      price:65,  motion:'royal',  mods:'sh pls spk',    badges:['crown'],  desc:'Molten gold ring, sweeping royal sheen and floating crown'},
 {id:'fx_crimson',  name:'Crimson Blade',   rarity:'epic',      price:65,  motion:'flame',  mods:'pls sh spk',    desc:'Blood-red and obsidian ring pulsing with razor crimson sparks'},
 {id:'fx_aurora',   name:'Aurora Flow',     rarity:'epic',      price:70,  motion:'cosmic', mods:'pls sh spk',    desc:'Northern-lights colours flowing smoothly with airy shimmer'},
 {id:'fx_galaxy',   name:'Galaxy Orbit',    rarity:'epic',      price:72,  motion:'cosmic', mods:'orb spk pls',   desc:'Violet cosmos ring with orbiting starlight'},
 {id:'fx_sakura',   name:'Sakura Dream',    rarity:'epic',      price:68,  motion:'wings',  mods:'orb spk pls',   desc:'Pink blossom ring with gentle drifting petal shimmer'},
 {id:'fx_ocean',    name:'Ocean Wave',      rarity:'epic',      price:66,  motion:'cosmic', mods:'sh pls orb',    desc:'Deep ocean wave ring with luminous tidal glint'},
 {id:'fx_toxic',    name:'Toxic Neon',      rarity:'epic',      price:68,  motion:'cosmic', mods:'pls spk',       desc:'Electric lime-neon hazard spinner with crisp energy pulse'},
 {id:'fx_ember',    name:'Ember Flame',     rarity:'epic',      price:74,  motion:'flame',  mods:'pls spk orb',   desc:'Flickering fire ring with warm ember glow and rising sparks'},

 /* ---- LEGENDARY ---- */
 {id:'fx_phoenix',  name:'Phoenix Wings',   rarity:'legendary', price:110, motion:'flame wings', mods:'sh pls spk', badges:['wings'],  desc:'Fire-gold ring with blazing animated phoenix wings'},
 {id:'fx_dragon',   name:'Dragon Crest',    rarity:'legendary', price:115, motion:'flame royal', mods:'sh orb pls spk', badges:['crown'], desc:'Crimson and gold dragon ring with ember orbit and floating crest'},
 {id:'fx_frostking',name:'Frost Crown',     rarity:'legendary', price:112, motion:'royal',       mods:'sh spk pls', badges:['crown'],  desc:'Icy crystal ring, levitating frost crown and shimmering snow stars'},
 {id:'fx_celestial',name:'Celestial Halo',  rarity:'legendary', price:120, motion:'wings royal', mods:'sh ray pls spk', badges:['wings'], desc:'Radiant light rays and fluttering white-gold celestial wings'},
 {id:'fx_void',     name:'Void Rift',       rarity:'legendary', price:108, motion:'cosmic',      mods:'pls orb sh', desc:'Mystic violet void ring pulling starlight into orbit'},
 {id:'fx_prism',    name:'Prism Rainbow',   rarity:'legendary', price:105, motion:'cosmic',      mods:'sh pls spk', desc:'Full spectrum prism ring with luminous sheen and sparkles'},
 {id:'fx_thunder',  name:'Thunder Strike',  rarity:'legendary', price:110, motion:'cosmic',      mods:'pls spk orb',desc:'Electric gold-blue ring with crisp lightning pulse'},

 /* ---- MYTHIC ---- */
 {id:'fx_solar',    name:'Solar Emperor',   rarity:'mythic',    price:170, motion:'royal flame', mods:'sh ray orb pls spk', badges:['crown'], tag:'EMPEROR', desc:'Rotating sun rays, ember orbit, royal crown and sheen'},
 {id:'fx_lunar',    name:'Lunar Queen',     rarity:'mythic',    price:170, motion:'wings royal', mods:'sh ray spk pls',     badges:['wings'], tag:'LUNAR',   desc:'Moonlight aura rays and gently fluttering silver wings'},
 {id:'fx_chaos',    name:'Chaos Throne',    rarity:'mythic',    price:190, motion:'flame royal', mods:'sh orb ray pls spk', badges:['crown'], tag:'CHAOS',   desc:'Crimson, violet and gold throne aura flickering with embers'},

 /* ---- VIP ---- */
 {id:'fx_vip',      name:'VIP Diamond',     rarity:'vip',       price:130, motion:'royal',       mods:'sh pls spk', badges:['diamond'], tag:'VIP', desc:'Royal purple-gold ring with floating diamond and VIP sheen'},

 /* ---- LEADERBOARD TOP 1-3 EXCLUSIVE FRAMES (NOT IN STORE) ---- */
 {id:'fx_top1',     name:'Top #1 Sovereign Ring', rarity:'rank', price:0, rank:1, motion:'royal',       mods:'sh ray orb pls spk', badges:['laurel','crown'], tag:'TOP #1', desc:'Exclusive Leaderboard #1 Sovereign gold laurel, rays & floating crown'},
 {id:'fx_top2',     name:'Top #2 Celestial Ring', rarity:'rank', price:0, rank:2, motion:'royal',       mods:'sh orb pls spk',     badges:['laurel','crown'], tag:'TOP #2', desc:'Exclusive Leaderboard #2 Silver laurel, star orbit & crown'},
 {id:'fx_top3',     name:'Top #3 Ember Ring',     rarity:'rank', price:0, rank:3, motion:'flame royal', mods:'sh pls spk',         badges:['laurel','crown'], tag:'TOP #3', desc:'Exclusive Leaderboard #3 Ember bronze laurel, flicker & crown'},

 /* ---- GAME-EXCLUSIVE REWARD FRAMES (NOT IN STORE) ---- */
 {id:'fx_golden_vault', name:'Golden Vault', rarity:'mythic', price:0, exclusive:'budget_clash', motion:'royal', mods:'sh ray orb pls spk', badges:['crown'],   tag:'TYCOON',   desc:'Exclusive Budget Clash vault frame earned from ₹1 Cr Jackpots & streaks'},
 {id:'fx_neon_heart',   name:'Neon Heart',   rarity:'mythic', price:0, exclusive:'couple_arena', motion:'royal', mods:'sh orb pls spk',     badges:['diamond'], tag:'SOULMATE', desc:'Exclusive Couple Arena neon heart frame earned from Mind Sync & Vibe Meter'}
];

const CLASSIC_FRAME_META={
  none:    {id:'none',    name:'Plain',       rarity:'rare',      price:0, motion:'none',   desc:'Clean transparent profile avatar'},
  flame:   {id:'flame',   name:'Fire Ring',   rarity:'epic',      price:0, motion:'flame',  desc:'Warm flickering flame halo with glowing embers'},
  wings:   {id:'wings',   name:'Royal Wings', rarity:'legendary', price:0, motion:'wings',  desc:'Soft fluttering golden wings with lavender sparkle ring'},
  crown:   {id:'crown',   name:'Crown',       rarity:'epic',      price:0, motion:'royal',  desc:'Royal golden ring with gently levitating crown'},
  star:    {id:'star',    name:'Starlight',   rarity:'rare',      price:0, motion:'cosmic', desc:'Twinkling rose starlight orbit ring'},
  neon:    {id:'neon',    name:'Neon',        rarity:'epic',      price:0, motion:'cosmic', desc:'Dual-ring electric teal & magenta neon pulse'},
  ice:     {id:'ice',     name:'Frost',       rarity:'rare',      price:0, motion:'royal',  desc:'Crystalline frost shimmer ring with icy glint'},
  rainbow: {id:'rainbow', name:'Rainbow',     rarity:'epic',      price:0, motion:'cosmic', desc:'Smooth rotating rainbow prism halo'},
  dev:     {id:'dev',     name:'DEV 99',      rarity:'mythic',    price:0, motion:'royal',  desc:'Signature Developer crest with royal sheen & crown'}
};

/* Exclusive Top 1-3 Leaderboard Package (Frames, Banners, Avatars, Badges) - NEVER sold in store */
const LB_EXCLUSIVE_ASSETS={
  1:{
    rank:1,
    title:'Top #1 Sovereign Champion',
    frame:'fx_top1',
    frameLabel:'Top #1 Sovereign Ring',
    banner:'bn-lb-top1',
    bannerLabel:'Top #1 Sovereign Throne Banner',
    avatar:'lb_av_top1',
    avatarLabel:'Sovereign Crown Crest',
    badge:'TOP #1 CHAMPION',
    badgeClass:'lb-badge-1',
    defaultCoins:100,
    days:1
  },
  2:{
    rank:2,
    title:'Top #2 Celestial Elite',
    frame:'fx_top2',
    frameLabel:'Top #2 Celestial Ring',
    banner:'bn-lb-top2',
    bannerLabel:'Top #2 Celestial Silver Banner',
    avatar:'lb_av_top2',
    avatarLabel:'Celestial Silver Crest',
    badge:'TOP #2 ELITE',
    badgeClass:'lb-badge-2',
    defaultCoins:60,
    days:1
  },
  3:{
    rank:3,
    title:'Top #3 Ember Master',
    frame:'fx_top3',
    frameLabel:'Top #3 Ember Ring',
    banner:'bn-lb-top3',
    bannerLabel:'Top #3 Ember Bronze Banner',
    avatar:'lb_av_top3',
    avatarLabel:'Ember Bronze Shield',
    badge:'TOP #3 MASTER',
    badgeClass:'lb-badge-3',
    defaultCoins:30,
    days:1
  }
};

const LB_EXCLUSIVE_BANNERS=[
  ['bn-lb-top1','Top #1 Sovereign Throne'],
  ['bn-lb-top2','Top #2 Celestial Silver'],
  ['bn-lb-top3','Top #3 Ember Bronze']
];

const LB_EXCLUSIVE_KEYS=new Set([
  'frame:fx_top1','frame:fx_top2','frame:fx_top3',
  'banner:bn-lb-top1','banner:bn-lb-top2','banner:bn-lb-top3',
  'avatar:lb_av_top1','avatar:lb_av_top2','avatar:lb_av_top3',
  'badge:lb_top1','badge:lb_top2','badge:lb_top3'
]);
const isRankExclusiveKey=k=>LB_EXCLUSIVE_KEYS.has(String(k||''));

const FX_MAP=Object.fromEntries(FX_FRAMES.map(f=>[f.id,f]));
const isFxFrame=id=>!!FX_MAP[id];

/* =====================================================================
   UPLOADED FRAMES (no code needed for new frames)
   Admin store item: {kind:'frame', value:'up_lion', fileUrl:'https://...webp', name, basePrice}
   registerUploadedFrames() puts such items into FX_MAP + profile frame lists,
   so av() / mic seats / profile / chat all show them automatically.
   ===================================================================== */
const UP_FRAME_IDS=new Set();
const _upEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function _syncUploadedLists(){
  const targets=[];
  if(typeof FX_USER_LISTS!=='undefined'&&FX_USER_LISTS&&Array.isArray(FX_USER_LISTS.frame))targets.push(FX_USER_LISTS.frame);
  if(typeof USER_FRAMES!=='undefined'&&Array.isArray(USER_FRAMES))targets.push(USER_FRAMES);
  targets.forEach(arr=>{
    for(let i=arr.length-1;i>=0;i--){if(arr[i]&&arr[i]._up)arr.splice(i,1)}
  });
  UP_FRAME_IDS.forEach(id=>{
    const row=[id,FX_MAP[id].name];row._up=1;
    targets.forEach(arr=>arr.push(row));
  });
}

/* returns true when something changed (caller can re-render) */
function registerUploadedFrames(items){
  const list=Array.isArray(items)?items:[];
  const next=new Map();
  list.forEach(it=>{
    if(!it||it.kind!=='frame')return;
    const id=String(it.value||'').trim();
    const url=String(it.fileUrl||'').trim();
    if(!/^[a-z0-9_-]{2,40}$/i.test(id)||!/^https:\/\//i.test(url))return;
    if(FX_MAP[id]&&!UP_FRAME_IDS.has(id))return; /* never override a built-in frame */
    next.set(id,{id,name:String(it.name||id),rarity:'epic',price:Number(it.basePrice)||0,motion:'none',mods:'',
      desc:String(it.description||'Animated frame'),upload:url,inset:Number(it.fileInset)||0});
  });
  let changed=false;
  UP_FRAME_IDS.forEach(id=>{if(!next.has(id)){delete FX_MAP[id];UP_FRAME_IDS.delete(id);changed=true}});
  next.forEach((d,id)=>{
    const old=FX_MAP[id];
    if(!old||old.upload!==d.upload||old.inset!==d.inset||old.name!==d.name||old.price!==d.price)changed=true;
    FX_MAP[id]=d;UP_FRAME_IDS.add(id);
  });
  if(changed)_syncUploadedLists();
  return changed;
}

function getFrameMotionProfile(frameId){
  const id=String(frameId||'none').trim()||'none';
  if(id==='none'){
    return {primary:'none',classes:'',icon:'○',label:'Clean Transparent'};
  }
  const fx=FX_MAP[id];
  const classic=CLASSIC_FRAME_META[id];
  const rawMotion=(fx&&fx.motion)||(classic&&classic.motion)||'cosmic';
  const tokens=String(rawMotion).split(/\s+/).filter(k=>FX_MOTION_STYLES[k]);
  const list=tokens.length?tokens:['cosmic'];
  const first=FX_MOTION_STYLES[list[0]];
  return {
    primary:first.id,
    all:list,
    classes:list.map(k=>FX_MOTION_STYLES[k].cls).join(' '),
    icon:first.icon,
    label:list.length>1
      ? list.map(k=>FX_MOTION_STYLES[k].label.split('&')[0].trim()).join(' + ')
      : first.label
  };
}

function getFrameMeta(frameId){
  const id=String(frameId||'none').trim()||'none';
  const fx=FX_MAP[id];
  const cl=CLASSIC_FRAME_META[id];
  const mp=getFrameMotionProfile(id);
  if(fx){
    return {
      ...fx,
      isFx:true,
      motionProfile:mp
    };
  }
  if(cl){
    return {
      ...cl,
      isFx:false,
      motionProfile:mp
    };
  }
  return {
    id,
    name:id,
    rarity:'rare',
    price:0,
    desc:'Animated profile avatar frame',
    isFx:false,
    motionProfile:mp
  };
}

function syncFrameToRooms(rooms, targetUid, nextFrame){
  const u=String(targetUid||'').trim();
  if(!u||!Array.isArray(rooms))return 0;
  const fr=String(nextFrame||'none').trim()||'none';
  let updatedCount=0;
  rooms.forEach(rm=>{
    if(!rm||typeof rm!=='object')return;
    let touched=false;
    if(rm.seats&&typeof rm.seats==='object'){
      Object.keys(rm.seats).forEach(k=>{
        const s=rm.seats[k];
        if(s&&String(s.uid||'')===u&&s.frame!==fr){
          s.frame=fr;
          touched=true;
        }
      });
    }
    if(rm.members&&typeof rm.members==='object'&&rm.members[u]&&rm.members[u].frame!==fr){
      rm.members[u].frame=fr;
      touched=true;
    }
    const ownUid=String(rm.ownerUid||rm.hostUid||'').trim();
    if(ownUid===u&&rm.ownerFrame!==fr){
      rm.ownerFrame=fr;
      touched=true;
    }
    if(touched)updatedCount++;
  });
  return updatedCount;
}

const FX_SVG={
 crown:'<fxl class="bd cr"><svg viewBox="0 0 40 26"><path d="M3 22 1 6l10 7L20 2l9 11 10-7-2 16z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="22" width="34" height="3.6" rx="1.8" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.2"/><circle cx="20" cy="9" r="2" fill="var(--bd2)"/><circle cx="6" cy="9" r="1.4" fill="var(--bd2)"/><circle cx="34" cy="9" r="1.4" fill="var(--bd2)"/></svg></fxl>',
 diamond:'<fxl class="bd dm"><svg viewBox="0 0 30 26"><path d="M8 2h14l7 8-14 15L1 10z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.6" stroke-linejoin="round"/><path d="M1 10h28M8 2l7 8 7-8M15 10v15" fill="none" stroke="var(--bd2)" stroke-width="1.1" stroke-linejoin="round"/></svg></fxl>',
 wings:(function(){
   const w='<path d="M80 44C60 36 34 22 4 6c14 22 36 34 76 44z"/><path d="M80 50C58 46 30 40 8 30c14 16 40 24 72 26z"/><path d="M80 56C60 56 38 56 20 54c12 12 36 12 60 8z"/>';
   return '<fxl class="bd wg"><svg viewBox="-40 0 280 80" preserveAspectRatio="xMidYMid meet"><g fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.3" stroke-linejoin="round"><g class="wing-l" transform="translate(-40 0)">'+w+'</g><g class="wing-r" transform="translate(200 0) scale(-1 1)"><g transform="translate(-40 0)">'+w+'</g></g></g></svg></fxl>';
 })(),
 queen_wings:(function(){
   const w='<path d="M84 44C62 28 32 10 2 2c10 18 28 32 54 40 10 3 20 4 28 2z"/><path d="M82 50C58 42 30 32 6 24c12 16 34 25 76 28z"/><path d="M80 58C60 58 38 58 18 52c14 13 38 14 62 6z"/><circle cx="24" cy="18" r="2.6" fill="#fff7d6" stroke="none"/><circle cx="38" cy="36" r="2" fill="#fff7d6" stroke="none"/>';
   return '<fxl class="bd wg wg-queen"><svg viewBox="-44 -4 288 86" preserveAspectRatio="xMidYMid meet"><g fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.25" stroke-linejoin="round"><g class="wing-l" transform="translate(-40 0)">'+w+'</g><g class="wing-r" transform="translate(200 0) scale(-1 1)"><g transform="translate(-40 0)">'+w+'</g></g></g></svg></fxl>';
 })(),
 swan_wings:(function(){
   const w='<path d="M84 46C64 26 38 8 10 4c8 18 22 32 48 40 10 3 18 4 26 2z"/><path d="M82 54C60 44 34 34 10 28c10 16 32 26 72 28z"/><path d="M78 62C58 62 36 60 18 52c12 14 34 18 60 10z"/><path d="M58 26C44 18 30 14 18 14" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".85"/>';
   return '<fxl class="bd wg wg-swan"><svg viewBox="-44 -4 288 88" preserveAspectRatio="xMidYMid meet"><g fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.2" stroke-linejoin="round"><g class="wing-l" transform="translate(-40 0)">'+w+'</g><g class="wing-r" transform="translate(200 0) scale(-1 1)"><g transform="translate(-40 0)">'+w+'</g></g></g></svg></fxl>';
 })(),
 flame_crest:'<fxl class="bd fl-crest"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><path d="M50 3C55 12 63 14 60 24C67 19 72 25 68 34C61 28 56 26 50 25C44 26 39 28 32 34C28 25 33 19 40 24C37 14 45 12 50 3Z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 64C4 52 7 39 16 33C13 44 17 52 21 58Z" fill="var(--bd1)" opacity=".88"/><path d="M88 64C96 52 93 39 84 33C87 44 83 52 79 58Z" fill="var(--bd1)" opacity=".88"/><path d="M50 9C53 16 56 19 50 23C44 19 47 16 50 9Z" fill="#fff6c2"/></svg></fxl>',
 phoenix_crescent:(function(){
   const w='<path d="M82 46C60 32 32 18 4 6c12 20 34 33 78 42z"/><path d="M80 54C56 48 28 42 8 32c14 16 38 24 72 24z"/>';
   return '<fxl class="bd wg wg-phx"><svg viewBox="-42 -8 284 96" preserveAspectRatio="xMidYMid meet"><g fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.3" stroke-linejoin="round"><g class="wing-l" transform="translate(-40 4)">'+w+'</g><g class="wing-r" transform="translate(200 4) scale(-1 1)"><g transform="translate(-40 4)">'+w+'</g></g></g><path d="M100 -4A14 14 0 1 0 112 16A10.5 10.5 0 1 1 100 -4Z" fill="#fff4b8" stroke="var(--bd2)" stroke-width="1.2"/></svg></fxl>';
 })(),
 knight_crest:'<fxl class="bd kn-crest"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><path d="M50 4L61 12L57 25L50 29L43 25L39 12Z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 11C48 8.5 44 9 44 12.2C44 15.2 50 18.8 50 18.8C50 18.8 56 15.2 56 12.2C56 9 52 8.5 50 11Z" fill="#ff3d6e" stroke="#fff3c4" stroke-width=".9"/><path d="M14 58L6 48L15 44L20 55Z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.2"/><path d="M86 58L94 48L85 44L80 55Z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.2"/></svg></fxl>',
 moon_sentinel:'<fxl class="bd mn-crest"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"><path d="M52 3A13.5 13.5 0 1 0 64 22A10.2 10.2 0 1 1 52 3Z" fill="var(--bd1)" stroke="var(--bd2)" stroke-width="1.3"/><polygon points="33,13 35,18 40,19 36,22 37,27 33,24 29,27 30,22 26,19 31,18" fill="#e0f2fe"/><polygon points="69,14 70.5,17.5 74,18.2 71.2,20.5 72,24 69,22 66,24 66.8,20.5 64,18.2 67.5,17.5" fill="#bae6fd"/></svg></fxl>',
 laurel:(function(){
   let s='';
   for(let i=0;i<9;i++){
     const a=Math.PI*(0.62+i*0.095),x=50+45*Math.cos(a),y=50+45*Math.sin(a),deg=a*180/Math.PI+90+(i<4?-14:14);
     const leaf=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7.4" ry="3.1" transform="rotate(${deg.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
     s+=leaf+`<g transform="translate(100 0) scale(-1 1)">${leaf}</g>`;
   }
   return '<fxl class="bd lr"><svg viewBox="0 0 100 100"><g fill="var(--bd1)" stroke="var(--bd2)" stroke-width=".9">'+s+'</g></svg></fxl>';
 })()
};

function fxFrameHtml(id,size){
  const d=FX_MAP[id];if(!d)return '';
  const lite=(size||44)<=40?' lite':'';
  if(d.upload){
    const st=d.inset>0?` style="inset:-${Math.min(d.inset,60)}%"`:'';
    return `<fxl class="fx fx-up${lite}" data-frame-id="${_upEsc(id)}" data-motion="none" aria-hidden="true"${st}>`+
      `<img src="${_upEsc(d.upload)}" alt="" decoding="async" draggable="false" referrerpolicy="no-referrer"></fxl>`;
  }
  const mp=getFrameMotionProfile(id);
  return `<fxl class="fx ${id.replace(/_/g,'-')} ${d.mods||''} ${mp.classes}${lite}" data-frame-id="${id}" data-motion="${mp.primary}" aria-hidden="true">`+
    '<fxl class="la"></fxl><fxl class="lb"></fxl><fxl class="lc"></fxl><fxl class="ld"></fxl><fxl class="le"></fxl>'+
    '<fxl class="lk k1"></fxl><fxl class="lk k2"></fxl><fxl class="lk k3"></fxl>'+
    (d.badges||[]).map(b=>FX_SVG[b]||'').join('')+
    (d.tag?`<fxl class="bd tg">${d.tag}</fxl>`:'')+
  '</fxl>';
}
const fxRarityPill=r=>{const x=FX_RARITY[r];return x?`<span class="dur-pill" style="color:${x.color};border-color:${x.color}">${x.label}</span>`:''};

const FX_TEXTS=[
 ['fxt-aurora','Aurora Name',58,'Flowing northern-lights name'],['fxt-crimson','Crimson Name',56,'Blood-red glowing name'],
 ['fxt-galaxy','Galaxy Name',60,'Violet cosmos name'],['fxt-prism','Prism Name',62,'Rainbow spectrum name'],
 ['fxt-void','Void Name',58,'Dark purple energy name'],['fxt-thunder','Thunder Name',60,'Yellow-blue lightning name'],
 ['fxt-sakura','Sakura Name',54,'Soft pink blossom name'],['fxt-chrome','Chrome Name',52,'Polished silver name'],
 ['fxt-emerald','Emerald Name',54,'Green gem name'],['fxt-solar','Solar Name',64,'Burning sun gold name']
];
const FX_BANNERS=[
 ['bn-fx-gold','Royal Gold Banner',70,'Moving gold with shine sweep'],['bn-fx-aurora','Aurora Flow Banner',66,'Northern lights banner'],
 ['bn-fx-galaxy','Galaxy Banner',68,'Deep space banner'],['bn-fx-crimson','Crimson Blade Banner',64,'Red and black banner'],
 ['bn-fx-void','Void Rift Banner',66,'Dark purple banner'],['bn-fx-frost','Frost Banner',62,'Icy blue banner'],
 ['bn-fx-solar','Solar Banner',70,'Burning sun banner'],['bn-fx-prism','Prism Banner',72,'Rainbow banner'],
 ['bn-fx-ember','Ember Banner',66,'Fire glow banner'],['bn-fx-ocean','Ocean Banner',62,'Deep blue waves banner']
];
const FX_MSGS=[
 ['msg-fx-gold','Gold Flow Border',55,'Animated gold chat border'],['msg-fx-aurora','Aurora Flow Border',58,'Animated aurora border'],
 ['msg-fx-crimson','Crimson Flow Border',55,'Animated crimson border'],['msg-fx-galaxy','Galaxy Flow Border',58,'Animated galaxy border'],
 ['msg-fx-frost','Frost Flow Border',55,'Animated icy border'],['msg-fx-toxic','Toxic Flow Border',55,'Animated lime border']
];

/* Strictly excludes rank:1/2/3 & game-exclusive frames from Store */
const FX_STORE_ROWS={
  frame:FX_FRAMES.filter(f=>!f.rank&&!f.exclusive).map(f=>[f.id,f.name,f.price,f.desc]),
  text:FX_TEXTS, banner:FX_BANNERS, msg:FX_MSGS
};

/* Profile pick lists (exclusive Top 1-3 banners/frames included only for lookup; Profile filters by active unlock!) */
const FX_USER_LISTS={
  frame:FX_FRAMES.map(f=>[f.id,f.name]),
  text:FX_TEXTS.map(t=>[t[0],t[1].replace(' Name','')]),
  banner:[...FX_BANNERS.map(b=>[b[0],b[1].replace(' Banner','')]),...LB_EXCLUSIVE_BANNERS],
  msg:FX_MSGS.map(m=>[m[0],m[1].replace(' Flow Border','')])
};

/* Cached store items (localStorage) so uploaded frames show instantly, before Firestore loads */
try{registerUploadedFrames(JSON.parse(localStorage.getItem('sg_store_custom')||'[]'))}catch{}

const FxFrameEngine={
  registerUploadedFrames,
  FX_RARITY,
  FX_MOTION_STYLES,
  FX_FRAMES,
  CLASSIC_FRAME_META,
  FX_MAP,
  isFxFrame,
  isRankExclusiveKey,
  getFrameMotionProfile,
  getFrameMeta,
  syncFrameToRooms,
  fxFrameHtml,
  fxRarityPill
};

if(typeof window!=='undefined'){
  window.FxFrameEngine=FxFrameEngine;
  window.getFrameMotionProfile=getFrameMotionProfile;
  window.getFrameMeta=getFrameMeta;
  window.syncFrameToRooms=syncFrameToRooms;
  window.registerUploadedFrames=registerUploadedFrames;
}
if(typeof module!=='undefined'&&module.exports){
  module.exports=FxFrameEngine;
}
