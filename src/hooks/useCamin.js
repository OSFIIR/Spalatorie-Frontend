import { createContext, useContext } from "react";

export const CaminContext = createContext({ camin: null, error: null, loading: true });

export function useCamin() {
  return useContext(CaminContext);
}
