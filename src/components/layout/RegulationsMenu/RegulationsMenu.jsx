/**
 * @fileoverview Meniul „Regulamente” din bara de sus: lista documentelor căminului, de descărcat.
 *
 * Folosește două hook-uri ale noastre: `useCaminDocuments` (datele) și `useDismiss` (se închide la
 * click în afară sau Escape). `useCallback` pe `close` e necesar: `useDismiss` o are în dependențe,
 * iar o funcție nouă la fiecare randare ar reporni efectul degeaba.
 */
import { useState, useRef, useCallback } from 'react';
import { FiChevronDown, FiChevronUp, FiDownload } from 'react-icons/fi';
import { useCaminDocuments } from '@/hooks/useCaminDocuments';
import { useDismiss } from '@/hooks/useDismiss';
import './RegulationsMenu.scss';
import { t } from '@/i18n/i18n';

/**
 * @returns {import('react').JSX.Element}
 */
const RegulationsMenu = () => {
  const documents = useCaminDocuments();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(menuRef, open, close);

  return (
    <div ref={menuRef} className="regulations-menu">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className={`regulations-menu__trigger ${open ? 'regulations-menu__trigger--open' : ''}`}
      >
        <span>{t('Regulamente')}</span>
        {open ? (
          <FiChevronUp size={16} aria-hidden="true" className="regulations-menu__chevron" />
        ) : (
          <FiChevronDown size={16} aria-hidden="true" className="regulations-menu__chevron" />
        )}
      </button>

      {open && (
        <div role="menu" aria-label={t('Documentele căminului')} className="regulations-menu__dropdown">
          {documents.length === 0 && (
            <p className="regulations-menu__empty">{t('Căminul nu are încă documente.')}</p>
          )}
          {documents.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={close}
              className="regulations-menu__item"
            >
              <FiDownload size={16} aria-hidden="true" className="regulations-menu__item-icon" />
              <span className="regulations-menu__item-text">{item.title}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

export default RegulationsMenu;
