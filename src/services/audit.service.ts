import { addDoc, collection } from 'firebase/firestore';
import { db } from './firebase';

interface AuditPayload {
  userId: string;
  userEmail: string;
  action: string;
  entity: string;
  entityId: string;
}

export async function createAuditLog(payload: AuditPayload): Promise<void> {
  await addDoc(collection(db, 'auditLogs'), {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}