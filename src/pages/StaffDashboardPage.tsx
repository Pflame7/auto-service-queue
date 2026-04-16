/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import {
  getAllServices,
  getServicesByOwner,
} from '../services/services.service';
import {
  getReservationsByServiceId,
  removeReservationFromService,
} from '../services/reservations.service';
import { formatPrice } from '../utils/format';
import {
  getRemainingTickets,
  getServiceStatus,
  getStatusBadgeClasses,
} from '../utils/serviceStatus';
import type { Reservation, ServiceItem } from '../types/models';

type ReservationsByService = Record<string, Reservation[]>;

export default function StaffDashboardPage() {
  const { appUser } = useAuth();

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reservationsByService, setReservationsByService] =
    useState<ReservationsByService>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingReservationId, setRemovingReservationId] = useState<string | null>(
    null,
  );

  const canAccess = appUser?.role === 'staff' || appUser?.role === 'admin';

  async function loadDashboard() {
    if (!appUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const loadedServices =
        appUser.role === 'admin'
          ? await getAllServices()
          : await getServicesByOwner(appUser.uid);

      setServices(loadedServices);

      const reservationsEntries = await Promise.all(
        loadedServices.map(async (service) => {
          const serviceReservations = await getReservationsByServiceId(service.id);
          return [service.id, serviceReservations] as const;
        }),
      );

      const mappedReservations: ReservationsByService = Object.fromEntries(
        reservationsEntries,
      );

      setReservationsByService(mappedReservations);
    } catch (loadError: unknown) {
      console.error(loadError);
      setError('Възникна проблем при зареждане на staff страницата.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, [appUser]);

  if (!canAccess) {
    return <Navigate to="/app/home" replace />;
  }

  async function handleRemoveReservation(
    reservationId: string,
    serviceId: string,
  ) {
    if (!appUser) {
      return;
    }

    try {
      setRemovingReservationId(reservationId);

      await removeReservationFromService(reservationId, serviceId, {
        userId: appUser.uid,
        userEmail: appUser.email,
      });

      await loadDashboard();
    } catch (removeError: unknown) {
      console.error(removeError);
      setError(
        'Резервацията не може да бъде премахната. Това е позволено само преди началото на услугата.',
      );
    } finally {
      setRemovingReservationId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Staff Dashboard"
        subtitle="Преглед на услуги и хората, които са взели билет."
      />

      {error ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 shadow-sm">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Зареждане...</p>
        </div>
      ) : null}

      {!loading && services.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Няма намерени услуги.</p>
        </div>
      ) : null}

      {!loading ? (
        <div className="grid gap-6">
          {services.map((service) => {
            const serviceReservations = reservationsByService[service.id] ?? [];
            const status = getServiceStatus(
              service.scheduledAt,
              service.durationMinutes,
            );
            const statusClasses = getStatusBadgeClasses(status);
            const remainingTickets = getRemainingTickets(
              service.ticketLimit,
              service.ticketsTaken,
            );
            const canRemovePeople = status === 'Waiting';

            return (
              <div
                key={service.id}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-xl font-semibold text-slate-900">
                        {service.name}
                      </h2>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses}`}
                      >
                        {status}
                      </span>
                    </div>

                    <p className="mt-2 text-slate-600">{service.description}</p>

                    <div className="mt-3 flex flex-col gap-2 text-sm text-slate-500">
                      <span>Профил: {service.ownerEmail}</span>
                      <span>Час: {service.scheduledAt}</span>
                      <span>
                        Продължителност: {service.durationMinutes} мин.
                      </span>
                      <span>Цена: {formatPrice(service.price)}</span>
                      <span>
                        Билети: {service.ticketsTaken} / {service.ticketLimit}
                      </span>
                      <span>Оставащи билети: {remainingTickets}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-base font-semibold text-slate-900">
                    Хора с взет билет
                  </h3>

                  {serviceReservations.length === 0 ? (
                    <div className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      Няма хора с взет билет за тази услуга.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {serviceReservations.map((reservation) => (
                        <div
                          key={reservation.id}
                          className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between"
                        >
                          <div className="text-sm text-slate-700">
                            <p>
                              <strong>Email:</strong> {reservation.userEmail}
                            </p>
                            <p>
                              <strong>Ticket:</strong> {reservation.ticketNumber}
                            </p>
                            <p>
                              <strong>Статус:</strong> {reservation.status}
                            </p>
                            <p>
                              <strong>Час:</strong> {reservation.slot}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={
                              !canRemovePeople ||
                              removingReservationId === reservation.id
                            }
                            onClick={() => {
                              void handleRemoveReservation(
                                reservation.id,
                                service.id,
                              );
                            }}
                            className="rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {removingReservationId === reservation.id
                              ? 'Премахване...'
                              : 'Премахни'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {!canRemovePeople ? (
                    <p className="mt-3 text-xs text-slate-500">
                      Хора могат да се премахват само преди началото на услугата.
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}