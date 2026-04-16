import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
  getDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { createAuditLog } from './audit.service';
import type { ServiceItem, ServicePayload } from '../types/models';

interface Actor {
  userId: string;
  userEmail: string;
}

interface ServiceOwnerSelection {
  ownerId: string;
  ownerEmail: string;
}

export async function getAllServices(): Promise<ServiceItem[]> {
  const servicesQuery = query(
    collection(db, 'services'),
    orderBy('createdAt', 'desc'),
  );

  const snapshot = await getDocs(servicesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<ServiceItem, 'id'>),
  }));
}
export async function getServiceById(id: string): Promise<ServiceItem | null> {
  const snapshot = await getDoc(doc(db, 'services', id));

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...(snapshot.data() as Omit<ServiceItem, 'id'>),
  };
}
export async function getServicesByOwner(ownerId: string): Promise<ServiceItem[]> {
  const servicesQuery = query(
    collection(db, 'services'),
    where('ownerId', '==', ownerId),
  );

  const snapshot = await getDocs(servicesQuery);

  const items = snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<ServiceItem, 'id'>),
  }));

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createService(
  payload: ServicePayload,
  actor: Actor,
  ownerSelection?: ServiceOwnerSelection,
): Promise<void> {
  const createdAt = new Date().toISOString();

  const ownerId = ownerSelection?.ownerId ?? actor.userId;
  const ownerEmail = ownerSelection?.ownerEmail ?? actor.userEmail;

  const docRef = await addDoc(collection(db, 'services'), {
    ownerId,
    ownerEmail,
    ...payload,
    ticketsTaken: 0,
    createdAt,
    updatedAt: createdAt,
  });

  await createAuditLog({
    userId: actor.userId,
    userEmail: actor.userEmail,
    action: 'CREATE_SERVICE',
    entity: 'service',
    entityId: docRef.id,
  });
}

export async function updateService(
  id: string,
  payload: ServicePayload,
  actor: Actor,
): Promise<void> {
  await updateDoc(doc(db, 'services', id), {
    ...payload,
    updatedAt: new Date().toISOString(),
  });

  await createAuditLog({
    userId: actor.userId,
    userEmail: actor.userEmail,
    action: 'UPDATE_SERVICE',
    entity: 'service',
    entityId: id,
  });
}

export async function deleteService(
  id: string,
  actor: Actor,
): Promise<void> {
  await deleteDoc(doc(db, 'services', id));

  await createAuditLog({
    userId: actor.userId,
    userEmail: actor.userEmail,
    action: 'DELETE_SERVICE',
    entity: 'service',
    entityId: id,
  });
}