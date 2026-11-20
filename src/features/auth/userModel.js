const KNOWN_ROLES = ['USER', 'ADMIN', 'SUPER_ADMIN'];

export const joinName = (lastName, firstName) =>
  `${String(lastName ?? '').trim()} ${String(firstName ?? '').trim()}`.trim().replace(/\s+/g, ' ');

const splitName = (full) => {
  const parts = String(full ?? '').trim().split(/\s+/).filter(Boolean);
  return { lastName: parts[0] ?? '', firstName: parts.slice(1).join(' ') };
};

export function toUser(raw) {
  if (!raw || raw.id == null) return null;
  const role = KNOWN_ROLES.includes(String(raw.role)) ? String(raw.role) : 'USER';
  const { lastName, firstName } = splitName(raw.numeComplet);
  return Object.freeze({
    id: String(raw.id),
    lastName,
    firstName,
    name: joinName(lastName, firstName),
    email: String(raw.email ?? ''),
    phone: String(raw.numarTelefon ?? ''),
    room: String(raw.camera ?? ''),
    camin: String(raw.camin ?? ''),
    role,
    enabled: raw.enabled === true,
  });
}

export const isAdminRole = (user) => user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
