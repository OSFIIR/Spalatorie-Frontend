/**
 * @fileoverview Serviciul pentru pop-up-ul configurat de super admin.
 *
 * După fiecare rezervare reușită, pagina întreabă serverul „trebuie să-i arăt ceva acestui user?”.
 * Serverul numără rezervările userului și, la fiecare a N-a (N setat în super admin), întoarce pop-up-ul.
 * Orice eroare aici e ignorată: un pop-up care nu merge nu trebuie să strice o rezervare reușită.
 */
import { http } from './client';
import { features } from '@/config/features';

export const popupApi = {
  /**
   * @returns {Promise<{ html: string, title: string } | null>} Pop-up-ul de arătat sau `null`.
   */
  async next() {
    if (!features.popups) return null;
    try {
      const result = await http.get('/popup/next');
      return result?.html ? { html: String(result.html), title: String(result.titlu ?? '') } : null;
    } catch {
      return null;
    }
  },
};
