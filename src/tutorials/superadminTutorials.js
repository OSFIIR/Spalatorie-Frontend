const fullSuperAdmin = ['SUPER_ADMIN'];
const popupManagers = ['SUPER_ADMIN', 'GIVEN_SUPER_ADMIN'];
const exact = (path) => (pathname) => pathname === path || pathname === `${path}/`;

export const SUPERADMIN_TUTORIALS = [
  {
    id: 'superadmin.welcome',
    version: 1,
    title: 'Panoul Superadmin',
    category: 'Introducere și navigare',
    roles: fullSuperAdmin,
    path: '/',
    matches: exact('/'),
    steps: [
      {
        target: '[data-tutorial="superadmin-navigation"]',
        title: 'Navigare în panou',
        description:
          'Folosește aceste secțiuni pentru cămine, pop-up-uri, administratori, curățare, stare și emailuri.',
      },
      {
        target: '[data-tutorial="superadmin-dorm-list"]',
        title: 'Căminele înregistrate',
        description:
          'Deschide un cămin pentru a-i administra spălătoria. Din card poți vedea starea și activa sau dezactiva căminul.',
      },
    ],
  },
  {
    id: 'superadmin.popups',
    version: 1,
    title: 'Gestionarea pop-up-urilor',
    category: 'Pop-up-uri',
    roles: popupManagers,
    path: '/popups',
    matches: (pathname) => pathname.startsWith('/popups'),
    steps: [
      {
        target: '[data-tutorial="superadmin-popup-editor"]',
        title: 'Creează un pop-up',
        description:
          'Alege un șablon sau introdu cod propriu, apoi completează titlul, perioada și frecvența. Un super admin acordat poate propune cod propriu.',
      },
      {
        target: '[data-tutorial="superadmin-popup-list"]',
        title: 'Pop-up-uri programate',
        description:
          'Verifică pop-up-urile existente. Super adminul le poate activa, opri sau șterge; un super admin acordat își poate gestiona propunerile.',
      },
    ],
  },
  {
    id: 'superadmin.admins',
    version: 1,
    title: 'Administratorii căminelor',
    category: 'Administrare',
    roles: fullSuperAdmin,
    path: '/admini',
    matches: exact('/admini'),
    steps: [
      {
        target: '[data-tutorial="superadmin-admin-search"]',
        title: 'Caută un administrator',
        description: 'Filtrează lista după nume, email sau cămin.',
      },
      {
        target: '[data-tutorial="superadmin-admin-workspace"]',
        title: 'Acordă acces Superadmin',
        description:
          'Comutatorul de pe fiecare rând acordă sau retrage dreptul de a propune pop-up-uri. Acest rol nu oferă acces la celelalte pagini ale panoului.',
      },
    ],
  },
  {
    id: 'superadmin.cleanup',
    version: 1,
    title: 'Curățarea programărilor vechi',
    category: 'Administrare',
    roles: fullSuperAdmin,
    path: '/cleanup',
    matches: exact('/cleanup'),
    steps: [
      {
        target: '[data-tutorial="superadmin-cleanup-form"]',
        title: 'Configurează curățarea automată',
        description:
          'Alege ziua și ora săptămânală. Curățarea elimină programările și mentenanțele dinaintea zilei curente; ziua de azi și viitorul rămân.',
      },
      {
        target: '[data-tutorial="superadmin-cleanup-form"]',
        title: 'Rulează curățarea manual',
        description:
          'Poți porni curățarea imediat din aceeași pagină. Verifică mesajul de confirmare înainte de a continua.',
      },
    ],
  },
  {
    id: 'superadmin.status',
    version: 1,
    title: 'Starea sistemului',
    category: 'Monitorizare',
    roles: fullSuperAdmin,
    path: '/stare',
    matches: exact('/stare'),
    steps: [
      {
        target: '[data-tutorial="superadmin-health-heading"]',
        title: 'Sănătatea backendului',
        description: 'Urmărește disponibilitatea serverului, baza de date, emailurile și starea curățării automate.',
      },
      {
        target: '[data-tutorial="superadmin-activity-heading"]',
        title: 'Activitate și statistici',
        description:
          'Consultă activitatea utilizatorilor și programările, inclusiv împărțirea pe cămine. Datele se actualizează periodic.',
      },
    ],
  },
  {
    id: 'superadmin.emailing',
    version: 1,
    title: 'Utilizatorii care primesc emailuri',
    category: 'Emailing',
    roles: fullSuperAdmin,
    path: '/emailing',
    matches: exact('/emailing'),
    steps: [
      {
        target: '[data-tutorial="superadmin-emailing-toolbar"]',
        title: 'Alege formatul listei',
        description: 'Comută între modurile de afișare și copiază adresele rezultate sau toate adresele.',
      },
      {
        target: '[data-tutorial="superadmin-emailing-search"]',
        title: 'Filtrează după utilizator',
        description: 'Caută după email, nume sau cămin. Sunt incluși doar utilizatorii care au acceptat emailurile.',
      },
    ],
  },
];
