# kcalform.com

Site-ul public KcalForm (GitHub Pages, fără build și fără dependențe).

- `index.html`: pagina, textul în engleză. Secțiunea `#support` este Support URL în App Store Connect, deci nu se șterge.
- `i18n.js`: traducerile ro, de, fr, es, ru și mesajele calculatorului.
- `app.js`: calculatorul. Urmează `PlanEngine.swift` (estimarea de pornire); o regulă schimbată în aplicație se schimbă și aici.
- `privacy.html`: politica de confidențialitate, aceeași cu `site/privacy.html` din KcalForm-iOS.
- `fonts/`: Onest, licența OFL.

**După lansare:** pune linkul din App Store în `APP_STORE_URL`, prima constantă din `app.js`.

**La fiecare schimbare** în `style.css`, `i18n.js` sau `app.js`: mărește `?v=` în `index.html`, altfel browserele pot afișa o vreme fișierul vechi.

## Linkul mesei din ChatGPT / Claude (Universal Link, din KcalForm 1.66)

- `.well-known/apple-app-site-association`: spune iOS-ului că `kcalform.com/log` aparține aplicației (App ID `A62WLL25D5.md.cecan.kcalform`). Trebuie să rămână la această adresă, fără redirect. Nu se șterge și nu se redenumește.
- `.nojekyll`: fără el GitHub Pages ascunde folderul `.well-known` (404) și linkul nu mai deschide aplicația.
- `log.html` (`kcalform.com/log#…`): pagina de rezervă când aplicația nu e instalată. Masa e după `#`, deci nu ajunge la niciun server; textul din link se pune doar cu `textContent`. **După lansare:** pune linkul App Store și în `APP_STORE_URL` din `log.html`.
- Verificare: `https://app-site-association.cdn-apple.com/a/v1/kcalform.com` arată ce a preluat Apple (cache de câteva ore).

