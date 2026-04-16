import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { createAuditLog } from './audit.service';
import { generateTicketNumber } from '../utils/ticket';
import { canTakeTicket, getServiceStatus } from '../utils/serviceStatus';
import type {
  AuditLog,
  Reservation,
  ReservationPayload,
  ReservationStatus,
  ServiceItem,
} from '../types/models';

export async function getUserReservations(userId: string): Promise<Reservation[]> {
  const reservationsQuery = query(
    collection(db, 'reservations'),
    where('userId', '==', userId),
  );

  const snapshot = await getDocs(reservationsQuery);

  const items = snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<Reservation, 'id'>),
  }));

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getAllReservations(): Promise<Reservation[]> {
  const reservationsQuery = query(
    collection(db, 'reservations'),
    orderBy('createdAt', 'desc'),
  );

  const snapshot = await getDocs(reservationsQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<Reservation, 'id'>),
  }));
}

export async function getReservationsByServiceId(serviceId: string): Promise<Reservation[]> {
  const reservationsQuery = query(
    collection(db, 'reservations'),
    where('serviceId', '==', serviceId),
  );

  const snapshot = await getDocs(reservationsQuery);

  const items = snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<Reservation, 'id'>),
  }));

  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getReservationById(id: string): Promise<Reservation | null> {
  const snapshot = await getDoc(doc(db, 'reservations', id));

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...(snapshot.data() as Omit<Reservation, 'id'>),
  };
}

export async function createReservation(
  payload: ReservationPayload,
  actor: { userId: string; userEmail: string },
): Promise<void> {
  const serviceRef = doc(db, 'services', payload.serviceId);
  const reservationRef = doc(collection(db, 'reservations'));

  await runTransaction(db, async (transaction) => {
    const serviceSnapshot = await transaction.get(serviceRef);

    if (!serviceSnapshot.exists()) {
      throw new Error('Service not found.');
    }

    const serviceData = serviceSnapshot.data() as Omit<ServiceItem, 'id'>;

    const bookingAllowed = canTakeTicket(
      serviceData.scheduledAt,
      serviceData.durationMinutes,
      serviceData.ticketLimit,
      serviceData.ticketsTaken,
    );

    if (!bookingAllowed) {
      throw new Error('Tickets are not available for this service.');
    }

    const existingReservationQuery = query(
      collection(db, 'reservations'),
      where('serviceId', '==', payload.serviceId),
      where('userId', '==', payload.userId),
    );

    const existingReservationSnapshot = await getDocs(existingReservationQuery);

    if (!existingReservationSnapshot.empty) {
      throw new Error('This user already has a ticket for this service.');
    }

    transaction.update(serviceRef, {
      ticketsTaken: serviceData.ticketsTaken + 1,
      updatedAt: new Date().toISOString(),
    });

    transaction.set(reservationRef, {
      ...payload,
      status: 'Waiting',
      ticketNumber: generateTicketNumber(),
      createdAt: new Date().toISOString(),
    });
  });

  await createAuditLog({
    userId: actor.userId,
    userEmail: actor.userEmail,
    action: 'CREATE_RESERVATION',
    entity: 'reservation',
    entityId: reservationRef.id,
  });
}

export async function updateReservationStatus(
  id: string,
  status: ReservationStatus,
  actor: { userId: string; userEmail: string },
): Promise<void> {
  await updateDoc(doc(db, 'reservations', id), {
    status,
  });

  await createAuditLog({
    userId: actor.userId,
    userEmail: actor.userEmail,
    action: 'UPDATE_RESERVATION_STATUS',
    entity: 'reservation',
    entityId: id,
  });
}

export async function removeReservationFromService(
  reservationId: string,
  serviceId: string,
  actor: { userId: string; userEmail: string },
): Promise<void> {
  const reservationRef = doc(db, 'reservations', reservationId);
  const serviceRef = doc(db, 'services', serviceId);

  await runTransaction(db, async (transaction) => {
    const serviceSnapshot = await transaction.get(serviceRef);
    const reservationSnapshot = await transaction.get(reservationRef);

    if (!serviceSnapshot.exists()) {
      throw new Error('Service not found.');
    }

    if (!reservationSnapshot.exists()) {
      throw new Error('Reservation not found.');
    }

    const serviceData = serviceSnapshot.data() as Omit<ServiceItem, 'id'>;
    const serviceStatus = getServiceStatus(
      serviceData.scheduledAt,
      serviceData.durationMinutes,
    );

    if (serviceStatus !== 'Waiting') {
      throw new Error('Reservation can be removed only before service starts.');
    }

    transaction.delete(reservationRef);
    transaction.update(serviceRef, {
      ticketsTaken: Math.max((serviceData.ticketsTaken ?? 0) - 1, 0),
      updatedAt: new Date().toISOString(),
    });
  });

  await createAuditLog({
    userId: actor.userId,
    userEmail: actor.userEmail,
    action: 'REMOVE_RESERVATION_FROM_SERVICE',
    entity: 'reservation',
    entityId: reservationId,
  });
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  const logsQuery = query(
    collection(db, 'auditLogs'),
    orderBy('timestamp', 'desc'),
  );

  const snapshot = await getDocs(logsQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<AuditLog, 'id'>),
  }));
}