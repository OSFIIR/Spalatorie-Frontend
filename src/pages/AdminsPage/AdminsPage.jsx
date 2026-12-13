/**
 * @fileoverview Pagina „Admini” (`/admini`): toți adminii din toate căminele, cu un comutator care le dă sau
 * le ia rolul de super admin acordat (`GIVEN_SUPER_ADMIN`).
 *
 * FLUX
 * 1. La deschidere cerem adminii tuturor căminelor (`adminsApi.listAll`).
 * 2. Căsuța de căutare filtrează lista local, după nume, email sau cămin (fără cereri noi la server).
 * 3. Comutatorul trimite noul rol la server. Rândul se actualizează doar cu răspunsul serverului, deci ce vezi
 *    e mereu ce e salvat. Cât așteptăm, comutatorul acelui rând e dezactivat.
 *
 * CÂND SERVERUL REFUZĂ
 * Pentru `LastAdmin`, backendul trebuie să numere împreună rolurile `ADMIN` și `GIVEN_SUPER_ADMIN`, astfel
 * încât acordarea accesului de super admin să nu scoată adminul din verificarea ultimului admin.
 */
import { useCallback, useEffect, useState } from 'react';
import { adminsApi } from '@/api/adminsApi';
import ToggleSwitch from '@/components/ToggleSwitch/ToggleSwitch';

/**
 * @param {{ numeComplet?: string, email?: string, camin?: string }} admin
 * @param {string} query Textul din căutare, deja cu litere mici.
 * @returns {boolean}
 */
const matches = (admin, query) =>
  !query || [admin.numeComplet, admin.email, admin.camin].some((field) => field?.toLowerCase().includes(query));

/**
 * @returns {import('react').JSX.Element}
 */
export default function AdminsPage() {
  /** Adminii de pe server. `null` = încă se încarcă. */
  const [admins, setAdmins] = useState(null);
  const [query, setQuery] = useState('');
  /** Email-urile pentru care așteptăm răspunsul serverului (`{ 'a@b.ro': true }`). */
  const [saving, setSaving] = useState({});
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setAdmins(await adminsApi.listAll());
      setError(null);
    } catch (err) {
      setAdmins([]);
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  /**
   * Dă sau ia rolul de super admin acordat unui admin.
   *
   * @param {{ email: string, role: string }} admin
   */
  const toggleGiven = async (admin) => {
    if (saving[admin.email]) return;
    const given = admin.role !== 'GIVEN_SUPER_ADMIN';
    setSaving((prev) => ({ ...prev, [admin.email]: true }));
    setError(null);
    try {
      const updated = await adminsApi.setGiven(admin.email, given);
      setAdmins((prev) => prev.map((a) => (a.email === admin.email ? { ...a, ...updated } : a)));
    } catch (err) {
      setError(`${admin.numeComplet}: ${err.message}`);
    } finally {
      setSaving((prev) => ({ ...prev, [admin.email]: false }));
    }
  };

  const q = query.trim().toLowerCase();
  const visible = admins?.filter((a) => matches(a, q)) ?? [];
  const givenCount = admins?.filter((a) => a.role === 'GIVEN_SUPER_ADMIN').length ?? 0;

  return (
    <section data-tutorial="superadmin-admin-workspace">
      <div className="sa-page-head">
        <h2 className="sa-page-title">Admini</h2>
        <p className="sa-page-sub">
          Adminii tuturor căminelor. Comutatorul le acordă acces la pop-up-uri, păstrându-le rolul de admin al căminului.
          {admins && ` ${admins.length} admini, dintre care ${givenCount} cu super admin acordat.`}
        </p>
      </div>

      <label className="sa-field sa-search" data-tutorial="superadmin-admin-search">
        <span className="sa-field__label">Caută</span>
        <input
          className="sa-input"
          type="search"
          placeholder="nume, email sau cămin"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      {error && (
        <p className="sa-error" role="alert">
          {error}
        </p>
      )}
      {admins === null && <p className="sa-muted">Se încarcă...</p>}
      {admins && visible.length === 0 && <p className="sa-muted">Niciun admin găsit.</p>}

      {visible.length > 0 && (
        <ul className="sa-rows" data-tutorial="superadmin-admin-list">
          {visible.map((admin) => {
            const given = admin.role === 'GIVEN_SUPER_ADMIN';
            return (
              <li key={admin.id ?? admin.email} className="sa-card sa-row">
                <span className="sa-pill sa-pill--next">{admin.camin}</span>
                <div className="sa-row__main">
                  <span className="sa-row__title">{admin.numeComplet}</span>
                  <span className="sa-muted sa-row__meta">{admin.email}</span>
                </div>
                <span className="sa-muted sa-row__role">{given ? 'Admin · super admin acordat' : 'Admin'}</span>
                <ToggleSwitch
                  checked={given}
                  onChange={() => toggleGiven(admin)}
                  disabled={Boolean(saving[admin.email])}
                  label={`Super admin acordat pentru ${admin.numeComplet}`}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
