import { useEffect, useState } from 'react';
import { caminApi } from '@/features/camin/caminApi';
import { logError } from '@/core/logger';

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
