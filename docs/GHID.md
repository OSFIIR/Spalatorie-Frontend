# Ghidul panoului de super admin

Panoul de super admin e un proiect React separat de aplicația studenților. Are două lucruri de făcut:

1. **Cămine**: arată toate căminele ca niște carduri. Click pe un card deschide aplicația principală în acel cămin,
   unde super adminul are drepturi de admin.
2. **Pop-up-uri**: super adminul alege un pop-up și la a câta rezervare apare (ex. la fiecare a 4-a).

Conceptele React (componente, state, efecte, context, axios, cookie-uri) sunt explicate pe larg în ghidul aplicației
principale, `../frontend/docs/GHID.md`. Citește-l întâi; aici e doar ce e specific panoului.

---

## Pornire

```bash
npm install
npm run dev        # http://localhost:5174
```

Backendul trebuie să ruleze pe `localhost:8080`, iar aplicația principală pe `localhost:5173`
(ca să meargă butonul „Administrează”).

## Structura

```
src/
├── main.jsx               Pornirea: providerii (router, sesiune) + <App />
├── App.jsx                Login sau panou, după sesiune; rutele / și /popups
├── api/                   client.js (axios), authApi, caminApi, popupConfigApi
├── config/env.js          Adresa API-ului și a aplicației principale
├── context/               SessionProvider: cine e logat (doar SUPER_ADMIN)
├── hooks/useTheme.js      Tema luminoasă/întunecată
├── pages/                 LoginPage, CaminePage, PopupsPage
├── components/            AppHeader, CaminCard, PopupPreview
├── popups/                registry.js + templates/ (pop-up-urile propriu-zise)
└── styles/                theme.css (culori), app.css (stilurile panoului)
```

## Sesiunea comună cu aplicația principală

Ambele aplicații vorbesc cu **același backend**, deci browserul trimite **același cookie** `access_token`.

```mermaid
sequenceDiagram
  participant SA as admin.spalatorie.osfiir.ro
  participant B as Backend (spalatorie.osfiir.ro)
  participant APP as spalatorie.osfiir.ro
  SA->>B: POST /auth/login
  B-->>SA: Set-Cookie access_token (pentru spalatorie.osfiir.ro)
  SA->>APP: click „Administrează” → /?camin=P20
  APP->>B: GET /auth/me (cookie trimis automat)
  B-->>APP: SUPER_ADMIN → intră direct, fără login
```

În producție, `.env`:

```env
VITE_API_URL=https://spalatorie.osfiir.ro
VITE_MAIN_APP_URL=https://spalatorie.osfiir.ro
```

Iar în `.env`-ul backendului, `ALLOWED_ORIGINS` trebuie să conțină `https://admin.spalatorie.osfiir.ro`.

> Delogarea din panou te deloghează și din aplicația principală (e același cookie).

## Cum adaugi un pop-up nou

1. Creează `src/popups/templates/NumePopup.jsx`. Pornește de la `MultumimPopup.jsx` (simplu) sau
   `CadCraftPopup.jsx` (lat, colorat).
2. Folosește **doar stiluri inline** (`style={{ ... }}`). Ce scrii în CSS-ul panoului nu ajunge la studenți.
3. Butoanele care închid pop-up-ul au `data-popup-close=""`. Un link poate avea și el `data-popup-close`.
4. Pentru un pop-up fără marginile ferestrei, pune `data-popup-wide=""` pe elementul rădăcină.
5. Adaugă-l în `POPUPS` din `src/popups/registry.js`, cu un `id` unic.
6. Previzualizează-l din pagina „Pop-up-uri”, apoi alege-l, setează N, bifează „Activ” și „Salvează”.

Nu folosi `<script>`, `onClick` sau formulare în pop-up: aplicația studenților curăță HTML-ul cu DOMPurify
și le șterge.
