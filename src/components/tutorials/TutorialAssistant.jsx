import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiBookOpen, FiCheck, FiChevronLeft, FiChevronRight, FiHelpCircle, FiPlay, FiX } from 'react-icons/fi';
import { t } from '@/i18n/i18n';
import './TutorialAssistant.scss';

const STORAGE_PREFIX = 'spalatorie.tutorials';
const PREFERENCE_VERSION = 1;
const TARGET_WAIT_MS = 10000;
const TUTORIAL_STATUS_LABELS = {
  new: 'Nedeschis',
  completed: 'Finalizat',
  skipped: 'Omis',
  disabled: 'Dezactivat',
};

const isVisible = (element) =>
  element instanceof HTMLElement &&
  element.getClientRects().length > 0 &&
  window.getComputedStyle(element).visibility !== 'hidden';

const findTarget = (step) => {
  const selectors = step.targets ?? [step.target];
  return selectors.flatMap((selector) => Array.from(document.querySelectorAll(selector))).find(isVisible) ?? null;
};

const placeTooltip = (targetRect, tooltipRect, width, height) => {
  const margin = 12;
  const gap = 16;
  const centerX = targetRect.left + targetRect.width / 2;
  const centerY = targetRect.top + targetRect.height / 2;
  const candidates = [
    { top: targetRect.bottom + gap, left: centerX - tooltipRect.width / 2 },
    { top: targetRect.top - tooltipRect.height - gap, left: centerX - tooltipRect.width / 2 },
    { top: centerY - tooltipRect.height / 2, left: targetRect.right + gap },
    { top: centerY - tooltipRect.height / 2, left: targetRect.left - tooltipRect.width - gap },
  ];

  const fits = candidates.find(
    ({ top, left }) =>
      top >= margin &&
      left >= margin &&
      top + tooltipRect.height <= height - margin &&
      left + tooltipRect.width <= width - margin,
  );
  const maxTop = Math.max(margin, height - tooltipRect.height - margin);
  const maxLeft = Math.max(margin, width - tooltipRect.width - margin);
  const position =
    fits ??
    candidates
      .map((candidate) => {
        const top = Math.min(Math.max(margin, candidate.top), maxTop);
        const left = Math.min(Math.max(margin, candidate.left), maxLeft);
        const overlapWidth = Math.max(
          0,
          Math.min(left + tooltipRect.width, targetRect.right) - Math.max(left, targetRect.left),
        );
        const overlapHeight = Math.max(
          0,
          Math.min(top + tooltipRect.height, targetRect.bottom) - Math.max(top, targetRect.top),
        );
        const overlap = overlapWidth * overlapHeight;
        const displacement = Math.abs(top - candidate.top) + Math.abs(left - candidate.left);
        return { top, left, score: overlap * 2 + displacement };
      })
      .sort((a, b) => a.score - b.score)[0];
  return {
    top: position.top,
    left: position.left,
  };
};

const DemoFrame = ({ children }) => (
  <div className="tutorial-assistant__demo" role="group" aria-label={t('Exemplu demonstrativ, nu se salvează')}>
    <p className="tutorial-assistant__demo-label">{t('Exemplu demonstrativ, nu se salvează')}</p>
    {children}
  </div>
);

const DemoField = ({ label, value }) => (
  <div className="tutorial-assistant__demo-field">
    <span>{t(label)}</span>
    <strong>{t(value)}</strong>
  </div>
);

function TutorialDemo({ type }) {
  if (type === 'booking-cancel') {
    return (
      <DemoFrame>
        <div className="tutorial-assistant__demo-booking">
          <div className="tutorial-assistant__demo-row">
            <strong>{t('Mașina M1')}</strong>
            <span className="tutorial-assistant__demo-status">{t('Viitoare')}</span>
          </div>
          <span>{t('Mâine, 10:00–10:30')}</span>
          <span className="tutorial-assistant__demo-button tutorial-assistant__demo-button--danger">
            {t('Anulează rezervarea')}
          </span>
        </div>
      </DemoFrame>
    );
  }

  if (type === 'admin-booking-actions') {
    return (
      <DemoFrame>
        <div className="tutorial-assistant__demo-booking">
          <div className="tutorial-assistant__demo-row">
            <strong>{t('Mașina M1, utilizator demonstrativ')}</strong>
            <span>{t('10:00–10:30')}</span>
          </div>
          <div className="tutorial-assistant__demo-actions">
            <span className="tutorial-assistant__demo-button">{t('Anulează')}</span>
            <span className="tutorial-assistant__demo-button tutorial-assistant__demo-button--danger">
              {t('Șterge')}
            </span>
          </div>
          <p>{t('Anularea cere un motiv și păstrează programarea în istoric; ștergerea elimină înregistrarea.')}</p>
        </div>
      </DemoFrame>
    );
  }

  if (type === 'maintenance') {
    return (
      <DemoFrame>
        <div className="tutorial-assistant__demo-fields">
          <DemoField label="Data start" value="12 decembrie" />
          <DemoField label="Data sfârșit" value="12 decembrie" />
          <DemoField label="Mașini de spălat și uscătoare afectate" value="M1, U1" />
          <DemoField label="Interval ales" value="10:00–12:00" />
          <DemoField label="Motiv" value="Revizie tehnică" />
        </div>
        <p className="tutorial-assistant__demo-note">
          {t('Programările suprapuse se anulează cu email individual; bifa trimite un anunț și celorlalți studenți.')}
        </p>
      </DemoFrame>
    );
  }

  if (type === 'user-activation' || type === 'user-admin' || type === 'user-move') {
    return (
      <DemoFrame>
        <div className="tutorial-assistant__demo-booking">
          <div className="tutorial-assistant__demo-row">
            <strong>{t('Utilizator demonstrativ')}</strong>
            <span className="tutorial-assistant__demo-status">
              {type === 'user-activation' ? t('Așteaptă activarea') : t('Locatar aprobat')}
            </span>
          </div>
          {type === 'user-activation' && <span className="tutorial-assistant__demo-button">{t('Activează')}</span>}
          {type === 'user-admin' && <span className="tutorial-assistant__demo-button">{t('Fă admin')}</span>}
          {type === 'user-move' && (
            <>
              <div className="tutorial-assistant__demo-fields">
                <DemoField label="Cămin actual" value="Cămin A, camera 12" />
                <DemoField label="Cămin nou" value="Cămin B, camera 304" />
              </div>
              <p className="tutorial-assistant__demo-note">
                {t('După mutarea în alt cămin, un admin de acolo trebuie să aprobe contul; rolul de admin se pierde.')}
              </p>
            </>
          )}
        </div>
      </DemoFrame>
    );
  }

  if (type === 'email-settings') {
    return (
      <DemoFrame>
        <div className="tutorial-assistant__demo-fields">
          <DemoField label="Emailul căminului" value="spalatorie@exemplu.ro" />
          <DemoField label="Parola emailului căminului" value="••••••••" />
        </div>
        <p className="tutorial-assistant__demo-note">
          {t('Adresa și parola aplicației se configurează la Setări → Datele căminului.')}
        </p>
      </DemoFrame>
    );
  }

  return null;
}

const normalizePreferences = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { tutorials: {} };
  const tutorials =
    value.tutorials && typeof value.tutorials === 'object' && !Array.isArray(value.tutorials) ? value.tutorials : {};
  return { ...value, tutorials };
};

const readStoredPreferences = (key) => {
  if (!key) return { key: null, value: { tutorials: {} }, ready: false, error: '' };
  try {
    const saved = window.localStorage.getItem(key);
    return {
      key,
      value: saved ? normalizePreferences(JSON.parse(saved)) : { tutorials: {} },
      ready: true,
      error: '',
    };
  } catch {
    return {
      key,
      value: { tutorials: {} },
      ready: true,
      error: t('Nu am putut citi preferințele tutorialelor salvate.'),
    };
  }
};

/**
 * @param {object} props
 * @param {string} props.appId Namespaces preferences for this application.
 * @param {object | null} props.user Authenticated user.
 * @param {Array<object>} props.catalog Role-filtered tutorial definitions.
 * @param {Record<string, boolean>} [props.permissions] Verified permissions for the active application.
 * @param {() => Promise<object>} [props.markSeenTutorial] Persist the per-user onboarding flag.
 */
export default function TutorialAssistant({
  appId,
  user,
  catalog,
  permissions = {},
  markSeenTutorial,
  tourReady = true,
}) {
  const { pathname, key: locationKey } = useLocation();
  const navigate = useNavigate();
  const userKey = user?.id ?? user?.email ?? null;
  const storageKey = userKey ? `${STORAGE_PREFIX}:${appId}:${userKey}` : null;
  const launcherDismissedKey = storageKey ? `${storageKey}:launcher-dismissed` : null;
  const [storage, setStorage] = useState(() => readStoredPreferences(storageKey));
  const [launcherDismissed, setLauncherDismissed] = useState(() => {
    try {
      return launcherDismissedKey ? window.localStorage.getItem(launcherDismissedKey) === '1' : false;
    } catch {
      return false;
    }
  });
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [pendingId, setPendingId] = useState(null);
  const [stepState, setStepState] = useState({ key: null, index: 0 });
  const [targetResult, setTargetResult] = useState({ key: null, element: null });
  const [targetIssue, setTargetIssue] = useState({ key: null, error: false });
  const [skippedSteps, setSkippedSteps] = useState([]);
  const [autoSuppressed, setAutoSuppressed] = useState([]);
  const [completed, setCompleted] = useState(false);
  const [spotlightState, setSpotlightState] = useState({ key: null, value: null });
  const [tooltipPosition, setTooltipPosition] = useState({ key: null, top: 16, left: 16 });
  const tooltipRef = useRef(null);
  const nextButtonRef = useRef(null);
  const launcherRef = useRef(null);
  const idPrefix = `tutorial-${appId}-${useId().replace(/:/g, '')}`;

  const roles = useMemo(() => {
    const values = Array.isArray(user?.roles) ? [...user.roles] : [];
    if (user?.role) values.push(user.role);
    return new Set(values);
  }, [user]);

  const availableTours = useMemo(
    () =>
      catalog.filter(
        (tour) =>
          (!tour.roles || tour.roles.some((role) => roles.has(role))) &&
          (!tour.permission || permissions[tour.permission] === true) &&
          (!tour.isAvailable || tour.isAvailable(user, permissions)),
      ),
    [catalog, roles, permissions, user],
  );

  const activeTour = activeSession ? (availableTours.find((tour) => tour.id === activeSession.id) ?? null) : null;
  const pendingTour = availableTours.find((tour) => tour.id === pendingId) ?? null;
  const pendingTourMatches = pendingTour?.matches(pathname) === true;
  const preferencesReady = storage.key === storageKey && storage.ready;
  const stored = storage;
  const storageError = storage.error;
  const preferences = useMemo(
    () => (preferencesReady ? stored.value : { tutorials: {} }),
    [preferencesReady, stored.value],
  );
  // Sursa de adevăr e baza de date (`user.seenTutorial`, vine de la `/auth/me`). Doar dacă serverul nu trimite
  // câmpul, ne uităm la ce s-a salvat local în browser.
  const accountTracksTutorial = typeof user?.seenTutorial === 'boolean';
  const seenTutorial = accountTracksTutorial ? user.seenTutorial : preferences.seenTutorial === true;
  const autoTour = tourReady
    ? availableTours.find((tour) => {
        const matches = tour.autoStartMatches ? tour.autoStartMatches(pathname) : tour.matches(pathname);
        if (!tour.autoStart || !matches || autoSuppressed.includes(tour.id) || !preferencesReady) return false;
        const saved = preferences.tutorials[tour.id];
        const linkedToAccount = tour.usesSeenTutorial || tour.marksSeenTutorial;
        // Turul de la început pornește singur cât timp în baza de date scrie că userul nu l-a văzut
        // (`seenTotorial = false`), indiferent ce s-a salvat local pe acest dispozitiv.
        let state = null;
        if (linkedToAccount && accountTracksTutorial) state = seenTutorial ? 'completed' : null;
        else if (saved?.version === (tour.version ?? PREFERENCE_VERSION)) state = saved.status;
        else if (tour.usesSeenTutorial && seenTutorial) state = 'completed';
        return state !== 'completed' && state !== 'disabled';
      })
    : null;
  const currentTour = activeTour ?? (pendingTourMatches ? pendingTour : pendingId ? null : (autoTour ?? null));
  const stepKey = currentTour?.id ?? null;
  const stepIndex = stepState.key === stepKey ? stepState.index : 0;
  const setStepIndex = useCallback(
    (next) =>
      setStepState((previous) => {
        const currentIndex = previous.key === stepKey ? previous.index : 0;
        return { key: stepKey, index: typeof next === 'function' ? next(currentIndex) : next };
      }),
    [stepKey],
  );
  const currentStep = currentTour?.steps[stepIndex] ?? null;
  const targetKey = currentTour && currentStep ? `${currentTour.id}:${locationKey}:${stepIndex}` : null;
  const targetElement = targetResult.key === targetKey ? targetResult.element : null;
  const targetError = targetIssue.key === targetKey && targetIssue.error;
  const spotlight = spotlightState.key === targetKey ? spotlightState.value : null;

  const persist = (nextValue) => {
    setStorage((previous) => ({ ...previous, value: nextValue, ready: true }));
    if (!storageKey) return false;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextValue));
      setStorage((previous) => ({ ...previous, error: '' }));
      return true;
    } catch {
      setStorage((previous) => ({
        ...previous,
        error: t('Preferința nu a putut fi salvată pe acest dispozitiv.'),
      }));
      return false;
    }
  };

  const dismissLauncher = () => {
    setLauncherDismissed(true);
    try {
      if (launcherDismissedKey) window.localStorage.setItem(launcherDismissedKey, '1');
    } catch {
      // The launcher stays hidden for the current session if storage is unavailable.
    }
  };

  const saveStatus = async (tour, status) => {
    const nextValue = {
      ...preferences,
      tutorials: {
        ...preferences.tutorials,
        [tour.id]: { version: tour.version ?? PREFERENCE_VERSION, status },
      },
    };
    // „Nu mai afișa” (`disabled`) oprește tutorialul pentru cont, oricare ar fi turul deschis.
    // Terminarea turului de la început (`completed`) are același efect.
    const marksSeen =
      status === 'disabled' || ((tour.usesSeenTutorial || tour.marksSeenTutorial) && status === 'completed');
    if (marksSeen) nextValue.seenTutorial = true;
    persist(nextValue);

    if (marksSeen && user?.seenTutorial !== true && typeof user?.seenTutorial === 'boolean' && markSeenTutorial) {
      try {
        await markSeenTutorial();
      } catch {
        setStorage((previous) => ({
          ...previous,
          error: t('Tutorialul a fost salvat doar pe acest dispozitiv; sincronizarea cu contul a eșuat.'),
        }));
      }
    }
  };

  const startTour = (tour) => {
    if (!tour || currentTour) return;
    setHelpOpen(false);
    setTargetIssue({ key: null, error: false });
    setSkippedSteps([]);
    setCompleted(false);
    setStepIndex(0);
    setAutoSuppressed((previous) => previous.filter((id) => id !== tour.id));
    if (tour.matches(pathname)) {
      setActiveSession({ id: tour.id });
      setPendingId(null);
      return;
    }
    setPendingId(tour.id);
    navigate(tour.startPath ?? tour.path);
  };

  useEffect(() => {
    if (!currentTour || !currentStep?.path || pathname === currentStep.path) return;
    navigate(currentStep.path);
  }, [currentStep?.path, currentTour, navigate, pathname]);

  useEffect(() => {
    if (!currentTour || !currentStep || !targetKey || (currentStep.path && pathname !== currentStep.path)) {
      return undefined;
    }
    let done = false;
    const startedAt = Date.now();

    const locate = () => {
      if (done) return;
      const element = findTarget(currentStep);
      if (!element) {
        if (Date.now() - startedAt >= TARGET_WAIT_MS) {
          done = true;
          if (stepIndex + 1 < currentTour.steps.length) {
            setSkippedSteps((previous) => [...previous, stepIndex]);
            setStepIndex((previous) => previous + 1);
          } else {
            setTargetIssue({ key: targetKey, error: true });
          }
        }
        return;
      }

      done = true;
      setTargetResult({ key: targetKey, element });
      const rect = element.getBoundingClientRect();
      const outside =
        rect.top < 16 || rect.bottom > window.innerHeight - 16 || rect.left < 8 || rect.right > window.innerWidth - 8;
      if (outside) {
        element.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'center',
          inline: 'nearest',
        });
      }
    };

    const observer = new MutationObserver(locate);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    const retry = window.setInterval(locate, 150);
    const initialLookup = window.setTimeout(locate, 0);

    return () => {
      done = true;
      observer.disconnect();
      window.clearInterval(retry);
      window.clearTimeout(initialLookup);
    };
  }, [currentStep, currentTour, pathname, setStepIndex, stepIndex, targetKey]);

  useEffect(() => {
    if (!targetElement) return undefined;
    const updatePosition = () => {
      const rect = targetElement.getBoundingClientRect();
      const padding = 8;
      let box = {
        left: rect.left - padding,
        top: rect.top - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
      };
      if (currentStep?.shape === 'circle') {
        const diameter = Math.max(box.width, box.height);
        box = {
          left: rect.left + rect.width / 2 - diameter / 2,
          top: rect.top + rect.height / 2 - diameter / 2,
          width: diameter,
          height: diameter,
        };
      }
      setSpotlightState({
        key: targetKey,
        value: {
          ...box,
          shape: currentStep?.shape === 'circle' ? 'circle' : 'rounded',
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
        },
      });

      const tooltip = tooltipRef.current;
      if (tooltip) {
        setTooltipPosition({
          key: targetKey,
          ...placeTooltip(rect, tooltip.getBoundingClientRect(), window.innerWidth, window.innerHeight),
        });
      }
    };

    let frame = 0;
    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updatePosition();
      });
    };
    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(targetElement);
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('scroll', scheduleUpdate, true);
    window.visualViewport?.addEventListener('resize', scheduleUpdate);
    window.visualViewport?.addEventListener('scroll', scheduleUpdate);
    scheduleUpdate();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', scheduleUpdate, true);
      window.visualViewport?.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('scroll', scheduleUpdate);
    };
  }, [currentStep, targetElement, targetKey]);

  useEffect(() => {
    if (!currentTour || !targetElement || tooltipPosition.key !== targetKey) return;
    nextButtonRef.current?.focus({ preventScroll: true });
  }, [currentTour, stepIndex, targetElement, targetKey, tooltipPosition.key]);

  const activateCurrentTour = () => {
    if (!currentTour) return;
    if (!activeTour) setActiveSession({ id: currentTour.id });
    setPendingId(null);
  };

  const closeTour = () => {
    dismissLauncher();
    setActiveSession(null);
    setPendingId(null);
    setStepIndex(0);
    setSkippedSteps([]);
    setCompleted(false);
    window.setTimeout(() => launcherRef.current?.focus(), 0);
  };

  function advance() {
    if (!currentTour || completed || targetError) return;
    activateCurrentTour();
    if (stepIndex + 1 < currentTour.steps.length) {
      setStepIndex((previous) => previous + 1);
      return;
    }
    setCompleted(true);
    void saveStatus(currentTour, 'completed');
  }

  const finishAsSkipped = () => {
    if (currentTour) {
      void saveStatus(currentTour, 'skipped');
      setAutoSuppressed((previous) => (previous.includes(currentTour.id) ? previous : [...previous, currentTour.id]));
    }
    closeTour();
  };

  const disableAutoStart = () => {
    if (currentTour) void saveStatus(currentTour, 'disabled');
    closeTour();
  };

  useEffect(() => {
    if (!currentTour) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        finishAsSkipped();
        return;
      }
      if (event.key === 'ArrowRight' && !completed && !targetError) {
        event.preventDefault();
        advance();
      } else if (event.key === 'ArrowLeft' && stepIndex > 0 && !completed) {
        event.preventDefault();
        activateCurrentTour();
        setStepIndex((previous) => previous - 1);
      } else if (event.key === 'Tab') {
        const panel = tooltipRef.current;
        const buttons = panel ? [...panel.querySelectorAll('button:not(:disabled)')] : [];
        if (buttons.length === 0) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        } else if (panel && !panel.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  const statusFor = (tour) => {
    const saved = preferences.tutorials[tour.id];
    if (saved?.version === (tour.version ?? PREFERENCE_VERSION) && TUTORIAL_STATUS_LABELS[saved.status]) {
      return saved.status;
    }
    if (tour.usesSeenTutorial && seenTutorial) return 'completed';
    return 'new';
  };

  if (!user || !userKey || availableTours.length === 0) return null;

  const visibleStepCount = currentTour ? currentTour.steps.length - skippedSteps.length : 0;
  const visibleStepNumber = currentTour ? stepIndex + 1 - skippedSteps.filter((index) => index < stepIndex).length : 0;
  const tooltipStyle = targetError
    ? { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', visibility: 'visible' }
    : {
        top: tooltipPosition.top,
        left: tooltipPosition.left,
        visibility: tooltipPosition.key === targetKey ? 'visible' : 'hidden',
      };
  const walkthrough = availableTours.find((tour) => tour.id === 'main.walkthrough');
  const quickTours = availableTours.filter((tour) => tour.id !== 'main.walkthrough');
  const progressPercent = visibleStepCount > 0 ? Math.min(100, (visibleStepNumber / visibleStepCount) * 100) : 0;

  return createPortal(
    <>
      {!currentTour && !launcherDismissed && (
        <button
          ref={launcherRef}
          type="button"
          className="tutorial-assistant__launcher"
          aria-label={t('Deschide ghidurile interactive')}
          title={t('Ghiduri interactive')}
          onClick={() => {
            dismissLauncher();
            setHelpOpen(true);
          }}
        >
          {helpOpen ? <FiX size={20} aria-hidden="true" /> : <FiHelpCircle size={21} aria-hidden="true" />}
        </button>
      )}

      {helpOpen && !currentTour && (
        <section
          className="tutorial-assistant__help"
          role="dialog"
          aria-modal="false"
          aria-label={t('Ghiduri interactive')}
        >
          <header className="tutorial-assistant__help-head">
            <div>
              <h2>{t('Ghiduri interactive')}</h2>
              <p>{t('Alege un ghid pentru a-l porni sau relua.')}</p>
            </div>
            <button type="button" className="tutorial-assistant__icon-button" onClick={() => setHelpOpen(false)}>
              <FiX size={18} aria-hidden="true" />
              <span className="tutorial-assistant__sr-only">{t('Închide')}</span>
            </button>
          </header>
          {storageError && (
            <p className="tutorial-assistant__error" role="alert">
              {storageError}
            </p>
          )}
          {walkthrough && (
            <button
              type="button"
              className="tutorial-assistant__walkthrough"
              onClick={() => startTour(walkthrough)}
              disabled={!tourReady}
            >
              <span className="tutorial-assistant__walkthrough-icon" aria-hidden="true">
                <FiPlay size={17} />
              </span>
              <span className="tutorial-assistant__walkthrough-info">
                <strong>{t(walkthrough.title)}</strong>
                <small>{t('Te ducem automat prin paginile și funcțiile disponibile contului tău.')}</small>
                {!tourReady && <small>{t('Se încarcă setările căminului...')}</small>}
              </span>
              <FiChevronRight size={19} aria-hidden="true" />
            </button>
          )}
          {quickTours.length > 0 && (
            <details className="tutorial-assistant__quick-tours">
              <summary>{t('Ghiduri rapide')}</summary>
              {quickTours.map((tour) => {
                const state = statusFor(tour);
                return (
                  <button
                    type="button"
                    key={tour.id}
                    className="tutorial-assistant__tour-link"
                    onClick={() => startTour(tour)}
                    disabled={tour.requiresCurrentRoute && !tour.matches(pathname)}
                  >
                    <span className="tutorial-assistant__tour-icon" aria-hidden="true">
                      {state === 'completed' ? <FiCheck size={16} /> : <FiBookOpen size={16} />}
                    </span>
                    <span className="tutorial-assistant__tour-info">
                      <strong>{t(tour.title)}</strong>
                      <small>
                        {tour.requiresCurrentRoute && !tour.matches(pathname)
                          ? t('Disponibil din orarul unei mașini')
                          : t(TUTORIAL_STATUS_LABELS[state] ?? TUTORIAL_STATUS_LABELS.new)}
                      </small>
                    </span>
                    <FiPlay size={15} aria-hidden="true" />
                  </button>
                );
              })}
            </details>
          )}
        </section>
      )}

      {currentTour && (
        <div className="tutorial-assistant__layer">
          <svg
            className="tutorial-assistant__shade"
            viewBox={`0 0 ${spotlight?.viewportWidth ?? window.innerWidth} ${spotlight?.viewportHeight ?? window.innerHeight}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <mask id={`${idPrefix}-mask`} maskUnits="userSpaceOnUse">
                <rect
                  width={spotlight?.viewportWidth ?? window.innerWidth}
                  height={spotlight?.viewportHeight ?? window.innerHeight}
                  fill="white"
                />
                {spotlight?.shape === 'circle' ? (
                  <ellipse
                    className="tutorial-assistant__cutout"
                    cx={spotlight.left + spotlight.width / 2}
                    cy={spotlight.top + spotlight.height / 2}
                    rx={spotlight.width / 2}
                    ry={spotlight.height / 2}
                    fill="black"
                  />
                ) : (
                  <rect
                    className="tutorial-assistant__cutout"
                    x={spotlight?.left ?? 0}
                    y={spotlight?.top ?? 0}
                    width={spotlight?.width ?? 0}
                    height={spotlight?.height ?? 0}
                    rx={14}
                    fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect
              width={spotlight?.viewportWidth ?? window.innerWidth}
              height={spotlight?.viewportHeight ?? window.innerHeight}
              fill="rgba(13, 16, 23, 0.76)"
              mask={`url(#${idPrefix}-mask)`}
            />
          </svg>
          {spotlight && (
            <div
              className={`tutorial-assistant__spotlight ${spotlight.shape === 'circle' ? 'tutorial-assistant__spotlight--circle' : ''}`}
              style={{
                left: spotlight.left,
                top: spotlight.top,
                width: spotlight.width,
                height: spotlight.height,
              }}
              aria-hidden="true"
            />
          )}
          <section
            key={targetKey ?? currentTour.id}
            ref={tooltipRef}
            className="tutorial-assistant__card"
            style={tooltipStyle}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${idPrefix}-title`}
            aria-describedby={`${idPrefix}-description`}
            tabIndex={-1}
          >
            <div className="tutorial-assistant__card-top">
              <button
                type="button"
                className="tutorial-assistant__icon-button"
                onClick={finishAsSkipped}
                aria-label={t('Închide tutorialul')}
              >
                <FiX size={17} aria-hidden="true" />
              </button>
            </div>
            {targetError ? (
              <>
                <h2 id={`${idPrefix}-title`}>{t('Ghid indisponibil')}</h2>
                <p id={`${idPrefix}-description`}>
                  {t(
                    'Elementele acestui ghid nu sunt disponibile pe ecranul curent. Îl poți relua din meniul de ghiduri.',
                  )}
                </p>
                <div className="tutorial-assistant__actions">
                  <button type="button" className="tutorial-assistant__primary" onClick={finishAsSkipped}>
                    {t('Închide')}
                  </button>
                </div>
              </>
            ) : completed ? (
              <>
                <div className="tutorial-assistant__complete-icon">
                  <FiCheck size={24} aria-hidden="true" />
                </div>
                <h2 id={`${idPrefix}-title`}>{t('Tutorial terminat')}</h2>
                <p id={`${idPrefix}-description`}>
                  {t('Ai parcurs toți pașii. Poți relua acest ghid oricând din meniul de ajutor.')}
                </p>
                <div className="tutorial-assistant__actions">
                  <button type="button" className="tutorial-assistant__primary" onClick={closeTour}>
                    {t('Gata')}
                  </button>
                </div>
              </>
            ) : currentStep ? (
              <>
                <div className="tutorial-assistant__progress">
                  <span>
                    {t('Pasul {current} din {total}', { current: visibleStepNumber, total: visibleStepCount })}
                  </span>
                </div>
                <div
                  className="tutorial-assistant__progress-track"
                  role="progressbar"
                  aria-label={t('Progres tutorial')}
                  aria-valuemin={0}
                  aria-valuemax={visibleStepCount}
                  aria-valuenow={visibleStepNumber}
                >
                  <span style={{ width: `${progressPercent}%` }} />
                </div>
                <h2 id={`${idPrefix}-title`}>{t(currentStep.title)}</h2>
                <p id={`${idPrefix}-description`}>{t(currentStep.description)}</p>
                {currentStep.demo && <TutorialDemo type={currentStep.demo} />}
                {storageError && (
                  <p className="tutorial-assistant__error" role="status">
                    {storageError}
                  </p>
                )}
                <div className="tutorial-assistant__actions">
                  <div className="tutorial-assistant__action-options">
                    <button type="button" className="tutorial-assistant__text-button" onClick={finishAsSkipped}>
                      {t('Sari peste')}
                    </button>
                    <button type="button" className="tutorial-assistant__text-button" onClick={disableAutoStart}>
                      {t('Nu mai afișa')}
                    </button>
                  </div>
                  <div className="tutorial-assistant__step-actions">
                    <button
                      type="button"
                      className="tutorial-assistant__secondary"
                      onClick={() => {
                        activateCurrentTour();
                        setStepIndex((previous) => previous - 1);
                      }}
                      disabled={stepIndex === 0}
                    >
                      <FiChevronLeft size={16} aria-hidden="true" />
                      {t('Înapoi')}
                    </button>
                    <button
                      ref={nextButtonRef}
                      type="button"
                      className="tutorial-assistant__primary"
                      onClick={advance}
                      disabled={!targetElement}
                    >
                      {stepIndex + 1 === currentTour.steps.length ? t('Finalizează') : t('Continuă')}
                      <FiChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p>{t('Se pregătește pasul următor...')}</p>
            )}
          </section>
        </div>
      )}
    </>,
    document.body,
  );
}
