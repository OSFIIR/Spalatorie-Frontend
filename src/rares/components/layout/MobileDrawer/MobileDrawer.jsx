/**
 * @fileoverview Meniul de jos al aplicației, doar pe telefon (sub 768px).
 *
 * DE CE
 * Pe telefon, bara de sus păstrează doar logo-ul, „Spălătorie” și butonul de temă. Panoul de admin,
 * regulamentele, schimbarea limbii și deconectarea stau aici, jos, unde ajunge ușor degetul mare.
 *
 * CUM FUNCȚIONEAZĂ
 * - Jos pe ecran e mereu o bară fixă (`mobile-tabbar`), ca în aplicațiile de telefon, cu 4 butoane:
 *   Mașini, Rezervări, Profil și Meniu. Primele trei duc direct la pagină; cel curent e colorat.
 *   (Cât căminul e oprit sau șters, Mașini și Rezervări lipsesc: se poate intra doar în profil.)
 * - „Meniu” deschide restul: meniul urcă de jos peste pagină (un „bottom sheet”), cu fundal întunecat.
 * - Bara e mereu acolo, deci nimic nu o acoperă: fereastra de rezervare din orar stă deasupra ei
 *   (vezi `$tabbar-inaltime` în `_variabile.scss`).
 * - Se închide din X, prin glisarea mânerului în jos, cu click pe fundal, cu Escape sau când alegi o pagină.
 * - Cât e deschis, focusul tastaturii rămâne în el (`useDialogFocus`), ca la orice fereastră.
 *
 * Pe tabletă și calculator componenta nu se vede deloc (`display: none` în `MobileDrawer.scss`): acolo
 * butoanele stau în bara de sus.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  FiBookOpen,
  FiCalendar,
  FiChevronDown,
  FiChevronUp,
  FiDownload,
  FiLogOut,
  FiMenu,
  FiSliders,
  FiUser,
  FiX,
} from 'react-icons/fi';
import LanguageToggle from '@rares/components/layout/LanguageToggle/LanguageToggle';
import MachineIcon from '@rares/components/machines/MachineIcon/MachineIcon';
import { useCaminStatus } from '@rares/hooks/useCaminStatus';
import { useSession } from '@rares/context/SessionProvider';
import { useCaminDocuments } from '@rares/hooks/useCaminDocuments';
import { useDialogFocus } from '@rares/hooks/useDialogFocus';
import { t } from '@rares/i18n/i18n';
import './MobileDrawer.scss';

const DRAWER_TRANSITION_MS = 280;
const DRAWER_DISMISS_DISTANCE = 80;
const DRAWER_FLICK_DISTANCE = 36;
const DRAWER_DISMISS_VELOCITY = 0.65;

/**
 * @param {object} props
 * @param {boolean} props.isAdmin Arată „Panou administrator”.
 * @param {{ name?: string, email?: string } | null} props.user Contul logat.
 * @returns {import('react').JSX.Element}
 */
export default function MobileDrawer({ isAdmin, user }) {
  const { logout } = useSession();
  const documents = useCaminDocuments();
  const { pathname } = useLocation();
  const caminStatus = useCaminStatus();
  const caminInactive = caminStatus === 'inactive' || caminStatus === 'deleted';
  const [open, setOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [regulationsOpen, setRegulationsOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const panelRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const openFrameRef = useRef(null);
  const dragStartYRef = useRef(null);
  const dragStartXRef = useRef(null);
  const lastPointerRef = useRef(null);
  const dragOffsetRef = useRef(0);
  const dragVelocityRef = useRef(0);
  const horizontalDragRef = useRef(false);
  const isClosingRef = useRef(false);
  const afterCloseRef = useRef(null);
  useDialogFocus(panelRef, drawerMounted);

  const openDrawer = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (openFrameRef.current !== null) window.cancelAnimationFrame(openFrameRef.current);
    isClosingRef.current = false;
    afterCloseRef.current = null;
    setDrawerMounted(true);
    openFrameRef.current = window.requestAnimationFrame(() => {
      setOpen(true);
      openFrameRef.current = null;
    });
  }, []);

  const close = useCallback((afterClose) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    afterCloseRef.current = afterClose ?? null;
    setOpen(false);
    setRegulationsOpen(false);
    setDragging(false);
    if (openFrameRef.current !== null) {
      window.cancelAnimationFrame(openFrameRef.current);
      openFrameRef.current = null;
    }
    if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);

    const finishClosing = () => {
      setDrawerMounted(false);
      setDragOffset(0);
      closeTimeoutRef.current = null;
      isClosingRef.current = false;
      const callback = afterCloseRef.current;
      afterCloseRef.current = null;
      callback?.();
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClosing();
      return;
    }
    closeTimeoutRef.current = window.setTimeout(finishClosing, DRAWER_TRANSITION_MS);
  }, []);

  useEffect(
    () => () => {
      if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);
      if (openFrameRef.current !== null) window.cancelAnimationFrame(openFrameRef.current);
    },
    [],
  );

  // Escape închide meniul.
  useEffect(() => {
    if (!drawerMounted) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerMounted, close]);

  // Derularea paginii din spate o blochează tot `useDialogFocus`, cât e meniul deschis. Nu o blocăm și aici:
  // două blocări care își rețin fiecare „starea de dinainte” se pot încurca la închidere și lasă pagina
  // fără derulare.

  const itemClass = (active) => `app-navbar__menu-item ${active ? 'app-navbar__menu-item--active' : ''}`;

  /** Butoanele barei de jos care duc la o pagină. `match` spune când butonul e cel curent. */
  const tabs = [
    ...(caminInactive
      ? []
      : [
          {
            to: '/',
            label: t('Mașini'),
            icon: <MachineIcon type="washer" size={20} />,
            match: pathname === '/' || pathname.startsWith('/masini'),
          },
          {
            to: '/rezervari',
            label: t('Rezervări'),
            icon: <FiCalendar size={20} aria-hidden="true" />,
            match: pathname.startsWith('/rezervari'),
          },
        ]),
    {
      to: '/profil',
      label: t('Profil'),
      icon: <FiUser size={20} aria-hidden="true" />,
      match: pathname.startsWith('/profil'),
    },
  ];
  const activeTabIndex = open ? tabs.length : tabs.findIndex((tab) => tab.match);
  const tabCount = tabs.length + 1;
  const indicatorStyle =
    activeTabIndex < 0
      ? undefined
      : {
          left: `calc(0.65rem + ${((activeTabIndex * 100) / tabCount).toFixed(4)}% - ${(activeTabIndex / tabCount).toFixed(4)}rem)`,
          width: `calc(${(100 / tabCount).toFixed(4)}% - ${(1 / tabCount).toFixed(4)}rem - 0.3rem)`,
        };

  const startDrag = (event) => {
    if (event.button !== 0 || isClosingRef.current) return;
    event.preventDefault();
    dragStartYRef.current = event.clientY;
    dragStartXRef.current = event.clientX;
    lastPointerRef.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    dragOffsetRef.current = 0;
    dragVelocityRef.current = 0;
    horizontalDragRef.current = false;
    setDragOffset(0);
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event) => {
    if (dragStartYRef.current === null || horizontalDragRef.current) return;

    const deltaX = event.clientX - dragStartXRef.current;
    const deltaY = event.clientY - dragStartYRef.current;
    if (Math.abs(deltaX) > Math.max(12, Math.abs(deltaY) * 1.15)) {
      horizontalDragRef.current = true;
      dragOffsetRef.current = 0;
      dragVelocityRef.current = 0;
      setDragging(false);
      setDragOffset(0);
      return;
    }

    const previous = lastPointerRef.current;
    const elapsed = Math.max(1, event.timeStamp - previous.time);
    const movement = event.clientY - previous.y;
    dragVelocityRef.current = movement / elapsed;
    lastPointerRef.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };

    const nextOffset = Math.max(0, deltaY);
    dragOffsetRef.current = nextOffset;
    setDragOffset(nextOffset);
  };

  const finishDrag = (event, allowDismiss) => {
    if (dragStartYRef.current === null) return;
    if (event) {
      const previous = lastPointerRef.current;
      if (event.clientX !== previous.x || event.clientY !== previous.y) moveDrag(event);
      else if (event.timeStamp - previous.time > 120) dragVelocityRef.current = 0;
    }
    dragStartYRef.current = null;
    const shouldDismiss =
      allowDismiss &&
      !horizontalDragRef.current &&
      (dragOffsetRef.current >= DRAWER_DISMISS_DISTANCE ||
        (dragOffsetRef.current >= DRAWER_FLICK_DISTANCE && dragVelocityRef.current >= DRAWER_DISMISS_VELOCITY));
    dragStartXRef.current = null;
    lastPointerRef.current = null;
    dragOffsetRef.current = 0;
    dragVelocityRef.current = 0;
    horizontalDragRef.current = false;
    setDragging(false);
    setDragOffset(0);
    if (shouldDismiss) close();
  };

  // Totul se pune direct în `<body>` (`createPortal`). Motivul: bara de sus are `backdrop-filter`, iar un
  // element `position: fixed` aflat în ea s-ar poziționa față de bară, nu față de ecran (bara „Meniu” ar
  // apărea sus, nu jos).
  return createPortal(
    <>
      <nav className="mobile-tabbar" aria-label={t('Navigare telefon')} data-tutorial="mobile-navigation">
        {indicatorStyle && <span className="mobile-tabbar__indicator" style={indicatorStyle} aria-hidden="true" />}
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            className={`mobile-tabbar__item ${tab.match && !open ? 'mobile-tabbar__item--active' : ''}`}
            aria-current={tab.match ? 'page' : undefined}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </Link>
        ))}
        <button
          type="button"
          className={`mobile-tabbar__item ${open ? 'mobile-tabbar__item--active' : ''}`}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          onClick={openDrawer}
        >
          <FiMenu size={20} aria-hidden="true" />
          <span>{t('Meniu')}</span>
        </button>
      </nav>

      {drawerMounted && (
        <div className={`mobile-drawer ${open ? 'mobile-drawer--open' : ''}`} onClick={() => close()}>
          <div
            ref={panelRef}
            id="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t('Meniu')}
            tabIndex={-1}
            className={`mobile-drawer__sheet ${dragging ? 'mobile-drawer__sheet--dragging' : ''}`}
            style={dragging ? { transform: `translateY(${dragOffset}px)` } : undefined}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer__head">
              <span
                className="mobile-drawer__grip"
                aria-hidden="true"
                onPointerDown={startDrag}
                onPointerMove={moveDrag}
                onPointerUp={(event) => finishDrag(event, true)}
                onPointerCancel={() => finishDrag(null, false)}
              />
              <button
                type="button"
                className="mobile-drawer__close"
                onClick={() => close()}
                aria-label={t('Închide meniul')}
              >
                <FiX size={20} aria-hidden="true" />
              </button>
            </div>

            {(user?.name || user?.email) && (
              <div className="mobile-drawer__account">
                <span className="mobile-drawer__avatar" aria-hidden="true">
                  <FiUser size={18} />
                </span>
                <span className="mobile-drawer__account-text">
                  {user.name && <strong>{user.name}</strong>}
                  {user.email && <span>{user.email}</span>}
                </span>
              </div>
            )}

            <nav className="mobile-drawer__body" aria-label={t('Meniu')}>
              {isAdmin && (
                <Link to="/admin" onClick={() => close()} className={itemClass(false)}>
                  <span className="app-navbar__menu-icon">
                    <FiSliders size={18} aria-hidden="true" />
                  </span>
                  <span className="app-navbar__menu-text">{t('Panou administrator')}</span>
                </Link>
              )}

              <button
                type="button"
                aria-expanded={regulationsOpen}
                onClick={() => setRegulationsOpen((o) => !o)}
                className="app-navbar__menu-item"
              >
                <span className="app-navbar__menu-icon">
                  <FiBookOpen size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">{t('Regulamente')}</span>
                {regulationsOpen ? (
                  <FiChevronUp size={16} aria-hidden="true" className="app-navbar__menu-chevron" />
                ) : (
                  <FiChevronDown size={16} aria-hidden="true" className="app-navbar__menu-chevron" />
                )}
              </button>
              {regulationsOpen && (
                <div className="app-navbar__menu-sublist mobile-drawer__sublist">
                  {documents.length === 0 && (
                    <p className="app-navbar__menu-subitem">{t('Căminul nu are încă documente.')}</p>
                  )}
                  {documents.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => close()}
                      className="app-navbar__menu-subitem mobile-drawer__document"
                    >
                      <FiDownload size={14} aria-hidden="true" className="app-navbar__menu-subicon" />
                      {item.title}
                    </a>
                  ))}
                </div>
              )}

              <LanguageToggle variant="menu" onToggled={() => close()} />

              <button
                type="button"
                className="app-navbar__menu-item mobile-drawer__logout"
                onClick={() => {
                  close(logout);
                }}
              >
                <span className="app-navbar__menu-icon">
                  <FiLogOut size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">{t('Deconectare')}</span>
              </button>
            </nav>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}
