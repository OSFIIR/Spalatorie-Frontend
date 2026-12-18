/**
 * @fileoverview Dicționarul românesc → englez folosit de `t(...)` (vezi `i18n.js`).
 *
 * Cheia e textul exact din cod, în română; valoarea e traducerea. Dacă schimbi un text în cod,
 * schimbă și cheia de aici, altfel în engleză apare textul românesc (nu crapă nimic).
 *
 * Părțile între acolade (`{name}`, `{count}`) se înlocuiesc cu valori la afișare: păstrează-le
 * identic și în traducere, chiar dacă le muți în altă poziție în propoziție.
 *
 * Ordinea urmează, aproximativ, fișierele din `src/` în ordine alfabetică.
 */
const en = {
  'Nu s-a putut contacta serverul. Verifică conexiunea.': 'Could not reach the server. Check your connection.',
  'Sesiunea a expirat. Autentifică-te din nou.': 'Your session has expired. Please sign in again.',
  'Nu ai permisiunea să faci această acțiune.': "You don't have permission to do this.",
  'Elementul nu mai există.': 'This item no longer exists.',
  'Intervalul a fost rezervat între timp. Alege altul.': 'That slot was just booked by someone else. Pick another one.',
  'Funcția nu este disponibilă încă.': 'This feature is not available yet.',
  'Datele trimise nu sunt valide.': 'The submitted data is not valid.',
  'Prea multe cereri. Încearcă din nou peste puțin timp.': 'Too many requests. Try again in a moment.',
  'A apărut o eroare. Încearcă din nou.': 'Something went wrong. Please try again.',
  'Mașina {n}': 'Washer {n}',
  'Uscător {n}': 'Dryer {n}',
  'Super admin, administrezi căminul': 'Super admin, you are managing the dorm',
  'Toate căminele': 'All dorms',
  'Căminul meu': 'My dorm',
  'Spălătoria căminului tău, fără scris pe caiete.': 'Your dorm laundry, no more writing in notebooks.',
  'Termeni și condiții': 'Terms and conditions',
  OSFIIR: 'OSFIIR',
  Închide: 'Close',
  'Interval ocupat': 'Slot taken',
  'Rezervat de': 'Booked by',
  Camera: 'Room',
  Telefon: 'Phone',
  'Se salvează...': 'Saving...',
  'Conectat din nou. Orarul e la zi.': 'Reconnected. The schedule is up to date.',
  'Nu ai conexiune la internet.': 'You have no internet connection.',
  'Conexiunea live s-a pierdut.': 'The live connection was lost.',
  'Ne reconectăm singuri când revine rețeaua.': "We'll reconnect automatically when the network is back.",
  'Încercăm din nou în {seconds} s.': 'Retrying in {seconds} s.',
  'Ne reconectăm...': 'Reconnecting...',
  'Reîncearcă acum': 'Retry now',
  'Cookie-uri': 'Cookies',
  'Folosim doar cookie-urile necesare ca să rămâi logat și să-ți ținem minte tema. Nu folosim statistici sau reclame, deci nu ai ce modifica.':
    "We only use the cookies needed to keep you signed in and remember your theme. We don't use analytics or ads, so there's nothing to change.",
  'Folosim {what} ca să îmbunătățim aplicația, doar dacă ești de acord. Dacă refuzi, totul merge la fel.':
    'We use {what} to improve the app, only if you agree. If you decline, everything works the same.',
  'Află mai multe': 'Learn more',
  Personalizează: 'Customize',
  'Refuz tot': 'Decline all',
  'Salvează alegerea': 'Save my choice',
  Refuz: 'Decline',
  Accept: 'Accept',
  Necesare: 'Necessary',
  'Te țin logat și îți rețin tema. Fără ele aplicația nu merge.':
    "They keep you signed in and remember your theme. The app doesn't work without them.",
  'Mereu active': 'Always on',
  'Cum se folosesc uscătoarele': 'How dryers are used',
  'A apărut o versiune nouă': 'A new version is available',
  'Reîncarcă pagina': 'Reload page',
  'Pagina principală': 'Home page',
  'Aplicația a fost actualizată. Reîncarcă pagina ca să primești versiunea nouă.':
    'The app has been updated. Reload the page to get the new version.',
  'Pagina a întâmpinat o eroare neașteptată. Rezervările tale nu sunt afectate. Reîncarcă pagina, iar dacă problema se repetă, anunță administratorul căminului.':
    'The page ran into an unexpected error. Your bookings are not affected. Reload the page, and if the problem continues, let your dorm administrator know.',
  'OSFIIR, pagina principală': 'OSFIIR, home page',
  'Platformă digitală pentru programarea și gestionarea mașinilor de spălat și a uscătoarelor din cămin, dezvoltată în cadrul Organizației Studenților din Facultatea de Inginerie Industrială și Robotică.':
    'A digital platform for booking and managing the washers and dryers in your dorm, built by the Student Organization of the Faculty of Industrial Engineering and Robotics.',
  Navigare: 'Navigation',
  'Mașini & Uscătoare': 'Washers & Dryers',
  'Profilul meu': 'My profile',
  'Setări cookie': 'Cookie settings',
  'Panou Administrator': 'Admin Panel',
  'Ghiduri & Regulamente': 'Guides & Rules',
  'Fără documente încărcate.': 'No documents uploaded.',
  'Realizat de': 'Made by',
  'Afișează parola': 'Show password',
  'Spălătoria căminului {camin} nu este activă': 'The laundry room of dorm {camin} is not active',
  'Momentan nu se pot face rezervări și nu poți vedea orarul mașinilor. Revino mai târziu sau întreabă administratorul căminului. Pagina se actualizează singură când spălătoria este reactivată.':
    "Bookings are currently unavailable and you can't see the machine schedule. Come back later or ask your dorm administrator. The page updates itself when the laundry room is reactivated.",
  Limba: 'Language',
  'Ocupat de {name}': 'In use by {name}',
  'Se eliberează la {time}.': 'Free at {time}.',
  '{name} își alege acum durata. Dacă renunță sau pleacă din pagină, uscătorul se eliberează singur.':
    '{name} is choosing a duration right now. If they cancel or leave the page, the dryer frees up on its own.',
  'Ai folosit azi toată limita la uscătoare ({duration}).': "You've used today's full dryer limit ({duration}).",
  '{machine} a fost oprit și e liber acum.': '{machine} was stopped and is free now.',
  'Status:': 'Status:',
  'Timp rămas': 'Time left',
  'Oprești uscătorul?': 'Stop the dryer?',
  Indisponibil: 'Unavailable',
  'Indisponibil (În mentenanță)': 'Unavailable (Under maintenance)',
  'În utilizare': 'In use',
  'Poți porni uscătorul după ce contul tău e aprobat.': 'You can start the dryer once your account is approved.',
  'Spălătoria e închisă acum sau uscătorul e rezervat ori în mentenanță în curând.':
    'The laundry room is closed right now, or the dryer is booked or under maintenance soon.',
  'Vezi Orarul & Rezervă': 'View schedule & Book',
  'Oprește uscătorul': 'Stop the dryer',
  'Pornește acum': 'Start now',
  'Rezervarea ta se anulează și uscătorul devine liber imediat pentru ceilalți.':
    'Your booking is cancelled and the dryer becomes free for others right away.',
  'Da, oprește': 'Yes, stop it',
  'Lasă-l pornit': 'Keep it running',
  Spălătorie: 'Laundry',
  'Panou administrator': 'Admin panel',
  'Închide meniul': 'Close menu',
  Meniu: 'Menu',
  'Tema luminoasă': 'Light theme',
  'Tema întunecată': 'Dark theme',
  Regulamente: 'Rules',
  'Căminul nu are încă documente.': 'The dorm has no documents yet.',
  'Contul tău din căminul': 'Your account in dorm',
  'așteaptă aprobarea unui administrator.': "is waiting for an administrator's approval.",
  'Poți vedea orarul, dar vei putea face rezervări doar după aprobare. Pagina se actualizează singură.':
    'You can see the schedule, but you can only book after approval. The page updates itself.',
  Anunț: 'Announcement',
  'Documentele căminului': 'Dorm documents',
  'Se încarcă...': 'Loading...',
  'Fereastra a stat deschisă prea mult. Deschide din nou „Pornește acum” dacă vrei uscătorul.':
    'The window stayed open too long. Open "Start now" again if you want the dryer.',
  '{machine} a pornit.': '{machine} has started.',
  'Scade 30 de minute': 'Decrease by 30 minutes',
  'ore, pași de 30 min': 'hours, 30 min steps',
  'Crește cu 30 de minute': 'Increase by 30 minutes',
  Start: 'Start',
  'Final estimat': 'Estimated end',
  'Pe numele': 'Booked for',
  Renunță: 'Cancel',
  'Uscătorul se eliberează automat la final.': 'The dryer frees up automatically at the end.',
  'Durata trebuie să fie mai mare de 0 minute.': 'The duration must be longer than 0 minutes.',
  'Alege o durată disponibilă pentru acest uscător.': 'Pick an available duration for this dryer.',
  tău: 'you',
  'Se pornește...': 'Starting...',
  'Pașii formularului': 'Form steps',
  'Pasul {n} din {total}': 'Step {n} of {total}',
  'Pasul {n}: {title}': 'Step {n}: {title}',
  '1. Ce este platforma': '1. What the platform is',
  'Spălătoria este o aplicație prin care studenții din cămine programează mașinile de spălat și uscătoarele. Este dezvoltată și administrată de Organizația Studenților din Facultatea de Inginerie Industrială și Robotică (OSFIIR), iar fiecare cămin este gestionat de unul sau mai mulți administratori. Folosind aplicația, accepți acești termeni.':
    'Laundry is an app that dorm students use to book washers and dryers. It is built and run by the Student Organization of the Faculty of Industrial Engineering and Robotics (OSFIIR), and each dorm is managed by one or more administrators. By using the app, you accept these terms.',
  '2. Contul tău': '2. Your account',
  'Îți faci cont cu date reale: nume, email, telefon, căminul și camera în care stai.':
    'You create your account with real details: name, email, phone, and the dorm and room you live in.',
  'Contul devine activ după ce îl aprobă administratorul căminului.':
    'Your account becomes active after the dorm administrator approves it.',
  'Un cont aparține unei singure persoane. Nu îți împrumuta contul și nu-ți da parola nimănui.':
    "An account belongs to one person only. Don't lend your account and don't give your password to anyone.",
  'Administratorul te poate muta în altă cameră, îți poate dezactiva contul sau îl poate șterge dacă nu mai stai în cămin sau încalci regulile.':
    'The administrator can move you to another room, deactivate your account or delete it if you no longer live in the dorm or break the rules.',
  '3. Programările': '3. Bookings',
  'Respecți limitele căminului (câte intervale pe zi, cu câte zile înainte) și regulamentul spălătoriei, pe care îl găsești în subsolul aplicației după ce intri în cont.':
    "You follow the dorm's limits (how many slots per day, how many days ahead) and the laundry rules, which you'll find in the app footer after you sign in.",
  'Dacă nu mai ai nevoie de un interval, anulează-l, ca să-l poată folosi altcineva.':
    'If you no longer need a slot, cancel it so someone else can use it.',
  'Administratorul poate anula o programare, cu un motiv, și poate bloca mașinile pentru mentenanță.':
    'The administrator can cancel a booking, with a reason, and can block machines for maintenance.',
  'Aplicația te ajută să te organizezi, dar nu garantează că o mașină funcționează în momentul programării.':
    "The app helps you get organized, but it doesn't guarantee a machine is working at the time of your booking.",
  '4. Administratorii căminelor': '4. Dorm administrators',
  'Cine înregistrează un cămin devine administratorul lui și răspunde de datele căminului (program, mașini, camere, documente și adresa de email configurată pentru cămin), de aprobarea studenților și de folosirea corectă a datelor lor, doar pentru spălătorie.':
    "Whoever registers a dorm becomes its administrator and is responsible for the dorm's data (schedule, machines, rooms, documents, and the email address configured for the dorm), for approving students and for using their data properly, only for the laundry room.",
  '5. Mesaje și pop-up-uri promoționale': '5. Promotional messages and pop-ups',
  'OSFIIR își rezervă dreptul de a afișa în aplicație, oricând și fără o notificare prealabilă, ferestre pop-up de promovare a oricăror evenimente, proiecte sau inițiative ale sale ori ale partenerilor săi.':
    "OSFIIR reserves the right to show pop-up windows in the app, at any time and without prior notice, promoting any of its own or its partners' events, projects or initiatives.",
  'Aceste ferestre se închid cu un click și nu îți condiționează folosirea aplicației.':
    'These windows close with one click and never restrict your use of the app.',
  '6. Datele tale personale': '6. Your personal data',
  'Ce păstrăm:': 'What we keep:',
  'numele, emailul, telefonul, căminul, camera și programările tale.':
    'your name, email, phone, dorm, room and bookings.',
  'De ce:': 'Why:',
  'ca să funcționeze programările și ca administratorul și colegii să știe cine a rezervat un interval.':
    'so bookings work and the administrator and other students know who booked a slot.',
  'Cine le vede:': 'Who sees it:',
  'administratorul căminului și echipa OSFIIR care întreține aplicația. Ceilalți studenți văd doar numele și camera de la o programare. Nu vindem și nu dăm datele altcuiva.':
    "the dorm administrator and the OSFIIR team that maintains the app. Other students only see the name and room on a booking. We don't sell or give your data to anyone else.",
  'Cât timp:': 'How long:',
  'cât timp ai cont. Programările vechi se șterg automat după o perioadă.':
    'as long as you have an account. Old bookings are deleted automatically after a while.',
  'Drepturile tale:': 'Your rights:',
  'poți cere să vezi, să corectezi sau să ștergi datele tale, prin administratorul căminului':
    'you can ask to see, correct or delete your data through your dorm administrator',
  'sau la': 'or at',
  'sau prin OSFIIR': 'or through OSFIIR',
  '7. Cookie-uri și statistici': '7. Cookies and analytics',
  'Necesare (mereu active):': 'Necessary (always on):',
  'un cookie care te ține logat și câteva setări salvate în browser (tema aleasă și alegerea ta despre cookie-uri). Fără ele aplicația nu poate funcționa.':
    "a cookie that keeps you signed in and a few settings saved in your browser (your theme and your cookie choice). The app can't work without them.",
  'Opționale (doar cu acordul tău):': 'Optional (only with your consent):',
  'Statistici (Google Analytics):': 'Analytics (Google Analytics):',
  'câte persoane folosesc aplicația, ce pagini deschid, de pe ce tip de dispozitiv. Ne ajută să vedem ce merge și ce nu.':
    "how many people use the app, which pages they open, and from what kind of device. It helps us see what works and what doesn't.",
  'Hartă de click-uri (Microsoft Clarity):': 'Click map (Microsoft Clarity):',
  'unde se apasă pe ecran și cum se derulează paginile, ca să găsim butoanele greu de găsit sau paginile confuze.':
    'where people tap on the screen and how pages are scrolled, so we can find hard-to-find buttons or confusing pages.',
  'Dacă refuzi:': 'If you decline:',
  'aplicația funcționează exact la fel. Doar că scripturile Google și Microsoft nu se mai încarcă deloc, nu se pun cookie-urile lor și nu se trimite nicio informație despre vizita ta. Îți poți schimba oricând alegerea din „Setări cookie” (în subsol sau':
    'the app works exactly the same. The Google and Microsoft scripts are simply not loaded at all, their cookies are not set and no information about your visit is sent. You can change your choice at any time from "Cookie settings" (in the footer or',
  'de aici': 'from here',
  'Dacă îți retragi acordul, ștergem cookie-urile lor din browserul tău.':
    'If you withdraw your consent, we delete their cookies from your browser.',
  '8. Răspundere': '8. Liability',
  'Aplicația este oferită gratuit, așa cum este. Facem tot posibilul să funcționeze corect, dar nu răspundem pentru defecțiunile mașinilor, pentru obiectele uitate în spălătorie sau pentru perioadele în care aplicația nu este disponibilă.':
    'The app is offered free of charge, as is. We do our best to keep it working correctly, but we are not responsible for broken machines, items left in the laundry room, or periods when the app is unavailable.',
  '9. Modificarea termenilor': '9. Changes to these terms',
  'Putem actualiza acești termeni. Data ultimei modificări apare sus. Dacă folosești aplicația în continuare după o modificare, înseamnă că accepți noua variantă.':
    'We may update these terms. The date of the last change is shown at the top. If you keep using the app after a change, you accept the new version.',
  'Înapoi la aplicație': 'Back to the app',
  'Accept termenii': 'I accept the terms',
  'Activează tema luminoasă': 'Switch to light theme',
  'Activează tema întunecată': 'Switch to dark theme',
  'Contul tău a fost șters de un administrator.': 'Your account was deleted by an administrator.',
  'Contul și datele asociate au fost șterse.': 'Your account and its data have been deleted.',
  '{machine} a terminat': '{machine} is done',
  'Poți să-ți iei hainele din {where}.': 'You can collect your clothes from the {where}.',
  uscător: 'dryer',
  mașină: 'washer',
  'Sari la conținut': 'Skip to content',
  'Navigare principală': 'Main navigation',
  Pagini: 'Pages',
  'Introdu numele.': 'Enter your last name.',
  'Folosește cratimă pentru numele compuse.': 'Use a hyphen for compound names.',
  'Numele poate conține doar litere, cratime sau apostrof.':
    'The last name can only contain letters, hyphens or apostrophes.',
  'Introdu prenumele.': 'Enter your first name.',
  'Prenumele poate conține doar litere, spații sau cratime.':
    'The first name can only contain letters, spaces or hyphens.',
  'Numele complet este prea lung.': 'The full name is too long.',
  'Adresa de email nu este validă.': 'The email address is not valid.',
  'Numărul de telefon trebuie să aibă 10 cifre.': 'The phone number must have 10 digits.',
  'Camera trebuie să fie un număr de maxim 3 cifre.': 'The room must be a number with at most 3 digits.',
  'Parola trebuie să aibă între {min} și {max} de caractere.':
    'The password must be between {min} and {max} characters.',
  'Parolele nu coincid.': "The passwords don't match.",
  'Ora de deschidere nu este validă.': 'The opening time is not valid.',
  'Ora de închidere nu este validă.': 'The closing time is not valid.',
  'Ora de închidere trebuie să fie după ora de deschidere.': 'The closing time must be after the opening time.',
  'O rezervare trebuie să aibă cel puțin un interval.': 'A booking must have at least one slot.',
  'Limita depășește numărul de intervale dintr-o zi.': 'The limit exceeds the number of slots in a day.',
  'Numărul maxim de intervale pe zi pentru mașinile de spălat trebuie să fie între 1 și numărul total de intervale din zi.':
    'The daily slot limit for washers must be between 1 and the total number of slots in a day.',
  'Numărul maxim de intervale pe zi pentru uscătoare trebuie să fie între 1 și numărul total de intervale din zi.':
    'The daily slot limit for dryers must be between 1 and the total number of slots in a day.',
  'Setarea pentru blocarea orelor trecute nu este validă.': 'The setting for blocking past hours is not valid.',
  'Numărul de zile în avans trebuie să fie între 1 și 90.': 'The number of days in advance must be between 1 and 90.',
  'Mașini de spălat active': 'Active washers',
  'Uscătoare active': 'Active dryers',
  'Conturi aprobate': 'Approved accounts',
  'Acces interzis': 'Access denied',
  'Această pagină este doar pentru administratori.': 'This page is for administrators only.',
  'Parola trebuie să aibă cel puțin 6 caractere.': 'The password must be at least 6 characters long.',
  'Numărul de locuri trebuie să fie cel puțin 1.': 'The number of places must be at least 1.',
  'Numărul de locuri nu poate scădea sub {seats}.': "The number of places can't go below {seats}.",
  'Căminul trebuie să aibă cel puțin un interval de camere.': 'The dorm must have at least one room range.',
  'Camerele trebuie să fie numere de maxim 3 cifre.': 'Rooms must be numbers with at most 3 digits.',
  'Prima cameră trebuie să fie mai mică decât ultima.': 'The first room must be lower than the last one.',
  'Căminul trebuie să aibă cel puțin un document.': 'The dorm must have at least one document.',
  'Unele fișiere au fost ignorate (goale sau peste {size}).': 'Some files were skipped (empty or larger than {size}).',
  'Datele căminului au fost salvate.': 'The dorm details have been saved.',
  'Noile intervale lasă pe dinafară camere în care stau studenți, sau nu ai drepturi pe acest cămin.':
    "The new ranges leave out rooms where students live, or you don't have rights on this dorm.",
  'Datele căminului {camin}': 'Dorm details for {camin}',
  'Emailul căminului, locurile dintr-o cameră și camerele în care se pot înregistra studenții.':
    "The dorm's email, the places per room and the rooms students can register in.",
  'Emailul căminului': 'Dorm email',
  'Parola emailului căminului': 'Dorm email password',
  'Lasă gol ca să păstrezi parola actuală.': 'Leave empty to keep the current password.',
  'Locuri într-o cameră': 'Places per room',
  'Poate doar să crească (acum {seats}).': 'Can only increase (currently {seats}).',
  'Intervale de camere': 'Room ranges',
  'De la': 'From',
  'Până la': 'To',
  'Șterge intervalul': 'Remove range',
  'Adaugă interval': 'Add range',
  'Camerele căminului': 'Dorm rooms',
  cameră: 'room',
  camere: 'rooms',
  ', {count} locuri': ', {count} places',
  'Camerele apar aici pe măsură ce completezi intervalele.': 'Rooms appear here as you fill in the ranges.',
  'Lista camerelor': 'Room list',
  Documente: 'Documents',
  Păstrează: 'Keep',
  Șterge: 'Delete',
  Scoate: 'Remove',
  'Adaugă documente': 'Add documents',
  'PDF, Word sau imagini, maxim {size} fiecare. Modificările se aplică la salvare.':
    'PDF, Word or images, up to {size} each. Changes apply when you save.',
  'Salvează datele căminului': 'Save dorm details',
  'Emailuri azi': 'Emails today',
  'Cont Gmail gratuit': 'Free Gmail account',
  'Cont Google Workspace': 'Google Workspace account',
  'Adresa trebuie să fie un cont Google (Gmail sau Workspace). Yahoo, Outlook și altele nu pot trimite emailuri de aici.':
    "The address must be a Google account (Gmail or Workspace). Yahoo, Outlook and others can't send emails from here.",
  'Nu ne-am putut conecta la contul de email al căminului. Verifică adresa și parola de aplicație Google.':
    "We couldn't connect to the dorm's email account. Check the address and the Google app password.",
  '{account}: limita e pe cont, deci dacă schimbi adresa căminului se schimbă și ea.':
    '{account}: the limit belongs to the account, so it changes if you change the dorm address.',
  'Limita pe zi depinde de cont: {gmail} de destinatari cu Gmail gratuit, {workspace} cu Google Workspace.':
    'The daily limit depends on the account: {gmail} recipients with free Gmail, {workspace} with Google Workspace.',
  '{account}: cel mult {limit} de destinatari pe zi. Peste limită, emailurile către studenți nu mai pleacă până a doua zi.':
    '{account}: at most {limit} recipients per day. Above the limit, emails to students stop going out until the next day.',
  'Exemplu: un cămin cu 300 de studenți și 150 de rezervări pe zi folosește ~150 de emailuri. Un anunț de mentenanță către toți mai consumă 300, deci în total ~450 din 2000.':
    'Example: a dorm with 300 students and 150 bookings per day uses ~150 emails. A maintenance announcement to everyone uses another 300, so ~450 out of 2000 in total.',
  'Reîncarcă cifrele': 'Reload the numbers',
  'Emailuri trimise azi din limita zilnică': 'Emails sent today out of the daily limit',
  'Limita zilnică a fost atinsă. Emailurile pot să nu mai plece până mâine.':
    'The daily limit has been reached. Emails may not go out until tomorrow.',
  'Te apropii de limita zilnică. Amână anunțurile mari pe mâine, dacă se poate.':
    "You're getting close to the daily limit. Postpone big announcements until tomorrow if you can.",
  'Emailuri pe ultimele 7 zile': 'Emails over the last 7 days',
  '{date}: {sent} trimise, {failed} eșuate': '{date}: {sent} sent, {failed} failed',
  'Alege alt cămin sau altă cameră.': 'Pick another dorm or another room.',
  '{name} a fost mutat în {camin}, camera {room}. Trebuie aprobat de un administrator din {camin}.':
    '{name} was moved to {camin}, room {room}. They must be approved by an administrator of {camin}.',
  '{name} a fost mutat în camera {room}.': '{name} was moved to room {room}.',
  'Mută utilizatorul': 'Move user',
  '{name}, acum în {camin}, camera {room}': '{name}, currently in {camin}, room {room}',
  Cămin: 'Dorm',
  '{camin} (actual)': '{camin} (current)',
  Cameră: 'Room',
  'Își pierde rolul de administrator.': 'They lose their administrator role.',
  'Mutat în alt cămin, contul devine neaprobat până îl aprobă un administrator din {camin}.':
    'Moved to another dorm, the account becomes unapproved until an administrator of {camin} approves it.',
  Mută: 'Move',
  Uscător: 'Dryer',
  'Mașină de spălat': 'Washer',
  Anulat: 'Cancelled',
  Utilizator: 'User',
  ' (Camera {room})': ' (Room {room})',
  'în intervalul': 'in the slot',
  'Motiv anulare...': 'Cancellation reason...',
  Anulează: 'Cancel',
  'Șterge definitiv': 'Delete permanently',
  'Utilizator fără nume': 'Unnamed user',
  Dezactivează: 'Deactivate',
  Activează: 'Activate',
  'Introdu un motiv de cel puțin 6 caractere în câmpul „Motiv anulare...” înainte de a anula programarea.':
    'Enter a reason of at least 6 characters in the "Cancellation reason..." field before cancelling the booking.',
  'Programarea a fost anulată.': 'The booking has been cancelled.',
  'Programarea a fost ștearsă integral.': 'The booking has been fully deleted.',
  'Selectează data de început pentru mentenanță.': 'Select the start date for the maintenance.',
  'Data de sfârșit nu poate fi înaintea datei de început.': "The end date can't be before the start date.",
  'Selectează cel puțin o mașină de spălat sau un uscător pentru mentenanță.':
    'Select at least one washer or dryer for the maintenance.',
  'Selectează cel puțin un interval orar.': 'Select at least one time slot.',
  'Selectează un singur interval orar continuu.': 'Select a single continuous time range.',
  'Motivul trebuie să aibă între 6 și 500 de caractere.': 'The reason must be between 6 and 500 characters.',
  'O programare a fost anulată, iar studentul afectat a primit email.':
    'One booking was cancelled, and the affected student was emailed.',
  '{count} programări au fost anulate, iar studenții afectați au primit email.':
    '{count} bookings were cancelled, and the affected students were emailed.',
  'Mentenanța a fost adăugată.': 'The maintenance has been added.',
  'Restul căminului primește anunțul pe email.': 'The rest of the dorm gets the announcement by email.',
  'Intervalul de mentenanță a fost șters.': 'The maintenance slot has been deleted.',
  'Blocarea orelor trecute a fost activată.': 'Blocking past hours has been turned on.',
  'Blocarea orelor trecute a fost dezactivată.': 'Blocking past hours has been turned off.',
  'Setările au fost salvate.': 'The settings have been saved.',
  'Rolul utilizatorului {name} a fost schimbat în {role}.': 'The role of user {name} was changed to {role}.',
  'Utilizatorul {name} a fost șters.': 'User {name} has been deleted.',
  'Introdu un email valid.': 'Enter a valid email.',
  'Navigare mobilă administrare': 'Mobile admin navigation',
  Dashboard: 'Dashboard',
  Mașini: 'Machines',
  Programări: 'Bookings',
  Utilizatori: 'Users',
  Setări: 'Settings',
  'Ștergi utilizatorul?': 'Delete the user?',
  'Mentenanța anulează o programare': 'The maintenance cancels one booking',
  'Mentenanța anulează {count} programări': 'The maintenance cancels {count} bookings',
  'Ștergi intervalul de mentenanță?': 'Delete the maintenance slot?',
  'Contul și toate programările lui se șterg definitiv. Acțiunea nu poate fi anulată.':
    "The account and all its bookings are permanently deleted. This can't be undone.",
  'Da, șterge': 'Yes, delete',
  'Programările de mai jos se suprapun cu mentenanța și vor fi anulate. Fiecare student primește un email cu motivul.':
    'The bookings below overlap with the maintenance and will be cancelled. Each student gets an email with the reason.',
  'Anulează-le și salvează': 'Cancel them and save',
  Înapoi: 'Back',
  'Mașinile de spălat și uscătoarele alese redevin rezervabile în acest interval. Programările anulate de mentenanță rămân anulate.':
    'The chosen washers and dryers become bookable again in this slot. Bookings cancelled by the maintenance stay cancelled.',
  'Meniu administrare': 'Admin menu',
  Mentenanțe: 'Maintenance',
  Toate: 'All',
  'În desfășurare': 'In progress',
  Viitoare: 'Upcoming',
  Finalizate: 'Completed',
  Anulate: 'Cancelled',
  'Modificări nesalvate': 'Unsaved changes',
  'Program Spălătorie': 'Laundry schedule',
  'Înapoi la pagina mașinilor': 'Back to the machines page',
  'Comută tema': 'Switch theme',
  'Caută programare (nume, cameră, mașină, dată, motiv)...': 'Search bookings (name, room, machine, date, reason)...',
  'În curs': 'In progress',
  'Schimbă ordinea cronologică': 'Change the chronological order',
  'Nicio programare viitoare.': 'No upcoming bookings.',
  'Nicio programare în desfășurare.': 'No bookings in progress.',
  'Finalizate & Anulate': 'Completed & Cancelled',
  'Nicio programare în istoric.': 'No bookings in the history.',
  'Nu există programări care să corespundă criteriilor selectate.': 'No bookings match the selected filters.',
  'Statistici spălătorie': 'Laundry statistics',
  'Programări (7 zile)': 'Bookings (7 days)',
  'Finalizate (7 zile)': 'Completed (7 days)',
  '{count} Mentenanțe': '{count} Maintenances',
  '{count} Mașini și uscătoare': '{count} Washers and dryers',
  'Intervale mentenanță': 'Maintenance slots',
  'Conturi în așteptare': 'Pending accounts',
  'Disponibilitate sistem': 'System availability',
  'În curs ({count})': 'In progress ({count})',
  'Nicio mașină nu rulează în acest moment.': 'No machine is running right now.',
  'Nicio programare finalizată recent.': 'No recently completed bookings.',
  'Adaugă interval de mentenanță': 'Add a maintenance slot',
  'Închide formularul': 'Close the form',
  'DATA START': 'START DATE',
  'DATA SFÂRȘIT (OPȚIONAL)': 'END DATE (OPTIONAL)',
  'Mașini de spălat și uscătoare afectate:': 'Affected washers and dryers:',
  'Alege intervalul orar:': 'Pick the time range:',
  'Deselectează tot': 'Deselect all',
  'Selectează toată ziua': 'Select the whole day',
  'Apasă ora de început, apoi ora de final.': 'Tap the start time, then the end time.',
  'Interval ales: {start} – {end}': 'Selected range: {start} – {end}',
  'Apasă altă oră ca să îl extinzi.': 'Tap another time to extend it.',
  'De exemplu: înlocuirea pompei de evacuare': 'For example: replacing the drain pump',
  'Anunță pe email toți studenții aprobați din cămin': 'Email all approved students in the dorm',
  'Se adaugă...': 'Adding...',
  'Salvează Mentenanța': 'Save maintenance',
  Echipamente: 'Equipment',
  'Mașini Active': 'Active machines',
  'Nicio mașină activă.': 'No active machines.',
  'Disponibilă în calendarul de rezervări pentru toți studenții.':
    'Available in the booking calendar for all students.',
  Mentenanță: 'Maintenance',
  'Intervale Mentenanță': 'Maintenance slots',
  'Adaugă interval mentenanță': 'Add maintenance slot',
  'Poți adăuga intervale de mentenanță din butonul de mai sus. Programările noi peste interval vor fi blocate automat.':
    'You can add maintenance slots with the button above. New bookings over the slot are blocked automatically.',
  'Nu există intervale de mentenanță. Apasă pe + pentru a adăuga.': 'There are no maintenance slots. Tap + to add one.',
  'Mentenanță programată': 'Scheduled maintenance',
  'Perioada:': 'Period:',
  'Motiv:': 'Reason:',
  'Mașini Oprite': 'Stopped machines',
  'Toate mașinile sunt funcționale în acest moment.': 'All machines are working right now.',
  Dezactivată: 'Disabled',
  'Oprită temporar. Nu se pot efectua rezervări noi pe această mașină.':
    'Temporarily stopped. No new bookings can be made on this machine.',
  'Reguli de programare': 'Booking rules',
  'Controlează fereastra de rezervare în avans și restricțiile orare.':
    'Controls how far ahead bookings can be made and the time restrictions.',
  'Controlează fereastra de rezervare în avans.': 'Controls how far ahead bookings can be made.',
  'Blocare ore trecute': 'Block past hours',
  'Intervalele din trecut sunt blocate': 'Past slots are blocked',
  'Se pot selecta și ore din trecut': 'Past hours can be selected too',
  'Comută blocarea orelor trecute': 'Toggle blocking of past hours',
  'Zile maxime în avans': 'Maximum days in advance',
  'Deschis până pe {date}': 'Open until {date}',
  'Zile maxime de programare în avans': 'Maximum days to book in advance',
  'Program de rezervare': 'Booking hours',
  'Intervalul orar în care se pot face rezervări, din 30 în 30 de minute.':
    'The time window in which bookings can be made, in 30-minute steps.',
  DESCHIDERE: 'OPENING',
  ÎNCHIDERE: 'CLOSING',
  'Număr de mașini și uscătoare': 'Number of washers and dryers',
  'Configurează câte echipamente sunt instalate în spălătoria căminului.':
    'Set how many machines are installed in the dorm laundry room.',
  'Mașini de spălat': 'Washers',
  'Scade numărul de mașini de spălat': 'Decrease the number of washers',
  mașini: 'washers',
  'Crește numărul de mașini de spălat': 'Increase the number of washers',
  Uscătoare: 'Dryers',
  'Scade numărul de uscătoare': 'Decrease the number of dryers',
  uscătoare: 'dryers',
  'Crește numărul de uscătoare': 'Increase the number of dryers',
  'Număr maxim de intervale pe zi': 'Maximum slots per day',
  'Câte intervale de {minutes} de minute poate folosi un student într-o zi, separat la mașinile de spălat și la uscătoare.':
    'How many {minutes}-minute slots a student can use in a day, counted separately for washers and dryers.',
  'La uscătoare, limita e și cea mai lungă durată care se poate alege la „Pornește acum”.':
    'For dryers, the limit is also the longest duration that can be picked in "Start now".',
  'Limită Spălare / Zi': 'Washing limit / day',
  'Scade numărul maxim de intervale': 'Decrease the maximum number of slots',
  'Crește numărul maxim de intervale': 'Increase the maximum number of slots',
  'Limită Uscare / Zi': 'Drying limit / day',
  'Scade numărul maxim de intervale la uscătoare': 'Decrease the maximum number of dryer slots',
  'Crește numărul maxim de intervale la uscătoare': 'Increase the maximum number of dryer slots',
  'Alege dacă studenții rezervă uscătoarele din timp, ca mașinile, sau le pornesc pe loc când le găsesc libere. Mașinile de spălat se rezervă întotdeauna din timp.':
    'Choose whether students book dryers in advance, like washers, or start them on the spot when they find them free. Washers are always booked in advance.',
  'Rezervările deja făcute la uscătoare rămân valabile. După salvare, studenții nu mai pot face rezervări noi din timp: pornesc uscătorul liber cu „Pornește acum”.':
    'Bookings already made for dryers remain valid. After saving, students can no longer book in advance: they start a free dryer with "Start now".',
  'După salvare, uscătoarele primesc din nou orar și pot fi rezervate din timp, ca mașinile.':
    'After saving, dryers get a schedule again and can be booked in advance, like washers.',
  'Rezervările deja făcute rămân. Cele care ies din noul program se anulează, iar dacă scazi limita de intervale, studenții care o depășesc nu mai pot rezerva până nu coboară sub ea.':
    "Existing bookings stay. Those outside the new hours are cancelled, and if you lower the slot limit, students above it can't book until they drop below it.",
  'Salvează modificările': 'Save changes',
  'Gestionare rapidă după email': 'Quick management by email',
  'Aprobă, dezactivează sau schimbă rolul unui utilizator din căminul tău după adresa de email.':
    'Approve, deactivate or change the role of a user in your dorm by their email address.',
  'email@exemplu.ro': 'email@example.com',
  'Emailul utilizatorului': 'User email',
  Aprobă: 'Approve',
  'Fă admin': 'Make admin',
  'Fă user': 'Make user',
  'Caută utilizator după nume, email, cameră sau telefon...': 'Search users by name, email, room or phone...',
  Conturi: 'Accounts',
  'În așteptare': 'Pending accounts',
  'Niciun cont dezactivat.': 'No deactivated accounts.',
  'Așteaptă activarea': 'Waiting for activation',
  'Locatari Activi': 'Active residents',
  'Niciun utilizator activ găsit.': 'No active users found.',
  Administratori: 'Administrators',
  'Niciun administrator găsit.': 'No administrators found.',
  'Înregistrează un cămin nou': 'Register a new dorm',
  'Căminul are deja cont?': 'Does the dorm already have an account?',
  'Intră în cont': 'Sign in',
  'Se creează...': 'Creating...',
  'Creează căminul': 'Create the dorm',
  Continuă: 'Continue',
  '{label} trebuie să fie cel puțin {min}.': '{label} must be at least {min}.',
  'Alege căminul.': 'Pick the dorm.',
  'Alege ora de deschidere.': 'Pick the opening time.',
  'Alege ora de închidere.': 'Pick the closing time.',
  'Ora de închidere trebuie să fie după cea de deschidere.': 'The closing time must be after the opening time.',
  'Pot fi cel mult {max} mașini de spălat.': 'There can be at most {max} washers.',
  'Pot fi cel mult {max} uscătoare.': 'There can be at most {max} dryers.',
  'Parola de aplicație Google are exact 16 litere (spațiile nu contează).':
    "A Google app password has exactly 16 letters (spaces don't matter).",
  'Introdu parola de aplicație a emailului.': 'Enter the email app password.',
  'Prima cameră trebuie să fie mai mică sau egală cu ultima.':
    'The first room must be lower than or equal to the last one.',
  'Adaugă cel puțin un interval de camere.': 'Add at least one room range.',
  'Camera ta ({room}) nu e în niciun interval. Adaug-o, ca să-ți poți crea contul.':
    "Your room ({room}) isn't in any range. Add it so you can create your account.",
  'Adaugă cel puțin un document (ex. regulamentul spălătoriei).': 'Add at least one document (e.g. the laundry rules).',
  'Trebuie să citești și să accepți termenii și condițiile.': 'You must read and accept the terms and conditions.',
  'Vei fi': "You'll be",
  administratorul: 'the administrator',
  'căminului: aprobi studenții, setezi programul și anunți mentenanțele.':
    'of the dorm: you approve students, set the hours and announce maintenance.',
  'Contul tău e activ imediat după înregistrare.': 'Your account is active right after registration.',
  'Camera în care locuiești tu, în acest cămin. Poate fi și o cameră specială, de exemplu 12A, pe care o adaugi la pasul Camere.':
    'The room you live in, in this dorm. It can also be a special room, like 12A, which you add in the Rooms step.',
  Parolă: 'Password',
  'Între {min} și {max} de caractere.': 'Between {min} and {max} characters.',
  'Confirmă parola': 'Confirm password',
  Căminul: 'Dorm',
  'Alege căminul': 'Pick the dorm',
  'Fiecare cămin poate fi înregistrat o singură dată. Tu devii primul lui administrator.':
    'Each dorm can be registered only once. You become its first administrator.',
  'Programul spălătoriei': 'Laundry hours',
  'Orele în care spălătoria poate fi folosită. Ziua e împărțită în intervale de 30 de minute (de ex. 08:00–08:30), iar studenții pot rezerva doar intervale din acest program.':
    'The hours when the laundry room can be used. The day is split into 30-minute slots (e.g. 08:00–08:30), and students can only book slots within these hours.',
  Deschidere: 'Opening',
  'Ora la care începe primul interval.': 'The time the first slot starts.',
  Închidere: 'Closing',
  'Ora la care se termină ultimul interval.': 'The time the last slot ends.',
  'Mașini de spălat și uscătoare': 'Washers and dryers',
  'Mașini și uscătoare': 'Washers and dryers',
  'Câte mașini de spălat și câte uscătoare are spălătoria. Fiecare apare în aplicație cu numele lui (Mașina 1, Uscător 1…). Dacă se adaugă sau se strică o mașină de spălat sau un uscător, schimbi numărul din panoul de admin.':
    'How many washers and dryers the laundry room has. Each one appears in the app with its own name (Washer 1, Dryer 1…). If a washer or dryer is added or breaks, you change the number from the admin panel.',
  'Între {min} și {max}.': 'Between {min} and {max}.',
  'Între 0 și {max}. 0 = spălătoria nu are uscătoare.': 'Between 0 and {max}. 0 = the laundry room has no dryers.',
  'Ai pus 0 uscătoare, deci alegerea de mai jos nu contează acum. O poți schimba oricând din setări, dacă adaugi uscătoare.':
    "You set 0 dryers, so the choice below doesn't matter right now. You can change it any time from the settings if you add dryers.",
  'Alege dacă uscătoarele se rezervă din timp, ca mașinile, sau se folosesc pe loc, de cine le găsește libere. Mașinile de spălat se rezervă întotdeauna din timp.':
    'Choose whether dryers are booked in advance, like washers, or used on the spot by whoever finds them free. Washers are always booked in advance.',
  Limite: 'Limits',
  'Limitele împiedică un singur student să ocupe mașinile toată ziua și stabilesc cât de departe în viitor se poate rezerva.':
    'Limits stop a single student from taking the machines all day and set how far into the future bookings can be made.',
  'Intervale pe zi / student': 'Slots per day / student',
  'Câte intervale de 30 min poate rezerva un student într-o zi, la mașinile de spălat. 4 intervale = 2 ore.':
    'How many 30-minute slots a student can book in a day on the washers. 4 slots = 2 hours.',
  'Intervale pe zi la uscătoare': 'Slots per day for dryers',
  'Câte intervale de 30 min poate folosi un student într-o zi, la uscătoare. E și cea mai lungă durată la „Pornește acum”. 6 intervale = 3 ore.':
    'How many 30-minute slots a student can use in a day on the dryers. It\'s also the longest duration for "Start now". 6 slots = 3 hours.',
  'Câte intervale de 30 min poate rezerva un student într-o zi, la uscătoare. 6 intervale = 3 ore.':
    'How many 30-minute slots a student can book in a day on the dryers. 6 slots = 3 hours.',
  'Zile în avans': 'Days in advance',
  'De ex. 7: azi se poate rezerva până peste o săptămână. Rezervările mai îndepărtate sunt refuzate.':
    'E.g. 7: today you can book up to a week ahead. Bookings further out are refused.',
  'Ignorate (goale sau peste {size}): {files}': 'Skipped (empty or larger than {size}): {files}',
  'Încarcă regulamentul spălătoriei și orice alt document util studenților. Le vor găsi în meniul':
    "Upload the laundry rules and any other document useful to students. They'll find them in the",
  'din aplicație și le poți schimba oricând din panoul de admin.':
    'menu of the app, and you can change them any time from the admin panel.',
  'Alege fișiere': 'Choose files',
  'Șterge {name}': 'Remove {name}',
  'Intră în contul Gmail al căminului (nu în contul tău personal).':
    "Sign in to the dorm's Gmail account (not your personal account).",
  'Verificarea în doi pași': '2-Step Verification',
  din: 'in',
  'Contul Google': 'Google Account',
  Securitate: 'Security',
  '. Fără ea, Google nu permite parole de aplicație.': ". Without it, Google doesn't allow app passwords.",
  Deschide: 'Open',
  'Scrie un nume, de exemplu': 'Type a name, for example',
  'Spălătorie OSFIIR': 'OSFIIR Laundry',
  ', și apasă': ', and press',
  Creează: 'Create',
  'Copiază codul de 16 litere afișat și lipește-l mai jos. Spațiile nu contează.':
    "Copy the 16-letter code shown and paste it below. Spaces don't matter.",
  'De pe acest email, aplicația trimite studenților confirmările de rezervare, anulările și anunțurile de mentenanță. Folosește o adresă a căminului, nu una personală.':
    'From this email, the app sends students booking confirmations, cancellations and maintenance announcements. Use a dorm address, not a personal one.',
  'ex. spalatorie.p20@gmail.com': 'e.g. laundry.p20@gmail.com',
  'Cum obții parola de aplicație': 'How to get the app password',
  'Parola obișnuită a contului': "The account's regular password",
  'nu funcționează': "doesn't work",
  'Dacă schimbi parola contului Google, parola de aplicație se anulează și trebuie creată una nouă (o poți actualiza din panoul de admin).':
    'If you change the Google account password, the app password is revoked and a new one must be created (you can update it from the admin panel).',
  'Parola de aplicație (16 litere)': 'App password (16 letters)',
  'Parola de aplicație': 'App password',
  'Parola e salvată criptat și e folosită doar pentru trimiterea emailurilor.':
    'The password is stored encrypted and is only used to send emails.',
  'Câte emailuri se pot trimite': 'How many emails can be sent',
  'Rezervare nouă': 'New booking',
  '1 email': '1 email',
  'Rezervare anulată': 'Cancelled booking',
  'Anunț de mentenanță': 'Maintenance announcement',
  '1 email / student': '1 email / student',
  'Exemplu: un cămin cu 300 de studenți și 150 de rezervări pe zi folosește ~150 de emailuri. Un anunț de mentenanță către toți mai consumă 300, deci în ziua aceea se ajunge aproape de limită. Peste limită, rezervările merg în continuare, doar că emailurile nu mai pleacă până a doua zi.':
    'Example: a dorm with 300 students and 150 bookings per day uses ~150 emails. A maintenance announcement to everyone uses another 300, so that day gets close to the limit. Above the limit, bookings keep working, but emails stop going out until the next day.',
  'Vrei o adresă': 'Want a',
  '(ex.': '(e.g.',
  ', până la ~2000 de emailuri pe zi)? Scrie-ne la': 'address, up to ~2000 emails per day? Write to us at',
  'Între timp poți folosi un cont Gmail, pe care îl schimbi ulterior din panoul de admin.':
    'In the meantime you can use a Gmail account and change it later from the admin panel.',
  'Primul venit, primul servit': 'First come, first served',
  'Cu orar, ca mașinile': 'With a schedule, like washers',
  completată: 'filled in',
  'Verifică datele. Le poți modifica și după creare, din panoul de admin.':
    'Check the details. You can change them after creation too, from the admin panel.',
  Modifică: 'Edit',
  'Am citit și accept': 'I have read and accept the',
  'termenii și condițiile': 'terms and conditions',
  'și îmi asum administrarea căminului.': 'and I take on managing the dorm.',
  'Scrie camerele pe intervale. De exemplu, parterul': 'Enter the rooms as ranges. For example, the ground floor',
  'și etajul 1': 'and the 1st floor',
  'Studenții își vor putea face cont doar într-una dintre aceste camere.':
    'Students can only create an account in one of these rooms.',
  'Câți studenți pot avea cont în aceeași cameră. Poate fi doar mărit ulterior.':
    'How many students can have an account in the same room. It can only be increased later.',
  'Resetare parolă': 'Reset password',
  'Ți-ai amintit parola?': 'Remembered your password?',
  'Dacă există un cont cu adresa': 'If an account exists for',
  ', ți-am trimis un link pentru o parolă nouă.': ", we've sent you a link to set a new password.",
  'Linkul e valabil 30 de minute și merge o singură dată. Dacă nu-l vezi, verifică și folderul Spam.':
    "The link is valid for 30 minutes and works only once. If you don't see it, check your Spam folder too.",
  'Trimite din nou': 'Send again',
  'Scrie emailul contului. Îți trimitem un link de unde îți alegi o parolă nouă.':
    "Enter your account email. We'll send you a link where you can choose a new password.",
  Email: 'Email',
  'Se trimite...': 'Sending...',
  'Introdu parola.': 'Enter your password.',
  'Nu ai cont?': "Don't have an account?",
  'Creează unul': 'Create one',
  'Administrezi un cămin nou?': 'Managing a new dorm?',
  'Înregistrează-l': 'Register it',
  'Ai uitat parola?': 'Forgot your password?',
  'Mașina anterioară': 'Previous machine',
  'Mașina următoare': 'Next machine',
  'Uscătorul anterior': 'Previous dryer',
  'Uscătorul următor': 'Next dryer',
  'Poziția în listă': 'Position in the list',
  'Pagina {page} din {total}': 'Page {page} of {total}',
  'nu exista': 'There are no machines here.',
  'la uscătoare': 'on dryers',
  'la mașinile de spălat': 'on washers',
  'Poți rezerva cel mult {limit} pe zi {type}.': 'You can book at most {limit} per day {type}.',
  'Selecția a expirat. Alege din nou intervalele dacă vrei să rezervi.':
    'Your selection expired. Pick the slots again if you want to book.',
  'Contul tău nu este aprobat încă. Vei putea rezerva după ce un administrator îl aprobă.':
    "Your account isn't approved yet. You'll be able to book once an administrator approves it.",
  'Poți scoate doar primul sau ultimul interval, ca selecția să rămână continuă.':
    'You can only remove the first or last slot, so the selection stays continuous.',
  'Intervalele trebuie să fie consecutive. Alege unul lipit de selecție.':
    'Slots must be consecutive. Pick one next to your selection.',
  'Ai atins limita de {limit} pe zi.': "You've reached the limit of {limit} per day.",
  'Ziua anterioară': 'Previous day',
  'Ziua următoare': 'Next day',
  'Poți programa cu cel mult {days} zile în avans': 'You can book at most {days} days in advance',
  'Revino la ziua de azi': 'Back to today',
  'Interval orar': 'Time slot',
  'Rezervat de {name}': 'Booked by {name}',
  'Rezervare nouă, {date}': 'New booking, {date}',
  'Confirmă rezervarea': 'Confirm booking',
  'Oprești rezervarea în desfășurare?': 'Stop the booking in progress?',
  'Anulezi rezervarea?': 'Cancel the booking?',
  'Rezervarea a început deja. Dacă o anulezi, mașina devine liberă imediat pentru ceilalți.':
    'The booking has already started. If you cancel it, the machine becomes free for others right away.',
  'Intervalul devine liber pentru ceilalți.': 'The slot becomes free for others.',
  'Da, anulează': 'Yes, cancel',
  '{count} interval ({duration})': '{count} slot ({duration})',
  '{count} intervale ({duration})': '{count} slots ({duration})',
  'Poți rezerva cel mult {limit} pe zi {type}. Ai deja {used} interval rezervat în această zi.':
    'You can book at most {limit} per day {type}. You already have {used} slot booked on this day.',
  'Poți rezerva cel mult {limit} pe zi {type}. Ai deja {used} intervale rezervate în această zi.':
    'You can book at most {limit} per day {type}. You already have {used} slots booked on this day.',
  'Ore folosite per mașină': 'Hours used per machine',
  Spălat: 'Washing',
  Uscat: 'Drying',
  'Rezervarea a fost anulată.': 'The booking has been cancelled.',
  'În desfășurare, încă': 'In progress, still',
  'Începe în {duration}': 'Starts in {duration}',
  'Motiv anulare:': 'Cancellation reason:',
  'Rezervă o mașină': 'Book a machine',
  'Rezervări și statistici': 'Bookings and statistics',
  'Timp total folosit': 'Total time used',
  'Rezervări folosite': 'Bookings used',
  'Cea mai folosită:': 'Most used:',
  Azi: 'Today',
  Mâine: 'Tomorrow',
  Ieri: 'Yesterday',
  'Mașină ștearsă': 'Deleted machine',
  'Programare anulată': 'Booking cancelled',
  Finalizată: 'Completed',
  'Oprește și eliberează mașina': 'Stop and free the machine',
  'Anulează rezervarea': 'Cancel booking',
  'Nu ai nicio rezervare înregistrată.': "You don't have any bookings yet.",
  'Statisticile apar după prima ta utilizare a unei mașini.':
    'Statistics appear after you use a machine for the first time.',
  'Pagina nu există': 'Page not found',
  'Nu am găsit nimic la adresa': "We couldn't find anything at",
  'Poate linkul e vechi sau are o greșeală.': 'Maybe the link is old or has a typo.',
  'Serverul a returnat un export de date invalid.': 'The server returned an invalid data export.',
  'Fișierul cu datele tale a fost descărcat.': 'The file with your data has been downloaded.',
  'Serverul nu a confirmat ștergerea contului.': "The server didn't confirm the account deletion.",
  'Datele tale': 'Your data',
  'Descarcă o copie': 'Download a copy',
  'Exportă profilul și toate programările tale într-un fișier JSON.':
    'Export your profile and all your bookings to a JSON file.',
  'Se pregătește...': 'Preparing...',
  'Descarcă datele': 'Download data',
  'Șterge contul': 'Delete account',
  'Ștergerea este definitivă și elimină profilul, programările și sesiunile active. Confirmă introducând adresa de email asociată contului.':
    'Deletion is permanent and removes your profile, bookings and active sessions. Confirm by entering the email address of your account.',
  'Emailul contului': 'Account email',
  'Se șterge contul...': 'Deleting account...',
  'Șterge definitiv contul': 'Permanently delete account',
  'Ștergerea contului de super administrator nu este disponibilă aici.':
    "Deleting the super administrator account isn't available here.",
  'Alege noul cămin.': 'Pick the new dorm.',
  'Acum ești în căminul': 'You are currently in dorm',
  ', camera {room}.': ', room {room}.',
  'Dacă te-ai mutat, alege noul cămin și camera. După mutare, contul trebuie aprobat de un administrator al noului cămin.':
    'If you moved, pick the new dorm and room. After the move, your account must be approved by an administrator of the new dorm.',
  'Noul cămin': 'New dorm',
  'Se încarcă căminele...': 'Loading dorms...',
  'Nu există alt cămin înregistrat în aplicație.': 'There is no other dorm registered in the app.',
  'Camera în noul cămin': 'Room in the new dorm',
  'Schimbă căminul': 'Change dorm',
  'Te muți în alt cămin?': 'Moving to another dorm?',
  'Te muți în {camin}, camera {room}. Pierzi rolul de administrator în {oldCamin}, iar contul trebuie aprobat din nou de un administrator din {camin}.':
    "You're moving to {camin}, room {room}. You lose your administrator role in {oldCamin}, and your account must be approved again by an administrator of {camin}.",
  'Te muți în {camin}, camera {room}. Până te aprobă un administrator din {camin}, nu vei putea face rezervări.':
    "You're moving to {camin}, room {room}. Until an administrator of {camin} approves you, you won't be able to book.",
  'Da, mută-mă': 'Yes, move me',
  'Parola a fost schimbată. Data viitoare intri în cont cu parola nouă.':
    'Your password has been changed. Next time, sign in with the new password.',
  Parola: 'Password',
  'Alege o parolă nouă pentru cont. Contul nu trebuie aprobat din nou după schimbare.':
    "Choose a new password for your account. Your account doesn't need to be approved again after the change.",
  'Parola nouă': 'New password',
  'Confirmă parola nouă': 'Confirm new password',
  'Schimbă parola': 'Change password',
  'Profilul a fost actualizat.': 'Your profile has been updated.',
  'Emailul folosit la înregistrare nu poate fi modificat.': "The email used at registration can't be changed.",
  'După salvare, contul trebuie aprobat din nou de un administrator.':
    'After saving, your account must be approved again by an administrator.',
  Salvează: 'Save',
  Deconectare: 'Sign out',
  'Trebuie să accepți termenii și condițiile.': 'You must accept the terms and conditions.',
  'Creează un cont': 'Create an account',
  'Ai deja cont?': 'Already have an account?',
  'Niciun cămin nu este încă înregistrat în aplicație.': 'No dorm is registered in the app yet.',
  'și regulamentul spălătoriei.': 'and the laundry rules.',
  'Creează contul': 'Create account',
  'Parolă nouă': 'New password',
  'Linkul nu e complet. Deschide-l direct din email sau cere unul nou.':
    'The link is incomplete. Open it directly from the email or request a new one.',
  'Cere un link nou': 'Request a new link',
  'Parola a fost schimbată.': 'Your password has been changed.',
  'Din motive de siguranță, ai fost delogat de pe toate dispozitivele. Intră în cont cu parola nouă.':
    "For security, you've been signed out on all devices. Sign in with your new password.",
  'Linkul nu mai merge?': 'Link not working?',
  'Cere unul nou': 'Request a new one',
  'Salvează parola': 'Save password',
  'Înapoi la login': 'Back to sign in',
  'Încearcă din nou': 'Try again',
  'Se încarcă!': 'Loading!',
  'A apărut o eroare': 'Something went wrong',
  'Mesaj transmis cu succes!': 'Message sent successfully!',
  'Email sau parolă greșită.': 'Wrong email or password.',
  'Există deja un cont cu acest email.': 'An account with this email already exists.',
  'Trebuie să accepți regulamentul spălătoriei.': 'You must accept the laundry rules.',
  'Camera nu există în acest cămin.': "This room doesn't exist in this dorm.",
  'Camera este deja ocupată de numărul maxim de persoane.': 'This room already has the maximum number of residents.',
  'Căminul nu există.': "The dorm doesn't exist.",
  'Spălătoria acestui cămin nu este activă momentan.': "This dorm's laundry room is not active right now.",
  'Căminul are deja un cont creat.': 'This dorm already has an account.',
  'Doar administratorii pot face această acțiune.': 'Only administrators can do this.',
  'Căminul trebuie să rămână cu cel puțin un administrator.': 'The dorm must keep at least one administrator.',
  'Rezervarea nu mai există.': 'The booking no longer exists.',
  'Există deja o mentenanță pentru una dintre mașinile de spălat sau uscătoarele alese, în aceste zile.':
    'There is already a maintenance for one of the chosen washers or dryers on these days.',
  'Data sau ora aleasă nu mai este permisă (poate a trecut deja). Alege alt interval.':
    'The selected date or time is no longer allowed (it may have already passed). Pick another slot.',
  'Rezervarea depășește numărul maxim de intervale permise.':
    'The booking exceeds the maximum number of allowed slots.',
  'Intervalul ales nu este permis: e în afara programului sau, la uscătoarele „primul venit, primul servit”, nu începe acum.':
    "The selected slot isn't allowed: it's outside the opening hours or, for \"first come, first served\" dryers, it doesn't start now.",
  'Prea multe încercări. Așteaptă câteva minute și încearcă din nou.':
    'Too many attempts. Wait a few minutes and try again.',
  'Linkul de resetare a expirat sau a fost deja folosit. Cere unul nou.':
    'The reset link has expired or has already been used. Request a new one.',
  'Rezervi în câteva secunde': 'Book in seconds',
  'Alegi mașina și intervalul, din telefon.': 'Pick the machine and the slot, from your phone.',
  'Vezi live ce e liber': "See what's free, live",
  'Orarul se actualizează singur, fără refresh.': 'The schedule updates itself, no refresh needed.',
  'Rezervări și istoric': 'Bookings and history',
  'Îți vezi rezervările și istoricul într-un singur loc.': 'See your bookings and history in one place.',
  'Statistici (Google Analytics)': 'Analytics (Google Analytics)',
  'Câte persoane folosesc aplicația și ce pagini deschid. Oprit: nu se trimite nimic către Google.':
    'How many people use the app and which pages they open. Off: nothing is sent to Google.',
  'Hartă de click-uri (Microsoft Clarity)': 'Click map (Microsoft Clarity)',
  'Unde se apasă și cât se derulează, cu textele ascunse. Oprit: nu se înregistrează nimic.':
    'Where people tap and how far they scroll, with text hidden. Off: nothing is recorded.',
  'La fel ca mașinile de spălat': 'Same as washers',
  'Uscătoarele au orar și se rezervă din timp.': 'Dryers have a schedule and are booked in advance.',
  'Studentul deschide orarul uscătorului și alege intervalele de 30 de minute, cu zile înainte.':
    "Students open the dryer's schedule and pick 30-minute slots, days ahead.",
  'Potrivit când sunt puține uscătoare și multă cerere, ca fiecare să-și poată planifica uscarea.':
    'Good when there are few dryers and lots of demand, so everyone can plan their drying.',
  'Fără rezervări din timp: cine găsește uscătorul liber îl pornește.':
    'No advance bookings: whoever finds the dryer free starts it.',
  'Pe cardul uscătorului liber apare butonul „Pornește acum”. Studentul alege cât durează programul (30 min – 2 h).':
    'A "Start now" button appears on the card of a free dryer. The student picks how long the cycle lasts (30 min – 2 h).',
  'Cât timp este ocupat, uscătorul afișează timpul rămas până se eliberează.':
    'While it is in use, the dryer shows how long until it is free.',
  'Potrivit când uscătoarele sunt de obicei libere și nu are rost să fie rezervate cu zile înainte.':
    "Good when dryers are usually free and there's no point booking them days ahead.",
  'Panou de Control': 'Dashboard',
  'Management Programări': 'Booking management',
  'Utilizatori & Acces': 'Users & Access',
  'Configurare Sistem': 'System settings',
  'Contul tău': 'Your account',
  Camere: 'Rooms',
  Confirmare: 'Confirmation',
  'Numărul de intervale': 'The number of slots',
  'Numărul de intervale la uscătoare': 'The number of dryer slots',
  'Numărul de zile': 'The number of days',
  'Numărul de mașini': 'The number of washers',
  'Numărul de uscătoare': 'The number of dryers',
  'Numărul de locuri': 'The number of places',
  Disponibil: 'Available',
  Ocupat: 'Busy',
  'Rezervarea mea': 'My booking',
  Selectat: 'Selected',
  Trecut: 'Past',
  'Rezervat de altcineva': 'Held by someone else',
  Nume: 'Last name',
  Prenume: 'First name',
  'Camera ta': 'Your room',
  Program: 'Hours',
  'Mașini / uscătoare': 'Washers / dryers',
  'Intervale pe zi': 'Slots per day',
  'Email cămin': 'Dorm email',
  'Parolă aplicație': 'App password',
  'Locuri / cameră': 'Places / room',
  Statistici: 'Statistics',
  'statistici anonime și o hartă a click-urilor': 'anonymous statistics and a click map',
  'statistici anonime': 'anonymous statistics',
  '{slots} intervale / zi, avans {days} zile': '{slots} slots / day, {days} days ahead',
  '{count} Programări': '{count} Bookings',
  '{count} Finalizate': '{count} Completed',
  '{count} Conturi': '{count} Accounts',
  'Echipamente active': 'Active equipment',
  'Cam. {room}': 'Room {room}',
  'Scoate din admini': 'Remove admin',
  'Locatar aprobat': 'Approved resident',
  Administrator: 'Administrator',
  '{count} intervale pe zi': '{count} slots per day',
  'Alte acțiuni': 'More actions',
  'Vreau să primesc emailuri cu noutăți de la OSFIIR. Poți renunța oricând din profil.':
    'I want to receive news emails from OSFIIR. You can opt out anytime from your profile.',
  'Nu vei mai primi emailuri cu noutăți.': 'You will no longer receive news emails.',
  'Vei primi emailuri cu noutăți de la OSFIIR.': 'You will receive news emails from OSFIIR.',
  Emailuri: 'Emails',
  'Primești emailuri cu noutăți de la OSFIIR. Emailurile despre programările tale vin oricum.':
    'Receive news emails from OSFIIR. Emails about your bookings are always sent.',
  'Primește emailuri cu noutăți de la OSFIIR': 'Receive news emails from OSFIIR',
  'Aplicația pe telefon': 'App on your phone',
  'Aplicația este instalată': 'App installed',
  'Folosești deja versiunea instalată pe acest dispozitiv.':
    'You are already using the installed version on this device.',
  'Descarcă aplicația': 'Download the app',
  'Instalează Spălătoria pe ecranul principal pentru acces rapid.':
    'Install Laundry on your home screen for quick access.',
  'Instalează pe iPhone': 'Install on iPhone',
  'Vezi pașii': 'View steps',
  'Instalează aplicația': 'Install app',
  'Confirmă instalarea în fereastra browserului.': 'Confirm the installation in the browser dialog.',
  'Instalarea nu este disponibilă în acest browser': 'Installation is unavailable in this browser',
  'Deschide aplicația în Chrome sau în alt browser compatibil PWA.':
    'Open the app in Chrome or another PWA-compatible browser.',
  'Butonul deschide instalarea nativă când browserul o permite.':
    'The button opens the native installation when the browser allows it.',
  'Instalează Spălătoria pe Android': 'Install Laundry on Android',
  'Confirmă instalarea din meniul Chrome.': 'Confirm installation from the Chrome menu.',
  '1. Deschide meniul Chrome': '1. Open the Chrome menu',
  'Apasă cele trei puncte din colțul din dreapta sus.': 'Tap the three dots in the top-right corner.',
  '2. Alege „Instalează aplicația”': '2. Choose “Install app”',
  'Dacă nu apare, alege „Adaugă pe ecranul principal”.': 'If it is not shown, choose “Add to Home Screen”.',
  '3. Confirmă instalarea': '3. Confirm installation',
  'Aplicația va fi adăugată pe ecranul principal.': 'The app will be added to your home screen.',
  'Instalează Spălătoria pe iPhone sau iPad': 'Install Laundry on iPhone or iPad',
  'Instalează pe iPhone sau iPad': 'Install on iPhone or iPad',
  'iPhone-ul sau iPad-ul cere confirmare manuală. Urmează pașii în Safari.':
    'iPhone or iPad requires manual confirmation. Follow the steps in Safari.',
  'Instalarea aplicației a început.': 'App installation started.',
  'Este disponibilă o versiune nouă': 'A new version is available',
  'Actualizarea se va aplica fără a te deloga.': 'The update will be applied without signing you out.',
  'Se actualizează...': 'Updating...',
  Actualizează: 'Update',
  'Instalează Spălătoria pe iPhone': 'Install Laundry on iPhone',
  'iPhone-ul cere confirmare manuală. Urmează pașii de mai jos în Safari.':
    'iPhone requires manual confirmation. Follow the steps below in Safari.',
  '1. Deschide meniul Distribuie': '1. Open the Share menu',
  'Apasă pictograma Distribuie din bara browserului.': 'Tap the Share icon in the browser bar.',
  '2. Alege „Adaugă pe Ecranul principal”': '2. Choose “Add to Home Screen”',
  'Poate fi necesar să derulezi lista de acțiuni pentru a-l găsi.':
    'You may need to scroll through the action list to find it.',
  '3. Activează „Deschide ca aplicație”': '3. Enable “Open as Web App”',
  'Dacă iPhone-ul afișează această opțiune, activeaz-o.': 'If iPhone displays this option, enable it.',
  '4. Apasă Adaugă': '4. Tap Add',
  'Confirmarea finală se face numai din meniul iPhone-ului.':
    'The final confirmation is made only from the iPhone menu.',
  'Am înțeles': 'Got it',
  Instalată: 'Installed',
  'Aplicația a fost instalată.': 'The app has been installed.',
  'Pe iPhone: apasă Distribuie, apoi „Adaugă pe Ecranul principal”.':
    'On iPhone: tap Share, then “Add to Home Screen”.',
  'Folosește meniul browserului și alege „Instalează aplicația” sau „Adaugă pe ecranul principal”.':
    'Use the browser menu and choose “Install app” or “Add to home screen”.',
  'Date personale': 'Personal details',
  Contact: 'Contact',
  'Folosește această adresă de email pentru autentificare.': 'Use this email address to sign in.',
  'Parola contului': 'Account password',
  'Câte intervale de 30 min poate folosi un student într-o zi, la uscătoare (rezervate sau pornite pe loc). 6 intervale = 3 ore.':
    'How many 30-minute slots a student can use per day on the dryers (booked or started on the spot). 6 slots = 3 hours.',
  '': 'Scroll to the end of the text to accept.',
  'Poți accepta în {s} s.': 'You can accept in {s} s.',
  'În mentenanță': 'In maintenance',
  'Oprită până la {time} pentru mentenanță. Nu se pot face rezervări în acest interval.':
    'Stopped for maintenance until {time}. No bookings can be made in this interval.',
  'Căminul {camin} nu mai există în aplicație': 'Dorm {camin} no longer exists in the app',
  'Contul tău a rămas. Ca să poți folosi din nou spălătoria, alege căminul în care stai acum. Până te aprobă un administrator de acolo, nu vei putea face rezervări.':
    "Your account is still here. To use the laundry again, choose the dorm you live in now. Until an administrator there approves you, you won't be able to make bookings.",
  'Alege noul cămin': 'Choose your new dorm',
  'Căminul {camin} a fost șters. Contul tău a rămas: loghează-te din nou și alege-ți noul cămin din profil.':
    'Dorm {camin} was deleted. Your account is still here: log in again and choose your new dorm from your profile.',
  'Spălătoria a fost închisă de OSFIIR. Cât timp e închisă, studenții nu pot face rezervări, iar panoul de administrare nu poate fi folosit. Pentru redeschidere, scrie-ne la':
    "The laundry was closed by OSFIIR. While it is closed, students can't make bookings and the admin panel can't be used. To reopen it, write to us at",
  'Pagina se actualizează singură când spălătoria este redeschisă.':
    'This page updates by itself when the laundry is reopened.',
  'Spălătoria căminului {camin} este închisă.': 'The laundry of dorm {camin} is closed.',
  'Studenții și adminii căminului nu o pot folosi. O poți redeschide din panoul de super admin.':
    "The dorm's students and admins can't use it. You can reopen it from the super admin panel.",
  'Adaugă cameră specială': 'Add special room',
  'Alege camera.': 'Choose the room.',
  'Alege o cameră din listă.': 'Choose a room from the list.',
  'Alege întâi căminul': 'Choose the dorm first',
  'Arată toate camerele': 'Show all rooms',
  'Camera există deja în listă.': 'This room is already in the list.',
  'Camera nu este validă.': 'The room is not valid.',
  'Camera ta ({room}) nu e în niciun interval și nici printre camerele speciale. Adaug-o, ca să-ți poți crea contul.':
    'Your room ({room}) is not in any range or among the special rooms. Add it so you can create your account.',
  'Camera {number}': 'Room {number}',
  'Camera {room} e deja într-un interval.': 'Room {room} is already in a range.',
  'Camere speciale': 'Special rooms',
  'Camere speciale (opțional)': 'Special rooms (optional)',
  'Camerele care nu intră în intervale, de exemplu 12A sau Mansardă.':
    "Rooms that don't fit the ranges, for example 12A or Attic.",
  'Camerele care nu intră în intervalele de numere, de exemplu 12A sau Mansardă. Studenții le găsesc în aceeași listă cu restul camerelor.':
    "Rooms that don't fit the number ranges, for example 12A or Attic. Students find them in the same list as the other rooms.",
  'Camerele speciale au fost salvate.': 'Special rooms saved.',
  'Căminul nu are camere speciale.': 'The dorm has no special rooms.',
  'Folosește doar litere, cifre, spații, puncte sau cratime.': 'Use only letters, digits, spaces, dots or hyphens.',
  'Nicio cameră nu se potrivește cu „{text}”.': 'No room matches “{text}”.',
  'Nu am putut încărca lista de camere. Scrie camera de mână.':
    "We couldn't load the room list. Type the room yourself.",
  'Numele camerei poate avea cel mult {max} caractere.': 'The room name can have at most {max} characters.',
  'Salvează camerele speciale': 'Save special rooms',
  'Scrie camera': 'Type the room',
  'Scrie numele camerei.': 'Type the room name.',
  'Scrie sau alege camera': 'Type or choose the room',
  'Se încarcă camerele...': 'Loading rooms...',
  'Una dintre camerele scoase are studenți în ea. Mută-i întâi în altă cameră.':
    'One of the removed rooms has students in it. Move them to another room first.',
  'Șterge camera {room}': 'Delete room {room}',
  Configurare: 'Configuration',
  'Datele căminului': 'Dorm details',
  'Paginile din setări': 'Settings pages',
  'Emailul de pe care pleacă emailurile căminului (confirmări, anulări, anunțuri).':
    "The address the dorm's emails are sent from (confirmations, cancellations, announcements).",
  'Camerele căminului {camin}': 'Rooms of dorm {camin}',
  'Câți studenți încap într-o cameră și intervalele de camere în care se pot înregistra.':
    'How many students fit in a room and the room ranges they can register in.',
  'Camerele au fost salvate.': 'Rooms saved.',
  'Regulamentele căminului {camin}': 'Rules of dorm {camin}',
  'Documentele pe care le văd studenții la „Regulamente”, de exemplu regulamentul spălătoriei.':
    'The documents students see under “Rules”, for example the laundry rules.',
  'Regulamentele au fost salvate.': 'Rules saved.',
  'Te-ai mutat în {camin}. Contul tău așteaptă aprobarea unui administrator din {camin}.':
    'You moved to {camin}. Your account is waiting for approval from a {camin} administrator.',
  'Harta camerelor': 'Room map',
  'Cine stă în fiecare cameră. Apasă pe un student ca să-i vezi datele și să-l administrezi.':
    'Who lives in each room. Click a student to see their details and manage them.',
  '{occupied} din {total} camere ocupate, {people} studenți': '{occupied} of {total} rooms occupied, {people} students',
  'Legenda culorilor': 'Colour legend',
  Activ: 'Active',
  Neaprobat: 'Not approved',
  neaprobat: 'not approved',
  'Doar camerele ocupate': 'Only occupied rooms',
  'Nicio cameră ocupată.': 'No occupied rooms.',
  'Căminul nu are încă nicio cameră.': 'The dorm has no rooms yet.',
  'Camerele și studenții din ele': 'Rooms and their students',
  liberă: 'free',
  'Fără nume': 'No name',
  'Studenți în camere care nu mai sunt în lista căminului ({count})':
    'Students in rooms no longer on the dorm list ({count})',
  Aplicația: 'App',
  Rezervări: 'Bookings',
  Profil: 'Profile',
  'Navigare telefon': 'Phone navigation',
  'Arată mai multe ({count} rămase)': 'Show more ({count} left)',
  'Bun venit în aplicație': 'Welcome to the app',
  'Introducere și navigare': 'Introduction and navigation',
  'Navigarea principală': 'Main navigation',
  'Aici schimbi între lista cu mașini de spălat și uscătoare și rezervările tale. Pe telefon, aceleași destinații sunt în bara de jos.':
    'Switch between the list of washers and dryers and your bookings here. On a phone, the same destinations are in the bottom bar.',
  'Alege o mașină de spălat': 'Choose a washer',
  'Selectează un card pentru a vedea orarul și intervalele libere. Mașinile de spălat oprite sau în mentenanță sunt marcate în listă.':
    'Select a card to view its schedule and available slots. Washers that are stopped or under maintenance are marked in the list.',
  Uscătoarele: 'Dryers',
  'În funcție de setările căminului, un uscător se rezervă din orar sau se pornește direct, în sistemul „primul venit, primul servit”.':
    'Depending on your dorm settings, a dryer can be booked from its schedule or started directly on a first-come, first-served basis.',
  'Orar și programare': 'Schedule and booking',
  'Funcții pentru locatari': 'Resident features',
  'Alege ziua': 'Choose a day',
  'Folosește săgețile pentru a schimba ziua. Limita de programare în avans este stabilită de administratorul căminului.':
    'Use the arrows to change the day. Your dorm administrator sets how far ahead you can book.',
  'Selectează intervalele libere': 'Select available slots',
  'Atinge un interval liber; pentru o programare mai lungă, selectează intervale consecutive. Verifică rezumatul care apare și confirmă rezervarea din panoul de jos.':
    'Select an available slot. For a longer booking, select consecutive slots. Review the summary and confirm from the panel at the bottom.',
  'Rezervările mele': 'My bookings',
  'Programări și statistici': 'Bookings and statistics',
  'Schimbă între rezervările tale și statisticile de utilizare. Statistica se completează după ce folosești mașinile de spălat și uscătoarele.':
    'Switch between your bookings and usage statistics. Statistics fill in as you use the washers and dryers.',
  'Urmărește rezervările': 'Review your bookings',
  'Profil: date personale': 'Profile: personal details',
  'Profil și cont': 'Profile and account',
  'Secțiunile profilului': 'Profile sections',
  'Alege Date personale, Parola, Căminul sau Datele tale. Pe telefon folosește filele de deasupra formularului.':
    'Choose Personal details, Password, Dorm, or Your data. On a phone, use the tabs above the form.',
  'Date personale și emailuri': 'Personal details and emails',
  'Actualizează datele de contact și preferința pentru emailuri. Modificările sunt trimise către server când apeși Salvare.':
    'Update your contact details and email preference. Changes are sent to the server when you select Save.',
  'Profil: schimbarea parolei': 'Profile: change your password',
  'Navighează în profil': 'Navigate your profile',
  'Filele profilului rămân disponibile sus; pe ecrane mari le găsești și în meniul din stânga.':
    'Profile tabs stay at the top; on larger screens, they are also available in the left menu.',
  'Completează parola actuală și parola nouă, apoi salvează. Nu trimite parola nimănui și folosește una greu de ghicit.':
    'Enter your current and new passwords, then save. Never share your password, and choose one that is hard to guess.',
  'Profil: căminul': 'Profile: dorm',
  'Poți reveni oricând la celelalte pagini ale profilului din aceste file.':
    'You can return to other profile pages from these tabs at any time.',
  'Verifică informațiile căminului asociat contului. Dacă ai nevoie să te muți, folosește formularul de aici și urmează pașii indicați.':
    'Review the dorm linked to your account. To move, use the form here and follow the instructions.',
  'Profil: datele tale': 'Profile: your data',
  'Alege această filă pentru exportul sau ștergerea datelor contului.':
    'Choose this tab to export or delete your account data.',
  'Exportă sau șterge datele': 'Export or delete your data',
  'Poți descărca datele asociate contului sau poți cere ștergerea lor. Citește confirmarea cu atenție înainte de o ștergere.':
    'Download the data associated with your account or request its deletion. Read the confirmation carefully before deleting.',
  'Admin: panoul de control': 'Admin: dashboard',
  Administrare: 'Administration',
  'Navigare în administrare': 'Admin navigation',
  'Deschide programările, mentenanțele, utilizatorii sau setările căminului. Pe telefon, navigarea este în bara fixată jos.':
    'Open bookings, maintenance, users, or dorm settings. On a phone, use the fixed bottom navigation bar.',
  'Situația spălătoriei': 'Laundry overview',
  'Dashboard-ul rezumă programările recente, câte mașini de spălat și uscătoare sunt disponibile și conturile care așteaptă aprobarea.':
    'The dashboard summarizes recent bookings, how many washers and dryers are available, and accounts waiting for approval.',
  'Programări pe status': 'Bookings by status',
  'Consultă programările viitoare, în desfășurare și finalizate. Pe telefon poți comuta între coloane.':
    'Review upcoming, in-progress, and completed bookings. On a phone, switch between columns.',
  'Admin: programări': 'Admin: bookings',
  'Caută și filtrează': 'Search and filter',
  'Caută după informațiile vizibile în programări și selectează un status pentru a restrânge lista.':
    'Search the booking details and select a status to narrow the list.',
  'Gestionează rezervările': 'Manage bookings',
  'Verifică detaliile fiecărei rezervări. Acțiunile de anulare sau ștergere sunt disponibile pe card, în funcție de status și permisiuni.':
    'Review each booking. Cancellation and deletion actions appear on the card when allowed by its status and your permissions.',
  'Admin: mentenanțe': 'Admin: maintenance',
  'Starea mașinilor de spălat și a uscătoarelor': 'Washer and dryer status',
  'Comută între mașinile și uscătoarele active, mentenanțe și cele oprite. Pe ecrane mici, filele schimbă coloana afișată.':
    'Switch between active washers and dryers, maintenance, and stopped ones. On small screens, tabs change the visible column.',
  'Deschide mentenanța': 'Open maintenance',
  'Admin: utilizatori și acces': 'Admin: users and access',
  'Găsește un cont': 'Find an account',
  'Caută un utilizator și folosește filele pentru conturile în așteptare, locatari și administratori. Dacă lista completă nu este activată, poți gestiona un cont după email.':
    'Search for a user and use the tabs for pending accounts, residents, and administrators. If the full list is disabled, you can manage an account by email.',
  'Aprobări și roluri': 'Approvals and roles',
  'Aprobă sau dezactivează conturile și gestionează rolurile disponibile pentru cămin. Schimbările permise depind de rolul tău.':
    'Approve or deactivate accounts and manage dorm roles. Available changes depend on your role.',
  'Admin: configurarea spălătoriei': 'Admin: laundry configuration',
  'Pagini de setări': 'Settings pages',
  'Titlul arată pagina deschisă. Schimbă între configurare, cămin, camere și regulamente din fila de sub antet pe telefon sau din meniul din stânga.':
    'The title shows the current page. Switch between configuration, dorm, rooms, and regulations using the tabs below the header on a phone or the left menu.',
  'Configurează programul și limitele, datele căminului, camerele și regulamentele. Pe telefon, aceste pagini sunt file deasupra conținutului.':
    'Configure opening hours and limits, dorm details, rooms, and regulations. On a phone, these pages are tabs above the content.',
  'Salvează configurarea': 'Save configuration',
  'Modificările sunt organizate în secțiuni. Verifică valorile și folosește butonul de salvare din pagina curentă înainte să navighezi mai departe.':
    'Settings are organized into sections. Review the values and save the current page before navigating away.',
  'Admin: datele căminului': 'Admin: dorm details',
  'Navighează prin setări': 'Navigate settings',
  'Alege Configurare, Camere sau Regulamente fără să părăsești panoul de administrare.':
    'Choose Configuration, Rooms, or Regulations without leaving the admin panel.',
  'Actualizează datele folosite pentru comunicarea căminului și salvează modificările în această pagină.':
    'Update the details used to communicate with residents and save your changes on this page.',
  'Admin: camere': 'Admin: rooms',
  'Filele te duc la configurarea spălătoriei, datele căminului și regulamente.':
    'The tabs take you to laundry configuration, dorm details, and regulations.',
  'Configurează camerele': 'Configure rooms',
  'Gestionează camerele și locurile disponibile pentru rezervări. Verifică lista și salvează înainte să schimbi pagina.':
    'Manage rooms and the spaces available for bookings. Review the list and save before changing pages.',
  'Admin: regulamente': 'Admin: regulations',
  'Alege pagina Regulamente pentru a gestiona documentele vizibile locatarilor.':
    'Choose the Regulations page to manage documents visible to residents.',
  'Documente pentru locatari': 'Documents for residents',
  'Încarcă sau actualizează regulamentele căminului. Verifică documentele atașate înainte să salvezi.':
    'Upload or update dorm regulations. Review attached documents before saving.',
  'Tur complet al aplicației': 'Complete app walkthrough',
  'Tur ghidat': 'Guided walkthrough',
  'Ajutor ghidat': 'Guided help',
  'Te ducem automat prin paginile și funcțiile disponibile contului tău.':
    'We will guide you through the pages and features available to your account.',
  'Ghiduri rapide': 'Quick guides',
  'Se încarcă setările căminului...': 'Loading dorm settings...',
  'Progres tutorial': 'Tutorial progress',
  'Navigarea aplicației': 'App navigation',
  'De aici ajungi la mașinile de spălat, la uscătoare și la rezervările tale. Pe telefon, navigarea principală este în bara de jos.':
    'Use this navigation to open the washers, the dryers, and your bookings. On a phone, the main navigation is in the bottom bar.',
  'Aici vezi mașinile de spălat și uscătoarele căminului, starea fiecăruia și acțiunile disponibile.':
    'Here you can see your dorm’s washers and dryers, their status, and the available actions.',
  'Următorul pas deschide automat orarul acestei mașini. În listă poți compara starea mașinilor de spălat înainte să alegi.':
    'The next step automatically opens this washer’s schedule. You can compare washer statuses in the list before choosing.',
  'Alege ziua programării': 'Choose a booking day',
  'Schimbă ziua din săgeți. Câte zile în avans poți programa este stabilit de cămin.':
    'Change the day using the arrows. Your dorm sets how far ahead you can book.',
  'Alege un interval liber': 'Choose an available slot',
  'Atinge un interval liber, apoi confirmă din panoul care apare. Intervalele selectate trebuie să fie consecutive.':
    'Select an available slot, then confirm in the panel that appears. Selected slots must be consecutive.',
  'Uscătoarele căminului': 'Your dorm’s dryers',
  'Aici vezi uscătoarele. Căminul folosește sistemul primul venit, primul servit; nu se fac rezervări în avans.':
    'Here you can see the dryers. Your dorm uses first-come, first-served, so advance bookings are not available.',
  'Aici vezi uscătoarele. În acest cămin, fiecare uscător are un orar și poate fi rezervat ca o mașină de spălat.':
    'Here you can see the dryers. In this dorm, each dryer has a schedule and can be booked like a washer.',
  'Pornește uscătorul': 'Start the dryer',
  'Apasă „Pornește acum” când găsești uscătorul liber, apoi alege durata. Turul nu pornește uscătorul și nu creează o rezervare.':
    'Select “Start now” when you find an available dryer, then choose a duration. The walkthrough will not start the dryer or create a booking.',
  'Alege un uscător': 'Choose a dryer',
  'Următorul pas deschide automat orarul uscătorului, unde poți selecta intervalele disponibile.':
    'The next step automatically opens the dryer schedule, where you can select available slots.',
  'Orarul uscătorului': 'Dryer schedule',
  'Alege ziua în care ai nevoie de uscător. Regulile de programare sunt configurate de administratorul căminului.':
    'Choose the day you need the dryer. The dorm administrator configures booking rules.',
  'Intervalele uscătorului': 'Dryer time slots',
  'Selectează intervalele libere și confirmă rezervarea. Limita zilnică este cea setată pentru uscătoare în căminul tău.':
    'Select available slots and confirm the booking. Your daily limit is set by your dorm.',
  'Rezervările și statisticile': 'Bookings and statistics',
  'Vezi programările tale și treci la statistici pentru a urmări cât folosești mașinile de spălat și uscătoarele.':
    'Review your bookings and switch to statistics to track how much you use the washers and dryers.',
  'Detaliile rezervărilor': 'Booking details',
  'Profilul tău': 'Your profile',
  'Navighează între secțiunile profilului. Pe telefon, filele apar deasupra informațiilor.':
    'Navigate between profile sections. On a phone, the tabs appear above the details.',
  'Asociază un cămin': 'Join a dorm',
  'Contul tău nu este asociat acum cu un cămin. Urmează formularul din această secțiune pentru a te alătura unuia.':
    'Your account is not currently linked to a dorm. Follow the form in this section to join one.',
  'Alege un cămin': 'Choose a dorm',
  'Căminul anterior nu mai este disponibil. Folosește această secțiune pentru a te asocia cu alt cămin.':
    'Your previous dorm is no longer available. Use this section to join another dorm.',
  'Securitatea contului': 'Account security',
  'Schimbă parola aici. Alege una greu de ghicit și nu o împărtăși cu nimeni.':
    'Change your password here. Choose one that is hard to guess and do not share it.',
  'Datele contului': 'Account data',
  'Aici poți exporta sau solicita ștergerea datelor tale. Citește cu atenție confirmarea înainte de ștergere.':
    'You can export or request deletion of your data here. Read the confirmation carefully before deleting.',
  'Panoul administratorului': 'Admin panel',
  'De aici gestionezi programările, mentenanțele, utilizatorii și setările căminului. Pe telefon, folosește bara de navigare de jos.':
    'Manage bookings, maintenance, users, and dorm settings here. On a phone, use the bottom navigation bar.',
  'Situația căminului': 'Dorm overview',
  'Dashboard-ul rezumă câte mașini de spălat și uscătoare sunt disponibile, activitatea recentă și conturile care așteaptă aprobarea.':
    'The dashboard summarizes how many washers and dryers are available, recent activity, and accounts waiting for approval.',
  Programările: 'Bookings',
  'Caută și filtrează rezervările după status, apoi deschide o intrare pentru detalii și acțiunile permise.':
    'Search and filter bookings by status, then open an entry to review its details and available actions.',
  'Utilizatori și acces': 'Users and access',
  'Gestionează aprobările și rolurile conturilor din cămin. Acțiunile disponibile depind de rolul tău.':
    'Manage account approvals and roles in your dorm. Available actions depend on your role.',
  'Regulile spălătoriei': 'Laundry rules',
  'Configurează programul, limitele de rezervare și modul de folosire a uscătoarelor. Aceste setări determină ce văd locatarii.':
    'Configure opening hours, booking limits, and dryer usage. These settings determine what residents see.',
  'Gestionează datele folosite pentru comunicarea căminului.':
    'Manage the information used for communication with residents.',
  'Configurează camerele și locurile disponibile pentru locatari.':
    'Configure rooms and the spaces available to residents.',
  'Gestionează documentele și regulamentele vizibile pentru locatari.':
    'Manage documents and regulations visible to residents.',
  'Regulamentul spălătoriei': 'Laundry rules',
  'Documentele căminului se deschid din această listă. Dacă nu vezi documente, administratorul încă nu a încărcat regulamentele.':
    'Open your dorm documents from this list. If none are shown, the administrator has not uploaded any rules yet.',
  'Setările cookie': 'Cookie settings',
  'Cookie-urile necesare rămân active. Poți schimba oricând acordul pentru categoriile opționale disponibile; alegerea se păstrează în browser.':
    'Necessary cookies stay on. You can change your consent for available optional categories at any time; your choice is saved in this browser.',
  'Deschide termenii și condițiile': 'Open the terms and conditions',
  'Linkul din subsol deschide pagina cu regulile de utilizare și informațiile despre datele tale.':
    'The footer link opens the page with the rules of use and information about your data.',
  'Aici găsești regulile de utilizare, informațiile despre rezervări și date personale, precum și explicația cookie-urilor.':
    'Find the app rules, booking and personal-data information, and an explanation of cookies here.',
  'Monitorizează emailurile': 'Monitor outgoing email',
  'Vezi câți destinatari au primit emailuri azi, limita zilnică, istoricul pe 7 zile și eventualele erori de trimitere.':
    'Check how many recipients received email today, the daily limit, the 7-day history, and any delivery errors.',
  'Verifică numărul de destinatari, limita zilnică, evoluția pe 7 zile și emailurile eșuate. Un anunț către mulți studenți consumă câte un destinatar pentru fiecare.':
    'Check recipient counts, the daily limit, the 7-day history, and failed emails. An announcement to many students counts each recipient separately.',
  'Configurează mentenanța și emailurile': 'Set up maintenance and email notifications',
  'Alege datele, mașinile de spălat și uscătoarele, un singur interval orar continuu și un motiv de 6–500 de caractere. Programările suprapuse se anulează după confirmare; studenții afectați primesc email individual, iar bifa anunță și restul căminului.':
    'Choose the dates, washers and dryers, one continuous time range, and a 6–500 character reason. After confirmation, overlapping bookings are cancelled and affected residents receive individual emails; the checkbox also notifies the rest of the dorm.',
  'Anularea cere un motiv de cel puțin 6 caractere și păstrează programarea în istoric. Ștergerea elimină complet înregistrarea și nu este același lucru cu anularea.':
    'Cancellation requires a reason of at least 6 characters and keeps the booking in history. Deletion permanently removes the record; it is not the same as cancellation.',
  'Anularea cere un motiv de cel puțin 6 caractere și păstrează programarea în istoric. Ștergerea elimină complet înregistrarea.':
    'Cancellation requires a reason of at least 6 characters and keeps the booking in history. Deletion permanently removes the record.',
  'Activează un utilizator': 'Activate a user',
  'Conturile noi apar în coloana „În așteptare”. Verifică utilizatorul și apasă „Activează” pe card ca să îi permiți accesul la funcțiile căminului.':
    'New accounts appear in the Pending column. Review the user and select Activate on their card to grant access to dorm features.',
  'Acordă rolul de administrator': 'Grant the administrator role',
  'Pentru un locatar deja activ, folosește „Fă admin” pe card. Acțiunea schimbă rolul contului; nu o confunda cu activarea contului.':
    'For an active resident, select Make admin on their card. This changes their role; it does not activate their account.',
  'Mută un utilizator în alt cămin': 'Move a user to another dorm',
  'Alege căminul și camera din fereastra „Mută”. Într-un cămin nou, contul devine neaprobat și trebuie activat de un administrator de acolo; dacă era admin, își pierde rolul.':
    'Choose the dorm and room in the Move dialog. In a new dorm, the account becomes unapproved until an administrator there activates it; an existing admin also loses the admin role.',
  'Configurează adresa și parola emailului căminului, folosite pentru confirmări, anulări și anunțuri. După schimbări, salvează pagina; păstrează parola existentă lăsând câmpul gol.':
    'Set the dorm email address and password used for confirmations, cancellations, and announcements. Save the page after changes; leave the password field empty to keep the current password.',
  'Configurează adresa și parola emailului căminului, folosite pentru confirmări, anulări și anunțuri. Salvează pagina; lasă parola goală ca să păstrezi parola existentă.':
    'Set the dorm email address and password used for confirmations, cancellations, and announcements. Save the page; leave the password empty to keep the current password.',
  'În rezervările tale poți anula un interval viitor, nu îl poți șterge definitiv. Apasă „Anulează rezervarea” pe card și confirmă; intervalul va fi disponibil altcuiva.':
    'In My bookings, you can cancel a future slot, but you cannot permanently delete it. Select Cancel booking on its card and confirm; the slot will become available to someone else.',
  'Exemplu demonstrativ, nu se salvează': 'Demo example; nothing is saved',
  'Exemplu demonstrativ, nu se salvează': 'DEMO, nothing is saved',
  'Mașina M1': 'Washer M1',
  'Mâine, 10:00–10:30': 'Tomorrow, 10:00–10:30',
  'Mașina M1, utilizator demonstrativ': 'Washer M1, demo user',
  '10:00–10:30': '10:00–10:30',
  'Anularea cere un motiv și păstrează programarea în istoric; ștergerea elimină înregistrarea.':
    'Cancellation requires a reason and keeps the booking in history; deletion removes the record.',
  'Data start': 'Start date',
  'Data sfârșit': 'End date',
  'Mașini de spălat și uscătoare afectate': 'Affected washers and dryers',
  'Interval ales': 'Selected time range',
  Motiv: 'Reason',
  '12 decembrie': 'December 12',
  'M1, U1': 'M1, D1',
  'Revizie tehnică': 'Technical inspection',
  'Programările suprapuse se anulează cu email individual; bifa trimite un anunț și celorlalți studenți.':
    'Overlapping bookings are cancelled with individual emails; the checkbox also sends an announcement to other residents.',
  'Utilizator demonstrativ': 'Demo user',
  'Cămin actual': 'Current dorm',
  'Cămin nou': 'New dorm',
  'Cămin A, camera 12': 'Dorm A, room 12',
  'Cămin B, camera 304': 'Dorm B, room 304',
  'După mutarea în alt cămin, un admin de acolo trebuie să aprobe contul; rolul de admin se pierde.':
    'After moving to another dorm, an administrator there must approve the account; the admin role is removed.',
  'spalatorie@exemplu.ro': 'laundry@example.com',
  'Adresa și parola aplicației se configurează la Setări → Datele căminului.':
    'Configure the email address and app password under Settings → Dorm details.',
  'Deschide ghidurile interactive': 'Open interactive guides',
  'Ghiduri interactive': 'Interactive guides',
  'Alege un ghid pentru a-l porni sau relua.': 'Choose a guide to start or replay it.',
  'Nu am putut citi preferințele tutorialelor salvate.': 'Could not read saved tutorial preferences.',
  'Preferința nu a putut fi salvată pe acest dispozitiv.': 'Could not save this preference on this device.',
  'Tutorialul a fost salvat doar pe acest dispozitiv; sincronizarea cu contul a eșuat.':
    'The tutorial preference was saved on this device only; syncing it to your account failed.',
  'Disponibil din orarul unei mașini': 'Available from a machine schedule',
  Nedeschis: 'Not started',
  Finalizat: 'Completed',
  Omis: 'Skipped',
  Dezactivat: 'Disabled',
  'Închide tutorialul': 'Close tutorial',
  'Ghid indisponibil': 'Guide unavailable',
  'Elementele acestui ghid nu sunt disponibile pe ecranul curent. Îl poți relua din meniul de ghiduri.':
    'The elements in this guide are not available on the current screen. You can replay it from the guides menu.',
  'Tutorial terminat': 'Tutorial complete',
  'Ai parcurs toți pașii. Poți relua acest ghid oricând din meniul de ajutor.':
    'You have completed all steps. You can replay this guide from the help menu at any time.',
  Gata: 'Done',
  'Pasul {current} din {total}': 'Step {current} of {total}',
  'Se pregătește pasul următor...': 'Preparing the next step...',
  'Sari peste': 'Skip',
  'Nu mai afișa': 'Do not show again',
  'Nu s-a salvat.': 'Not saved.',
  'Ai o întrebare? Contactează-ne la': 'Have a question? Contact us at',
  'Nu ești autentificat sau sesiunea a expirat. Autentifică-te din nou.':
    'You are not signed in or your session has expired. Please sign in again.',
  'Sesiunea de securitate a expirat. Reîncarcă pagina și încearcă din nou.':
    'The security session has expired. Reload the page and try again.',
  'Adresa cerută nu există.': 'The requested address does not exist.',
  'Această acțiune nu este permisă la această adresă.': 'This action is not allowed at this address.',
  'Fișierul este prea mare.': 'The file is too large.',
  'Formatul datelor trimise nu este acceptat.': 'The format of the submitted data is not accepted.',
  'A apărut o eroare neașteptată. Încearcă din nou.': 'An unexpected error occurred. Please try again.',
  'Toți locatarii din acest cămin ({count}) vor deveni neaprobați și nu vor mai putea face rezervări până nu sunt aprobați din nou. Adminii rămân aprobați.':
    'All residents of this dorm ({count}) will become unapproved and will not be able to book until they are approved again. Admins stay approved.',
  Utilizator: 'User',
  Admin: 'Admin',
  'Super admin': 'Super admin',
  'Super admin delegat': 'Delegated super admin',
  Durată: 'Duration',
  'Pași de 30 de minute': '30-minute steps',
  Telefon: 'Phone',
  Start: 'Start',
  'Nu te-ai mutat.': 'You were not moved.',
  Finalizează: 'Finish',
  'Comută între mașinile și uscătoarele active, mentenanțe și cele oprite. Mentenanța blochează rezervările la mașinile de spălat și uscătoarele alese, în intervalul ales.':
    'Switch between active washers and dryers, maintenance, and stopped ones. Maintenance blocks bookings on the chosen washers and dryers during the chosen period.',
  'Alege datele, mașinile de spălat și uscătoarele, un interval continuu și motivul (6–500 de caractere). Programările suprapuse se anulează după confirmare; studenții afectați primesc email individual, iar bifa anunță și restul căminului.':
    'Choose the dates, washers and dryers, one continuous time range, and a reason (6–500 characters). After confirmation, overlapping bookings are cancelled and affected residents receive individual emails; the checkbox also notifies the rest of the dorm.',
  'Spălătorie cămin: programări online la mașini de spălat | OSFIIR':
    'Dorm laundry: book washing machines online | OSFIIR',
  'Programezi online mașina de spălat sau uscătorul din căminul studențesc și vezi live ce intervale sunt libere. Aplicație făcută de OSFIIR pentru studenți.':
    'Book the washer or dryer in your student dorm online and see live which slots are free. An app made by OSFIIR for students.',
  'Creează cont de student': 'Create a student account',
  'Îți faci cont cu căminul și camera ta, apoi programezi mașina de spălat sau uscătorul direct din telefon.':
    'Create an account with your dorm and room, then book the washer or dryer right from your phone.',
  'Înregistrează spălătoria căminului': 'Register your dorm laundry room',
  'Administrezi un cămin studențesc? Adaugi mașinile de spălat, uscătoarele și programul, iar studenții își fac singuri programările online.':
    'Do you manage a student dorm? Add the washers, dryers and opening hours, and students book online by themselves.',
  'Regulile platformei Spălătorie OSFIIR: contul, programările la mașinile de spălat și uscătoare, datele personale și cookie-urile.':
    'The rules of the OSFIIR laundry platform: your account, washer and dryer bookings, personal data and cookies.',
  'Parolă uitată': 'Forgot password',
  'Orar și rezervare': 'Schedule and booking',
  'Rezervă o mașină de spălat sau un uscător': 'Book a washer or dryer',
  'Deschide meniul': 'Open menu',
};

export default en;
