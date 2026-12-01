"use strict";
/* =====================================================================
   FULL-SCREEN VOICE / PARTY ROOMS (v36-patched)
   - Clean MediaStream track release (track.stop()) on mute, seat leave/switch, and room exit
   - Safe seat/mic state sync without breaking existing music/video search modals
   - Polished room UI & mobile dock layout
   ===================================================================== */

const PARTY_MODES_META = {
  normal: { id: 'normal', name: 'Normal', badge: 'Voice', desc: 'Owner stage + mic seats & listener slots.' },
  acquaint: { id: 'acquaint', name: 'Acquaint', badge: 'Acquaint', desc: 'Spotlight pair + quick icebreaker prompts.' },
  auction: { id: 'auction', name: 'Auction', badge: 'Auction', desc: 'Spotlight stage, bidding tiers & TOP gifter.' },
  video: { id: 'video', name: 'Video', badge: 'Watch', desc: 'Synced YouTube watch-together stage + seats.' },
  games: { id: 'games', name: 'Games', badge: 'Games', desc: 'In-room party mini-games & Arena launches.' }
};

const PARTY_BG_META = (() => {
  const list = (typeof window !== 'undefined' && window.PartyRoomRules && Array.isArray(window.PartyRoomRules.ROOM_BACKGROUNDS))
    ? window.PartyRoomRules.ROOM_BACKGROUNDS
    : [
        { id: 'club', name: 'Club', minLevel: 1, ownedUnlock: true, category: 'Featured', accent: '#60a5fa', css: 'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(56, 130, 246, .22), transparent 62%), linear-gradient(172deg, #070b14 0%, #0d1526 52%, #070a12 100%)' },
        { id: 'diamonden_party', name: 'Diamonden Party', minLevel: 2, ownedUnlock: true, category: 'Featured', accent: '#e2c275', css: 'radial-gradient(ellipse 80% 42% at 50% 0%, rgba(226, 194, 117, .24), transparent 60%), linear-gradient(170deg, #0d0c16 0%, #171426 48%, #0a0b13 100%)' },
        { id: 'stars_world', name: 'Stars of a different world', minLevel: 3, ownedUnlock: true, category: 'Featured', accent: '#a5b4fc', css: 'radial-gradient(ellipse 90% 46% at 50% 4%, rgba(99, 102, 241, .24), transparent 60%), linear-gradient(172deg, #050814 0%, #0d122b 50%, #060915 100%)' },
        { id: 'future_city', name: 'Future City', minLevel: 4, ownedUnlock: true, category: 'Featured', accent: '#38bdf8', css: 'radial-gradient(ellipse 85% 40% at 50% 0%, rgba(14, 165, 233, .22), transparent 58%), linear-gradient(172deg, #060d18 0%, #0a1929 52%, #050a13 100%)' },
        { id: 'custom', name: 'Custom background', minLevel: 5, ownedUnlock: true, category: 'Custom', accent: '#cbd5e1', css: 'radial-gradient(ellipse 80% 42% at 50% 0%, rgba(148, 163, 184, .18), transparent 60%), linear-gradient(172deg, #0a0f1a 0%, #11192a 54%, #070b13 100%)' },
        { id: 'stage', name: 'Royal Stage', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#d9b366', css: 'radial-gradient(ellipse 80% 40% at 50% 2%, rgba(217, 179, 102, .2), transparent 58%), linear-gradient(172deg, #100d18 0%, #191326 52%, #090a12 100%)' },
        { id: 'grid', name: 'Cyber Grid', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#38bdf8', css: 'radial-gradient(ellipse 80% 42% at 50% 4%, rgba(56, 189, 248, .18), transparent 58%), linear-gradient(172deg, #070e1b 0%, #0e1a30 54%, #060911 100%)' },
        { id: 'neon', name: 'Midnight Violet', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#a78bfa', css: 'radial-gradient(ellipse 80% 42% at 24% 8%, rgba(139, 92, 246, .2), transparent 58%), linear-gradient(170deg, #0b1022 0%, #15122e 52%, #080b16 100%)' },
        { id: 'royal', name: 'Velvet Lounge', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#eab308', css: 'radial-gradient(ellipse 80% 42% at 50% 8%, rgba(234, 179, 8, .18), transparent 58%), linear-gradient(170deg, #180c17 0%, #221124 52%, #0c0913 100%)' }
      ];
  const map = {};
  list.forEach((b) => { map[b.id] = b; });
  return map;
})();

const PARTY_COVERS = {
  cover_tensura: { name: 'Tensura Crest', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1 55%,#a855f7)', glyph: '✦' },
  cover_crown: { name: 'Royal Crown', bg: 'linear-gradient(135deg,#f59e0b,#dc2626 60%,#7c2d12)', glyph: '👑' },
  cover_cyber: { name: 'Cyber Pulse', bg: 'linear-gradient(135deg,#06b6d4,#2563eb 55%,#1e1b4b)', glyph: '⚡' },
  cover_sakura: { name: 'Sakura Night', bg: 'linear-gradient(135deg,#f472b6,#db2777 55%,#581c87)', glyph: '🌸' },
  cover_emerald: { name: 'Emerald Club', bg: 'linear-gradient(135deg,#10b981,#0d9488 55%,#0f172a)', glyph: '💎' },
  cover_cinema: { name: 'Cinema Gold', bg: 'linear-gradient(135deg,#fbbf24,#7c3aed 60%,#0f172a)', glyph: '🎬' }
};

const PARTY_TAGS = ['Friends', 'Music', 'Game', 'Chats'];
const PARTY_LOBBY_CATEGORIES = ['All', 'Friends', 'Music', 'Video', 'Game', 'Chats'];
const MIC_SEAT_LIMIT = 4;
let partyLobbyCategory = 'All';
const unlockedRoomPasswords = new Set();

function stopMediaStreamTracks(stream) {
  if (!stream || typeof stream.getTracks !== 'function') return;
  try {
    stream.getTracks().forEach((t) => {
      try {
        t.onended = null;
        t.onmute = null;
        t.onunmute = null;
        t.enabled = false;
        t.stop();
      } catch {}
    });
  } catch {}
}

console.log("Party.js patched helper ready:", typeof stopMediaStreamTracks);


function releaseMicAndSeatState(rm, targetUid) {
  if (!rm || !rm.seats) return rm;
  const uId = targetUid || uid;
  const nextSeats = {};
  Object.keys(rm.seats).forEach((k) => {
    const occ = rm.seats[k];
    if (occ && occ.uid !== uId) nextSeats[k] = occ;
  });
  rm.seats = nextSeats;
  if (uId === uid && typeof PartyWebRtcMesh !== 'undefined' && PartyWebRtcMesh && typeof PartyWebRtcMesh.setMicMuted === 'function') {
    PartyWebRtcMesh.setMicMuted(true);
  }
  return rm;
}

function polishRoomUiShell(rootEl) {
  if (!rootEl) return;
  const dock = rootEl.querySelector('#pfsDockSlot');
  if (dock) dock.classList.add('pfs-dock-clean');
  const stage = rootEl.querySelector('#pfsStageSlot');
  if (stage) stage.classList.add('pfs-stage-clean');
}
