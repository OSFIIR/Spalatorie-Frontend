/**
 * @fileoverview Componenta care ține conexiunea live pornită cât timp cineva e logat.
 *
 * DE CE O COMPONENTĂ CARE NU AFIȘEAZĂ NIMIC?
 * În React, „când se întâmplă X, fă Y” se scrie cu `useEffect`. Avem nevoie de un loc care să
 * reacționeze la schimbarea userului sau a căminului: deschide conexiunea, iar când ceva se schimbă,
 * o închide (funcția întoarsă din `useEffect`) și o redeschide cu noile valori.
 * Componenta întoarce `null`, deci nu apare nimic pe ecran. E montată o singură dată, în `App.jsx`.
 */
import { useEffect } from 'react';
import { connectLive, disconnectLive } from './socket';
import { useSession } from '@rares/context/SessionProvider';

/**
 * Pornește/oprește conexiunea live după sesiune.
 *
 * Lista de dependențe a `useEffect` spune când să se reconecteze: alt user, alt cămin
 * (super adminul intră în alt cămin), rol de admin schimbat sau cont abia aprobat.
 *
 * @returns {null}
 */
export default function LiveSync() {
  const {
    user,
    activeCamin,
    isAdmin,
    isApproved,
    applyServerUser,
    handleAccountDeleted,
    handleCaminDeleted,
    handleUnapproveAll,
  } = useSession();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    connectLive({
      camin: activeCamin,
      isAdmin,
      approved: isApproved,
      onMe: applyServerUser,
      onDeleted: handleAccountDeleted,
      onCaminDeleted: handleCaminDeleted,
      onUnapproveAll: handleUnapproveAll,
    });
    return disconnectLive;
  }, [
    userId,
    activeCamin,
    isAdmin,
    isApproved,
    applyServerUser,
    handleAccountDeleted,
    handleCaminDeleted,
    handleUnapproveAll,
  ]);

  return null;
}
