/**
 * @fileoverview Hook care dă documentele căminului (regulamentul spălătoriei), cu link de descărcare.
 *
 * Documentele vin în detaliile căminului. Aici le transformăm în ce are nevoie meniul „Regulamente”:
 * un titlu fără extensie și un link direct. Link-ul merge fără cod în plus, pentru că browserul trimite
 * singur cookie-ul de sesiune când deschizi adresa. Vezi `useMachines.js` pentru tiparul de abonare.
 */
import { useEffect, useState } from 'react';
import { caminApi } from '@/api/caminApi';
import { logError } from '@/utils/logger';

/**
 * @returns {Array<{ id: number | string, title: string, href: string }>}
 */
export function useCaminDocuments() {
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    const unsubscribe = caminApi.subscribe(
      (camin) => {
        const list = Array.isArray(camin?.documents) ? camin.documents : [];
        setDocuments(
          list.map((doc) => ({
            id: doc.id,
            title: String(doc.originalFilename ?? 'Document').replace(/\.[a-z0-9]{1,8}$/i, ''),
            href: caminApi.documentUrl(camin.caminName, doc.id),
          }))
        );
      },
      (error) => logError('camin:documents', error)
    );
    return () => unsubscribe();
  }, []);

  return documents;
}
