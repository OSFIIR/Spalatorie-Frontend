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
