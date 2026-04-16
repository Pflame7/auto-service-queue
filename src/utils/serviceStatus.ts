import type { ServiceStatus } from '../types/models';

export function getServiceStatus(
  scheduledAt: string,
  durationMinutes: number,
): ServiceStatus {
  const startMs = new Date(scheduledAt).getTime();
  const endMs = startMs + durationMinutes * 60 * 1000;
  const nowMs = Date.now();

  if (nowMs < startMs) {
    return 'Waiting';
  }

  if (nowMs >= startMs && nowMs <= endMs) {
    return 'In Progress';
  }

  return 'Done';
}

export function getStatusBadgeClasses(status: ServiceStatus): string {
  if (status === 'Waiting') {
    return 'bg-amber-50 text-amber-700';
  }

  if (status === 'In Progress') {
    return 'bg-blue-50 text-blue-700';
  }

  return 'bg-emerald-50 text-emerald-700';
}

export function getRemainingTickets(
  ticketLimit: number,
  ticketsTaken: number,
): number {
  return Math.max(ticketLimit - ticketsTaken, 0);
}

export function canTakeTicket(
  scheduledAt: string,
  durationMinutes: number,
  ticketLimit: number,
  ticketsTaken: number,
): boolean {
  const status = getServiceStatus(scheduledAt, durationMinutes);
  const remaining = getRemainingTickets(ticketLimit, ticketsTaken);

  return status === 'Waiting' && remaining > 0;
}