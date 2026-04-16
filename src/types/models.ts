export type UserRole = 'user' | 'staff' | 'admin';

export type ReservationStatus = 'Waiting' | 'In Progress' | 'Done';
export type ServiceStatus = 'Waiting' | 'In Progress' | 'Done';

export interface AppUser {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  ownerId: string;
  ownerEmail: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  scheduledAt: string;
  ticketLimit: number;
  ticketsTaken: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServicePayload {
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  scheduledAt: string;
  ticketLimit: number;
}

export interface Reservation {
  id: string;
  userId: string;
  userEmail: string;
  serviceId: string;
  serviceName: string;
  slot: string;
  status: ReservationStatus;
  ticketNumber: string;
  createdAt: string;
}

export interface ReservationPayload {
  userId: string;
  userEmail: string;
  serviceId: string;
  serviceName: string;
  slot: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  entity: string;
  entityId: string;
  timestamp: string;
}