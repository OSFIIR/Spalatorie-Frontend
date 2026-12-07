import { useEffect, useState } from "react";
import { useSession } from "@/context/SessionProvider";
import { maintenanceApi, applyMaintenanceChange } from "@/api/maintenanceApi";
import { onLive } from "@/live/socket";
import { MaintenancesContext } from "@/hooks/useMaintenances";

export function MaintenancesProvider({ children }) {
  const { activeCamin, isApproved } = useSession();
  const [state, setState] = useState({ camin: null, list: [] });

  useEffect(() => {
    if (!activeCamin || !isApproved) return;

    const load = () => {
      maintenanceApi
        .getAll(activeCamin)
        .then((list) => setState({ camin: activeCamin, list }))
        .catch((err) => console.error("Mentenanțe", err));
    };

    load();
    return onLive("mentenante", (message) => {
      if (!message) load();
      else setState((s) => ({ ...s, list: applyMaintenanceChange(s.list, message) }));
    });
  }, [activeCamin, isApproved]);

  const list = state.camin === activeCamin ? state.list : [];

  return <MaintenancesContext.Provider value={list}>{children}</MaintenancesContext.Provider>;
}
