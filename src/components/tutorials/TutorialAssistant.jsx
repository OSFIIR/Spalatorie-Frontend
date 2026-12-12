import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiBookOpen, FiCheck, FiChevronLeft, FiChevronRight, FiHelpCircle, FiPlay, FiX } from 'react-icons/fi';
import './TutorialAssistant.scss';

const STORAGE_PREFIX = 'spalatorie.tutorials:superadmin';
const TARGET_WAIT_MS = 10000;
const statusLabels = {
  new: 'Nedeschis',
  completed: 'Finalizat',
  skipped: 'Omis',
  disabled: 'Dezactivat',
};
const interpolate = (text, values) =>
  values ? text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match)) : text;
const isVisible = (element) =>
  element instanceof HTMLElement &&
  element.getClientRects().length > 0 &&
  window.getComputedStyle(element).visibility !== 'hidden';
const findTarget = (step) =>
  (step.targets ?? [step.target]).map((selector) => document.querySelector(selector)).find(isVisible) ?? null;

const placeTooltip = (target, tooltip, width, height) => {
  const margin = 12;
  const gap = 16;
  const centerX = target.left + target.width / 2;
  const candidates = [
    { top: target.bottom + gap, left: centerX - tooltip.width / 2 },
    { top: target.top - tooltip.height - gap, left: centerX - tooltip.width / 2 },
    { top: target.top + target.height / 2 - tooltip.height / 2, left: target.right + gap },
    { top: target.top + target.height / 2 - tooltip.height / 2, left: target.left - tooltip.width - gap },
  ];
  const position =
    candidates.find(
      ({ top, left }) =>
        top >= margin &&
        left >= margin &&
        top + tooltip.height <= height - margin &&
        left + tooltip.width <= width - margin,
    ) ?? candidates[0];
  return {
    top: Math.min(Math.max(margin, position.top), height - tooltip.height - margin),
    left: Math.min(Math.max(margin, position.left), width - tooltip.width - margin),
  };
};

const normalizePreferences = (value) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? {
        ...value,
        tutorials:
          value.tutorials && typeof value.tutorials === 'object' && !Array.isArray(value.tutorials)
            ? value.tutorials
            : {},
      }
    : { tutorials: {} };

const readPreferences = (key) => {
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
      error: 'Preferințele tutorialelor nu au putut fi citite.',
    };
  }
};

export default function TutorialAssistant({ user, catalog }) {
  const { pathname, key: locationKey } = useLocation();
  const navigate = useNavigate();
  const userKey = user?.id ?? user?.email;
  const storageKey = userKey ? `${STORAGE_PREFIX}:${userKey}` : null;
  const [storage, setStorage] = useState(() => readPreferences(storageKey));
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
  const [tooltipPosition, setTooltipPosition] = useState({ top: 16, left: 16 });
  const tooltipRef = useRef(null);
  const nextButtonRef = useRef(null);
  const launcherRef = useRef(null);
  const idPrefix = `sa-tutorial-${useId().replace(/:/g, '')}`;
  const roles = useMemo(() => new Set([user?.role, ...(Array.isArray(user?.roles) ? user.roles : [])]), [user]);
  const availableTours = useMemo(
    () => catalog.filter((tour) => !tour.roles || tour.roles.some((role) => roles.has(role))),
    [catalog, roles],
  );
  const preferencesReady = storage.key === storageKey && storage.ready;
  const storageError = storage.error;
  const preferences = useMemo(
    () => (preferencesReady ? storage.value : { tutorials: {} }),
    [preferencesReady, storage.value],
  );
  const activeTour =
    activeSession?.locationKey === locationKey
      ? (availableTours.find((tour) => tour.id === activeSession.id && tour.matches(pathname)) ?? null)
      : null;
  const pendingTour = availableTours.find((tour) => tour.id === pendingId) ?? null;
  const pendingTourMatches = pendingTour?.matches(pathname) === true;
  const autoTour = availableTours.find((tour) => {
    if (!tour.matches(pathname) || autoSuppressed.includes(tour.id)) return false;
    const saved = preferences.tutorials[tour.id];
    return saved?.version !== (tour.version ?? 1) || !['completed', 'disabled'].includes(saved.status);
  });
  const currentTour = activeTour ?? (pendingTourMatches ? pendingTour : pendingId ? null : (autoTour ?? null));
  const stepKey = currentTour ? `${currentTour.id}:${locationKey}` : null;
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

  const saveStatus = (tour, status) => {
    const next = {
      ...preferences,
      tutorials: {
        ...preferences.tutorials,
        [tour.id]: { version: tour.version ?? 1, status },
      },
    };
    setStorage((previous) => ({ ...previous, value: next, ready: true }));
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setStorage((previous) => ({ ...previous, error: '' }));
    } catch {
      setStorage((previous) => ({ ...previous, error: 'Preferința nu a putut fi salvată pe acest dispozitiv.' }));
    }
  };

  const closeTour = () => {
    setActiveSession(null);
    setPendingId(null);
    setStepIndex(0);
    setSkippedSteps([]);
    setCompleted(false);
    window.setTimeout(() => launcherRef.current?.focus(), 0);
  };

  const startTour = (tour) => {
    if (!tour || currentTour) return;
    setHelpOpen(false);
    setStepIndex(0);
    setSkippedSteps([]);
    setCompleted(false);
    setTargetIssue({ key: null, error: false });
    setAutoSuppressed((previous) => previous.filter((id) => id !== tour.id));
    if (tour.matches(pathname)) {
      setActiveSession({ id: tour.id, locationKey });
      setPendingId(null);
    } else {
      setPendingId(tour.id);
      navigate(tour.path);
    }
  };

  const activateCurrentTour = () => {
    if (!currentTour) return;
    if (!activeTour) setActiveSession({ id: currentTour.id, locationKey });
    setPendingId(null);
  };

  function advance() {
    if (!currentTour || completed || targetError) return;
    activateCurrentTour();
    if (stepIndex + 1 < currentTour.steps.length) {
      setStepIndex((index) => index + 1);
      return;
    }
    setCompleted(true);
    saveStatus(currentTour, 'completed');
  }

  const skip = () => {
    if (currentTour) {
      saveStatus(currentTour, 'skipped');
      setAutoSuppressed((previous) => (previous.includes(currentTour.id) ? previous : [...previous, currentTour.id]));
    }
    closeTour();
  };

  const disableAutoStart = () => {
    if (currentTour) saveStatus(currentTour, 'disabled');
    closeTour();
  };

  useEffect(() => {
    if (!currentTour || !currentStep || !targetKey) return undefined;
    let done = false;
    const startedAt = Date.now();
    const locate = () => {
      if (done) return;
      const element = findTarget(currentStep);
      if (!element) {
        if (Date.now() - startedAt >= TARGET_WAIT_MS) {
          done = true;
          if (stepIndex + 1 < currentTour.steps.length) {
            setSkippedSteps((items) => [...items, stepIndex]);
            setStepIndex((index) => index + 1);
          } else {
            setTargetIssue({ key: targetKey, error: true });
          }
        }
        return;
      }
      done = true;
      setTargetResult({ key: targetKey, element });
      const rect = element.getBoundingClientRect();
      if (
        rect.top < 16 ||
        rect.bottom > window.innerHeight - 16 ||
        rect.left < 8 ||
        rect.right > window.innerWidth - 8
      ) {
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
  }, [currentStep, currentTour, setStepIndex, stepIndex, targetKey]);

  useEffect(() => {
    if (!targetElement) return undefined;
    const update = () => {
      const rect = targetElement.getBoundingClientRect();
      const padding = 8;
      setSpotlightState({
        key: targetKey,
        value: {
          left: rect.left - padding,
          top: rect.top - padding,
          width: rect.width + padding * 2,
          height: rect.height + padding * 2,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
        },
      });
      const tooltip = tooltipRef.current;
      if (tooltip) {
        setTooltipPosition(placeTooltip(rect, tooltip.getBoundingClientRect(), window.innerWidth, window.innerHeight));
      }
    };
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(targetElement);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    schedule();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      window.visualViewport?.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('scroll', schedule);
    };
  }, [targetElement, targetKey]);

  useEffect(() => {
    if (targetElement) nextButtonRef.current?.focus({ preventScroll: true });
  }, [stepIndex, targetElement]);

  useEffect(() => {
    if (!currentTour) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        skip();
      } else if (event.key === 'ArrowRight' && !completed && !targetError) {
        event.preventDefault();
        advance();
      } else if (event.key === 'ArrowLeft' && stepIndex > 0 && !completed) {
        event.preventDefault();
        activateCurrentTour();
        setStepIndex((index) => index - 1);
      } else if (event.key === 'Tab') {
        const buttons = [...(tooltipRef.current?.querySelectorAll('button:not(:disabled)') ?? [])];
        if (!buttons.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  if (!user || !userKey || !availableTours.length) return null;
  const visibleStepCount = currentTour ? currentTour.steps.length - skippedSteps.length : 0;
  const visibleStepNumber = currentTour ? stepIndex + 1 - skippedSteps.filter((index) => index < stepIndex).length : 0;
  const viewportWidth = spotlight?.viewportWidth ?? window.innerWidth;
  const viewportHeight = spotlight?.viewportHeight ?? window.innerHeight;

  return createPortal(
    <>
      {!currentTour && (
        <button
          ref={launcherRef}
          type="button"
          className="sa-tutorial__launcher"
          aria-label="Deschide ghidurile interactive"
          title="Ghiduri interactive"
          onClick={() => setHelpOpen((open) => !open)}
        >
          {helpOpen ? <FiX size={20} aria-hidden="true" /> : <FiHelpCircle size={21} aria-hidden="true" />}
        </button>
      )}
      {helpOpen && !currentTour && (
        <section className="sa-tutorial__help" role="dialog" aria-label="Ghiduri interactive">
          <header className="sa-tutorial__help-head">
            <div>
              <strong>Ghiduri interactive</strong>
              <p>Alege un ghid pentru a-l porni sau relua.</p>
            </div>
            <button type="button" className="sa-tutorial__icon" onClick={() => setHelpOpen(false)} aria-label="Închide">
              <FiX size={18} aria-hidden="true" />
            </button>
          </header>
          {storageError && (
            <p className="sa-tutorial__error" role="alert">
              {storageError}
            </p>
          )}
          {availableTours.map((tour) => {
            const saved = preferences.tutorials[tour.id];
            const state = saved?.version === (tour.version ?? 1) && statusLabels[saved.status] ? saved.status : 'new';
            return (
              <button type="button" key={tour.id} className="sa-tutorial__link" onClick={() => startTour(tour)}>
                <span className="sa-tutorial__icon-badge" aria-hidden="true">
                  {state === 'completed' ? <FiCheck size={16} /> : <FiBookOpen size={16} />}
                </span>
                <span className="sa-tutorial__link-info">
                  <strong>{tour.title}</strong>
                  <small>
                    {tour.category} · {statusLabels[state] ?? statusLabels.new}
                  </small>
                </span>
                <FiPlay size={15} aria-hidden="true" />
              </button>
            );
          })}
        </section>
      )}
      {currentTour && (
        <div className="sa-tutorial__layer">
          <svg
            className="sa-tutorial__shade"
            viewBox={`0 0 ${viewportWidth} ${viewportHeight}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <mask id={`${idPrefix}-mask`} maskUnits="userSpaceOnUse">
                <rect width={viewportWidth} height={viewportHeight} fill="white" />
                <rect
                  className="sa-tutorial__cutout"
                  x={spotlight?.left ?? 0}
                  y={spotlight?.top ?? 0}
                  width={spotlight?.width ?? 0}
                  height={spotlight?.height ?? 0}
                  rx="14"
                  fill="black"
                />
              </mask>
            </defs>
            <rect
              width={viewportWidth}
              height={viewportHeight}
              fill="rgba(5, 10, 20, 0.68)"
              mask={`url(#${idPrefix}-mask)`}
            />
          </svg>
          {spotlight && (
            <div
              className="sa-tutorial__spotlight"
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
            ref={tooltipRef}
            className="sa-tutorial__card"
            style={tooltipPosition}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${idPrefix}-title`}
            aria-describedby={`${idPrefix}-description`}
            tabIndex={-1}
          >
            <div className="sa-tutorial__card-top">
              <span>{currentTour.category}</span>
              <button type="button" className="sa-tutorial__icon" onClick={skip} aria-label="Închide tutorialul">
                <FiX size={17} aria-hidden="true" />
              </button>
            </div>
            {targetError ? (
              <>
                <h2 id={`${idPrefix}-title`}>Ghid indisponibil</h2>
                <p id={`${idPrefix}-description`}>
                  Elementele acestui ghid nu sunt disponibile pe ecranul curent. Îl poți relua din meniul de ghiduri.
                </p>
                <div className="sa-tutorial__actions">
                  <button type="button" className="sa-tutorial__primary" onClick={skip}>
                    Închide
                  </button>
                </div>
              </>
            ) : completed ? (
              <>
                <span className="sa-tutorial__complete">
                  <FiCheck size={24} aria-hidden="true" />
                </span>
                <h2 id={`${idPrefix}-title`}>Tutorial terminat</h2>
                <p id={`${idPrefix}-description`}>
                  Ai parcurs toți pașii. Poți relua acest ghid oricând din meniul de ajutor.
                </p>
                <div className="sa-tutorial__actions">
                  <button type="button" className="sa-tutorial__primary" onClick={closeTour}>
                    Gata
                  </button>
                </div>
              </>
            ) : currentStep ? (
              <>
                <div className="sa-tutorial__progress">
                  <span>{currentTour.title}</span>
                  <span>
                    {interpolate('Pasul {current} din {total}', {
                      current: visibleStepNumber,
                      total: visibleStepCount,
                    })}
                  </span>
                </div>
                <h2 id={`${idPrefix}-title`}>{currentStep.title}</h2>
                <p id={`${idPrefix}-description`}>{currentStep.description}</p>
                {storageError && (
                  <p className="sa-tutorial__error" role="status">
                    {storageError}
                  </p>
                )}
                <div className="sa-tutorial__actions">
                  <button type="button" className="sa-tutorial__text" onClick={skip}>
                    Sari peste
                  </button>
                  <button type="button" className="sa-tutorial__text" onClick={disableAutoStart}>
                    Nu mai afișa automat
                  </button>
                  <div className="sa-tutorial__step-actions">
                    {stepIndex > 0 && (
                      <button
                        type="button"
                        className="sa-tutorial__secondary"
                        onClick={() => {
                          activateCurrentTour();
                          setStepIndex((index) => index - 1);
                        }}
                      >
                        <FiChevronLeft size={16} aria-hidden="true" /> Înapoi
                      </button>
                    )}
                    <button
                      ref={nextButtonRef}
                      type="button"
                      className="sa-tutorial__primary"
                      onClick={advance}
                      disabled={!targetElement}
                    >
                      {stepIndex + 1 === currentTour.steps.length ? 'Finalizează' : 'Continuă'}
                      <FiChevronRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p>Se pregătește pasul următor...</p>
            )}
          </section>
        </div>
      )}
    </>,
    document.body,
  );
}
