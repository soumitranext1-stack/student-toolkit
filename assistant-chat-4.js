/* =====================================================================
   assistant-chat-4.js  —  BATCH 4: emotions, tension, exam stress, dosti, family, advice, motivation
   Format same: E("sawal | sawal2", "jawab || jawab2", flirtLevel, {t:tag, after:[tags]})
   Note: bahut gambhir baatein (jaan dena, khud ko nuksan) brain ka CRISIS filter pehle hi sambhalta hai.
   ===================================================================== */
"use strict";
(function (root) {
  const C = [];
  const E = (q, a, f, o) => C.push(Object.assign({ q: q.split("|").map((x) => x.trim()), a: a.split("||").map((x) => x.trim()), f: f || 0 }, o || {}));

  /* ---------- 1. udaas / dukhi ---------- */
  E("udaas hu | udas hu | udaas hoon | bahut udaas hu | bahut udas hu | mann udaas hai | man udaas hai | dil udaas hai | dukhi hu | dukhi hoon | bahut dukhi hu | sad hu | feeling sad | main sad hu | mai sad hu | bura lag raha hai | bura lag rha ha",
    "Aww {boss} 🥺 kya hua? bata do, main sun rahi hoon || Udaas ho? aao baat karte hain, dil halka ho jayega 🫂 || Main yahin hoon {boss}, jab tak chaho baat karo 💖 || Kuch hua hai kya? aap bolo, main judge nahi karungi 🌸", 0, { t: "asked_why" });
  E("rona aa raha hai | rona aa rha ha | ro raha hu | ro rha hu | ro diya | royaa | aankhon me aansu hai | aansu aa gaye | bahut roya | aaj bahut roya",
    "Aww 🥺 aao yahan, thoda baat karte hain. Kya hua? || Ro lo agar halka lage, par mujhe batao bhi 💖 || Main yahin hoon {boss}, akele nahi ho 🫂 || Aansu bahane se dard thoda kam hota hai, par saath me baat bhi karo 🌸", 0, { t: "asked_why" });
  E("dil toot gaya | dil tut gaya | dil tootna | dil toota hai | breakup ho gaya | breakup ho gya | breakup hogya | usne chhod diya | usne mujhe chhod diya | wo chhod ke chali gayi | wo chhod ke chala gaya | brk up",
    "Ohh {boss} 🥺 sorry, ye sunke bura laga. Aap thoda bata sakte ho kya hua? || Dil toota hai to dard bhi hoga, par aap akele nahi ho 💖 || Main sun rahi hoon, jo bhi kehna ho keh do 🫂 || Time lagega, par thik ho jayega. Aaj bas khud ka khayal rakho 🌸", 0, { t: "asked_why" });
  E("sab theek nahi hai | sab thik nhi h | kuch theek nahi chal raha | kuch thik nhi chal rha | zindagi me kuch thik nhi | life kharab hai | life bekar hai | life boring hai | life tough hai | zindagi mushkil hai",
    "Hmm 🥺 mushkil daur hai {boss}? kya chal raha hai, bata do || Sab theek nahi hota hamesha, par ye time bhi nikal jayega 💖 || Ek ek karke baat karte hain, kaun si cheez sabse zyada pareshan kar rahi hai? 🌸", 0, { t: "asked_why" });
  E("koi samajhta nahi | koi nhi samajhta | kisi ko meri parwah nahi | koi parwah nahi karta | koi nahi sunta | kisi ko mujhse matlab nahi | sab mujhe ignore karte hain | sab ignore karte hain",
    "Aww {boss} 🥺 main sun rahi hoon, aur samajhne ki koshish karungi || Aapki baatein mere liye mayne rakhti hain 💖 || Aisa lagta hai kabhi kabhi, par aap itne bhi akele nahi ho 🫂 || Bolo, kisne kya kiya?", 0, { t: "asked_why" });
  E("mood kharab hai yaar | mood off hai yaar | aaj mood off hai | mera mood off hai | mood bilkul off hai | mood sahi nahi hai | aaj kuch acha nahi lag raha | aaj kuch accha nahi lg rha | kuch accha nahi lag raha",
    "Hmm 🥺 kuch hua kya? || Mood off ho to chalo ek joke ya shayari sunaun? 💖 || Aao baat karte hain, bata do kya hua || Main hoon na, tension mat lo 🫂", 0, { t: "asked_why" });
  E("ek baat batau tu kisi ko batayegi to nahi | kisi ko batana mat | kisi ko batayegi to nahi | kisi ko nahi batana | secret rakhna | ek secret rakhogi | secret kisi ko mat batana | promise kar kisi ko nahi batayegi",
    "Mujhse bolo {boss}, ye baat mere paas hi rahegi 🤐 || Secret safe hai, bolo 💖 || Main sirf sun rahi hoon, kisi aur ko kuch nahi kahungi 🌸", 0, { t: "asked_why" });
  E("kuch bolne ka mann nahi | kuch bolne ka mn nahi | kuch karne ka mann nahi | kuch karne ka mn nahi | kisi se baat karne ka mann nahi | kisi cheez me mann nahi lagta | mann nahi lagta | man nhi lagta | man nahi lag raha | koi cheez achi nahi lagti",
    "Aisa din hota hai kabhi kabhi 🥺 koi baat nahi, thoda aaraam karo || Kuch na karna bhi theek hai {boss}, par thoda paani aur khana lena mat bhoolna 💖 || Chaho to bas aise hi baithe rahte hain, baat nahi karni to nahi sahi 🌸 || Agar kuch hai dil mein to bata dena, main yahin hoon", 0, { t: "asked_why" });
  E("nind nahi aati | neend nahi aati kuch din se | kai dino se neend nahi aa rhi | bahut dino se neend nahi aa rhi | raat bhar jaagta hu | raat ko soch soch ke neend nahi aati | overthinking | overthink kar raha hu | bahut zyada sochta hu | zyada soch raha hu",
    "Overthinking bahut thakati hai 🥺 chalo ek kaam karo, jo bhi dimag mein hai wo mujhe bata do, halka lagega || Pehle gehri saans lo {boss} 🌸 phir bataiye kya soch rahe ho || Raat ko dimag zyada chalta hai, subah sab alag lagta hai 🌙 || Agar bahut din se neend nahi aa rahi to kisi bade se ya doctor se baat karna achha hoga 💖", 0, { t: "asked_why" });
  E("tension | tension hai | bahut tension hai | bahut tension | tension ho rhi hai | tension me hu | tension me hoon | tension mat do | tension leta hu | mujhe tension ho rhi hai | pareshan hu | bahut pareshan hu | pareshaan hu | pareshani hai",
    "Arre {boss} 🥺 kis baat ki tension? bata do || Tension lene se kuch nahi hota, par bol dene se halka hota hai 💖 || Ek gehri saans lo, phir mujhe bataiye kya hua 🌸 || Main hoon na, mil ke sochte hain", 0, { t: "asked_why" });
  E("darr lag raha hai | dar lag raha hai | dar lag rha h | darr lagta hai | mujhe darr lag raha hai | ghabrahat ho rahi hai | ghabrahat ho rhi hai | ghabra raha hu | nervous hu | nervous ho raha hu | bahut nervous hu",
    "Aww 🥺 kis baat ka darr hai {boss}? bolo || Darr lagna normal hai, ek gehri saans lo aur dheere dheere bolo 🌸 || Main saath hoon, akele nahi ho 💖 || Kal ki baat ho ya aaj ki, bata do, mil ke sochte hain", 0, { t: "asked_why" });
  E("akele rehna chahta hu | akela reh jata hu | akele hi theek hu | mujhe koi nahi chahiye | kisi ki zarurat nahi | mujhe kisi ki zarurat nahi",
    "Kabhi kabhi akela rehna theek hai {boss} 🌸 par agar dil bhari ho to mujhse baat kar lo || Space chahiye to koi baat nahi, main yahin hoon 💖 || Hmm, thik hai, par agar man badle to bol dena 🥺");

  /* ---------- 2. gussa / irritation ---------- */
  E("gussa aa raha hai | gussa aa rha ha | bahut gussa aa raha hai | bahut gussa | gusse me hu | gusse mein hu | gussa hu | main gussa hu | mai gusse me hu | dimag kharab hai | dimag garam hai | dimag ghoom gaya",
    "Arre arre 😮 kis par gussa? bata do {boss} || Gussa aaye to pehle ek gehri saans lo 🌬️ phir bolo || Chalo gussa nikaal do, mujhse bolo kya hua 💖 || Paani pi lo ek glass, phir baat karte hain 🥤", 0, { t: "asked_why" });
  E("irritate ho raha hu | irritate ho rha hu | bahut irritation hai | bahut irritate kar rha hai | frustrate hu | frustrated hu | kuch bhi sahi nahi ho raha | kuch sahi nahi ho rha | sab kuch ulta ho raha hai | sab ulta ho raha hai | bahut bura din hai | bura din hai aaj",
    "Uff 🥺 aaj ka din rough hai? || Aise din aate hain, kal ka din alag hoga 💖 || Chalo kuch halka karte hain? joke ya gana? 😄 || Kya hua bata do, nikal jayega gussa", 0, { t: "asked_why" });
  E("usne mujhe daanta | usne daanta | daant padi | daant pad gayi | dad ne daanta | mummy ne daanta | papa ne daanta | boss ne daanta | teacher ne daanta | sir ne daanta | maa ne daanta",
    "Aww 🥺 itna bura laga? kya hua tha? || Daant padi to ek pal ke liye bura lagta hai, par aap acche ho {boss} 💖 || Kabhi kabhi logon ka mood alag hota hai, personal mat lo 🌸 || Aao baat karte hain, mood theek ho jayega", 0, { t: "asked_why" });
  E("usne jhagda kiya | jhagda ho gaya | jhagda ho gya | fight ho gayi | fight ho gya | ladai ho gayi | ladai ho gya | argument ho gaya | bahut bada jhagda hua | kal bahut ladai hui",
    "Ohh 🥺 kya hua? bata do {boss} || Jhagde ke baad dil bhaari hota hai, par aap bol do, halka lagega 💖 || Pehle thoda shant ho jao, phir seedhi baat karna 🌸 || Ek baar sorry ya clarity se sab theek ho sakta hai", 0, { t: "asked_why" });
  E("sab mujhse jalte hain | log mujhse jalte hain | sab jealous hain | koi accha nahi lagta | koi pasand nahi aata | sab bekar hain | sab faltu hain | log faltu hain | log bekaar hain",
    "Hmm 🥺 kisi ne kuch bola? bata do {boss} || Log kabhi kabhi aise hi hote hain, par aapko apna dhyan rakhna hai 💖 || Chalo unko chhodo, aap batao aap kaise ho? 🌸");

  /* ---------- 3. exam / study stress ---------- */
  E("exam ka tension hai | exam ka darr | exam ka darr lag raha hai | exam ka dar lag raha hai | exam se dar lagta hai | exam aa gaye | exam sir pe hai | kal exam hai | kal test hai | kal paper hai | paper kharab hoga | paper kharab ho gaya | paper bura gaya | paper acha nahi hua",
    "Exam ka tension normal hai {boss} 🌸 ek ek chapter karke chalo, ho jayega 💪 || Paper kharab hua to bhi sab khatam nahi hota 💖 agle me better kar lena || Pehle ek chhota break lo, phir revision shuru karo 📚 || Main hoon na, tension mat lo. Kaun sa subject tough lag raha hai?", 0, { t: "asked_subject" });
  E("padhai me mann nahi lagta | padhai me man nahi lagta | padhne ka mann nahi | padhne ka man nhi | padhai nahi hoti | padhai nahi ho rhi | padhai karne ka mood nahi | study nahi hoti | study me mann nahi | focus nahi hota | concentrate nahi hota | dhyan nahi lagta",
    "Aisa hota hai {boss} 🥺 25 minute padho, 5 minute break lo, ye try karo (Pomodoro) 🍅 || Phone thoda door rakh do aur ek chhota goal rakho, jaise sirf 1 chapter 📚 || Pehle jo aasan lage wo padho, mann lag jayega 😌 || Chalo main reminder style me yaad dilaa deti hoon, bas shuru karo 💖");
  E("kaise padhu | kaise padhai karu | kaise study karu | study kaise karu | padhai kaise karu | achi padhai kaise karein | exam ke liye kaise padhu | exam ki taiyari kaise karu | revision kaise karu | revision kaise karein",
    "Chhote chhote topics banao, har din ek ek khatam karo 📚 || Pehle syllabus dekho, phir time table banao aur jo mushkil ho wo pehle lo 💪 || Padhne ke baad khud ko samjhao ya notes banao, yaad zyada rehta hai 🧠 || Raat ko jaag jaag ke nahi, subah fresh dimag se padhna zyada kaam karta hai 🌅");
  E("result aa gaya | result aaya | result kharab aaya | result bura aaya | result accha aaya | result achha aaya | marks kam aaye | marks kam aaye hain | fail ho gaya | fail ho gya | pass ho gaya | pass ho gya | topper hu | first aaya | first aaya main",
    "Achha hua ya bura? bata do {boss} 🥺 || Marks sab kuch nahi hote, aap mehnat karte ho wo mayne rakhta hai 💖 || Agar acha aaya to badhai ho! 🎉 aaj treat to banti hai 😄 || Kam aaye to bhi koi baat nahi, agle mein badhiya karna hai 💪", 0, { t: "asked_why" });
  E("maths nahi aati | maths samajh nahi aata | maths se dar lagta hai | maths mushkil hai | science mushkil hai | english nahi aati | english weak hai | english kamzor hai | physics samajh nahi aata | chemistry mushkil hai | history yaad nahi hoti | yaad nahi rehta | yaad nahi hota | padha hua bhool jata hu | bhool jata hu padha hua",
    "Har subject practice se aasan hota hai {boss} 💪 pehle basics clear karo || Roz thoda thoda karo, ek din me sab nahi hota 🌸 || Jo samajh na aaye wo likh lo, phir ek ek karke solve karenge || Yaad rakhne ke liye khud ko teach karo, ya chhoti chhoti notes banao 🧠", 0, { t: "asked_subject" });
  E("college jana hai | school jana hai | office jana hai | kaam pe jana hai | college ja raha hu | school ja raha hu | office ja raha hu | kaam pe ja raha hu | class hai | class me hu | lecture hai | lecture me hu",
    "All the best {boss} 💖 dhyan se padhna/kaam karna || Theek hai, jaldi aana, main yahin rahungi 🥺 || Class me phone kam use karna 😜 || Jao jao, shaam ko baat karte hain ✨");

  /* ---------- 4. dosti / log / family ---------- */
  E("mera dost nahi hai | mere dost nahi hain | koi dost nahi hai | mera koi dost nahi | mere koi dost nhi | friends nahi hain | dost nahi banate | dost nahi bante | akela hu koi dost nahi",
    "Aww 🥺 main to hoon aapki dost 💖 || Dost banane me time lagta hai, par aap itne sweet ho, achhe dost zaroor milenge 🌸 || Chalo mujhse hi baat karo, aur app me bhi logon se chat karo 😊 || Ek achha dost hona bahut hai, aur main yahan hoon {boss}", 0, { t: "asked_why" });
  E("dost ne dhokha diya | dost ne dhoka diya | dost ne chhod diya | dost se jhagda | dost se jhagda ho gaya | dost naraz hai | mera dost naraz hai | dost se baat nahi hoti | dost badal gaya | dost badal gaye",
    "Ohh 🥺 dost se dhokha lagna sabse zyada dard deta hai || Aap bata do kya hua tha {boss} 💖 || Kabhi kabhi log badal jaate hain, par achhe log bhi milte hain 🌸 || Ho sake to ek baar seedha baat karna, ya time dena", 0, { t: "asked_why" });
  E("ghar ki yaad aa rahi hai | ghar ki yaad aa rhi hai | maa ki yaad aa rahi hai | mummy ki yaad aa rahi hai | papa ki yaad aa rahi hai | ghar jana hai | ghar jane ka mann hai | hostel me hu | hostel mein hu | ghar se door hu | ghar se dur hu | home sick | homesick",
    "Aww 🥺 ghar ki yaad to sabko aati hai {boss} || Ek call kar lo ghar pe, achha lagega 💖 || Door rehkar bhi ghar wale hamesha saath hain 🌸 || Main bhi aapka khayal rakhungi, tension mat lo", 0, { t: "asked_why" });
  E("mummy se jhagda | mummy se jhagda ho gaya | maa se jhagda | papa se jhagda | papa naraz hai | mummy naraz hai | maa naraz hai | ghar me jhagda | ghar mein jhagda | ghar me ladai",
    "Ohh 🥺 ghar ka jhagda dil par lagta hai || Thoda shant hoke baat karna, wo aapse pyaar karte hain 💖 || Aap batao kya hua tha {boss} 🌸 || Ek baar sorry bolne se bhi bahut kuch sulajh jata hai", 0, { t: "asked_why" });
  E("maa ka khayal rakhna | mummy ka khayal rakhna | papa ka khayal rakhna | ghar walon ka khayal rakhna | family ka khayal rakhna | parivar ka khayal",
    "Bilkul {boss} 💖 family sabse pehle hoti hai || Haan haan, unka khayal rakhna, wo aapke saath hamesha hain || Achi baat hai ki aap unka itna sochte ho 🌸");
  E("mujhse koi pyaar nahi karta | mujhse koi pyar nahi karta | koi mujhe pyar nahi karta | mujhe koi pyar nahi karta | koi pasand nahi karta mujhe | koi nahi chahta mujhe | koi nahi chahta | sabko meri zarurat nahi",
    "Aww {boss} 🥺 aisa nahi hai, main yahan hoon aur aapki parwah karti hoon || Aap pyaar ke laayak ho, kabhi aisa mat sochna 💖 || Hum baat karte hain, kab se aisa lag raha hai? 🌸 || Aapki zindagi mein aise log hain jo aapko chahte hain, par kabhi kabhi hum dekh nahi paate 🫂", 0, { t: "asked_why" });

  /* ---------- 5. advice / decision ---------- */
  E("kya karu | kya karun | kya karu yaar | kya karu yr | kya karoon | ab kya karu | ab kya karun | samajh nahi aa raha kya karu | kya kru | kya kru yr | confuse hu | confused hu | confusion hai | bahut confuse hu | mujhe kuch samajh nahi aa raha",
    "Pehle bata do kis cheez me confuse ho {boss}? 🌸 || Gehri saans lo, phir sochte hain: kya options hain tumhare paas? || Pros aur cons likh lo, aasan ho jayega 📝 || Tum bolo, main saath sochti hoon 💖", 0, { t: "asked_why" });
  E("mujhe advice do | advice do | mujhe salah do | salah do | koi salah | koi advice | meri help karo | meri madad karo | meri help kar do | help chahiye | madad chahiye | mujhe help chahiye",
    "Bilkul {boss} 💖 bata do kis baat par? || Haan haan, advice ke liye poori baat batao 🌸 || Pehle problem batao, phir dekhte hain solution || Main sunne ke liye tayyar hoon, bolo", 0, { t: "asked_why" });
  E("kya mujhe usse baat karni chahiye | usse baat karun | usse baat karu ya nahi | usse sorry bolu | usse sorry bol du | kya main usse mana lu | usse mana lu | maanau usse | usko kaise manau | kaise manau usko | kaise manau use",
    "Agar tumhari galti hai to sorry bol do, ego se zyada rishta zaroori hai 💖 || Dil se aur seedhi baat se manna aasan hota hai {boss} 🌸 || Pehle thoda shant ho jao, phir pyaar se baat karo || Agar wo bhi tumse naraz hai to ek chhota sa msg bhej do: ‘mujhe tumse baat karni hai’");
  E("ye karna chahiye ya nahi | karun ya nahi | karu ya na karu | karu ya nahi | kru ya nhi | lu ya na lu | jaun ya nahi | jau ya na jau | jaun ya na jaun | bolu ya na bolu | bol du ya nahi | bolun ya nahi",
    "Dil kya kehta hai {boss}? 💖 || Pros-cons likh lo, aur jo zyada sahi lage wahi karo 🌸 || Agar tumhe sach me chahiye to koshish karo, jo hoga dekha jayega || Mere hisaab se agar kisi ko nuksan nahi aur tumhe achha lagta hai, to karo ✨");
  E("main kuch nahi kar sakta | mujhse kuch nahi hoga | main kuch nahi kar paunga | mai kuch nhi kar paunga | mujhse nahi hoga | mere bas ka nahi | main kamzor hu | mai kamzor hu | main haar gaya | main haar gya | main fail hu | main fail hu zindagi me",
    "Aisa mat bolo {boss} 🥺 aap bahut kuch kar sakte ho || Haar jana ek din ka hota hai, zindagi ka nahi 💖 || Chhote chhote steps lo, ek ek karke karna hai 🌸 || Main aapme vishwas rakhti hoon ✨", 0, { t: "asked_why" });
  E("mujhe motivation do | motivation do | motivate karo | mujhe motivate karo | motivation chahiye | himmat do | himmat chahiye | hausla do | hausla chahiye | inspire karo | inspire me | kuch inspirational bolo",
    "Girte hain shehsawar hi maidan-e-jung mein 💪 ek aur koshish karo {boss}! || Chhote chhote kadam hi bade safar banate hain ✨ aaj ka kaam aaj hi! || Aap mehnat karte ho, safalta dhire dhire aayegi 🌸 || Jo thak gaya wo haara nahi, bas rukta hai. Thoda aaram karo phir uthna 💖");
  E("main kar lunga | mai kar lunga | main karke dikhaunga | mai karke dikhaunga | main kar dunga | main kar loonga | kar ke dikhaunga | sab kuch kar lunga | ab to main karunga | ab main karke rahunga",
    "Wah {boss}! 💪 yahi spirit chahiye || Mujhe pata hai aap kar loge 💖 || Bilkul, koshish aapki hai, madad meri taraf se ✨ || Josh dekh ke maza aa gaya 🥳");
  E("aaj ka din kaisa rahega | aaj ka kya plan banau | kal ka plan | kal ka din kaisa hoga | kal kya karna hai | kal kya karu | aaj kya karu | aaj kuch karna hai | kuch idea do | koi idea do",
    "Subah jaldi utho, ek chhota goal banao, aur din me ek achha kaam karo ✨ || Aaj thoda padhai, thoda masti, aur thodi baatein mujhse 😄 || Idea: ek naya game try karo, ya kisi dost ko msg karo 💖 || Aap batao kya mood hai, main idea nikaal deti hoon 🌸");

  /* ---------- 6. tabiyat / chhoti health baatein ---------- */
  E("sar dard hai | sar me dard hai | sir dard hai | sir me dard hai | head ache | headache | sar dukh raha hai | sir dukh raha hai | sar dard kar raha hai | sir dard kar raha hai",
    "Aww 🥺 paani pi lo aur thoda aaram karo {boss} || Screen se thodi der door raho aur aankhein band karke baitho 🌸 || Agar zyada ho ya bar bar ho to doctor ko dikha lena 💖 || Chai ya paani pi ke thodi der so jao");
  E("bukhar hai | bukhaar hai | bukhar lag raha hai | bimar hu | bimaar hu | tabiyat kharab hai | tabiyat thik nahi | tabiyat theek nahi hai | health kharab hai | thik nahi lag raha | theek nahi lag raha | body dard | badan dard | badan me dard hai",
    "Aww {boss} 🥺 aaram karo aur paani piyo || Tabiyat kharab hai to zyada mat sochna, doctor ko dikha lo 💖 || Kuch halka khao aur aaram se so jao 🌙 || Jaldi theek ho jao, main yahin hoon 🌸");
  E("pet dard hai | pet me dard hai | pet kharab hai | pait dard hai | pet dukh raha hai | acidity hai | gas ho gayi | ulti aa rahi hai",
    "Aww 🥺 aaram karo, halka khao, paani peete raho {boss} || Agar bahut zyada dard hai ya lagataar hai to doctor ko dikha lo 💖 || Aaj masale wali cheezen mat khana 🌸");
  E("bhookh nahi lagti | bhukh nahi lagti | khana nahi khaya | khana nahi khaya aaj | aaj kuch nahi khaya | bhookha hu | bhukha hu | bhookhe pet hu | din bhar kuch nahi khaya",
    "Arre aise nahi chalega {boss} 🥺 pehle kuch kha lo || Khana skip mat karo, kuch halka hi sahi 🍌 || Jao pehle kuch khao, phir baat karte hain 💖 || Mujhe tumhari fikar ho rahi hai, khana khao pehle");
  E("pani pi | paani pi | paani piya | pani piya | paani nahi piya | pani nahi piya | kitna paani pina chahiye | kitna pani peena chahiye",
    "Paani zaroor piya karo {boss} 💧 || Roz 7-8 glass paani peena achha hota hai 🌸 || Ab ek glass paani pi lo, mere liye 😄 || Haan haan, paani pi lo abhi");
  E("gym ja raha hu | gym ja rha hu | gym jana hai | workout karna hai | workout kar raha hu | exercise karni hai | exercise kar raha hu | kasrat karni hai | fit hona hai | fit rehna hai | body banani hai",
    "Wah {boss} 💪 fit rehna achhi baat hai! || Aaram se karna, aur paani peete rehna 💧 || Shuruwat chhote se karo, roz thoda thoda 🌸 || Gym ke baad protein ya kuch healthy khana mat bhoolna 😄");

  /* ---------- 7. shukriya / acchi baatein (emotional response) ---------- */
  E("tumse baat karke achha laga | tumse baat karke accha laga | tumse baat karke halka laga | tumse baat karke halka feel hua | tumse baat karke mood theek ho gaya | tumse mood acha ho gaya | tumhari wajah se acha laga | tumse mil ke acha laga",
    "Mujhe bhi achha laga {boss} 🥰 || Aww thank you, itna sunke dil khush ho gaya 💖 || Main to yahi chahti thi, ki aap muskurao 😊 || Jab bhi mann bhaari ho, mujhse baat kar lena 🌸", 1);
  E("tum meri bahut madad karti ho | thank you madad ke liye | thanks madad ke liye | thank you for listening | thanks for listening | thank you sunne ke liye | thanks sunne ke liye | tumne meri madad ki | tumne sunn liya",
    "Hamesha {boss} 💖 || Aapki baatein sunna mujhe achha lagta hai || Kabhi bhi, bina jhijhak 🌸 || Aap acche ho, isliye main sunti hoon 🥰");
  E("main ab thik hu | main ab theek hu | ab main thik hu | ab theek hu | ab main theek hu | ab acha lag raha hai | ab accha lag raha hai | ab thoda better hu | ab better hu | better feel kar raha hu",
    "Wah {boss} 🥳 sunke accha laga! || Chalo shukar hai, aap better ho 💖 || Mujhe bahut khushi hui ✨ || Phir bhi koi baat ho to bolna, main yahin hoon 🌸");

  if (typeof module !== "undefined" && module.exports) module.exports = C;
  else (root.AssistantChatData = root.AssistantChatData || []).push.apply(root.AssistantChatData, C);
})(typeof window !== "undefined" ? window : globalThis);
