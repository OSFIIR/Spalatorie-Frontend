import { useEffect, useState } from 'react';
import { useSession } from '@rares/context/SessionProvider';
import { getCamin } from '@rares/api/caminApi';
import { onLive } from '@rares/live/socket';
import { CaminContext } from '@rares/hooks/useCamin';

export function CaminProvider({ children }) {
  const { activeCamin } = useSession();
  const [state, setState] = useState({ name: null, camin: null, error: null });

  useEffect(() => {
    if (!activeCamin) return;

    const load = () => {
      getCamin(activeCamin)
        .then((camin) => setState({ name: activeCamin, camin, error: null }))
        .catch((error) => setState({ name: activeCamin, camin: null, error }));
    };

    load();
    return onLive('config', (camin) => {
      if (camin) setState({ name: activeCamin, camin, error: null });
      else load();
    });
  }, [activeCamin]);

  let value = { camin: null, error: null, loading: false };
  if (activeCamin) {
    const ready = state.name === activeCamin;
    value = {
      camin: ready ? state.camin : null,
      error: ready ? state.error : null,
      loading: !ready,
    };
  }

  return <CaminContext.Provider value={value}>{children}</CaminContext.Provider>;
}
