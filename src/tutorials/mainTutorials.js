import { DRYER_STYLES } from '@/models/settingsModel';

const userRoles = ['USER', 'ADMIN', 'SUPER_ADMIN'];
const exact = (path) => (pathname) => pathname === path || pathname === `${path}/`;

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
