import AXIOS, { send } from '@rares/utils/Axios_config';

export const popupApi = {
  async next() {
    try {
      const popup = await send(AXIOS.get('/popup/next'));
      return popup?.html ? { html: popup.html, title: popup.titlu || '' } : null;
    } catch {
      return null;
    }
  },
};
