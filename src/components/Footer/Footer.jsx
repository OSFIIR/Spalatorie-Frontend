import { Link } from 'react-router-dom';
import Logo from '../Logo/Logo';
import { REGULATIONS_LIST } from '../../utils/regulations';
import './Footer.scss';

const Footer = ({ isAdmin }) => {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer">
      <div className="app-footer__container">
        <div className="app-footer__card">
          <div className="app-footer__top">
            <div className="app-footer__brand-col">
              <Link to="/" className="app-footer__brand">
                <Logo className="app-footer__logo" />
                <span className="app-footer__brand-name">Spălătorie</span>
              </Link>
              <p className="app-footer__desc">
                Platformă digitală pentru programarea și gestionarea mașinilor de spălat și a
                uscătoarelor din cămin, dezvoltată în cadrul Organizației Studenților din
                Facultatea de Inginerie Industrială și Robotică.
              </p>
            </div>

            <div className="app-footer__cols">
              <div className="app-footer__col">
                <h3 className="app-footer__col-title">Navigare</h3>
                <ul className="app-footer__list">
                  <li>
                    <Link to="/" className="app-footer__link">
                      Mașini &amp; Uscătoare
                    </Link>
                  </li>
                  <li>
                    <Link to="/rezervari" className="app-footer__link">
                      Rezervările mele
                    </Link>
                  </li>
                  <li>
                    <Link to="/profil" className="app-footer__link">
                      Profilul meu
                    </Link>
                  </li>
                  {isAdmin && (
                    <li>
                      <Link to="/admin" className="app-footer__link">
                        Panou Administrator
                      </Link>
                    </li>
                  )}
                </ul>
              </div>

              <div className="app-footer__col">
                <h3 className="app-footer__col-title">Ghiduri &amp; Regulamente</h3>
                <ul className="app-footer__list">
                  {REGULATIONS_LIST.slice(0, 4).map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="app-footer__link"
                      >
                        {item.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="app-footer__bottom">
            <p className="app-footer__copy">
              © {year} OSFIIR. Toate drepturile rezervate.
            </p>
            <p className="app-footer__made-by">
              Realizat de <strong>Drăguțu Matei</strong> &amp; <strong>Păvăloiu Robert</strong>
            </p>
          </div>
        </div>

        {/* Textul gigant OSFIIR estompat în partea de jos (ca în referința Graphy) */}
        <div className="app-footer__watermark" aria-hidden="true">
          OSFIIR
        </div>
      </div>
    </footer>
  );
};

export default Footer;
