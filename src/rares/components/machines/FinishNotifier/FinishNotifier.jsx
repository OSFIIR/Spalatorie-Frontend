/**
 * @fileoverview Componentă „invizibilă”: nu desenează nimic, doar pornește notificările de final al rezervărilor
 * (`useFinishNotifications`).
 *
 * DE CE O COMPONENTĂ SEPARATĂ?
 * Hook-urile nu pot fi chemate condiționat (`if (...) useHook()` e interzis în React). Punând hook-ul într-o
 * componentă, `AppShell` o poate afișa doar când are sens (user aprobat, cămin activ): când componenta dispare,
 * React oprește singur abonarea și timerele.
 */
import { useMachines } from '@rares/hooks/useMachines';
import { useFinishNotifications } from '@rares/hooks/useFinishNotifications';

/** @returns {null} */
const FinishNotifier = () => {
  const { machinesById } = useMachines();
  useFinishNotifications(machinesById);
  return null;
};

export default FinishNotifier;
