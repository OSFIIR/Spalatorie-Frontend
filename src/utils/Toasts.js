import { toast } from 'react-toastify';
import { t } from '@/i18n/i18n';

const options = {
  position: 'top-center',
  closeOnClick: true,
  theme: 'colored',
};

const toast_promise = async (fct, succ, fail) => {
  return await toast.promise(
    fct,
    {
      pending: t('Se încarcă!'),
      error: fail || t('A apărut o eroare'),
      success: succ || t('Mesaj transmis cu succes!'),
    },
    options,
  );
};

const toast_error = (msg) => {
  toast.error(msg, options);
};

const toast_warn = (msg) => {
  toast.warn(msg, options);
};

const toast_success = (msg) => {
  toast.success(msg, options);
};

export { toast_error, toast_success, toast_warn, toast_promise };
