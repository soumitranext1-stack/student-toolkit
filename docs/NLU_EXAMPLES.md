# MiniNlu — Offline Hinglish NLU Examples & Expected Intents (230 Cases)

> Verified automatically via `node --test mini-nlu.test.cjs` against the exact JS mirror of `MiniNlu.java`.
> Covers all 17 intent types (`PLAY_VISIBLE_ITEM`, `PLAY_SONG`, `OPEN_APP`, `SEND_MESSAGE`, `SEARCH_IN_APP`, `SCROLL`, `MEDIA_CONTROL`, `TIMER_ALARM`, `CALL`, `SETTINGS`, `CALC`, `NOTE`, `SMALL_TALK`, `STATUS`, `RESET_CONTEXT`, `REPEAT_ACTION`, `UNKNOWN`), Devanagari->Roman, fuzzy spelling variants, long sentences, Step 3 conversation context references, and anti-false-positive safety rules.

## 1. PLAY_VISIBLE_ITEM (32 Examples — Long Sentences, STT Misspellings, Devanagari, Relative & Ordinals)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 1 | `niche vala vidiyo jo dikh raha hai skrin usako` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 2 | `niche vala vidiyo jo dikh raha hai skrin usako chalao` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 3 | `neeche wala video chalao` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 4 | `neeche wala video jo screen par dikh raha hai usko chalao` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 5 | `neeche wala` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 6 | `niche vala` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 7 | `nichay waala vedio chala do bhai` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 8 | `neeche jo video dikh raha hai usko play karo` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 9 | `नीचे वाला वीडियो चलाओ` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 10 | `agla result chalao` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 11 | `next result` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 12 | `upar wala` | `PLAY_VISIBLE_ITEM` | `position=upar` |
| 13 | `ooper vala vidiyo chalao` | `PLAY_VISIBLE_ITEM` | `position=upar` |
| 14 | `upar wala video jo screen pe hai usko laga do` | `PLAY_VISIBLE_ITEM` | `position=upar` |
| 15 | `pichla result chalao` | `PLAY_VISIBLE_ITEM` | `position=upar` |
| 16 | `pehla` | `PLAY_VISIBLE_ITEM` | `position=pehla` |
| 17 | `pehla wala chalao` | `PLAY_VISIBLE_ITEM` | `position=pehla` |
| 18 | `pahla video play karo` | `PLAY_VISIBLE_ITEM` | `position=pehla` |
| 19 | `first video chala do bhai` | `PLAY_VISIBLE_ITEM` | `position=pehla` |
| 20 | `dusra` | `PLAY_VISIBLE_ITEM` | `position=dusra` |
| 21 | `dusra wala chalao` | `PLAY_VISIBLE_ITEM` | `position=dusra` |
| 22 | `doosra vidiyo jo screen par hai usko chala de` | `PLAY_VISIBLE_ITEM` | `position=dusra` |
| 23 | `second wala play karo` | `PLAY_VISIBLE_ITEM` | `position=dusra` |
| 24 | `teesra wala chalao` | `PLAY_VISIBLE_ITEM` | `position=teesra` |
| 25 | `tisra video laga do` | `PLAY_VISIBLE_ITEM` | `position=teesra` |
| 26 | `chautha wala` | `PLAY_VISIBLE_ITEM` | `position=chautha` |
| 27 | `paanchva video chalao` | `PLAY_VISIBLE_ITEM` | `position=paanchva` |
| 28 | `last wala chalao` | `PLAY_VISIBLE_ITEM` | `position=last` |
| 29 | `aakhri video chala do` | `PLAY_VISIBLE_ITEM` | `position=last` |
| 30 | `sabse neeche wala video chalao` | `PLAY_VISIBLE_ITEM` | `position=last` |
| 31 | `jo dikh raha hai usko chalao` | `PLAY_VISIBLE_ITEM` | `position=screen` |
| 32 | `screen par jo video dikh raha hai chalao` | `PLAY_VISIBLE_ITEM` | `position=screen` |

## 2. PLAY_SONG (26 Examples — Artists, Titles, Moods, Music Apps, Devanagari)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 33 | `Arijit Singh ka gaana chala do` | `PLAY_SONG` | `query=arijit singh` |
| 34 | `अरिजीत सिंह का गाना चला दो` | `PLAY_SONG` | `query=arijit sinh` |
| 35 | `Arijit Singh ka gaana` | `PLAY_SONG` | `query=arijit singh` |
| 36 | `Atif Aslam ke songs sunao` | `PLAY_SONG` | `query=atif aslam` |
| 37 | `Kesariya song play karo` | `PLAY_SONG` | `query=kesariya` |
| 38 | `YouTube par Kesariya lagao` | `PLAY_SONG` | `app=youtube,query=kesariya` |
| 39 | `YouTube Vanced par Tum Hi Ho chala do` | `PLAY_SONG` | `app=vanced,query=tum hi ho` |
| 40 | `YouTube vanished par Arijit Singh ka gaana chalao` | `PLAY_SONG` | `app=vanced,query=arijit singh` |
| 41 | `ReVanced par romantic song play karo` | `PLAY_SONG` | `app=revanced` |
| 42 | `YouTube Music par Chaleya baja do` | `PLAY_SONG` | `app=yt_music,query=chaleya` |
| 43 | `Spotify par Apna Bana Le play karo` | `PLAY_SONG` | `app=spotify,query=apna bana le` |
| 44 | `JioSaavn par Kishore Kumar ka gaana` | `PLAY_SONG` | `app=jiosaavn,query=kishore kumar` |
| 45 | `Wynk par Punjabi song chalao` | `PLAY_SONG` | `app=wynk` |
| 46 | `gaana chala do` | `PLAY_SONG` | `` |
| 47 | `koi bhi hindi song laga do` | `PLAY_SONG` | `` |
| 48 | `kuch bhi gaana bajao` | `PLAY_SONG` | `` |
| 49 | `romantic songs play karo` | `PLAY_SONG` | `` |
| 50 | `sad song sunao` | `PLAY_SONG` | `` |
| 51 | `party music chala do` | `PLAY_SONG` | `` |
| 52 | `Hanuman Chalisa lagao` | `PLAY_SONG` | `query=hanuman chalisa` |
| 53 | `lofi music play karo` | `PLAY_SONG` | `` |
| 54 | `Shreya Ghoshal ke gaane chalao` | `PLAY_SONG` | `query=shreya ghoshal` |
| 55 | `Pehla Nasha song play karo` | `PLAY_SONG` | `query=pehla nasha` |
| 56 | `Bengali song chala do` | `PLAY_SONG` | `` |
| 57 | `Karan Aujla ka gaana laga do` | `PLAY_SONG` | `query=karan aujla` |
| 58 | `old 90s hindi song play karo` | `PLAY_SONG` | `` |

## 3. OPEN_APP (20 Examples — Roman, Misspelled & Devanagari)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 59 | `Instagram kholo` | `OPEN_APP` | `app=instagram` |
| 60 | `इंस्टाग्राम खोलो` | `OPEN_APP` | `app=instagram` |
| 61 | `insta open karo` | `OPEN_APP` | `app=instagram` |
| 62 | `instgram khol do` | `OPEN_APP` | `app=instagram` |
| 63 | `WhatsApp khol do` | `OPEN_APP` | `app=whatsapp` |
| 64 | `YouTube kholo` | `OPEN_APP` | `app=youtube` |
| 65 | `YouTube Vanced open karo` | `OPEN_APP` | `app=youtube vanced` |
| 66 | `Spotify kholo` | `OPEN_APP` | `app=spotify` |
| 67 | `Chrome open karo` | `OPEN_APP` | `app=chrome` |
| 68 | `Settings kholo` | `OPEN_APP` | `app=settings` |
| 69 | `Camera open karo` | `OPEN_APP` | `app=camera` |
| 70 | `Gallery kholo` | `OPEN_APP` | `app=gallery` |
| 71 | `Paytm open karo` | `OPEN_APP` | `app=paytm` |
| 72 | `PhonePe kholo` | `OPEN_APP` | `app=phonepe` |
| 73 | `Telegram open karo` | `OPEN_APP` | `app=telegram` |
| 74 | `Snapchat kholo` | `OPEN_APP` | `app=snapchat` |
| 75 | `Pinterest open karo` | `OPEN_APP` | `app=pinterest` |
| 76 | `RailOne kholo` | `OPEN_APP` | `app=railone` |
| 77 | `Play Store open karo` | `OPEN_APP` | `app=play store` |
| 78 | `Calculator kholo` | `OPEN_APP` | `app=calculator` |

## 4. SEND_MESSAGE (14 Examples — Instagram & WhatsApp)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 79 | `Riya ko message karo` | `SEND_MESSAGE` | `platform=instagram,contact=riya` |
| 80 | `Riya ko hello bhej do` | `SEND_MESSAGE` | `platform=instagram,contact=riya,text=hello` |
| 81 | `Instagram par Riya ko hi bhejo` | `SEND_MESSAGE` | `platform=instagram,contact=riya,text=hi` |
| 82 | `Priya ko good morning send karo` | `SEND_MESSAGE` | `platform=instagram,contact=priya,text=good morning` |
| 83 | `Amit ko dm karo` | `SEND_MESSAGE` | `platform=instagram,contact=amit` |
| 84 | `WhatsApp par Rahul ko hi bhej do` | `SEND_MESSAGE` | `platform=whatsapp,contact=rahul,text=hi` |
| 85 | `Rahul ko whatsapp par message karo` | `SEND_MESSAGE` | `platform=whatsapp,contact=rahul` |
| 86 | `WhatsApp me Mummy ko aa raha hoon bhejo` | `SEND_MESSAGE` | `platform=whatsapp,contact=mummy,text=aa raha hoon` |
| 87 | `Neha ko msg bhej do` | `SEND_MESSAGE` | `platform=instagram,contact=neha` |
| 88 | `send message to Riya` | `SEND_MESSAGE` | `platform=instagram,contact=riya` |
| 89 | `message Riya hello` | `SEND_MESSAGE` | `platform=instagram,contact=riya,text=hello` |
| 90 | `on whatsapp send message to Rahul hi` | `SEND_MESSAGE` | `platform=whatsapp,contact=rahul,text=hi` |
| 91 | `Rohan ko kya kar rahe ho likh do` | `SEND_MESSAGE` | `platform=instagram,contact=rohan,text=kya kar rahe ho` |
| 92 | `Sneha ko massage bhej` | `SEND_MESSAGE` | `platform=instagram,contact=sneha` |

## 5. SEARCH_IN_APP, SCROLL & MEDIA_CONTROL (20 Examples)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 93 | `yahan search karo arijit singh` | `SEARCH_IN_APP` | `query=arijit singh` |
| 94 | `isme cricket highlights search karo` | `SEARCH_IN_APP` | `query=cricket highlights` |
| 95 | `andar python tutorial dhundo` | `SEARCH_IN_APP` | `query=python tutorial` |
| 96 | `yahan funny reels khojo` | `SEARCH_IN_APP` | `query=funny reels` |
| 97 | `is app me physics lecture search karo` | `SEARCH_IN_APP` | `query=physics lecture` |
| 98 | `neeche scroll karo` | `SCROLL` | `direction=down` |
| 99 | `upar scroll karo` | `SCROLL` | `direction=up` |
| 100 | `scroll down` | `SCROLL` | `direction=down` |
| 101 | `scroll up` | `SCROLL` | `direction=up` |
| 102 | `left swipe karo` | `SCROLL` | `direction=left` |
| 103 | `right swipe karo` | `SCROLL` | `direction=right` |
| 104 | `agla reel` | `SCROLL` | `direction=down` |
| 105 | `pichla reel` | `SCROLL` | `direction=up` |
| 106 | `sabse upar jao` | `SCROLL` | `direction=top` |
| 107 | `thoda neeche` | `SCROLL` | `direction=down` |
| 108 | `agla gaana` | `MEDIA_CONTROL` | `action=next` |
| 109 | `next song` | `MEDIA_CONTROL` | `action=next` |
| 110 | `pichla gaana` | `MEDIA_CONTROL` | `action=prev` |
| 111 | `pause` | `MEDIA_CONTROL` | `action=pause` |
| 112 | `resume` | `MEDIA_CONTROL` | `action=resume` |

## 6. TIMER_ALARM, CALL, SETTINGS, CALC, NOTE, SMALL_TALK & STATUS (35 Examples)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 113 | `5 minute ka timer lagao` | `TIMER_ALARM` | `action=timer,number=5 minute` |
| 114 | `paanch minute ka timer set karo` | `TIMER_ALARM` | `action=timer,number=paanch minute` |
| 115 | `subah 7 baje ka alarm lagao` | `TIMER_ALARM` | `action=alarm,number=7` |
| 116 | `alarm 6:30 pm` | `TIMER_ALARM` | `action=alarm,number=6:30` |
| 117 | `pomodoro timer shuru karo` | `TIMER_ALARM` | `action=timer,number=25 min` |
| 118 | `10 minute baad gaana band karo` | `TIMER_ALARM` | `action=timer,number=10 minute` |
| 119 | `call 9876543210` | `CALL` | `number=9876543210` |
| 120 | `Mummy ko call karo` | `CALL` | `contact=mummy` |
| 121 | `Papa ko phone lagao` | `CALL` | `contact=papa` |
| 122 | `dial Rahul` | `CALL` | `contact=rahul` |
| 123 | `torch on karo` | `SETTINGS` | `setting=torch,action=on` |
| 124 | `flashlight band karo` | `SETTINGS` | `setting=torch,action=off` |
| 125 | `volume 50 percent` | `SETTINGS` | `setting=volume,action=set,number=50` |
| 126 | `awaaz kam karo` | `SETTINGS` | `setting=volume,action=down` |
| 127 | `volume full karo` | `SETTINGS` | `setting=volume,action=max` |
| 128 | `wifi on karo` | `SETTINGS` | `setting=wifi,action=on` |
| 129 | `bluetooth off karo` | `SETTINGS` | `setting=bluetooth,action=off` |
| 130 | `silent mode on karo` | `SETTINGS` | `setting=silent,action=on` |
| 131 | `vibrate mode karo` | `SETTINGS` | `setting=vibrate,action=on` |
| 132 | `accessibility settings kholo` | `SETTINGS` | `setting=accessibility,action=open` |
| 133 | `5 plus 7` | `CALC` | `number=5` |
| 134 | `paanch guna chhe` | `CALC` | `number=paanch` |
| 135 | `10 percent of 200` | `CALC` | `number=10` |
| 136 | `7 ka table sunao` | `CALC` | `number=7` |
| 137 | `yaad rakho kal physics exam hai` | `NOTE` | `action=save,text=kal physics exam hai` |
| 138 | `mere notes sunao` | `NOTE` | `action=read` |
| 139 | `sab notes delete karo` | `NOTE` | `action=clear` |
| 140 | `hello mini` | `SMALL_TALK` | `action=greeting` |
| 141 | `kaise ho mini` | `SMALL_TALK` | `action=how_are_you` |
| 142 | `good morning` | `SMALL_TALK` | `action=good_morning` |
| 143 | `good night` | `SMALL_TALK` | `action=good_night` |
| 144 | `ek joke sunao` | `SMALL_TALK` | `action=joke` |
| 145 | `kitne baje hain` | `SMALL_TALK` | `action=time` |
| 146 | `battery kitni hai` | `SMALL_TALK` | `action=battery` |
| 147 | `status` | `STATUS` | `` |
| 148 | `debag` | `STATUS` | `` |
| 149 | `check karo` | `STATUS` | `` |

## 7. ANTI-FALSE-POSITIVE / UNKNOWN (16 Examples — Must NEVER Become Song Search or Bogus App!)

| # | Spoken Hinglish Phrase | Expected Intent | Why `UNKNOWN` |
| --- | --- | --- | --- |
| 150 | `bhai yah video hai abhi open hai nahin hai hit song` | `UNKNOWN` | Garbled negated chatter — MUST NOT search YouTube! |
| 151 | `bhai yah video hai abhi open hai` | `UNKNOWN` | Descriptive chatter — MUST NOT start a search or app error! |
| 152 | `xyz` | `UNKNOWN` | Unknown single word -> reply with BUILD_TAG |
| 153 | `aaj bohot garmi lag rahi hai yaar` | `UNKNOWN` | Random conversation |
| 154 | `bhai ye kya ho gaya phone me` | `UNKNOWN` | Random chatter |
| 155 | `abhi kuch open nahi hai` | `UNKNOWN` | Negated statement |
| 156 | `video open hai nahin chal raha` | `UNKNOWN` | Negated complaint |
| 157 | `mera dost kal aane wala tha` | `UNKNOWN` | Random sentence containing "wala" |
| 158 | `aaj raat ko khana kya banega` | `UNKNOWN` | Random question |
| 159 | `main thodi der baad baat karunga` | `UNKNOWN` | Random sentence |
| 160 | `ye phone slow chal raha hai` | `UNKNOWN` | Complaint, not play/call command |
| 161 | `bhai song nahi hai isme` | `UNKNOWN` | Negated sentence with "song" |
| 162 | `hit song kya hota hai` | `UNKNOWN` | General question with "hit song" |
| 163 | `aaj ka match kaun jeetega` | `UNKNOWN` | General question |
| 164 | `pata nahi kya chal raha hai yaar` | `UNKNOWN` | Random expression |
| 165 | `kal school jana padega subah jaldi` | `UNKNOWN` | Casual statement |

## 8. STEP 3 CONVERSATION CONTEXT, REPEAT & RESET (15 Examples)

| # | Spoken Hinglish Phrase | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 166 | `gaana chalao arijit` | `PLAY_SONG` | `query=arijit` |
| 167 | `wahi gaana dobara chalao` | `PLAY_SONG` | `repeat=last` |
| 168 | `wahi gaana phir se` | `PLAY_SONG` | `repeat=last` |
| 169 | `wohi song phir se play karo` | `PLAY_SONG` | `repeat=last` |
| 170 | `same song again` | `PLAY_SONG` | `repeat=last` |
| 171 | `Priya ko bhi bhej do` | `SEND_MESSAGE` | `platform=last,contact=priya,reuse_last_text=true` |
| 172 | `Riya ko bhi bhej do` | `SEND_MESSAGE` | `platform=last,contact=riya,reuse_last_text=true` |
| 173 | `WhatsApp par Rahul ko bhi bhej do` | `SEND_MESSAGE` | `platform=whatsapp,contact=rahul,reuse_last_text=true` |
| 174 | `usko chalao` | `PLAY_VISIBLE_ITEM` | `position=last_ref` |
| 175 | `isko chalao` | `PLAY_VISIBLE_ITEM` | `position=last_ref` |
| 176 | `wahi chalao` | `PLAY_VISIBLE_ITEM` | `position=last_ref` |
| 177 | `dobara` | `REPEAT_ACTION` | `target=last` |
| 178 | `dobara karo` | `REPEAT_ACTION` | `target=last` |
| 179 | `reset context` | `RESET_CONTEXT` | `` |
| 180 | `sab bhool jao` | `RESET_CONTEXT` | `` |

## 9. REAL STT MISTAKES & PHONETIC VARIANTS (50 Examples — Step 8 Final Audit)

> Real Indian English / Hinglish speech-to-text errors (e.g. `pal pal` -> `ple`, `debug` -> `dibag`, `neeche` -> `niche`, `video` -> `vidiyo`, `Instagram` -> `insta gram`, `Riya` -> `reeya`, split app names, and phonetic spellings).

| # | Spoken Hinglish Phrase (Real STT Output) | Expected Intent | Expected Slots |
| --- | --- | --- | --- |
| 181 | `ple gana chalao` | `PLAY_SONG` | `query=ple` |
| 182 | `ple song laga do` | `PLAY_SONG` | `query=ple` |
| 183 | `yutyub par ple gana chalao` | `PLAY_SONG` | `app=youtube,query=ple` |
| 184 | `dibag` | `STATUS` | `` |
| 185 | `dibag dikhao` | `STATUS` | `` |
| 186 | `deebag` | `STATUS` | `` |
| 187 | `stetas batao` | `STATUS` | `` |
| 188 | `niche vala vidiyo chalao` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 189 | `nichey wala vedio chala do` | `PLAY_VISIBLE_ITEM` | `position=neeche` |
| 190 | `vidiyo jo skrin par dikh raha hai chalao` | `PLAY_VISIBLE_ITEM` | `position=screen` |
| 191 | `ooper wala vidio chalao` | `PLAY_VISIBLE_ITEM` | `position=upar` |
| 192 | `pahla vedio laga do` | `PLAY_VISIBLE_ITEM` | `position=pehla` |
| 193 | `doosra vidiyo chala de` | `PLAY_VISIBLE_ITEM` | `position=dusra` |
| 194 | `tisra vdo chalao` | `PLAY_VISIBLE_ITEM` | `position=teesra` |
| 195 | `chotha vidyo play karo` | `PLAY_VISIBLE_ITEM` | `position=chautha` |
| 196 | `aakhri vidiyo chala do` | `PLAY_VISIBLE_ITEM` | `position=last` |
| 197 | `insta gram kholo` | `OPEN_APP` | `app=instagram` |
| 198 | `instagaram open karo` | `OPEN_APP` | `app=instagram` |
| 199 | `insta gram par reeya ko msg bhejo hi` | `SEND_MESSAGE` | `platform=instagram,contact=reeya,text=hi` |
| 200 | `reeya ko massage bhejo hello` | `SEND_MESSAGE` | `platform=instagram,contact=reeya,text=hello` |
| 201 | `reeya ko insta gram par dm karo kaisi ho` | `SEND_MESSAGE` | `platform=instagram,contact=reeya,text=kaisi ho` |
| 202 | `reeya ko messej bhej do` | `SEND_MESSAGE` | `platform=instagram,contact=reeya` |
| 203 | `reeya ko bhi bhaj do` | `SEND_MESSAGE` | `platform=last,contact=reeya,reuse_last_text=true` |
| 204 | `vhatsapp par reeya ko msage bhej do` | `SEND_MESSAGE` | `platform=whatsapp,contact=reeya` |
| 205 | `what s app kholo` | `OPEN_APP` | `app=whatsapp` |
| 206 | `you tube kholo` | `OPEN_APP` | `app=youtube` |
| 207 | `utube vanced kholo` | `OPEN_APP` | `app=youtube vanced` |
| 208 | `you tube vanished khol do` | `OPEN_APP` | `app=youtube vanced` |
| 209 | `re vanished kholo` | `OPEN_APP` | `app=revanced` |
| 210 | `spotifi par kesariya gana bajao` | `PLAY_SONG` | `app=spotify,query=kesariya` |
| 211 | `snap chat kholo` | `OPEN_APP` | `app=snapchat` |
| 212 | `tele gram kholo` | `OPEN_APP` | `app=telegram` |
| 213 | `face book khol do` | `OPEN_APP` | `app=facebook` |
| 214 | `pay tm kholo` | `OPEN_APP` | `app=paytm` |
| 215 | `phone pe kholo` | `OPEN_APP` | `app=phonepe` |
| 216 | `g pay kholo` | `OPEN_APP` | `app=gpay` |
| 217 | `niche skrol karo` | `SCROLL` | `direction=down` |
| 218 | `ooper scrol kar do` | `SCROLL` | `direction=up` |
| 219 | `niche swaip karo` | `SCROLL` | `direction=down` |
| 220 | `yahan sarch karo arijit singh` | `SEARCH_IN_APP` | `query=arijit singh` |
| 221 | `5 minute ka taimar laga do` | `TIMER_ALARM` | `action=timer,number=5 minute` |
| 222 | `subah 6 baje ka alaram lagao` | `TIMER_ALARM` | `action=alarm,number=6` |
| 223 | `wai fai band karo` | `SETTINGS` | `setting=wifi,action=off` |
| 224 | `blue tooth chalu karo` | `SETTINGS` | `setting=bluetooth,action=on` |
| 225 | `blututh on karo` | `SETTINGS` | `setting=bluetooth,action=on` |
| 226 | `tourch jala do` | `SETTINGS` | `setting=torch,action=on` |
| 227 | `flash light band karo` | `SETTINGS` | `setting=torch,action=off` |
| 228 | `volyum badhao` | `SETTINGS` | `setting=volume,action=up` |
| 229 | `hot spot chalu karo` | `SETTINGS` | `setting=hotspot,action=on` |
| 230 | `gana paws karo` | `MEDIA_CONTROL` | `action=pause` |


