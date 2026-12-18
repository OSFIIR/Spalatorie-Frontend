import { DRYER_STYLES } from '@/models/settingsModel';

const userRoles = ['USER', 'ADMIN', 'SUPER_ADMIN'];
const adminRoles = ['ADMIN', 'SUPER_ADMIN'];
const exact = (path) => (pathname) => pathname === path || pathname === `${path}/`;
const profilePath = (section) => exact(`/profil/${section}`);

export const createMainWalkthrough = ({ machines, settings, permissions }) => {
  const steps = [];
  const addStep = (path, target, title, description, demo) => {
    steps.push({
      path,
      ...(Array.isArray(target) ? { targets: target } : { target }),
      title,
      description,
      shape: 'rounded',
      ...(demo ? { demo } : {}),
    });
  };
  const caminInactive = permissions.caminInactive || permissions.caminDeleted || permissions.noCamin;
  const startPath = permissions.caminDeleted || permissions.noCamin ? '/profil/camin' : caminInactive ? '/profil' : '/';

  if (!caminInactive) {
    addStep(
      '/',
      '[data-tutorial="primary-navigation"], [data-tutorial="mobile-navigation"]',
      'Navigarea aplicației',
      'De aici ajungi la mașinile de spălat, la uscătoare și la rezervările tale. Pe telefon, navigarea principală este în bara de jos.',
    );
    addStep(
      '/',
      '[data-tutorial="washer-machine-list"]',
      'Pagina principală',
      'Aici vezi mașinile de spălat și uscătoarele căminului, starea fiecăruia și acțiunile disponibile.',
    );

    const washer = machines.find((machine) => machine.type === 'washer');
    if (washer) {
      addStep(
        '/',
        `[data-tutorial-machine="${washer.id}"]`,
        'Alege o mașină de spălat',
        'Următorul pas deschide automat orarul acestei mașini. În listă poți compara starea mașinilor de spălat înainte să alegi.',
      );
      if (permissions.canBook) {
        addStep(
          `/masini/${washer.id}`,
          '[data-tutorial="schedule-day-navigation"]',
          'Alege ziua programării',
          'Schimbă ziua din săgeți. Câte zile în avans poți programa este stabilit de cămin.',
        );
        addStep(
          `/masini/${washer.id}`,
          '[data-tutorial="schedule-slot-table"]',
          'Alege un interval liber',
          'Atinge un interval liber, apoi confirmă din panoul care apare. Intervalele selectate trebuie să fie consecutive.',
        );
      }
    }

    addStep(
      '/',
      '[data-tutorial="dryer-machine-list"]',
      'Uscătoarele căminului',
      settings.dryerStyle === DRYER_STYLES.FIRST_COME
        ? 'Aici vezi uscătoarele. Căminul folosește sistemul primul venit, primul servit; nu se fac rezervări în avans.'
        : 'Aici vezi uscătoarele. În acest cămin, fiecare uscător are un orar și poate fi rezervat ca o mașină de spălat.',
    );

    const dryer = machines.find((machine) => machine.type === 'dryer');
    if (dryer) {
      if (settings.dryerStyle === DRYER_STYLES.FIRST_COME) {
        if (permissions.canBook) {
          addStep(
            '/',
            '[data-tutorial-dryer-action="true"]',
            'Pornește uscătorul',
            'Apasă „Pornește acum” când găsești uscătorul liber, apoi alege durata. Turul nu pornește uscătorul și nu creează o rezervare.',
          );
        }
      } else {
        addStep(
          '/',
          `[data-tutorial-machine="${dryer.id}"]`,
          'Alege un uscător',
          'Următorul pas deschide automat orarul uscătorului, unde poți selecta intervalele disponibile.',
        );
        if (permissions.canBook) {
          addStep(
            `/masini/${dryer.id}`,
            '[data-tutorial="schedule-day-navigation"]',
            'Orarul uscătorului',
            'Alege ziua în care ai nevoie de uscător. Regulile de programare sunt configurate de administratorul căminului.',
          );
          addStep(
            `/masini/${dryer.id}`,
            '[data-tutorial="schedule-slot-table"]',
            'Intervalele uscătorului',
            'Selectează intervalele libere și confirmă rezervarea. Limita zilnică este cea setată pentru uscătoare în căminul tău.',
          );
        }
      }
    }

    addStep(
      '/rezervari',
      '[data-tutorial="my-bookings-tabs"]',
      'Rezervările și statisticile',
      'Vezi programările tale și treci la statistici pentru a urmări cât folosești mașinile de spălat și uscătoarele.',
    );
    addStep(
      '/rezervari',
      ['[data-tutorial="my-booking-cancel"]', '[data-tutorial="my-bookings-tabs"]'],
      'Detaliile rezervărilor',
      'În rezervările tale poți anula un interval viitor, nu îl poți șterge definitiv. Apasă „Anulează rezervarea” pe card și confirmă; intervalul va fi disponibil altcuiva.',
      'booking-cancel',
    );
  }

  addStep(
    startPath,
    '[data-tutorial="regulations-links"]',
    'Regulamentul spălătoriei',
    'Documentele căminului se deschid din această listă. Dacă nu vezi documente, administratorul încă nu a încărcat regulamentele.',
  );
  addStep(
    startPath,
    '[data-tutorial="cookie-settings"]',
    'Setările cookie',
    'Cookie-urile necesare rămân active. Poți schimba oricând acordul pentru categoriile opționale disponibile; alegerea se păstrează în browser.',
  );
  addStep(
    startPath,
    '[data-tutorial="terms-link"]',
    'Deschide termenii și condițiile',
    'Linkul din subsol deschide pagina cu regulile de utilizare și informațiile despre datele tale.',
  );
  addStep(
    '/termeni',
    '[data-tutorial="terms-heading"]',
    'Termeni și condiții',
    'Aici găsești regulile de utilizare, informațiile despre rezervări și date personale, precum și explicația cookie-urilor.',
  );

  addStep(
    permissions.caminDeleted || permissions.noCamin ? '/profil/camin' : '/profil',
    '[data-tutorial="profile-section-navigation"]',
    'Profilul tău',
    'Navighează între secțiunile profilului. Pe telefon, filele apar deasupra informațiilor.',
  );
  if (permissions.noCamin) {
    addStep(
      '/profil/camin',
      '[data-tutorial="profile-section-camin"]',
      'Asociază un cămin',
      'Contul tău nu este asociat acum cu un cămin. Urmează formularul din această secțiune pentru a te alătura unuia.',
    );
  } else if (permissions.caminDeleted) {
    addStep(
      '/profil/camin',
      '[data-tutorial="profile-section-camin"]',
      'Alege un cămin',
      'Căminul anterior nu mai este disponibil. Folosește această secțiune pentru a te asocia cu alt cămin.',
    );
  } else {
    addStep(
      '/profil',
      '[data-tutorial="profile-section-personal"]',
      'Date personale',
      'Verifică datele de contact și preferințele pentru emailuri. Salvează orice modificare înainte să continui.',
    );
    addStep(
      '/profil/parola',
      '[data-tutorial="profile-section-password"]',
      'Securitatea contului',
      'Schimbă parola aici. Alege una greu de ghicit și nu o împărtăși cu nimeni.',
    );
    addStep(
      '/profil/camin',
      '[data-tutorial="profile-section-camin"]',
      'Datele căminului',
      'Verifică informațiile căminului asociat contului și urmează pașii indicați dacă ai nevoie să te muți.',
    );
    addStep(
      '/profil/date',
      '[data-tutorial="profile-section-data"]',
      'Datele contului',
      'Aici poți exporta sau solicita ștergerea datelor tale. Citește cu atenție confirmarea înainte de ștergere.',
    );
  }

  if (permissions.canAdminister) {
    addStep(
      '/admin',
      '[data-tutorial="admin-navigation"]',
      'Panoul administratorului',
      'De aici gestionezi programările, mentenanțele, utilizatorii și setările căminului. Pe telefon, folosește bara de navigare de jos.',
    );
    addStep(
      '/admin',
      '[data-tutorial="admin-dashboard-summary"]',
      'Situația căminului',
      'Dashboard-ul rezumă câte mașini de spălat și uscătoare sunt disponibile, activitatea recentă și conturile care așteaptă aprobarea.',
    );
    addStep(
      '/admin',
      '[data-tutorial="admin-email-usage"]',
      'Monitorizează emailurile',
      'Vezi câți destinatari au primit emailuri azi, limita zilnică, istoricul pe 7 zile și eventualele erori de trimitere.',
    );
    addStep(
      '/admin',
      '[data-tutorial="admin-dashboard-bookings"]',
      'Programări pe status',
      'Consultă programările viitoare, în desfășurare și finalizate. Pe telefon poți comuta între coloane.',
    );
    addStep(
      '/admin/programari',
      '[data-tutorial="admin-booking-filters"]',
      'Programările',
      'Caută și filtrează rezervările după status, apoi deschide o intrare pentru detalii și acțiunile permise.',
    );
    addStep(
      '/admin/programari',
      ['[data-tutorial="admin-booking-actions"]', '[data-tutorial="admin-booking-filters"]'],
      'Gestionează rezervările',
      'Anulează când vrei să păstrezi istoricul: introdu un motiv de cel puțin 6 caractere. Ștergerea elimină complet înregistrarea și nu este același lucru cu anularea.',
      'admin-booking-actions',
    );
    if (permissions.maintenance !== false) {
      addStep(
        '/admin/masini',
        '[data-tutorial="admin-machine-tabs"]',
        'Mentenanțe',
        'Comută între mașinile și uscătoarele active, mentenanțe și cele oprite. Mentenanța blochează rezervările la mașinile de spălat și uscătoarele alese, în intervalul ales.',
      );
      addStep(
        '/admin/masini',
        ['[data-tutorial="admin-maintenance-action"]', '[data-tutorial="admin-maintenance-tab"]'],
        'Configurează mentenanța și emailurile',
        'Alege datele, mașinile de spălat și uscătoarele, un interval continuu și motivul (6–500 de caractere). Programările suprapuse se anulează după confirmare; studenții afectați primesc email individual, iar bifa anunță și restul căminului.',
        'maintenance',
      );
    }
    addStep(
      '/admin/utilizatori',
      [
        '[data-tutorial="admin-user-activate-action"]',
        '[data-tutorial="admin-user-activation"]',
        '[data-tutorial="admin-users-workspace"]',
      ],
      'Activează un utilizator',
      'Conturile noi apar în coloana „În așteptare”. Verifică utilizatorul și apasă „Activează” pe card ca să îi permiți accesul la funcțiile căminului.',
      'user-activation',
    );
    addStep(
      '/admin/utilizatori',
      [
        '[data-tutorial="admin-user-role-action"]',
        '[data-tutorial~="admin-user-role"]',
        '[data-tutorial="admin-users-workspace"]',
      ],
      'Acordă rolul de administrator',
      'Pentru un locatar deja activ, folosește „Fă admin” pe card. Acțiunea schimbă rolul contului; nu o confunda cu activarea contului.',
      'user-admin',
    );
    addStep(
      '/admin/utilizatori',
      [
        '[data-tutorial="admin-user-move-action"]',
        '[data-tutorial~="admin-user-move"]',
        '[data-tutorial="admin-users-workspace"]',
      ],
      'Mută un utilizator în alt cămin',
      'Alege căminul și camera din fereastra „Mută”. Într-un cămin nou, contul devine neaprobat și trebuie activat de un administrator de acolo; dacă era admin, își pierde rolul.',
      'user-move',
    );
    addStep(
      '/admin/setari',
      '[data-tutorial="admin-settings-content"]',
      'Regulile spălătoriei',
      'Configurează programul, limitele de rezervare și modul de folosire a uscătoarelor. Aceste setări determină ce văd locatarii.',
    );
    addStep(
      '/admin/setari/camin',
      '[data-tutorial="admin-email-settings"]',
      'Datele căminului',
      'Aici configurezi adresa și parola emailului căminului, folosite pentru confirmări, anulări și anunțuri. După schimbări, salvează pagina; păstrează parola existentă lăsând câmpul gol.',
      'email-settings',
    );
    addStep(
      '/admin/setari/camere',
      '[data-tutorial="admin-settings-rooms"]',
      'Camerele',
      'Configurează camerele și locurile disponibile pentru locatari.',
    );
    addStep(
      '/admin/setari/regulamente',
      '[data-tutorial="admin-settings-regulations"]',
      'Regulamente',
      'Gestionează documentele și regulamentele vizibile pentru locatari.',
    );
  }

  return {
    id: 'main.walkthrough',
    version: 2,
    title: 'Turul complet al aplicației',
    category: 'Tur ghidat',
    roles: userRoles,
    permission: permissions.canAdminister ? 'canAdminister' : undefined,
    path: startPath,
    startPath,
    autoStart: true,
    marksSeenTutorial: true,
    matches: exact(startPath),
    autoStartMatches: (pathname) =>
      pathname === startPath ||
      (caminInactive && (pathname === '/' || pathname === '/profil')) ||
      (permissions.canAdminister && pathname.startsWith('/admin')),
    steps,
  };
};

export const MAIN_TUTORIALS = [
  {
    id: 'main.welcome',
    version: 1,
    title: 'Bun venit în aplicație',
    category: 'Introducere și navigare',
    roles: userRoles,
    usesSeenTutorial: true,
    path: '/',
    matches: exact('/'),
    steps: [
      {
        targets: ['[data-tutorial="primary-navigation"]', '[data-tutorial="mobile-navigation"]'],
        title: 'Navigarea principală',
        description:
          'Aici schimbi între lista cu mașini de spălat și uscătoare și rezervările tale. Pe telefon, aceleași destinații sunt în bara de jos.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="washer-machine-list"]',
        title: 'Alege o mașină de spălat',
        description:
          'Selectează un card pentru a vedea orarul și intervalele libere. Mașinile de spălat oprite sau în mentenanță sunt marcate în listă.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="dryer-machine-list"]',
        title: 'Uscătoarele',
        description:
          'În funcție de setările căminului, un uscător se rezervă din orar sau se pornește direct, în sistemul „primul venit, primul servit”.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'main.schedule',
    version: 1,
    title: 'Orar și programare',
    category: 'Funcții pentru locatari',
    roles: userRoles,
    permission: 'canBook',
    path: '/',
    requiresCurrentRoute: true,
    matches: (pathname) => /^\/masini\/[^/]+\/?$/.test(pathname),
    steps: [
      {
        target: '[data-tutorial="schedule-day-navigation"]',
        title: 'Alege ziua',
        description:
          'Folosește săgețile pentru a schimba ziua. Limita de programare în avans este stabilită de administratorul căminului.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="schedule-slot-table"]',
        title: 'Selectează intervalele libere',
        description:
          'Atinge un interval liber; pentru o programare mai lungă, selectează intervale consecutive. Verifică rezumatul care apare și confirmă rezervarea din panoul de jos.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'main.bookings',
    version: 2,
    title: 'Rezervările mele',
    category: 'Funcții pentru locatari',
    roles: userRoles,
    path: '/rezervari',
    matches: (pathname) => pathname.startsWith('/rezervari'),
    steps: [
      {
        target: '[data-tutorial="my-bookings-tabs"]',
        title: 'Programări și statistici',
        description:
          'Schimbă între rezervările tale și statisticile de utilizare. Statistica se completează după ce folosești mașinile de spălat și uscătoarele.',
        shape: 'rounded',
      },
      {
        targets: ['[data-tutorial="my-booking-cancel"]', '[data-tutorial="my-bookings-tabs"]'],
        title: 'Urmărește rezervările',
        description:
          'În rezervările tale poți anula un interval viitor, nu îl poți șterge definitiv. Apasă „Anulează rezervarea” pe card și confirmă; intervalul va fi disponibil altcuiva.',
        shape: 'rounded',
        demo: 'booking-cancel',
      },
    ],
  },
  {
    id: 'main.profile-personal',
    version: 1,
    title: 'Profil: date personale',
    category: 'Profil și cont',
    roles: userRoles,
    path: '/profil',
    matches: exact('/profil'),
    isAvailable: (_user, permissions) => !permissions.caminDeleted,
    steps: [
      {
        target: '[data-tutorial="profile-section-navigation"]',
        title: 'Secțiunile profilului',
        description:
          'Alege Date personale, Parola, Căminul sau Datele tale. Pe telefon folosește filele de deasupra formularului.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="profile-section-personal"]',
        title: 'Date personale și emailuri',
        description:
          'Actualizează datele de contact și preferința pentru emailuri. Modificările sunt trimise către server când apeși Salvare.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'main.profile-password',
    version: 1,
    title: 'Profil: schimbarea parolei',
    category: 'Profil și cont',
    roles: userRoles,
    path: '/profil/parola',
    matches: profilePath('parola'),
    steps: [
      {
        target: '[data-tutorial="profile-section-navigation"]',
        title: 'Navighează în profil',
        description: 'Filele profilului rămân disponibile sus; pe ecrane mari le găsești și în meniul din stânga.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="profile-section-password"]',
        title: 'Schimbă parola',
        description:
          'Completează parola actuală și parola nouă, apoi salvează. Nu trimite parola nimănui și folosește una greu de ghicit.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'main.profile-dorm',
    version: 1,
    title: 'Profil: căminul',
    category: 'Profil și cont',
    roles: userRoles,
    path: '/profil/camin',
    matches: (pathname) => pathname === '/profil/camin' || pathname === '/profil/camin/' || pathname === '/profil',
    isAvailable: (_user, permissions) =>
      permissions.caminDeleted || permissions.pathname === '/profil/camin' || permissions.pathname === '/profil/camin/',
    steps: [
      {
        target: '[data-tutorial="profile-section-navigation"]',
        title: 'Secțiunile profilului',
        description: 'Poți reveni oricând la celelalte pagini ale profilului din aceste file.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="profile-section-camin"]',
        title: 'Datele căminului',
        description:
          'Verifică informațiile căminului asociat contului. Dacă ai nevoie să te muți, folosește formularul de aici și urmează pașii indicați.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'main.profile-data',
    version: 1,
    title: 'Profil: datele tale',
    category: 'Profil și cont',
    roles: userRoles,
    path: '/profil/date',
    matches: profilePath('date'),
    steps: [
      {
        target: '[data-tutorial="profile-section-navigation"]',
        title: 'Secțiunile profilului',
        description: 'Alege această filă pentru exportul sau ștergerea datelor contului.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="profile-section-data"]',
        title: 'Exportă sau șterge datele',
        description:
          'Poți descărca datele asociate contului sau poți cere ștergerea lor. Citește confirmarea cu atenție înainte de o ștergere.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'admin.dashboard',
    version: 2,
    title: 'Admin: panoul de control',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin',
    matches: exact('/admin'),
    steps: [
      {
        target: '[data-tutorial="admin-navigation"]',
        title: 'Navigare în administrare',
        description:
          'Deschide programările, mentenanțele, utilizatorii sau setările căminului. Pe telefon, navigarea este în bara fixată jos.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-dashboard-summary"]',
        title: 'Situația spălătoriei',
        description:
          'Dashboard-ul rezumă programările recente, câte mașini de spălat și uscătoare sunt disponibile și conturile care așteaptă aprobarea.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-email-usage"]',
        title: 'Monitorizează emailurile',
        description:
          'Verifică numărul de destinatari, limita zilnică, evoluția pe 7 zile și emailurile eșuate. Un anunț către mulți studenți consumă câte un destinatar pentru fiecare.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-dashboard-bookings"]',
        title: 'Programări pe status',
        description:
          'Consultă programările viitoare, în desfășurare și finalizate. Pe telefon poți comuta între coloane.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'admin.bookings',
    version: 2,
    title: 'Admin: programări',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/programari',
    matches: (pathname) => pathname.startsWith('/admin/programari'),
    steps: [
      {
        target: '[data-tutorial="admin-booking-filters"]',
        title: 'Caută și filtrează',
        description: 'Caută după informațiile vizibile în programări și selectează un status pentru a restrânge lista.',
        shape: 'rounded',
      },
      {
        targets: ['[data-tutorial="admin-booking-actions"]', '[data-tutorial="admin-booking-filters"]'],
        title: 'Gestionează rezervările',
        description:
          'Anularea cere un motiv de cel puțin 6 caractere și păstrează programarea în istoric. Ștergerea elimină complet înregistrarea.',
        shape: 'rounded',
        demo: 'admin-booking-actions',
      },
    ],
  },
  {
    id: 'admin.machines',
    version: 2,
    title: 'Admin: mentenanțe',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/masini',
    matches: (pathname) => pathname.startsWith('/admin/masini'),
    steps: [
      {
        target: '[data-tutorial="admin-machine-tabs"]',
        title: 'Starea mașinilor de spălat și a uscătoarelor',
        description:
          'Comută între mașinile și uscătoarele active, mentenanțe și cele oprite. Pe ecrane mici, filele schimbă coloana afișată.',
        shape: 'rounded',
      },
      {
        targets: ['[data-tutorial="admin-maintenance-action"]', '[data-tutorial="admin-maintenance-tab"]'],
        title: 'Configurează mentenanța și emailurile',
        description:
          'Alege datele, mașinile de spălat și uscătoarele, un singur interval orar continuu și un motiv de 6–500 de caractere. Programările suprapuse se anulează după confirmare; studenții afectați primesc email individual, iar bifa anunță și restul căminului.',
        shape: 'rounded',
        demo: 'maintenance',
      },
    ],
  },
  {
    id: 'admin.users',
    version: 2,
    title: 'Admin: utilizatori și acces',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/utilizatori',
    matches: (pathname) => pathname.startsWith('/admin/utilizatori'),
    steps: [
      {
        target: '[data-tutorial="admin-users-workspace"]',
        title: 'Găsește un cont',
        description:
          'Caută un utilizator și folosește filele pentru conturile în așteptare, locatari și administratori. Dacă lista completă nu este activată, poți gestiona un cont după email.',
        shape: 'rounded',
      },
      {
        targets: [
          '[data-tutorial="admin-user-activate-action"]',
          '[data-tutorial="admin-user-activation"]',
          '[data-tutorial="admin-users-workspace"]',
        ],
        title: 'Activează un utilizator',
        description:
          'Conturile noi apar în coloana „În așteptare”. Verifică utilizatorul și apasă „Activează” pe card ca să îi permiți accesul la funcțiile căminului.',
        shape: 'rounded',
        demo: 'user-activation',
      },
      {
        targets: [
          '[data-tutorial="admin-user-role-action"]',
          '[data-tutorial~="admin-user-role"]',
          '[data-tutorial="admin-users-workspace"]',
        ],
        title: 'Acordă rolul de administrator',
        description:
          'Pentru un locatar deja activ, folosește „Fă admin” pe card. Acțiunea schimbă rolul contului; nu o confunda cu activarea contului.',
        shape: 'rounded',
        demo: 'user-admin',
      },
      {
        targets: [
          '[data-tutorial="admin-user-move-action"]',
          '[data-tutorial~="admin-user-move"]',
          '[data-tutorial="admin-users-workspace"]',
        ],
        title: 'Mută un utilizator în alt cămin',
        description:
          'Alege căminul și camera din fereastra „Mută”. Într-un cămin nou, contul devine neaprobat și trebuie activat de un administrator de acolo; dacă era admin, își pierde rolul.',
        shape: 'rounded',
        demo: 'user-move',
      },
    ],
  },
  {
    id: 'admin.settings-config',
    version: 1,
    title: 'Admin: configurarea spălătoriei',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/setari',
    matches: exact('/admin/setari'),
    steps: [
      {
        target: '[data-tutorial="admin-settings-tabs"]',
        title: 'Pagini de setări',
        description:
          'Titlul arată pagina deschisă. Schimbă între configurare, cămin, camere și regulamente din fila de sub antet pe telefon sau din meniul din stânga.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-settings-content"]',
        title: 'Salvează configurarea',
        description:
          'Modificările sunt organizate în secțiuni. Verifică valorile și folosește butonul de salvare din pagina curentă înainte să navighezi mai departe.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'admin.settings-dorm',
    version: 2,
    title: 'Admin: datele căminului',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/setari/camin',
    matches: exact('/admin/setari/camin'),
    steps: [
      {
        target: '[data-tutorial="admin-settings-tabs"]',
        title: 'Navighează prin setări',
        description: 'Alege Configurare, Camere sau Regulamente fără să părăsești panoul de administrare.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-email-settings"]',
        title: 'Datele căminului',
        description:
          'Configurează adresa și parola emailului căminului, folosite pentru confirmări, anulări și anunțuri. Salvează pagina; lasă parola goală ca să păstrezi parola existentă.',
        shape: 'rounded',
        demo: 'email-settings',
      },
    ],
  },
  {
    id: 'admin.settings-rooms',
    version: 1,
    title: 'Admin: camere',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/setari/camere',
    matches: exact('/admin/setari/camere'),
    steps: [
      {
        target: '[data-tutorial="admin-settings-tabs"]',
        title: 'Navighează prin setări',
        description: 'Filele te duc la configurarea spălătoriei, datele căminului și regulamente.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-settings-rooms"]',
        title: 'Configurează camerele',
        description:
          'Gestionează camerele și locurile disponibile pentru rezervări. Verifică lista și salvează înainte să schimbi pagina.',
        shape: 'rounded',
      },
    ],
  },
  {
    id: 'admin.settings-documents',
    version: 1,
    title: 'Admin: regulamente',
    category: 'Administrare',
    roles: adminRoles,
    permission: 'canAdminister',
    path: '/admin/setari/regulamente',
    matches: exact('/admin/setari/regulamente'),
    steps: [
      {
        target: '[data-tutorial="admin-settings-tabs"]',
        title: 'Navighează prin setări',
        description: 'Alege pagina Regulamente pentru a gestiona documentele vizibile locatarilor.',
        shape: 'rounded',
      },
      {
        target: '[data-tutorial="admin-settings-regulations"]',
        title: 'Documente pentru locatari',
        description:
          'Încarcă sau actualizează regulamentele căminului. Verifică documentele atașate înainte să salvezi.',
        shape: 'rounded',
      },
    ],
  },
];
