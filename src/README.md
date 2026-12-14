# Structura folderului `src`

Ghid scurt: unde găsești fiecare lucru și unde pui unul nou.

| Folder        | Ce conține                                                                       | Exemplu                     |
| ------------- | -------------------------------------------------------------------------------- | --------------------------- |
| `pages/`      | O pagină = un folder. Tot ce folosește doar pagina aceea stă în folderul ei.     | `pages/AdminPanel/`         |
| `components/` | Bucăți de interfață folosite în mai multe pagini, grupate pe rol (vezi mai jos). | `components/ui/Stepper/`    |
| `layouts/`    | Scheletul comun al paginilor (bara de sus, subsolul, tranzițiile).               | `layouts/AppShell/`         |
| `routes/`     | Lista de adrese (URL) și ce pagină deschide fiecare.                             | `routes/AppRoutes.jsx`      |
| `context/`    | Date ținute pentru toată aplicația: sesiunea userului, căminul curent.           | `context/CaminProvider.jsx` |
| `hooks/`      | Funcții React refolosibile (`useCamin`, `useCaminStatus`...).                    | `hooks/useCamin.js`         |
| `api/`        | Cererile către backend, câte un fișier pe subiect.                               | `api/bookingsApi.js`        |
| `live/`       | Conexiunea în timp real (WebSocket) cu serverul.                                 | `live/LiveSync.jsx`         |
| `models/`     | Reguli și calcule fără interfață (validări, formatări de date).                  | `models/roomsModel.js`      |
| `i18n/`       | Traducerile (română → engleză).                                                  | `i18n/en.js`                |
| `config/`     | Setări citite din `.env` (adresa backend-ului etc.).                             | `config/env.js`             |
| `analytics/`  | Statistici de utilizare (Google Analytics, Clarity).                             |                             |
| `utils/`      | Funcții mici, generale.                                                          |                             |
| `styles/`     | Variabilele și stilurile globale (vezi mai jos).                                 | `styles/_variabile.scss`    |

## `components/`, pe grupe

| Grupă       | Ce e acolo                                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------- |
| `ui/`       | Piese de bază, fără legătură cu spălătoria: dialog de confirmare, logo, schelete de încărcare, pași, file. |
| `forms/`    | Câmpuri de formular: câmp text, alegerea camerei, comutator, alegerea tipului de uscător.                  |
| `layout/`   | Ce se vede pe orice pagină: bara de sus, subsolul, butoanele de temă și limbă, starea conexiunii.          |
| `banners/`  | Benzile de avertizare: cont neaprobat, cămin închis sau șters, cookie-uri, „acționezi ca...”.              |
| `machines/` | Tot ce ține de mașini: cardul mașinii, iconița, „Pornește acum”, notificarea de final.                     |
| `legal/`    | Termenii și condițiile (textul și fereastra lor).                                                          |
| `popups/`   | Ferestrele cu anunțuri trimise de admin.                                                                   |

Fiecare componentă are folderul ei, cu `Nume.jsx` și (dacă are stil) `Nume.scss` alături.
Se importă cu alias-ul `@/`, de exemplu: `import Stepper from '@/components/ui/Stepper/Stepper';`.

## `styles/`

| Fișier            | Rol                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `_variabile.scss` | **Toate** culorile, fonturile, spațiile și dimensiunile, ca variabile `$...`. Componentele folosesc doar aceste variabile. |
| `_mixins.scss`    | Bucăți de stil refolosite (`card`, `btn-primary`, `hover`).                                                                |
| `_teme.scss`      | Transformă culorile temei luminoase și întunecate în variabile CSS, ca tema să se schimbe fără reîncărcare.                |
| `_baza.scss`      | Reguli de bază pentru toată pagina (font, margini).                                                                        |
| `_efecte.scss`    | Notificările și animațiile globale.                                                                                        |
| `global.scss`     | Le încarcă pe cele de mai sus; e importat o singură dată, din `main.jsx`.                                                  |

Un fișier `.scss` care are nevoie de culori începe cu `@use '@/styles/variabile' as *;`.
