import { useCamin } from "./useCamin";
import { useSession } from "@/context/SessionProvider";

export function useCaminStatus() {
  const { isSuperAdmin } = useSession();
  const { camin, error } = useCamin();

  if (isSuperAdmin) return "active";
  if (error) return ["InactiveCamin", "NonExistentCamin"].includes(error.code) ? "inactive" : "active";
  if (!camin) return "loading";
  return camin.isActive === false ? "inactive" : "active";
}
