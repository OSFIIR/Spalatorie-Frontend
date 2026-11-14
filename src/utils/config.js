// Configurare centralizată pentru frontend.

export const IS_DEV = Boolean(import.meta.env?.DEV);

export const DEV_MOCK_USER = {
  id: 'dev-student',
  lastName: 'Test',
  firstName: 'Student',
  email: 'student.test@example.com',
  phone: '0712345678',
  room: '113',
  avatarUrl: '',
  roles: ['USER', 'ADMIN'],
};

// Fiecare cămin are propriul site. Aici va fi adresa paginii de unde utilizatorul
// își alege alt cămin. Cât timp este gol, butonul „Schimbă căminul” este dezactivat.
export const DORM_SELECT_URL = import.meta.env?.VITE_DORM_SELECT_URL ?? '';
