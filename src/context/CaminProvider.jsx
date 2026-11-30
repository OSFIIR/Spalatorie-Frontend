import { useEffect, useState } from "react";
import { useSession } from "@/context/SessionProvider";
import { getCamin } from "@/api/caminApi";
import { onLive } from "@/live/socket";
import { CaminContext } from "@/hooks/useCamin";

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
    return onLive("config", load);
  }, [activeCamin]);

  const ready = state.name === activeCamin;
  const value = {
    camin: ready ? state.camin : null,
    error: ready ? state.error : null,
    loading: !ready,
  };

  return <CaminContext.Provider value={value}>{children}</CaminContext.Provider>;
}
