import { http } from '@/core/http/client';
import { features } from '@/core/features';

export const popupApi = {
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
