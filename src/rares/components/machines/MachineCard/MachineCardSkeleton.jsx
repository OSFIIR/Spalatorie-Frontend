/**
 * @fileoverview Cardul de mașină cât se încarcă datele căminului.
 *
 * Folosește exact clasele lui `MachineCard` (cercul cu iconiță, titlul, rândul de status, butonul),
 * dar în locul numelui, statusului și butonului pune blocuri gri de aceeași mărime.
 * Așa, când vin datele, cardul real apare fix în locul lui, fără să se miște nimic pe pagină.
 */
import { Skeleton } from '@rares/components/ui/Skeleton/Skeleton';
import './MachineCard.scss';

/**
 * @returns {import('react').JSX.Element}
 */
const MachineCardSkeleton = () => (
  <div className="machine-card" aria-hidden="true">
    {/* Cercul rămâne: tipul aparatului (mașină sau uscător) nu se știe încă, deci fără iconiță. */}
    <div className="machine-card__icon" />
    <h3 className="machine-card__title">
      <Skeleton inline width="7rem" height="1.25rem" />
    </h3>
    <p className="machine-card__status">
      <Skeleton inline width="8.5rem" height="0.875rem" />
    </p>
    {/* Butonul are 0.75rem sus + 0.75rem jos + un rând de 1.5rem = 3rem. */}
    <Skeleton height="3rem" radius="0.75rem" className="machine-card__btn-skeleton" />
  </div>
);

export default MachineCardSkeleton;
