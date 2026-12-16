/**
 * @fileoverview Cardul „Emailuri” din profil: userul pornește sau oprește primirea emailurilor
 * cu noutăți de la OSFIIR.
 *
 * DE CE ESTE AICI
 * La înregistrare bifa pentru noutăți pornește bifată, iar userul o poate debifa. Oricine trebuie
 * să poată renunța oricând, la fel de ușor: de aceea are comutatorul lui în profil.
 *
 * CUM FUNCȚIONEAZĂ
 * Comutatorul salvează imediat, fără buton „Salvează”: un singur click trimite noua valoare la
 * `PUT /auth/update` (prin `updateEmailing` din sesiune). Cât timp așteptăm serverul, comutatorul e
 * blocat, ca un dublu-click să nu trimită două cereri. Starea afișată vine mereu de la server
 * (`user.emailing`), deci dacă salvarea eșuează, comutatorul rămâne cum era și apare o eroare.
 *
 * CE NU AFECTEAZĂ
 * Emailurile despre programările tale și resetarea parolei pleacă oricum: sunt necesare ca aplicația
 * să funcționeze, nu sunt mesaje promoționale.
 */
import { useState } from 'react';
import { FiMail } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import ToggleSwitch from '@rares/components/forms/ToggleSwitch/ToggleSwitch';
import { t } from '@rares/i18n/i18n';
import SaveError from '@rares/components/ui/SaveError/SaveError';

/**
 * @returns {import('react').JSX.Element}
 */
const EmailingCard = () => {
  const { user, updateEmailing } = useSession();
  const [saving, setSaving] = useState(false);
  /** Mesajul „Nu s-a salvat” din formular, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);
  const enabled = user?.emailing === true;

  /** Trimite valoarea opusă celei de acum și anunță rezultatul. */
  const toggle = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await updateEmailing(!enabled);
      toast_success(
        enabled ? t('Nu vei mai primi emailuri cu noutăți.') : t('Vei primi emailuri cu noutăți de la OSFIIR.'),
      );
    } catch (err) {
      const message = userMessage(err);
      toast_error(message);
      // Pe lângă toast, mesajul rămâne în formular, ca userul să vadă clar că modificarea nu s-a păstrat.
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="profile-page__card">
      <h3 className="profile-page__card-title">
        <FiMail size={18} aria-hidden="true" />
        {t('Emailuri')}
      </h3>
      <div className="profile-page__switch-row">
        <p className="profile-page__card-desc">
          {t('Primești emailuri cu noutăți de la OSFIIR. Emailurile despre programările tale vin oricum.')}
        </p>
        <ToggleSwitch
          checked={enabled}
          onChange={toggle}
          disabled={saving}
          label={t('Primește emailuri cu noutăți de la OSFIIR')}
        />
      </div>
      <SaveError message={saveError} />
    </section>
  );
};

export default EmailingCard;
