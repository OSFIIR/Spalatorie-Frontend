/**
 * @fileoverview Meniul de jos al aplicației, doar pe telefon (sub 768px).
 *
 * DE CE
 * Pe telefon, bara de sus păstrează doar logo-ul, „Spălătorie” și butonul de temă. Restul (profilul cu
 * secțiunile lui, panoul de admin, regulamentele, limba, deconectarea) stă aici, jos, unde ajunge ușor
 * degetul mare când ții telefonul într-o mână.
 *
 * CUM FUNCȚIONEAZĂ
 * - Jos pe ecran e mereu o bară fixă (`mobile-tabbar`), ca în aplicațiile de telefon, cu 4 butoane:
 *   Mașini, Rezervări, Profil și Meniu. Primele trei duc direct la pagină; cel curent e colorat.
 *   (Cât căminul e oprit sau șters, Mașini și Rezervări lipsesc: se poate intra doar în profil.)
 * - „Meniu” deschide restul: meniul urcă de jos peste pagină (un „bottom sheet”), cu fundal întunecat.
 * - Bara e mereu acolo, deci nimic nu o acoperă: fereastra de rezervare din orar stă deasupra ei
 *   (vezi `$tabbar-inaltime` în `_variabile.scss`).
 * - Se închide din X, cu click pe fundal, cu Escape sau când alegi o pagină.
 * - Cât e deschis, focusul tastaturii rămâne în el (`useDialogFocus`), ca la orice fereastră.
 *
 * Pe tabletă și calculator componenta nu se vede deloc (`display: none` în `MobileDrawer.scss`): acolo
 * butoanele stau în bara de sus.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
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
} from "react-icons/fi";
import LanguageToggle from "@/components/layout/LanguageToggle/LanguageToggle";
import MachineIcon from "@/components/machines/MachineIcon/MachineIcon";
import { useCaminStatus } from "@/hooks/useCaminStatus";
import { useSession } from "@/context/SessionProvider";
import { useCaminDocuments } from "@/hooks/useCaminDocuments";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import {
  PROFILE_SECTIONS,
  profileSectionForPath,
  profileSectionUrl,
} from "@/pages/ProfilePage/profileSections";
import { t } from "@/i18n/i18n";
import "./MobileDrawer.scss";

/**
 * @param {object} props
 * @param {boolean} props.isAdmin Arată „Panou administrator”.
 * @param {{ name?: string, email?: string } | null} props.user Userul logat (numele apare sus în meniu).
 * @returns {import('react').JSX.Element}
 */
export default function MobileDrawer({ isAdmin, user }) {
  const { logout } = useSession();
  const documents = useCaminDocuments();
  const { pathname } = useLocation();
  const caminStatus = useCaminStatus();
  const caminInactive = caminStatus === "inactive" || caminStatus === "deleted";
  const [open, setOpen] = useState(false);
  const [regulationsOpen, setRegulationsOpen] = useState(false);
  const panelRef = useRef(null);
  useDialogFocus(panelRef, open);

  const close = useCallback(() => {
    setOpen(false);
    setRegulationsOpen(false);
  }, []);

  // Escape închide meniul.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  // Derularea paginii din spate o blochează tot `useDialogFocus`, cât e meniul deschis. Nu o blocăm și aici:
  // două blocări care își rețin fiecare „starea de dinainte” se pot încurca la închidere și lasă pagina
  // fără derulare.

  /** Secțiunea de profil deschisă acum (pentru evidențiere), `null` în afara profilului. */
  const activeSection = pathname.startsWith("/profil")
    ? profileSectionForPath(pathname)
    : null;
  const itemClass = (active) =>
    `app-navbar__menu-item ${active ? "app-navbar__menu-item--active" : ""}`;

  /** Butoanele barei de jos care duc la o pagină. `match` spune când butonul e cel curent. */
  const tabs = [
    ...(caminInactive
      ? []
      : [
          {
            to: "/",
            label: t("Mașini"),
            icon: <MachineIcon type="washer" size={20} />,
            match: pathname === "/" || pathname.startsWith("/masini"),
          },
          {
            to: "/rezervari",
            label: t("Rezervări"),
            icon: <FiCalendar size={20} aria-hidden="true" />,
            match: pathname.startsWith("/rezervari"),
          },
        ]),
    {
      to: "/profil",
      label: t("Profil"),
      icon: <FiUser size={20} aria-hidden="true" />,
      match: pathname.startsWith("/profil"),
    },
  ];

  // Totul se pune direct în `<body>` (`createPortal`). Motivul: bara de sus are `backdrop-filter`, iar un
  // element `position: fixed` aflat în ea s-ar poziționa față de bară, nu față de ecran (bara „Meniu” ar
  // apărea sus, nu jos).
  return createPortal(
    <>
      <nav className="mobile-tabbar" aria-label={t("Navigare telefon")}>
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            className={`mobile-tabbar__item ${tab.match && !open ? "mobile-tabbar__item--active" : ""}`}
            aria-current={tab.match ? "page" : undefined}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </Link>
        ))}
        <button
          type="button"
          className={`mobile-tabbar__item ${open ? "mobile-tabbar__item--active" : ""}`}
          aria-expanded={open}
          aria-controls="mobile-drawer"
          onClick={() => setOpen(true)}
        >
          <FiMenu size={20} aria-hidden="true" />
          <span>{t("Meniu")}</span>
        </button>
      </nav>

      {open && (
        <div className="mobile-drawer" onClick={close}>
          <div
            ref={panelRef}
            id="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t("Meniu")}
            tabIndex={-1}
            className="mobile-drawer__sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer__head">
              <span className="mobile-drawer__grip" aria-hidden="true" />
              <div className="mobile-drawer__who">
                <span className="mobile-drawer__avatar" aria-hidden="true">
                  <FiUser size={18} />
                </span>
                <span className="mobile-drawer__who-text">
                  <strong>{user?.name || t("Profilul meu")}</strong>
                  {user?.email && <span>{user.email}</span>}
                </span>
                <button
                  type="button"
                  className="mobile-drawer__close"
                  onClick={close}
                  aria-label={t("Închide meniul")}
                >
                  <FiX size={20} aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav className="mobile-drawer__body" aria-label={t("Meniu")}>
              <p className="mobile-drawer__group">{t("Profilul meu")}</p>
              {PROFILE_SECTIONS.map((section) => {
                const Icon = section.icon;
                const active = activeSection?.key === section.key;
                return (
                  <Link
                    key={section.key}
                    to={profileSectionUrl(section)}
                    onClick={close}
                    className={itemClass(active)}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="app-navbar__menu-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="app-navbar__menu-text">
                      {t(section.title)}
                    </span>
                  </Link>
                );
              })}

              <p className="mobile-drawer__group">{t("Aplicația")}</p>
              {isAdmin && (
                <Link to="/admin" onClick={close} className={itemClass(false)}>
                  <span className="app-navbar__menu-icon">
                    <FiSliders size={18} aria-hidden="true" />
                  </span>
                  <span className="app-navbar__menu-text">
                    {t("Panou administrator")}
                  </span>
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
                <span className="app-navbar__menu-text">
                  {t("Regulamente")}
                </span>
                {regulationsOpen ? (
                  <FiChevronUp
                    size={16}
                    aria-hidden="true"
                    className="app-navbar__menu-chevron"
                  />
                ) : (
                  <FiChevronDown
                    size={16}
                    aria-hidden="true"
                    className="app-navbar__menu-chevron"
                  />
                )}
              </button>
              {regulationsOpen && (
                <div className="app-navbar__menu-sublist">
                  {documents.length === 0 && (
                    <p className="app-navbar__menu-subitem">
                      {t("Căminul nu are încă documente.")}
                    </p>
                  )}
                  {documents.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={close}
                      className="app-navbar__menu-subitem"
                    >
                      <FiDownload
                        size={14}
                        aria-hidden="true"
                        className="app-navbar__menu-subicon"
                      />
                      {item.title}
                    </a>
                  ))}
                </div>
              )}

              <LanguageToggle variant="menu" />

              <button
                type="button"
                className="app-navbar__menu-item mobile-drawer__logout"
                onClick={() => {
                  close();
                  logout();
                }}
              >
                <span className="app-navbar__menu-icon">
                  <FiLogOut size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">
                  {t("Deconectare")}
                </span>
              </button>
            </nav>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}
