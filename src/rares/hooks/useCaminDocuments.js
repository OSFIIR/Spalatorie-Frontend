import { useCamin } from './useCamin';
import { caminApi } from '@rares/api/caminApi';

export function useCaminDocuments() {
  const { camin } = useCamin();
  if (!camin) return [];

  return (camin.documents || []).map((doc) => ({
    id: doc.id,
    title: (doc.originalFilename || 'Document').replace(/\.[a-z0-9]{1,8}$/i, ''),
    href: caminApi.documentUrl(camin.caminName, doc.id),
  }));
}
