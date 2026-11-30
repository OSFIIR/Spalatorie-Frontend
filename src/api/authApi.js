import AXIOS, { send } from "@/utils/Axios_config";
import { joinName, toUser } from "@/models/userModel";

export const authApi = {
  async me() {
    try {
      return toUser(await send(AXIOS.get("/auth/me")));
    } catch (error) {
      if (error.status === 401 || error.status === 403 || error.code === "NonExistentUser") {
        return null;
      }
      throw error;
    }
  },

  async login(email, password) {
    const body = await send(
      AXIOS.post("/auth/login", { email: email.trim().toLowerCase(), password })
    );
    return toUser(body.user);
  },

  async register({ lastName, firstName, email, phone, room, password, camin, accepted }) {
    await send(
      AXIOS.post("/auth/register", {
        email: email.trim().toLowerCase(),
        numeComplet: joinName(lastName, firstName),
        camera: room,
        numarTelefon: phone,
        password,
        accepted,
        camin,
      })
    );
    return authApi.login(email, password);
  },

  async updateProfile(currentEmail, { lastName, firstName, phone, room }) {
    const body = await send(
      AXIOS.put("/auth/update", {
        email: currentEmail,
        numeComplet: joinName(lastName, firstName),
        numarTelefon: phone,
        camera: room,
      })
    );
    return toUser(body);
  },

  async changeCamin(currentEmail, { camin, room }) {
    const body = await send(
      AXIOS.put("/auth/update", { email: currentEmail, camin, camera: room })
    );
    return toUser(body);
  },

  logout() {
    return send(AXIOS.post("/auth/logout"));
  },

  async changePassword(currentEmail, password) {
    const body = await send(AXIOS.put("/auth/update", { email: currentEmail, password }));
    return toUser(body);
  },

  exportMyData() {
    return send(AXIOS.get("/auth/me/export"));
  },

  deleteMyData(confirmEmail) {
    return send(AXIOS.post("/auth/me/delete", { confirmEmail }));
  },

  forgotPassword(email) {
    return send(AXIOS.post("/auth/forgot-password", { email: email.trim().toLowerCase() }));
  },

  resetPassword(token, password) {
    return send(AXIOS.post("/auth/reset-password", { token, password }));
  },
};
