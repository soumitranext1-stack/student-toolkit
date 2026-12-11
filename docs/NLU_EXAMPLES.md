# MiniNlu — Hinglish Voice Command Examples & Expected Intents (125 Cases)

> Tested automatically via `node --test mini-nlu.test.cjs` against the exact JS mirror of `MiniNlu.java`.
> Every example verifies intent classification, key slot extraction, and zero garbage song/app fallbacks.

## 1. PLAY_VISIBLE_ITEM (30 Examples — Long Sentences, Misspellings, Relative & Ordinals)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Position |
| --- | --- | --- | --- |
| 1 | `niche vala vidiyo jo dikh raha hai skrin usako` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 2 | `neeche wala video jo screen par dikh raha hai usko chalao` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 3 | `neeche wala` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 4 | `niche vala` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 5 | `nichay waala vedio chala do bhai` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 6 | `neeche jo video dikh raha hai usko play karo` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 7 | `agla result chalao` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 8 | `next result` | `PLAY_VISIBLE_ITEM` | `BELOW` |
| 9 | `upar wala` | `PLAY_VISIBLE_ITEM` | `ABOVE` |
| 10 | `ooper vala vidiyo chalao` | `PLAY_VISIBLE_ITEM` | `ABOVE` |
| 11 | `upar wala video jo screen pe hai usko laga do` | `PLAY_VISIBLE_ITEM` | `ABOVE` |
| 12 | `pichla result chalao` | `PLAY_VISIBLE_ITEM` | `ABOVE` |
| 13 | `pehla` | `PLAY_VISIBLE_ITEM` | `FIRST` |
| 14 | `pehla wala chalao` | `PLAY_VISIBLE_ITEM` | `FIRST` |
| 15 | `pahla video play karo` | `PLAY_VISIBLE_ITEM` | `FIRST` |
| 16 | `first video chala do bhai` | `PLAY_VISIBLE_ITEM` | `FIRST` |
| 17 | `dusra` | `PLAY_VISIBLE_ITEM` | `SECOND` |
| 18 | `dusra wala chalao` | `PLAY_VISIBLE_ITEM` | `SECOND` |
| 19 | `doosra vidiyo jo screen par hai usko chala de` | `PLAY_VISIBLE_ITEM` | `SECOND` |
| 20 | `second wala play karo` | `PLAY_VISIBLE_ITEM` | `SECOND` |
| 21 | `teesra wala chalao` | `PLAY_VISIBLE_ITEM` | `THIRD` |
| 22 | `tisra video laga do` | `PLAY_VISIBLE_ITEM` | `THIRD` |
| 23 | `chautha wala` | `PLAY_VISIBLE_ITEM` | `FOURTH` |
| 24 | `paanchva video chalao` | `PLAY_VISIBLE_ITEM` | `FIFTH` |
| 25 | `last wala chalao` | `PLAY_VISIBLE_ITEM` | `LAST` |
| 26 | `aakhri video chala do` | `PLAY_VISIBLE_ITEM` | `LAST` |
| 27 | `sabse neeche wala video chalao` | `PLAY_VISIBLE_ITEM` | `LAST` |
| 28 | `jo dikh raha hai usko chalao` | `PLAY_VISIBLE_ITEM` | `ON_SCREEN` |
| 29 | `screen par jo video dikh raha hai chalao` | `PLAY_VISIBLE_ITEM` | `ON_SCREEN` |
| 30 | `saamne wala video play karo` | `PLAY_VISIBLE_ITEM` | `ON_SCREEN` |

## 2. PLAY_SONG (25 Examples — Artists, Titles, Moods, Apps)

| # | Spoken Hinglish Phrase | Expected Intent | Expected AppHint |
| --- | --- | --- | --- |
| 31 | `Arijit Singh ka gaana chala do` | `PLAY_SONG` | `` |
| 32 | `Arijit Singh ka gaana` | `PLAY_SONG` | `` |
| 33 | `Atif Aslam ke songs sunao` | `PLAY_SONG` | `` |
| 34 | `Kesariya song play karo` | `PLAY_SONG` | `` |
| 35 | `YouTube par Kesariya lagao` | `PLAY_SONG` | `youtube` |
| 36 | `YouTube Vanced par Tum Hi Ho chala do` | `PLAY_SONG` | `vanced` |
| 37 | `YouTube vanished par Arijit Singh ka gaana chalao` | `PLAY_SONG` | `vanced` |
| 38 | `ReVanced par romantic song play karo` | `PLAY_SONG` | `revanced` |
| 39 | `YouTube Music par Chaleya baja do` | `PLAY_SONG` | `yt_music` |
| 40 | `Spotify par Apna Bana Le play karo` | `PLAY_SONG` | `spotify` |
| 41 | `JioSaavn par Kishore Kumar ka gaana` | `PLAY_SONG` | `jiosaavn` |
| 42 | `Wynk par Punjabi song chalao` | `PLAY_SONG` | `wynk` |
| 43 | `gaana chala do` | `PLAY_SONG` | `` |
| 44 | `koi bhi hindi song laga do` | `PLAY_SONG` | `` |
| 45 | `kuch bhi gaana bajao` | `PLAY_SONG` | `` |
| 46 | `romantic songs play karo` | `PLAY_SONG` | `` |
| 47 | `sad song sunao` | `PLAY_SONG` | `` |
| 48 | `party music chala do` | `PLAY_SONG` | `` |
| 49 | `Hanuman Chalisa lagao` | `PLAY_SONG` | `` |
| 50 | `lofi music play karo` | `PLAY_SONG` | `` |
| 51 | `Shreya Ghoshal ke gaane chalao` | `PLAY_SONG` | `` |
| 52 | `Pehla Nasha song play karo` | `PLAY_SONG` | `` |
| 53 | `Bengali song chala do` | `PLAY_SONG` | `` |
| 54 | `Karan Aujla ka gaana laga do` | `PLAY_SONG` | `` |
| 55 | `old 90s hindi song play karo` | `PLAY_SONG` | `` |

## 3. OPEN_APP (20 Examples)

| # | Spoken Hinglish Phrase | Expected Intent | Expected AppName |
| --- | --- | --- | --- |
| 56 | `Instagram kholo` | `OPEN_APP` | `instagram` |
| 57 | `insta open karo` | `OPEN_APP` | `instagram` |
| 58 | `WhatsApp khol do` | `OPEN_APP` | `whatsapp` |
| 59 | `YouTube kholo` | `OPEN_APP` | `youtube` |
| 60 | `YouTube Vanced open karo` | `OPEN_APP` | `youtube vanced` |
| 61 | `Spotify kholo` | `OPEN_APP` | `spotify` |
| 62 | `Chrome open karo` | `OPEN_APP` | `chrome` |
| 63 | `Settings kholo` | `OPEN_APP` | `settings` |
| 64 | `Camera open karo` | `OPEN_APP` | `camera` |
| 65 | `Gallery kholo` | `OPEN_APP` | `gallery` |
| 66 | `Paytm open karo` | `OPEN_APP` | `paytm` |
| 67 | `PhonePe kholo` | `OPEN_APP` | `phonepe` |
| 68 | `Telegram open karo` | `OPEN_APP` | `telegram` |
| 69 | `Snapchat kholo` | `OPEN_APP` | `snapchat` |
| 70 | `Pinterest open karo` | `OPEN_APP` | `pinterest` |
| 71 | `RailOne kholo` | `OPEN_APP` | `railone` |
| 72 | `Play Store open karo` | `OPEN_APP` | `play store` |
| 73 | `Calculator kholo` | `OPEN_APP` | `calculator` |
| 74 | `Gmail open karo` | `OPEN_APP` | `gmail` |
| 75 | `Netflix kholo` | `OPEN_APP` | `netflix` |

## 4. SEND_MESSAGE (14 Examples)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Platform |
| --- | --- | --- | --- |
| 76 | `Riya ko message karo` | `SEND_MESSAGE` | `instagram` |
| 77 | `Riya ko hello bhej do` | `SEND_MESSAGE` | `instagram` |
| 78 | `Instagram par Riya ko hi bhejo` | `SEND_MESSAGE` | `instagram` |
| 79 | `Priya ko good morning send karo` | `SEND_MESSAGE` | `instagram` |
| 80 | `Amit ko dm karo` | `SEND_MESSAGE` | `instagram` |
| 81 | `WhatsApp par Rahul ko hi bhej do` | `SEND_MESSAGE` | `whatsapp` |
| 82 | `Rahul ko whatsapp par message karo` | `SEND_MESSAGE` | `whatsapp` |
| 83 | `WhatsApp me Mummy ko aa raha hoon bhejo` | `SEND_MESSAGE` | `whatsapp` |
| 84 | `Neha ko msg bhej do` | `SEND_MESSAGE` | `instagram` |
| 85 | `send message to Riya` | `SEND_MESSAGE` | `instagram` |
| 86 | `message Riya hello` | `SEND_MESSAGE` | `instagram` |
| 87 | `on whatsapp send message to Rahul hi` | `SEND_MESSAGE` | `whatsapp` |
| 88 | `Rohan ko kya kar rahe ho likh do` | `SEND_MESSAGE` | `instagram` |
| 89 | `Sneha ko massage bhej` | `SEND_MESSAGE` | `instagram` |

## 5. SEARCH_IN_APP, SCROLL, MEDIA_CONTROL & STATUS (21 Examples)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slot |
| --- | --- | --- | --- |
| 90 | `yahan search karo arijit singh` | `SEARCH_IN_APP` | `arijit singh` |
| 91 | `isme cricket highlights search karo` | `SEARCH_IN_APP` | `cricket highlights` |
| 92 | `andar python tutorial dhundo` | `SEARCH_IN_APP` | `python tutorial` |
| 93 | `yahan funny reels khojo` | `SEARCH_IN_APP` | `funny reels` |
| 94 | `neeche scroll karo` | `SCROLL` | `DOWN` |
| 95 | `upar scroll karo` | `SCROLL` | `UP` |
| 96 | `scroll down` | `SCROLL` | `DOWN` |
| 97 | `scroll up` | `SCROLL` | `UP` |
| 98 | `left swipe karo` | `SCROLL` | `LEFT` |
| 99 | `right swipe karo` | `SCROLL` | `RIGHT` |
| 100 | `agla reel` | `SCROLL` | `DOWN` |
| 101 | `pichla reel` | `SCROLL` | `UP` |
| 102 | `sabse upar jao` | `SCROLL` | `TOP` |
| 103 | `agla gaana` | `MEDIA_CONTROL` | `NEXT` |
| 104 | `next song` | `MEDIA_CONTROL` | `NEXT` |
| 105 | `pichla gaana` | `MEDIA_CONTROL` | `PREV` |
| 106 | `pause` | `MEDIA_CONTROL` | `PAUSE` |
| 107 | `resume` | `MEDIA_CONTROL` | `RESUME` |
| 108 | `status` | `STATUS` | `` |
| 109 | `debug` | `STATUS` | `` |
| 110 | `dibag` | `STATUS` | `` |

## 6. ANTI-FALSE-POSITIVE / NONE (15 Examples — Must NEVER Become Song Search or Bogus App!)

| # | Spoken Hinglish Phrase | Expected Intent | Why `NONE` |
| --- | --- | --- | --- |
| 111 | `bhai yah video hai abhi open hai nahin hai hit song` | `NONE` | Garbled negated chatter — MUST NOT search YouTube! |
| 112 | `xyz` | `NONE` | Unknown single word -> reply with BUILD_TAG |
| 113 | `aaj bohot garmi lag rahi hai yaar` | `NONE` | Random conversation |
| 114 | `bhai ye kya ho gaya phone me` | `NONE` | Random chatter |
| 115 | `abhi kuch open nahi hai` | `NONE` | Negated statement |
| 116 | `video open hai nahin chal raha` | `NONE` | Negated complaint |
| 117 | `mera dost kal aane wala tha` | `NONE` | Random sentence with "wala" |
| 118 | `aaj raat ko khana kya banega` | `NONE` | Random question |
| 119 | `main thodi der baad baat karunga` | `NONE` | Random sentence |
| 120 | `ye phone slow chal raha hai` | `NONE` | Complaint, not play command |
| 121 | `bhai song nahi hai isme` | `NONE` | Negated sentence with "song" |
| 122 | `hit song kya hota hai` | `NONE` | Question with "hit song" |
| 123 | `5 minute ka timer lagao` | `NONE` | Handled by dedicated Timer step (6C) |
| 124 | `5 plus 7` | `NONE` | Handled by dedicated Calculator step (5D) |
| 125 | `torch on karo` | `NONE` | Handled by dedicated Torch step (3) |
