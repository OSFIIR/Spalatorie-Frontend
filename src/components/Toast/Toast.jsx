/**
 * @fileoverview Mesajul scurt (toast) din colțul ecranului. Conținutul vine din `SessionProvider`.
 */
import { FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';

/**
 * @returns {import('react').JSX.Element | null}
 */
export default function Toast() {
  const { toast, dismissToast } = useSession();
  if (!toast) return null;

  const Icon = toast.type === 'error' ? FiAlertCircle : FiInfo;

  return (
    <div
      key={toast.id}
      className={`sa-toast sa-toast--${toast.type}`}
      role={toast.type === 'error' ? 'alert' : 'status'}
    >
      <Icon size={18} className="sa-toast__icon" aria-hidden="true" />
      <span className="sa-toast__text">{toast.message}</span>
      <button type="button" className="sa-toast__close" onClick={dismissToast} aria-label="Închide mesajul">
        <FiX size={16} />
      </button>
    </div>
  );
}
