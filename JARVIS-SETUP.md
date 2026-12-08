# Jarvis APK: setup (phone se, bina PC)

Ye kya karta hai: aapki Study Game app jaisi hai waisi hi APK ke andar chalti hai, aur Mini ko phone ki power milti hai
(YouTube chalana, screen lock, back/home, scroll, app kholna, torch, volume, gaana pause/next).

## Kaun si files aapko GitHub repo mein daalni hain

Repo ke **root** par (jahan index.html hai):

1. `jarvis-phone.js` (NAYI file, bas upload karo)
2. `assistant-brain.js` (purani ko replace)
3. `assistant-data.js` (replace)
4. `assistant-ui.js` (replace)
5. `index.html` (replace)

   Agar index.html replace nahi karna chahte, to apni index.html mein `<head>` ke andar ye ek line daal do:

       <script src="jarvis-phone.js?v=1"></script>

   (Ye line baaki sab scripts se pehle honi chahiye.)

Aur ek file naye folder mein:

6. `.github/workflows/build-apk.yml`
   GitHub par "Add file > Create new file" dabao, naam mein poora likho: `.github/workflows/build-apk.yml`
   (slash likhte hi folder ban jaate hain), phir `build-apk.yml` ka poora text paste karke Commit karo.

Dhyan: files isi zip wale version par based hain. Agar aapne repo mein baad mein kuch badla hai to pehle bata dena, main merge kar dunga.

## APK banana

1. Commit karte hi build apne aap shuru ho jata hai. Dekhne ke liye repo ka **Actions** tab kholo.
   (Dobara banana ho to: Actions > "Jarvis APK banao" > Run workflow.)
2. Pehli baar 8 se 15 minute lag sakte hain. Hara tick aaye to ho gaya.
3. Repo ke **Releases** section mein "Jarvis APK (latest)" mein `Jarvis.apk` milega. Phone mein download karo.
4. APK kholo aur install karo (Chrome/Files ko "Install unknown apps" ki permission dena padegi).

Agar build lal (fail) ho jaye to us step ka error text copy karke mujhe bhej do, main theek kar dunga.

## Phone power ON karna (ek baar)

1. Jarvis app kholo. Mini ko bolo: **"accessibility chalu karo"** (Mini Settings khol degi).
2. Settings > Accessibility > Installed apps (ya Downloaded apps) > **Jarvis** > ON.
3. Android 13+ par agar "Restricted setting" likha aaye: phone Settings > Apps > Jarvis > teen dot (⋮) > **Allow restricted settings**, phir wapas ON karo.

## Mini ko ye bolo

- "youtube par arijit singh ke gaane chalao"
- "screen band karo"
- "peeche jao" / "home jao"
- "neeche scroll karo" / "upar scroll karo"
- "whatsapp kholo"
- "torch jala do" / "torch band karo"
- "volume badha do" / "awaaz kam karo"
- "next gaana" / "pause"

## Dhyan rakhne wali baatein

- **Lock kholna (unlock)** Android kisi app ko allow nahi karta. Phone ko khud unlock karo, baaki Jarvis karega.
- YouTube ka "pehla video chalana" YouTube app ki screen padhkar hota hai. YouTube apni app update karta hai to kabhi kabhi ye tootega aur ek chhoti fix chahiye hogi.
- Mic: APK mein Android ka apna "Bolo..." dialog khulta hai (internet chahiye). Voice mode mein har baar ye dialog aayega.
- Google se login wala popup WebView mein kabhi kabhi nahi chalta. Firebase ka login jaise aapki site mein hai, pehli baar test karke batana kaisa chal raha hai.
- APK abhi "debug" version hai (khud ke phone ke liye theek hai, Play Store ke liye nahi).

## Do tareeke (build-apk.yml ke upar `APP_URL`)

- `APP_URL: ""` (abhi ka): poori app APK ke andar. Site update karoge to APK dobara banana padega.
- `APP_URL: "https://aapka-naam.github.io/repo/"`: APK aapki live site kholega. Site mein update turant dikhega.
  (Phone control dono tareeke mein chalta hai.)
