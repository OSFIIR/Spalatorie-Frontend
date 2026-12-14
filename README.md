# Spălătorie — frontend cu două designuri

Proiectul conține două interfețe complete, cu aceeași logică și aceleași pagini:

- **Design principal**, copia lui `front-main-copie`, în `src/` (importuri cu `@/`);
- **Design Rares**, copia lui `raresUI/src`, în `src/rares/` (importuri cu `@rares/`).

Un administrator alege designul din **Admin → Setări → Configurare → Design interfață**. Alegerea se ține
doar în browser (`localStorage`, cheia `ui-design`), nu ajunge la backend. `src/main.jsx` încarcă la pornire
doar interfața aleasă (cu stilurile ei), iar schimbarea reîncarcă pagina. Detalii în
`src/designSwitch/designSwitch.js`.

---

# Laundry — Frontend

Web application for scheduling washing machines and dryers in student dorms.

## Tech Stack

- React 19 + Vite
- SCSS
- Spring Boot backend (`../backend`), REST + JWT cookie
- `date-fns`

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the backend on `http://localhost:8080` (see `../backend`).

3. Optional `.env` (see `.env.example`):
   ```env
   VITE_API_URL=
   VITE_PROXY_TARGET=http://localhost:8080
   VITE_CAMIN_NAME=
   VITE_DORM_SELECT_URL=
   ```
   With `VITE_API_URL` empty, requests go to `/api/...` and the Vite dev server proxies them to `VITE_PROXY_TARGET`.

4. Start the development server:
   ```bash
   npm run dev
   ```

## Documentation

Start with [`docs/GHID.md`](docs/GHID.md) (in Romanian): a step-by-step guide from zero to the whole system,
covering the folder structure, the React concepts used, how a request travels, the session, live data,
every page and recipes for adding new features. Every file in `src/` also opens with a JSDoc block that explains
what it does and why.
