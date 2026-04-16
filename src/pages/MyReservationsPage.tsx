/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { getUserReservations } from '../services/reservations.service';
import { getServiceById } from '../services/services.service';
import { getServiceStatus } from '../utils/serviceStatus';
import type { Reservation, ServiceStatus } from '../types/models';

type StatusFilter = 'all' | ServiceStatus;

interface ReservationWithComputedStatus extends Reservation {
  computedStatus: ServiceStatus;
}

export default function MyReservationsPage() {
  const { appUser } = useAuth();

  const [reservations, setReservations] = useState<ReservationWithComputedStatus[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReservations() {
      if (!appUser) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const data = await getUserReservations(appUser.uid);

        const enrichedReservations = await Promise.all(
          data.map(async (reservation) => {
            const service = await getServiceById(reservation.serviceId);

            const computedStatus: ServiceStatus = service
              ? getServiceStatus(service.scheduledAt, service.durationMinutes)
              : 'Waiting';

            return {
              ...reservation,
              computedStatus,
            };
          }),
        );

        setReservations(enrichedReservations);
      } catch (loadError: unknown) {
        console.error(loadError);
        setError('Възникна проблем при зареждане на билетите.');
      } finally {
        setLoading(false);
      }
    }

    void loadReservations();
  }, [appUser]);

  const filteredReservations = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return reservations
      .filter((item) => {
        if (statusFilter === 'all') {
          return true;
        }

        return item.computedStatus === statusFilter;
      })
      .filter((item) => {
        if (!normalizedSearch) {
          return true;
        }

        return (
          item.serviceName.toLowerCase().includes(normalizedSearch) ||
          item.ticketNumber.toLowerCase().includes(normalizedSearch) ||
          item.slot.toLowerCase().includes(normalizedSearch) ||
          item.computedStatus.toLowerCase().includes(normalizedSearch)
        );
      });
  }, [reservations, search, statusFilter]);

  if (!appUser) {
    return <Navigate to="/" replace />;
  }

  return (
    <div>
      <PageHeader
        title="My Reservations"
        subtitle="Тук се виждат всички билети, взети от текущия акаунт."
      />

      <div className="mb-6 grid gap-4 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Търси по услуга, билет, дата или статус..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        />

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
        >
          <option value="all">Всички статуси</option>
          <option value="Waiting">Waiting</option>
          <option value="In Progress">In Progress</option>
          <option value="Done">Done</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">Зареждане...</p>
        </div>
      ) : null}

      {!loading && error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-sm">
          <p className="text-red-600">{error}</p>
        </div>
      ) : null}

      {!loading && !error && filteredReservations.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-slate-600">
            Няма намерени билети по зададените критерии.
          </p>
        </div>
      ) : null}

      {!loading && !error && filteredReservations.length > 0 ? (
        <div className="grid gap-4">
          {filteredReservations.map((item) => (
            <div key={item.id} className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {item.serviceName}
                  </h2>

                  <div className="mt-2 flex flex-col gap-1 text-slate-600">
                    <p>Дата и час: {item.slot}</p>
                    <p>Статус: {item.computedStatus}</p>
                    <p>Ticket: {item.ticketNumber}</p>
                  </div>
                </div>

                <Link
                  to={`/app/reservations/${item.id}`}
                  className="rounded-xl bg-slate-900 px-4 py-3 text-center font-semibold text-white hover:bg-slate-800"
                >
                  Детайли
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}