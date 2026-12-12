/**
 * @fileoverview Login în panoul de super admin.
 *
 * Doar conturile `SUPER_ADMIN` / `GIVEN_SUPER_ADMIN` pot intra. Altfel, `authApi.login` deloghează contul
 * și `SessionProvider` afișează un toast. Cookie-ul e comun cu aplicația principală, deci după login aici
 * ești logat și acolo.
 */
import { useState } from 'react';
import { useSession } from '@/context/SessionProvider';

/**
 * @returns {import('react').JSX.Element}
 */
const LoginPage = () => {
  const { login } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  /**
   * @param {import('react').FormEvent} e
   */
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await login(email, password);
    } catch {
      // mesajul e afișat ca toast de `SessionProvider`
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sa-login">
      <form className="sa-card sa-login__card" onSubmit={submit}>
        <h1 className="sa-login__title">Spălătorie</h1>
        <p className="sa-muted">Panou super admin</p>

        <label className="sa-field">
          <span className="sa-field__label">Email</span>
          <input
            className="sa-input"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label className="sa-field">
          <span className="sa-field__label">Parolă</span>
          <span className="sa-password">
            <input
              className="sa-input"
              type={passwordVisible ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="sa-password__toggle"
              aria-label={passwordVisible ? 'Ascunde parola' : 'Afișează parola'}
              aria-pressed={passwordVisible}
              onClick={() => setPasswordVisible((visible) => !visible)}
            >
              {passwordVisible ? 'Ascunde' : 'Afișează'}
            </button>
          </span>
        </label>

        <button type="submit" className="sa-btn sa-btn--primary sa-btn--block" disabled={busy}>
          {busy ? 'Se verifică...' : 'Intră în cont'}
        </button>
      </form>
    </div>
  );
};

export default LoginPage;
