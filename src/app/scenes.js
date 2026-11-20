export const SCENES = {
  machines: ['translate(0%, 0%) scale(1)', 'translate(0%, 0%) scale(1)', 'translate(0%, 0%) scale(1)'],
  schedule: ['translate(-35%, 40%) scale(1.1)', 'translate(25%, -25%) scale(0.95)', 'translate(45%, 25%) scale(1.1)'],
  bookings: ['translate(-90%, 80%) scale(1.2)', 'translate(70%, -60%) scale(0.9)', 'translate(90%, -30%) scale(1.25)'],
  admin: ['translate(-60%, 120%) scale(1.3)', 'translate(40%, -90%) scale(1.1)', 'translate(60%, 40%) scale(0.9)'],
};

export const sceneForPath = (pathname) => {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/rezervari')) return 'bookings';
  if (pathname.startsWith('/masini/')) return 'schedule';
  return 'machines';
};

export const viewForPath = (pathname) => {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/profil')) return 'profile';
  if (pathname.startsWith('/rezervari')) return 'bookings';
  return 'machines';
};
