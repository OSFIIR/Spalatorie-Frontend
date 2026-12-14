/**
 * @fileoverview O listă lungă afișată pe bucăți: primele 20 de elemente, apoi butonul „Arată mai multe”.
 *
 * DE CE
 * În admin, un cămin are sute de locatari și programări. Dacă le desenăm pe toate deodată, pagina devine
 * foarte lungă și se mișcă greu pe telefon (browserul trebuie să construiască sute de carduri). Cu bucăți
 * de câte 20, pagina e rapidă, iar cine vrea mai mult apasă butonul. Căutarea filtrează în continuare
 * toată lista, nu doar ce se vede.
 *
 * CUM SE FOLOSEȘTE
 * `<ShowMoreList key={cautare} items={useri} renderItem={(u) => <Card key={u.id} user={u} />} />`
 *
 * `key={cautare}` e un truc React: când se schimbă căutarea, React recreează componenta, deci numărul de
 * elemente afișate revine la primele 20 (altfel ai rămâne cu „ultimele 200” dintr-o căutare veche).
 *
 * Componenta nu adaugă nicio cutie în jurul elementelor (`<>...</>`), deci cardurile rămân direct în lista
 * sau grila părintelui, cu stilul lor de până acum.
 */
import { useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { t } from '@rares/i18n/i18n';
import './ShowMoreList.scss';

/**
 * @template T
 * @param {object} props
 * @param {T[]} props.items Toată lista.
 * @param {(item: T) => import('react').ReactNode} props.renderItem Desenează un element (cu `key` propriu).
 * @param {number} [props.pageSize] Câte elemente se adaugă la fiecare apăsare (implicit 20).
 * @returns {import('react').JSX.Element}
 */
export default function ShowMoreList({ items, renderItem, pageSize = 20 }) {
  const [limit, setLimit] = useState(pageSize);
  const rest = items.length - limit;

  return (
    <>
      {items.slice(0, limit).map(renderItem)}
      {rest > 0 && (
        <button type="button" className="show-more" onClick={() => setLimit((n) => n + pageSize)}>
          <FiChevronDown size={16} aria-hidden="true" />
          {t('Arată mai multe ({count} rămase)', { count: rest })}
        </button>
      )}
    </>
  );
}
