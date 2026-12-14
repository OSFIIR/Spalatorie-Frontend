/**
 * @fileoverview Încarcă lista de camere a unui cămin, pentru câmpul „Cameră” (`RoomPicker`).
 *
 * CUM SE FOLOSEȘTE
 * `const { options, loading } = useRoomOptions('P4');`
 * - `options`: lista de camere (`["1", "2", …, "Mansardă"]`), sau `null` dacă nu am putut-o încărca;
 * - `loading`: `true` cât timp așteptăm serverul.
 *
 * DE CE ȚINEM LISTELE MINTE (`cache`)?
 * Același cămin e cerut des: la înregistrare, în profil, în fereastra de mutare a adminului.
 * Camerele se schimbă rar, deci o dată încărcate, le refolosim cât timp pagina e deschisă.
 * Dacă cererea eșuează, nu o ținem minte, ca data viitoare să încercăm din nou.
 *
 * DACĂ SERVERUL NU RĂSPUNDE
 * `options` rămâne `null`, iar `RoomPicker` lasă userul să scrie camera de mână. Nu vrem ca o cerere
 * picată să blocheze înregistrarea; serverul verifică oricum camera la trimitere.
 */
import { useEffect, useState } from 'react';
import { caminApi } from '@rares/api/caminApi';
import { roomOptions } from '@rares/models/roomsModel';
import { logError } from '@rares/utils/logger';

/** Listele deja încărcate, pe cămin: `{ P4: Promise<string[]> }`. */
const cache = new Map();

/**
 * Cere camerele căminului o singură dată și ține minte promisiunea.
 *
 * @param {string} camin
 * @returns {Promise<string[]>}
 */
const loadRooms = (camin) => {
  if (!cache.has(camin)) {
    const request = caminApi.rooms(camin).then(({ ranges, specials }) => roomOptions(ranges, specials));
    request.catch(() => cache.delete(camin));
    cache.set(camin, request);
  }
  return cache.get(camin);
};

/**
 * Golește lista ținută minte pentru un cămin (după ce adminul îi schimbă camerele).
 *
 * @param {string} camin
 */
export const forgetRoomOptions = (camin) => {
  cache.delete(camin);
};

/**
 * @param {string | null | undefined} camin Căminul ales; fără cămin nu cerem nimic.
 * @returns {{ options: string[] | null, loading: boolean }}
 */
export function useRoomOptions(camin) {
  const [state, setState] = useState({ camin: null, options: null });

  useEffect(() => {
    if (!camin) return undefined;
    let active = true;
    loadRooms(camin)
      .then((options) => active && setState({ camin, options }))
      .catch((error) => {
        logError('rooms:load', error);
        if (active) setState({ camin, options: null });
      });
    return () => {
      active = false;
    };
  }, [camin]);

  // Rezultatul vechi (alt cămin) nu se arată: până vine lista nouă, suntem „în încărcare”.
  const ready = Boolean(camin) && state.camin === camin;
  return { options: ready ? state.options : null, loading: Boolean(camin) && !ready };
}
