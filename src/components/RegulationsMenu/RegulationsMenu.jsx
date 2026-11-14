import { useState, useRef, useCallback } from 'react';
import { FiChevronDown, FiChevronUp, FiDownload } from 'react-icons/fi';
import { REGULATIONS_LIST } from '../../utils/regulations';
import { useDismiss } from '../../hooks/useDismiss';
import './RegulationsMenu.scss';

const RegulationsMenu = () => {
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
        <span>Regulamente</span>
        {open ? (
          <FiChevronUp size={16} aria-hidden="true" className="regulations-menu__chevron" />
        ) : (
          <FiChevronDown size={16} aria-hidden="true" className="regulations-menu__chevron" />
        )}
      </button>

      {open && (
        <div role="menu" aria-label="Regulamente PDF" className="regulations-menu__dropdown">
          {REGULATIONS_LIST.map((item) => (
            <a
              key={item.href}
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
