import AXIOS, { send } from "@/utils/Axios_config";
import { subscribe, invalidate } from "@/live/cache";
import { cacheKeys, isBookingsKey } from "@/live/keys";
import { requireActiveCamin } from "@/context/sessionStore";

const toAdminUser = (u) => ({
  id: String(u.id),
  name: u.numeComplet || "",
  email: u.email || "",
  room: u.camera || "",
  phone: u.numarTelefon || "",
  camin: u.camin || "",
  role: (u.role || "USER").toLowerCase(),
  approved: u.enabled === true,
});

const refresh = (camin) =>
  invalidate((key) => key === cacheKeys.users(camin) || isBookingsKey(camin)(key));

const updateUser = async (body) => {
  const camin = requireActiveCamin();
  try {
    return await send(AXIOS.put("/auth/update", body));
  } finally {
    await refresh(camin);
  }
};

export const usersApi = {
  subscribeAll(onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.users(camin),
      async () => (await send(AXIOS.get(`/auth/${camin}/users`))) || [],
      (list) => onData(list.map(toAdminUser)),
      onError
    );
  },

  setApproved(email, approved) {
    return updateUser({ email, enabled: approved });
  },

  setRole(email, role) {
    return updateUser({ email, role: role.toUpperCase() });
  },

  move(email, { camin, camera }) {
    return updateUser({ email, camin, camera: camera?.trim() });
  },

  async remove(userId) {
    const camin = requireActiveCamin();
    try {
      return await send(AXIOS.delete(`/auth/${userId}`));
    } finally {
      await refresh(camin);
    }
  },
};
