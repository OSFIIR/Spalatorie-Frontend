import { Link } from 'react-router-dom';
import Logo from '@/components/Logo/Logo';
import { useCaminDocuments } from '@/hooks/useCaminDocuments';
import './Footer.scss';

/**
 * Subsolul aplicației pentru paginile principale, cu linkuri rapide și documentele căminului.
 *
 * E intenționat discret: o linie subțire deasupra, text mic, fără card și fără decor. Pagina se termină aici,
 * iar atenția rămâne pe mașini și pe orar.
 *
 * @param {{ isAdmin: boolean }} props
 * @returns {import('react').JSX.Element}
 */
const Footer = ({ isAdmin }) => {
  const year = new Date().getFullYear();
  const documents = useCaminDocuments();

  return (
    <footer className="app-footer">
      <div className="app-footer__container">
        <div className="app-footer__top">
          <div className="app-footer__brand-col">
            <Link to="/" className="app-footer__brand">
              <Logo className="app-footer__logo" />
              <span className="app-footer__brand-name">Spălătorie</span>
            </Link>
            <p className="app-footer__desc">
              Programarea mașinilor de spălat și a uscătoarelor din cămin, făcută de Organizația Studenților din
              Facultatea de Inginerie Industrială și Robotică.
            </p>
          </div>

          <nav className="app-footer__cols" aria-label="Linkuri din subsol">
            <div className="app-footer__col">
              <h3 className="app-footer__col-title">Navigare</h3>
              <ul className="app-footer__list">
                <li>
                  <Link to="/" className="app-footer__link">Mașini și uscătoare</Link>
                </li>
                <li>
                  <Link to="/rezervari" className="app-footer__link">Rezervările mele</Link>
                </li>
                <li>
                  <Link to="/profil" className="app-footer__link">Profilul meu</Link>
                </li>
                {isAdmin && (
                  <li>
                    <Link to="/admin" className="app-footer__link">Panou de administrare</Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="app-footer__col">
              <h3 className="app-footer__col-title">Ghiduri și regulamente</h3>
              <ul className="app-footer__list">
                {documents.length === 0 ? (
                  <li className="app-footer__empty">Niciun document încărcat</li>
                ) : (
                  documents.slice(0, 4).map((item) => (
                    <li key={item.id}>
                      <a href={item.href} target="_blank" rel="noopener noreferrer" className="app-footer__link">
                        {item.title}
                      </a>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </nav>
        </div>

        <div className="app-footer__bottom">
          <p className="app-footer__copy">© {year} OSFIIR</p>
          <p className="app-footer__made-by">
            Realizat de <span>Drăguțu Matei</span> și <span>Păvăloiu Robert</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
