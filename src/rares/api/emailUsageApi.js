import AXIOS, { send } from '@rares/utils/Axios_config';
import { requireActiveCamin } from '@rares/context/sessionStore';

const toIsoDate = (value) => {
  const [d, m, y] = value.split(' ')[0].split('/');
  return `${y}-${m}-${d}`;
};

export const emailUsageApi = {
  async forActiveCamin() {
    const usage = await send(AXIOS.get(`/camin/${requireActiveCamin()}/email-usage`));

    return {
      sent: usage.sent ?? usage.send ?? 0,
      failed: usage.failed ?? 0,
      dailyLimit: usage.dailyLimit || 500,
      accountType: usage.accountType || null,
      lastError: usage.lastError || null,
      lastErrorAt: usage.lastErrorAt || null,
      lastWeek: (usage.lastWeek || []).map((day) => ({
        date: toIsoDate(day.data),
        sent: day.sent ?? day.send ?? 0,
        failed: day.failed ?? 0,
      })),
    };
  },
};
