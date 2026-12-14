# Ghidul frontendului Spălătorie

Acest ghid e scris pentru cineva care știe puțin React (componente, `useState`, routing) și vrea să înțeleagă
**toată** aplicația: ce face, de ce e construită așa, cum circulă datele și cum adaugi ceva nou fără să strici restul.

Citește-l în ordine prima dată. După aceea, folosește-l ca dicționar. Fiecare fișier din `src/` are la început
un comentariu (`@fileoverview`) care explică ce face și de ce. Ghidul îți arată imaginea de ansamblu,
comentariile îți arată detaliile.

---

## Cuprins

1. [Ce face aplicația](#1-ce-face-aplicația)
2. [Cum o pornești](#2-cum-o-pornești)
3. [Uneltele folosite și de ce](#3-uneltele-folosite-și-de-ce)
4. [Structura folderelor](#4-structura-folderelor)
5. [Conceptele React pe care trebuie să le știi](#5-conceptele-react-pe-care-trebuie-să-le-știi)
6. [Drumul unei acțiuni, de la click la server și înapoi](#6-drumul-unei-acțiuni-de-la-click-la-server-și-înapoi)
7. [Autentificarea și sesiunea](#7-autentificarea-și-sesiunea)
8. [Datele live: cache + WebSocket](#8-datele-live-cache--websocket)
9. [Paginile, una câte una](#9-paginile-una-câte-una)
10. [Roluri și reguli](#10-roluri-și-reguli)
11. [Erori](#11-erori)
12. [Stiluri și teme](#12-stiluri-și-teme)
13. [Rețete: cum adaugi ceva nou](#13-rețete-cum-adaugi-ceva-nou)
14. [Greșeli frecvente](#14-greșeli-frecvente)
15. [Glosar](#15-glosar)

---

## 1. Ce face aplicația

Studenții dintr-un cămin își rezervă intervale de 30 de minute la mașinile de spălat și la uscătoare.

| Cine | Ce poate face |
|---|---|
| **Vizitator** | Login, creare cont, înregistrarea unui cămin nou |
| **Student neaprobat** | Intră în aplicație, vede orarul, dar **nu poate rezerva** până nu-l aprobă un admin |
| **Student aprobat** | Rezervă, își anulează rezervările, își vede statisticile, își schimbă profilul sau căminul |
| **Admin de cămin** | Tot ce face un student + panoul de admin: aprobă useri, anulează rezervări, setează programul, mentenanțe |
| **Super admin** | Din panoul separat de super admin intră în **orice** cămin ca admin; alege pop-up-ul arătat studenților |

Totul e **live**: dacă altcineva rezervă un slot, îl vezi ocupat fără refresh. Dacă adminul te aprobă, bannerul
„neaprobat” dispare singur.

Aplicația are două părți separate:

```
frontend/   ← acest proiect (React), ce vede studentul și adminul
backend/    ← serverul (Java Spring Boot): baza de date, reguli, emailuri
```

Frontendul **nu ia decizii de securitate**. El doar afișează și trimite cereri. Toate regulile importante
(cine are voie, câte intervale, ce slot e liber) sunt verificate de backend.

---

## 2. Cum o pornești

1. Instalează [Node.js](https://nodejs.org) (versiunea LTS). Vine cu `npm`, managerul de pachete.
2. Pornește backendul (vezi `../backend`). Trebuie să ruleze pe `http://localhost:8080`.
3. În folderul `frontend`:
   ```bash
   npm install      # descarcă bibliotecile din package.json în node_modules/
   npm run dev      # pornește serverul de dezvoltare pe http://localhost:5173
   ```
4. Opțional, copiază `.env.example` în `.env` și schimbă valorile.

Alte comenzi:

| Comandă | Ce face |
|---|---|
| `npm run lint` | Verifică codul cu ESLint (greșeli, reguli React). Rulează-l înainte de commit. |
| `npm run build` | Construiește varianta de producție în `dist/` |
| `npm run preview` | Servește local ce e în `dist/`, ca să verifici build-ul |

### Fișiere din rădăcina proiectului

| Fișier | Rol |
|---|---|
| `index.html` | Singura pagină HTML. Conține `<div id="root">` și încarcă `src/main.jsx`. **La Vite stă în rădăcină**, nu în `public/` (la Create React App era altfel). |
| `public/` | Fișiere copiate neschimbate în site (ex. `favicon.svg`). Le accesezi cu `/favicon.svg`. Nu treci prin `import`. |
| `vite.config.js` | Configurația Vite: alias-ul `@`, proxy-ul spre backend |
| `jsconfig.json` | Îi spune editorului că `@/` înseamnă `src/` (pentru autocomplete și „Go to definition”) |
| `.env.example` | Variabilele de mediu posibile. `.env` (cu valorile tale) nu se pune în git. |
| `package.json` | Lista bibliotecilor și a comenzilor |

---

## 3. Uneltele folosite și de ce

| Unealtă | La ce o folosim | De ce |
|---|---|---|
| **React** | Construim interfața din componente | Standardul pieței; interfața se redesenează singură când se schimbă datele |
| **Vite** | Server de dezvoltare + build | Foarte rapid; reîncarcă instant la salvare |
| **react-router-dom** | Pagini cu adrese (`/login`, `/masini/M1`) | Schimbă pagina fără reîncărcare |
| **axios** | Cereri HTTP la backend | Interceptori (tratăm erorile într-un singur loc), `withCredentials`, JSON automat |
| **@stomp/stompjs** | Conexiunea live (WebSocket) | Reconectare automată, topic-uri |
| **date-fns** | Calcule cu date (zile, minute, formatare în română) | Funcții mici și clare, fără să modifice datele |
| **SCSS** | Stiluri | Variabile, imbricare, mixin-uri peste CSS |
| **DOMPurify** | Curăță HTML-ul pop-up-urilor | Protecție împotriva XSS |
| **react-icons** | Iconițe | Sute de iconițe ca componente |
| **ESLint** | Verificarea codului | Prinde greșeli înainte să rulezi |

---

## 4. Structura folderelor

```
src/
├── main.jsx            Punctul de pornire: desenează <App /> în pagină
├── App.jsx             Providerii (router, sesiune) + rutele
├── App.scss            Stilurile shell-ului și ale ecranelor de încărcare
│
├── routes/             Ce pagină se vede la ce adresă, în funcție de login
├── layouts/            „Scheletul” comun al paginilor (meniu, tab-uri, fundal)
├── pages/              O pagină = un folder (componentă + stil + sub-componente proprii)
├── components/         Componente refolosibile (butoane, ferestre, carduri, meniu)
│
├── api/                Comunicarea cu backendul: clientul axios + câte un serviciu pe domeniu
├── live/               Cache-ul de date și conexiunea WebSocket
├── context/            Sesiunea (cine e logat), disponibilă oricărei componente
├── hooks/              Hook-uri proprii (useMachines, useSettings, useTheme...)
├── models/             Reguli pure: validări, formatări, conversii (fără React, fără rețea)
├── utils/              Funcții mici ajutătoare (formate de dată, logger)
├── config/             Variabile de mediu și comutatoare de funcționalități
│
├── styles/             Tema (culori light/dark), stiluri globale, mixin-uri SCSS
└── assets/             Imagini importate din cod (logo)
```

### Regula de aur: cine pe cine importă

```mermaid
flowchart TD
  pages --> components
  pages --> hooks
  pages --> api
  pages --> context
  components --> hooks
  hooks --> api
  api --> live
  api --> context
  live --> config
  api --> models
  pages --> models
```

- **Paginile și componentele nu scriu URL-uri.** Cheamă funcții din `api/` (`bookingsApi.create(...)`).
- **`api/` nu știe de React.** Nu folosește hook-uri, nu desenează nimic.
- **`models/` și `utils/` nu depind de nimic** din proiect. Le poți folosi oriunde.

### Importuri

```js
import { bookingsApi } from '@/api/bookingsApi';   // din alt folder: cu @ (= src/)
import './MachineSchedule.scss';                   // din același folder: cu ./
```

---

## 5. Conceptele React pe care trebuie să le știi

Fiecare concept are un exemplu din proiect. Deschide fișierul și citește-l.

### 5.1 Componenta și props

O componentă e o funcție care primește `props` și întoarce JSX (HTML scris în JavaScript).

```jsx
const ThemeToggle = ({ theme, onToggle }) => (
  <button onClick={onToggle}>{theme === 'dark' ? '☀' : '☾'}</button>
);
```

📄 `components/ThemeToggle/ThemeToggle.jsx`

### 5.2 State (`useState`)

Date care, când se schimbă, fac React să redeseneze componenta.

```jsx
const [open, setOpen] = useState(false);
setOpen(true);                  // React redesenează cu open = true
setOpen((current) => !current); // varianta cu funcție: folosește valoarea curentă sigur
```

> **Nu modifica niciodată direct state-ul** (`list.push(x)`). Creează unul nou (`setList([...list, x])`).
> React compară referințele: dacă e același array, crede că nu s-a schimbat nimic.

### 5.3 Efecte (`useEffect`)

Cod care rulează **după** ce componenta apare pe ecran și, opțional, când se schimbă ceva.

```jsx
useEffect(() => {
  const unsubscribe = machinesApi.subscribe(setMachines);  // pornește ceva
  return () => unsubscribe();                              // oprește când componenta dispare
}, []);                                                    // [] = doar o dată, la montare
```

- Lista de la final (`[machine.id, dayKey]`) = **dependențele**. Efectul se reface când una se schimbă.
- Funcția întoarsă = **cleanup**. Rulează înainte de refacere și la demontare.

📄 `hooks/useMachines.js`, `pages/MachineSchedule/MachineSchedule.jsx`

### 5.4 Hook-uri proprii

O funcție `useCeva` care grupează state + efecte, ca să le refolosești.

```jsx
const { machines, loading } = useMachines();
```

📄 `hooks/`

### 5.5 Context

Date disponibile oricărei componente, fără să le treci prin props din părinte în copil.

```jsx
const { user, isAdmin, logout } = useSession();
```

📄 `context/SessionProvider.jsx`

### 5.6 `useMemo` și `useCallback`

- `useMemo(() => calcul, [deps])`: păstrează rezultatul unui calcul până se schimbă dependențele.
- `useCallback(fn, [deps])`: păstrează aceeași funcție între randări (important când e dependență a unui efect).

📄 `pages/MachineSchedule/MachineSchedule.jsx` (sloturile zilei sunt calculate cu `useMemo`)

### 5.7 `useRef`

O „cutie” care păstrează o valoare fără să redeseneze, sau elementul HTML real (`<div ref={ref}>`).

📄 `hooks/useDismiss.js`, `pages/MachineList/MachineList.jsx`

### 5.8 Portal

Desenează o fereastră direct în `<body>`, ca să nu fie tăiată de părinți.

📄 `components/ConfirmDialog/ConfirmDialog.jsx`

### 5.9 Rutele (react-router)

```jsx
<Route path="/masini/:machineId" element={<MachineSchedule />} />
const { machineId } = useParams();   // în pagină: "M1"
const navigate = useNavigate();
navigate('/rezervari');              // schimbă pagina din cod
```

📄 `routes/AppRoutes.jsx`, `layouts/AppShell/AppShell.jsx`

### 5.10 Formulare controlate

Fiecare input are `value` din state și `onChange` care actualizează state-ul. React e „sursa adevărului”.

📄 `pages/LoginPage/LoginPage.jsx` (tiparul complet e explicat în comentariul de la început)

---

## 6. Drumul unei acțiuni, de la click la server și înapoi

Exemplu: un student rezervă 10:00–11:00 la Mașina 1.

```mermaid
sequenceDiagram
  participant S as Student (browser)
  participant P as MachineSchedule
  participant A as bookingsApi
  participant C as client.js (axios)
  participant B as Backend
  participant W as WebSocket
  participant O as Alți studenți

  S->>P: click pe 10:00 și 10:30
  P->>P: selectedKeys → selectedRanges (10:00–11:00)
  P->>A: holdsApi.set(...)  („Rezervat de …”)
  A->>B: PUT /programari/hold
  B-->>W: /topic/camin/P20/holds
  W-->>O: slotul apare „Rezervat de Ana”
  S->>P: „Confirmă rezervarea”
  P->>A: bookingsApi.create('M1', ranges)
  A->>C: http.post('/programari/', {...})
  C->>B: POST /api/v1/programari/ (+ cookie)
  B->>B: verifică: user aprobat? slot liber? limită? mentenanță?
  B-->>C: { responseStatus: "OK", body: programarea }
  C-->>A: body
  A->>A: invalidate → reîncarcă lista
  B-->>W: /topic/camin/P20/programari (UPSERT)
  W-->>O: slotul devine „Ocupat”
  P->>A: popupApi.next()  (eventual pop-up)
```

Ce să reții:

1. **Pagina** știe doar „ce a selectat userul” și cheamă un serviciu.
2. **Serviciul** (`api/bookingsApi.js`) știe formatul cererii și ce date să reîncarce după.
3. **Clientul** (`api/client.js`) trimite cookie-ul, despachetează răspunsul și transformă erorile în `ApiError`.
4. **Backendul** decide. Dacă refuză (ex. `ExistentProgramare`), eroarea ajunge înapoi în pagină,
   care afișează `userMessage(error)`.
5. **Ceilalți** află prin WebSocket, fără să ceară nimic.

---

## 7. Autentificarea și sesiunea

### Cum te loghezi

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Backend
  B->>S: POST /auth/login { email, parola }
  S-->>B: Set-Cookie: access_token=... (httpOnly) + userul
  Note over B: browserul păstrează cookie-ul singur
  B->>S: GET /orice (cookie trimis automat)
  S-->>B: răspuns pentru userul din cookie
```

- Cookie-ul `access_token` e **httpOnly**: JavaScript-ul nostru **nu-l poate citi**. Browserul îl trimite
  automat la fiecare cerere (`withCredentials: true` în axios).
- Noi **nu ținem userul în `localStorage`**. La fiecare pornire întrebăm `GET /auth/me` („cine sunt?”).
  `localStorage` poate fi citit de orice script din pagină, iar datele personale nu au ce căuta acolo.
- Starea sesiunii stă în memorie, în `context/sessionStore.js`. Refresh-ul o pierde, dar o cerem din nou.

### Pornirea aplicației

```mermaid
flowchart TD
  A[Pornire] --> B[status = loading<br/>'Se încarcă...']
  B --> C{GET /auth/me}
  C -->|200 + user| D[status = ready, user = ...]
  C -->|401/403| E[status = ready, user = null]
  C -->|serverul nu răspunde| F[status = error<br/>'Încearcă din nou']
  D --> G[AppShell: aplicația]
  E --> H[/login/]
```

📄 `context/SessionProvider.jsx`, `routes/AppRoutes.jsx`

### Super admin într-un cămin

Panoul de super admin (alt proiect, `../superadmin`) deschide aplicația cu `?camin=P20`.
`sessionStore.js` reține numele căminului (în `sessionStorage`, doar pentru tab-ul curent) și îl scoate din adresă.
De acum, toate cererile folosesc **căminul activ** (`getActiveCamin()`), nu căminul super adminului.

---

## 8. Datele live: cache + WebSocket

### Problema

Lista de mașini apare pe 3 pagini. Programările zilei apar în orar, pe carduri și în panoul de admin.
Fără un loc comun, fiecare ar cere separat aceleași date, iar o schimbare ar trebui anunțată fiecăruia.

### Soluția: un cache cu abonați

```mermaid
flowchart LR
  subgraph cache.js
    K1["camin:P20"]
    K2["programari:P20:21/11/2026"]
    K3["me:P20"]
  end
  P1[MachineList] -- subscribe --> K1
  P2[MachineSchedule] -- subscribe --> K1
  P2 -- subscribe --> K2
  P3[MyBookings] -- subscribe --> K3
  WS[socket.js] -- patch --> K2
  WS -- patch --> K3
  API[bookingsApi.create] -- invalidate --> K2
```

| Funcție | Ce face | Cine o folosește |
|---|---|---|
| `subscribe(cheie, fetcher, onData)` | Îți dă datele acum și la fiecare schimbare. O singură cerere, oricâți abonați. | serviciile din `api/` |
| `patch(predicat, updater)` | Modifică datele local, fără cerere | `live/socket.js`, la mesaje de la server |
| `invalidate(predicat)` | Aruncă datele și le cere din nou | serviciile, după ce modifică ceva |
| `clearAll()` | Golește tot | la logout / schimbarea căminului |

### WebSocket (STOMP)

Serverul publică **doar ce s-a schimbat** („delta”), nu toată lista:

```json
{ "changes": [ { "action": "UPSERT", "programare": { "id": "...", "machine": "M1", ... } } ] }
```

`live/socket.js` aplică delta cu `patch` în cache, iar toate componentele abonate se redesenează.
La reconectare (ai pierdut netul) reîncărcăm tot, pentru că e posibil să fi ratat mesaje.

📄 `live/cache.js`, `live/keys.js`, `live/socket.js`, `live/LiveSync.jsx`

---

## 9. Paginile, una câte una

| Adresă | Pagină | Ce face | Date folosite |
|---|---|---|---|
| `/login` | `LoginPage` | Login | `useSession().login` |
| `/inregistrare` | `RegisterPage` | Cont nou (pornește neaprobat) | `caminApi.names`, `register` |
| `/camin-nou` | `CreateCaminPage` | Cămin nou + contul adminului + documente | `caminApi.create`, `login` |
| `/` | `MachineList` | Mașinile, cu status live („În utilizare · 20 minute”) | `useMachines`, `MachineCard` |
| `/masini/:id` | `MachineSchedule` | **Orarul**: sloturi, selecție, rezervare, „Rezervat de …”, cine a rezervat | bookings, holds, settings, popups |
| `/rezervari` | `MyBookings` | Rezervările mele + statistici | `bookingsApi.subscribeMyBookings` |
| `/profil` | `ProfilePage` | Date personale, mutare în alt cămin, logout | `updateProfile`, `changeCamin` |
| `/admin` | `AdminPanel` | Setări, mentenanțe, utilizatori, programări, date cămin | aproape toate serviciile |

Cea mai importantă e `MachineSchedule`. Comentariul de la începutul fișierului explică în 7 pași cum e gândită.

### Stările unui slot în orar

| Stare | Culoare | La click |
|---|---|---|
| `free` | verde | îl selectezi |
| `selected` | violet | îl deselectezi |
| `mine` | albastru | poți anula rezervarea |
| `busy` | roșu | vezi cine a rezervat (nume, cameră, telefon) |
| `held` | albastru deschis | nimic: altcineva îl selectează acum |
| `maintenance` | gri | nimic |
| `past` | gri închis | nimic |

---

## 10. Roluri și reguli

| Regulă | Unde e verificată în frontend | Unde e impusă cu adevărat |
|---|---|---|
| Doar userii aprobați rezervă | `MachineSchedule` (`isApproved`) | backend `createProgramare` |
| Limită de intervale pe zi (doar mașini de spălat, total pe toate) | `MachineSchedule` (`remainingDailySlots`) | backend `sumSloturi30MinByUser` |
| Uscătoarele nu au limită | `MachineSchedule` (`isDryer`) | backend sare verificarea pentru `U*` |
| Rezervare doar în program și cu cel mult N zile înainte | orarul nu arată alte ore/zile | backend |
| Panoul de admin doar pentru admini | `AppShell` (`canAdminister`) | backend, pe fiecare endpoint |
| Super adminul vede orice cămin | `sessionStore` (`activeCaminFor`) | backend verifică rolul `SUPER_ADMIN` |

> Tot ce e în coloana din mijloc poate fi ocolit de cineva care știe JavaScript. Ajută doar experiența
> utilizatorului. **Securitatea e doar în ultima coloană.**

---

## 11. Erori

1. Backendul răspunde `{ responseStatus: "TooManyIntervals" }` (sau un HTTP 4xx/5xx).
2. `api/client.js` aruncă `new ApiError(status, code)`.
3. Pagina îl prinde și afișează textul în română:

```jsx
try {
  await bookingsApi.create(machine.id, selectedRanges);
} catch (error) {
  logError('booking:create', error);   // în consolă, pentru programator
  setBookError(userMessage(error));     // pe ecran, pentru student
}
```

Un cod nou de eroare din backend? Adaugă-l în `api/errors.js`, în `STATUS_BY_CODE` și `CODE_MESSAGES`.

---

## 12. Stiluri și teme

- **Fiecare componentă își are fișierul `.scss`** lângă ea și îl importă (`import './Navbar.scss'`).
- **Denumirea claselor: BEM** (`bloc__element--modificator`): `machine-card`, `machine-card__title`,
  `machine-card__status-value--busy`. Așa clasele nu se ciocnesc între componente.
- **Culorile, distanțele și mărimile de text sunt variabile SCSS** (`$surface`, `$space-4`, `$text-sm`), din
  `styles/_variabile.scss`; valorile culorilor pe cele două teme sunt în `styles/_teme.scss`. Nu scrie culori sau
  distanțe „de mână” în componente; adaugă o variabilă în ambele teme.
- `styles/_mixins.scss` are bucăți refolosibile: carduri (`card`), butoane (`btn-primary`, `btn-secondary`),
  câmpuri (`input`), ferestre (`dialog-box`). Pui `@use '@/styles/mixins' as *;` și apoi `@include card;`.

---

## 13. Rețete: cum adaugi ceva nou

### 13.1 O pagină nouă (ex. `/statistici`)

1. Creează `src/pages/StatisticsPage/StatisticsPage.jsx` și `StatisticsPage.scss`.
2. Pune un comentariu `@fileoverview` la început: ce face pagina și de ce.
3. În `layouts/AppShell/AppShell.jsx` adaugă ruta: `<Route path="/statistici" element={<StatisticsPage />} />`.
4. Dacă trebuie să apară în meniu, adaug-o în `components/Navbar/Navbar.jsx`.
5. `npm run lint`, apoi verifică în browser.

### 13.2 Un endpoint nou din backend (ex. lista mentenanțelor)

1. În serviciul potrivit din `api/` (ex. `maintenanceApi.js`) scrie funcția care cheamă `http.get(...)`.
2. Transformă răspunsul în forma de care are nevoie interfața (ca `toBooking` în `bookingsApi.js`).
3. Dacă datele trebuie să fie live: adaugă o cheie în `live/keys.js`, folosește `subscribe(...)` și tratează
   topic-ul în `live/socket.js`.
4. În pagină, folosește funcția, nu URL-ul.

### 13.3 O componentă refolosibilă

1. `src/components/NumeComponenta/NumeComponenta.jsx` + `.scss`.
2. Primește tot ce îi trebuie prin props. Nu cere date singură, dacă se poate, ca să rămână simplă.
3. Documentează props-urile cu JSDoc (`@param`).

### 13.4 O funcționalitate care nu e gata în backend

Adaugă un comutator în `config/features.js` (ex. `statistici: false`) și învelește codul în `if (features.statistici)`.

---

## 14. Greșeli frecvente

| Simptom | Cauza probabilă |
|---|---|
| Datele nu se actualizează după ce le schimbi | Ai modificat state-ul direct (`push`, `obj.x = ...`) în loc să creezi unul nou |
| Efectul rulează la nesfârșit | Ai pus în dependențe un obiect/funcție creat la fiecare randare; folosește `useMemo`/`useCallback` |
| „Can't perform a React state update on an unmounted component” | Lipsește cleanup-ul din `useEffect` (dezabonarea) |
| 401 la orice cerere | Backendul nu rulează sau cookie-ul a expirat; fă login din nou |
| CORS / 403 de la un alt port | Portul nu e în `ALLOWED_ORIGINS` din `.env`-ul backendului |
| Importul nu e găsit | Verifică alias-ul: `@/` = `src/` |
| ESLint: „React Hook useEffect has a missing dependency” | Adaugă variabila în lista de dependențe sau mut-o în interiorul efectului |

---

## 15. Glosar

| Termen | Explicație |
|---|---|
| **Componentă** | Funcție care întoarce JSX; o bucată de interfață |
| **Props** | Datele primite de o componentă de la părinte |
| **State** | Datele unei componente care, schimbate, o redesenează |
| **Hook** | Funcție `useXxx` care dă acces la funcții React (state, efecte, context) |
| **Efect** | Cod care rulează după afișare (abonări, timere, cereri) |
| **Cleanup** | Funcția întoarsă dintr-un efect; oprește ce a pornit efectul |
| **Context** | Date disponibile întregului arbore de componente |
| **Provider** | Componenta care pune date într-un Context |
| **Cache** | Loc unde păstrăm date deja descărcate, ca să nu le cerem din nou |
| **Delta** | Doar schimbarea, nu toată lista |
| **WebSocket** | Conexiune care rămâne deschisă; serverul poate trimite mesaje oricând |
| **STOMP** | Protocol cu „topic-uri” peste WebSocket |
| **Cookie httpOnly** | Cookie pe care JavaScript-ul nu-l poate citi; doar browserul îl trimite |
| **JWT** | Token semnat de server care spune cine ești; stă în cookie |
| **CORS** | Regula browserului care decide ce site-uri pot face cereri la un server |
| **XSS** | Atac în care cineva strecoară cod JavaScript în pagina ta |
| **Hold** | Selecția temporară a unui slot, vizibilă celorlalți („Rezervat de …”) |
| **Slot** | Interval de 30 de minute în orar |
| **Draft** | Copia locală a unui formular, înainte de salvare |
| **BEM** | Convenție de nume pentru clase CSS: `bloc__element--modificator` |
| **Debounce** | Aștepți puțin după ultima acțiune înainte să trimiți (nu la fiecare click) |
