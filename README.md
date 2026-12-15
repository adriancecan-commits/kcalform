# kcalform.com

Site-ul public KcalForm (GitHub Pages, fără build și fără dependențe).

- `index.html`: pagina, textul în engleză. Secțiunea `#support` este Support URL în App Store Connect, deci nu se șterge.
- `i18n.js`: traducerile ro, de, fr, es, ru și mesajele calculatorului.
- `app.js`: calculatorul. Urmează `PlanEngine.swift` (estimarea de pornire); o regulă schimbată în aplicație se schimbă și aici.
- `privacy.html`: politica de confidențialitate, aceeași cu `site/privacy.html` din KcalForm-iOS.
- `fonts/`: Onest, licența OFL.

**După lansare:** pune linkul din App Store în `APP_STORE_URL`, prima constantă din `app.js`.

**La fiecare schimbare** în `style.css`, `i18n.js` sau `app.js`: mărește `?v=` în `index.html`, altfel browserele pot afișa o vreme fișierul vechi.
